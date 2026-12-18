/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * home_template_cards_primary.js
 * Paneles 1 a 6: Tendencia, Histograma, Box Plot Equipos, Cartas X̄, S y Probabilidad Q-Q.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

/**
 * Genera el marcado HTML para las primeras 6 tarjetas analíticas del dashboard.
 * @returns {string} Código HTML de tarjetas 1 a 6
 */
export function generar_html_tarjetas_primarias() {
  return `
    <!-- 1. TENDENCIA -->
    <div class="precision_card" id="card_trend">
      <div class="precision_card_header">
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
            <h3 class="precision_card_title">TENDENCIA & CARTA INDIVIDUAL</h3>
            <span class="badge_vs_card" id="badge_vs_trend" style="display: none;">🔄 COMPARACIÓN (VS) ACTIVA</span>
          </div>
          <span class="precision_card_subtitle" id="subtitle_trend">% Indicador vs Lote</span>
        </div>
        <div class="precision_card_controls">
          <div class="limit_inputs_pair" id="trend_limit_inputs_pair">
            <div class="limit_badge_item" id="trend_li_wrap">
              <label class="limit_badge_label limit_label_li">LI</label>
              <input type="number" step="0.01" class="limit_direct_input" id="input_li" title="Límite Inferior de Especificación" />
            </div>
            <div class="limit_badge_item" id="trend_ls_wrap">
              <label class="limit_badge_label limit_label_ls">LS</label>
              <input type="number" step="0.01" class="limit_direct_input" id="input_ls" title="Límite Superior de Especificación" />
            </div>
          </div>
          <button type="button" class="btn_icon_card btn_expand_card" data-chart="trend" title="Expandir a pantalla completa">⛶</button>
        </div>
      </div>
      <div class="precision_chart_body"><canvas id="chart_trend"></canvas></div>
      <div class="chart_hnav_wrapper" id="hnav_trend"></div>
    </div>

    <!-- 2. HISTOGRAMA -->
    <div class="precision_card" id="card_histogram">
      <div class="precision_card_header">
        <div>
          <h3 class="precision_card_title">HISTOGRAMA</h3>
          <span class="precision_card_subtitle" id="subtitle_histogram">Distribución de Frecuencias</span>
        </div>
        <div class="precision_card_controls">
          <button type="button" class="btn_icon_card btn_expand_card" data-chart="histogram" title="Expandir a pantalla completa">⛶</button>
        </div>
      </div>
      <div class="precision_chart_body"><canvas id="chart_histogram"></canvas></div>
    </div>

    <!-- 3. BOX PLOT POR EQUIPO -->
    <div class="precision_card" id="card_box_equipment">
      <div class="precision_card_header">
        <div>
          <h3 class="precision_card_title">DISPERSIÓN POR EQUIPO</h3>
          <span class="precision_card_subtitle" id="subtitle_box_equipment">Box Plot por Baterías TK 1-130</span>
        </div>
        <div class="precision_card_controls">
          <button type="button" class="btn_icon_card btn_expand_card" data-chart="box_equipment" title="Expandir">⛶</button>
        </div>
      </div>
      <div class="precision_chart_body"><canvas id="chart_box_equipment"></canvas></div>
    </div>

    <!-- 4. CARTA X̄ -->
    <div class="precision_card" id="card_x_bar">
      <div class="precision_card_header">
        <div>
          <h3 class="precision_card_title">CARTA DE CONTROL X̄</h3>
          <span class="precision_card_subtitle">Medias de Subgrupos Racionales (n=4)</span>
        </div>
        <div class="precision_card_controls">
          <button type="button" class="btn_icon_card btn_expand_card" data-chart="x_bar" title="Expandir">⛶</button>
        </div>
      </div>
      <div class="precision_chart_body"><canvas id="chart_x_bar"></canvas></div>
      <div class="chart_hnav_wrapper" id="hnav_x_bar"></div>
    </div>

    <!-- 5. CARTA S -->
    <div class="precision_card" id="card_s_bar">
      <div class="precision_card_header">
        <div>
          <h3 class="precision_card_title">CARTA DE CONTROL S</h3>
          <span class="precision_card_subtitle">Variabilidad de Subgrupos (n=4)</span>
        </div>
        <div class="precision_card_controls">
          <button type="button" class="btn_icon_card btn_expand_card" data-chart="s_bar" title="Expandir">⛶</button>
        </div>
      </div>
      <div class="precision_chart_body"><canvas id="chart_s_bar"></canvas></div>
      <div class="chart_hnav_wrapper" id="hnav_s_bar"></div>
    </div>

    <!-- 6. PROBABILIDAD NORMAL -->
    <div class="precision_card" id="card_normal_prob">
      <div class="precision_card_header">
        <div>
          <h3 class="precision_card_title">PROBABILIDAD NORMAL</h3>
          <span class="precision_card_subtitle">Q-Q Plot y Prueba de Normalidad</span>
        </div>
        <div class="precision_card_controls">
          <button type="button" class="btn_icon_card btn_expand_card" data-chart="normal_prob" title="Expandir">⛶</button>
        </div>
      </div>
      <div class="precision_chart_body"><canvas id="chart_normal_prob"></canvas></div>
      <div class="chart_hnav_wrapper" id="hnav_normal_prob"></div>
    </div>
  `;
}
