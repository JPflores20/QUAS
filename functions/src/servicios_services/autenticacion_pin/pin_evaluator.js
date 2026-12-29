/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * pin_evaluator.js
 * [ES] Evaluación pura de expiración, intentos máximos y comparación HMAC en tiempo constante.
 * [EN] Pure evaluator for PIN/token expiry, attempt lockouts and constant-time HMAC checks.
 */

import { PIN_CONFIG } from '../../configuracion_config/functions_config.js';
import { verify_hmac_hash } from '../../utilidades_utils/pin_crypto.js';

/** Construye error de dominio estructurado sin exponer secretos. */
export function build_pin_error(code, message, extra = {}) {
  const err = new Error(message);
  err.code = code;
  Object.assign(err, extra);
  return err;
}

/** Evalúa validez y compara secreto contra hash HMAC-SHA256 en tiempo constante. */
export function evaluate_secret_doc(doc_data, raw_secret, hash_field, salt_field, now_ms, pepper, expired_code) {
  if (!doc_data || doc_data.consumed_at_ms || doc_data.delivery_status === 'pending_delivery') {
    return { valid: false, reason: 'NOT_FOUND_OR_USED', attempts_remaining: 0 };
  }
  const max_attempts = Number(doc_data.max_attempts || PIN_CONFIG.MAX_ATTEMPTS);
  const current_attempts = Number(doc_data.attempts || 0);
  if (doc_data.invalidated_at_ms || current_attempts >= max_attempts) {
    return { valid: false, reason: 'MAX_ATTEMPTS_EXCEEDED', attempts_remaining: 0 };
  }
  if (now_ms > Number(doc_data.expires_at_ms || 0)) {
    return { valid: false, reason: expired_code, attempts_remaining: 0 };
  }
  const matches = verify_hmac_hash(raw_secret, doc_data[salt_field], doc_data[hash_field], pepper);
  if (matches) {
    return { valid: true, reason: 'OK', attempts_remaining: max_attempts - current_attempts };
  }
  const next_attempts = current_attempts + 1;
  const remaining = Math.max(0, max_attempts - next_attempts);
  return {
    valid: false,
    increment_attempt: true,
    next_attempts,
    exhausted: next_attempts >= max_attempts,
    reason: next_attempts >= max_attempts ? 'MAX_ATTEMPTS_EXCEEDED' : 'INVALID_SECRET',
    attempts_remaining: remaining
  };
}

/** Construye el patch de actualización en Firestore tras intento fallido de PIN o token. */
export function build_failed_attempt_patch(check, hash_field, salt_field, now_ms) {
  const patch = { attempts: check.next_attempts, updated_at_ms: now_ms };
  if (check.exhausted) {
    patch.invalidated_at_ms = now_ms;
    patch[hash_field] = null;
    patch[salt_field] = null;
  }
  return patch;
}
