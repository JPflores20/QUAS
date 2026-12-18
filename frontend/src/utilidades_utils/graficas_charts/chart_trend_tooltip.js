/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * chart_trend_tooltip.js
 * Generador del tooltip HTML enriquecido con fecha y especificaciones PTS reales
 * para cada indicador seleccionado (individual o todos simultáneamente).
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { format_parameter_name } from './chart_constants_colors.js';
import { get_brand_specifications_master } from '../especificaciones_pts/quality_brand_normalizer.js';
import { formatear_etiqueta_equipo } from './chart_equipment_groups.js';

/** Resuelve la especificación real de un indicador según la marca y etapa del punto. */
export function resolve_indicator_spec_for_record(raw_rec, proceso, param_key, fallback = null) {
  // En esta parte priorizo el proceso explícito (ej. 'integrado' para campos GOB proyectados) salvo en vista 'Todos'.
  const proc = (proceso && proceso !== 'Todos')
    ? proceso
    : (raw_rec?.proceso || (raw_rec?.cocto || raw_rec?.es_llenado_tcc ? 'mostos' : 'fermentaciones'));
  const marca = raw_rec?.marca || raw_rec?.categoria || raw_rec?.pestaña || '';
  const master = marca ? get_brand_specifications_master(marca, proc) : null;
  const esp = master?.[param_key];
  const has_esp = esp && (typeof esp.min === 'number' || typeof esp.max === 'number');
  if (has_esp) return { min: esp.min ?? null, max: esp.max ?? null, target: esp.target ?? null, marca_esp: marca };
  if (fallback && (fallback.min != null || fallback.max != null)) {
    return { min: fallback.min ?? null, max: fallback.max ?? null, target: fallback.target ?? null, marca_esp: marca || 'PTS' };
  }
  return { min: null, max: null, target: null, marca_esp: marca };
}

/** Formatea valor medido + rango de especificación + estado (🟢/🔴) para tooltip e inspector. */
export function format_indicator_with_spec(val, unit, key, spec) {
  const dec = key === 'sg' ? 4 : 3;
  const has_val = val !== null && val !== undefined && !isNaN(val);
  const val_txt = has_val ? `${Number(val).toFixed(dec)} ${unit || ''}`.trim() : '—';
  const has_min = spec?.min !== null && spec?.min !== undefined && !isNaN(spec.min);
  const has_max = spec?.max !== null && spec?.max !== undefined && !isNaN(spec.max);
  const has_spec = has_min || has_max;
  const is_out = has_val && has_spec && ((has_min && Number(val) < spec.min) || (has_max && Number(val) > spec.max));
  const spec_txt = has_spec
    ? `${has_min ? Number(spec.min).toFixed(2) : '-'}–${has_max ? Number(spec.max).toFixed(2) : '-'}`
    : '';
  const badge = has_val && has_spec ? (is_out ? '🔴' : '🟢') : '';
  return { val_txt, spec_txt, has_val, has_spec, is_out, badge };
}

/**
 * Renderiza el contenido del tooltip enriquecido para un punto de la gráfica de tendencia.
 * @param {Object} context_params - Parámetros del gráfico y tooltip
 * @returns {Object|null} Objeto con filas y encabezados para el tooltip HTML
 */
