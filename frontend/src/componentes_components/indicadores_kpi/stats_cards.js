/**
 * En esta parte desarrollé: pROPIEDAD INTELECTUAL: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 */

/**
 * stats_cards.js
 * Paneles independientes de alta precisión para Estadística Descriptiva y Capacidad del Proceso (SPC)
 * Diseñados con tipografía técnica de laboratorio, métricas rigurosas y semáforo Six Sigma
 */

import { format_number, format_percentage } from '../../utilidades_utils/nucleo_core/formatters.js';

/**
 * Renderiza la tabla completa de Estadística Descriptiva
 * @param {Object} stats - Estadísticas calculadas
 * @param {string} [unit='°P']
 * @returns {string} HTML
 */
export function render_descriptive_stats_table(stats, unit = '°P') {
  const norm_label = stats.is_normal !== undefined
    ? (stats.is_normal ? '<span class="text_green font_semibold">Normal (p ≥ 0.05)</span>' : '<span class="text_amber font_semibold">No normal (p < 0.05)</span>')
    : 'Conforme';

  const ci_text = (stats.ci_lower !== undefined && stats.ci_upper !== undefined)
    ? `[${format_number(stats.ci_lower, 3)} - ${format_number(stats.ci_upper, 3)}]`
    : '—';

  return `
    <table class="panel_mini_table">
      <tbody>
        <tr><td>N (Muestras Lote)</td><td class="text_right font_semibold">${stats.sample_count}</td></tr>
        <tr><td>Media Aritmética (x̄)</td><td class="text_right font_semibold text_blue">${format_number(stats.mean, 4)} ${unit}</td></tr>
        <tr><td>Error Estándar (SE)</td><td class="text_right font_semibold">${format_number(stats.standard_error || 0, 4)}</td></tr>
        <tr><td>IC 95% para la Media</td><td class="text_right font_semibold">${ci_text}</td></tr>
        <tr><td>Mediana (Q2)</td><td class="text_right font_semibold">${format_number(stats.median, 4)}</td></tr>
        <tr><td>Mínimo</td><td class="text_right font_semibold">${format_number(stats.min, 4)}</td></tr>
        <tr><td>Máximo</td><td class="text_right font_semibold">${format_number(stats.max, 4)}</td></tr>
        <tr><td>Rango (R = Max - Min)</td><td class="text_right font_semibold">${format_number(stats.range || (stats.max - stats.min), 4)}</td></tr>
        <tr><td>Desv. Estándar (s)</td><td class="text_right font_semibold text_blue">${format_number(stats.std_dev, 4)}</td></tr>
        <tr><td>Varianza (s²)</td><td class="text_right font_semibold">${format_number(stats.variance || Math.pow(stats.std_dev, 2), 5)}</td></tr>
        <tr><td>Coef. Variación (CV)</td><td class="text_right font_semibold">${format_percentage(stats.cv || 0)}</td></tr>
        <tr><td>Asimetría (Skewness)</td><td class="text_right font_semibold">${format_number(stats.skewness || 0, 4)}</td></tr>
        <tr><td>Curtosis en Exceso</td><td class="text_right font_semibold">${format_number(stats.kurtosis || 0, 4)}</td></tr>
        <tr><td>Test Normalidad (A-D)</td><td class="text_right">${norm_label}</td></tr>
      </tbody>
    </table>
  `;
}

/**
 * Renderiza la tabla completa de Capacidad y Desempeño del Proceso (Cp, Cpk, Pp, Ppk, Cpm, PPM)
 * @param {Object} stats - Índices de capacidad
 * @returns {string} HTML
 */
