/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * pin_crypto.js
 * [ES] Utilidades criptográficas (randomInt, HMAC-SHA256 con sal por documento,
 *      timingSafeEqual) y validadores corporativos sincronizados para QUAS Lab.
 * [EN] Cryptographic PIN/token generation, salted HMAC-SHA256 hashing and validators.
 */

import crypto from 'node:crypto';
import { ALLOWED_CORPORATE_DOMAINS } from '../configuracion_config/functions_config.js';

const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SIX_DIGIT_PIN_REGEX = /^\d{6}$/;
const RESET_TOKEN_HEX_REGEX = /^[a-f0-9]{64}$/i;

/** Normaliza correo electrónico eliminando espacios y pasando a minúsculas. */
export function normalize_email(email_value) {
  return typeof email_value === 'string' ? email_value.trim().toLowerCase() : '';
}

/** Valida formato y dominios corporativos (@ab-inbev.com o @gmodelo.com.mx). */
export function is_valid_corporate_email(email_value) {
  const clean_email = normalize_email(email_value);
  if (!BASIC_EMAIL_REGEX.test(clean_email)) return false;
  return ALLOWED_CORPORATE_DOMAINS.some((domain) => clean_email.endsWith(domain));
}

/** Extrae el dominio corporativo limpio del correo normalizado. */
export function extract_corporate_domain(email_value) {
  const clean = normalize_email(email_value);
  const idx = clean.lastIndexOf('@');
  return idx !== -1 ? clean.slice(idx + 1) : '';
}

/** Valida política de contraseña (mínimo 8 chars, 1 mayúscula, 1 dígito y 1 carácter especial). */
export function is_valid_corporate_password(password_value) {
  if (typeof password_value !== 'string' || password_value.length < 8) return false;
  const has_upper = /[A-Z]/.test(password_value);
  const has_number = /[0-9]/.test(password_value);
  const has_special = /[!@#$%^&*(),.?":{}|<>]/.test(password_value);
  return has_upper && has_number && has_special;
}

/** Verifica que el PIN recibido sea exactamente una cadena numérica de 6 dígitos. */
export function is_valid_six_digit_pin(pin_value) {
  return typeof pin_value === 'string' && SIX_DIGIT_PIN_REGEX.test(pin_value.trim());
}

/** Verifica formato hexadecimal de 256 bits (64 caracteres) para resetToken. */
export function is_valid_reset_token(token_value) {
  return typeof token_value === 'string' && RESET_TOKEN_HEX_REGEX.test(token_value.trim());
}

/** Genera un PIN numérico criptográfico de 6 dígitos usando crypto.randomInt. */
export function generate_numeric_pin() {
  return crypto.randomInt(0, 1000000).toString().padStart(6, '0');
}

/** Genera un token temporal criptográfico de 256 bits (64 caracteres hex). */
export function generate_reset_token() {
  return crypto.randomBytes(32).toString('hex');
}

/** Genera una sal criptográfica aleatoria de 256 bits por documento. */
export function generate_random_salt() {
  return crypto.randomBytes(32).toString('hex');
}

/** Construye huella irreversible SHA-256 del correo para evitar PII en IDs de Firestore. */
export function hash_email_identifier(normalized_email) {
  return crypto.createHash('sha256').update(normalize_email(normalized_email)).digest('hex');
}

/** Genera el ID determinístico de documento en auth_pins según propósito y correo. */
export function build_pin_doc_id(purpose, normalized_email) {
  return `${purpose}_${hash_email_identifier(normalized_email)}`;
}

/** Calcula HMAC-SHA256 en hexadecimal usando sal única por documento y pepper opcional. */
export function compute_hmac_hash(raw_secret, salt_hex, server_pepper = '') {
  const hmac_key = server_pepper ? `${server_pepper}:${salt_hex}` : String(salt_hex);
  return crypto.createHmac('sha256', hmac_key).update(String(raw_secret)).digest('hex');
}

/** Compara un secreto contra su HMAC-SHA256 almacenado en tiempo constante. */
export function verify_hmac_hash(raw_secret, salt_hex, expected_hash_hex, server_pepper = '') {
  if (!raw_secret || !salt_hex || !expected_hash_hex) return false;
  const computed_hex = compute_hmac_hash(raw_secret, salt_hex, server_pepper);
  const computed_buf = Buffer.from(computed_hex, 'hex');
  const expected_buf = Buffer.from(String(expected_hash_hex), 'hex');
  if (computed_buf.length === 0 || computed_buf.length !== expected_buf.length) {
    return false;
  }
  return crypto.timingSafeEqual(computed_buf, expected_buf);
}
