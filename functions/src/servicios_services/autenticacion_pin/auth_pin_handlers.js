/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * auth_pin_handlers.js
 * [ES] Controladores de negocio para los 5 endpoints Callable de verificación
 *      de correo y recuperación de contraseña en 3 pasos mediante PIN de 6 dígitos.
 * [EN] Business handlers for the 5 callable PIN verification and 3-step reset flows.
 */

import { HttpsError } from 'firebase-functions/v2/https';
import {
  normalize_email,
  is_valid_corporate_email,
  is_valid_corporate_password,
  is_valid_six_digit_pin,
  is_valid_reset_token
} from '../../utilidades_utils/pin_crypto.js';
import { is_user_account_active, sync_verified_user_profile } from './user_profile_sync.js';

/** Traduce códigos de servicio PIN a HttpsError con detalles seguros para UI. */
function throw_mapped_pin_error(code, attempts_remaining, retry_after_seconds) {
  const details = { code };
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

  const exhausted = ['COOLDOWN_ACTIVE', 'HOURLY_RATE_LIMIT_EXCEEDED', 'MAX_ATTEMPTS_EXCEEDED'].includes(code);
  const category = exhausted ? 'resource-exhausted' : 'failed-precondition';
  throw new HttpsError(category, messages[code] || 'No se pudo validar el código de seguridad.', details);
}

/** Envía PIN de verificación al usuario autenticado tras validar estado y dominio. */
export async function handle_request_email_verification_pin(auth_context, { db, auth, pin_service }) {
  if (!auth_context?.uid) {
    throw new HttpsError('unauthenticated', 'Debes iniciar sesión para solicitar el PIN de verificación.');
  }
  const user_record = await auth.getUser(auth_context.uid).catch(() => null);
  if (!user_record) throw new HttpsError('not-found', 'Cuenta de usuario no encontrada.');

  const clean_email = normalize_email(user_record.email);
  if (!is_valid_corporate_email(clean_email)) {
    throw new HttpsError('permission-denied', 'Solo se autorizan correos corporativos (@ab-inbev.com o @gmodelo.com.mx).');
  }
  if (!(await is_user_account_active(db, user_record))) {
    throw new HttpsError('permission-denied', 'La cuenta se encuentra deshabilitada o bloqueada.');
  }
  if (user_record.emailVerified) {
    await sync_verified_user_profile({ db, auth, user_record });
    return { sent: false, alreadyVerified: true, email: clean_email, message: 'Tu correo ya se encuentra verificado.' };
  }

  try {
    const res = await pin_service.issue_pin_with_rollback({ purpose: 'email_verification', email: clean_email, uid: user_record.uid });
    return {
      sent: true,
      alreadyVerified: false,
      email: clean_email,
      cooldownSeconds: res.cooldownSeconds || 60,
      expiresInMinutes: 15,
      message: 'PIN numérico de 6 dígitos enviado a tu correo corporativo.'
    };
  } catch (err) {
    if (err.code === 'COOLDOWN_ACTIVE' || err.code === 'HOURLY_RATE_LIMIT_EXCEEDED') {
      throw_mapped_pin_error(err.code, undefined, err.retryAfterSeconds);
    }
    throw new HttpsError('internal', 'Error al enviar el correo de verificación. Intenta nuevamente.', { code: 'EMAIL_DELIVERY_FAILED' });
  }
}

/** Valida el PIN de verificación y activa emailVerified + perfil/claims en Firebase. */
export async function handle_verify_email_pin(payload, { db, auth, pin_service }) {
  const clean_email = normalize_email(payload?.email);
  const clean_pin = String(payload?.pin || '').trim();
  if (!is_valid_corporate_email(clean_email)) throw new HttpsError('invalid-argument', 'Correo corporativo (@ab-inbev.com o @gmodelo.com.mx) inválido.');
  if (!is_valid_six_digit_pin(clean_pin)) throw new HttpsError('invalid-argument', 'El PIN debe ser numérico de 6 dígitos.');

  const verification = await pin_service.verify_and_consume_pin({ purpose: 'email_verification', email: clean_email, pin: clean_pin });
  if (!verification.verified) throw_mapped_pin_error(verification.code, verification.attemptsRemaining);

  const user_record = verification.uid
    ? await auth.getUser(verification.uid).catch(() => null)
    : await auth.getUserByEmail(clean_email).catch(() => null);
  if (!user_record || !(await is_user_account_active(db, user_record))) {
    throw new HttpsError('permission-denied', 'Cuenta no disponible o deshabilitada.');
  }

  if (!user_record.emailVerified) await auth.updateUser(user_record.uid, { emailVerified: true });
  await sync_verified_user_profile({ db, auth, user_record });
  return { verified: true, email: clean_email, message: 'Correo verificado y cuenta activada correctamente.' };
}

