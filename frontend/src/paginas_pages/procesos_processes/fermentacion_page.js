/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * fermentacion_page.js
 * Vista del módulo de Fermentaciones con sub-barra de pestañas dinámicas
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  get_fermentaciones_data,
  get_fermentaciones_categories,
  get_process_columns,
  subscribe_process_updates,
  ensure_process_ready
} from '../../servicios_datos_services/data_service.js';
import { ensure_app_shell } from '../../utilidades_utils/nucleo_core/app_shell.js';
import { render_category_sidebar } from '../../componentes_components/interfaz_layout/category_sidebar.js';
import { render_dynamic_table } from '../../componentes_components/tablas_tables/dynamic_table.js';
import { open_excel_import_modal } from '../../componentes_components/importador_excel/excel_import_modal.js';

let active_cat_filter = 'TODAS';

export function render_fermentacion_page(container_element) {
  const { content_area } = ensure_app_shell(
    '/fermentaciones',
    'Fermentaciones',
    'Monitoreo de Parámetros Físico-Químicos'
  );

  content_area.innerHTML = `
    <div id="fermentacion_table_wrapper"></div>
    <footer class="precision_footer">
      <span class="footer_inst_name">CERVECERÍA ZACATECAS</span>
      <div class="footer_creator_badge">
        <span class="footer_creator_label">Desarrollado por:</span>
        <span class="footer_creator_text" id="footer_creator_signature">Ing. José Eduardo Ureño Flores</span>
      </div>
      <span class="footer_credit">QUAS Lab · Sistema de Control de Calidad: Fermentaciones</span>
    </footer>
  `;

  active_cat_filter = 'TODAS';

  const _refresh_categories = () => {
    const cat_container = document.getElementById('category_sidebar_container');
    if (!cat_container) return;
    const categories = get_fermentaciones_categories();
    render_category_sidebar(cat_container, {
      title: 'Pestañas de Fermentación',
      categories: categories,
      active_category: active_cat_filter,
      on_select: (selected_category) => {
        active_cat_filter = selected_category;
        _refresh_table();
      }
    });
  };

  const _refresh_table = () => {
    const wrapper = document.getElementById('fermentacion_table_wrapper');
    if (!wrapper) return;
    const records = get_fermentaciones_data(active_cat_filter, true);
    const columns = get_process_columns('fermentaciones', active_cat_filter);

    if (columns.length === 0 && records.length === 0) {
      wrapper.innerHTML = `
        <div class="empty_state_card" style="padding: 4rem 2rem; text-align: center; background: var(--color-surface); border-radius: 16px; border: 1px dashed var(--color-border); margin: 2rem auto; max-width: 720px; backdrop-filter: blur(8px);">
          <div style="font-size: 3.5rem; margin-bottom: 1rem;">📊</div>
          <h2 style="font-size: 1.4rem; font-weight: 700; color: var(--color-text-primary); margin-bottom: 0.75rem;">
            Columnas y Filas Limpias: Listo para Carga de Excel
          </h2>
          <p style="color: var(--color-text-secondary); margin: 0 auto 1.75rem auto; font-size: 0.95rem; line-height: 1.6;">
            El módulo de Fermentaciones se encuentra completamente vacío. Al cargar tu archivo Excel <strong>01. Analisis fisicoquimico de cerveza en fermentación 2026.xlsx</strong>, la aplicación extraerá automáticamente todas sus 20 pestañas, todas las columnas idénticas en su orden físico original y todos los registros con el diseño visual, insignias y colores de especificaciones de calidad.
          </p>
          <button class="btn_primary" id="btn_upload_empty_state" style="padding: 0.85rem 2rem; font-size: 1rem; font-weight: 600; border-radius: 10px; cursor: pointer; display: inline-flex; align-items: center; gap: 0.6rem; box-shadow: 0 4px 14px rgba(217, 119, 6, 0.35);">
            <span>📁</span> Cargar Excel de Fermentación
          </button>
        </div>
      `;
      document.getElementById('btn_upload_empty_state')?.addEventListener('click', () => {
        open_excel_import_modal();
      });
      return;
    }

    render_dynamic_table({
      container: wrapper,
      columns,
      records,
      process_name: 'fermentaciones'
    });
  };

  _refresh_categories();
  _refresh_table();

  ensure_process_ready('fermentaciones').then(() => {
    if (document.getElementById('fermentacion_table_wrapper')) {
      _refresh_categories();
      _refresh_table();
    }
  });

  if (typeof window.__quas_unsub_fermentaciones === 'function') {
    try { window.__quas_unsub_fermentaciones(); } catch (e) {}
  }

  window.__quas_unsub_fermentaciones = subscribe_process_updates('fermentaciones', () => {
    // Solo refrescar si el contenedor de la página sigue activo en el DOM
    if (document.getElementById('fermentacion_table_wrapper')) {
      _refresh_categories();
      _refresh_table();
    }
  });
}
