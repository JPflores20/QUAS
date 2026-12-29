/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * pin_service.js
 * [ES] Servicio transaccional en Firestore para emitir, validar, invalidar y
 *      consumir atómicamente PINs de 6 dígitos y tokens temporales de recuperación.
 * [EN] Transactional Firestore PIN & reset-token lifecycle with HMAC-SHA256 and rollback.
 */

import { PIN_CONFIG } from '../../configuracion_config/functions_config.js';
import {
  normalize_email,
  generate_numeric_pin,
  generate_reset_token,
  generate_random_salt,
  hash_email_identifier,
  build_pin_doc_id,
  compute_hmac_hash
} from '../../utilidades_utils/pin_crypto.js';
import {
  build_pin_error,
  evaluate_secret_doc,
  build_failed_attempt_patch
} from './pin_evaluator.js';

const UNCERTAIN_DELIVERY_TIMEOUT_CODES = new Set(['ETIMEDOUT', 'ESOCKET', 'ECONNRESET']);

function is_post_dispatch_timeout(error_correo) {
  if (error_correo?.delivery_uncertain === true) return true;
  if (error_correo?.name === 'TimeoutError' || error_correo?.name === 'AbortError') return true;
  return UNCERTAIN_DELIVERY_TIMEOUT_CODES.has(error_correo?.code);
}

/** Revierte registro de PIN si falló el envío antes de aceptarse por el proveedor. */
async function rollback_pin_reservation(db, pin_ref, issue_nonce, previous_data) {
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(pin_ref);
    if (!snap.exists || snap.data()?.issue_nonce !== issue_nonce) return;
    if (previous_data) tx.set(pin_ref, previous_data);
    else tx.delete(pin_ref);
  });
}

async function seal_pin_reservation(db, pin_ref, issue_nonce, seal_payload) {
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(pin_ref);
    if (!snap.exists || snap.data()?.issue_nonce !== issue_nonce) return;
    tx.update(pin_ref, seal_payload);
  });
}

