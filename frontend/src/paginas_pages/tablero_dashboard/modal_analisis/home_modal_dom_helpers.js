/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_dom_helpers.js
 * Auxiliares DOM para el panel lateral de inspección y selector de indicadores del modal.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { attach_horizontal_chart_navigator } from '../../../utilidades_utils/graficas_charts/chart_navigator.js';
import { get_modal_indicators_list } from './home_modal_param_resolver.js';

/**
 * Crea el panel lateral interactivo de inspección de muestras del modal.
 * @param {boolean} is_inspect_active - Indica si inicia visible
 * @returns {HTMLDivElement} Nodo DOM del inspector lateral
 */
export function build_modal_side_inspector_element(is_inspect_active) {
  const side_inspector = document.createElement('div');
  side_inspector.className = 'chart_side_inspector modal_side_inspector';
  side_inspector.id = 'modal_side_inspector';
  side_inspector.style.display = is_inspect_active ? 'flex' : 'none';
  side_inspector.innerHTML = `
    <div class="inspector_header">
      <div class="inspector_header_title"><span class="inspector_header_icon">🔬</span><span>INSPECCIÓN DE DATOS</span></div>
      <div class="inspector_header_stats">
        <span class="inspector_badge_pinned_count" style="display:none;">0 fijados</span>
        <button type="button" class="inspector_btn_clear_all" title="Limpiar todos los fijados" style="display:none;">✕ Limpiar</button>
      </div>
    </div>
    <div class="inspector_body">
      <div class="inspector_hover_slot"></div>
      <div class="inspector_pinned_container"></div>
      <div class="inspector_standby_placeholder">
        <span class="inspector_standby_icon">🎯</span>
        <span class="inspector_standby_title">Inspección de Muestras</span>
        <span class="inspector_standby_text">Haz clic sobre cualquier muestra, turno o barra para inspeccionarla.<br><br>💡 <b>Doble clic</b> para restablecer el encuadre.</span>
      </div>
    </div>
  `;
  return side_inspector;
}

/** Crea el contenedor derecho desplegable para ver coctos o ficha completa al hacer clic. */
export function build_modal_detail_drawer_element() {
  const drawer = document.createElement('aside');
  drawer.className = 'modal_detail_drawer';
  drawer.id = 'modal_detail_drawer';
  drawer.style.display = 'none';
  return drawer;
}

/**
 * Configura las píldoras de cambio de indicador para TODOS los parámetros seleccionados en el modal.
 * @param {Object} render_params - Parámetros actuales del modal
 * @param {Function} on_rerender - Callback para volver a renderizar el modal
 */
export function setup_modal_indicator_pills(render_params, on_rerender) {
  const pills_container = document.getElementById('modal_ind_pills');
  if (!pills_container) return;

  const indicadores = get_modal_indicators_list(render_params);
  if (indicadores.length <= 1) {
    pills_container.style.display = 'none';
    pills_container.innerHTML = '';
    return;
  }

  pills_container.style.display = 'flex';
  const active_param = render_params.active_modal_param || render_params.parameter_key;

  // En esta parte generé una píldora por cada indicador activo (2, 3, 4 o más) con su color real de gráfica.
  pills_container.innerHTML = indicadores.map((ind, idx) => {
    const dot_color = idx === 0 ? '#1A237E' : (ind.color || '#06B6D4');
    return `
      <button type="button" class="modal_ind_pill ${active_param === ind.key ? 'active' : ''}" data-param="${ind.key}">
        <span class="modal_ind_dot" style="background:${dot_color};"></span>${ind.label}
      </button>`;
  }).join('');

  pills_container.querySelectorAll('.modal_ind_pill').forEach(pill_button => {
    pill_button.addEventListener('click', (click_event) => {
      const chosen_param = click_event.currentTarget.dataset.param;
      if (chosen_param && chosen_param !== render_params.active_modal_param) {
        render_params.active_modal_param = chosen_param;
        on_rerender();
      }
    });
  });
}

/**
 * Conecta las pestañas Gráfica / Tabla / Inspección del modal una sola vez.
 * @param {Function} on_switch_view - Callback para cambiar de pestaña
 */
export function bind_modal_view_tab_buttons(on_switch_view) {
  const tab_bindings = [
    ['btn_modal_tab_chart', 'chart'],
    ['btn_modal_tab_table', 'table'],
    ['btn_modal_tab_inspect', 'inspect']
  ];
  tab_bindings.forEach(([button_id, view_mode]) => {
    const tab_button = document.getElementById(button_id);
    if (tab_button && !tab_button._has_click) {
      tab_button._has_click = true;
      tab_button.addEventListener('click', () => on_switch_view(view_mode));
    }
  });
  on_switch_view('chart', false);
}

