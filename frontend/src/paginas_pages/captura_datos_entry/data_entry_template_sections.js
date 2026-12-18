/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * data_entry_template_sections.js
 * Secciones 2, 3 y 4 del formulario de captura analítica de laboratorio.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

/**
 * Genera el marcado de las secciones analíticas (Físico-química, Alcohol y Liberaciones).
 * @returns {string} Código HTML de las secciones 2, 3 y 4
 */
export function build_data_entry_analytical_sections_html() {
  return `
    <!-- SECCIÓN 2: PARÁMETROS FÍSICO-QUÍMICOS -->
    <div style="margin-bottom: 1.75rem;">
      <div class="form_section_header">
        <span style="font-size: 1.2rem;">🔬</span>
        <h3 class="form_section_title">2. Parámetros Físico-Químicos</h3>
      </div>
      <div class="form_grid_three" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.25rem; margin-bottom: 1.25rem;">
        <div class="form_group">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
            <label class="form_label" for="entry_extracto" style="margin: 0;">Extracto Aparente (E.A., °P)</label>
            <span id="target_extracto" style="font-size: 0.75rem; color: #38bdf8; font-weight: 600;"></span>
          </div>
          <input type="number" step="0.01" id="entry_extracto" class="form_input" placeholder="2.70" style="width: 100%;" required />
        </div>
        <div class="form_group">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
            <label class="form_label" for="entry_ph" style="margin: 0;">pH</label>
            <span id="target_ph" style="font-size: 0.75rem; color: #38bdf8; font-weight: 600;"></span>
          </div>
          <input type="number" step="0.01" id="entry_ph" class="form_input" placeholder="4.20" style="width: 100%;" required />
        </div>
        <div class="form_group">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
            <label class="form_label" for="entry_color" style="margin: 0;">Color (°ASBC / EBC)</label>
            <span id="target_color" style="font-size: 0.75rem; color: #38bdf8; font-weight: 600;"></span>
          </div>
          <input type="number" step="0.01" id="entry_color" class="form_input" placeholder="3.45" style="width: 100%;" required />
        </div>
      </div>
      <div class="form_grid_two" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.25rem;">
        <div class="form_group">
          <label class="form_label" for="entry_abs_430">
            ABS 430 <span style="font-size: 0.75rem; color: var(--color-text-secondary); font-weight: 400;">[Fórmula: Color / 12.7]</span>
          </label>
          <input type="number" step="0.0001" id="entry_abs_430" class="form_input" placeholder="0.2717" style="width: 100%;" />
        </div>
        <div class="form_group">
          <label class="form_label" for="entry_abs_700">
            ABS 700 <span style="font-size: 0.75rem; color: var(--color-text-secondary); font-weight: 400;">[Turbidez de Laboratorio]</span>
          </label>
          <input type="number" step="0.0001" id="entry_abs_700" class="form_input" placeholder="0.0100" value="0.0100" style="width: 100%;" />
        </div>
      </div>
    </div>

    <!-- SECCIÓN 3: ALCOHOL, EXTRACTO ORIGINAL Y RDF -->
    <div style="margin-bottom: 1.75rem;">
      <div class="form_section_header">
        <span style="font-size: 1.2rem;">🍺</span>
        <h3 class="form_section_title">3. Extracto Original, Alcohol y Atenuación</h3>
      </div>
      <div class="form_grid_three" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.25rem; margin-bottom: 1.25rem;">
        <div class="form_group">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
            <label class="form_label" for="entry_emo" style="margin: 0;">E.M.O. (°P)</label>
            <span id="target_emo" style="font-size: 0.75rem; color: #38bdf8; font-weight: 600;"></span>
          </div>
          <input type="number" step="0.01" id="entry_emo" class="form_input" placeholder="11.30" style="width: 100%;" required />
        </div>
        <div class="form_group">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
            <label class="form_label" for="entry_alcohol_peso" style="margin: 0;">Alcohol (% peso)</label>
            <span id="target_alcohol_peso" style="font-size: 0.75rem; color: #38bdf8; font-weight: 600;"></span>
          </div>
          <input type="number" step="0.01" id="entry_alcohol_peso" class="form_input" placeholder="3.84" style="width: 100%;" />
        </div>
        <div class="form_group">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
            <label class="form_label" for="entry_alcohol_volumen" style="margin: 0;">Alcohol (% v/v)</label>
            <span id="target_alcohol_vol" style="font-size: 0.75rem; color: #38bdf8; font-weight: 600;"></span>
          </div>
          <input type="number" step="0.01" id="entry_alcohol_volumen" class="form_input" placeholder="4.78" style="width: 100%;" required />
        </div>
      </div>

      <div class="calculation_card">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; align-items: center;">
          <div>
            <div class="calculation_label">Extracto Real Calculado (E.R.)</div>
            <div id="live_er_value" style="font-size: 1.25rem; font-weight: 700; color: #38bdf8;">— °P</div>
            <div class="calculation_subtext">(0.1808 × EMO) + (0.8192 × EA)</div>
          </div>
          <div>
            <div class="calculation_label">Grado Real de Fermentación (RDF)</div>
            <div style="display: flex; align-items: baseline; gap: 0.5rem;">
              <span id="live_rdf_value" style="font-size: 1.35rem; font-weight: 800; color: #10b981;">— %</span>
              <span id="live_rdf_status" class="badge" style="font-size: 0.7rem; padding: 0.2rem 0.5rem; display: none;"></span>
            </div>
            <div style="background: rgba(100, 116, 139, 0.25); height: 6px; border-radius: 4px; overflow: hidden; margin-top: 0.35rem;">
              <div id="live_rdf_bar" style="width: 0%; height: 100%; background: #10b981; transition: width 0.3s ease;"></div>
            </div>
          </div>
          <div>
            <div class="calculation_label">Factor de Dilución (F.D.)</div>
            <input type="number" step="0.0001" id="entry_fd" class="form_input" placeholder="Opcional" style="width: 100%; font-size: 0.9rem;" />
          </div>
        </div>
      </div>
    </div>

    <!-- SECCIÓN 4: LIBERACIONES Y OBSERVACIONES -->
    <div style="margin-bottom: 2rem;">
      <div class="form_section_header">
        <span style="font-size: 1.2rem;">✅</span>
        <h3 class="form_section_title">4. Liberaciones y Observaciones</h3>
      </div>
      <div class="form_grid_two" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.25rem; margin-bottom: 1.25rem;">
        <div class="form_group">
          <label class="form_label" for="entry_core">Liberación CORE</label>
          <select id="entry_core" class="form_input" style="width: 100%; color: #10b981; font-weight: 700;">
            <option value="OK" selected>✓ OK (Liberado)</option>
            <option value="Pendiente" style="color: #f59e0b;">⏳ Pendiente</option>
            <option value="Rechazado" style="color: #ef4444;">✗ Rechazado</option>
          </select>
        </div>
        <div class="form_group">
          <label class="form_label" for="entry_sap">Liberación SAP</label>
          <select id="entry_sap" class="form_input" style="width: 100%; color: #10b981; font-weight: 700;">
            <option value="OK" selected>✓ OK (Liberado)</option>
            <option value="Pendiente" style="color: #f59e0b;">⏳ Pendiente</option>
            <option value="Rechazado" style="color: #ef4444;">✗ Rechazado</option>
          </select>
        </div>
      </div>
      <div class="form_group">
        <label class="form_label" for="entry_notes">Observaciones / Notas de Calidad</label>
        <textarea id="entry_notes" rows="2" class="form_input" placeholder="Comentarios opcionales sobre el análisis..." style="width: 100%; font-family: inherit; resize: vertical;"></textarea>
      </div>
    </div>
  `;
}
