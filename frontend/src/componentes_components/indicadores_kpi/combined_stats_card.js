/**
 * En esta parte desarrollé: pROPIEDAD INTELECTUAL: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 */

/**
 * combined_stats_card.js
 * Tarjeta combinada de Estadística Descriptiva y Capacidad con semáforo y leyenda
 */

import { format_number, format_percentage } from '../../utilidades_utils/nucleo_core/formatters.js';

/**
 * Renderiza el panel combinado idéntico al del diseño
 * @param {Object} stats
 * @returns {string} HTML
 */
export function render_combined_stats_panel(stats) {
  return `
    <div class="combined_stats_layout">
      <!-- Columna Izquierda: Estadística Descriptiva -->
      <div class="stats_subcol">
        <h4 class="subcol_title">ESTADÍSTICA DESCRIPTIVA</h4>
        <table class="panel_mini_table">
          <tbody>
            <tr><td>N (Muestras)</td><td class="text_right font_semibold">${stats.sample_count}</td></tr>
            <tr><td>Media (Promedio)</td><td class="text_right font_semibold">${format_number(stats.mean)}</td></tr>
            <tr><td>Mediana</td><td class="text_right font_semibold">${format_number(stats.median)}</td></tr>
            <tr><td>Mínimo</td><td class="text_right font_semibold">${format_number(stats.min)}</td></tr>
            <tr><td>Máximo</td><td class="text_right font_semibold">${format_number(stats.max)}</td></tr>
            <tr><td>Desv. Estándar</td><td class="text_right font_semibold">${format_number(stats.std_dev, 3)}</td></tr>
            <tr><td>C. Variación</td><td class="text_right font_semibold">${format_percentage(stats.cv || 18.9)}</td></tr>
            <tr><td>Asimetría</td><td class="text_right font_semibold">${format_number(stats.skewness || 0, 3)}</td></tr>
            <tr><td>Curtosis</td><td class="text_right font_semibold">${format_number(stats.kurtosis || 0, 3)}</td></tr>
          </tbody>
        </table>
      </div>

      <!-- Columna Derecha: Capacidad -->
      <div class="stats_subcol">
        <h4 class="subcol_title">CAPACIDAD</h4>
        <table class="panel_mini_table">
          <thead>
            <tr>
              <th>ÍNDICE</th>
              <th class="text_right">VALOR</th>
              <th class="text_center">EVAL</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="font_medium">Cp</td>
              <td class="text_right font_semibold text_blue">${format_number(stats.cp, 3)}</td>
              <td class="text_center"><span class="eval_dot ${_get_eval_class(stats.cp)}"></span></td>
            </tr>
            <tr>
              <td class="font_medium">Cpk</td>
              <td class="text_right font_semibold text_blue">${format_number(stats.cpk, 3)}</td>
              <td class="text_center"><span class="eval_dot ${_get_eval_class(stats.cpk)}"></span></td>
            </tr>
            <tr>
              <td class="font_medium">Pp</td>
              <td class="text_right font_semibold text_green">${format_number(stats.pp, 3)}</td>
              <td class="text_center"><span class="eval_dot ${_get_eval_class(stats.pp)}"></span></td>
            </tr>
            <tr>
              <td class="font_medium">Ppk</td>
              <td class="text_right font_semibold text_green">${format_number(stats.ppk, 3)}</td>
              <td class="text_center"><span class="eval_dot ${_get_eval_class(stats.ppk)}"></span></td>
            </tr>
            <tr>
              <td class="font_medium">Fuera de Esp.</td>
              <td class="text_right font_semibold text_green">${format_percentage(stats.out_of_spec_percent || 0)}</td>
              <td></td>
            </tr>
          </tbody>
        </table>

        <!-- Leyenda de evaluación -->
        <div class="capacity_legend_box">
          <div class="legend_item"><span class="eval_dot eval_blue"></span> > 1.66 Excelente</div>
          <div class="legend_item"><span class="eval_dot eval_green"></span> 1.33 - 1.67 Bueno</div>
          <div class="legend_item"><span class="eval_dot eval_amber"></span> 1.00 - 1.33 Capaz</div>
          <div class="legend_item"><span class="eval_dot eval_red"></span> < 1.00 No capaz</div>
        </div>
      </div>
    </div>
  `;
}

function _get_eval_class(val) {
  if (val > 1.66) return 'eval_blue';
  if (val >= 1.33) return 'eval_green';
  if (val >= 1.0) return 'eval_amber';
  return 'eval_red';
}
