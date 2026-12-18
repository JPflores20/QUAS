/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_ui_listeners.js
 * Vinculación de eventos locales de la interfaz del Dashboard (/home).
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import Chart from 'chart.js/auto';
import { open_nelson_rules_modal } from '../../componentes_components/indicadores_kpi/lab_tools_modal.js';
import { update_obs_summary, init_indicators_dropdown } from './home_filter_controller.js';
import { apply_interactive_limits, reset_to_default_limits } from './home_limits_controller.js';
import { init_theme_mode, toggle_filter_drawer, capture_dashboard_png } from './home_chart_controller.js';
import { close_chart_modal, toggle_modal_inspect_mode } from './modal_analisis/home_modal_controller.js';
import { register_home_global_listeners } from './home_global_listeners.js';
import { restablecer_orden_cuadricula } from './home_grid_reorder.js';
import { reset_mostos_dashboard_filters } from './home_mostos_controller.js';

/**
 * Vincula los escuchadores locales y delega los globales al controlador singleton.
 * @param {Object} contexto_controlador - Callbacks de estado y renderizado de Home
 */
export function init_home_ui_event_listeners(contexto_controlador) {
  const {
    obtener_parametros_renderizado,
    actualizar_vista_dashboard,
    obtener_indicadores_activos,
    fijar_indicadores_activos,
    obtener_limites_usuario,
    obtener_contexto_especificacion,
    marcar_observaciones_no_inicializadas
  } = contexto_controlador;

  const sincronizar_filtro_turno_o_linea = (proc) => {
    const sel_turno = document.getElementById('filter_turno');
    const lbl_turno = sel_turno?.closest('.filter_field_col')?.querySelector('.filter_label');
    if (!sel_turno) return;
    if (proc === 'mostos') {
      if (lbl_turno) lbl_turno.textContent = 'Línea Producción';
      sel_turno.innerHTML = '<option value="Todas" selected>Todas (L1-L4)</option><option value="1">Línea 1</option><option value="2">Línea 2</option><option value="3">Línea 3</option><option value="4">Línea 4</option>';
    } else {
      if (lbl_turno) lbl_turno.textContent = 'Turno';
      sel_turno.innerHTML = '<option value="Todas" selected>Todos</option><option value="1">Turno 1 (Matutino)</option><option value="2">Turno 2 (Vespertino)</option><option value="3">Turno 3 (Nocturno)</option>';
    }
  };

  // 1. Selector de Pestañas de Proceso (Pills Superiores)
  document.querySelectorAll('.area_pill').forEach(pestana => {
    pestana.addEventListener('click', (evento) => {
      document.querySelectorAll('.area_pill').forEach(pill_item => pill_item.classList.remove('active'));
      evento.currentTarget.classList.add('active');
      const proc_destino = evento.currentTarget.dataset.process || 'mostos';
      const sel_proceso = document.getElementById('filter_proceso');
      if (sel_proceso) sel_proceso.value = proc_destino;
      sincronizar_filtro_turno_o_linea(proc_destino);
      reset_mostos_dashboard_filters();
      if (obtener_indicadores_activos && fijar_indicadores_activos) {
        init_indicators_dropdown(obtener_indicadores_activos, fijar_indicadores_activos, actualizar_vista_dashboard, proc_destino);
      }
      marcar_observaciones_no_inicializadas();
      actualizar_vista_dashboard();
    });
  });

  // 2. Panel de filtros, Reglas de Nelson, captura PNG y tema inicial
  document.getElementById('btn_toggle_filters_panel')?.addEventListener('click', toggle_filter_drawer);
  document.getElementById('btn_open_nelson_rules')?.addEventListener('click', () => open_nelson_rules_modal(obtener_parametros_renderizado() || {}));
  document.getElementById('btn_capture_dashboard')?.addEventListener('click', capture_dashboard_png);
  document.getElementById('btn_reset_chart_order')?.addEventListener('click', () => restablecer_orden_cuadricula());
  init_theme_mode();

  // 3. Dropdown de Observaciones
  const btn_obs = document.getElementById('btn_obs_dropdown');
  const menu_obs = document.getElementById('obs_checkbox_menu');
  btn_obs?.addEventListener('click', (evento_click) => {
    evento_click.stopPropagation();
    if (!menu_obs) return;
    const oculto = menu_obs.style.display === 'none' || !menu_obs.style.display;
    const menu_ind = document.getElementById('indicators_checkbox_menu');
    if (menu_ind) menu_ind.style.display = 'none';
    menu_obs.style.display = oculto ? 'block' : 'none';
  });

  document.getElementById('chk_obs_all')?.addEventListener('change', (evento_cambio) => {
    document.querySelectorAll('.obs_item_chk').forEach(casilla => { casilla.checked = evento_cambio.target.checked; });
    update_obs_summary();
    actualizar_vista_dashboard();
  });

  // 4. Filtros multinivel (sin controles duplicados)
  const ids_filtros = ['filter_fecha_desde', 'filter_fecha_hasta', 'filter_kpi', 'filter_marca', 'filter_etapa', 'filter_turno', 'filter_sap_status', 'filter_responsable'];
  ids_filtros.forEach(id_campo => {
    document.getElementById(id_campo)?.addEventListener('change', () => {
      if (id_campo === 'filter_marca') {
        reset_mostos_dashboard_filters();
        marcar_observaciones_no_inicializadas();
      }
      actualizar_vista_dashboard();
    });
  });

  // 5. Límites interactivos
  const custom_limits = obtener_limites_usuario();
  const disparar_limites_tendencia = () => {
    const { custom_key } = obtener_contexto_especificacion();
    apply_interactive_limits('input_li', 'input_ls', custom_key, custom_limits, actualizar_vista_dashboard);
  };

  document.getElementById('btn_apply_limits')?.addEventListener('click', disparar_limites_tendencia);
  document.getElementById('btn_reset_limits')?.addEventListener('click', () => {
    const { custom_key } = obtener_contexto_especificacion();
    reset_to_default_limits(custom_key, custom_limits, actualizar_vista_dashboard);
  });
  document.getElementById('input_spc_margin')?.addEventListener('change', actualizar_vista_dashboard);
  ['input_li', 'input_ls'].forEach(input_id => {
    const input_el = document.getElementById(input_id);
    input_el?.addEventListener('change', disparar_limites_tendencia);
    input_el?.addEventListener('keydown', (evento_tecla) => { if (evento_tecla.key === 'Enter') disparar_limites_tendencia(); });
  });

  // 6. Píldoras de filtrado de Card 11 (Todo / Descriptiva / Capacidad)
  document.querySelectorAll('.btn_stats_pill').forEach(boton_pildora => {
    boton_pildora.addEventListener('click', (evento_click) => {
      document.querySelectorAll('.btn_stats_pill').forEach(item_pildora => item_pildora.classList.remove('active'));
      evento_click.currentTarget.classList.add('active');
      const vista_seleccionada = evento_click.currentTarget.dataset.view;
      const contenedor_desc = document.getElementById('descriptive_stats_container');
      const contenedor_cap = document.getElementById('capacity_container');
      if (contenedor_desc && contenedor_cap) {
        contenedor_desc.style.display = vista_seleccionada === 'cap' ? 'none' : 'block';
        contenedor_cap.style.display = vista_seleccionada === 'desc' ? 'none' : 'block';
      }
    });
  });

  document.querySelectorAll('.btn_zoom_reset, .btn_precision_zoom_reset').forEach(boton_zoom => {
    boton_zoom.addEventListener('click', (evento_click) => {
      const lienzo = document.getElementById(evento_click.currentTarget.dataset.canvasId);
      const instancia_grafica = lienzo ? Chart.getChart(lienzo) : null;
      if (instancia_grafica && typeof instancia_grafica.resetZoom === 'function') {
        instancia_grafica.resetZoom('default');      }
    });
  });

  document.getElementById('btn_close_chart_modal')?.addEventListener('click', close_chart_modal);
  window._quas_activate_modal_inspect = () => toggle_modal_inspect_mode(true);
  document.getElementById('precision_chart_modal')?.addEventListener('click', (evento_click_modal) => {
    if (evento_click_modal.target.id === 'precision_chart_modal' || evento_click_modal.target.classList.contains('precision_modal_backdrop')) {
      close_chart_modal();
    }
  });

  register_home_global_listeners(contexto_controlador);
}
