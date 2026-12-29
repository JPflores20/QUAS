/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * auth_pin_routes.js
 * [ES] Rutas REST `/api/v1/auth/pin/*` para verificación de correo y recuperación en 3 pasos
 *      con PIN de 6 dígitos usando Firebase Spark + Express/Render gratuito.
 * [EN] Express REST routes for Spark-free 6-digit PIN email verification and 3-step reset.
 */

import { Router } from 'express';
import { resolve_required_pin_pepper } from '../configuracion_config/environment_config.js';
import { auth_rate_limiter } from '../seguridad_security/security_middleware.js';
import { firebase_admin_auth, firestore_admin_db } from '../servicios_services/nube_firebase/firebase_admin_service.js';
import { create_pin_store_service } from '../servicios_services/autenticacion_pin/pin_store_service.js';
import { send_pin_email } from '../servicios_services/autenticacion_pin/pin_email_sender.js';
import { create_pin_http_handlers } from '../servicios_services/autenticacion_pin/pin_http_handlers.js';

function send_pin_error(response, error_pin) {
  const status = Number(error_pin?.status) || 500;
  const code = error_pin?.code || 'INTERNAL_PIN_ERROR';
  return response.status(status).json({
    success: false,
    code,
    message: error_pin?.message || 'No se pudo procesar el código PIN.',
    details: error_pin?.details || { code }
  });
}

function resolve_handlers(deps = {}) {
  const db = 'db' in deps ? deps.db : firestore_admin_db;
  const auth = 'auth' in deps ? deps.auth : firebase_admin_auth;
  if (!db || !auth) return null;
  if (deps.handlers) return { auth, handlers: deps.handlers };
  const pin_service = deps.pin_service || create_pin_store_service({
    db,
    send_email: deps.send_email || send_pin_email,
    pepper: typeof deps.pepper === 'string' ? deps.pepper : resolve_required_pin_pepper(),
    now_fn: deps.now_fn
  });
  return { auth, handlers: create_pin_http_handlers({ db, auth, pin_service }) };
}

/**
 * Construye router de endpoints PIN con inyección opcional de dependencias y caché de handlers.
 *
 * @param {Object} [deps={}] Dependencias opcionales para pruebas o entorno personalizado.
 * @returns {import('express').Router} Router Express configurado para autenticación PIN.
 */
export function create_auth_pin_router(deps = {}) {
  const router = Router();
  const limiter = deps.rate_limiter || auth_rate_limiter;
  // Cache resolved service/handler bundle at router creation so requests do not re-instantiate services.
  let cached_bundle = resolve_handlers(deps);

  const ensure_ready = (response) => {
    if (!cached_bundle) {
      cached_bundle = resolve_handlers(deps);
    }
    if (!cached_bundle) {
      response.status(503).json({
        success: false,
        code: 'AUTH_SERVICE_UNAVAILABLE',
        message: 'Falta configurar backend/service_account_key.json o FIREBASE_SERVICE_ACCOUNT_JSON en el backend para gestionar PINs.',
        details: { code: 'AUTH_SERVICE_UNAVAILABLE' }
      });
      return null;
    }
    return cached_bundle;
  };

  router.post('/request-verification', limiter, async (request, response) => {
    const bundle = ensure_ready(response);
    if (!bundle) return undefined;
    const auth_header = request.headers.authorization || '';
    const token = auth_header.startsWith('Bearer ') ? auth_header.slice(7).trim() : '';
    if (!token) {
      return response.status(401).json({
        success: false,
        code: 'UNAUTHENTICATED',
        message: 'Debes iniciar sesión para solicitar el PIN de verificación.',
        details: { code: 'UNAUTHENTICATED' }
      });
    }

    let decoded_claims;
    try {
      decoded_claims = await bundle.auth.verifyIdToken(token);
    } catch (_error_token) {
      return response.status(401).json({
        success: false,
        code: 'INVALID_AUTH_TOKEN',
        message: 'Token de sesión inválido o expirado.',
        details: { code: 'INVALID_AUTH_TOKEN' }
      });
    }

    // Keep business/delivery error handling isolated so 403/429/500 responses are never masked as 401.
    try {
      const payload_respuesta = await bundle.handlers.request_email_verification_pin(decoded_claims.uid);
      return response.status(200).json(payload_respuesta);
    } catch (error_solicitud_pin) {
      return send_pin_error(response, error_solicitud_pin);
    }
  });

  const bind_public = (path_name, handler_name) => {
    router.post(path_name, limiter, async (request, response) => {
      const bundle = ensure_ready(response);
      if (!bundle) return undefined;
      try {
        const payload_respuesta = await bundle.handlers[handler_name](request.body || {});
        return response.status(200).json(payload_respuesta);
      } catch (error_pin) {
        return send_pin_error(response, error_pin);
      }
    });
  };

  bind_public('/verify-email', 'verify_email_pin');
  bind_public('/request-reset', 'request_password_reset_pin');
  bind_public('/verify-reset', 'verify_password_reset_pin');
  bind_public('/confirm-reset', 'confirm_password_reset_with_pin');

  return router;
}

export const auth_pin_router = create_auth_pin_router();
