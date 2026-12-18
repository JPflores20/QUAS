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
import { auth_rate_limiter } from '../seguridad_security/security_middleware.js';
import { firebase_admin_auth, firestore_admin_db } from '../servicios_services/nube_firebase/firebase_admin_service.js';
import { create_pin_store_service } from '../servicios_services/autenticacion_pin/pin_store_service.js';
import { send_pin_email } from '../servicios_services/autenticacion_pin/pin_email_sender.js';
import { create_pin_http_handlers } from '../servicios_services/autenticacion_pin/pin_http_handlers.js';

function send_pin_error(response, err) {
  const status = Number(err?.status) || 500;
  const code = err?.code || 'INTERNAL_PIN_ERROR';
  return response.status(status).json({
    success: false,
    code,
    message: err?.message || 'No se pudo procesar el código PIN.',
    details: err?.details || { code }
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
    pepper: process.env.AUTH_PIN_SECRET || '',
    now_fn: deps.now_fn
  });
  return { auth, handlers: create_pin_http_handlers({ db, auth, pin_service }) };
}

/** Construye router de endpoints PIN con inyección opcional de dependencias para pruebas. */
export function create_auth_pin_router(deps = {}) {
  const router = Router();
  const limiter = deps.rate_limiter || auth_rate_limiter;

  const ensure_ready = (response) => {
    const bundle = resolve_handlers(deps);
    if (!bundle) {
      response.status(503).json({
        success: false,
        code: 'AUTH_SERVICE_UNAVAILABLE',
        message: 'Falta configurar backend/service_account_key.json o FIREBASE_SERVICE_ACCOUNT_JSON en el backend para gestionar PINs.',
        details: { code: 'AUTH_SERVICE_UNAVAILABLE' }
      });
      return null;
    }
    return bundle;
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
    try {
      const decoded = await bundle.auth.verifyIdToken(token);
      const data = await bundle.handlers.request_email_verification_pin(decoded.uid);
      return response.status(200).json(data);
    } catch (err) {
      if (!err?.status && !err?.details) {
        return response.status(401).json({ success: false, code: 'INVALID_AUTH_TOKEN', message: 'Token de sesión inválido o expirado.', details: { code: 'INVALID_AUTH_TOKEN' } });
      }
      return send_pin_error(response, err);
    }
  });

  const bind_public = (path_name, handler_name) => {
    router.post(path_name, limiter, async (request, response) => {
      const bundle = ensure_ready(response);
      if (!bundle) return undefined;
      try {
        const data = await bundle.handlers[handler_name](request.body || {});
        return response.status(200).json(data);
      } catch (err) {
        return send_pin_error(response, err);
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
