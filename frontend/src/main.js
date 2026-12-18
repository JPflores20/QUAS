/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * main.js
 * [ES] Punto de entrada principal de la SPA QUAS Lab: estilos, firma digital,
 *      sincronización Firestore y tabla completa de rutas con guardias de sesión.
 * [EN] SPA entrypoint: stylesheets, digital signature, Firestore sync, and route guards.
 *
 * MAPA DE RUTAS / ROUTE MAP:
 *  - #/login          (Pública / Guest)   -> autenticacion_auth/login_page.js
 *  - #/register       (Pública / Pausada) -> autenticacion_auth/register_page.js
 *  - #/home           (Privada / Auth)    -> paginas_pages/tablero_dashboard/home_page.js
 *  - #/mostos         (Privada / Auth)    -> paginas_pages/procesos_processes/mostos_page.js
 *  - #/fermentaciones (Privada / Auth)    -> paginas_pages/procesos_processes/fermentacion_page.js
 *  - #/reposos        (Privada / Auth)    -> paginas_pages/procesos_processes/reposos_page.js
 *  - #/integrado      (Privada / Auth)    -> paginas_pages/procesos_processes/integrado_page.js
 *  - #/captura        (Privada / Oculta)  -> paginas_pages/captura_datos_entry/data_entry_page.js
 *  Guía de mantenimiento y errores: /GUIA_DESARROLLADOR_ERRORES.md
 */

import './estilos_styles/variables.css';
import './estilos_styles/global.css';
import './estilos_styles/components.css';
import './estilos_styles/auth.css';
import './estilos_styles/dashboard.css';
import './estilos_styles/tables.css';
import './estilos_styles/layout.css';
import './estilos_styles/category_sidebar.css';
import './estilos_styles/dark_mode.css';
import './utilidades_utils/graficas_charts/chart_plugins.js';

import { init_digital_signature } from './utilidades_utils/seguridad_security/digital_signature.js';
import { init_emoji_icon_renderer } from './utilidades_utils/nucleo_core/emoji_to_icons.js';
import { register_route, register_fallback_route, initialize_router, navigate_to, get_current_route } from './utilidades_utils/nucleo_core/router.js';
import { get_current_user, logout_user } from './autenticacion_auth/auth_service.js';
import { is_firebase_configured, auth_service } from './configuracion_config/firebase_config.js';
import { onAuthStateChanged } from 'firebase/auth';
import { render_login_page } from './autenticacion_auth/login_page.js';
import { render_register_page } from './autenticacion_auth/register_page.js';
import { render_home_page } from './paginas_pages/tablero_dashboard/home_page.js';
import { render_mostos_page } from './paginas_pages/procesos_processes/mostos_page.js';
import { render_fermentacion_page } from './paginas_pages/procesos_processes/fermentacion_page.js';
import { render_integrado_page } from './paginas_pages/procesos_processes/integrado_page.js';
import { render_reposos_page } from './paginas_pages/procesos_processes/reposos_page.js';
import { render_data_entry_page } from './paginas_pages/captura_datos_entry/data_entry_page.js';
import { initialize_background_sync } from './servicios_datos_services/data_service.js';

// 1. Sellar firma digital del creador (verificado en frontend/tests/digital_signature.test.js)
init_digital_signature();

// 2. Activar escuchadores singleton de Firestore (_consolidated_datasets)
initialize_background_sync();

/**
 * Guardia de rutas privadas: si no existe sesión activa, redirige a #/login.
 * @param {Function} page_render_function - Controlador de la vista solicitada
 * @returns {Function}
 */
function require_auth(page_render_function) {
  return function (container_element) {
    const current_authenticated_user = get_current_user();
    if (!current_authenticated_user) {
      navigate_to('/login');
      return;
    }
    page_render_function(container_element);
  };
}

/**
 * Guardia de rutas públicas: si ya hay sesión activa, evita mostrar login y lleva a #/home.
 * @param {Function} page_render_function - Controlador de la vista pública
 * @returns {Function}
 */
function require_guest(page_render_function) {
  return function (container_element) {
    const current_authenticated_user = get_current_user();
    if (current_authenticated_user) {
      navigate_to('/home');
      return;
    }
    page_render_function(container_element);
  };
}

// 3. Registro centralizado de rutas SPA
register_route('/login', require_guest(render_login_page));
register_route('/register', require_guest(render_register_page));
register_route('/home', require_auth(render_home_page));
register_route('/mostos', require_auth(render_mostos_page));
register_route('/fermentaciones', require_auth(render_fermentacion_page));
register_route('/integrado', require_auth(render_integrado_page));
register_route('/reposos', require_auth(render_reposos_page));
register_route('/captura', require_auth(render_data_entry_page));

// Fallback SPA: cualquier hash desconocido redirige a #/home (con sesión) o #/login (sin sesión)
register_fallback_route(() => {
  navigate_to(get_current_user() ? '/home' : '/login');
});

// 4. Arranque inicial del DOM: tema visual, ruta por defecto e inicialización del router
document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem('quas_theme_mode') === 'dark') {
    document.body.classList.add('dark_mode_active');
  }

  get_current_route();
  const current_user = get_current_user();

  if (!window.location.hash || window.location.hash === '#/') {
    navigate_to(current_user ? '/home' : '/login');
  }

  initialize_router();

  // Reemplaza emoticones por íconos SVG en todas las vistas (estáticas y dinámicas).
  init_emoji_icon_renderer();
  // En esta parte validé la sesión real y verificada de Firebase Auth tras la hidratación inicial para evitar sesiones fantasma o sin PIN verificado.
  if (is_firebase_configured && auth_service) {
    onAuthStateChanged(auth_service, (firebase_user) => {
      const ruta_actual = get_current_route();
      const esta_verificado = Boolean(firebase_user && firebase_user.emailVerified);
      if (!esta_verificado && ruta_actual !== '/login' && ruta_actual !== '/register') {
        logout_user().finally(() => navigate_to('/login'));
      }
    });
  }
});
