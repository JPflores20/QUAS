/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * home_data_computer.js
 * Motor de filtrado y preparación del conjunto de datos del dashboard.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { ANALYSIS_PARAMETERS, FERMENTACIONES_SPECIFICATIONS, GOB_FINISHED_SPECIFICATIONS } from '../../utilidades_utils/especificaciones_pts/constants.js';
import { get_active_parameter_specification, get_brand_specifications_master } from '../../utilidades_utils/especificaciones_pts/quality_semaphorization.js';
import { get_mostos_data, get_fermentaciones_data, get_reposos_data, get_integrado_data } from '../../servicios_datos_services/data_service.js';
import { calculate_rdf } from '../../utilidades_utils/estadistica_spc/analytical_formulas.js';
import { get_active_spec_context, get_parameter_unit, format_param_name, extract_raw_value } from './home_data_extractor.js';
import { calcular_metricas_completas } from './home_stats_calculator.js';
import { transformar_registros_mostos_dashboard, get_mostos_dashboard_state } from './home_mostos_controller.js';
import { es_registro_liberado_sap } from '../../componentes_components/filtros_filters/filter_toolbar_value_helpers.js';
import { normalize_filter_date } from '../../componentes_components/filtros_filters/filter_toolbar_specs.js';
import { formatear_etiqueta_equipo } from '../../utilidades_utils/graficas_charts/chart_equipment_groups.js';

/**
 * Filtra registros brutos según controles UI
 */
function filtrar_registros_operativos(registros_validos, filtros, contexto) {
  const { sel_turno, sel_sap, sel_responsable, sel_kpi, fecha_desde, fecha_hasta, is_filtering_obs_global, active_obs_set } = filtros;
  const { parameter_key, compare_param_key, stage, spec_limits, proceso, active_indicator_keys = [], por_marca_propia = false } = contexto;
  const es_mostos = proceso === 'mostos';
  const registros_procesados = [];

  registros_validos.forEach((registro, indice) => {
    if (fecha_desde || fecha_hasta) {
      const fecha_norm = normalize_filter_date(registro.fecha);
      if (!fecha_norm) return;
      if (fecha_desde && fecha_norm < fecha_desde) return;
      if (fecha_hasta && fecha_norm > fecha_hasta) return;
    }
    if (sel_turno?.value && sel_turno.value !== 'Todas') {
      const campo_filtro = es_mostos ? String(registro.linea ?? '') : String(registro.turno ?? '');
      if (campo_filtro !== sel_turno.value) return;
    }
    if (sel_sap?.value && sel_sap.value !== 'Todos') {
      const sap_texto = String(registro.sap || registro.n_sap || '').toUpperCase();
      if (sel_sap.value === 'OK' && !es_registro_liberado_sap(registro)) return;
      if (sel_sap.value === 'PENDIENTE' && !sap_texto.includes('PEND')) return;
      if (sel_sap.value === 'RECHAZADO' && (es_registro_liberado_sap(registro) || (!sap_texto.includes('RECH') && !sap_texto.includes('NO')))) return;
    }
    if (sel_responsable?.value && sel_responsable.value !== 'Todos') {
      const operador = registro.operador_quas || registro.responsable || '';
      if (operador !== sel_responsable.value) return;
    }
    if (is_filtering_obs_global) {
      const etiqueta_obs = registro.tanque ? `Tanque ${registro.tanque}` : (registro.id || `Muestra ${indice + 1}`);
      if (!active_obs_set.has(etiqueta_obs)) return;
    }

    const valor_param = extract_raw_value(registro, parameter_key, stage);
    let valor_comparar = null;
    if (compare_param_key && compare_param_key !== parameter_key) {
      valor_comparar = extract_raw_value(registro, compare_param_key, stage);
      if (valor_comparar === null && compare_param_key === 'rdf') {
        const emo_v = extract_raw_value(registro, 'emo', stage) ?? 16.5;
        const ea_v = valor_param ?? extract_raw_value(registro, 'extracto_aparente', stage) ?? 4.1;
        valor_comparar = calculate_rdf(emo_v, ea_v);
      }
      if (valor_comparar === null && registros_procesados.length > 0 && registros_procesados[registros_procesados.length - 1].compare_value !== null) {
        valor_comparar = registros_procesados[registros_procesados.length - 1].compare_value;
      }
    } else {
      valor_comparar = valor_param;
    }

    const tiene_alguno = valor_param !== null || (active_indicator_keys.length > 1 && active_indicator_keys.some(k => extract_raw_value(registro, k, stage) !== null));
    if (tiene_alguno) {
      const m_reg = registro.marca || registro.categoria || '';
      const lim_kpi = (por_marca_propia && m_reg) ? (get_brand_specifications_master(m_reg, stage === 'gob' ? 'integrado' : proceso)?.[parameter_key] || spec_limits) : spec_limits;
      if (valor_param !== null && sel_kpi?.value === 'En_Especificacion' && (valor_param < lim_kpi.min || valor_param > lim_kpi.max)) return;
      if (valor_param !== null && sel_kpi?.value === 'Fuera_Especificacion' && valor_param >= lim_kpi.min && valor_param <= lim_kpi.max) return;

      registros_procesados.push({
        id: registro.id || `LOT-${indice + 1}`,
        tanque: registro.tanque ?? registro.bbt ?? registro.tcc ?? null,
        tcc: registro.tcc ?? null,
        bbt: registro.bbt ?? null,
        cocto: registro.cocto ?? null,
        linea: registro.linea ?? null,
        marca: registro.marca ?? registro.categoria ?? null,
        proceso: registro.proceso ?? proceso,
        turno: registro.turno ?? null,
        operador_quas: registro.operador_quas || registro.responsable || '',
        fecha: registro.fecha || '',
        value: valor_param,
        compare_value: valor_comparar,
        raw_record: registro
      });
    }
  });

  return registros_procesados;
}

