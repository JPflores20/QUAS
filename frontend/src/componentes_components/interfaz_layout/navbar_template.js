/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * navbar_template.js
 * Plantilla HTML estructurada para la barra de navegación superior y filtros.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { BRAND_DISPLAY_LIST } from '../../utilidades_utils/especificaciones_pts/constants.js';

/**
 * Genera el marcado HTML para los selectores de control de la barra.
 * @param {string} tipo_controles - Tipo de controles ('dashboard' | 'brand_filter')
 * @returns {string} Fragmento HTML con las opciones de control
 */
function generar_marcado_controles(tipo_controles) {
  if (tipo_controles === 'dashboard') {
    return `
      <div class="nav_control_item">
        <span class="nav_control_label">ETAPA:</span>
        <select id="stage_selector" class="nav_select" title="Seleccionar etapa de control">
          <option value="fermentacion" selected>🧪 Fermentación (En Tanque)</option>
          <option value="gob">🍺 Proyectado Envasado (GOB)</option>
        </select>
      </div>
      <div class="nav_control_item">
        <span class="nav_control_label">MARCA:</span>
        <select id="brand_selector" class="nav_select">
          ${BRAND_DISPLAY_LIST.map(marca_elemento => `<option value="${marca_elemento.key}">${marca_elemento.label}</option>`).join('')}
        </select>
      </div>
      <div class="nav_control_item">
        <span class="nav_control_label">PARÁMETRO:</span>
        <select id="parameter_selector" class="nav_select">
          <option value="extracto_aparente">Extracto Aparente (°P)</option>
          <option value="ph">pH</option>
          <option value="color" selected>Color (°ASBC)</option>
          <option value="alcohol_volumen">Alcohol en Vol (% v/v)</option>
          <option value="alcohol_peso">Alcohol en Peso (% p/p)</option>
          <option value="emo">E.M.O (°P)</option>
          <option value="rdf">Atenuación Real (RDF %)</option>
        </select>
      </div>
    `;
  }

  if (tipo_controles === 'brand_filter') {
    return `
      <div class="nav_control_item">
        <span class="nav_control_label">MARCA:</span>
        <select id="page_brand_filter" class="nav_select">
          <option value="TODAS">Todas las marcas</option>
          ${BRAND_DISPLAY_LIST.map(marca_elemento => `<option value="${marca_elemento.key}">${marca_elemento.label}</option>`).join('')}
        </select>
      </div>
    `;
  }

  return '';
}

/**
 * Construye la estructura HTML completa de la barra de navegación superior.
 * @param {string} titulo_pagina - Título principal mostrado en el encabezado
 * @param {string} subtitulo_pagina - Subtítulo descriptivo o estado dinámico
 * @param {string} tipo_controles - Tipo de selectores a incluir
 * @returns {string} Código HTML de la barra de navegación
 */
export function get_navbar_html(titulo_pagina, subtitulo_pagina, tipo_controles) {
  const controles_html = generar_marcado_controles(tipo_controles);

  return `
    <nav class="navbar" id="main_navbar">
      <div class="navbar_left">
        <div class="navbar_brand_area">
          <button class="navbar_toggle" id="sidebar_toggle_btn" title="Alternar menú lateral">☰</button>
          <div class="navbar_brand">
            <span class="navbar_logo">🔬</span>
            <span class="navbar_brand_name">QUAS <span class="navbar_brand_tag">Lab</span></span>
          </div>
        </div>

        <div class="navbar_titles_box">
          <h1 class="navbar_title" id="navbar_page_title">${titulo_pagina}</h1>
        </div>
      </div>

      <div class="navbar_right">
        <button class="navbar_theme_btn" id="navbar_btn_toggle_theme" title="Alternar Modo Oscuro / Claro">
          <span id="navbar_theme_icon">🌙</span>
        </button>
        <button class="navbar_import_btn" id="btn_open_excel_import" title="Cargar archivo Excel directamente a la base de datos">
          📁 Cargar Excel
        </button>
        <div class="navbar_user" id="navbar_user_info">
          <span class="navbar_user_name" id="navbar_display_name">Operador</span>
          <span class="navbar_user_role" id="navbar_user_role">CALIDAD</span>
        </div>
        <button class="navbar_logout_btn" id="logout_btn">Cerrar Sesión</button>
      </div>
    </nav>

    ${controles_html ? `
      <div class="navbar_filter_bar" id="navbar_filter_bar">
        <div class="navbar_filter_left">
          ${controles_html}
        </div>
        <div class="navbar_filter_right">
          <div class="navbar_status_badge">
            <span class="status_pulse_dot"></span>
            <span id="navbar_dynamic_subtitle">${subtitulo_pagina}</span>
          </div>
        </div>
      </div>
    ` : ''}
  `;
}
