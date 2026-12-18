/**
 * En esta parte desarrollé: pROPIEDAD INTELECTUAL: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 */

/**
 * kpi_bar.js
 * Barra superior de KPIs del Dashboard con diseño de tarjetas individuales de alta precisión
 * Muestra: Media, Desv. Estándar, CP, CPK, PP, PPK, CPM, PPM Fuera de Esp., N° Muestras y Salud del Proceso
 */

import { format_number, format_percentage } from '../../utilidades_utils/nucleo_core/formatters.js';

/**
 * Renderiza la barra de KPIs con tarjetas individuales limpias y de precisión metrológica
 * @param {Object} stats - Estadísticas calculadas
 * @param {string} [unit='°P']
 * @param {number} [target_val]
 * @returns {string} HTML de la barra de KPIs
 */
export function render_kpi_bar(stats, unit = '°P', target_val) {
  const out_percent = stats.out_of_spec_percent || 0;
  const conformance_percent = Math.max(0, 100 - out_percent);
  const total_lots = stats.sample_count || 0;
  const out_count = stats.out_of_spec_count || 0;
  const in_spec_count = Math.max(0, total_lots - out_count);

  const cpk_val = stats.cpk || 0;
  let health_status = 'CAPAZ';
  let health_class = 'health_dot_green';
  let health_text_class = 'health_text_green';

  if (cpk_val >= 1.67) {
    health_status = 'EXCELENTE';
    health_class = 'health_dot_blue';
    health_text_class = 'health_text_blue';
  } else if (cpk_val >= 1.33) {
    health_status = 'CAPAZ';
    health_class = 'health_dot_green';
    health_text_class = 'health_text_green';
  } else if (cpk_val >= 1.0) {
    health_status = 'ADECUADO';
    health_class = 'health_dot_green';
    health_text_class = 'health_text_green';
  } else if (conformance_percent >= 70) {
    health_status = 'AJUSTE CENTRADO';
    health_class = 'health_dot_amber';
    health_text_class = 'health_text_amber';
  } else if (cpk_val >= 0.5) {
    health_status = 'EN OBSERVACIÓN';
    health_class = 'health_dot_amber';
    health_text_class = 'health_text_amber';
  } else {
    health_status = 'NO CONFORME';
    health_class = 'health_dot_red';
    health_text_class = 'health_text_red';
  }

  const delta_str = target_val !== undefined && target_val !== null
    ? (stats.mean - target_val).toFixed(3)
    : '0.000';
  const delta_display = Number(delta_str) >= 0 ? `+${delta_str}` : delta_str;

  return `
    <div class="kpi_bar">
      <!-- 1. MEDIA -->
      <div class="kpi_item">
        <div class="kpi_label">MEDIA (x̄)</div>
        <div class="kpi_value kpi_blue">${format_number(stats.mean, 3)}</div>
        <div class="kpi_subdetail">${unit} <span class="kpi_delta">(Δ ${delta_display})</span></div>
      </div>

      <!-- 2. DESVIACIÓN ESTÁNDAR -->
      <div class="kpi_item">
        <div class="kpi_label">DESV. ESTÁNDAR (s)</div>
        <div class="kpi_value kpi_blue">${format_number(stats.std_dev, 4)}</div>
        <div class="kpi_subdetail">CV: ${format_percentage(stats.cv || 0, 1)}</div>
      </div>

      <!-- 3. CP -->
      <div class="kpi_item">
        <div class="kpi_label">CP (POTENCIAL)</div>
        <div class="kpi_value ${_get_kpi_color(stats.cp)}">${format_number(stats.cp, 3)}</div>
        <div class="kpi_subdetail">Corto Plazo</div>
      </div>

      <!-- 4. CPK -->
      <div class="kpi_item">
        <div class="kpi_label">CPK (REAL)</div>
        <div class="kpi_value ${_get_kpi_color(stats.cpk)}">${format_number(stats.cpk, 3)}</div>
        <div class="kpi_subdetail">Z: ${format_number(stats.z_bench || (stats.cpk * 3), 1)}σ</div>
      </div>

      <!-- 5. PP -->
      <div class="kpi_item">
        <div class="kpi_label">PP (DESEMPEÑO)</div>
        <div class="kpi_value ${_get_kpi_color(stats.pp)}">${format_number(stats.pp, 3)}</div>
        <div class="kpi_subdetail">Largo Plazo</div>
      </div>

      <!-- 6. PPK -->
      <div class="kpi_item">
        <div class="kpi_label">PPK (REAL LP)</div>
        <div class="kpi_value ${_get_kpi_color(stats.ppk)}">${format_number(stats.ppk, 3)}</div>
        <div class="kpi_subdetail">Overall</div>
      </div>

      <!-- 7. TAGUCHI CPM -->
      <div class="kpi_item">
        <div class="kpi_label">TAGUCHI (CPM)</div>
        <div class="kpi_value ${_get_kpi_color(stats.cpm || stats.cpk)}">${format_number(stats.cpm || stats.cpk, 3)}</div>
        <div class="kpi_subdetail">Centrado Blanco</div>
      </div>

      <!-- 8. CONFORMIDAD / EN NORMA -->
      <div class="kpi_item">
        <div class="kpi_label">CONFORMIDAD</div>
        <div class="kpi_value ${conformance_percent >= 90 ? 'kpi_green' : (conformance_percent >= 70 ? 'kpi_blue' : 'kpi_amber')}">
          ${format_percentage(conformance_percent)}
        </div>
        <div class="kpi_subdetail">${in_spec_count.toLocaleString()} OK · ${out_count} fuera</div>
      </div>

      <!-- 9. SALUD DEL PROCESO -->
      <div class="kpi_item">
        <div class="kpi_label">ESTADO SPC</div>
        <div class="health_indicator">
          <span class="health_dot_ring ${health_class}"><span class="health_dot ${health_class}"></span></span>
          <span class="health_text ${health_text_class}">${health_status}</span>
        </div>
        <div class="kpi_subdetail">Total: ${total_lots.toLocaleString()} muestras</div>
      </div>
    </div>
  `;
}

function _get_kpi_color(val) {
  if (val >= 1.33) return 'kpi_green';
  if (val >= 1.0) return 'kpi_green';
  if (val >= 0.67) return 'kpi_amber';
  return 'kpi_red';
}
