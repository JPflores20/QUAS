/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_page.js
 * Controlador principal del Dashboard Estadístico de Calidad y Procesos (QUAS Lab).
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { render_kpi_bar } from '../../componentes_components/indicadores_kpi/kpi_bar.js';
import { render_descriptive_stats_table, render_capacity_stats_table } from '../../componentes_components/indicadores_kpi/stats_cards.js';
import { get_dashboard_html_template } from './plantillas_templates/home_template.js';
import { ensure_app_shell } from '../../utilidades_utils/nucleo_core/app_shell.js';
import { mount_vue_actions_panel, unmount_vue_actions_panel } from '../../componentes_components/panel_vue/vue_mount.js';
import { evaluate_nelson_rules } from '../../utilidades_utils/estadistica_spc/lab_tools.js';
import { open_nelson_rules_modal } from '../../componentes_components/indicadores_kpi/lab_tools_modal.js';
import { calculate_regression } from '../../utilidades_utils/estadistica_spc/capability.js';
import { get_active_spec_context, format_param_name, get_parameter_unit } from './home_data_extractor.js';
import { compute_home_dataset } from './home_data_computer.js';
import { init_indicators_dropdown, populate_obs_dropdown, update_obs_summary } from './home_filter_controller.js';
import { aplicar_seleccion_tcc_dashboard, listar_tccs_individuales_ordenados } from './home_mostos_controller.js';
import { render_dashboard_mostos_panel } from './home_mostos_panel_ui.js';
import { render_dashboard_charts_with_navigators, cleanup_dashboard_charts, capture_dashboard_png } from './home_chart_controller.js';
import { cleanup_modal_charts } from './modal_analisis/home_modal_controller.js';
import { init_home_ui_event_listeners } from './home_ui_listeners.js';
import { subscribe_process_updates, ensure_process_ready } from '../../servicios_datos_services/data_service.js';
import { render_brand_limits_table } from '../../componentes_components/tablas_tables/brand_limits_table.js';
import { sincronizar_inputs_limites } from './home_limits_controller.js';
import { sincronizar_subtitulos_tarjetas } from './home_subtitles_sync.js';
import { inicializar_reordenamiento_tarjetas } from './home_grid_reorder.js';

const custom_user_limits = {};
let latest_render_params = null;
let observations_initialized = false;
let active_indicator_keys = ['ph'];
let render_debounce_timer = null;
let last_limits_table_sig = '';

/** Agrupa múltiples actualizaciones en ráfaga para evitar redibujar las 12 gráficas varias veces seguidas. */
function programar_actualizacion_dashboard(delay_ms = 50) {
  if (render_debounce_timer) clearTimeout(render_debounce_timer);
  render_debounce_timer = setTimeout(() => { render_debounce_timer = null; actualizar_vista_dashboard(); }, delay_ms);
}

