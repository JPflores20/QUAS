/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * chart_navigator_ui.js
 * Generador de interfaz HTML y referencias de controles para la barra de navegación horizontal.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

/**
 * Renderiza el marcado HTML de la barra de control de navegación horizontal.
 * @param {HTMLElement} contenedor_elemento - Elemento contenedor en el DOM
 * @param {number} total_elementos - Cantidad total de registros
 * @param {number} ventana_actual - Cantidad de elementos visibles actualmente
 * @param {string} etiqueta_unidad - Nombre descriptivo ('Lotes', 'Muestras', etc.)
 * @returns {Object} Referencias a los elementos interactivos del control
 */
export function renderizar_barra_navegador_ui(
  contenedor_elemento,
  total_elementos,
  ventana_actual,
  etiqueta_unidad
) {
  const esta_mostrando_todos = ventana_actual >= total_elementos;
  const texto_insignia = esta_mostrando_todos
    ? `Mostrando todos los ${total_elementos} ${etiqueta_unidad}`
    : `${etiqueta_unidad} 1 - ${Math.min(ventana_actual, total_elementos)} de ${total_elementos}`;

  contenedor_elemento.innerHTML = `
    <div class="hnav_control_bar">
      <div class="hnav_track_row">
        <button type="button" class="btn_hnav_step btn_hnav_prev" title="Retroceder 1 dato (mantener presionado para deslizar continuo)">◀</button>
        <input
          type="range"
          class="hnav_range_slider"
          min="0"
          max="${Math.max(0, total_elementos - ventana_actual)}"
          value="0"
          step="1"
          ${esta_mostrando_todos ? 'disabled' : ''}
          title="Desplazar proporcionalmente 1 a 1 por los ${etiqueta_unidad}"
        />
        <button type="button" class="btn_hnav_step btn_hnav_next" title="Avanzar 1 dato (mantener presionado para deslizar continuo)">▶</button>
      </div>
      <div class="hnav_footer_row">
        <span class="hnav_badge_info">${texto_insignia}</span>
        <div class="hnav_window_pills">
          <span class="hnav_window_label">Ver:</span>
          <button type="button" class="btn_hnav_pill ${ventana_actual === 12 ? 'active' : ''}" data-window="12">12</button>
          <button type="button" class="btn_hnav_pill ${ventana_actual === 25 ? 'active' : ''}" data-window="25">25</button>
          <button type="button" class="btn_hnav_pill ${ventana_actual === 50 ? 'active' : ''}" data-window="50">50</button>
          <button type="button" class="btn_hnav_pill ${ventana_actual === 100 ? 'active' : ''}" data-window="100">100</button>
          <button type="button" class="btn_hnav_pill ${esta_mostrando_todos ? 'active' : ''}" data-window="all">Todos</button>
        </div>
      </div>
    </div>
  `;

  return {
    deslizador_rango: contenedor_elemento.querySelector('.hnav_range_slider'),
    insignia_estado: contenedor_elemento.querySelector('.hnav_badge_info'),
    boton_anterior: contenedor_elemento.querySelector('.btn_hnav_prev'),
    boton_siguiente: contenedor_elemento.querySelector('.btn_hnav_next'),
    botones_pastillas: contenedor_elemento.querySelectorAll('.btn_hnav_pill')
  };
}
