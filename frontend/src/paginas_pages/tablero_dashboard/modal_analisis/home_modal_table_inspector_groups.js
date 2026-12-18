/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_table_inspector_groups.js
 * En esta parte separé la resolución de inspección para filas de tablas agrupadas
 * (Equipos, Líneas/Turnos, Marcas, Matriz de Correlaciones y Resumen Estadístico).
 */

import { format_param_name, extract_raw_value } from '../home_data_extractor.js';
import { calculate_percentile } from '../../../utilidades_utils/estadistica_spc/statistics.js';
import { compute_pearson_pairs } from '../../../utilidades_utils/estadistica_spc/correlation_helpers.js';
import { get_all_brand_definitions, get_correlation_variables } from '../../../utilidades_utils/especificaciones_pts/constants.js';
import { normalize_brand_key, get_brand_specifications_master } from '../../../utilidades_utils/especificaciones_pts/quality_brand_normalizer.js';
import { get_mostos_data, get_fermentaciones_data, get_reposos_data, get_integrado_data } from '../../../servicios_datos_services/data_service.js';
import { agrupar_muestras_por_equipo } from '../../../utilidades_utils/graficas_charts/chart_equipment_groups.js';

const fmt_num = (v, dec = 3, unit = '') => (v != null && !isNaN(Number(v)) ? `${Number(v).toFixed(dec)} ${unit}`.trim() : '—');

/** Calcula resumen de 5 números (Min, Q1, Mediana, Q3, Max, Media, IQR). */
export function resumen_cuartiles(datos) {
  const ord = [...datos].sort((a, b) => a - b);
  const n = ord.length;
  if (!n) return { n: 0, min: null, q1: null, median: null, mean: null, q3: null, max: null, iqr: null };
  const q1 = calculate_percentile(ord, 0.25), median = calculate_percentile(ord, 0.50), q3 = calculate_percentile(ord, 0.75);
  return { n, min: ord[0], q1, median, mean: ord.reduce((a, b) => a + b, 0) / n, q3, max: ord[n - 1], iqr: q3 - q1 };
}

function resolver_fila_box(etiqueta, datos, muestras, li, ls, unit, proceso) {
  const st = resumen_cuartiles(datos);
  const tiene_lim = (li != null && !isNaN(li)) || (ls != null && !isNaN(ls));
  const fuera = st.n > 0 && tiene_lim && ((li != null && st.min < li) || (ls != null && st.max > ls));
  return {
    title: etiqueta, badge: `n = ${st.n}`, badge_alert: fuera,
    rows: [
      ['Mediana (Q2):', fmt_num(st.median, 3, unit), '#38BDF8'],
      ['Media (x̄):', fmt_num(st.mean, 3, unit), '#10B981'],
      ['Caja (Q1 — Q3):', `${fmt_num(st.q1)} — ${fmt_num(st.q3)}`],
      ['Mínimo — Máximo:', `${fmt_num(st.min)} — ${fmt_num(st.max)}`],
      ...(tiene_lim ? [['Límites (LI — LS):', `${li != null ? Number(li).toFixed(2) : '-'} — ${ls != null ? Number(ls).toFixed(2) : '-'} ${unit}`, fuera ? '#EF4444' : '#10B981']] : []),
      ['Estatus:', st.n === 0 ? '⚪ Sin datos' : (fuera ? '🔴 Fuera de Norma' : '🟢 Conforme'), fuera ? '#EF4444' : '#10B981']
    ],
    detail_label: `📊 Ver detalle y ${st.n} muestras ▸`,
    detail_payload: { type: 'box_group', label: etiqueta, stats: st, unit, lower_limit: li, upper_limit: ls, samples: muestras, proceso }
  };
}

