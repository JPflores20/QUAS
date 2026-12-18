/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_table_inspector_data.js
 * En esta parte desarrollé el resolvedor unificado de inspección por fila para
 * las 12 tablas del modal (Tendencia, X̄–S, Histograma, Q-Q, Regresión,
 * Dispersión, Box Plots, Correlaciones y Resumen Estadístico).
 */

import { format_param_name } from '../home_data_extractor.js';
import { calculate_rational_subgroups } from '../../../utilidades_utils/estadistica_spc/statistics.js';
import { calculate_regression } from '../../../utilidades_utils/estadistica_spc/capability.js';
import { resolve_indicator_spec_for_record, format_indicator_with_spec } from '../../../utilidades_utils/graficas_charts/chart_trend_tooltip.js';
import { resolver_fila_grupos_o_especial } from './home_modal_table_inspector_groups.js';
import { formatear_etiqueta_equipo } from '../../../utilidades_utils/graficas_charts/chart_equipment_groups.js';

const limpiar_cocto = (v) => String(v || '').replace(/^#+/, '').trim();
const fmt_num = (v, dec = 3, unit = '') => (v != null && !isNaN(Number(v)) ? `${Number(v).toFixed(dec)} ${unit}`.trim() : '—');

function construir_etiqueta_reg(reg, idx, es_mostos, proceso = 'fermentaciones') {
  const raw = reg?.raw_record || reg || {};
  const tk = raw.tcc ?? raw.bbt ?? raw.tanque;
  const c = limpiar_cocto(raw.cocto);
  if (raw.es_llenado_tcc || raw.coctos_detalle?.length) return `TCC ${tk || '—'} (${raw.total_coctos || raw.coctos_detalle?.length || 1}c)`;
  if (es_mostos && tk) return c ? `TCC ${tk} · #${c}` : `TCC ${tk}`;
  return formatear_etiqueta_equipo(raw, proceso) || raw.id || `Muestra #${idx + 1}`;
}

/** Resuelve tarjeta de inspección + payload de detalle completo para cualquier fila de las 12 tablas. */
export function resolve_table_row_inspection(target_id, row_idx, params, tr_element = null) {
  if (!params || row_idx < 0) return null;
  const proceso = params.proceso || 'fermentaciones';
  const unit = params.unit || '';
  const values = params.values || [];
  const records = params.raw_records || [];
  const es_mostos = proceso === 'mostos' || records.some(r => (r?.raw_record || r)?.cocto);

  if (target_id === 'chart_trend') {
    const rec = records[row_idx];
    const raw = rec?.raw_record || rec || {};
    const val = values[row_idx];
    const esp = resolve_indicator_spec_for_record(raw, raw.proceso || proceso, params.parameter_key, params.limits);
    const fmt = format_indicator_with_spec(val, unit, params.parameter_key, esp);
    const n_c = raw.total_coctos || raw.coctos_detalle?.length || 1;
    const es_llen = Boolean(raw.es_llenado_tcc || raw.coctos_detalle?.length);
    return {
      title: construir_etiqueta_reg(rec, row_idx, es_mostos, proceso),
      badge: es_mostos ? `L${raw.linea || '—'} · ${raw.marca || 'Mosto'}` : (raw.marca || raw.categoria || `Lote #${row_idx + 1}`),
      badge_alert: fmt.is_out,
      rows: [
        ['Fecha:', raw.fecha_rango || raw.fecha || '—'],
        ...(!es_mostos && (raw.turno || raw.operador_quas || raw.responsable) ? [['Turno / Analista:', [raw.turno ? `T-${raw.turno}` : '', raw.operador_quas || raw.responsable || ''].filter(Boolean).join(' · ')]] : []),
        ...(!es_mostos && (raw.sap || raw.n_sap || raw.core) ? [['SAP / CORE:', [raw.sap || raw.n_sap ? `SAP ${raw.sap || raw.n_sap}` : '', raw.core ? `CORE ${raw.core}` : ''].filter(Boolean).join(' · ')]] : []),
        [`${format_param_name(params.parameter_key)}:`, `${fmt.val_txt} ${fmt.badge}`, fmt.is_out ? '#EF4444' : '#38BDF8'],
        ...(fmt.has_spec ? [[`Especificación (${esp?.marca_esp || 'PTS'}):`, `${fmt.spec_txt} ${unit}`, fmt.is_out ? '#EF4444' : '#10B981']] : []),
        ['Estatus:', fmt.is_out ? '🔴 Fuera de Norma' : '🟢 Conforme', fmt.is_out ? '#EF4444' : '#10B981']
      ],
      detail_label: es_llen ? `🔢 Ver ${n_c} ${n_c === 1 ? 'cocto' : 'coctos'} completos ▸` : '📋 Ver ficha completa ▸',
      detail_payload: { record: rec || raw, proceso }
    };
  }

  if (target_id === 'chart_xs_double') {
    const pares = values.map((v, i) => ({ valor: v, registro: records[i] || null, etiqueta: params.labels?.[i] || `L${i + 1}` })).filter(p => typeof p.valor === 'number' && !isNaN(p.valor));
    const sub = calculate_rational_subgroups(pares.map(p => p.valor), 4);
    if (row_idx >= sub.means.length) return null;
    const x_v = sub.means[row_idx], s_v = sub.s_values[row_idx];
    const cl_x = sub.overall_mean ?? params.mean, cl_s = sub.s_mean ?? params.std_dev;
    const lsc_x = cl_x + 1.628 * cl_s, lic_x = cl_x - 1.628 * cl_s, lsc_s = 2.266 * cl_s, lic_s = 0;
    const out_x = x_v > lsc_x || x_v < lic_x, out_s = s_v > lsc_s || s_v < lic_s;
    const lbl = `Sub ${row_idx + 1} (L${row_idx * 4 + 1}-${row_idx * 4 + 4})`;
    const samples = pares.slice(row_idx * 4, row_idx * 4 + 4);
    return {
      title: lbl, badge: (out_x || out_s) ? '⚠ 3σ' : '✓ SPC', badge_alert: out_x || out_s,
      rows: [
        ['Media Subgrupo (X̄):', fmt_num(x_v, 3, unit), out_x ? '#EF4444' : '#38BDF8'],
        ['Control X̄ (LIC—LSC):', `${lic_x.toFixed(3)} — ${lsc_x.toFixed(3)}`],
        ['Desviación (S):', fmt_num(s_v, 3, unit), out_s ? '#EF4444' : '#10B981'],
        ['Control S (LIC—LSC):', `0.000 — ${lsc_s.toFixed(3)}`],
        ['Estatus:', (out_x || out_s) ? '🔴 Fuera de Control' : '🟢 En Control', (out_x || out_s) ? '#EF4444' : '#10B981']
      ],
      detail_label: `🔬 Ver ${samples.length} muestras del subgrupo ▸`,
      detail_payload: { type: 'subgroup_xs', sub_idx: row_idx, label: lbl, mean_val: x_v, s_val: s_v, lsc_x, lic_x, cl_x, lsc_s, lic_s, cl_s, unit, proceso, samples }
    };
  }

  if (target_id === 'chart_histogram') {
    const pares = values.map((v, i) => ({ valor: v, registro: records[i] || null })).filter(p => typeof p.valor === 'number' && !isNaN(p.valor));
    if (!pares.length) return null;
    const n_bins = Math.max(5, Math.min(20, Math.round(Math.sqrt(pares.length))));
    const min_v = Math.min(...pares.map(p => p.valor)), max_v = Math.max(...pares.map(p => p.valor));
    const bw = (max_v - min_v) / (n_bins || 1);
    if (row_idx >= n_bins) return null;
    const b_min = min_v + row_idx * bw, b_max = min_v + (row_idx + 1) * bw;
    const samples = pares.filter(p => p.valor >= b_min && (row_idx === n_bins - 1 ? p.valor <= b_max : p.valor < b_max));
    const pct = ((samples.length / pares.length) * 100).toFixed(1);
    const center = (b_min + b_max) / 2;
    const is_out = (params.limits?.min != null && center < params.limits.min) || (params.limits?.max != null && center > params.limits.max);
    return {
      title: `Clase #${row_idx + 1}: [${b_min.toFixed(3)} — ${b_max.toFixed(3)}]`,
      badge: `n = ${samples.length}`, badge_alert: is_out,
      rows: [
        ['Frecuencia Observada:', `${samples.length} muestras`, '#38BDF8'],
        ['Frecuencia Relativa:', `${pct}%`, '#10B981'],
        ['Estatus PTS:', is_out ? '🔴 Fuera de Norma' : '🟢 Conforme', is_out ? '#EF4444' : '#10B981']
      ],
      detail_label: `📊 Ver ${samples.length} muestras en esta clase ▸`,
      detail_payload: { type: 'histogram_bin', bin_idx: row_idx, range_from: b_min.toFixed(3), range_to: b_max.toFixed(3), count: samples.length, relative_pct: pct, gaussian: '—', lower_limit: params.limits?.min, upper_limit: params.limits?.max, is_out, unit, proceso, samples }
    };
  }

  if (target_id === 'chart_normal_prob') {
    const pares = values.map((v, i) => ({ valor: v, registro: records[i] || null })).filter(p => typeof p.valor === 'number' && !isNaN(p.valor)).sort((a, b) => a.valor - b.valor);
    const item = pares[row_idx];
    if (!item) return null;
    const p = (row_idx + 1 - 0.375) / (pares.length + 0.25);
    const tf = Math.sqrt(-2 * Math.log(p < 0.5 ? p : 1 - p));
    const z = (tf - (2.515517 + 0.802853 * tf + 0.010328 * tf * tf) / (1 + 1.432788 * tf + 0.189269 * tf * tf + 0.001308 * tf * tf * tf)) * (p < 0.5 ? -1 : 1);
    return {
      title: `Orden #${row_idx + 1} · ${construir_etiqueta_reg(item.registro, row_idx, es_mostos, proceso)}`,
      badge: `${z.toFixed(2)}σ`, badge_alert: Math.abs(z) > 2,
      rows: [
        ['Valor Medido:', fmt_num(item.valor, 3, unit), '#38BDF8'],
        ['Cuantil Teórico Z:', `${z.toFixed(3)}σ`, Math.abs(z) > 2 ? '#EF4444' : '#10B981'],
        ['Probabilidad Acumulada:', `${(p * 100).toFixed(2)}%`]
      ],
      detail_label: '📋 Ver ficha completa ▸',
      detail_payload: { record: item.registro || { valor: item.valor }, proceso }
    };
  }

  if (target_id === 'chart_regression' || target_id === 'chart_scatter') {
    const is_dual = Boolean(params.compare_param_key && params.compare_param_key !== params.parameter_key);
    const pts = is_dual
      ? records.map((reg, i) => ({ x: values[i], y: params.compare_values?.[i], reg })).filter(p => typeof p.x === 'number' && !isNaN(p.x) && typeof p.y === 'number' && !isNaN(p.y))
      : values.map((v, i) => ({ x: i + 1, y: v, reg: records[i] })).filter(p => typeof p.y === 'number' && !isNaN(p.y));
    const pt = pts[row_idx];
    if (!pt) return null;
    const reg_stat = calculate_regression(pts);
    const y_hat = reg_stat.m * pt.x + reg_stat.b, res = pt.y - y_hat;
    const alerta = Math.abs(res) > 2 * (reg_stat.se || 0);
    const raw = pt.reg?.raw_record || pt.reg || {};
    const es_llen = Boolean(raw.es_llenado_tcc || raw.coctos_detalle?.length);
    return {
      title: construir_etiqueta_reg(pt.reg, row_idx, es_mostos, proceso),
      badge: alerta ? '⚠ Residual' : `Par #${row_idx + 1}`, badge_alert: alerta,
      rows: [
        [is_dual ? `X (${format_param_name(params.parameter_key)}):` : 'X (Lote):', is_dual ? fmt_num(pt.x, 3, unit) : String(pt.x), '#38BDF8'],
        [is_dual ? `Y (${format_param_name(params.compare_param_key)}):` : `Y (${format_param_name(params.parameter_key)}):`, fmt_num(pt.y, 3, is_dual ? params.compare_unit : unit), '#10B981'],
        ['Ajuste Estimado (Ŷ):', fmt_num(y_hat, 3)],
        ['Residual (e = Y - Ŷ):', fmt_num(res, 4), alerta ? '#EF4444' : '#38BDF8']
      ],
      detail_label: es_llen ? `🔢 Ver ${raw.total_coctos || raw.coctos_detalle?.length} coctos completos ▸` : '📋 Ver ficha completa ▸',
      detail_payload: { record: pt.reg || raw, proceso }
    };
  }

  return resolver_fila_grupos_o_especial(target_id, row_idx, params, proceso, unit, values, records, es_mostos, tr_element);
}
