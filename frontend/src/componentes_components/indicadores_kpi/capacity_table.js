/**
 * En esta parte desarrollé: pROPIEDAD INTELECTUAL: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 */

/**
 * capacity_table.js
 * Tabla de capacidad del proceso (Cp, Cpk, Pp, Ppk)
 * Con indicadores de color verde/amarillo/rojo
 */

import { format_number, format_percentage, get_capability_indicator_class } from '../../utilidades_utils/nucleo_core/formatters.js';

/**
 * Renderiza la tabla de capacidad del proceso
 * @param {Object} capacity_data - { cp, cpk, pp, ppk, out_of_spec_percent }
 * @returns {string} HTML del panel de capacidad
 */
export function render_capacity_table(capacity_data) {
  return `
    <div class="dashboard_panel">
      <div class="panel_header">
        <span class="panel_title">Capacidad</span>
      </div>
      <div class="panel_body">
        <table class="capacity_table">
          <thead>
            <tr>
              <th>Índice</th>
              <th>Valor</th>
              <th>Eval</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Cp</td>
              <td>${format_number(capacity_data.cp, 3)}</td>
              <td>
                <span class="capacity_indicator ${get_capability_indicator_class(capacity_data.cp)}"></span>
              </td>
            </tr>
            <tr>
              <td>Cpk</td>
              <td>${format_number(capacity_data.cpk, 3)}</td>
              <td>
                <span class="capacity_indicator ${get_capability_indicator_class(capacity_data.cpk)}"></span>
              </td>
            </tr>
            <tr>
              <td>Pp</td>
              <td>${format_number(capacity_data.pp, 3)}</td>
              <td>
                <span class="capacity_indicator ${get_capability_indicator_class(capacity_data.pp)}"></span>
              </td>
            </tr>
            <tr>
              <td>Ppk</td>
              <td>${format_number(capacity_data.ppk, 3)}</td>
              <td>
                <span class="capacity_indicator ${get_capability_indicator_class(capacity_data.ppk)}"></span>
              </td>
            </tr>
            <tr>
              <td>Fuera de Esp.</td>
              <td colspan="2">
                <span class="${capacity_data.out_of_spec_percent > 0 ? 'cell_out_of_range' : 'cell_in_range'}">
                  ${format_percentage(capacity_data.out_of_spec_percent)}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;
}
