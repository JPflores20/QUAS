/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_global_listeners.js
 * Registro singleton de escuchadores globales del Dashboard (/home) sin closures obsoletos.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { open_nelson_rules_modal } from '../../componentes_components/indicadores_kpi/lab_tools_modal.js';
import { format_param_name } from './home_data_extractor.js';
import { sync_indicators_dropdown_ui } from './home_filter_controller.js';
import { update_theme_icon } from './home_chart_controller.js';
import { open_chart_modal, close_chart_modal } from './modal_analisis/home_modal_controller.js';

let listeners_globales_registrados = false;
let contexto_home_activo = null;

/**
 * Abre el modal en alta resolución para la tarjeta o gráfica seleccionada.
 * @param {HTMLElement} boton_objetivo - Botón de expansión pulsado
 */
export function manejar_clic_expansion_home(boton_objetivo) {
  if (!boton_objetivo || !contexto_home_activo) return;
  const destino_bruto = boton_objetivo.dataset.chart || boton_objetivo.dataset.expandTarget;
  let id_destino = destino_bruto;
  if (destino_bruto === 'x_bar' || destino_bruto === 's_bar') id_destino = 'chart_xs_double';
  else if (destino_bruto === 'correlation_matrix') id_destino = 'correlation_matrix_container';
  else if (destino_bruto === 'stats_summary') id_destino = 'card_stats_summary';
  else if (destino_bruto && !destino_bruto.startsWith('chart_')) id_destino = `chart_${destino_bruto}`;

  const tarjeta = boton_objetivo.closest('.precision_card, .precision_tables_dual_card');
  const titulo_tarjeta = tarjeta?.querySelector('.precision_card_title')?.textContent?.trim() || 'GRÁFICA SPC EN ALTA RESOLUCIÓN';
  const titulo = id_destino === 'chart_xs_double' ? 'CARTAS DE CONTROL X̄ – S (SUBGRUPOS n=4)' : titulo_tarjeta;
  open_chart_modal(id_destino, titulo, contexto_home_activo.obtener_parametros_renderizado());
}

/**
 * Actualiza la referencia al contexto activo y registra eventos globales una sola vez.
 * @param {Object} contexto_controlador - Callbacks vigentes de la vista Home
 */
export function register_home_global_listeners(contexto_controlador) {
  contexto_home_activo = contexto_controlador;
  if (listeners_globales_registrados) return;
  listeners_globales_registrados = true;

  window.addEventListener('quas_data_synced', () => contexto_home_activo?.actualizar_vista_dashboard());
  window.addEventListener('quas_open_nelson', () => open_nelson_rules_modal(contexto_home_activo?.obtener_parametros_renderizado() || {}));
  window.addEventListener('quas_theme_changed', (evento_tema) => {
    update_theme_icon(evento_tema.detail?.is_dark ?? document.body.classList.contains('dark_mode_active'));
    contexto_home_activo?.actualizar_vista_dashboard();
  });

  document.addEventListener('click', (evento_documento) => {
    const menu_obs_dom = document.getElementById('obs_checkbox_menu');
    const btn_obs_dom = document.getElementById('btn_obs_dropdown');
    if (menu_obs_dom && !menu_obs_dom.contains(evento_documento.target) && evento_documento.target !== btn_obs_dom && !btn_obs_dom?.contains(evento_documento.target)) {
      menu_obs_dom.style.display = 'none';
    }
    const menu_ind_dom = document.getElementById('indicators_checkbox_menu');
    const btn_ind_dom = document.getElementById('btn_indicators_dropdown');
    if (menu_ind_dom && !menu_ind_dom.contains(evento_documento.target) && evento_documento.target !== btn_ind_dom && !btn_ind_dom?.contains(evento_documento.target)) {
      menu_ind_dom.style.display = 'none';
    }
    const boton_expansion = evento_documento.target.closest('.btn_expand_card, .btn_precision_expand');
    if (boton_expansion) {
      evento_documento.preventDefault();
      manejar_clic_expansion_home(boton_expansion);
    }
  });

  window.addEventListener('keydown', (evento_teclado) => {
    if (evento_teclado.key === 'Escape') close_chart_modal();
  });

  window.addEventListener('quas_apply_comparison', (evento_comparacion) => {
    if (!contexto_home_activo) return;
    const { param1, param2 } = evento_comparacion.detail || {};
    if (param1 && param2) {
      contexto_home_activo.fijar_indicadores_activos([param1, param2]);    } else if (param1) {
      contexto_home_activo.fijar_indicadores_activos([param1]);    }
    sync_indicators_dropdown_ui(contexto_home_activo.obtener_indicadores_activos());
    contexto_home_activo.actualizar_vista_dashboard();
  });
}
