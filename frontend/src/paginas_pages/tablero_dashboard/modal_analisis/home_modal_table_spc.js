/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_table_spc.js
 * Tablas analíticas SPC: subgrupos X̄-S, probabilidad normal Q-Q y regresión bivariable.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { format_param_name } from '../home_data_extractor.js';
import { calculate_rational_subgroups } from '../../../utilidades_utils/estadistica_spc/statistics.js';
import { calculate_regression } from '../../../utilidades_utils/estadistica_spc/capability.js';
import { formatear_etiqueta_equipo } from '../../../utilidades_utils/graficas_charts/chart_equipment_groups.js';
import { calcular_ventana_paginacion, generar_atributos_paginacion, renderizar_barra_paginacion_modal } from './home_modal_table_pagination.js';

/** Construye la tabla paginada de auditoría de subgrupos racionales (n=4) para cartas X̄-S. */
export function build_xs_subgroups_table(parametros, opciones_pag = {}) {
  const values = (parametros.values || []).filter(v => typeof v === 'number' && !isNaN(v));
  const datos_subgrupos = calculate_rational_subgroups(values, 4);
  const subgroup_labels = (datos_subgrupos.labels && datos_subgrupos.labels.length > 0)
    ? datos_subgrupos.labels
    : (datos_subgrupos.means || []).map((_, idx) => `Sub ${idx + 1} (L${idx * 4 + 1}-${idx * 4 + 4})`);
  const ventana = calcular_ventana_paginacion(subgroup_labels.length, opciones_pag);
  const lsc_mean = datos_subgrupos.ucl_x ?? (parametros.mean + 3 * (parametros.std_dev / 2));
  const lic_mean = datos_subgrupos.lcl_x ?? Math.max(0, parametros.mean - 3 * (parametros.std_dev / 2));
  const lsc_std = datos_subgrupos.ucl_s ?? (parametros.std_dev * 2.266);

  let rows_html = '';
  for (let subgroup_idx = ventana.start; subgroup_idx < ventana.end; subgroup_idx += 1) {
    const subgroup_label = subgroup_labels[subgroup_idx];
    const subgroup_mean = datos_subgrupos.means[subgroup_idx] ?? 0;
    const subgroup_std = datos_subgrupos.s_values[subgroup_idx] ?? 0;
    const out_mean = subgroup_mean > lsc_mean || subgroup_mean < lic_mean;
    const out_std = subgroup_std > lsc_std || subgroup_std < 0;
    const status_badge = (out_mean || out_std)
      ? '<span class="table_status_badge status_danger">⚡ Alerta SPC</span>'
      : '<span class="table_status_badge status_success">✓ En Control</span>';

    rows_html += `
      <tr data-orig-idx="${subgroup_idx}">
        <td class="text_center font_bold">${subgroup_label}</td>
        <td class="text_right font_bold ${out_mean ? 'text_danger' : 'text_primary'}">${Number(subgroup_mean).toFixed(3)} ${parametros.unit}</td>
        <td class="text_center font_mono text_muted">${Number(lic_mean).toFixed(3)} — ${Number(lsc_mean).toFixed(3)}</td>
        <td class="text_right font_bold ${out_std ? 'text_danger' : 'text_cyan'}">${Number(subgroup_std).toFixed(3)}</td>
        <td class="text_center font_mono text_muted">0.000 — ${Number(lsc_std).toFixed(3)}</td>
        <td class="text_center">${status_badge}</td>
      </tr>
    `;
  }

  return `
    <div class="modal_table_scroll_container" ${generar_atributos_paginacion(ventana)}>
      <div class="modal_table_toolbar">
        <span class="modal_table_badge">📐 Cartas de Control X̄ - S (Subgrupos Racionales n=4): <strong>${format_param_name(parametros.parameter_key)}</strong></span>
        <span class="modal_table_info">${datos_subgrupos.means.length.toLocaleString('es-MX')} Subgrupos Auditados</span>
      </div>
      <table class="modal_data_table">
        <thead>
          <tr>
            <th class="text_center">Subgrupo (n=4)</th>
            <th class="text_right">Media Subgrupo (X̄)</th>
            <th class="text_center">Límites Control X̄ (LIC — LSC)</th>
            <th class="text_right">Desviación Subgrupo (S)</th>
            <th class="text_center">Límites Control S (LIC — LSC)</th>
            <th class="text_center">Estatus Estadístico</th>
          </tr>
        </thead>
        <tbody>${rows_html}</tbody>
      </table>
      ${renderizar_barra_paginacion_modal(ventana)}
    </div>
  `;
}

