/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * validators.js
 * [ES] Funciones de validación sincronizadas con el backend (request_validators.js).
 *      Reglas de negocio obligatorias:
 *      - Dominio corporativo obligatorio: @ab-inbev.com o @gmodelo.com.mx (insensible a mayúsculas/minúsculas)
 *      - Contraseña: mínimo 8 caracteres, al menos 1 mayúscula, 1 número y 1 carácter especial
 *      - Espejo Backend: HTTP 400 (INVALID_AUTH_PAYLOAD) en backend/src/seguridad_security/request_validators.js
 *      - Catálogo de diagnóstico: GUIA_DESARROLLADOR_ERRORES.md
 * [EN] Corporate credential validators mirrored in backend request_validators.js.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

/** Dominios corporativos obligatorios */
const ALLOWED_EMAIL_DOMAIN = '@ab-inbev.com';
const ACCEPTED_DOMAINS = ['@ab-inbev.com', '@gmodelo.com.mx'];

/**
 * Valida que el correo termine con el dominio corporativo
 * @param {string} email_address - Correo a validar
 * @returns {boolean}
 */
export function is_valid_email(email_address) {
  if (!email_address || typeof email_address !== 'string') return false;
  const trimmed_email = email_address.trim().toLowerCase();
  const basic_email_regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!basic_email_regex.test(trimmed_email)) return false;
  return ACCEPTED_DOMAINS.some(domain => trimmed_email.endsWith(domain));
}

/**
 * Valida que la contraseña cumpla los requisitos de seguridad
 * @param {string} password_value - Contraseña a validar
 * @returns {boolean}
 */
export function is_valid_password(password_value) {
  if (!password_value || typeof password_value !== 'string') return false;
  if (password_value.length < 8) return false;
  const has_uppercase = /[A-Z]/.test(password_value);
  const has_number = /[0-9]/.test(password_value);
  const has_special = /[!@#$%^&*(),.?":{}|<>]/.test(password_value);
  return has_uppercase && has_number && has_special;
}

/**
 * Valida correo para inicio de sesión
 * @param {string} email_address
 * @returns {boolean}
 */
export function is_valid_login_email(email_address) {
  return is_valid_email(email_address);
}

/**
 * Obtiene mensaje de error para el correo
 * @param {string} email_address
 * @returns {string|null}
 */
export function get_email_error(email_address) {
  if (!email_address || email_address.trim() === '') {
    return 'El correo electrónico es obligatorio';
  }
  const clean_email = email_address.trim().toLowerCase();
  const basic_email_regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!basic_email_regex.test(clean_email)) {
    return 'Formato de correo electrónico inválido';
  }
  if (!ACCEPTED_DOMAINS.some(domain => clean_email.endsWith(domain))) {
    return 'Solo se permiten correos corporativos (@ab-inbev.com o @gmodelo.com.mx)';
  }
  return null;
}

/**
 * Obtiene mensaje de error de correo para inicio de sesión
 * @param {string} email_address
 * @returns {string|null}
 */
export function get_login_email_error(email_address) {
  return get_email_error(email_address);
}

/**
 * Obtiene mensaje de error detallado para la contraseña
 * @param {string} password_value
 * @returns {string|null}
 */
export function get_password_error(password_value) {
  if (!password_value || password_value.trim() === '') {
    return 'La contraseña es obligatoria';
  }
  if (password_value.length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres';
  }
  if (!/[A-Z]/.test(password_value)) {
    return 'Debe incluir al menos una letra mayúscula';
  }
  if (!/[0-9]/.test(password_value)) {
    return 'Debe incluir al menos un número';
  }
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password_value)) {
    return 'Debe incluir al menos un carácter especial';
  }
  return null;
}

export { ALLOWED_EMAIL_DOMAIN };
