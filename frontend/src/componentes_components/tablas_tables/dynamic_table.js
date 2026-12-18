/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * dynamic_table.js
 * Renderizador de tablas dinámicas con semaforización, filtros y paginación interactiva.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  get_brand_specifications_master,
  normalize_process_key,
  normalize_brand_key,
  build_workbook_header_limits_cache
} from '../../utilidades_utils/especificaciones_pts/quality_semaphorization.js';
import { get_active_process_schemas } from '../../servicios_datos_services/data_cache_manager.js';
import { create_default_filter_state, apply_record_filters, render_filter_toolbar } from '../filtros_filters/advanced_filter_toolbar.js';
import { renderizar_celda_tabla, escapar_caracteres_html } from './dynamic_table_cells.js';
import { generar_html_paginacion, configurar_eventos_paginacion } from './dynamic_table_pagination.js';
import { generar_html_cuerpo_vacio, renderizar_estado_vacio_sin_columnas } from './dynamic_table_empty_state.js';
import { build_mostos_tcc_panel_html } from './mostos_tcc_panel.js';
import {
  es_columna_amargo_oculta,
  filtrar_columnas_visibles_con_datos,
  ordenar_registros_tabla_inteligente,
  inicializar_estados_tabla,
  calcular_indices_paginacion
} from './dynamic_table_state.js';

export { es_columna_amargo_oculta, filtrar_columnas_visibles_con_datos, ordenar_registros_tabla_inteligente };

/**
 * Renderiza una tabla dinámica completa dentro del contenedor dado con paginación interactiva.
 * Oculta automáticamente columnas sin datos y las vuelve a mostrar si reciben algún valor.
 * @param {Object} opciones_tabla - { container, columns, records, process_name }
 */
