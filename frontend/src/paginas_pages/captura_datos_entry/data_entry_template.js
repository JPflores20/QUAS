/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * data_entry_template.js
 * Generador de plantilla HTML para el formulario de captura analítica de laboratorio.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  BEER_BRANDS_SPECIFICATIONS,
  SUPERVISORS_LAC,
  OPERATORS_QUAS
} from '../../utilidades_utils/especificaciones_pts/constants.js';
import { build_data_entry_analytical_sections_html } from './data_entry_template_sections.js';

/**
 * Genera el marcado HTML para la página de captura analítica.
 * @param {string} today_iso_date - Fecha de hoy en formato YYYY-MM-DD
 * @param {Array<string>} tank_options_list - Lista de tanques del 1 al 140
 * @returns {string} Marcado HTML completo
 */
export function build_data_entry_page_html(today_iso_date, tank_options_list) {
  const analytical_sections_html = build_data_entry_analytical_sections_html();

  return `
    <div class="app_layout">
      <div id="navbar_container"></div>
      <div class="main_container">
        <div id="sidebar_container"></div>
        <main class="content_area" style="max-width: 1200px; margin: 0 auto; padding: 1.5rem 2rem;">
          <div class="page_header" style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem;">
            <div>
              <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.35rem;">
                <h1 class="page_title" style="margin: 0; font-size: 1.6rem; font-weight: 700;">Captura de Muestras Analíticas</h1>
                <span class="badge" style="background: rgba(16, 185, 129, 0.15); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.3); font-weight: 600;">En Vivo</span>
              </div>
              <p class="page_subtitle" style="margin: 0; font-size: 0.9rem; color: var(--color-text-secondary);">
                Registro físico-químico con cálculo automático de ABS 430, Extracto Real, RDF y sincronización inmediata
              </p>
            </div>
            <div style="display: flex; gap: 0.6rem; flex-wrap: wrap;">
              <button type="button" class="btn btn_sm btn_outline" id="auto_fill_btn" style="border-radius: 8px; font-weight: 600; padding: 0.5rem 1rem; border-color: rgba(245, 158, 11, 0.4); color: #f59e0b;">
                ⚡ Autocompletar Muestra Óptima
              </button>
              <button type="button" class="btn btn_sm btn_outline" id="reset_form_btn" style="border-radius: 8px; font-weight: 500; padding: 0.5rem 0.9rem;">
                🔄 Limpiar Formulario
              </button>
            </div>
          </div>

          <div class="card form_card_modern">
            <form id="data_entry_form" class="entry_form" novalidate>
              <!-- SECCIÓN 1: DATOS OPERATIVOS -->
              <div style="margin-bottom: 1.75rem;">
                <div class="form_section_header">
                  <span style="font-size: 1.2rem;">📌</span>
                  <h3 class="form_section_title">1. Información Operativa y Trazabilidad</h3>
                </div>

                <div class="form_grid_three" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.25rem; margin-bottom: 1.25rem;">
                  <div class="form_group">
                    <label class="form_label" for="entry_process">Módulo / Proceso</label>
                    <select id="entry_process" class="form_input" style="width: 100%;" required>
                      <option value="fermentaciones" selected>Fermentaciones</option>
                      <option value="reposos">Reposos</option>
                      <option value="integrado">Integrado (BBT)</option>
                    </select>
                  </div>

                  <div class="form_group">
                    <label class="form_label" for="entry_category">Pestaña / Categoría</label>
                    <select id="entry_category" class="form_input" style="width: 100%;" required></select>
                  </div>

                  <div class="form_group">
                    <label class="form_label" for="entry_brand">Marca de Cerveza (Norma)</label>
                    <select id="entry_brand" class="form_input" style="width: 100%;" required>
                      ${Object.keys(BEER_BRANDS_SPECIFICATIONS || {}).filter(k => BEER_BRANDS_SPECIFICATIONS[k]).map(brand_key => `
                        <option value="${brand_key}">${BEER_BRANDS_SPECIFICATIONS[brand_key]?.label || brand_key}</option>
                      `).join('')}
                    </select>
                  </div>
                </div>

                <div class="form_grid_four" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1.25rem;">
                  <div class="form_group">
                    <label class="form_label" for="entry_date">Fecha de Muestreo</label>
                    <input type="date" id="entry_date" class="form_input" value="${today_iso_date}" style="width: 100%;" required />
                  </div>

                  <div class="form_group">
                    <label class="form_label" for="entry_shift">Turno</label>
                    <select id="entry_shift" class="form_input" style="width: 100%;" required>
                      <option value="1">Turno 1</option>
                      <option value="2">Turno 2</option>
                      <option value="3">Turno 3</option>
                    </select>
                  </div>

                  <div class="form_group">
                    <label class="form_label" for="entry_tank">Tanque (1 al 140)</label>
                    <input type="text" id="entry_tank" list="tank_datalist" class="form_input" placeholder="Ej. 45" style="width: 100%;" required />
                    <datalist id="tank_datalist">
                      ${tank_options_list.map(tank_number => `<option value="${tank_number}"></option>`).join('')}
                    </datalist>
                  </div>

                  <div class="form_group">
                    <label class="form_label" for="entry_supervisor">Supervisor LAC</label>
                    <select id="entry_supervisor" class="form_input" style="width: 100%;">
                      ${SUPERVISORS_LAC.map(supervisor_name => `<option value="${supervisor_name}">${supervisor_name}</option>`).join('')}
                    </select>
                  </div>

                  <div class="form_group">
                    <label class="form_label" for="entry_analyst">Operador QUAS</label>
                    <select id="entry_analyst" class="form_input" style="width: 100%;">
                      ${OPERATORS_QUAS.map(operator_name => `<option value="${operator_name}">${operator_name}</option>`).join('')}
                    </select>
                  </div>
                </div>
              </div>

              ${analytical_sections_html}

              <div class="form_actions_bar" style="display: flex; justify-content: flex-end; gap: 1rem; align-items: center; border-top: 1px solid var(--color-border); padding-top: 1.25rem;">
                <button type="submit" id="save_entry_button" class="btn btn_primary btn_lg" style="padding: 0.85rem 2.2rem; font-size: 1.05rem; font-weight: 700; border-radius: 10px; cursor: pointer; display: inline-flex; align-items: center; gap: 0.65rem; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; border: none; box-shadow: 0 4px 15px rgba(16, 185, 129, 0.35);">
                  <span class="button_icon">💾</span>
                  <span id="save_button_label">Registrar Muestra y Actualizar Base de Datos</span>
                </button>
              </div>
            </form>
            <footer class="precision_footer">
              <span class="footer_inst_name">CERVECERÍA ZACATECAS</span>
              <div class="footer_creator_badge">
                <span class="footer_creator_label">Desarrollado por:</span>
                <span class="footer_creator_text" id="footer_creator_signature">Ing. José Eduardo Ureño Flores</span>
              </div>
              <span class="footer_credit">QUAS Lab · Captura Analítica de Procesos</span>
            </footer>
          </div>
        </main>
      </div>
    </div>
  `;
}