/**
 * Computa el conjunto de datos completo y parámetros de renderizado
 */
export function compute_home_dataset(configuracion) {
  const { active_indicator_keys, custom_user_limits, is_filtering_obs_global, active_obs_set } = configuracion;
  const sel_marca = document.getElementById('filter_marca');
  const sel_etapa = document.getElementById('filter_etapa');
  const sel_proceso = document.getElementById('filter_proceso');
  const parameter_key = active_indicator_keys[0] || 'extracto_aparente';
  const compare_indicators = active_indicator_keys.slice(1);
  const compare_param_key = compare_indicators.length > 0 ? compare_indicators[0] : null;
  const brand_filter = sel_marca?.value || 'Todas';
  const proceso = sel_proceso?.value || 'mostos';
  const stage = (sel_etapa?.value && sel_etapa.value !== 'Todas') ? sel_etapa.value : (proceso === 'mostos' ? 'mostos' : (proceso === 'integrado' ? 'integrado' : (proceso === 'reposos' ? 'reposos' : 'fermentacion')));
  const unit = get_parameter_unit(parameter_key);

  let raw_db = [];
  const filtro_marca_srv = brand_filter === 'Todas' ? 'TODAS' : brand_filter;
  if (proceso === 'mostos') raw_db = get_mostos_data(filtro_marca_srv);
  else if (proceso === 'reposos') raw_db = get_reposos_data(filtro_marca_srv);
  else if (proceso === 'integrado') raw_db = get_integrado_data(filtro_marca_srv);
  else if (proceso === 'Todos') {
    raw_db = [
      ...(get_mostos_data(filtro_marca_srv) || []), ...(get_fermentaciones_data(filtro_marca_srv) || []),
      ...(get_reposos_data(filtro_marca_srv) || []), ...(get_integrado_data(filtro_marca_srv) || [])
    ];
  } else raw_db = get_fermentaciones_data(filtro_marca_srv);
  const valid_records = (raw_db || []).filter(registro => registro.categoria !== 'LISTAS' && registro.categoria !== 'CATALOGOS');

  const { custom_key, brand_key: brand_key_for_specs } = get_active_spec_context(active_indicator_keys);
  const active_spec_obj = get_active_parameter_specification(brand_key_for_specs, parameter_key, (stage === 'gob' ? 'integrado' : proceso), custom_user_limits);
  const spec_limits = {
    min: active_spec_obj.min, target: active_spec_obj.target, max: active_spec_obj.max,
    yellow_min_inf: active_spec_obj.yellow_min_inf, yellow_max_inf: active_spec_obj.yellow_max_inf,
    yellow_min_sup: active_spec_obj.yellow_min_sup, yellow_max_sup: active_spec_obj.yellow_max_sup,
    red_min: active_spec_obj.red_min, red_max: active_spec_obj.red_max, has_5_val: active_spec_obj.has_5_val
  };
  const has_custom_limits = active_spec_obj.is_custom;
  const default_limits = { min: active_spec_obj.min, target: active_spec_obj.target, max: active_spec_obj.max };
  const specs_dict = (stage === 'gob') ? GOB_FINISHED_SPECIFICATIONS : FERMENTACIONES_SPECIFICATIONS;
  const brand_spec = specs_dict[brand_key_for_specs] || specs_dict['CORONA'] || {};

  const filtros = {
    sel_turno: document.getElementById('filter_turno'), sel_sap: document.getElementById('filter_sap_status'),
    sel_responsable: document.getElementById('filter_responsable'), sel_kpi: document.getElementById('filter_kpi'),
    fecha_desde: document.getElementById('filter_fecha_desde')?.value || '', fecha_hasta: document.getElementById('filter_fecha_hasta')?.value || '',
    is_filtering_obs_global, active_obs_set
  };

  let fuente_registros = valid_records;
  let mostos_meta = null;
  if (proceso === 'mostos') {
    mostos_meta = transformar_registros_mostos_dashboard(valid_records, {
      sel_linea: filtros.sel_turno?.value || 'Todas', fecha_desde: filtros.fecha_desde, fecha_hasta: filtros.fecha_hasta,
      is_filtering_obs: is_filtering_obs_global, active_obs_set
    });
    fuente_registros = mostos_meta.registros_grafica;
  }

  const filtros_activos = proceso === 'mostos' ? { ...filtros, sel_turno: null, fecha_desde: '', fecha_hasta: '', is_filtering_obs_global: false } : filtros;
  const por_marca_propia = brand_filter === 'Todas' && !has_custom_limits;
  const records = filtrar_registros_operativos(fuente_registros, filtros_activos, { parameter_key, compare_param_key, stage, spec_limits, proceso, active_indicator_keys, por_marca_propia });
  const sample_values = records.map(registro => registro.value);
  const multi_anio = new Set(records.map(r => String(r.fecha || '').slice(0, 4)).filter(a => /^\d{4}$/.test(a))).size > 1;
  const sample_labels = records.map((registro, indice) => {
    const raw = registro.raw_record || registro;
    const f_str = String(raw.fecha || registro.fecha || '');
    const anio = /^\d{4}/.test(f_str) ? f_str.slice(0, 4) : '';
    if (proceso === 'mostos' && raw.es_llenado_tcc) {
      const f_corta = /^\d{4}-\d{2}-\d{2}/.test(f_str) ? (multi_anio ? f_str.slice(0, 10) : f_str.slice(5, 10)) : '';
      const t_txt = registro.tanque && registro.tanque !== '—' ? `TCC-${registro.tanque}` : `Lote-${indice + 1}`;
      return `${t_txt} (${raw.total_coctos}c${f_corta ? ` · ${f_corta}` : ''})`;
    }
    if (proceso === 'mostos' && registro.cocto) return `TCC-${registro.tanque} · #${registro.cocto}${anio ? ` (${anio})` : ''}`;
    return formatear_etiqueta_equipo(raw, proceso) || `L-${indice + 1}`;
  });
  const stats = calcular_metricas_completas(records, spec_limits, specs_dict, brand_filter, has_custom_limits, parameter_key, default_limits, brand_spec, proceso);
  const st_m = get_mostos_dashboard_state();
  const is_tank_filtered = Boolean(is_filtering_obs_global || (proceso === 'mostos' && (st_m.llenados_sel.size > 0 || st_m.coctos_sel.size > 0)));

  const multi_indicators = active_indicator_keys.map(clave => {
    const p_def = ANALYSIS_PARAMETERS.find(p => p.key === clave) || { label: format_param_name(clave), unit: get_parameter_unit(clave), color: '#38BDF8' };
    return { key: clave, label: p_def.label, unit: p_def.unit || get_parameter_unit(clave), color: p_def.color, values: records.map(r => extract_raw_value(r.raw_record, clave, stage)) };
  });

  return {
    stats, records, sample_values, sample_labels, spec_limits, unit, proceso, stage,
    brand_key_for_specs, parameter_key, compare_param_key, multi_indicators, default_limits,
    has_custom_limits, custom_key, valid_records, mostos_meta, is_tank_filtered
  };
}
