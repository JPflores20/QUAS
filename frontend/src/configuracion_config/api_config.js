/**
 * En esta parte desarrollé: pROPIEDAD INTELECTUAL: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 */

/**
 * api_config.js
 * Configuración centralizada de endpoints y cliente HTTP del backend
 */

/**
 * URL base del backend REST API en producción (Render), configurable vía Vite (.env).
 * En esta parte configuré el endpoint en la nube como destino por defecto para eliminar dependencias locales.
 */
export const API_BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || 'https://quas-lab-backend.onrender.com/api/v1';

/**
 * Realiza peticiones a la API del backend con cabeceras estándar
 * @param {string} endpoint_path - Ruta relativa del recurso (ej: '/health')
 * @param {RequestInit} [request_options={}] - Opciones de fetch
 * @returns {Promise<any>}
 */
export async function fetch_api_json(endpoint_path, request_options = {}) {
  const normalized_path = endpoint_path.startsWith('/') ? endpoint_path : `/${endpoint_path}`;
  const full_endpoint_url = `${API_BASE_URL}${normalized_path}`;

  const default_headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };

  const response = await fetch(full_endpoint_url, {
    ...request_options,
    headers: {
      ...default_headers,
      ...(request_options.headers || {})
    }
  });

  if (!response.ok) {
    const error_body = await response.json().catch(() => ({}));
    const error_message = error_body.message || `Error HTTP ${response.status}: ${response.statusText}`;
    throw new Error(error_message);
  }

  return response.json();
}