export function build_trend_tooltip_data(context_params) {
  const {
    tooltip_model, values, records, labels, has_multi, multi_indicators, parameter_key,
    has_lower_limit, has_upper_limit, lower_limit, upper_limit, has_target, target,
    moving_averages, std_dev, mean, unit, is_dual, compare_values, compare_param_key, compare_unit, proceso
  } = context_params;

  const active_index = tooltip_model.dataPoints?.[0]?.dataIndex;
  if (active_index === undefined || active_index === null) return null;
  const point_val = values[active_index];
  const has_point_val = point_val !== undefined && point_val !== null && !isNaN(point_val);
  if (!has_point_val && !has_multi) return null;

  const record_data = records[active_index] || {};
  const raw_rec = record_data.raw_record || record_data;
  const es_llenado = Boolean(raw_rec.es_llenado_tcc);
  const es_mosto = Boolean(es_llenado || raw_rec.cocto || raw_rec.proceso === 'mostos' || proceso === 'mostos');
  const proc_real = raw_rec.proceso || proceso || (es_mosto ? 'mostos' : 'fermentaciones');
  const fecha_txt = raw_rec.fecha_rango || raw_rec.fecha || record_data.fecha || '—';

  const tank_name = es_llenado
    ? `TCC ${raw_rec.tcc || raw_rec.tanque || '—'} · Llenado (${raw_rec.total_coctos || 0} coctos · ${raw_rec.marca || 'Mosto'})`
    : (es_mosto
      ? `TCC ${raw_rec.tcc || raw_rec.tanque || '—'} · Cocto #${raw_rec.cocto || '—'}${raw_rec.marca ? ` (${raw_rec.marca})` : ''}`
      : (formatear_etiqueta_equipo(raw_rec, proc_real) || labels[active_index] || `Muestra #${active_index + 1}`));

  const fallback_prim = {
    min: has_lower_limit ? lower_limit : null,
    max: has_upper_limit ? upper_limit : null,
    target: has_target ? target : null
  };
  const spec_prim = resolve_indicator_spec_for_record(raw_rec, proc_real, parameter_key, fallback_prim);
  const fmt_prim = format_indicator_with_spec(point_val, unit, parameter_key, spec_prim);
  const main_param_name = has_multi ? multi_indicators[0].label : format_parameter_name(parameter_key);

  const tooltip_rows = es_llenado ? [
    { label: '🛢️ Llenado Tanque:', val: `TCC ${raw_rec.tcc || '—'} (${raw_rec.total_coctos || 0} cocimientos)`, color: '#FACC15' },
    { label: '🔢 Cocimientos:', val: raw_rec.cocto || '—', color: '#38BDF8' },
    { label: '🍺 Marca / Líneas:', val: `${raw_rec.marca || '—'} · L${raw_rec.linea || '—'}`, color: '#10B981' },
    { label: '📅 Fecha:', val: fecha_txt }
  ] : (es_mosto ? [
    { label: '🛢️ TCC / Cocto:', val: `TCC ${raw_rec.tcc || raw_rec.tanque || '—'} · Cocto #${raw_rec.cocto || '—'}`, color: '#FACC15' },
    { label: '🍺 Marca / Línea:', val: `${raw_rec.marca || '—'} · Línea L${raw_rec.linea || '—'}`, color: '#10B981' },
    { label: '📅 Fecha:', val: fecha_txt }
  ] : [
    { label: '🛢️ Tanque / Lote:', val: labels[active_index] || (active_index + 1) },
    { label: '🍺 Marca / Turno:', val: `${raw_rec.marca || '—'}${record_data.turno ? ` · T${record_data.turno}` : ''}`, color: '#10B981' },
    { label: '📅 Fecha:', val: fecha_txt }
  ]);

  // En esta parte agregué analista y SAP para Fermentaciones, Reposos e Integrado (campos propios de esos procesos).
  if (!es_mosto) {
    const analista_txt = raw_rec.operador_quas || raw_rec.responsable;
    const sap_txt = raw_rec.sap || raw_rec.n_sap;
    if (analista_txt) tooltip_rows.push({ label: '👨‍🔬 Analista:', val: analista_txt });
    if (sap_txt) tooltip_rows.push({ label: '🏷️ SAP:', val: sap_txt });
  }

  if (has_multi && Array.isArray(multi_indicators)) {
    // En esta parte rendericé TODOS los indicadores seleccionados con su valor y especificación real.
    multi_indicators.forEach((ind, idx) => {
      const ind_val = ind?.values?.[active_index];
      const esp_ind = resolve_indicator_spec_for_record(raw_rec, proc_real, ind.key, idx === 0 ? fallback_prim : null);
      const f = format_indicator_with_spec(ind_val, ind.unit, ind.key, esp_ind);
      const dot = ind.color || '#06B6D4';
      const sufijo_esp = f.has_spec ? ` · [${f.spec_txt}] ${f.badge}` : '';
      tooltip_rows.push({
        label: `<span class="modal_ind_dot" style="background:${dot};"></span>${ind.label}${es_llenado ? ' (Prom)' : ''}:`,
        val: `${f.val_txt}${sufijo_esp}`,
        color: f.is_out ? '#EF4444' : dot
      });
    });
  } else {
    tooltip_rows.push({
      label: `${main_param_name}${es_llenado ? ' (Prom. Tanque)' : ''}:`,
      val: `${fmt_prim.val_txt}${fmt_prim.badge ? ` ${fmt_prim.badge}` : ''}`,
      color: fmt_prim.is_out ? '#EF4444' : '#0284C7'
    });
    if (fmt_prim.has_spec) {
      const marca_et = spec_prim.marca_esp ? ` (${spec_prim.marca_esp})` : '';
      tooltip_rows.push({
        label: `🎯 Especificación${marca_et}:`,
        val: `${fmt_prim.spec_txt} ${unit} | ${fmt_prim.is_out ? '🔴 Fuera de Norma' : '🟢 Conforme'}`,
        color: fmt_prim.is_out ? '#EF4444' : '#10B981'
      });
    }
    const obj_val = spec_prim.target ?? (has_target ? target : null);
    if (obj_val != null && !isNaN(obj_val) && has_point_val) {
      const diff_t = (point_val - obj_val).toFixed(3);
      tooltip_rows.push({
        label: 'Objetivo:',
        val: `${Number(obj_val).toFixed(2)} ${unit} (Δ: ${Number(diff_t) >= 0 ? `+${diff_t}` : diff_t})`,
        color: '#10B981'
      });
    }
  }

  const ma_val = moving_averages[active_index];
  if (ma_val !== null && ma_val !== undefined && !isNaN(ma_val)) {
    tooltip_rows.push({ label: 'Media Móvil (n=5):', val: `${Number(ma_val).toFixed(3)} ${unit}`, color: '#F59E0B' });
  }
  if (std_dev > 0 && has_point_val) {
    tooltip_rows.push({
      label: 'Z-Score:',
      val: `${((point_val - mean) / std_dev).toFixed(2)}σ`,
      color: fmt_prim.is_out ? '#EF4444' : '#10B981'
    });
  }
  if (!has_multi && is_dual && compare_values) {
    const comp_val = compare_values[active_index];
    if (comp_val !== undefined && comp_val !== null && !isNaN(comp_val)) {
      tooltip_rows.push({ label: `${format_parameter_name(compare_param_key)} (VS):`, val: `${comp_val.toFixed(2)} ${compare_unit || unit}`, color: '#06B6D4' });
    }
  }

  const detail_btn_label = es_llenado
    ? `🔢 Ver ${raw_rec.total_coctos || 1} ${(raw_rec.total_coctos || 1) === 1 ? 'cocto' : 'coctos'} completos ▸`
    : '📋 Ver ficha completa ▸';

  return {
    icon: '📍',
    title: `${labels[active_index] || `Muestra #${active_index + 1}`}`,
    badge: has_multi ? `${multi_indicators.length} indicadores` : (es_llenado ? 'Llenado TCC' : '1 muestra'),
    card_title: `${tank_name} ${record_data.lote ? `(${record_data.lote})` : ''}`.trim(),
    pin_index: active_index,
    detail_btn_label,
    rows: tooltip_rows
  };
}
