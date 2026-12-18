/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_controller.js
 * Controlador de ciclo de vida, pestañas (Gráfica / Tabla / Inspección)
 * y renderizado de la ventana modal de alta resolución.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  render_modal_correlation_matrix,
  render_modal_xs_charts,
  render_modal_single_chart,
  render_modal_stats_summary
} from './home_modal_renderer.js';
import { build_modal_table_html } from './home_modal_tables.js';
import { attach_modal_table_inspector } from './home_modal_table_inspector.js';
import { mount_modal_chart_container } from './home_modal_chart_mount.js';
import {
  setup_modal_indicator_pills,
  bind_modal_view_tab_buttons,
  attach_modal_horizontal_navigator,
  apply_modal_view_dom_state
} from './home_modal_dom_helpers.js';
import { resolve_modal_active_params } from './home_modal_param_resolver.js';

let modal_chart_instances = [];
let is_modal_inspect_active = false;
let active_modal_view_mode = 'chart';
let active_target_id = null;
let current_render_params = null;
let active_resolved_params = null;
let is_table_mounted = false;
let current_card_title = '';

/** Destruye instancias activas de Chart.js y limpia tooltips fijados en el modal. */
export function cleanup_modal_charts() {
  modal_chart_instances.forEach(chart_instance => {
    try { chart_instance?.destroy(); } catch (destroy_error) {}
  });
  modal_chart_instances = [];
  const modal_hnav = document.getElementById('modal_hnav_box');
  if (modal_hnav) modal_hnav.innerHTML = '';
  document.querySelectorAll('#precision_chart_modal .quas_scrollable_html_tooltip').forEach(node => node.remove());
  document.querySelectorAll('.quas_tooltip_pinned').forEach(node => node.remove());
  const global_tip = document.getElementById('quas_global_hover_tooltip');
  if (global_tip) { global_tip.style.opacity = '0'; global_tip.style.display = 'none'; }
}

/**
 * Abre la ventana modal en alta resolución para la gráfica o tabla seleccionada.
 * @param {string} target_id - Identificador del lienzo o tarjeta destino
 * @param {string} card_title - Título visible en el encabezado modal
 * @param {Object} latest_render_params - Datos y estadísticas actuales del Dashboard
 */
export function open_chart_modal(target_id, card_title, latest_render_params) {
  const modal_element = document.getElementById('precision_chart_modal');
  const title_element = document.getElementById('modal_chart_title');
  const content_box = document.getElementById('modal_chart_content_box');
  if (!modal_element || !content_box) return;

  active_target_id = target_id;
  current_render_params = latest_render_params ? { ...latest_render_params } : null;
  current_card_title = card_title || 'VISUALIZACIÓN EN ALTA RESOLUCIÓN';

  if (current_render_params && !current_render_params.active_modal_param) {
    current_render_params.active_modal_param = current_render_params.parameter_key;
  }

  cleanup_modal_charts();
  content_box.innerHTML = '';
  if (title_element) title_element.textContent = current_card_title;

  modal_element.style.display = 'flex';
  is_modal_inspect_active = false;
  active_modal_view_mode = 'chart';

  render_modal_complete_view();
  bind_modal_view_tab_buttons(switch_modal_view);
}

/** Construye la Tabla de Datos bajo demanda al entrar a la pestaña Tabla (evita costo en modo Gráfica). */
function ensure_modal_table_mounted() {
  if (is_table_mounted || !active_resolved_params) return;
  const table_pane = document.getElementById('modal_view_table_pane');
  if (!table_pane) return;
  is_table_mounted = true;
  try {
    table_pane.innerHTML = build_modal_table_html(active_target_id, active_resolved_params);
    attach_modal_table_inspector(table_pane, active_target_id, active_resolved_params);
  } catch (table_err) {
    console.error('Error building modal table:', table_err);
    table_pane.innerHTML = `<div class="modal_table_empty">Sin registros numéricos suficientes para este indicador.</div>`;
  }
}

