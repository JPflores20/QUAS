/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * brand_limits_table_template.js
 * Plantilla HTML para la tabla interactiva de límites, especificaciones PTS y semáforos.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { format_param_name, get_parameter_unit } from '../../paginas_pages/tablero_dashboard/home_data_extractor.js';
import { get_active_parameter_specification } from '../../utilidades_utils/especificaciones_pts/quality_semaphorization.js';

/**
 * Verifica que un límite analítico sea un número finito válido y no un valor centinela (-999999 / 999999).
 * @param {number|string|null|undefined} valor_limite - Valor a validar
 * @returns {boolean}
 */
export function es_limite_numerico_valido(valor_limite) {
  if (valor_limite === null || valor_limite === undefined || valor_limite === '') return false;
  const num = Number(valor_limite);
  return Number.isFinite(num) && num > -900000 && num < 900000;
}

/**
 * Genera el marcado HTML de una fila de parámetro analítico
 * @param {string} param_key
 * @param {string} brand_key
 * @param {string} process_key
 * @param {Object} custom_limits
 * @returns {string}
 */
export function build_limit_table_row_html(param_key, brand_key, process_key, custom_limits) {
  const spec = get_active_parameter_specification(brand_key, param_key, process_key, custom_limits);
  const param_label = format_param_name(param_key);
  const param_unit = spec.unit || get_parameter_unit(param_key);
  const is_custom_row = spec.is_custom;

  const has_red_min = es_limite_numerico_valido(spec.red_min);
  const has_red_max = es_limite_numerico_valido(spec.red_max);
  const has_min = es_limite_numerico_valido(spec.min);
  const has_target = es_limite_numerico_valido(spec.target);
  const has_max = es_limite_numerico_valido(spec.max);
  const has_yellow_inf = es_limite_numerico_valido(spec.yellow_min_inf) && es_limite_numerico_valido(spec.yellow_max_inf);
  const has_yellow_sup = es_limite_numerico_valido(spec.yellow_min_sup) && es_limite_numerico_valido(spec.yellow_max_sup);

  const red_inf_text = has_red_min ? `≤ ${spec.red_min}` : (has_min ? `< ${spec.min}` : '—');
  const yellow_inf_text = has_yellow_inf ? `${spec.yellow_min_inf} - ${spec.yellow_max_inf}` : '—';
  const yellow_sup_text = has_yellow_sup ? `${spec.yellow_min_sup} - ${spec.yellow_max_sup}` : '—';
  const red_sup_text = has_red_max ? `≥ ${spec.red_max}` : (has_max ? `> ${spec.max}` : '—');

  return `
    <tr class="limits_table_row ${is_custom_row ? 'row_is_custom' : ''}" data-param="${param_key}">
      <td class="param_name_cell">
        <div class="param_name_wrap">
          <span class="param_title">${param_label}</span>
          <span class="param_unit_tag">${param_unit}</span>
        </div>
      </td>
      <td class="zone_cell zone_red_cell text_center">
        <span class="sem_badge sem_badge_red" title="Rechazo">${red_inf_text}</span>
      </td>
      <td class="zone_cell zone_yellow_cell text_center">
        <span class="sem_badge sem_badge_yellow" title="Alerta">${yellow_inf_text}</span>
      </td>
      <td class="zone_cell zone_green_cell text_center">
        <div class="table_input_wrapper">
          <input type="number" step="0.01" class="limit_table_input limit_input_li ${is_custom_row ? 'input_customized' : ''}" 
                 data-param="${param_key}" data-field="min" value="${has_min ? spec.min : ''}" placeholder="Min" title="LI"/>
        </div>
      </td>
      <td class="zone_cell zone_green_cell text_center">
        <div class="table_input_wrapper">
          <input type="number" step="0.01" class="limit_table_input limit_input_target ${is_custom_row ? 'input_customized' : ''}" 
                 data-param="${param_key}" data-field="target" value="${has_target ? spec.target : ''}" placeholder="Obj" title="Target"/>
        </div>
      </td>
      <td class="zone_cell zone_green_cell text_center">
        <div class="table_input_wrapper">
          <input type="number" step="0.01" class="limit_table_input limit_input_ls ${is_custom_row ? 'input_customized' : ''}" 
                 data-param="${param_key}" data-field="max" value="${has_max ? spec.max : ''}" placeholder="Max" title="LS"/>
        </div>
      </td>
      <td class="zone_cell zone_yellow_cell text_center">
        <span class="sem_badge sem_badge_yellow" title="Alerta">${yellow_sup_text}</span>
      </td>
      <td class="zone_cell zone_red_cell text_center">
        <span class="sem_badge sem_badge_red" title="Rechazo">${red_sup_text}</span>
      </td>
      <td class="status_cell text_center">
        ${is_custom_row
          ? `<button type="button" class="btn_reset_param_row" data-param="${param_key}" title="Restablecer este parámetro a norma oficial">↺</button>`
          : `<span class="badge_dot_ok" title="En norma oficial">✓</span>`
        }
      </td>
    </tr>
  `;
}

