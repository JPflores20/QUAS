/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * reposos_page.js
 * Vista del módulo de Reposos con sub-barra de pestañas dinámicas
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  get_reposos_data,
  get_reposos_categories,
  get_process_columns,
  subscribe_process_updates,
  ensure_process_ready
} from '../../servicios_datos_services/data_service.js';
import { ensure_app_shell } from '../../utilidades_utils/nucleo_core/app_shell.js';
import { render_category_sidebar } from '../../componentes_components/interfaz_layout/category_sidebar.js';
import { render_dynamic_table } from '../../componentes_components/tablas_tables/dynamic_table.js';

let active_rep_filter = 'TODAS';

export function render_reposos_page(container_element) {
  const { content_area } = ensure_app_shell(
    '/reposos',
    'Reposos',
    'Monitoreo de Maduración y Parámetros en Tanque'
  );

  content_area.innerHTML = `
    <div id="reposos_table_wrapper"></div>
    <footer class="precision_footer">
      <span class="footer_inst_name">CERVECERÍA ZACATECAS</span>
      <div class="footer_creator_badge">
        <span class="footer_creator_label">Desarrollado por:</span>
        <span class="footer_creator_text" id="footer_creator_signature">Ing. José Eduardo Ureño Flores</span>
      </div>
      <span class="footer_credit">QUAS Lab · Sistema de Control de Calidad: Reposos</span>
    </footer>
  `;

  active_rep_filter = 'TODAS';

  const _refresh_table = () => {
    const wrapper = document.getElementById('reposos_table_wrapper');
    if (!wrapper) return;
    const records = get_reposos_data(active_rep_filter, true);
    const columns = get_process_columns('reposos', active_rep_filter);
    render_dynamic_table({
      container: wrapper,
      columns,
      records,
      process_name: 'reposos'
    });
  };

  const _refresh_categories = () => {
    const cat_container = document.getElementById('category_sidebar_container');
    if (!cat_container) return;
    const categories = get_reposos_categories();
    render_category_sidebar(cat_container, {
      title: 'Categorías Reposos',
      categories: categories,
      active_category: active_rep_filter,
      on_select: (selected_category) => {
        active_rep_filter = selected_category;
        _refresh_table();
      }
    });
  };

  _refresh_categories();
  _refresh_table();

  ensure_process_ready('reposos').then(() => {
    if (document.getElementById('reposos_table_wrapper')) {
      _refresh_categories();
      _refresh_table();
    }
  });

  if (typeof window.__quas_unsub_reposos === 'function') {
    try { window.__quas_unsub_reposos(); } catch (e) {}
  }

  window.__quas_unsub_reposos = subscribe_process_updates('reposos', () => {
    if (document.getElementById('reposos_table_wrapper')) {
      _refresh_categories();
      _refresh_table();
    }
  });
}
