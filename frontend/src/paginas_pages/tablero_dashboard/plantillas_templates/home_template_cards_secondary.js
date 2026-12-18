/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * home_template_cards_secondary.js
 * Paneles 7 a 12: Regresión, Correlaciones, Comparativo Marca, Turno, Tabla Resumen y Dispersión.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

/**
 * Genera el marcado HTML para las tarjetas 7 a 12 de la cuadrícula de gráficas.
 * @returns {string} Código HTML de tarjetas 7 a 12
 */
export function generar_html_tarjetas_secundarias() {
  return `
    <!-- 7. REGRESIÓN LINEAL -->
    <div class="precision_card" id="card_regression">
      <div class="precision_card_header">
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
            <h3 class="precision_card_title">REGRESIÓN LINEAL</h3>
            <span class="badge_vs_card" id="badge_vs_regression" style="display: none;">📈 COMPARACIÓN BIVARIABLE (X vs Y)</span>
          </div>
          <span class="precision_card_subtitle" id="subtitle_regression">Ajuste de Mínimos Cuadrados</span>
        </div>
        <div class="precision_card_controls">
          <button type="button" class="btn_icon_card btn_expand_card" data-chart="regression" title="Expandir">⛶</button>
        </div>
      </div>
      <div class="precision_chart_body"><canvas id="chart_regression"></canvas></div>
      <div class="chart_hnav_wrapper" id="hnav_regression"></div>
    </div>

    <!-- 8. MATRIZ DE CORRELACIONES -->
    <div class="precision_card" id="card_correlation_matrix">
      <div class="precision_card_header">
        <div>
          <h3 class="precision_card_title">MATRIZ DE CORRELACIONES</h3>
          <span class="precision_card_subtitle" id="subtitle_correlation_matrix">Coeficientes de Pearson (pH, EMO, Color, FR, RDF)</span>
        </div>
        <div class="precision_card_controls">
          <button type="button" class="btn_icon_card btn_expand_card" data-chart="correlation_matrix" title="Expandir">⛶</button>
        </div>
      </div>
      <div class="precision_chart_body correlation_matrix_wrapper">
        <div id="correlation_matrix_container"></div>
      </div>
    </div>

    <!-- 9. COMPARATIVO POR MARCA -->
    <div class="precision_card" id="card_box_brand">
      <div class="precision_card_header">
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
            <h3 class="precision_card_title">COMPARATIVO POR MARCA</h3>
            <span class="badge_vs_card badge_brand_hint" id="badge_brand_multi_hint" style="display: none;">💡 Entra al expandido ⛶ para auditar marcas</span>
          </div>
          <span class="precision_card_subtitle" id="subtitle_box_brand">Box Plot Multimarca</span>
        </div>
        <div class="precision_card_controls">
          <div class="brand_box_toggles" id="brand_box_toggles" style="display: none;"></div>
          <button type="button" class="btn_icon_card btn_expand_card" data-chart="box_brand" title="Expandir a pantalla completa">⛶</button>
        </div>
      </div>
      <div class="precision_chart_body"><canvas id="chart_box_brand"></canvas></div>
    </div>

    <!-- 10. COMPARATIVO POR TURNO -->
    <div class="precision_card" id="card_box_responsible">
      <div class="precision_card_header">
        <div>
          <h3 class="precision_card_title" id="title_box_responsible">VARIABILIDAD POR LÍNEA DE PRODUCCIÓN</h3>
          <span class="precision_card_subtitle" id="subtitle_box_responsible">Línea 1, Línea 2, Línea 3 y Línea 4</span>
        </div>
        <div class="precision_card_controls">
          <button type="button" class="btn_icon_card btn_expand_card" data-chart="box_responsible" title="Expandir">⛶</button>
        </div>
      </div>
      <div class="precision_chart_body"><canvas id="chart_box_responsible"></canvas></div>
    </div>

    <!-- 11. TABLA RESUMEN ESTADÍSTICO Y CAPACIDAD -->
    <div class="precision_card precision_card_table" id="card_stats_summary">
      <div class="precision_card_header">
        <div>
          <h3 class="precision_card_title">ESTADÍSTICA DESCRIPTIVA Y CAPACIDAD</h3>
          <span class="precision_card_subtitle">Métricas ISO / Metrología Cervecera</span>
        </div>
        <div class="precision_card_controls">
          <div class="stats_table_pills" id="stats_table_filter_pills">
            <button type="button" class="btn_stats_pill active" data-view="all" title="Ver resumen completo">Todo</button>
            <button type="button" class="btn_stats_pill" data-view="desc" title="Solo Estadística Descriptiva">Descriptiva</button>
            <button type="button" class="btn_stats_pill" data-view="cap" title="Solo Capacidad SPC">Capacidad</button>
          </div>
          <button type="button" class="btn_icon_card btn_expand_card" data-chart="stats_summary" title="Expandir a Pantalla Completa">⛶</button>
        </div>
      </div>
      <div class="precision_chart_body tables_stacked_body" id="stats_summary_body">
        <div id="descriptive_stats_container"></div>
        <div id="capacity_container"></div>
      </div>
    </div>

    <!-- 12. DISPERSIÓN -->
    <div class="precision_card" id="card_scatter">
      <div class="precision_card_header">
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
            <h3 class="precision_card_title">DIAGRAMA DE DISPERSIÓN</h3>
            <span class="badge_vs_card" id="badge_vs_scatter" style="display: none;">🎯 DISPERSIÓN BIVARIABLE (X vs Y)</span>
          </div>
          <span class="precision_card_subtitle" id="subtitle_scatter">Muestras por Lote</span>
        </div>
        <div class="precision_card_controls">
          <button type="button" class="btn_icon_card btn_expand_card" data-chart="scatter" title="Expandir">⛶</button>
        </div>
      </div>
      <div class="precision_chart_body"><canvas id="chart_scatter"></canvas></div>
      <div class="chart_hnav_wrapper" id="hnav_scatter"></div>
    </div>
  `;
}
