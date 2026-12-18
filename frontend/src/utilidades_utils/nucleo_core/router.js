/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * router.js
 * Router SPA reactivo con transición suave y barra de progreso
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { start_top_progress, complete_top_progress } from '../../componentes_components/interfaz_layout/loading_spinner.js';

const registered_routes = {};
let fallback_route_handler = null;
let current_route_path = '';

/**
 * Registra una ruta
 * @param {string} route_path
 * @param {Function} render_function
 */
export function register_route(route_path, render_function) {
  registered_routes[route_path] = render_function;
}

/**
 * Registra un manejador por defecto para rutas inexistentes (evita pantalla en blanco).
 * @param {Function} fallback_function - Función invocada ante rutas desconocidas
 */
export function register_fallback_route(fallback_function) {
  fallback_route_handler = fallback_function;
}

/**
 * Navega a una ruta específica sin recarga
 * @param {string} route_path
 */
export function navigate_to(route_path) {
  if (window.location.hash !== `#${route_path}`) {
    window.location.hash = route_path;
  }
}

/**
 * Obtiene la ruta actual
 * @returns {string}
 */
export function get_current_route() {
  return window.location.hash.slice(1) || '/login';
}

/**
 * Maneja el cambio de ruta de forma asíncrona con animación fluida
 */
function _handle_route_change() {
  const requested_path = get_current_route();
  if (requested_path === current_route_path) return;

  current_route_path = requested_path;
  start_top_progress();

  const render_function = registered_routes[requested_path];
  const app_container = document.getElementById('app');

  if (render_function && app_container) {
    try {
      render_function(app_container);
    } catch (err) {
      console.error('[ROUTER] Error renderizando ruta:', requested_path, err);
    } finally {
      complete_top_progress();
    }
  } else {
    complete_top_progress();
    if (typeof fallback_route_handler === 'function') {
      fallback_route_handler(requested_path);
    }
  }
}

/**
 * Inicializa el router
 */
export function initialize_router() {
  window.addEventListener('hashchange', _handle_route_change);
  _handle_route_change();
}

/**
 * Refresca la ruta actual
 */
export function refresh_current_route() {
  current_route_path = '';
  _handle_route_change();
}
