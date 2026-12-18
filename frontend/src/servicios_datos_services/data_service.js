/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * data_service.js
 * Servicio principal unificado de datos y esquemas para Proyecto QUAS Lab.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  KEY_FERMENTACIONES,
  KEY_CATALOGOS,
  read_local_cache,
  write_local_cache,
  get_active_process_schemas,
  invalidate_categories_cache,
  memory_categories_cache,
  init_indexeddb_storage,
  ensure_process_ready,
  deduplicate_records,
  es_dataset_obsoleto
} from './data_cache_manager.js';

import { get_accepted_brand_names } from './data_brand_aliases.js';
import { subscribe_process_updates, initialize_background_sync } from './data_listeners.js';
import { save_sample_record, save_fermentacion_record } from './data_saver.js';
import { get_mostos_data, get_mostos_categories, MOSTOS_FIXED_COLUMNS } from './data_mostos.js';
import { get_reposos_data, get_reposos_categories, get_integrado_data, get_integrado_categories } from './data_reposos_integrado.js';

export {
  init_indexeddb_storage, ensure_process_ready, get_active_process_schemas, invalidate_categories_cache,
  subscribe_process_updates, initialize_background_sync, save_sample_record, save_fermentacion_record,
  get_mostos_data, get_mostos_categories, MOSTOS_FIXED_COLUMNS,
  get_reposos_data, get_reposos_categories, get_integrado_data, get_integrado_categories
};

/**
 * Obtiene el conjunto de datos de fermentaciones filtrado por categoría/pestaña o todas.
 * @param {string} category_filter - Categoría, pestaña o marca seleccionada
 * @param {boolean} [strict_sheet_only=false] - Si es true, filtra estrictamente por pestaña física (coincidencia exacta con la barra lateral)
 * @returns {Array<Object>} Arreglo de registros de fermentaciones
 */
export function get_fermentaciones_data(category_filter = 'TODAS', strict_sheet_only = false) {
  window.__quas_runtime_data = window.__quas_runtime_data || {};
  let runtime_dataset = window.__quas_runtime_data.fermentaciones;

  if (runtime_dataset && es_dataset_obsoleto('fermentaciones', runtime_dataset)) {
    runtime_dataset = null;
    window.__quas_runtime_data.fermentaciones = null;
  }

  if (!runtime_dataset || runtime_dataset.length === 0) {
    runtime_dataset = read_local_cache(KEY_FERMENTACIONES);
    if (runtime_dataset && es_dataset_obsoleto('fermentaciones', runtime_dataset)) {
      runtime_dataset = null;
    }
    if (runtime_dataset && Array.isArray(runtime_dataset) && runtime_dataset.length > 0) {
      runtime_dataset = deduplicate_records(runtime_dataset);
      window.__quas_runtime_data.fermentaciones = runtime_dataset;
    }
  }

  if (!runtime_dataset || runtime_dataset.length === 0) {
    ensure_process_ready('fermentaciones');
    return [];
  }

  if (category_filter && category_filter !== 'TODAS') {
    const filter_normalized = category_filter.trim().toUpperCase();
    // En esta parte filtré estrictamente por pestaña física en vistas de tabla para que el conteo coincida 1:1 con el menú lateral.
    if (strict_sheet_only) {
      return runtime_dataset.filter(record_item => (
        String(record_item.categoria || record_item.pestaña || record_item.marca || '').trim().toUpperCase() === filter_normalized
      ));
    }
    const accepted_brand_names = get_accepted_brand_names(category_filter);
    return runtime_dataset.filter(record_item => {
      const record_category = String(record_item.categoria || record_item.pestaña || '').trim().toUpperCase();
      if (record_category === filter_normalized || accepted_brand_names.includes(record_category)) return true;
      const record_marca = String(record_item.marca || '').trim().toUpperCase();
      if (accepted_brand_names.includes(record_marca)) return true;
      return false;
    });
  }
  return runtime_dataset;
}

/**
 * Obtiene lista de categorías y conteos de registros para fermentaciones.
 * @returns {Array<{id: string, label: string, count: number}>}
 */
export function get_fermentaciones_categories() {
  const process_schemas = get_active_process_schemas('fermentaciones');
  const sheet_names = Object.keys(process_schemas);
  const current_records = get_fermentaciones_data('TODAS');

  if (sheet_names.length === 0) {
    return [];
  }

  const cached_metadata = memory_categories_cache.fermentaciones;
  if (cached_metadata && cached_metadata.dataset_len === current_records.length && cached_metadata.sheets_len === sheet_names.length) {
    return cached_metadata.list;
  }

  const category_counts = {};
  for (let record_index = 0; record_index < current_records.length; record_index++) {
    const record_entry = current_records[record_index];
    const category_name = (record_entry.categoria || record_entry.pestaña || record_entry.marca || '').trim().toUpperCase();
    if (category_name) category_counts[category_name] = (category_counts[category_name] || 0) + 1;
  }

  const categories_list = [{ id: 'TODAS', label: 'Todas las Categorías', count: current_records.length }];
  sheet_names.forEach(sheet_name => {
    const category_count = category_counts[sheet_name.trim().toUpperCase()] || 0;
    categories_list.push({ id: sheet_name, label: sheet_name, count: category_count });
  });

  memory_categories_cache.fermentaciones = {
    dataset_len: current_records.length,
    sheets_len: sheet_names.length,
    list: categories_list
  };

  return categories_list;
}

/**
 * Obtiene las columnas ordenadas para la categoría activa de un proceso.
 * @param {string} process_name - 'fermentaciones', 'reposos' o 'integrado'
 * @param {string} category_filter - Categoría o 'TODAS'
 * @returns {Array<{key: string, label: string}>}
 */
export function get_process_columns(process_name, category_filter = 'TODAS') {
  const process_schemas = get_active_process_schemas(process_name);
  let base_columns = [];

  if (category_filter && category_filter !== 'TODAS') {
    const filter_normalized = category_filter.trim().toUpperCase();
    if (process_schemas[filter_normalized]) {
      base_columns = [...process_schemas[filter_normalized]];
    } else {
      for (const [sheet_name, columns_list] of Object.entries(process_schemas)) {
        if (sheet_name.trim().toUpperCase() === filter_normalized) {
          base_columns = [...columns_list];
          break;
        }
      }
    }
  }

  if (base_columns.length === 0) {
    const observed_column_keys = new Set();
    for (const columns_list of Object.values(process_schemas)) {
      if (Array.isArray(columns_list)) {
        for (const column_item of columns_list) {
          if (!observed_column_keys.has(column_item.key)) {
            observed_column_keys.add(column_item.key);
            base_columns.push({ key: column_item.key, label: column_item.label });
          }
        }
      }
    }
  }

  return base_columns;
}

/**
 * Obtiene catálogos de metadatos almacenados.
 * @returns {Object}
 */
export function get_catalogos_data() {
  const loaded_catalogs = read_local_cache(KEY_CATALOGOS);
  if (!loaded_catalogs || Object.keys(loaded_catalogs).length === 0) {
    return {};
  }
  return loaded_catalogs;
}