/** Crea instancia del gestor transaccional de PINs y tokens sobre Firestore Admin. */
export function create_pin_service({ db, send_email, now_fn = () => Date.now(), pepper = '' }) {
  const collection_ref = () => db.collection(PIN_CONFIG.COLLECTION);

  /** Emite un PIN de 6 dígitos con cooldown, límite horario y sellado posterior al envío. */
  async function issue_pin_with_rollback({ purpose, email, uid = null, skip_email_send = false }) {
    const clean_email = normalize_email(email);
    const pin_ref = collection_ref().doc(build_pin_doc_id(purpose, clean_email));
    const plain_pin = generate_numeric_pin();
    const pin_salt = generate_random_salt();
    const pin_hash = compute_hmac_hash(plain_pin, pin_salt, pepper);
    const issue_nonce = generate_random_salt();
    const now_ms = now_fn();

    const previous_data = await db.runTransaction(async (tx) => {
      const snap = await tx.get(pin_ref);
      const existing = snap.exists ? snap.data() : null;
      if (existing?.last_sent_at_ms && now_ms - existing.last_sent_at_ms < PIN_CONFIG.COOLDOWN_MS) {
        const wait_sec = Math.ceil((PIN_CONFIG.COOLDOWN_MS - (now_ms - existing.last_sent_at_ms)) / 1000);
        throw build_pin_error('COOLDOWN_ACTIVE', `Espera ${wait_sec} segundos antes de reenviar otro PIN.`, { retryAfterSeconds: wait_sec });
      }
      const window_start = now_ms - PIN_CONFIG.HOURLY_WINDOW_MS;
      const recent_sends = (Array.isArray(existing?.sent_timestamps_ms) ? existing.sent_timestamps_ms : [])
        .filter((ts) => Number.isFinite(ts) && ts > window_start);
      if (recent_sends.length >= PIN_CONFIG.MAX_SENDS_PER_HOUR) {
        const retry_sec = Math.max(60, Math.ceil((recent_sends[0] + PIN_CONFIG.HOURLY_WINDOW_MS - now_ms) / 1000));
        throw build_pin_error('HOURLY_RATE_LIMIT_EXCEEDED', 'Alcanzaste el límite de 5 envíos por hora. Intenta más tarde.', { retryAfterSeconds: retry_sec });
      }
      // Reserve rate-limit slot before dispatch; write active HMAC hash only after provider send.
      tx.set(pin_ref, {
        purpose, email_hash: hash_email_identifier(clean_email), uid: uid ?? existing?.uid ?? null,
        pin_hash: skip_email_send ? pin_hash : null, pin_salt: skip_email_send ? pin_salt : null,
        delivery_status: skip_email_send ? 'skipped' : 'pending_delivery', issue_nonce, attempts: 0,
        max_attempts: PIN_CONFIG.MAX_ATTEMPTS, consumed_at_ms: null, invalidated_at_ms: null,
        created_at_ms: now_ms, expires_at_ms: now_ms + PIN_CONFIG.PIN_EXPIRY_MS,
        last_sent_at_ms: now_ms, sent_timestamps_ms: [...recent_sends, now_ms], updated_at_ms: now_ms
      });
      return existing;
    });

    if (skip_email_send) return { delivered: false, skipped: true };

    const cooldown_seconds = Math.round(PIN_CONFIG.COOLDOWN_MS / 1000);
    const build_seal = (status) => {
      const seal_ms = now_fn();
      return { pin_hash, pin_salt, delivery_status: status, expires_at_ms: seal_ms + PIN_CONFIG.PIN_EXPIRY_MS, updated_at_ms: seal_ms };
    };

    try {
      await send_email({ to: clean_email, purpose, pin: plain_pin, expires_minutes: 15 });
      await seal_pin_reservation(db, pin_ref, issue_nonce, build_seal('delivered'));
      return { delivered: true, cooldownSeconds: cooldown_seconds };
    } catch (mail_error) {
      if (mail_error?.delivery_accepted === true) {
        await seal_pin_reservation(db, pin_ref, issue_nonce, build_seal('delivered'));
        return { delivered: true, cooldownSeconds: cooldown_seconds };
      }
      if (is_post_dispatch_timeout(mail_error)) {
        await seal_pin_reservation(db, pin_ref, issue_nonce, build_seal('delivery_uncertain'));
        throw build_pin_error('EMAIL_DELIVERY_FAILED', mail_error.message || 'Entrega incierta tras timeout.', { deliveryUncertain: true });
      }
      await rollback_pin_reservation(db, pin_ref, issue_nonce, previous_data).catch((err) => console.error('[PIN_ROLLBACK_ERROR]', err));
      throw build_pin_error('EMAIL_DELIVERY_FAILED', mail_error.message || 'No se pudo enviar el correo.');
    }
  }

  /** Valida y consume atómicamente un PIN de 6 dígitos. */
  async function verify_and_consume_pin({ purpose, email, pin }) {
    const clean_email = normalize_email(email);
    const pin_ref = collection_ref().doc(build_pin_doc_id(purpose, clean_email));
    const now_ms = now_fn();

    return db.runTransaction(async (tx) => {
      const snap = await tx.get(pin_ref);
      const data = snap.exists ? snap.data() : null;
      const check = evaluate_secret_doc(data, pin, 'pin_hash', 'pin_salt', now_ms, pepper, 'PIN_EXPIRED');
      if (check.valid) {
        tx.update(pin_ref, { consumed_at_ms: now_ms, pin_hash: null, pin_salt: null, updated_at_ms: now_ms });
        return { verified: true, uid: data.uid || null };
      }
      if (check.increment_attempt) {
        tx.update(pin_ref, build_failed_attempt_patch(check, 'pin_hash', 'pin_salt', now_ms));
      }
      return { verified: false, code: check.reason === 'INVALID_SECRET' ? 'INVALID_PIN' : check.reason, attemptsRemaining: check.attempts_remaining };
    });
  }

  /** Valida y consume PIN de recuperación y genera token temporal de 256 bits (10 min). */
  async function verify_pin_and_issue_reset_token({ email, pin, uid }) {
    const clean_email = normalize_email(email);
    const pin_ref = collection_ref().doc(build_pin_doc_id('password_reset', clean_email));
    const token_ref = collection_ref().doc(build_pin_doc_id('password_reset_token', clean_email));
    const reset_token = generate_reset_token();
    const token_salt = generate_random_salt();
    const token_hash = compute_hmac_hash(reset_token, token_salt, pepper);
    const now_ms = now_fn();

    return db.runTransaction(async (tx) => {
      const snap = await tx.get(pin_ref);
      const data = snap.exists ? snap.data() : null;
      const check = evaluate_secret_doc(data, pin, 'pin_hash', 'pin_salt', now_ms, pepper, 'PIN_EXPIRED');
      if (!check.valid) {
        if (check.increment_attempt) {
          tx.update(pin_ref, build_failed_attempt_patch(check, 'pin_hash', 'pin_salt', now_ms));
        }
        return { verified: false, code: check.reason === 'INVALID_SECRET' ? 'INVALID_PIN' : check.reason, attemptsRemaining: check.attempts_remaining };
      }
      tx.update(pin_ref, { consumed_at_ms: now_ms, pin_hash: null, pin_salt: null, updated_at_ms: now_ms });
      tx.set(token_ref, {
        purpose: 'password_reset_token', email_hash: hash_email_identifier(clean_email),
        uid: data.uid || uid, token_hash, token_salt, attempts: 0, max_attempts: PIN_CONFIG.MAX_ATTEMPTS,
        consumed_at_ms: null, invalidated_at_ms: null, created_at_ms: now_ms,
        expires_at_ms: now_ms + PIN_CONFIG.RESET_TOKEN_EXPIRY_MS, updated_at_ms: now_ms
      });
      return { verified: true, resetToken: reset_token, uid: data.uid || uid };
    });
  }

  /** Valida y consume atómicamente el token temporal de restablecimiento (256 bits). */
  async function consume_reset_token({ email, reset_token }) {
    const clean_email = normalize_email(email);
    const token_ref = collection_ref().doc(build_pin_doc_id('password_reset_token', clean_email));
    const now_ms = now_fn();

    return db.runTransaction(async (tx) => {
      const snap = await tx.get(token_ref);
      const data = snap.exists ? snap.data() : null;
      const check = evaluate_secret_doc(data, reset_token, 'token_hash', 'token_salt', now_ms, pepper, 'RESET_TOKEN_EXPIRED');
      if (check.valid) {
        tx.update(token_ref, { consumed_at_ms: now_ms, token_hash: null, token_salt: null, updated_at_ms: now_ms });
        return { verified: true, uid: data.uid };
      }
      if (check.increment_attempt) {
        tx.update(token_ref, build_failed_attempt_patch(check, 'token_hash', 'token_salt', now_ms));
      }
      const mapped_code = check.reason === 'INVALID_SECRET' ? 'RESET_TOKEN_INVALID' : check.reason;
      return { verified: false, code: mapped_code, attemptsRemaining: check.attempts_remaining };
    });
  }

  return { issue_pin_with_rollback, verify_and_consume_pin, verify_pin_and_issue_reset_token, consume_reset_token };
}
