/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * pin_http_handlers.js
 * [ES] Controladores HTTP de negocio para los 5 flujos PIN (verificación de correo y
 *      recuperación de contraseña en 3 pasos) sobre Firebase Admin SDK (Spark-compatible).
 * [EN] Express HTTP handlers for PIN verification and 3-step password reset.
 */

import { is_valid_corporate_email, is_valid_corporate_password } from '../../seguridad_security/request_validators.js';
import {
  PIN_SETTINGS,
  normalize_email,
  extract_corporate_domain,
  is_valid_six_digit_pin,
  is_valid_reset_token
} from './pin_crypto_utils.js';

const INACTIVE_STATUSES = new Set(['disabled', 'suspended', 'blocked', 'inactive']);
const EXHAUSTED_CODES = new Set(['COOLDOWN_ACTIVE', 'HOURLY_RATE_LIMIT_EXCEEDED', 'MAX_ATTEMPTS_EXCEEDED']);
const VALID_ROLES = new Set(['admin', 'supervisor', 'operator']);

function create_http_pin_error(status, code, message, details = {}) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  err.details = { code, ...details };
  return err;
}

function throw_mapped_pin_error(code, attempts_remaining, retry_after_seconds) {
  const details = {};
  if (typeof attempts_remaining === 'number') details.attemptsRemaining = attempts_remaining;
  if (typeof retry_after_seconds === 'number') details.retryAfterSeconds = retry_after_seconds;

  const messages = {
    COOLDOWN_ACTIVE: `Espera ${retry_after_seconds || 60} segundos antes de solicitar otro PIN.`,
    HOURLY_RATE_LIMIT_EXCEEDED: 'Límite de 5 envíos por hora alcanzado. Intenta más tarde.',
    MAX_ATTEMPTS_EXCEEDED: 'PIN invalidado por superar el máximo de 5 intentos fallidos. Solicita uno nuevo.',
    PIN_EXPIRED: 'El PIN expiró (vigencia de 15 minutos). Solicita uno nuevo.',
    PIN_NOT_FOUND_OR_USED: 'No hay un PIN activo válido o ya fue utilizado. Solicita uno nuevo.',
    INVALID_PIN: `PIN incorrecto. Te quedan ${attempts_remaining ?? 0} intentos.`,
    RESET_TOKEN_EXPIRED: 'La sesión de cambio de contraseña expiró (10 minutos). Valida un nuevo PIN.',
    RESET_TOKEN_INVALID: 'Token de recuperación inválido o ya utilizado.',
    RESET_TOKEN_MAX_ATTEMPTS: 'Token de recuperación invalidado por múltiples intentos fallidos.',
    NOT_FOUND_OR_USED: 'El código o token no existe o ya fue utilizado.'
  };

  const status = EXHAUSTED_CODES.has(code) ? 429 : 400;
  throw create_http_pin_error(status, code, messages[code] || 'No se pudo validar el código de seguridad.', details);
}

async function is_user_account_active(db, user_record) {
  if (!user_record || user_record.disabled) return false;
  const user_snap = await db.collection(PIN_SETTINGS.USERS_COLLECTION).doc(user_record.uid).get();
  if (!user_snap.exists) return true;
  const data = user_snap.data() || {};
  const status_norm = String(data.status || 'active').trim().toLowerCase();
  return data.active !== false && !INACTIVE_STATUSES.has(status_norm);
}

async function sync_verified_user_profile({ db, auth, user_record, extra_fields = {} }) {
  const user_ref = db.collection(PIN_SETTINGS.USERS_COLLECTION).doc(user_record.uid);
  const user_snap = await user_ref.get();
  const existing = user_snap.exists ? (user_snap.data() || {}) : {};
  const existing_claims = user_record.customClaims || {};
  const raw_role = String(existing.role || existing_claims.role || 'operator').trim().toLowerCase();
  const resolved_role = VALID_ROLES.has(raw_role) ? raw_role : 'operator';
  const clean_email = normalize_email(user_record.email);
  const now_iso = new Date().toISOString();

  await user_ref.set({
    uid: user_record.uid,
    email: clean_email,
    displayName: existing.displayName || user_record.displayName || clean_email.split('@')[0],
    role: resolved_role,
    emailVerified: true,
    status: 'active',
    verifiedAt: existing.verifiedAt || now_iso,
    updatedAt: now_iso,
    ...extra_fields
  }, { merge: true });

  const corp_domain = extract_corporate_domain(clean_email) || 'ab-inbev.com';
  if (existing_claims.role !== resolved_role || existing_claims.corporateDomain !== corp_domain) {
    await auth.setCustomUserClaims(user_record.uid, { ...existing_claims, role: resolved_role, corporateDomain: corp_domain });
  }
}

