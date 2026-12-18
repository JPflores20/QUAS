/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * excel_import_template.js
 * Plantillas HTML y banners informativos para el modal de importación de Excel.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

/**
 * Genera el marcado HTML principal del modal de importación de Excel.
 * @returns {string} Código HTML estructurado
 */
export function build_excel_import_modal_html() {
  return `
    <div class="modal_backdrop" id="excel_import_modal">
      <div class="modal_card excel_import_card">
        <div class="modal_header">
          <div>
            <h2 class="modal_title">📥 Carga Directa de Excel a Base de Datos</h2>
            <p class="modal_subtitle">Selecciona tu archivo Excel para sincronizar automáticamente todas sus hojas y columnas exactas.</p>
          </div>
          <button class="modal_close_btn" id="close_import_modal_btn">✕</button>
        </div>

        <div class="modal_body">
          <div class="excel_dropzone" id="excel_dropzone">
            <input type="file" id="excel_file_input" accept=".xlsx, .xls" style="display: none;" />
            <div class="dropzone_content">
              <span class="dropzone_icon">📊</span>
              <p class="dropzone_title">Haz clic aquí o arrastra tu archivo Excel</p>
              <p class="dropzone_hint">Archivos soportados: Mostos, Fermentación, Maduración o Cerveza Terminada (.xlsx)</p>
            </div>
          </div>

          <div id="import_preview_area" style="display: none; margin-top: 1.5rem;">
            <div class="import_info_box">
              <div class="info_row">
                <span class="info_label">Archivo:</span>
                <span class="info_value font_bold" id="preview_filename">—</span>
              </div>
              <div class="info_row">
                <span class="info_label">Proceso detectado:</span>
                <span class="info_badge" id="preview_process">—</span>
              </div>
              <div class="info_row">
                <span class="info_label">Total de hojas detectadas:</span>
                <span class="info_value font_bold" id="preview_sheets_count">0</span>
              </div>
            </div>

            <div id="smart_sync_container" style="margin-top: 1rem;"></div>

            <h4 style="margin: 1rem 0 0.5rem 0; font-size: 0.9rem; color: var(--color-text-secondary);">Resumen de hojas y columnas exactas:</h4>
            <div class="sheets_summary_list" id="sheets_summary_list"></div>
          </div>

          <div id="import_progress_box" style="display: none; margin-top: 1.5rem; text-align: center;">
            <div class="spinner" style="margin: 0 auto 1rem auto;"></div>
            <p id="import_progress_text" style="font-size: 0.95rem; font-weight: 500;">Procesando archivo...</p>
          </div>
        </div>

        <div class="modal_footer">
          <button class="btn_secondary" id="cancel_import_btn">Cancelar</button>
          <button class="btn_primary" id="confirm_upload_btn" disabled>
            🚀 Cargar directamente a Base de Datos
          </button>
        </div>
      </div>
    </div>
  `;
}

/**
 * Genera el banner informativo de sincronización incremental inteligente.
 * @param {Object} sync_stats - Estadísticas de cambios
 * @returns {string} Marcado HTML
 */
export function build_smart_sync_banner_html({ is_reupload, new_records_count, modified_records_count, unchanged_records_count, full_records_count }) {
  if (is_reupload) {
    return `
      <div class="smart_sync_card" style="padding: 1rem; background: rgba(15, 23, 42, 0.65); border: 1px solid rgba(56, 189, 248, 0.35); border-radius: 12px; margin-bottom: 1rem;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem;">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="font-size: 1.25rem;">⚡</span>
            <div>
              <span style="font-size: 0.95rem; font-weight: 700; color: #38bdf8;">Sincronización Inteligente Rápida</span>
              <div style="font-size: 0.78rem; color: #94a3b8;">Detectó automáticamente qué registros son nuevos o modificados</div>
            </div>
          </div>
          <span class="tank_badge" style="background: rgba(56, 189, 248, 0.15); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.3); font-size: 0.75rem;">
            Modo Actualizar
          </span>
        </div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; text-align: center;">
          <div style="background: rgba(16, 185, 129, 0.12); border: 1px solid rgba(16, 185, 129, 0.3); border-radius: 8px; padding: 0.6rem;">
            <div style="font-size: 1.3rem; font-weight: 800; color: #10b981;">+${new_records_count}</div>
            <div style="font-size: 0.75rem; color: #94a3b8; font-weight: 600;">Nuevas Filas</div>
          </div>
          <div style="background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.3); border-radius: 8px; padding: 0.6rem;">
            <div style="font-size: 1.3rem; font-weight: 800; color: #f59e0b;">✎ ${modified_records_count}</div>
            <div style="font-size: 0.75rem; color: #94a3b8; font-weight: 600;">Modificadas</div>
          </div>
          <div style="background: rgba(148, 163, 184, 0.12); border: 1px solid rgba(148, 163, 184, 0.25); border-radius: 8px; padding: 0.6rem;">
            <div style="font-size: 1.3rem; font-weight: 800; color: #cbd5e1;">✓ ${unchanged_records_count}</div>
            <div style="font-size: 0.75rem; color: #94a3b8; font-weight: 600;">Al Día (Sin cambios)</div>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="smart_sync_card" style="padding: 0.85rem 1rem; background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.25); border-radius: 10px; margin-bottom: 1rem; display: flex; align-items: center; gap: 0.6rem;">
      <span style="font-size: 1.25rem;">✨</span>
      <div style="font-size: 0.85rem; color: #a7f3d0;">
        Primera carga detectada: Se incorporarán todos los registros (<strong>${full_records_count.toLocaleString()} filas</strong>) en la base de datos de alta capacidad.
      </div>
    </div>
  `;
}

/**
 * Genera el marcado HTML para las píldoras de resumen de hojas.
 * @param {Array<Object>} sheets_summary_list - Lista de metadatos de hojas
 * @returns {string} Marcado HTML
 */
export function build_sheets_summary_pills_html(sheets_summary_list) {
  return sheets_summary_list.map(sheet_entry => `
    <div class="sheet_pill">
      <span class="sheet_pill_name">${sheet_entry.name}</span>
      <span class="sheet_pill_info">${sheet_entry.cols_count} cols | ${sheet_entry.rows_count} filas</span>
    </div>
  `).join('');
}
