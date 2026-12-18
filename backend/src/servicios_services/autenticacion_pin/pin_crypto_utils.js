/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * pin_crypto_utils.js
 * [ES] Utilidades criptográficas (randomInt, HMAC-SHA256 con sal por documento,
 *      timingSafeEqual) y parámetros PIN para el servidor Express (sin Blaze).
 * [EN] Cryptographic PIN/token utilities and constants for Express REST PIN auth.
 */

import crypto from 'node:crypto';
import { is_valid_corporate_email } from '../../seguridad_security/request_validators.js';

export const PIN_SETTINGS = Object.freeze({
  COLLECTION: 'auth_pins',
  USERS_COLLECTION: 'users',
  PIN_EXPIRY_MS: 15 * 60 * 1000,
  RESET_TOKEN_EXPIRY_MS: 10 * 60 * 1000,
  MAX_ATTEMPTS: 5,
  COOLDOWN_MS: 60 * 1000,
  HOURLY_WINDOW_MS: 60 * 60 * 1000,
  MAX_SENDS_PER_HOUR: 5
});

const SIX_DIGIT_PIN_REGEX = /^\d{6}$/;
const RESET_TOKEN_HEX_REGEX = /^[a-f0-9]{64}$/i;

export function normalize_email(email_value) {
  return typeof email_value === 'string' ? email_value.trim().toLowerCase() : '';
}

export function extract_corporate_domain(email_value) {
  const clean = normalize_email(email_value);
  const at_index = clean.lastIndexOf('@');
  return at_index !== -1 ? clean.slice(at_index + 1) : '';
}

export function is_allowed_pin_email(email_value) {
  return is_valid_corporate_email(email_value);
}

export function is_valid_six_digit_pin(pin_value) {
  return typeof pin_value === 'string' && SIX_DIGIT_PIN_REGEX.test(pin_value.trim());
}

export function is_valid_reset_token(token_value) {
  return typeof token_value === 'string' && RESET_TOKEN_HEX_REGEX.test(token_value.trim());
}

export function generate_numeric_pin() {
  return crypto.randomInt(0, 1000000).toString().padStart(6, '0');
}

export function generate_reset_token() {
  return crypto.randomBytes(32).toString('hex');
}

export function generate_random_salt() {
  return crypto.randomBytes(32).toString('hex');
}

export function hash_email_identifier(normalized_email) {
  return crypto.createHash('sha256').update(normalize_email(normalized_email)).digest('hex');
}

export function build_pin_doc_id(purpose, normalized_email) {
  return `${purpose}_${hash_email_identifier(normalized_email)}`;
}

export function compute_hmac_hash(raw_secret, salt_hex, server_pepper = '') {
  const hmac_key = server_pepper ? `${server_pepper}:${salt_hex}` : String(salt_hex);
  return crypto.createHmac('sha256', hmac_key).update(String(raw_secret)).digest('hex');
}

export function verify_hmac_hash(raw_secret, salt_hex, expected_hash_hex, server_pepper = '') {
  if (!raw_secret || !salt_hex || !expected_hash_hex) return false;
  const computed_hex = compute_hmac_hash(raw_secret, salt_hex, server_pepper);
  const computed_buf = Buffer.from(computed_hex, 'hex');
  const expected_buf = Buffer.from(String(expected_hash_hex), 'hex');
  if (computed_buf.length === 0 || computed_buf.length !== expected_buf.length) return false;
  return crypto.timingSafeEqual(computed_buf, expected_buf);
}
