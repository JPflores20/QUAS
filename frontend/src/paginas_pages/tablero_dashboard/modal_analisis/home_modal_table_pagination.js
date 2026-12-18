/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_table_pagination.js
 * En esta parte desarrollé la paginación instantánea (200 filas por página)
 * para las tablas analíticas de gran volumen en el modal (ej. 32,000+ muestras
 * de Integrado BBT), evitando bloqueos del DOM sin perder trazabilidad por índice.
 */

export const MODAL_TABLE_PAGE_SIZE = 200;

/**
 * Calcula la ventana visible (inicio, fin, página y total de páginas) para una tabla.
 * @param {number} total_filas - Cantidad total de registros en la serie
 * @param {Object} [opciones] - { page, page_size }
 * @returns {{ page: number, page_size: number, total_pages: number, start: number, end: number, total_filas: number }}
 */
export function calcular_ventana_paginacion(total_filas, opciones = {}) {
  const total_seguro = Math.max(0, Number(total_filas) || 0);
  const page_size = Math.max(25, Number(opciones?.page_size) || MODAL_TABLE_PAGE_SIZE);
  const total_pages = Math.max(1, Math.ceil(total_seguro / page_size));
  const page = Math.max(1, Math.min(total_pages, Number(opciones?.page) || 1));
  const start = (page - 1) * page_size;
  const end = Math.min(total_seguro, start + page_size);
  return { page, page_size, total_pages, start, end, total_filas: total_seguro };
}

/** Atributos data-* de estado de paginación para el contenedor de tabla del modal. */
export function generar_atributos_paginacion(ventana) {
  return `data-table-page="${ventana.page}" data-table-pages="${ventana.total_pages}" data-table-total="${ventana.total_filas}" data-table-start="${ventana.start}" data-table-end="${ventana.end}"`;
}

/**
 * Renderiza la barra interactiva de navegación por páginas cuando el volumen excede 1 página.
 * @param {Object} ventana - Resultado de calcular_ventana_paginacion
 * @returns {string} HTML de la barra de paginación o cadena vacía si cabe en 1 página
 */
export function renderizar_barra_paginacion_modal(ventana) {
  if (!ventana || ventana.total_pages <= 1) return '';
  const { page, total_pages, start, end, total_filas } = ventana;
  const es_primera = page <= 1;
  const es_ultima = page >= total_pages;
  const inicio_fmt = (start + 1).toLocaleString('es-MX');
  const fin_fmt = end.toLocaleString('es-MX');
  const total_fmt = total_filas.toLocaleString('es-MX');

  return `
    <div class="modal_table_pagination_bar" role="navigation" aria-label="Paginación de tabla de datos">
      <div class="modal_table_page_actions">
        <button type="button" class="modal_table_page_btn" data-modal-table-goto="1" ${es_primera ? 'disabled' : ''} title="Primera página">⏮ Inicio</button>
        <button type="button" class="modal_table_page_btn" data-modal-table-goto="${Math.max(1, page - 1)}" ${es_primera ? 'disabled' : ''}>◀ Anterior</button>
      </div>
      <span class="modal_table_page_status">
        Página <strong>${page}</strong> de <strong>${total_pages}</strong> · Mostrando <strong>${inicio_fmt}–${fin_fmt}</strong> de <strong>${total_fmt}</strong>
      </span>
      <div class="modal_table_page_actions">
        <button type="button" class="modal_table_page_btn" data-modal-table-goto="${Math.min(total_pages, page + 1)}" ${es_ultima ? 'disabled' : ''}>Siguiente ▶</button>
        <button type="button" class="modal_table_page_btn" data-modal-table-goto="${total_pages}" ${es_ultima ? 'disabled' : ''} title="Última página">Fin ⏭</button>
      </div>
    </div>
  `;
}
