/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_table_series.js
 * Tablas de serie operativa lote por lote e histograma de distribución de frecuencias.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { format_param_name } from '../home_data_extractor.js';
import { resolve_indicator_spec_for_record } from '../../../utilidades_utils/graficas_charts/chart_trend_tooltip.js';
import { formatear_etiqueta_equipo } from '../../../utilidades_utils/graficas_charts/chart_equipment_groups.js';
import {
  calcular_ventana_paginacion,
  generar_atributos_paginacion,
  renderizar_barra_paginacion_modal
} from './home_modal_table_pagination.js';

/** Construye la tabla operativa lote por lote (paginada) para la vista de Tendencia. */
export function build_trend_data_table(parametros, opciones_pag = {}) {
  const values = parametros.values || [];
  const labels = parametros.labels || [];
  const records = parametros.raw_records || [];
  const has_multi = Array.isArray(parametros.multi_indicators) && parametros.multi_indicators.length > 1;
  const is_dual = !has_multi && parametros.compare_param_key && parametros.compare_param_key !== parametros.parameter_key;
  const extra_indicators = has_multi
    ? parametros.multi_indicators.slice(1)
    : (is_dual ? [{
      key: parametros.compare_param_key,
      label: format_param_name(parametros.compare_param_key),
      unit: parametros.compare_unit || '',
      color: '#06B6D4',
      values: parametros.compare_values || []
    }] : []);
  const lower_limit = parametros.limits?.min;
  const upper_limit = parametros.limits?.max;
  const es_mostos = parametros.proceso === 'mostos' || records.slice(0, 20).some(r => (r?.raw_record || r)?.cocto);
  const ventana = calcular_ventana_paginacion(values.length, opciones_pag);

  // En esta parte paginé la Tabla de Datos (200 filas/pág) para abrir instantáneamente incluso con >30,000 muestras.
  let rows_html = '';
  for (let sample_index = ventana.start; sample_index < ventana.end; sample_index += 1) {
    const measured_val = values[sample_index];
    const has_valid_val = measured_val !== null && measured_val !== undefined && !isNaN(measured_val);
    const sample_label = labels[sample_index] || `Muestra #${sample_index + 1}`;
    const raw_entry = records[sample_index]?.raw_record || records[sample_index] || {};
    const proc_fila = raw_entry.proceso || parametros.proceso || (es_mostos ? 'mostos' : 'fermentaciones');
    const tank_label = formatear_etiqueta_equipo(raw_entry, proc_fila) || sample_label || '—';
    const shift_label = raw_entry.turno ? `T-${raw_entry.turno}` : '—';

    const extra_cells_html = extra_indicators.map(ind => {
      const ind_val = ind?.values?.[sample_index];
      const txt_val = (ind_val !== null && ind_val !== undefined && !isNaN(ind_val))
        ? `${Number(ind_val).toFixed(3)} ${ind.unit || ''}`.trim()
        : '—';
      return `<td class="text_right font_bold" style="color:${ind.color || '#06B6D4'};">${txt_val}</td>`;
    }).join('');

    const esp_fila = resolve_indicator_spec_for_record(raw_entry, proc_fila, parametros.parameter_key, { min: lower_limit, max: upper_limit });
    const row_li = esp_fila?.min ?? lower_limit;
    const row_ls = esp_fila?.max ?? upper_limit;
    const is_out_spec = has_valid_val && ((row_li != null && measured_val < row_li) || (row_ls != null && measured_val > row_ls));
    const status_badge = is_out_spec
      ? '<span class="table_status_badge status_danger">🔴 Fuera</span>'
      : '<span class="table_status_badge status_success">🟢 En Norma</span>';

    const cocto_limpio = String(raw_entry.cocto || '').replace(/^#+/, '').trim();
    const cocto_txt = raw_entry.es_llenado_tcc
      ? `${raw_entry.total_coctos || 0}c (${raw_entry.cocto || '—'})`
      : `#${cocto_limpio || '—'}`;
    const id_cells_html = es_mostos
      ? `<td class="font_semibold text_cyan">${tank_label}</td><td class="text_center font_bold">${cocto_txt}</td><td class="text_center">L${raw_entry.linea || '—'}</td><td class="font_semibold">${raw_entry.marca || '—'}</td><td class="text_center">${raw_entry.fecha_rango || raw_entry.fecha || '—'}</td>`
      : `<td class="font_semibold text_cyan">${tank_label}</td><td class="font_semibold">${raw_entry.marca || raw_entry.categoria || '—'}</td><td class="text_center">${shift_label}</td><td class="text_center">${raw_entry.fecha || '—'}</td>`;

    rows_html += `
      <tr data-orig-idx="${sample_index}">
        <td class="text_center font_mono">${sample_index + 1}</td>
        ${id_cells_html}
        <td class="text_right font_bold ${is_out_spec ? 'text_danger' : 'text_primary'}">${has_valid_val ? `${Number(measured_val).toFixed(3)} ${parametros.unit}` : '—'}</td>
        ${extra_cells_html}
        <td class="text_center font_mono text_muted">${row_li != null ? Number(row_li).toFixed(2) : '-'} — ${row_ls != null ? Number(row_ls).toFixed(2) : '-'}</td>
        <td class="text_center">${status_badge}</td>
      </tr>
    `;
  }

  const id_headers_html = es_mostos
    ? '<th>TCC</th><th class="text_center">Cocto</th><th class="text_center">Línea</th><th>Marca</th><th class="text_center">Fecha</th>'
    : `<th>${parametros.proceso === 'integrado' ? 'BBT / Equipo' : 'Tanque / Equipo'}</th><th>Marca</th><th class="text_center">Turno</th><th class="text_center">Fecha</th>`;

  const extra_headers_html = extra_indicators.map(ind => (
    `<th class="text_right"><span class="modal_ind_dot" style="background:${ind.color || '#06B6D4'};"></span>${ind.label}${ind.unit ? ` (${ind.unit})` : ''}</th>`
  )).join('');
  const titulo_indicadores = [
    format_param_name(parametros.parameter_key),
    ...extra_indicators.map(ind => ind.label)
  ].join(' · ');

  const barra_pag = renderizar_barra_paginacion_modal(ventana);
  const resumen_lotes = ventana.total_pages > 1
    ? `${ventana.start + 1}–${ventana.end} de ${values.length.toLocaleString('es-MX')} Lotes`
    : `${values.length} Lotes Mostrados`;

  return `
    <div class="modal_table_scroll_container" ${generar_atributos_paginacion(ventana)}>
      <div class="modal_table_toolbar">
        <span class="modal_table_badge">📈 Registros Operativos Lote por Lote: <strong>${titulo_indicadores}</strong></span>
        <span class="modal_table_info">${resumen_lotes}</span>
      </div>
      <table class="modal_data_table">
        <thead>
          <tr>
            <th class="text_center">#</th>
            ${id_headers_html}
            <th class="text_right">${format_param_name(parametros.parameter_key)} (${parametros.unit})</th>
            ${extra_headers_html}
            <th class="text_center">Límites (LI — LS)</th>
            <th class="text_center">Estatus</th>
          </tr>
        </thead>
        <tbody>${rows_html}</tbody>
      </table>
      ${barra_pag}
    </div>
  `;
}

/** Construye la tabla de frecuencias por clases (bins) del histograma. */
export function build_histogram_frequency_table(parametros) {
  const values = (parametros.values || []).filter(val => typeof val === 'number' && !isNaN(val));
  if (values.length === 0) return '<div class="modal_table_empty">No hay datos para histograma.</div>';

  const bins_count = Math.max(5, Math.min(20, Math.round(Math.sqrt(values.length))));
  const min_val = Math.min(...values);
  const max_val = Math.max(...values);
  const bin_width = (max_val - min_val) / (bins_count || 1);

  const bins = Array(bins_count).fill(0).map((_, bin_index) => ({
    min: min_val + bin_index * bin_width,
    max: min_val + (bin_index + 1) * bin_width,
    count: 0
  }));

  values.forEach(sample_val => {
    let placed = false;
    for (let bin_index = 0; bin_index < bins.length; bin_index += 1) {
      if (sample_val >= bins[bin_index].min && (bin_index === bins.length - 1 ? sample_val <= bins[bin_index].max : sample_val < bins[bin_index].max)) {
        bins[bin_index].count += 1;
        placed = true;
        break;
      }
    }
    if (!placed && bins.length > 0) bins[bins.length - 1].count += 1;
  });

  let accumulated_count = 0;
  const rows_html = bins.map((bin_item, bin_index) => {
    accumulated_count += bin_item.count;
    const relative_pct = ((bin_item.count / values.length) * 100).toFixed(1);
    const accum_pct = ((accumulated_count / values.length) * 100).toFixed(1);
    return `
      <tr>
        <td class="text_center font_bold">${bin_index + 1}</td>
        <td class="font_mono">${bin_item.min.toFixed(3)} — ${bin_item.max.toFixed(3)} ${parametros.unit}</td>
        <td class="text_right font_bold text_primary">${bin_item.count}</td>
        <td class="text_right">${relative_pct}%</td>
        <td class="text_right font_semibold text_cyan">${accum_pct}%</td>
      </tr>
    `;
  }).join('');

  return `
    <div class="modal_table_scroll_container">
      <div class="modal_table_toolbar">
        <span class="modal_table_badge">📊 Tabla de Frecuencias de Distribución: <strong>${format_param_name(parametros.parameter_key)}</strong></span>
        <span class="modal_table_info">${values.length} Muestras en ${bins_count} Clases</span>
      </div>
      <table class="modal_data_table">
        <thead>
          <tr>
            <th class="text_center">Clase</th>
            <th>Rango del Intervalo (Bin)</th>
            <th class="text_right">Frecuencia Observada (n)</th>
            <th class="text_right">Frecuencia Relativa (%)</th>
            <th class="text_right">Acumulado (%)</th>
          </tr>
        </thead>
        <tbody>${rows_html}</tbody>
      </table>
    </div>
  `;
}