/** Resuelve una fila de tablas agrupadas (Box Plots, Correlaciones o Resumen Estadístico). */
export function resolver_fila_grupos_o_especial(target_id, row_idx, params, proceso, unit, values, records, es_mostos, tr_element = null) {
  if (target_id === 'chart_box_equipment') {
    const grps = agrupar_muestras_por_equipo(records, values, proceso);
    const g = grps[row_idx];
    return g ? resolver_fila_box(g.label, g.data, g.samples, params.limits?.min, params.limits?.max, unit, proceso) : null;
  }

  if (target_id === 'chart_box_responsible') {
    const grps = es_mostos
      ? ['Línea 1', 'Línea 2', 'Línea 3', 'Línea 4'].map(l => ({ label: l, d: [], s: [] }))
      : ['Turno 1 (Matutino)', 'Turno 2 (Vespertino)', 'Turno 3 (Nocturno)'].map(l => ({ label: l, d: [], s: [] }));
    records.forEach((r, i) => {
      const v = values[i]; if (typeof v !== 'number' || isNaN(v)) return;
      const idxs = es_mostos ? (String((r?.raw_record || r)?.linea ?? '').match(/[1-4]/g) || []).map(t => Number(t) - 1) : [parseInt(r.turno, 10) - 1].filter(n => n >= 0 && n <= 2);
      idxs.forEach(k => { grps[k].d.push(v); grps[k].s.push({ valor: v, registro: r }); });
    });
    const g = grps[row_idx];
    return g ? resolver_fila_box(g.label, g.d, g.s, params.limits?.min, params.limits?.max, unit, proceso) : null;
  }

  if (target_id === 'chart_box_brand') {
    const base = params.is_tank_filtered ? records.map(r => r?.raw_record || r)
      : (proceso === 'mostos' ? get_mostos_data('TODAS') : proceso === 'reposos' ? get_reposos_data('TODAS') : proceso === 'integrado' ? get_integrado_data('TODAS') : get_fermentaciones_data('TODAS')) || [];
    const defs = get_all_brand_definitions(), param_act = params.active_modal_param || params.parameter_key;
    const map = new Map(defs.map(d => [d.key, { d: [], s: [] }]));
    base.forEach(reg => {
      const raw_m = String(reg.marca || reg.categoria || reg.pestaña || ''), norm = normalize_brand_key(raw_m);
      const def = defs.find(d => d.key === norm || d.aliases.includes(norm) || d.aliases.includes(raw_m.trim().toUpperCase()));
      const v = def ? extract_raw_value(reg, param_act, proceso) : null;
      if (def && v !== null && !isNaN(v)) { map.get(def.key).d.push(v); map.get(def.key).s.push({ valor: v, registro: reg }); }
    });
    const lista = params.is_tank_filtered ? defs.filter(d => map.get(d.key).d.length > 0) : defs;
    const def = (lista.length ? lista : defs)[row_idx];
    if (!def) return null;
    const esp = (get_brand_specifications_master(def.key, proceso) || {})[param_act] || params.limits || {};
    return resolver_fila_box(def.label, map.get(def.key).d, map.get(def.key).s, esp.min ?? null, esp.max ?? null, unit, proceso);
  }

  if (target_id === 'correlation_matrix_container') {
    const vars = get_correlation_variables(proceso);
    const pares = [];
    for (let i = 0; i < vars.length; i++) for (let j = i + 1; j < vars.length; j++) {
      const pts = [], samps = [];
      records.forEach(r => {
        const raw = r?.raw_record || r, vx = extract_raw_value(raw, vars[i], proceso), vy = extract_raw_value(raw, vars[j], proceso);
        if (vx !== null && vy !== null && !isNaN(vx) && !isNaN(vy)) { pts.push({ x: vx, y: vy }); samps.push({ valor: vx, registro: r }); }
      });
      const r_val = pts.length >= 3 ? compute_pearson_pairs(pts) : 0;
      pares.push({ vx: vars[i], vy: vars[j], n: pts.length, r: r_val, r2: r_val * r_val, samples: samps });
    }
    pares.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
    const par = pares[row_idx];
    if (!par) return null;
    return {
      title: `${format_param_name(par.vx)} vs ${format_param_name(par.vy)}`,
      badge: `r = ${par.r.toFixed(3)}`, badge_alert: Math.abs(par.r) >= 0.7,
      rows: [
        ['Pares Emparejados:', `${par.n} muestras`],
        ['Coeficiente Pearson (r):', par.r.toFixed(4), Math.abs(par.r) >= 0.6 ? '#EF4444' : '#38BDF8'],
        ['Determinación (R²):', `${(par.r2 * 100).toFixed(1)}%`, '#10B981'],
        ['Dirección:', Math.abs(par.r) < 0.05 ? 'Neutra' : (par.r > 0 ? '↗ Directa' : '↘ Inversa')]
      ],
      detail_label: `🔬 Ver ${par.n} muestras pareadas ▸`,
      detail_payload: { type: 'box_group', label: `${format_param_name(par.vx)} vs ${format_param_name(par.vy)}`, stats: resumen_cuartiles(par.samples.map(s => s.valor)), unit: '', samples: par.samples, proceso }
    };
  }

  if (target_id === 'card_stats_summary' || target_id === 'stats_summary') {
    const celdas = tr_element ? Array.from(tr_element.querySelectorAll('td')).map(td => td.textContent.trim()) : [];
    const cat = celdas[0] || 'Métrica SPC', met = celdas[1] || `Indicador #${row_idx + 1}`, val = celdas[2] || '—', ref = celdas[3] || unit, interp = celdas[4] || 'Evaluación metrológica ISO 7870-2';
    const muestras = values.map((v, i) => ({ valor: v, registro: records[i] || null })).filter(m => typeof m.valor === 'number' && !isNaN(m.valor));
    return {
      title: met, badge: cat, badge_alert: false,
      rows: [['Valor Calculado:', val, '#38BDF8'], ['Unidad / Ref.:', ref], ['Interpretación:', interp, '#10B981'], ['Base Muestral:', `${muestras.length} muestras`]],
      detail_label: `📊 Explorar ${muestras.length} muestras base ▸`,
      detail_payload: { type: 'box_group', label: `${met} (${val})`, stats: resumen_cuartiles(muestras.map(m => m.valor)), unit, lower_limit: params.limits?.min, upper_limit: params.limits?.max, samples: muestras, proceso }
    };
  }

  return null;
}
