/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * app.js
 * [ES] Ensamble principal de Express y mapa de flujo de cada petición HTTP.
 * [EN] Main Express assembly and HTTP request lifecycle pipeline.
 *
 * MAPA DE FLUJO Y CÓDIGOS DE ERROR / REQUEST FLOW & ERROR SIGNALS:
 *  Paso 1 -> Helmet + Permissions-Policy (cabeceras defensivas)
 *  Paso 2 -> CORS (error 403 CORS_ORIGIN_DENIED si el origen no está en lista blanca)
 *  Paso 3 -> Rate Limit global (error 429 RATE_LIMIT_EXCEEDED si supera cuota IP)
 *  Paso 4 -> express.json (error 400 SECURITY_VIOLATION_PROTOTYPE_POLLUTION si envía __proto__)
 *  Paso 5 -> input_sanitizer_middleware (error 400 NOSQL_INJECTION / XSS / PATH_TRAVERSAL)
 *  Paso 6 -> Rutas API v1 + Auth JWT (401/403/503) + Validadores (400) + RBAC (403)
 *  Paso 7 -> Catch-all 404 (ROUTE_NOT_FOUND)
 *  Paso 8 -> error_handler_middleware (normalización global sin fugas de stack en prod)
 *  Referencia completa: /GUIA_DESARROLLADOR_ERRORES.md
 */

import express from 'express';
import { environment_configuration } from './configuracion_config/environment_config.js';
import { cors_middleware } from './seguridad_security/cors_middleware.js';
import { logger_middleware } from './middlewares_http/logger_middleware.js';
import { error_handler_middleware } from './middlewares_http/error_handler.js';
import { health_router } from './rutas_routes/health_routes.js';
import { auth_security_router } from './rutas_routes/auth_security_routes.js';
import { data_router } from './rutas_routes/data_routes.js';
import { sync_router } from './rutas_routes/sync_routes.js';
import {
  helmet_security_middleware,
  permissions_policy_middleware,
  api_rate_limiter,
  sync_rate_limiter,
  input_sanitizer_middleware
} from './seguridad_security/security_middleware.js';
import {
  require_firebase_auth,
  require_sync_or_firebase_auth
} from './seguridad_security/auth_middleware.js';

export const express_application = express();
// En esta parte habilité trust proxy (1 salto) para leer la IP real detrás del balanceador de Render.
express_application.set('trust proxy', 1);

// PASO 1: Cabeceras HTTP defensivas (CSP, HSTS preload, X-Frame-Options: DENY, Permissions-Policy)
express_application.disable('x-powered-by');
express_application.use(helmet_security_middleware);
express_application.use(permissions_policy_middleware);

// PASO 2: CORS multi-origen (HTTP 403 si falla) + Limitador global anti-DDoS (HTTP 429)
express_application.use(cors_middleware);
express_application.use(api_rate_limiter);

// PASO 3: Parser JSON seguro (límite 2 MB) con bloqueo temprano de Prototype Pollution (HTTP 400)
express_application.use(express.json({
  limit: '2mb',
  verify: (request, response, raw_buffer) => {
    if (raw_buffer && (raw_buffer.includes('"__proto__"') || raw_buffer.includes('"constructor"') || raw_buffer.includes('"prototype"'))) {
      // SEÑAL HTTP 400: Se dispara si el JSON intenta contaminar Object.prototype
      const security_error = new Error('Solicitud rechazada por filtros de ciberseguridad (Prototype Pollution)');
      security_error.status = 400;
      security_error.code = 'SECURITY_VIOLATION_PROTOTYPE_POLLUTION';
      throw security_error;
    }
  }
}));
express_application.use(express.urlencoded({ extended: true, limit: '2mb' }));

// PASO 4: Sanitizador anti-inyección (HTTP 400 ante NoSQL $ne/$gt, XSS <script> o Path Traversal ../)
express_application.use(input_sanitizer_middleware);

// PASO 5: Bitácora HTTP (método, URL, código de estado y latencia en ms)
express_application.use(logger_middleware);

// PASO 6: Montaje de rutas REST API v1 con sus guardias correspondientes
const api_base_prefix = environment_configuration.api_prefix;
express_application.use(`${api_base_prefix}/health`, health_router);                                          // Pública (monitoreo)
express_application.use(`${api_base_prefix}/auth`, auth_security_router);                                     // Auth rate-limit (429) + reglas @ab-inbev.com (400)
express_application.use(`${api_base_prefix}/data`, require_firebase_auth, data_router);                       // JWT Firebase (401/403) + IDs/esquemas (400)
express_application.use(`${api_base_prefix}/sync`, sync_rate_limiter, require_sync_or_firebase_auth, sync_router); // Botón Excel (Office Script / VBA) x-quas-sync-key o JWT

// Ruta raíz informativa
express_application.get('/', (request, response) => {
  response.status(200).json({
    project: 'QUAS Quality Assurance API',
    version: '1.0.0',
    documentation_endpoint: `${api_base_prefix}/health`,
    error_guide: 'GUIA_DESARROLLADOR_ERRORES.md'
  });
});

// PASO 7: SEÑAL HTTP 404 — Endpoint inexistente (revisa prefijo /api/v1 y método HTTP)
express_application.use((request, response) => {
  response.status(404).json({
    success: false,
    code: 'ROUTE_NOT_FOUND',
    message: `Ruta no encontrada: ${request.method} ${request.originalUrl}`,
    hint: 'Verifica el prefijo /api/v1 y consulta GUIA_DESARROLLADOR_ERRORES.md'
  });
});

// PASO 8: Manejador global de errores (normaliza 400, 403 CORS y 500)
express_application.use(error_handler_middleware);