/** Solicita PIN de recuperación de contraseña con respuesta anti-enumeración. */
export async function handle_request_password_reset_pin(payload, { db, auth, pin_service }) {
  const clean_email = normalize_email(payload?.email);
  if (!is_valid_corporate_email(clean_email)) throw new HttpsError('invalid-argument', 'Ingresa un correo corporativo válido (@ab-inbev.com o @gmodelo.com.mx).');

  const user_record = await auth.getUserByEmail(clean_email).catch(() => null);
  const is_active = Boolean(user_record && (await is_user_account_active(db, user_record)));

  try {
    await pin_service.issue_pin_with_rollback({
      purpose: 'password_reset',
      email: clean_email,
      uid: user_record?.uid || null,
      skip_email_send: !is_active
    });
  } catch (err) {
    if (err.code === 'COOLDOWN_ACTIVE' || err.code === 'HOURLY_RATE_LIMIT_EXCEEDED') {
      throw_mapped_pin_error(err.code, undefined, err.retryAfterSeconds);
    }
    throw new HttpsError('internal', 'No se pudo procesar la solicitud en este momento.', { code: 'EMAIL_DELIVERY_FAILED' });
  }

  return {
    sent: true,
    cooldownSeconds: 60,
    expiresInMinutes: 15,
    message: 'Si existe una cuenta con ese correo corporativo, recibirás un PIN numérico de 6 dígitos en tu bandeja.'
  };
}

/** Paso 2 de recuperación: valida el PIN y emite token temporal de un solo uso (10 min). */
export async function handle_verify_password_reset_pin(payload, { db, auth, pin_service }) {
  const clean_email = normalize_email(payload?.email);
  const clean_pin = String(payload?.pin || '').trim();
  if (!is_valid_corporate_email(clean_email)) throw new HttpsError('invalid-argument', 'Correo corporativo (@ab-inbev.com o @gmodelo.com.mx) inválido.');
  if (!is_valid_six_digit_pin(clean_pin)) throw new HttpsError('invalid-argument', 'El PIN debe ser numérico de 6 dígitos.');

  const user_record = await auth.getUserByEmail(clean_email).catch(() => null);
  const res = await pin_service.verify_pin_and_issue_reset_token({ email: clean_email, pin: clean_pin, uid: user_record?.uid || null });
  if (!res.verified) throw_mapped_pin_error(res.code, res.attemptsRemaining);
  if (!user_record || !(await is_user_account_active(db, user_record))) {
    throw new HttpsError('failed-precondition', 'No es posible restablecer la contraseña para esta cuenta.');
  }
  return { verified: true, resetToken: res.resetToken, expiresInMinutes: 10 };
}

/** Paso 3 de recuperación: consume resetToken, cambia contraseña, verifica email y revoca sesiones. */
export async function handle_confirm_password_reset_with_pin(payload, { db, auth, pin_service }) {
  const clean_email = normalize_email(payload?.email);
  const clean_token = String(payload?.resetToken || '').trim();
  const new_password = String(payload?.newPassword || '');

  if (!is_valid_corporate_email(clean_email)) throw new HttpsError('invalid-argument', 'Correo corporativo (@ab-inbev.com o @gmodelo.com.mx) inválido.');
  if (!is_valid_reset_token(clean_token)) throw new HttpsError('invalid-argument', 'Token de recuperación malformado o faltante.');
  if (!is_valid_corporate_password(new_password)) {
    throw new HttpsError('invalid-argument', 'La contraseña debe tener mínimo 8 caracteres e incluir 1 mayúscula, 1 número y 1 carácter especial.');
  }

  const user_record = await auth.getUserByEmail(clean_email).catch(() => null);
  if (!user_record || !(await is_user_account_active(db, user_record))) {
    throw new HttpsError('failed-precondition', 'La cuenta no está activa o no existe.');
  }

  const token_check = await pin_service.consume_reset_token({ email: clean_email, reset_token: clean_token });
  if (!token_check.verified) throw_mapped_pin_error(token_check.code, token_check.attemptsRemaining);
  if (token_check.uid && token_check.uid !== user_record.uid) throw new HttpsError('permission-denied', 'Token no corresponde al usuario.');

  await auth.updateUser(user_record.uid, { password: new_password, emailVerified: true });
  await auth.revokeRefreshTokens(user_record.uid);
  await sync_verified_user_profile({ db, auth, user_record, extra_fields: { passwordResetAt: new Date().toISOString() } });
  return { reset: true, email: clean_email, message: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión.' };
}
