/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * advanced_filter_toolbar.js
 * Barra de Filtros de Alta Precisión para Control de Calidad QUAS Lab.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { OPERATORS_QUAS } from '../../utilidades_utils/especificaciones_pts/constants.js';
import {
  create_default_filter_state,
  apply_record_filters,
  extract_parameter_value
} from './filter_toolbar_matcher.js';
import {
  build_active_badges_list,
  build_filter_toolbar_html
} from './filter_toolbar_template.js';

export { create_default_filter_state, apply_record_filters };

/**
 * Renderiza la Barra de Filtros de Alta Precisión y conecta sus eventos.
 * @param {HTMLElement} container - Contenedor DOM
 * @param {Object} options - Parámetros de configuración y callbacks
 */
export function render_filter_toolbar(container, { records, filter_state, process_name = null, on_filter_change, on_reset }) {
  if (!container) return;

  const current_filter_state = filter_state || create_default_filter_state();
  const all_records = records || [];

  // Extraer lista de operadores, marcas y límites de RDF memoizados
  let metadata = all_records.__filter_metadata;
  if (!metadata || metadata.records_len !== all_records.length) {
    const operators_set = new Set((OPERATORS_QUAS || []).map(op => String(op).trim().toUpperCase()));
    const brands_set = new Set();
    let calculated_rdf_min = null;
    let calculated_rdf_max = null;

    for (let record_index = 0; record_index < all_records.length; record_index++) {
      const record_entry = all_records[record_index];
      const operator_raw = record_entry.operador_quas || record_entry.operador || record_entry.op_quas || record_entry.analista;
      if (operator_raw) {
        const op_norm = String(operator_raw).trim().toUpperCase();
        if (!['OPERADOR QUAS', 'OPERADOR', 'ANALISTA', '—', '-', 'NAN', 'NONE', 'NULL'].includes(op_norm)) operators_set.add(op_norm);
      }
      if (record_entry.marca && String(record_entry.marca).trim()) brands_set.add(String(record_entry.marca).trim());
      const rdf_value = extract_parameter_value(record_entry, 'rdf');
      if (rdf_value !== null && !isNaN(rdf_value) && isFinite(rdf_value) && rdf_value > 0 && rdf_value <= 100) {
        if (calculated_rdf_min === null || rdf_value < calculated_rdf_min) calculated_rdf_min = rdf_value;
        if (calculated_rdf_max === null || rdf_value > calculated_rdf_max) calculated_rdf_max = rdf_value;
      }
    }

    metadata = {
      records_len: all_records.length,
      operators_list: Array.from(operators_set).sort(),
      brands_list: Array.from(brands_set).sort((a, b) => a.localeCompare(b)),
      real_rdf_min: calculated_rdf_min,
      real_rdf_max: calculated_rdf_max
    };
    all_records.__filter_metadata = metadata;
  }

  const all_tanks_list = Array.from({ length: 140 }, (_, tank_index) => String(tank_index + 1));
  const active_badges = build_active_badges_list(current_filter_state, metadata.real_rdf_min, metadata.real_rdf_max);

  container.innerHTML = build_filter_toolbar_html({
    filter_state: current_filter_state, all_tanks_list, operators_list: metadata.operators_list,
    brands_list: metadata.brands_list, process_name,
    real_rdf_min: metadata.real_rdf_min, real_rdf_max: metadata.real_rdf_max, active_badges
  });

  const apply_ui_state = () => {
    current_filter_state.tanque = container.querySelector('#filter_tanque_input')?.value || '';
    current_filter_state.cocto = container.querySelector('#filter_cocto_input')?.value || '';
    current_filter_state.marca = container.querySelector('#filter_marca_select')?.value || 'ALL';
    current_filter_state.operador = container.querySelector('#filter_operador_select')?.value || 'ALL';
    current_filter_state.rdf_min = container.querySelector('#filter_rdf_min')?.value || '';
    current_filter_state.rdf_max = container.querySelector('#filter_rdf_max')?.value || '';
    current_filter_state.quality_status = container.querySelector('#filter_quality_select')?.value || 'ALL';
    current_filter_state.date_from = container.querySelector('#filter_date_from')?.value || '';
    current_filter_state.date_to = container.querySelector('#filter_date_to')?.value || '';
    current_filter_state.search_text = container.querySelector('#filter_search_input')?.value || '';
    current_filter_state.extra_param = container.querySelector('#filter_extra_param')?.value || 'ALL';
    current_filter_state.extra_min = container.querySelector('#filter_extra_min')?.value || '';
    current_filter_state.extra_max = container.querySelector('#filter_extra_max')?.value || '';
    if (on_filter_change) on_filter_change(current_filter_state);
  };

  container.querySelector('#btn_filter_apply')?.addEventListener('click', apply_ui_state);
  container.querySelectorAll('input')?.forEach(el => el.addEventListener('keydown', ev => { if (ev.key === 'Enter') apply_ui_state(); }));
  ['#filter_tanque_input', '#filter_cocto_input', '#filter_marca_select', '#filter_operador_select', '#filter_quality_select', '#filter_rdf_min', '#filter_rdf_max', '#filter_date_from', '#filter_date_to']
    .forEach(sel => container.querySelector(sel)?.addEventListener('change', apply_ui_state));

  container.querySelectorAll('.turno_pill[data-turno]')?.forEach(pill => pill.addEventListener('click', () => {
    current_filter_state.turno = pill.getAttribute('data-turno');
    container.querySelectorAll('.turno_pill[data-turno]').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    apply_ui_state();
  }));

  container.querySelectorAll('.linea_pill[data-linea]')?.forEach(pill => pill.addEventListener('click', () => {
    current_filter_state.linea = pill.getAttribute('data-linea');
    container.querySelectorAll('.linea_pill[data-linea]').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    apply_ui_state();
  }));

  container.querySelector('#btn_filter_clear')?.addEventListener('click', () => {
    if (on_reset) on_reset();
  });

  container.querySelector('#btn_clear_search')?.addEventListener('click', () => {
    current_filter_state.search_text = '';
    const search_input = container.querySelector('#filter_search_input');
    if (search_input) search_input.value = '';
    apply_ui_state();
  });

  container.querySelector('#btn_extra_toggle')?.addEventListener('click', () => {
    current_filter_state.is_extra_open = !current_filter_state.is_extra_open;
    const extra_panel = container.querySelector('#extra_params_panel');
    const toggle_button = container.querySelector('#btn_extra_toggle');
    if (extra_panel) extra_panel.style.display = current_filter_state.is_extra_open ? 'flex' : 'none';
    if (toggle_button) toggle_button.classList.toggle('active', current_filter_state.is_extra_open);
  });

  container.querySelectorAll('.btn_pill_remove')?.forEach(remove_button => {
    remove_button.addEventListener('click', () => {
      const filter_key = remove_button.getAttribute('data-filter-key');
      if (filter_key === 'tanque') current_filter_state.tanque = '';
      else if (filter_key === 'cocto') current_filter_state.cocto = '';
      else if (filter_key === 'linea') current_filter_state.linea = 'ALL';
      else if (filter_key === 'marca') current_filter_state.marca = 'ALL';
      else if (filter_key === 'turno') current_filter_state.turno = 'ALL';
      else if (filter_key === 'operador') current_filter_state.operador = 'ALL';
      else if (filter_key === 'rdf') { current_filter_state.rdf_min = ''; current_filter_state.rdf_max = ''; }
      else if (filter_key === 'quality_status') current_filter_state.quality_status = 'ALL';
      else if (filter_key === 'dates') { current_filter_state.date_from = ''; current_filter_state.date_to = ''; }
      else if (filter_key === 'search_text') current_filter_state.search_text = '';
      else if (filter_key === 'extra') { current_filter_state.extra_param = 'ALL'; current_filter_state.extra_min = ''; current_filter_state.extra_max = ''; }

      if (on_filter_change) on_filter_change(current_filter_state);
    });
  });

  container.querySelectorAll('.quick_date_btn')?.forEach(date_button => {
    date_button.addEventListener('click', () => {
      const date_range_key = date_button.getAttribute('data-date-range');
      const now_date = new Date();
      const format_date_iso = (target_date) => {
        const month_str = String(target_date.getMonth() + 1).padStart(2, '0');
        const day_str = String(target_date.getDate()).padStart(2, '0');
        return `${target_date.getFullYear()}-${month_str}-${day_str}`;
      };

      if (date_range_key === 'all') {
        current_filter_state.date_from = '';
        current_filter_state.date_to = '';
      } else if (date_range_key === 'today') {
        current_filter_state.date_from = format_date_iso(now_date);
        current_filter_state.date_to = format_date_iso(now_date);
      } else if (date_range_key === '7d') {
        const past_date = new Date(now_date.getTime() - 7 * 86400000);
        current_filter_state.date_from = format_date_iso(past_date);
        current_filter_state.date_to = format_date_iso(now_date);
      } else if (date_range_key === '30d') {
        const past_date = new Date(now_date.getTime() - 30 * 86400000);
        current_filter_state.date_from = format_date_iso(past_date);
        current_filter_state.date_to = format_date_iso(now_date);
      } else if (date_range_key === 'month') {
        const month_start = new Date(now_date.getFullYear(), now_date.getMonth(), 1);
        current_filter_state.date_from = format_date_iso(month_start);
        current_filter_state.date_to = format_date_iso(now_date);
      } else if (date_range_key === 'year') {
        const anio = now_date.getFullYear();
        current_filter_state.date_from = `${anio}-01-01`;
        current_filter_state.date_to = `${anio}-12-31`;
      }

      const input_date_from = container.querySelector('#filter_date_from');
      const input_date_to = container.querySelector('#filter_date_to');
      if (input_date_from) input_date_from.value = current_filter_state.date_from;
      if (input_date_to) input_date_to.value = current_filter_state.date_to;

      apply_ui_state();
    });
  });
}
