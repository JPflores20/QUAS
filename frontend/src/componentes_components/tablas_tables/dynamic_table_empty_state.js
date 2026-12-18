/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * dynamic_table_empty_state.js
 * Generador de vistas de estado vacío para tablas sin datos o filtros sin coincidencias.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { open_excel_import_modal } from '../importador_excel/excel_import_modal.js';

/**
 * Genera el marcado HTML para el cuerpo de tabla cuando ningún registro coincide con los filtros.
 * @param {number} total_columnas - Cantidad de columnas para el atributo colspan
 * @returns {string} Código HTML del <tbody> vacío
 */
export function generar_html_cuerpo_vacio(total_columnas) {
  return `
    <tbody>
      <tr>
        <td colspan="${total_columnas}" style="text-align: center; padding: 3.5rem 1.5rem; color: var(--color-text-secondary);">
          <div style="font-size: 2.5rem; margin-bottom: 0.65rem;">🔍</div>
          <div style="font-weight: 700; font-size: 1.1rem; color: #f1f5f9; margin-bottom: 0.35rem;">
            No se encontraron registros con los filtros aplicados
          </div>
          <p style="font-size: 0.85rem; color: #94a3b8; margin: 0 auto 1.25rem auto; max-width: 480px; line-height: 1.5;">
            Intenta cambiar el rango de fecha, variar los niveles de RDF o restablece los filtros para ver todos los datos.
          </p>
          <button type="button" class="btn_filter_clear" id="btn_table_empty_clear" style="margin: 0 auto; display: inline-flex;">
            <span>🧹</span> Restablecer Filtros
          </button>
        </td>
      </tr>
    </tbody>
  `;
}

/**
 * Renderiza el estado vacío en el contenedor cuando no se han cargado columnas o datos.
 * @param {HTMLElement} contenedor_elemento - Elemento HTML contenedor
 */
export function renderizar_estado_vacio_sin_columnas(contenedor_elemento) {
  contenedor_elemento.innerHTML = `
    <div class="empty_state_card" style="padding: 3.5rem 2rem; text-align: center; background: rgba(30, 41, 59, 0.4); border-radius: 16px; border: 1px dashed rgba(148, 163, 184, 0.2); margin: 2rem auto; max-width: 680px;">
      <div style="font-size: 3rem; margin-bottom: 1rem;">📊</div>
      <h3 style="font-size: 1.3rem; font-weight: 700; color: var(--text_primary, #ffffff); margin-bottom: 0.5rem;">
        No hay columnas ni datos cargados
      </h3>
      <p style="color: var(--text_secondary, #94a3b8); margin: 0 auto 1.5rem auto; font-size: 0.95rem; line-height: 1.6;">
        Carga tu archivo Excel para transferir automáticamente todas las hojas, columnas y registros idénticos a tu archivo original.
      </p>
      <button class="btn_primary" id="btn_table_empty_upload" style="padding: 0.75rem 1.75rem; font-size: 0.95rem; font-weight: 600; border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; gap: 0.5rem;">
        <span>📁</span> Cargar Archivo Excel
      </button>
    </div>
  `;
  document.getElementById('btn_table_empty_upload')?.addEventListener('click', () => {
    open_excel_import_modal();
  });
}
