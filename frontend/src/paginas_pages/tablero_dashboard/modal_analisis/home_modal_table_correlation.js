/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_table_correlation.js
 * Tabla de auditoría de pares de correlación de Pearson (r, R², n y significancia).
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { compute_pearson_pairs } from '../../../utilidades_utils/estadistica_spc/correlation_helpers.js';
import { extract_raw_value, format_param_name } from '../home_data_extractor.js';
import { get_correlation_variables } from '../../../utilidades_utils/especificaciones_pts/constants.js';

function obtener_variables_correlacion(proceso) {
  return get_correlation_variables(proceso);
}

function clasificar_fuerza_correlacion(coef_r) {
  const abs_r = Math.abs(coef_r);
  if (abs_r >= 0.7) return { texto: 'Fuerte', clase: 'status_danger' };
  if (abs_r >= 0.4) return { texto: 'Moderada', clase: 'status_muted' };
  return { texto: 'Débil / Nula', clase: 'status_success' };
}

/**
 * Construye la tabla metrológica de pares de correlación de Pearson para el modal.
 * @param {Object} parametros - Contexto analítico activo del dashboard
 * @returns {string} Marcado HTML de la tabla de pares correlacionados
 */
export function build_correlation_pairs_table(parametros) {
  const proceso = parametros.proceso || 'fermentaciones';
  const registros = parametros.raw_records || [];
  const variables = obtener_variables_correlacion(proceso);
  if (registros.length === 0) {
    return '<div class="modal_table_empty">Sin registros suficientes para calcular correlaciones.</div>';
  }

  const series_por_variable = {};
  variables.forEach(clave => {
    series_por_variable[clave] = registros.map(reg => extract_raw_value(reg?.raw_record || reg, clave, proceso));
  });

  const filas_pares = [];
  for (let i = 0; i < variables.length; i += 1) {
    for (let j = i + 1; j < variables.length; j += 1) {
      const var_x = variables[i];
      const var_y = variables[j];
      const pares = [];
      for (let k = 0; k < registros.length; k += 1) {
        const vx = series_por_variable[var_x][k];
        const vy = series_por_variable[var_y][k];
        if (vx !== null && vy !== null && !isNaN(vx) && !isNaN(vy)) pares.push({ x: vx, y: vy });
      }
      const r_val = pares.length >= 3 ? compute_pearson_pairs(pares) : 0;
      const r2_val = r_val * r_val;
      const t_stat = pares.length >= 3
        ? Math.abs(r_val) * Math.sqrt((pares.length - 2) / Math.max(0.0001, 1 - r2_val))
        : 0;
      const sig_txt = pares.length < 3 ? 'Insuficiente' : (t_stat > 2.8 ? 'Alta (p < 0.01)**' : (t_stat > 2.0 ? 'Significativa (p < 0.05)*' : 'No significativa'));
      filas_pares.push({ var_x, var_y, n: pares.length, r: r_val, r2: r2_val, sig: sig_txt });
    }
  }

  filas_pares.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
  const rows_html = filas_pares.map(par => {
    const fuerza = clasificar_fuerza_correlacion(par.r);
    const dir_txt = Math.abs(par.r) < 0.05 ? 'Neutra' : (par.r > 0 ? '↗ Directa' : '↘ Inversa');
    return `
      <tr>
        <td class="font_semibold text_cyan">${format_param_name(par.var_x)}</td>
        <td class="font_semibold text_primary">${format_param_name(par.var_y)}</td>
        <td class="text_center font_mono">${par.n}</td>
        <td class="text_right font_bold font_mono ${Math.abs(par.r) >= 0.6 ? 'text_danger' : 'text_primary'}">${par.r.toFixed(4)}</td>
        <td class="text_right font_mono">${(par.r2 * 100).toFixed(1)}%</td>
        <td class="text_center">${dir_txt}</td>
        <td class="text_center"><span class="table_status_badge ${fuerza.clase}">${fuerza.texto}</span></td>
        <td class="text_center text_muted">${par.sig}</td>
      </tr>
    `;
  }).join('');

  return `
    <div class="modal_table_scroll_container">
      <div class="modal_table_toolbar">
        <span class="modal_table_badge">🔗 Pares de Correlación de Pearson: <strong>${variables.map(v => format_param_name(v)).join(' · ')}</strong></span>
        <span class="modal_table_info">${filas_pares.length} Pares Evaluados (${registros.length} Muestras)</span>
      </div>
      <table class="modal_data_table">
        <thead>
          <tr>
            <th>Variable X</th>
            <th>Variable Y</th>
            <th class="text_center">Pares (n)</th>
            <th class="text_right">Coeficiente r</th>
            <th class="text_right">Determinación R²</th>
            <th class="text_center">Dirección</th>
            <th class="text_center">Fuerza</th>
            <th class="text_center">Significancia</th>
          </tr>
        </thead>
        <tbody>${rows_html}</tbody>
      </table>
    </div>
  `;
}