export function render_capacity_stats_table(stats) {
  const cpk_val = stats.cpk || 0;
  const eval_class = _get_eval_class(cpk_val);

  return `
    <table class="panel_mini_table">
      <colgroup>
        <col style="width: 52%;">
        <col style="width: 32%;">
        <col style="width: 16%;">
      </colgroup>
      <thead>
        <tr>
          <th class="text_left">ÍNDICE SPC</th>
          <th class="text_right">VALOR</th>
          <th class="text_center">EVAL</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="font_medium">Cp <span class="sub_idx">(Potencial CP)</span></td>
          <td class="text_right font_semibold ${_get_eval_text_class(stats.cp)}">${format_number(stats.cp, 3)}</td>
          <td class="text_center"><span class="eval_dot ${_get_eval_class(stats.cp)}"></span></td>
        </tr>
        <tr>
          <td class="font_medium">Cpk <span class="sub_idx">(Real CP)</span></td>
          <td class="text_right font_semibold ${_get_eval_text_class(stats.cpk)}">${format_number(stats.cpk, 3)}</td>
          <td class="text_center"><span class="eval_dot ${eval_class}"></span></td>
        </tr>
        <tr>
          <td class="font_medium">Cpl / Cpu</td>
          <td class="text_right font_semibold text_muted">${format_number(stats.cpl || stats.cpk, 2)} / ${format_number(stats.cpu || stats.cpk, 2)}</td>
          <td></td>
        </tr>
        <tr>
          <td class="font_medium">Pp <span class="sub_idx">(Potencial LP)</span></td>
          <td class="text_right font_semibold ${_get_eval_text_class(stats.pp)}">${format_number(stats.pp, 3)}</td>
          <td class="text_center"><span class="eval_dot ${_get_eval_class(stats.pp)}"></span></td>
        </tr>
        <tr>
          <td class="font_medium">Ppk <span class="sub_idx">(Real LP)</span></td>
          <td class="text_right font_semibold ${_get_eval_text_class(stats.ppk)}">${format_number(stats.ppk, 3)}</td>
          <td class="text_center"><span class="eval_dot ${_get_eval_class(stats.ppk)}"></span></td>
        </tr>
        <tr>
          <td class="font_medium">Cpm <span class="sub_idx">(Taguchi Objetivo)</span></td>
          <td class="text_right font_semibold ${_get_eval_text_class(stats.cpm || stats.cpk)}">${format_number(stats.cpm || stats.cpk, 3)}</td>
          <td class="text_center"><span class="eval_dot ${_get_eval_class(stats.cpm || stats.cpk)}"></span></td>
        </tr>
        <tr>
          <td class="font_medium">Nivel Sigma (Z)</td>
          <td class="text_right font_semibold ${_get_eval_text_class(stats.cpk)}">${format_number(stats.z_bench || (stats.cpk * 3), 2)} σ</td>
          <td></td>
        </tr>
        <tr>
          <td class="font_medium" title="Partes Por Millón Defectuosas estimadas según la distribución normal (DPMO)">
            PPM Defectos <span class="sub_idx">(Estimado)</span>
          </td>
          <td class="text_right font_semibold text_amber" title="Proyección estadística: ~${((stats.ppm_estimated_total || 0) / 10000).toFixed(2)}% de lotes proyectados fuera de tolerancia si se produjeran 1 millón">
            ${(stats.ppm_estimated_total || 0).toLocaleString()} ppm
          </td>
          <td></td>
        </tr>
        <tr>
          <td class="font_medium" title="Porcentaje y número de muestras reales registradas fuera de especificación">
            Fuera de Norma <span class="sub_idx">(Real)</span>
          </td>
          <td class="text_right font_semibold ${(stats.out_of_spec_percent || 0) > 0 ? 'text_red' : 'text_green'}">
            ${format_percentage(stats.out_of_spec_percent || 0)} (${stats.out_of_spec_count || 0})
          </td>
          <td></td>
        </tr>
      </tbody>
    </table>

    <div class="capacity_legend_box">
      <div class="legend_header"><strong>Calificación:</strong> ${stats.status_label || _get_status_text(cpk_val)}</div>
      <div class="legend_grid">
        <div class="legend_item"><span class="eval_dot eval_blue"></span> > 1.66 Excelente (Clase 1)</div>
        <div class="legend_item"><span class="eval_dot eval_green"></span> 1.33 - 1.67 Capaz (Clase 2)</div>
        <div class="legend_item"><span class="eval_dot eval_amber"></span> 1.00 - 1.33 Marginal (Alerta)</div>
        <div class="legend_item"><span class="eval_dot eval_red"></span> < 1.00 No Capaz (Crítico)</div>
      </div>
    </div>
  `;
}

function _get_eval_text_class(val) {
  if (val >= 1.67) return 'text_blue';
  if (val >= 1.33) return 'text_green';
  if (val >= 1.0) return 'text_amber';
  return 'text_red';
}

function _get_eval_class(val) {
  if (val >= 1.67) return 'eval_blue';
  if (val >= 1.33) return 'eval_green';
  if (val >= 1.0) return 'eval_amber';
  return 'eval_red';
}

function _get_status_text(cpk) {
  if (cpk >= 1.67) return 'Excelente (Clase 1)';
  if (cpk >= 1.33) return 'Proceso Capaz (Clase 2)';
  if (cpk >= 1.0) return 'Marginal / Control Estricto';
  return 'Inadecuado / Fuera de Control';
}