/**
 * Genera el contenedor completo de la tarjeta de límites y semáforos
 * @param {Object} options
 * @returns {string}
 */
export function build_limits_card_html({ brand_name, proc_title, has_any_custom, rows_html }) {
  return `
    <div class="brand_limits_card" id="brand_limits_card">
      <div class="brand_limits_header">
        <div class="brand_limits_title_block">
          <div class="brand_limits_title_row">
            <span class="brand_limits_icon">🚦</span>
            <h3 class="brand_limits_title">ESPECIFICACIONES Y SEMAFORIZACIÓN PTS POR MARCA</h3>
            <span class="brand_limits_pill_brand">${brand_name}</span>
            <span class="brand_limits_pill_proc">${proc_title}</span>
            ${has_any_custom
              ? `<span class="brand_limits_pill_custom">✏️ Límites Modificados por Usuario</span>`
              : `<span class="brand_limits_pill_official">✓ Norma Oficial Grupo Modelo</span>`
            }
          </div>
          <p class="brand_limits_subtitle">
            Límites de tolerancia calibrados en tiempo real. Modifica libremente cualquier número para actualizar gráficos, semáforos y cálculos Cp/Cpk.
          </p>
        </div>
        <div class="brand_limits_actions">
          ${has_any_custom
            ? `<button type="button" class="btn_reset_all_brand_limits" id="btn_reset_all_brand_limits" title="Regresar a norma oficial"><span>↺</span> Restablecer Norma</button>`
            : ''
          }
          <button type="button" class="btn_toggle_limits_table" id="btn_toggle_limits_table" title="Minimizar / Expandir">
            <span id="icon_toggle_table">▼</span> <span id="text_toggle_table">Ver Tabla de Límites</span>
          </button>
        </div>
      </div>
      <div class="brand_limits_table_body" id="brand_limits_table_body" style="display: none;">
        <div class="limits_table_scroll_wrap">
          <table class="limits_spec_table">
            <thead>
              <tr class="header_group_row">
                <th rowspan="2" class="th_param">PARÁMETRO ANALÍTICO</th>
                <th colspan="2" class="th_zone_red_inf">ZONA INFERIOR</th>
                <th colspan="3" class="th_zone_green">ZONA VERDE ÓPTIMA (PTS) [EDITABLE EN VIVO]</th>
                <th colspan="2" class="th_zone_red_sup">ZONA SUPERIOR</th>
                <th rowspan="2" class="th_status">ESTADO</th>
              </tr>
              <tr class="header_sub_row">
                <th class="th_sub th_red">Rechazo Rojo</th>
                <th class="th_sub th_yellow">Alerta Amarillo</th>
                <th class="th_sub th_green">Límite Inf (LI)</th>
                <th class="th_sub th_green">Target (x̄)</th>
                <th class="th_sub th_green">Límite Sup (LS)</th>
                <th class="th_sub th_yellow">Alerta Amarillo</th>
                <th class="th_sub th_red">Rechazo Rojo</th>
              </tr>
            </thead>
            <tbody>
              ${rows_html}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}
