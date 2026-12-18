/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * mostos_page.js
 * En esta parte desarrollé la vista del módulo Mostos (previo a Fermentaciones),
 * con la pestaña única Resultados y las 11 columnas exactas solicitadas.
 */

import {
  get_mostos_data,
  get_mostos_categories,
  get_process_columns,
  MOSTOS_FIXED_COLUMNS,
  subscribe_process_updates,
  ensure_process_ready
} from '../../servicios_datos_services/data_service.js';
import { ensure_app_shell } from '../../utilidades_utils/nucleo_core/app_shell.js';
import { render_category_sidebar } from '../../componentes_components/interfaz_layout/category_sidebar.js';
import { render_dynamic_table } from '../../componentes_components/tablas_tables/dynamic_table.js';
import { open_excel_import_modal } from '../../componentes_components/importador_excel/excel_import_modal.js';

export function render_mostos_page() {
  const { content_area } = ensure_app_shell(
    '/mostos',
    'Mostos',
    'Control Físico-Químico de Cocimientos (Hoja Resultados)'
  );

  content_area.innerHTML = `
    <div id="mostos_table_wrapper"></div>
    <footer class="precision_footer">
      <span class="footer_inst_name">CERVECERÍA ZACATECAS</span>
      <div class="footer_creator_badge">
        <span class="footer_creator_label">Desarrollado por:</span>
        <span class="footer_creator_text" id="footer_creator_signature">Ing. José Eduardo Ureño Flores</span>
      </div>
      <span class="footer_credit">QUAS Lab · Sistema de Control de Calidad: Mostos</span>
    </footer>
  `;

  const _refresh_categories = () => {
    const cat_container = document.getElementById('category_sidebar_container');
    if (!cat_container) return;
    render_category_sidebar(cat_container, {
      title: 'Pestaña de Mostos',
      categories: get_mostos_categories(),
      active_category: 'RESULTADOS',
      on_select: () => _refresh_table()
    });
  };

  const _refresh_table = () => {
    const wrapper = document.getElementById('mostos_table_wrapper');
    if (!wrapper) return;
    const records = get_mostos_data('RESULTADOS', true);

    if (records.length === 0) {
      wrapper.innerHTML = `
        <div class="empty_state_card" style="padding: 4rem 2rem; text-align: center; background: var(--color-surface); border-radius: 16px; border: 1px dashed var(--color-border); margin: 2rem auto; max-width: 720px;">
          <div style="font-size: 3.5rem; margin-bottom: 1rem;">🌾</div>
          <h2 style="font-size: 1.4rem; font-weight: 700; color: var(--color-text-primary); margin-bottom: 0.75rem;">
            Mostos — Hoja Resultados lista para carga
          </h2>
          <p style="color: var(--color-text-secondary); margin: 0 auto 1.75rem auto; font-size: 0.95rem; line-height: 1.6;">
            Carga el archivo <strong>02. RESULTADOS H2 (JULIO-DICIEMBRE).xlsx</strong> para visualizar TCC, Cocto, Línea (1-4), Marca, pH Mosto Frío, EMO, Color Mosto Frío (SRM), SG, FR y RDF.
          </p>
          <button class="btn_primary" id="btn_upload_mostos_empty" style="padding: 0.85rem 2rem; font-size: 1rem; font-weight: 600; border-radius: 10px; cursor: pointer;">
            <span>📁</span> Cargar Excel de Mostos
          </button>
        </div>
      `;
      document.getElementById('btn_upload_mostos_empty')?.addEventListener('click', () => open_excel_import_modal());
      return;
    }

    const dynamic_columns = get_process_columns('mostos', 'RESULTADOS');
    const columns = dynamic_columns.length > 0 ? dynamic_columns : MOSTOS_FIXED_COLUMNS;
    render_dynamic_table({
      container: wrapper,
      columns,
      records,
      process_name: 'mostos'
    });
  };

  _refresh_categories();
  _refresh_table();

  ensure_process_ready('mostos').then(() => {
    if (document.getElementById('mostos_table_wrapper')) {
      _refresh_categories();
      _refresh_table();
    }
  });

  if (typeof window.__quas_unsub_mostos === 'function') {
    try { window.__quas_unsub_mostos(); } catch (e) {}
  }

  window.__quas_unsub_mostos = subscribe_process_updates('mostos', () => {
    if (document.getElementById('mostos_table_wrapper')) {
      _refresh_categories();
      _refresh_table();
    }
  });
}
