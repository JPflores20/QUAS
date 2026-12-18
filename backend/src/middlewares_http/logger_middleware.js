/**
 * En esta parte desarrollé: pROPIEDAD INTELECTUAL: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 */

/**
 * logger_middleware.js
 * Registrador de solicitudes HTTP para trazabilidad y depuración en desarrollo
 */

/**
 * Middleware de registro de peticiones HTTP en consola
 * @param {import('express').Request} request
 * @param {import('express').Response} response
 * @param {import('express').NextFunction} next_function
 */
export function logger_middleware(request, response, next_function) {
  const request_start_timestamp = Date.now();
  const request_method = request.method;
  const request_url = request.originalUrl || request.url;

  response.on('finish', () => {
    const elapsed_milliseconds = Date.now() - request_start_timestamp;
    const response_status_code = response.statusCode;
    console.log(`[QUAS-API] ${request_method} ${request_url} -> ${response_status_code} (${elapsed_milliseconds}ms)`);
  });

  next_function();
}
