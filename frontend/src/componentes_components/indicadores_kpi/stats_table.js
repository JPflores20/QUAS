/**
 * En esta parte desarrollé: pROPIEDAD INTELECTUAL: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 */

/**
 * stats_table.js
 * Tabla de estadística descriptiva para el panel del dashboard
 * Muestra: N, Media, Mediana, Mín, Máx, Desv Estándar, C.Variación, Asimetría, Curtosis
 */

import { format_number } from '../../utilidades_utils/nucleo_core/formatters.js';

/**
 * Renderiza la tabla de estadística descriptiva
 * @param {Object} stats - Objeto con valores estadísticos
 * @returns {string} HTML de la tabla
 */
export function render_stats_table(stats) {
  return `
    <div class="dashboard_panel">
      <div class="panel_header">
        <span class="panel_title">Estadística Descriptiva</span>
      </div>
      <div class="panel_body">
        <table class="stats_descriptive_table">
          <tbody>
            <tr>
              <td>N (Muestras)</td>
              <td>${stats.sample_count}</td>
            </tr>
            <tr>
              <td>Media (Promedio)</td>
              <td>${format_number(stats.mean)}</td>
            </tr>
            <tr>
              <td>Mediana</td>
              <td>${format_number(stats.median)}</td>
            </tr>
            <tr>
              <td>Mínimo</td>
              <td>${format_number(stats.minimum)}</td>
            </tr>
            <tr>
              <td>Máximo</td>
              <td>${format_number(stats.maximum)}</td>
            </tr>
            <tr>
              <td>Desv. Estándar</td>
              <td>${format_number(stats.std_dev, 3)}</td>
            </tr>
            <tr>
              <td>C. Variación</td>
              <td>${format_number(stats.coefficient_of_variation)}%</td>
            </tr>
            <tr>
              <td>Asimetría</td>
              <td>${format_number(stats.skewness, 3)}</td>
            </tr>
            <tr>
              <td>Curtosis</td>
              <td>${format_number(stats.kurtosis, 3)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;
}