export function render_dynamic_table(opciones_tabla) {
  const {
    container: contenedor_elemento,
    columns: columnas_crudas,
    records: registros_recibidos,
    process_name = null
  } = opciones_tabla;
  if (!contenedor_elemento) return;

  const columnas_sin_amargo = (columnas_crudas || []).filter(columna_def => !es_columna_amargo_oculta(columna_def));
  if (columnas_sin_amargo.length === 0) {
    renderizar_estado_vacio_sin_columnas(contenedor_elemento);
    return;
  }

  inicializar_estados_tabla(contenedor_elemento, registros_recibidos);

  const registros_totales = registros_recibidos || [];
  const registros_filtrados_raw = apply_record_filters(registros_totales, contenedor_elemento.__filter_state);
  const total_filtrados = registros_filtrados_raw.length;
  const registros_para_columnas = total_filtrados > 0 ? registros_filtrados_raw : registros_totales;
  const columnas_definidas = filtrar_columnas_visibles_con_datos(columnas_sin_amargo, registros_para_columnas);
  const registros_filtrados = ordenar_registros_tabla_inteligente(registros_filtrados_raw, columnas_definidas);

  const {
    tamano_pagina,
    pagina_actual,
    total_paginas,
    indice_inicio,
    indice_fin,
    registros_visibles
  } = calcular_indices_paginacion(contenedor_elemento, registros_filtrados, total_filtrados);

  const encabezado_html = `
    <thead>
      <tr>
        ${columnas_definidas.map(columna_def => {
          const etiqueta_limpia = columna_def.label !== undefined && columna_def.label !== null ? String(columna_def.label).trim() : '';
          return `<th ${!etiqueta_limpia ? 'style="min-width: 60px;"' : ''}>${etiqueta_limpia ? escapar_caracteres_html(etiqueta_limpia) : '&nbsp;'}</th>`;
        }).join('')}
      </tr>
    </thead>
  `;

  const hash_actual = typeof window !== 'undefined' ? (window.location?.hash || '') : '';
  const proceso_default = normalize_process_key(process_name || (hash_actual.includes('mosto') ? 'mostos' : hash_actual.includes('reposo') ? 'reposos' : hash_actual.includes('integrado') ? 'integrado' : 'fermentaciones'));
  const esquemas_proceso = get_active_process_schemas(proceso_default);
  const cache_limites_libro = build_workbook_header_limits_cache(
    esquemas_proceso,
    normalize_brand_key,
    get_brand_specifications_master,
    proceso_default
  );

  const cuerpo_html = total_filtrados === 0
    ? generar_html_cuerpo_vacio(columnas_definidas.length)
    : `
      <tbody>
        ${registros_visibles.map(registro => {
          const marca_registro = registro.marca || registro.categoria || 'CORONA';
          const proceso_fila = registro.proceso || registro.tipo_proceso || proceso_default;
          const especificacion_marca = get_brand_specifications_master(marca_registro, proceso_fila);
          const especificacion_gob = get_brand_specifications_master(marca_registro, 'integrado');
          return `
            <tr>
              ${columnas_definidas.map(columna_def => renderizar_celda_tabla(registro, columna_def, especificacion_marca, especificacion_gob, cache_limites_libro)).join('')}
            </tr>
          `;
        }).join('')}
      </tbody>
    `;

  const paginacion_html = generar_html_paginacion({
    total_filtrados,
    total_totales: registros_totales.length,
    indice_inicio,
    indice_fin,
    pagina_actual,
    total_paginas,
    tamano_pagina
  });

  const mostos_panel_html = (proceso_default === 'mostos' && total_filtrados > 0)
    ? build_mostos_tcc_panel_html(registros_filtrados, { tcc_filtrado: contenedor_elemento.__filter_state?.tanque || '' })
    : '';

  contenedor_elemento.innerHTML = `
    <div class="dynamic_table_master_wrapper">
      <div id="filter_toolbar_mount_point"></div>
      ${mostos_panel_html}
      <div class="data_table_container" style="border-bottom-left-radius: ${total_filtrados > 0 ? '0' : '12px'}; border-bottom-right-radius: ${total_filtrados > 0 ? '0' : '12px'};">
        <table class="data_table">
          ${encabezado_html}
          ${cuerpo_html}
        </table>
      </div>
      ${paginacion_html}
    </div>
  `;

  conectar_barra_filtros_tabla(contenedor_elemento, registros_totales, columnas_crudas, process_name);

  if (proceso_default === 'mostos') {
    contenedor_elemento.querySelectorAll('.mostos_tcc_card:not(.expanded)')?.forEach(card => {
      card.addEventListener('click', () => {
        const tcc_sel = card.getAttribute('data-tcc');
        if (!tcc_sel) return;
        contenedor_elemento.__filter_state = { ...contenedor_elemento.__filter_state, tanque: tcc_sel };
        contenedor_elemento.__table_state.current_page = 1;
        render_dynamic_table(opciones_tabla);
      });
    });
  }

  contenedor_elemento.querySelector('#btn_table_empty_clear')?.addEventListener('click', () => {
    contenedor_elemento.__filter_state = create_default_filter_state();
    contenedor_elemento.__table_state.current_page = 1;
    render_dynamic_table(opciones_tabla);
  });

  if (total_filtrados > 0) {
    configurar_eventos_paginacion(contenedor_elemento, total_paginas, pagina_actual, () => {
      render_dynamic_table(opciones_tabla);
    });
  }
}

/**
 * Monta la barra de filtros avanzados vinculada al contenedor de tabla.
 */
function conectar_barra_filtros_tabla(contenedor_elemento, registros_totales, columnas_crudas, process_name) {
  const punto_montaje = contenedor_elemento.querySelector('#filter_toolbar_mount_point');
  if (!punto_montaje) return;
  render_filter_toolbar(punto_montaje, {
    records: registros_totales,
    filter_state: contenedor_elemento.__filter_state,
    process_name,
    on_filter_change: (nuevo_estado) => {
      contenedor_elemento.__filter_state = { ...nuevo_estado };
      contenedor_elemento.__table_state.current_page = 1;
      render_dynamic_table({ container: contenedor_elemento, columns: columnas_crudas, records: registros_totales, process_name });
    },
    on_reset: () => {
      contenedor_elemento.__filter_state = create_default_filter_state();
      contenedor_elemento.__table_state.current_page = 1;
      render_dynamic_table({ container: contenedor_elemento, columns: columnas_crudas, records: registros_totales, process_name });
    }
  });
}
