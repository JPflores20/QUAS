/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * home_template.js
 * Plantilla HTML con arquitectura de Precision Brewing (QUAS Lab).
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * 
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { generar_html_panel_filtros_superior } from './home_template_filters.js';
import { generar_html_cuadricula_graficas } from './home_template_grid.js';

/**
 * Genera la estructura HTML completa del dashboard analítico de calidad cervecera.
 * @returns {string} Código HTML del tablero de control
 */
export function get_dashboard_html_template() {
  const panel_filtros_html = generar_html_panel_filtros_superior();
  const cuadricula_graficas_html = generar_html_cuadricula_graficas();

  return `
    <div class="dashboard_content_flow" id="dashboard_content_flow">
      <!-- 1. PANEL SUPERIOR PRECISION BREWING Y FILTROS -->
      ${panel_filtros_html}

      <!-- 2. CINTA DE KPIS METROLÓGICOS (LÍNEA HORIZONTAL ÚNICA) -->
      <div id="kpi_container" class="precision_kpi_ribbon"></div>

      <!-- 3. CUADRÍCULA BENTO 3x4 DE PANELES SPC Y GRÁFICAS DE ALTA PRECISIÓN -->
      ${cuadricula_graficas_html}

      <!-- 4. DESGLOSE DE TANQUES TCC Y COCIMIENTOS (ACTIVO EN MOSTOS) -->
      <div id="mostos_tcc_breakdown_container"></div>

      <!-- 5. ACCIONES Y SUGERENCIAS OPERATIVAS (VUE 3) -->
      <div id="vue_actions_suggestions_container"></div>

      <!-- 6. TABLA MAESTRA INTERACTIVA DE LÍMITES Y SEMAFORIZACIÓN PTS -->
      <div id="brand_limits_table_container"></div>

      <!-- FOOTER INSTITUCIONAL -->
      <footer class="precision_footer">
        <span class="footer_inst_name">CERVECERÍA ZACATECAS</span>
        <div class="footer_creator_badge" id="footer_creator_badge">
          <span class="footer_creator_label">Desarrollado por:</span>
          <span class="footer_creator_text" id="footer_creator_signature">Ing. José Eduardo Ureño Flores</span>
        </div>
        <span class="footer_credit">QUAS Lab · Sistema de Control Estadístico de Procesos (SPC)</span>
      </footer>
    </div>

    <!-- MODAL FLOTANTE DE PANTALLA COMPLETA PARA GRÁFICAS -->
    <div id="precision_chart_modal" class="precision_modal_backdrop" style="display: none;">
      <div class="precision_modal_card">
        <div class="precision_modal_header">
          <div class="precision_modal_header_left">
            <h2 class="precision_modal_title" id="modal_chart_title">Gráfica en Pantalla Completa</h2>
            <div class="modal_ind_pills" id="modal_ind_pills" style="display: none;"></div>
          </div>
          <div class="precision_modal_header_actions">
            <div class="modal_view_switcher" id="modal_view_switcher">
              <button type="button" class="btn_modal_tab active" id="btn_modal_tab_chart">📈 Gráfica Ampliada</button>
              <button type="button" class="btn_modal_tab" id="btn_modal_tab_table">📋 Tabla de Datos</button>
              <button type="button" class="btn_modal_tab" id="btn_modal_tab_inspect">🔬 Inspección</button>
            </div>
            <button type="button" class="precision_modal_close_btn" id="btn_close_chart_modal" title="Cerrar modal">✕</button>
          </div>
        </div>
        <div class="precision_modal_content" id="modal_chart_content_box"></div>
        <div class="chart_hnav_wrapper" id="modal_hnav_box"></div>
      </div>
    </div>
  `;
}
