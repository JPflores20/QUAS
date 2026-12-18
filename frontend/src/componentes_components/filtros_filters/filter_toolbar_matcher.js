/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * filter_toolbar_matcher.js
 * Motor de evaluación y filtrado multidimensional de registros de laboratorio.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  normalize_filter_date,
  is_record_out_of_specification
} from './filter_toolbar_specs.js';
import {
  extract_parameter_value,
  matches_tank_number,
  es_registro_liberado_core,
  es_registro_liberado_sap
} from './filter_toolbar_value_helpers.js';

export {
  normalize_filter_date,
  is_record_out_of_specification,
  extract_parameter_value,
  matches_tank_number,
  es_registro_liberado_core,
  es_registro_liberado_sap
};

/**
 * Crea el estado inicial por defecto de los filtros avanzados.
 * @returns {Object} Estado de filtros con valores neutros
 */
export function create_default_filter_state() {
  return {
    tanque: '',
    cocto: '',
    linea: 'ALL',
    marca: 'ALL',
    operador: 'ALL',
    turno: 'ALL',
    rdf_min: '',
    rdf_max: '',
    quality_status: 'ALL',
    date_from: '',
    date_to: '',
    search_text: '',
    extra_param: 'ALL',
    extra_min: '',
    extra_max: '',
    is_extra_open: false
  };
}

/**
 * Aplica los filtros combinados sobre la colección de registros.
 * @param {Array<Object>} records - Colección de registros analíticos
 * @param {Object} filter_state - Estado de filtros activos
 * @returns {Array<Object>} Colección filtrada
 */
export function apply_record_filters(records, filter_state) {
  if (!records || records.length === 0) return [];
  if (!filter_state) return records;

  const {
    tanque = '',
    cocto = '',
    linea = 'ALL',
    marca = 'ALL',
    operador = 'ALL',
    turno = 'ALL',
    rdf_min = '',
    rdf_max = '',
    quality_status = 'ALL',
    date_from = '',
    date_to = '',
    search_text = '',
    extra_param = 'ALL',
    extra_min = '',
    extra_max = ''
  } = filter_state;

  const query_tank = tanque.trim();
  const has_tank = query_tank.length > 0;
  const query_cocto = String(cocto || '').trim();
  const has_cocto = query_cocto.length > 0;
  const has_linea = linea && linea !== 'ALL';
  const has_marca = marca && marca !== 'ALL';
  const has_operator = operador && operador !== 'ALL';
  const has_turno = turno && turno !== 'ALL';
  const min_rdf = rdf_min !== '' && !isNaN(parseFloat(rdf_min)) ? parseFloat(rdf_min) : null;
  const max_rdf = rdf_max !== '' && !isNaN(parseFloat(rdf_max)) ? parseFloat(rdf_max) : null;
  const has_quality = quality_status && quality_status !== 'ALL';
  const has_date_from = Boolean(date_from);
  const has_date_to = Boolean(date_to);
  const search_query = search_text.trim().toLowerCase();
  const has_search = search_query.length > 0;
  const has_extra = extra_param && extra_param !== 'ALL' && (extra_min !== '' || extra_max !== '');
  const min_extra = extra_min !== '' ? parseFloat(extra_min) : null;
  const max_extra = extra_max !== '' ? parseFloat(extra_max) : null;

  if (!has_tank && !has_cocto && !has_linea && !has_marca && !has_operator && !has_turno && min_rdf === null && max_rdf === null && !has_quality && !has_date_from && !has_date_to && !has_search && !has_extra) {
    return records;
  }

  const es_busqueda_anio_o_fecha = /^20\d{2}(?:-\d{2}(?:-\d{2})?)?$/.test(search_query);
  const debe_ordenar_por_fecha = has_date_from || has_date_to || es_busqueda_anio_o_fecha;

  const filtrados = records.filter(record_entry => {
    if (has_tank && !matches_tank_number(record_entry.tanque ?? record_entry.tcc ?? record_entry.bbt, query_tank)) return false;
    if (has_cocto) {
      const coc_raw = String(record_entry.cocto ?? '').trim();
      const anio_coc = record_entry.anio || (/^\d{4}/.test(String(record_entry.fecha || '')) ? String(record_entry.fecha).slice(0, 4) : '');
      const coc_comp = `${coc_raw} (${anio_coc}) ${anio_coc}-${coc_raw}`.toLowerCase();
      if (!coc_comp.includes(query_cocto.toLowerCase())) return false;
    }
    if (has_linea && String(record_entry.linea ?? '').trim().replace(/[^0-9]/g, '') !== String(linea)) return false;
    if (has_marca && String(record_entry.marca ?? '').trim().toUpperCase() !== String(marca).trim().toUpperCase()) return false;

    if (has_operator) {
      const operator_string = String(record_entry.operador_quas || record_entry.operador || record_entry.op_quas || record_entry.analista || '').trim().toUpperCase();
      if (operator_string !== operador.toUpperCase() && !operator_string.includes(operador.toUpperCase())) return false;
    }

    if (has_turno) {
      const record_turno = String(record_entry.turno || '').trim().replace(/[^0-9]/g, '');
      if (record_turno !== turno) return false;
    }

    if (min_rdf !== null || max_rdf !== null) {
      const rdf_value = extract_parameter_value(record_entry, 'rdf');
      if (rdf_value === null) return false;
      if (min_rdf !== null && rdf_value < min_rdf) return false;
      if (max_rdf !== null && rdf_value > max_rdf) return false;
    }

    if (has_quality) {
      if (quality_status === 'OUT_OF_SPEC' && !is_record_out_of_specification(record_entry)) return false;
      if (quality_status === 'IN_SPEC' && is_record_out_of_specification(record_entry)) return false;
      if (quality_status === 'CORE_OK' && !es_registro_liberado_core(record_entry)) return false;
      if (quality_status === 'SAP_OK' && !es_registro_liberado_sap(record_entry)) return false;
    }

    if (has_date_from || has_date_to) {
      const record_date = normalize_filter_date(record_entry.fecha);
      if (!record_date) return false;
      if (has_date_from && record_date < date_from) return false;
      if (has_date_to && record_date > date_to) return false;
    }

    if (has_search) {
      const matched_search = Object.values(record_entry).some(field_val => {
        if (field_val === null || field_val === undefined) return false;
        return String(field_val).toLowerCase().includes(search_query);
      });
      if (!matched_search) return false;
    }

    if (has_extra) {
      const extra_value = extract_parameter_value(record_entry, extra_param);
      if (extra_value === null) return false;
      if (min_extra !== null && extra_value < min_extra) return false;
      if (max_extra !== null && extra_value > max_extra) return false;
    }

    return true;
  });

  // Al usar filtros de fecha (30 días, 7 días, Este Mes, 2026 o rango), ordenar de más reciente a más antigua
  if (debe_ordenar_por_fecha && filtrados.length > 1) {
    filtrados.sort((reg_a, reg_b) => {
      const fecha_a = normalize_filter_date(reg_a.fecha) || '';
      const fecha_b = normalize_filter_date(reg_b.fecha) || '';
      if (fecha_a !== fecha_b) return fecha_b.localeCompare(fecha_a);
      const turno_a = Number(String(reg_a.turno || '').replace(/[^0-9]/g, '')) || 0;
      const turno_b = Number(String(reg_b.turno || '').replace(/[^0-9]/g, '')) || 0;
      if (turno_a !== turno_b) return turno_b - turno_a;
      return (Number(reg_b.excel_row) || 0) - (Number(reg_a.excel_row) || 0);
    });
  }

  return filtrados;
}
