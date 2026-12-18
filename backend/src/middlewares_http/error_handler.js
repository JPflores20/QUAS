/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * error_handler.js
 * [ES] Manejador global centralizado de errores HTTP con trazabilidad para desarrollo.
 * [EN] Centralized global HTTP error handler without stack leaks in production.
 *
 * SEÑALES QUE PROCESA / HANDLED SIGNALS:
 *  - HTTP 403 (CORS_ORIGIN_DENIED): origen bloqueado en seguridad_security/cors_middleware.js
 *  - HTTP 400 (SECURITY_VIOLATION_PROTOTYPE_POLLUTION): lanzado en app.js verify JSON
 *  - HTTP 500 (INTERNAL_ERROR): error no controlado en servicios o Firestore
 */

/**
 * Captura y normaliza errores HTTP de la API.
 * @param {Error} error_instance - Excepción capturada por Express
 * @param {import('express').Request} request - Solicitud HTTP
 * @param {import('express').Response} response - Respuesta HTTP
 * @param {import('express').NextFunction} next_function - Siguiente middleware
 */
export function error_handler_middleware(error_instance, request, response, next_function) {
  const is_cors_error = error_instance?.code === 'CORS_ORIGIN_DENIED';
  const error_status_code = is_cors_error ? 403 : (error_instance.statusCode || error_instance.status || 500);
  const is_production = process.env.NODE_ENV === 'production';

  console.error(`[QUAS-ERROR] HTTP ${error_status_code} (${error_instance.code || 'INTERNAL_ERROR'}):`, error_instance.message);

  response.status(error_status_code).json({
    success: false,
    status_code: error_status_code,
    code: error_instance.code || 'INTERNAL_ERROR',
    message: is_production && error_status_code === 500
      ? 'Error interno del servidor'
      : (error_instance.message || 'Error interno del servidor'),
    documentation_ref: 'GUIA_DESARROLLADOR_ERRORES.md',
    timestamp: new Date().toISOString(),
    stack: is_production ? undefined : error_instance.stack
  });
}