/** Recalcula métricas SPC y re-renderiza KPIs, límites, gráficas y panel Vue. */
function actualizar_vista_dashboard() {
  const todas_obs = document.querySelectorAll('.obs_item_chk');
  const marcadas_obs = document.querySelectorAll('.obs_item_chk:checked');
  const es_filtrado_obs = todas_obs.length > 0 && marcadas_obs.length < todas_obs.length;
  const set_obs_activo = new Set();
  if (es_filtrado_obs) marcadas_obs.forEach(casilla => set_obs_activo.add(casilla.value));

  const datos = compute_home_dataset({ active_indicator_keys, custom_user_limits, is_filtering_obs_global: es_filtrado_obs, active_obs_set: set_obs_activo });

  const sub_ind = document.getElementById('header_sub_indicator');
  if (sub_ind) {
    const modo_m = datos.mostos_meta?.modo_grafica === 'llenados' ? 'Mostos · Por Llenados TCC' : 'Mostos · Por Coctos';
    const mapa_proc = { mostos: modo_m, reposos: 'Reposos', integrado: 'Integrado (BBT)', Todos: 'Todos los Procesos' };
    const proc_txt = mapa_proc[datos.proceso] || 'Fermentación';
    sub_ind.textContent = `${proc_txt} · ${active_indicator_keys.map(indicador => format_param_name(indicador)).join(' + ')}`;
  }

  if (!observations_initialized && datos.valid_records.length > 0) {
    populate_obs_dropdown(datos.valid_records, actualizar_vista_dashboard);
    observations_initialized = true;
  }

  sincronizar_inputs_limites(datos.spec_limits, datos.custom_key);

  const limits_table_container = document.getElementById('brand_limits_table_container');
  const next_limits_sig = `${datos.brand_key_for_specs}|${datos.proceso}|${JSON.stringify(custom_user_limits)}`;
  if (limits_table_container && next_limits_sig !== last_limits_table_sig) {
    last_limits_table_sig = next_limits_sig;
    render_brand_limits_table(limits_table_container, {
      brand_name: datos.brand_key_for_specs, process_type: datos.proceso, custom_limits: custom_user_limits,
      on_limits_change: (k, u) => { last_limits_table_sig = ''; if (k === datos.parameter_key) sincronizar_inputs_limites(u, datos.custom_key); actualizar_vista_dashboard(); },
      on_reset_limits: () => { last_limits_table_sig = ''; actualizar_vista_dashboard(); }
    });
  }

  const kpi_container = document.getElementById('kpi_container');
  if (kpi_container) kpi_container.innerHTML = render_kpi_bar(datos.stats, datos.unit, datos.spec_limits.target);
  const mostos_box = document.getElementById('mostos_tcc_breakdown_container');
  if (mostos_box) {
    if (datos.proceso === 'mostos' && datos.mostos_meta) {
      const tccs_disp = listar_tccs_individuales_ordenados(datos.valid_records);
      const tccs_act = Array.from(document.querySelectorAll('.obs_item_chk:checked')).map(c => c.value.replace(/^Tanque\s+/i, ''));
      render_dashboard_mostos_panel(mostos_box, {
        grupos_todos: datos.mostos_meta.grupos_todos, tccs_disponibles: tccs_disp, tccs_activos: tccs_act,
        on_select_tccs: (v, o) => aplicar_seleccion_tcc_dashboard(v, update_obs_summary, actualizar_vista_dashboard, o),
        on_refresh: actualizar_vista_dashboard
      });
    } else mostos_box.innerHTML = '';
  }
  const desc_container = document.getElementById('descriptive_stats_container');
  if (desc_container) desc_container.innerHTML = render_descriptive_stats_table(datos.stats, datos.unit);
  const cap_container = document.getElementById('capacity_container');
  if (cap_container) cap_container.innerHTML = render_capacity_stats_table(datos.stats);

  sincronizar_subtitulos_tarjetas(datos.parameter_key, datos.compare_param_key, active_indicator_keys, datos.proceso);

  latest_render_params = {
    labels: datos.sample_labels, values: datos.sample_values,
    compare_values: datos.records.map(registro => registro.compare_value),
    limits: datos.spec_limits, mean: datos.stats.mean, std_dev: datos.stats.std_dev,
    raw_records: datos.records, unit: datos.unit,
    compare_unit: datos.compare_param_key ? get_parameter_unit(datos.compare_param_key) : datos.unit,
    brand_key: datos.brand_key_for_specs, parameter_key: datos.parameter_key,
    compare_param_key: datos.compare_param_key, multi_indicators: datos.multi_indicators,
    proceso: datos.proceso, stats: datos.stats, is_tank_filtered: datos.is_tank_filtered
  };

  const active_charts = render_dashboard_charts_with_navigators(latest_render_params);
  const nelson_eval = evaluate_nelson_rules(datos.sample_values, datos.stats.mean, datos.stats.std_dev, datos.spec_limits);
  const nelson_badge = document.getElementById('nelson_counter_badge');
  if (nelson_badge) {
    nelson_badge.textContent = nelson_eval.total_violations;
    nelson_badge.classList.toggle('has_violations', nelson_eval.total_violations > 0);
  }

  const vue_container = document.getElementById('vue_actions_suggestions_container');
  if (vue_container) {
    let correlacion_bivariable = 0.85;
    try {
      const pts = (datos.compare_param_key && datos.compare_param_key !== datos.parameter_key)
        ? datos.records.map(r => ({ x: r.value, y: r.compare_value }))
        : datos.records.map((r, i) => ({ x: i + 1, y: r.value }));
      correlacion_bivariable = calculate_regression(pts).r;
    } catch (e) {}

    mount_vue_actions_panel(vue_container, {
      cpk: datos.stats.cpk, cp: datos.stats.cp, correlation: correlacion_bivariable,
      outOfSpecCount: datos.stats.out_of_spec_count, totalSamples: datos.sample_values.length,
      param1Name: format_param_name(datos.parameter_key),
      param2Name: format_param_name(datos.compare_param_key || datos.parameter_key),
      param1Key: datos.parameter_key, param2Key: datos.compare_param_key || '',
      activeKpiFilter: document.getElementById('filter_kpi')?.value || 'Todos',
      nelsonCount: nelson_eval.total_violations, processName: datos.proceso
    }, {
      onFilterOutliers: () => { const s = document.getElementById('filter_kpi'); if (s) s.value = 'Fuera_Especificacion'; actualizar_vista_dashboard(); },
      onFilterAll: () => { const s = document.getElementById('filter_kpi'); if (s) s.value = 'Todos'; actualizar_vista_dashboard(); },
      onResetZoom: () => { active_charts.forEach(g => g?.resetZoom?.()); },
      onCaptureReport: () => capture_dashboard_png(),
      onOpenNelson: () => open_nelson_rules_modal(latest_render_params || {})
    });
  }
}

