/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * auth_security_routes.js
 * Endpoints endurecidos para validación de políticas corporativas y consulta de sesión.
 * Protegidos por auth_rate_limiter (anti-fuerza bruta) y validación estricta de esquemas.
 *
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { Router } from 'express';
import { auth_rate_limiter } from '../seguridad_security/security_middleware.js';
import { validate_corporate_auth_payload } from '../seguridad_security/request_validators.js';
import { require_firebase_auth } from '../seguridad_security/auth_middleware.js';
import { auth_pin_router } from './auth_pin_routes.js';

export const auth_security_router = Router();
auth_security_router.use('/pin', auth_pin_router);

/**
 * POST /api/v1/auth/validate-credentials
 * [ES] Valida en servidor la regla de negocio (@ab-inbev.com + contraseña robusta).
 *      Posibles códigos HTTP de respuesta:
 *      - HTTP 200: credenciales conformes con la política corporativa.
 *      - HTTP 400 (INVALID_AUTH_PAYLOAD): correo no corporativo o contraseña débil (ver request_validators.js L94-L114).
 *      - HTTP 400 (SECURITY_VIOLATION_*): intento de inyección NoSQL/XSS/Prototype Pollution (security_middleware.js L154-L167).
 *      - HTTP 429 (AUTH_RATE_LIMIT_EXCEEDED): >15 intentos por IP en 15 minutos (security_middleware.js L85-L95).
 * [EN] Server-side corporate credential validation protected by brute-force limiter.
 */
auth_security_router.post(
  '/validate-credentials',
  auth_rate_limiter,
  validate_corporate_auth_payload,
  (request, response) => {
    const clean_email = request.body.email.trim().toLowerCase();
    return response.status(200).json({
      success: true,
      message: 'Credenciales conformes con las políticas de seguridad corporativas.',
      corporate_domain_verified: true,
      email: clean_email
    });
  }
);

/**
 * GET /api/v1/auth/session-info
 * [ES] Devuelve los metadatos básicos de la sesión Firebase autenticada.
 *      Posibles códigos HTTP de respuesta:
 *      - HTTP 200: metadatos del usuario (o authenticated: false en modo desarrollo sin REQUIRE_AUTH).
 *      - HTTP 401 (AUTH_REQUIRED / INVALID_AUTH_TOKEN): falta token o JWT expirado/alterado (auth_middleware.js L115-L130).
 *      - HTTP 403 (FORBIDDEN_EMAIL_DOMAIN): correo autenticado ajeno a @ab-inbev.com (auth_middleware.js L105-L110).
 *      - HTTP 503 (AUTH_SERVICE_UNAVAILABLE): falta service_account_key.json en backend/ (auth_middleware.js L95-L101).
 * [EN] Returns active Firebase session metadata guarded by require_firebase_auth.
 */
auth_security_router.get('/session-info', require_firebase_auth, (request, response) => {
  const active_user = request.authenticated_user || null;
  return response.status(200).json({
    success: true,
    authenticated: Boolean(active_user),
    user: active_user
      ? {
          uid: active_user.uid,
          email: active_user.email || null,
          role: active_user.role || 'operator'
        }
      : null
  });
});