/** Construye los 5 controladores PIN para Express usando Admin SDK y servicio transaccional. */
export function create_pin_http_handlers({ db, auth, pin_service }) {
  async function request_email_verification_pin(uid) {
    if (!uid) throw create_http_pin_error(401, 'UNAUTHENTICATED', 'Debes iniciar sesión para solicitar el PIN.');
    const user_record = await auth.getUser(uid).catch(() => null);
    if (!user_record) throw create_http_pin_error(404, 'NOT_FOUND', 'Cuenta de usuario no encontrada.');

    const clean_email = normalize_email(user_record.email);
    if (!is_valid_corporate_email(clean_email)) {
      throw create_http_pin_error(403, 'PERMISSION_DENIED', 'Solo se autorizan correos corporativos (@ab-inbev.com o @gmodelo.com.mx).');
    }
    if (!(await is_user_account_active(db, user_record))) {
      throw create_http_pin_error(403, 'PERMISSION_DENIED', 'La cuenta se encuentra deshabilitada o bloqueada.');
    }
    if (user_record.emailVerified) {
      await sync_verified_user_profile({ db, auth, user_record });
      return { sent: false, alreadyVerified: true, email: clean_email, message: 'Tu correo ya se encuentra verificado.' };
    }

    try {
      const res = await pin_service.issue_pin_with_rollback({ purpose: 'email_verification', email: clean_email, uid: user_record.uid });
      return { sent: true, alreadyVerified: false, email: clean_email, cooldownSeconds: res.cooldownSeconds || 60, expiresInMinutes: 15 };
    } catch (err) {
      if (err.code === 'COOLDOWN_ACTIVE' || err.code === 'HOURLY_RATE_LIMIT_EXCEEDED') {
        throw_mapped_pin_error(err.code, undefined, err.retryAfterSeconds);
      }
      throw create_http_pin_error(500, 'EMAIL_DELIVERY_FAILED', err.message || 'Error al enviar el correo de verificación.');
    }
  }

  async function verify_email_pin(payload) {
    const clean_email = normalize_email(payload?.email);
    const clean_pin = String(payload?.pin || '').trim();
    if (!is_valid_corporate_email(clean_email)) throw create_http_pin_error(400, 'INVALID_ARGUMENT', 'Correo corporativo inválido.');
    if (!is_valid_six_digit_pin(clean_pin)) throw create_http_pin_error(400, 'INVALID_ARGUMENT', 'El PIN debe ser numérico de 6 dígitos.');

    const check = await pin_service.verify_and_consume_pin({ purpose: 'email_verification', email: clean_email, pin: clean_pin });
    if (!check.verified) throw_mapped_pin_error(check.code, check.attemptsRemaining);

    const user_record = check.uid ? await auth.getUser(check.uid).catch(() => null) : await auth.getUserByEmail(clean_email).catch(() => null);
    if (!user_record || !(await is_user_account_active(db, user_record))) {
      throw create_http_pin_error(403, 'PERMISSION_DENIED', 'Cuenta no disponible o deshabilitada.');
    }
    if (!user_record.emailVerified) await auth.updateUser(user_record.uid, { emailVerified: true });
    await sync_verified_user_profile({ db, auth, user_record });
    return { verified: true, email: clean_email, message: 'Correo verificado y cuenta activada correctamente.' };
  }

  async function request_password_reset_pin(payload) {
    const clean_email = normalize_email(payload?.email);
    if (!is_valid_corporate_email(clean_email)) throw create_http_pin_error(400, 'INVALID_ARGUMENT', 'Ingresa un correo corporativo válido (@ab-inbev.com o @gmodelo.com.mx).');
    const user_record = await auth.getUserByEmail(clean_email).catch(() => null);
    const is_active = Boolean(user_record && (await is_user_account_active(db, user_record)));

    try {
      await pin_service.issue_pin_with_rollback({ purpose: 'password_reset', email: clean_email, uid: user_record?.uid || null, skip_email_send: !is_active });
    } catch (err) {
      if (err.code === 'COOLDOWN_ACTIVE' || err.code === 'HOURLY_RATE_LIMIT_EXCEEDED') {
        throw_mapped_pin_error(err.code, undefined, err.retryAfterSeconds);
      }
      throw create_http_pin_error(500, 'EMAIL_DELIVERY_FAILED', err.message || 'No se pudo procesar la solicitud en este momento.');
    }
    return { sent: true, cooldownSeconds: 60, expiresInMinutes: 15, message: 'Si existe una cuenta con ese correo corporativo, recibirás un PIN de 6 dígitos.' };
  }

  async function verify_password_reset_pin(payload) {
    const clean_email = normalize_email(payload?.email);
    const clean_pin = String(payload?.pin || '').trim();
    if (!is_valid_corporate_email(clean_email)) throw create_http_pin_error(400, 'INVALID_ARGUMENT', 'Correo corporativo inválido.');
    if (!is_valid_six_digit_pin(clean_pin)) throw create_http_pin_error(400, 'INVALID_ARGUMENT', 'El PIN debe ser numérico de 6 dígitos.');

    const user_record = await auth.getUserByEmail(clean_email).catch(() => null);
    const res = await pin_service.verify_pin_and_issue_reset_token({ email: clean_email, pin: clean_pin, uid: user_record?.uid || null });
    if (!res.verified) throw_mapped_pin_error(res.code, res.attemptsRemaining);
    if (!user_record || !(await is_user_account_active(db, user_record))) {
      throw create_http_pin_error(400, 'FAILED_PRECONDITION', 'No es posible restablecer la contraseña para esta cuenta.');
    }
    return { verified: true, resetToken: res.resetToken, expiresInMinutes: 10 };
  }

  async function confirm_password_reset_with_pin(payload) {
    const clean_email = normalize_email(payload?.email);
    const clean_token = String(payload?.resetToken || '').trim();
    const new_password = String(payload?.newPassword || '');
    if (!is_valid_corporate_email(clean_email)) throw create_http_pin_error(400, 'INVALID_ARGUMENT', 'Correo corporativo inválido.');
    if (!is_valid_reset_token(clean_token)) throw create_http_pin_error(400, 'INVALID_ARGUMENT', 'Token de recuperación malformado.');
    if (!is_valid_corporate_password(new_password)) {
      throw create_http_pin_error(400, 'INVALID_ARGUMENT', 'La contraseña debe tener mínimo 8 caracteres e incluir 1 mayúscula, 1 número y 1 carácter especial.');
    }

    const user_record = await auth.getUserByEmail(clean_email).catch(() => null);
    if (!user_record || !(await is_user_account_active(db, user_record))) {
      throw create_http_pin_error(400, 'FAILED_PRECONDITION', 'La cuenta no está activa o no existe.');
    }
    const token_check = await pin_service.consume_reset_token({ email: clean_email, reset_token: clean_token });
    if (!token_check.verified) throw_mapped_pin_error(token_check.code, token_check.attemptsRemaining);
    if (token_check.uid && token_check.uid !== user_record.uid) throw create_http_pin_error(403, 'PERMISSION_DENIED', 'Token no corresponde al usuario.');

    await auth.updateUser(user_record.uid, { password: new_password, emailVerified: true });
    await auth.revokeRefreshTokens(user_record.uid);
    await sync_verified_user_profile({ db, auth, user_record, extra_fields: { passwordResetAt: new Date().toISOString() } });
    return { reset: true, email: clean_email, message: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión.' };
  }

  return { request_email_verification_pin, verify_email_pin, request_password_reset_pin, verify_password_reset_pin, confirm_password_reset_with_pin };
}