/** Monta e inicializa la página principal del Dashboard SPC (/home). */
export function render_home_page() {
  cleanup_dashboard_charts();
  cleanup_modal_charts();
  unmount_vue_actions_panel();
  observations_initialized = false;
  last_limits_table_sig = '';
  if (render_debounce_timer) { clearTimeout(render_debounce_timer); render_debounce_timer = null; }

  const { content_area } = ensure_app_shell('/home', 'Dashboard Estadístico', 'Monitoreo SPC y Capacidad de Proceso');
  content_area.innerHTML = get_dashboard_html_template();
  inicializar_reordenamiento_tarjetas();

  active_indicator_keys = ['ph'];
  init_indicators_dropdown(() => active_indicator_keys, (n) => { active_indicator_keys = n; }, actualizar_vista_dashboard, 'mostos');
  init_home_ui_event_listeners({
    obtener_parametros_renderizado: () => latest_render_params,
    actualizar_vista_dashboard,
    obtener_indicadores_activos: () => active_indicator_keys,
    fijar_indicadores_activos: (n) => { active_indicator_keys = n; },
    obtener_limites_usuario: () => custom_user_limits,
    obtener_contexto_especificacion: () => get_active_spec_context(active_indicator_keys),
    marcar_observaciones_no_inicializadas: () => { observations_initialized = false; }
  });

  ['mostos', 'fermentaciones', 'reposos', 'integrado'].forEach(proc => {
    const k = `__quas_unsub_home_${proc.slice(0, 3)}`;
    if (typeof window[k] === 'function') { try { window[k](); } catch (e) {} }
    const refrescar = () => {
      const act = document.getElementById('filter_proceso')?.value || 'mostos';
      if (act !== proc && act !== 'Todos') return;
      observations_initialized = false;
      programar_actualizacion_dashboard(50);
    };
    window[k] = subscribe_process_updates(proc, refrescar);
    ensure_process_ready(proc).then((r) => { if (Array.isArray(r) && r.length > 0) refrescar(); });
  });

  actualizar_vista_dashboard();
}