/** Construye la tabla paginada de cuantiles teóricos Z para el papel de probabilidad normal Q-Q. */
export function build_normal_probability_table(parametros, opciones_pag = {}) {
  const values = (parametros.values || []).filter(val => typeof val === 'number' && !isNaN(val));
  const sorted_values = [...values].sort((first_val, second_val) => first_val - second_val);
  const sample_count = sorted_values.length;
  if (sample_count === 0) return '<div class="modal_table_empty">Sin datos de probabilidad.</div>';
  const ventana = calcular_ventana_paginacion(sample_count, opciones_pag);

  let rows_html = '';
  for (let rank_index = ventana.start; rank_index < ventana.end; rank_index += 1) {
    const measured_val = sorted_values[rank_index];
    const probability = (rank_index + 1 - 0.375) / (sample_count + 0.25);
    const tail_factor = Math.sqrt(-2 * Math.log(probability < 0.5 ? probability : 1 - probability));
    const z_score = (tail_factor - (2.515517 + 0.802853 * tail_factor + 0.010328 * tail_factor * tail_factor) / (1 + 1.432788 * tail_factor + 0.189269 * tail_factor * tail_factor + 0.001308 * tail_factor * tail_factor * tail_factor)) * (probability < 0.5 ? -1 : 1);
    const prob_pct = (probability * 100).toFixed(2);

    rows_html += `
      <tr data-orig-idx="${rank_index}">
        <td class="text_center font_mono">${rank_index + 1}</td>
        <td class="font_bold text_primary">${Number(measured_val).toFixed(3)} ${parametros.unit}</td>
        <td class="text_right font_mono font_semibold ${Math.abs(z_score) > 2 ? 'text_danger' : 'text_cyan'}">${z_score.toFixed(3)}σ</td>
        <td class="text_right font_mono">${prob_pct}%</td>
      </tr>
    `;
  }

  return `
    <div class="modal_table_scroll_container" ${generar_atributos_paginacion(ventana)}>
      <div class="modal_table_toolbar">
        <span class="modal_table_badge">📉 Papel de Probabilidad Normal Q-Q: <strong>${format_param_name(parametros.parameter_key)}</strong></span>
        <span class="modal_table_info">${sample_count.toLocaleString('es-MX')} Puntos Ordenados</span>
      </div>
      <table class="modal_data_table">
        <thead>
          <tr>
            <th class="text_center">Orden (i)</th>
            <th>Valor Medido</th>
            <th class="text_right">Cuantil Normal Teórico Z (σ)</th>
            <th class="text_right">Probabilidad Acumulada (%)</th>
          </tr>
        </thead>
        <tbody>${rows_html}</tbody>
      </table>
      ${renderizar_barra_paginacion_modal(ventana)}
    </div>
  `;
}

/** Construye la tabla paginada de pares emparejados, ajuste lineal y residuales de regresión. */
export function build_bivariate_regression_table(parametros, opciones_pag = {}) {
  const is_dual = Boolean(parametros.compare_param_key && parametros.compare_param_key !== parametros.parameter_key);
  const raw_records = parametros.raw_records || [];
  const es_mostos = parametros.proceso === 'mostos';
  const etiqueta_id = (reg, idx) => {
    const raw = reg?.raw_record || reg || {};
    const tk = raw.tcc ?? raw.bbt ?? raw.tanque;
    const c_lim = String(raw.cocto || '').replace(/^#+/, '').trim();
    if (es_mostos && tk) return `TCC ${tk}${c_lim ? ` · #${c_lim}` : ''}`;
    return formatear_etiqueta_equipo(raw, parametros.proceso || 'fermentaciones') || raw.id || `M-${idx + 1}`;
  };
  const paired_points = is_dual
    ? raw_records.map((_, i) => ({ x: parametros.values?.[i], y: parametros.compare_values?.[i], src_idx: i })).filter(p => typeof p.x === 'number' && !isNaN(p.x) && typeof p.y === 'number' && !isNaN(p.y))
    : (parametros.values || []).map((measured_val, sample_idx) => ({ x: sample_idx + 1, y: measured_val, src_idx: sample_idx })).filter(p => typeof p.y === 'number' && !isNaN(p.y));

  const regression = calculate_regression(paired_points);
  const ventana = calcular_ventana_paginacion(paired_points.length, opciones_pag);
  const col_x_hdr = is_dual ? `X: ${format_param_name(parametros.parameter_key)}` : 'X: Lote Consecutivo';
  const col_y_hdr = is_dual ? `Y: ${format_param_name(parametros.compare_param_key)}` : `Y: ${format_param_name(parametros.parameter_key)} (${parametros.unit || ''})`;

  let rows_html = '';
  for (let point_idx = ventana.start; point_idx < ventana.end; point_idx += 1) {
    const point_item = paired_points[point_idx];
    const predicted_val = regression.m * point_item.x + regression.b;
    const residual_val = point_item.y - predicted_val;
    const label_fila = etiqueta_id(raw_records[point_item.src_idx], point_item.src_idx);
    rows_html += `
      <tr data-orig-idx="${point_idx}">
        <td class="text_center font_mono">${point_idx + 1}</td>
        <td class="text_center">${label_fila}</td>
        <td class="text_right font_bold text_primary">${is_dual ? Number(point_item.x).toFixed(3) : Number(point_item.x)}</td>
        <td class="text_right font_bold text_cyan">${Number(point_item.y).toFixed(3)}</td>
        <td class="text_right font_mono">${Number(predicted_val).toFixed(3)}</td>
        <td class="text_right font_mono font_bold ${Math.abs(residual_val) > 2 * regression.se ? 'text_danger' : ''}">${Number(residual_val).toFixed(3)}</td>
      </tr>
    `;
  }

  return `
    <div class="modal_table_scroll_container" ${generar_atributos_paginacion(ventana)}>
      <div class="modal_table_toolbar">
        <span class="modal_table_badge">📉 Regresión ${is_dual ? 'Bivariable' : 'Lineal'}: <strong>y = ${regression.m.toFixed(4)}x + ${regression.b.toFixed(4)} (R² = ${(regression.r * regression.r).toFixed(4)})</strong></span>
        <span class="modal_table_info">${paired_points.length.toLocaleString('es-MX')} Pares Emparejados</span>
      </div>
      <table class="modal_data_table">
        <thead>
          <tr>
            <th class="text_center">#</th>
            <th class="text_center">Tanque / ID</th>
            <th class="text_right">${col_x_hdr}</th>
            <th class="text_right">${col_y_hdr}</th>
            <th class="text_right">Ajuste Estimado (Ŷ)</th>
            <th class="text_right">Residual (e = Y - Ŷ)</th>
          </tr>
        </thead>
        <tbody>${rows_html}</tbody>
      </table>
      ${renderizar_barra_paginacion_modal(ventana)}
    </div>
  `;
}
