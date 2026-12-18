/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * cors_middleware.js
 * Política CORS con lista blanca multi-origen (incluye Excel Web / SharePoint)
 * y rechazo explícito HTTP 403 para orígenes externos no autorizados.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import cors from 'cors';
import { environment_configuration } from '../configuracion_config/environment_config.js';

const MICROSOFT_EXCEL_WEB_ORIGIN_REGEX = /^https:\/\/([a-z0-9-]+\.)*(officeapps\.live\.com|sharepoint\.com|office\.com|office\.net)$/i;

/**
 * Construye la lista blanca consolidada de orígenes autorizados desde entorno.
 * @returns {Array<string>} Arreglo único de orígenes válidos
 */
export function build_allowed_cors_origins() {
  const raw_origins_list = [
    process.env.ALLOWED_ORIGINS,
    process.env.FRONTEND_URL,
    environment_configuration.cors_allowed_origin
  ]
    .filter(Boolean)
    .flatMap(origin_entry => String(origin_entry).split(','))
    .map(origin_item => origin_item.trim())
    .filter(Boolean);

  const default_safe_origins = [
    'http://localhost:5173',
    'https://localhost:5173',
    'https://proyecto-quas.web.app',
    'https://proyecto-quas.firebaseapp.com'
  ];

  return [...new Set([...default_safe_origins, ...raw_origins_list])];
}

const base_cors_middleware = cors({
  origin: (request_origin, callback_function) => {
    const allowed_origins_list = build_allowed_cors_origins();

    // Permitir peticiones sin Origin (curl/health), lista blanca o dominios oficiales Microsoft Excel Web
    if (
      !request_origin ||
      request_origin === 'null' ||
      allowed_origins_list.includes('*') ||
      allowed_origins_list.includes(request_origin) ||
      MICROSOFT_EXCEL_WEB_ORIGIN_REGEX.test(request_origin)
    ) {
      return callback_function(null, true);
    }

    const cors_denied_error = new Error(`Origen no permitido por política CORS: ${request_origin}`);
    cors_denied_error.statusCode = 403;
    cors_denied_error.code = 'CORS_ORIGIN_DENIED';
    return callback_function(cors_denied_error);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-quas-sync-key', 'x-workbook-name']
});

/**
 * Middleware CORS defensivo con soporte de Private Network Access para Excel Web -> localhost.
 */
export function cors_middleware(request, response, next) {
  if (request.headers['access-control-request-private-network'] === 'true') {
    response.setHeader('Access-Control-Allow-Private-Network', 'true');
  }
  return base_cors_middleware(request, response, next);
}
