/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * auth_pin_client.js
 * [ES] Cliente unificado de flujos PIN: usa REST API Express/Render por defecto
 *      (compatible con Firebase Spark gratuito) o Cloud Functions si se configura Blaze/emulador.
 * [EN] Unified PIN auth client targeting Express REST API (Spark-compatible) or Functions.
 */

import { httpsCallable } from 'firebase/functions';
import { API_BASE_URL } from '../configuracion_config/api_config.js';
import { auth_service, functions_service } from '../configuracion_config/firebase_config.js';
import { get_email_error, get_password_error } from './validators.js';

const SIX_DIGIT_PIN_REGEX = /^\d{6}$/;

const PIN_REST_ROUTES = Object.freeze({
  requestEmailVerificationPin: { path: '/auth/pin/request-verification', require_id_token: true },
  verifyEmailPin: { path: '/auth/pin/verify-email', require_id_token: false },
  requestPasswordResetPin: { path: '/auth/pin/request-reset', require_id_token: false },
  verifyPasswordResetPin: { path: '/auth/pin/verify-reset', require_id_token: false },
  confirmPasswordResetWithPin: { path: '/auth/pin/confirm-reset', require_id_token: false }
});

function should_use_cloud_functions() {
  const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  return String(env.VITE_PIN_PROVIDER || '').toLowerCase() === 'functions'
    || String(env.VITE_USE_FIREBASE_EMULATORS || '').toLowerCase() === 'true';
}

function format_pin_http_error(status, body, base_url, route_path) {
  if (status === 404) {
    const endpoint = `${base_url}${route_path}`;
    const is_local = /localhost|127\.0\.0\.1/i.test(base_url);
    return is_local
      ? `Endpoint PIN no encontrado en ${endpoint}. Cierra procesos previos en el puerto 5050 y reinicia "npm run dev".`
      : `Endpoint PIN no encontrado en ${endpoint}. Redespliega el backend en Render o reinicia "npm run dev" en local para usar localhost:5050.`;
  }
  return body.message || body.error || `Error HTTP ${status}`;
}

async function invoke_backend_pin_rest(callable_name, payload, deps = {}) {
  const route = PIN_REST_ROUTES[callable_name];
  if (!route) throw new Error(`Operación PIN no soportada: ${callable_name}`);
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (route.require_id_token) {
    const active_auth = deps.auth || auth_service;
    const token = await active_auth?.currentUser?.getIdToken?.();
    if (!token) throw new Error('Sesión temporal inválida al solicitar PIN de verificación.');
    headers.Authorization = `Bearer ${token}`;
  }
  const base_url = deps.api_base_url || API_BASE_URL;
  const http_fetch = deps.fetch_impl || globalThis.fetch;
  const response = await http_fetch(`${base_url}${route.path}`, { method: 'POST', headers, body: JSON.stringify(payload || {}) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(format_pin_http_error(response.status, body, base_url, route.path));
    err.code = body.code || `HTTP_${response.status}`;
    err.details = body.details || { code: err.code };
    throw err;
  }
  return body;
}

/** Invoca operación PIN vía inyección de pruebas, Express Backend REST o Cloud Functions. */
export async function invoke_pin_callable(callable_name, payload = {}, deps = {}) {
  if (typeof deps.call_function === 'function') return deps.call_function(callable_name, payload);
  if (deps.use_functions ?? should_use_cloud_functions()) {
    const fn_service = deps.functions || functions_service;
    if (!fn_service) throw new Error('Servicio Cloud Functions no disponible en modo local');
    const response = await httpsCallable(fn_service, callable_name)(payload);
    return response?.data || {};
  }
  return invoke_backend_pin_rest(callable_name, payload, deps);
}

/** Valida el PIN de 6 dígitos de verificación de correo en servidor. */
export async function verify_email_pin(email_address, pin_code, deps = {}) {
  const email_error = get_email_error(email_address);
  if (email_error) throw new Error(email_error);
  const clean_pin = String(pin_code || '').trim();
  if (!SIX_DIGIT_PIN_REGEX.test(clean_pin)) throw new Error('Ingresa un PIN numérico válido de 6 dígitos');
  return invoke_pin_callable('verifyEmailPin', { email: email_address.trim().toLowerCase(), pin: clean_pin }, deps);
}

/** Paso 1 recuperación: solicita PIN numérico de 6 dígitos (anti-enumeración). */
export async function request_password_reset_pin(email_address, deps = {}) {
  const email_error = get_email_error(email_address);
  if (email_error) throw new Error(email_error);
  return invoke_pin_callable('requestPasswordResetPin', { email: email_address.trim().toLowerCase() }, deps);
}

/** Paso 2 recuperación: valida el PIN de 6 dígitos y obtiene resetToken temporal. */
export async function verify_password_reset_pin(email_address, pin_code, deps = {}) {
  const email_error = get_email_error(email_address);
  if (email_error) throw new Error(email_error);
  const clean_pin = String(pin_code || '').trim();
  if (!SIX_DIGIT_PIN_REGEX.test(clean_pin)) throw new Error('Ingresa un PIN numérico válido de 6 dígitos');
  return invoke_pin_callable('verifyPasswordResetPin', { email: email_address.trim().toLowerCase(), pin: clean_pin }, deps);
}

/** Paso 3 recuperación: confirma nueva contraseña usando resetToken de un solo uso. */
export async function confirm_password_reset_with_pin(email_address, reset_token, new_password, deps = {}) {
  const email_error = get_email_error(email_address);
  if (email_error) throw new Error(email_error);
  if (!reset_token) throw new Error('Sesión de validación de PIN faltante');
  const password_error = get_password_error(new_password);
  if (password_error) throw new Error(password_error);
  return invoke_pin_callable('confirmPasswordResetWithPin', {
    email: email_address.trim().toLowerCase(),
    resetToken: String(reset_token).trim(),
    newPassword: new_password
  }, deps);
}