/** Construye los paneles de gráfica y tabla (diferida), y acopla el navegador horizontal. */
function render_modal_complete_view() {
  const content_box = document.getElementById('modal_chart_content_box');
  const base_params = current_render_params;
  const target_id = active_target_id;
  if (!content_box || !base_params) return;

  cleanup_modal_charts();
  content_box.innerHTML = '';
  setup_modal_indicator_pills(base_params, render_modal_complete_view);
  const render_params = resolve_modal_active_params(base_params);
  active_resolved_params = render_params;
  is_table_mounted = false;

  const chart_pane = document.createElement('div');
  chart_pane.id = 'modal_view_chart_pane';
  chart_pane.className = 'modal_view_pane active';

  const table_pane = document.createElement('div');
  table_pane.id = 'modal_view_table_pane';
  table_pane.className = 'modal_view_pane';
  table_pane.style.display = 'none';

  content_box.appendChild(chart_pane);
  content_box.appendChild(table_pane);
  if (active_modal_view_mode === 'table') ensure_modal_table_mounted();

  const target_nominal = render_params.limits?.target ?? ((render_params.limits?.min + render_params.limits?.max) / 2);
  const es_no_inspeccionable = target_id === 'correlation_matrix_container' || target_id === 'card_stats_summary' || target_id === 'stats_summary';

  try {
    if (target_id === 'correlation_matrix_container') {
      render_modal_correlation_matrix(chart_pane, render_params.raw_records, render_params.proceso);
    } else if (target_id === 'card_stats_summary' || target_id === 'stats_summary') {
      render_modal_stats_summary(chart_pane, render_params);
    } else {
      // Se monta primero el contenedor en el DOM vivo y después se crea la gráfica (hover/clic correctos).
      const { canvas_element, xs_host } = mount_modal_chart_container(chart_pane, target_id, is_modal_inspect_active);
      if (target_id === 'chart_xs_double') {
        render_modal_xs_charts(xs_host, render_params, modal_chart_instances);
      } else {
        render_modal_single_chart(target_id, canvas_element, render_params, target_nominal, modal_chart_instances);
      }
    }

    attach_modal_horizontal_navigator(target_id, render_params, modal_chart_instances);
    if (es_no_inspeccionable && active_modal_view_mode === 'inspect') active_modal_view_mode = 'chart';
    apply_modal_view_dom_state(active_modal_view_mode, modal_chart_instances, { inspect_enabled: !es_no_inspeccionable });
    requestAnimationFrame(() => {
      modal_chart_instances.forEach(chart_instance => {
        try { chart_instance?.resize?.(); chart_instance?.update?.('none'); } catch (resize_error) {}
      });
    });
  } catch (render_error) {
    console.error('Error rendering chart in modal:', render_error);
    chart_pane.innerHTML = `<div class="modal_table_empty">Error al desplegar gráfica: ${render_error.message}</div>`;
  }
}

/** Alterna entre las pestañas Gráfica, Tabla e Inspección del modal. */
export function switch_modal_view(view_mode, should_resize = true) {
  const es_no_inspeccionable = active_target_id === 'correlation_matrix_container' || active_target_id === 'card_stats_summary' || active_target_id === 'stats_summary';
  const vista_segura = (view_mode === 'inspect' && es_no_inspeccionable) ? 'chart' : (view_mode || 'chart');
  active_modal_view_mode = vista_segura;
  if (active_modal_view_mode === 'table') ensure_modal_table_mounted();
  is_modal_inspect_active = apply_modal_view_dom_state(active_modal_view_mode, modal_chart_instances, { inspect_enabled: !es_no_inspeccionable });
  if (should_resize) {
    const ajustar_graficas = () => {
      modal_chart_instances.forEach(chart_instance => {
        try { chart_instance?.resize?.(); chart_instance?.update?.('none'); } catch (resize_error) {}
      });
    };
    requestAnimationFrame(ajustar_graficas);
    setTimeout(ajustar_graficas, 240);
  }
}

/** Activa o desactiva el modo inspección en el modal. */
export function toggle_modal_inspect_mode(forced_state) {
  is_modal_inspect_active = typeof forced_state === 'boolean' ? forced_state : !is_modal_inspect_active;
  switch_modal_view(is_modal_inspect_active ? 'inspect' : 'chart');
}

/** Cierra la ventana modal y libera memoria de gráficas. */
export function close_chart_modal() {
  const modal_element = document.getElementById('precision_chart_modal');
  if (modal_element) modal_element.style.display = 'none';
  toggle_modal_inspect_mode(false);
  cleanup_modal_charts();
  is_table_mounted = false;
  active_resolved_params = null;
  const content_box = document.getElementById('modal_chart_content_box');
  if (content_box) content_box.innerHTML = '';
}
