/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * integrado_page.js
 * Vista del módulo de Integrado (BBT) con sub-barra de categorías dinámicas
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  get_integrado_data,
  get_integrado_categories,
  get_process_columns,
  subscribe_process_updates,
  ensure_process_ready
} from '../../servicios_datos_services/data_service.js';
import { ensure_app_shell } from '../../utilidades_utils/nucleo_core/app_shell.js';
import { render_category_sidebar } from '../../componentes_components/interfaz_layout/category_sidebar.js';
import { render_dynamic_table } from '../../componentes_components/tablas_tables/dynamic_table.js';

let active_int_filter = 'TODAS';

export function render_integrado_page(container_element) {
  const { content_area } = ensure_app_shell(
    '/integrado',
    'Integrado (BBT)',
    'Filtración y Tanques de Cerveza Brillante'
  );

  content_area.innerHTML = `
    <div id="integrado_table_wrapper"></div>
    <footer class="precision_footer">
      <span class="footer_inst_name">CERVECERÍA ZACATECAS</span>
      <div class="footer_creator_badge">
        <span class="footer_creator_label">Desarrollado por:</span>
        <span class="footer_creator_text" id="footer_creator_signature">Ing. José Eduardo Ureño Flores</span>
      </div>
      <span class="footer_credit">QUAS Lab · Sistema de Control de Calidad: Integrado (BBT)</span>
    </footer>
  `;

  active_int_filter = 'TODAS';

  const _refresh_table = () => {
    const wrapper = document.getElementById('integrado_table_wrapper');
    if (!wrapper) return;
    const records = get_integrado_data(active_int_filter, true);
    const columns = get_process_columns('integrado', active_int_filter);
    render_dynamic_table({
      container: wrapper,
      columns,
      records,
      process_name: 'integrado'
    });
  };

  const _refresh_categories = () => {
    const cat_container = document.getElementById('category_sidebar_container');
    if (!cat_container) return;
    const categories = get_integrado_categories();
    render_category_sidebar(cat_container, {
      title: 'Categorías Integrado',
      categories: categories,
      active_category: active_int_filter,
      on_select: (selected_category) => {
        active_int_filter = selected_category;
        _refresh_table();
      }
    });
  };

  _refresh_categories();
  _refresh_table();

  ensure_process_ready('integrado').then(() => {
    if (document.getElementById('integrado_table_wrapper')) {
      _refresh_categories();
      _refresh_table();
    }
  });

  if (typeof window.__quas_unsub_integrado === 'function') {
    try { window.__quas_unsub_integrado(); } catch (e) {}
  }

  window.__quas_unsub_integrado = subscribe_process_updates('integrado', () => {
    if (document.getElementById('integrado_table_wrapper')) {
      _refresh_categories();
      _refresh_table();
    }
  });
}
