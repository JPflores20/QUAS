/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * app_shell.js
 * Layout maestro SPA persistente: asegura que el Navbar superior y el Sidebar
 * permanezcan fijos e idénticos en todas las vistas sin parpadeos ni recargas.
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { render_navbar } from '../../componentes_components/interfaz_layout/navbar.js';
import { render_sidebar, update_sidebar_active_state } from '../../componentes_components/interfaz_layout/sidebar.js';

/**
 * Garantiza que la estructura base de la aplicación (Navbar y Sidebar) exista de forma persistente.
 * Solo actualiza el área de contenido principal al navegar entre vistas.
 * 
 * @param {string} route - Ruta actual (ej: '/home', '/fermentaciones')
 * @param {string} title - Título para el navbar superior
 * @param {string} subtitle - Subtítulo descriptivo
 * @returns {{ content_area: HTMLElement, category_container: HTMLElement }}
 */
export function ensure_app_shell(route, title = 'QUAS Lab — Control de Calidad', subtitle = 'Monitoreo de Procesos Cerveceros') {
  const app_el = document.getElementById('app');
  let main_layout = document.getElementById('main_app_layout');

  if (!main_layout || !document.getElementById('navbar_container') || !document.getElementById('main_content_area')) {
    // Montaje inicial de la arquitectura unificada SPA
    app_el.innerHTML = `
      <div class="app_layout" id="main_app_layout">
        <div id="navbar_container"></div>
        <div class="main_container" id="app_main_container">
          <div id="sidebar_container"></div>
          <div id="category_sidebar_container" style="display: none;"></div>
          <main class="content_area" id="main_content_area"></main>
        </div>
      </div>
    `;

    // Renderizar Navbar y Sidebar permanentes
    render_navbar(document.getElementById('navbar_container'), {
      title,
      subtitle,
      controls_type: 'none'
    });

    render_sidebar(document.getElementById('sidebar_container'));
  } else {
    // La barra superior y el sidebar ya existen: NO se destruyen ni recargan
    const title_el = document.getElementById('navbar_page_title');
    if (title_el) title_el.textContent = title;

    const sub_el = document.getElementById('navbar_dynamic_subtitle');
    if (sub_el) sub_el.textContent = subtitle;

    update_sidebar_active_state();
  }

  const category_container = document.getElementById('category_sidebar_container');
  const content_area = document.getElementById('main_content_area');

  // Si estamos en el Dashboard (/home), ocultamos la sub-barra de categorías de tablas
  // Si estamos en Fermentaciones, Reposos o Integrado, la mostramos
  if (route === '/home') {
    if (category_container) category_container.style.display = 'none';
  } else {
    if (category_container) category_container.style.display = 'flex';
  }

  return {
    content_area,
    category_container
  };
}
