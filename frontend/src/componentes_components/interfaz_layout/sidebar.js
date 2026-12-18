/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * sidebar.js
 * Sidebar de navegación lateral
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { navigate_to, get_current_route } from '../../utilidades_utils/nucleo_core/router.js';

/**
 * Renderiza el sidebar de navegación
 * @param {HTMLElement} container_element - Contenedor padre
 */
export function render_sidebar(container_element) {
  const current_route = get_current_route();

  const sidebar_html = `
    <aside class="sidebar" id="main_sidebar">
      <div class="sidebar_header">
        <div class="sidebar_brand">
          <span class="sidebar_logo">🔬</span>
          <span class="sidebar_brand_text">QUAS</span>
        </div>
      </div>

      <nav class="sidebar_nav">
        <ul class="sidebar_menu">
          <li class="sidebar_menu_item ${current_route === '/home' ? 'active' : ''}">
            <a href="#/home" class="sidebar_link" data-route="/home">
              <span class="sidebar_icon">📊</span>
              <span class="sidebar_text">Dashboard</span>
            </a>
          </li>

          <li class="sidebar_section_title">Análisis</li>

          <li class="sidebar_menu_item ${current_route === '/mostos' ? 'active' : ''}">
            <a href="#/mostos" class="sidebar_link" data-route="/mostos">
              <span class="sidebar_icon">🌾</span>
              <span class="sidebar_text">Mostos</span>
            </a>
          </li>

          <li class="sidebar_menu_item ${current_route === '/fermentaciones' ? 'active' : ''}">
            <a href="#/fermentaciones" class="sidebar_link" data-route="/fermentaciones">
              <span class="sidebar_icon">🧪</span>
              <span class="sidebar_text">Fermentaciones</span>
            </a>
          </li>

          <li class="sidebar_menu_item ${current_route === '/reposos' ? 'active' : ''}">
            <a href="#/reposos" class="sidebar_link" data-route="/reposos">
              <span class="sidebar_icon">⏳</span>
              <span class="sidebar_text">Reposos</span>
            </a>
          </li>

          <li class="sidebar_menu_item ${current_route === '/integrado' ? 'active' : ''}">
            <a href="#/integrado" class="sidebar_link" data-route="/integrado">
              <span class="sidebar_icon">🍺</span>
              <span class="sidebar_text">Integrado (BBT)</span>
            </a>
          </li>
        </ul>
      </nav>

      <div class="sidebar_footer">
        <p class="sidebar_footer_text">Compañía Cervecera de Zacatecas</p>
        <p class="sidebar_footer_version">v1.0.0</p>
        <div class="sidebar_creator_badge" id="sidebar_creator_badge">
          <span class="sidebar_creator_label">Desarrollado por:</span>
          <span class="sidebar_creator_name" id="sidebar_creator_signature">Ing. José Eduardo Ureño Flores</span>
        </div>
      </div>
    </aside>
  `;

  container_element.innerHTML = sidebar_html;
}

/**
 * Actualiza el estado activo del sidebar según la ruta actual
 */
export function update_sidebar_active_state() {
  const current_route = get_current_route();
  const all_menu_items = document.querySelectorAll('.sidebar_menu_item');

  all_menu_items.forEach(menu_item => {
    const link_element = menu_item.querySelector('.sidebar_link');
    if (link_element) {
      const item_route = link_element.getAttribute('data-route');
      if (item_route === current_route) {
        menu_item.classList.add('active');
      } else {
        menu_item.classList.remove('active');
      }
    }
  });
}
