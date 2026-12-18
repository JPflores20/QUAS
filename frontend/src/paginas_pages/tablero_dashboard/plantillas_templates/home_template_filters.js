/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * home_template_filters.js
 * Plantilla HTML del panel superior de acciones, pestañas y cajón de filtros cruzados.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { BRAND_DISPLAY_LIST, OPERATORS_QUAS } from '../../../utilidades_utils/especificaciones_pts/constants.js';

/**
 * Genera el marcado HTML para la barra superior de acciones, pestañas de proceso y filtros.
 * @returns {string} Código HTML del panel de filtros
 */
export function generar_html_panel_filtros_superior() {
  return `
    <div class="precision_navy_panel" id="precision_navy_panel">
      <div class="precision_header_top">
        <div class="precision_brand_block">
          <div class="precision_brand_badge" aria-hidden="true">🍺</div>
          <div class="precision_title_wrap">
            <h2 class="precision_app_title">QUAS LAB · PRECISION BREWING</h2>
            <span class="precision_sub_indicator" id="header_sub_indicator">
              Mostos · pH Mosto Frío
            </span>
          </div>
        </div>

        <div class="precision_actions_group">
          <button type="button" class="precision_btn_action" id="btn_toggle_filters_panel" title="Mostrar u ocultar filtros avanzados">
            <span id="icon_toggle_filters">🎛️</span>
            <span id="text_toggle_filters">Mostrar Filtros</span>
          </button>
          <button type="button" class="precision_btn_action btn_nelson_trigger" id="btn_open_nelson_rules" title="Diagnóstico Estadístico de Reglas de Nelson / Western Electric">
            <span>⚡</span> Reglas Nelson <span class="nelson_badge_counter" id="nelson_counter_badge">0</span>
          </button>
          <button type="button" class="precision_btn_action btn_capture_highlight" id="btn_capture_dashboard" title="Descargar reporte en imagen PNG">
            <span>📷</span> Capturar
          </button>
        </div>
      </div>

      <div class="precision_area_pills_bar">
        <input type="hidden" id="filter_proceso" value="mostos" />
        <button type="button" class="area_pill active" data-process="mostos">🌾 Mostos</button>
        <button type="button" class="area_pill" data-process="fermentaciones">🧪 Fermentación</button>
        <button type="button" class="area_pill" data-process="reposos">⏳ Reposos</button>
        <button type="button" class="area_pill" data-process="integrado">🍺 Integrado (BBT)</button>
        <button type="button" class="area_pill" data-process="Todos">📊 Todos los Procesos</button>
      </div>

      <div class="filter_tier_row row_5">
        <div class="filter_field_col">
          <label class="filter_label">Marca</label>
          <select id="filter_marca" class="precision_select">
            <option value="Todas" selected>Todas las marcas</option>
            <option value="CORONA">Corona Nacional</option>
            ${BRAND_DISPLAY_LIST.filter(b => b.key !== 'CORONA').map(b => `<option value="${b.key}">${b.label}</option>`).join('')}
          </select>
        </div>

        <div class="filter_field_col indicator_multiselect_col">
          <label class="filter_label">Indicadores a Graficar</label>
          <div class="precision_multiselect" id="indicators_multiselect_wrapper">
            <button type="button" class="precision_multiselect_btn" id="btn_indicators_dropdown" title="Seleccionar uno o más indicadores para graficar">
              <span id="indicators_selected_summary">pH Mosto Frío</span>
              <span class="dropdown_arrow">▾</span>
            </button>
            <div class="precision_checkbox_menu" id="indicators_checkbox_menu" style="display: none;">
              <div class="checkbox_menu_header">
                <label class="checkbox_item select_all">
                  <input type="checkbox" id="chk_indicators_all" />
                  <span>Seleccionar Todos</span>
                </label>
              </div>
              <div class="checkbox_menu_list" id="indicators_checkbox_list"></div>
            </div>
          </div>
        </div>

        <div class="filter_field_col">
          <label class="filter_label">Medición</label>
          <select id="filter_etapa" class="precision_select">
            <option value="Todas" selected>Estándar del Proceso</option>
            <option value="gob">Proyectado Envasado (GOB)</option>
          </select>
        </div>

        <div class="filter_field_col date_col">
          <label class="filter_label">Fecha Desde</label>
          <input type="date" id="filter_fecha_desde" class="precision_date_input" value="" />
        </div>

        <div class="filter_field_col date_col">
          <label class="filter_label">Fecha Hasta</label>
          <input type="date" id="filter_fecha_hasta" class="precision_date_input" value="" />
        </div>
      </div>

      <!-- FILA 2 (FILTROS AVANZADOS — OCULTOS POR DEFECTO ESTILO PRECISION BREWING) -->
      <section class="filter_tier_row row_5 precision_filter_drawer is_collapsed" id="precision_filter_drawer">
        <div class="filter_field_col obs_multiselect_col">
          <label class="filter_label">Tanques / Lotes</label>
          <div class="precision_multiselect" id="obs_multiselect_wrapper">
            <button type="button" class="precision_multiselect_btn" id="btn_obs_dropdown" title="Seleccionar uno o varios tanques">
              <span id="obs_selected_summary">Todos</span>
              <span class="dropdown_arrow">▾</span>
            </button>
            <div class="precision_checkbox_menu" id="obs_checkbox_menu" style="display: none;">
              <div class="checkbox_menu_header">
                <label class="checkbox_item select_all">
                  <input type="checkbox" id="chk_obs_all" checked />
                  <span>Seleccionar Todos</span>
                </label>
              </div>
              <div class="checkbox_menu_list" id="obs_checkbox_list"></div>
            </div>
          </div>
        </div>

        <div class="filter_field_col">
          <label class="filter_label">Línea Producción</label>
          <select id="filter_turno" class="precision_select">
            <option value="Todas" selected>Todas (L1-L4)</option>
            <option value="1">Línea 1</option>
            <option value="2">Línea 2</option>
            <option value="3">Línea 3</option>
            <option value="4">Línea 4</option>
          </select>
        </div>

        <div class="filter_field_col">
          <label class="filter_label">Conformidad</label>
          <select id="filter_kpi" class="precision_select">
            <option value="Todos" selected>Todos</option>
            <option value="En_Especificacion">En Rango (OK)</option>
            <option value="Fuera_Especificacion">Fuera de Rango (Alerta)</option>
          </select>
        </div>

        <div class="filter_field_col">
          <label class="filter_label">Liberación SAP</label>
          <select id="filter_sap_status" class="precision_select">
            <option value="Todos" selected>Todos los estados</option>
            <option value="OK">Conforme (SAP OK)</option>
            <option value="PENDIENTE">Pendiente de Liberación</option>
            <option value="RECHAZADO">No Conforme / Rechazado</option>
          </select>
        </div>

        <div class="filter_field_col">
          <label class="filter_label">Responsable</label>
          <select id="filter_responsable" class="precision_select">
            <option value="Todos" selected>Todos</option>
            ${OPERATORS_QUAS.map(op => `<option value="${op}">${op}</option>`).join('')}
          </select>
        </div>
      </section>
    </div>
  `;
}