/**
 * Acopla el navegador horizontal inferior del modal cuando la gráfica lo soporta.
 * @param {string} target_id - Identificador de gráfica activa
 * @param {Object} render_params - Parámetros de datos del modal
 * @param {Array} modal_chart_instances - Arreglo de instancias Chart.js
 */
export function attach_modal_horizontal_navigator(target_id, render_params, modal_chart_instances) {
  const modal_hnav = document.getElementById('modal_hnav_box');
  if (!modal_hnav) return;
  modal_hnav.innerHTML = '';
  const main_modal_chart = modal_chart_instances[0];
  const navigable_targets = ['chart_trend', 'chart_regression', 'chart_scatter', 'chart_xs_double', 'chart_normal_prob'];
  if (!main_modal_chart || !navigable_targets.includes(target_id)) return;

  const is_subgroup = target_id === 'chart_xs_double';
  const items_count = is_subgroup ? Math.max(1, Math.ceil(render_params.values.length / 4)) : render_params.values.length;
  const default_window = target_id === 'chart_trend' ? 12 : ((target_id === 'chart_normal_prob' || target_id === 'chart_regression' || target_id === 'chart_scatter') ? 'all' : 25);
  const unit_label = is_subgroup ? 'Subgrupos' : (target_id === 'chart_normal_prob' || target_id === 'chart_scatter' ? 'Muestras' : 'Lotes');
  const peer_charts = is_subgroup ? modal_chart_instances.slice(1).filter(Boolean) : [];
  try {
    attach_horizontal_chart_navigator(modal_hnav, main_modal_chart, items_count, { default_window, unit: unit_label, peer_charts });
  } catch (nav_error) {}
}

/**
 * Aplica la visibilidad DOM de paneles según la pestaña activa (chart | table | inspect).
 * @param {string} view_mode - Pestaña destino
 * @param {Array} modal_chart_instances - Instancias activas de Chart.js
 * @param {Object} [opciones] - Banderas de disponibilidad de pestañas
 * @returns {boolean} Nuevo estado de modo inspección
 */
export function apply_modal_view_dom_state(view_mode, modal_chart_instances, opciones = {}) {
  const tab_chart = document.getElementById('btn_modal_tab_chart');
  const tab_table = document.getElementById('btn_modal_tab_table');
  const tab_inspect = document.getElementById('btn_modal_tab_inspect');
  const chart_pane = document.getElementById('modal_view_chart_pane');
  const table_pane = document.getElementById('modal_view_table_pane');
  const side_inspector = document.getElementById('modal_side_inspector');
  const detail_drawer = document.getElementById('modal_detail_drawer');
  const hnav_box = document.getElementById('modal_hnav_box');
  const global_tip = document.getElementById('quas_global_hover_tooltip');

  if (global_tip) { global_tip.style.opacity = '0'; global_tip.style.display = 'none'; }

  const inspect_enabled = opciones.inspect_enabled !== undefined ? Boolean(opciones.inspect_enabled) : Boolean(side_inspector);
  if (tab_inspect) tab_inspect.style.display = inspect_enabled ? '' : 'none';

  [tab_chart, tab_table, tab_inspect].forEach(tab_el => tab_el?.classList.remove('active'));
  const has_hnav_content = Boolean(hnav_box && hnav_box.childElementCount > 0);

  if (view_mode === 'table') {
    tab_table?.classList.add('active');
    if (chart_pane) { chart_pane.style.display = 'none'; chart_pane.classList.remove('active'); }
    if (table_pane) { table_pane.style.display = 'flex'; table_pane.classList.add('active'); }
    if (side_inspector) side_inspector.style.display = 'none';
    if (detail_drawer) detail_drawer.style.display = 'none';
    if (hnav_box) hnav_box.style.display = 'none';
    return false;
  }

  if (chart_pane) { chart_pane.style.display = 'flex'; chart_pane.classList.add('active'); }
  if (table_pane) { table_pane.style.display = 'none'; table_pane.classList.remove('active'); }
  if (hnav_box) hnav_box.style.display = has_hnav_content ? 'block' : 'none';

  if (view_mode === 'inspect' && inspect_enabled && side_inspector) {
    tab_inspect?.classList.add('active');
    side_inspector.style.display = 'flex';
    if (detail_drawer) detail_drawer.style.display = detail_drawer._quas_detail_items?.size > 0 ? 'flex' : 'none';
    const seen = new Set();
    (modal_chart_instances || []).forEach(inst => {
      if (inst && typeof inst._quas_refresh_inspector === 'function' && !seen.has(inst._quas_refresh_inspector)) {
        seen.add(inst._quas_refresh_inspector);
        inst._quas_refresh_inspector();
      }
    });
    return true;
  }

  tab_chart?.classList.add('active');
  if (side_inspector) side_inspector.style.display = 'none';
  if (detail_drawer) detail_drawer.style.display = 'none';
  return false;
}
