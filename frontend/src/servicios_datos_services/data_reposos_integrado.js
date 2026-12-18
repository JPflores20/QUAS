/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * data_reposos_integrado.js
 * Getters especializados para los datasets de reposos e integrado cervecero.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  KEY_INTEGRADO,
  KEY_REPOSOS,
  read_local_cache,
  write_local_cache,
  get_active_process_schemas,
  memory_categories_cache,
  ensure_process_ready,
  deduplicate_records,
  es_dataset_obsoleto
} from './data_cache_manager.js';

import { get_accepted_brand_names } from './data_brand_aliases.js';

/**
 * Obtiene los registros de reposos filtrados por pestaña/marca o todas.
 * @param {string} brand_filter - Pestaña, marca o 'TODAS'
 * @param {boolean} [strict_sheet_only=false] - Si es true, filtra estrictamente por pestaña física
 * @returns {Array<Object>}
 */
export function get_reposos_data(brand_filter = 'TODAS', strict_sheet_only = false) {
  window.__quas_runtime_data = window.__quas_runtime_data || {};
  let runtime_dataset = window.__quas_runtime_data.reposos;

  if (runtime_dataset && es_dataset_obsoleto('reposos', runtime_dataset)) {
    runtime_dataset = null;
    window.__quas_runtime_data.reposos = null;
  }

  if (!runtime_dataset || runtime_dataset.length === 0) {
    runtime_dataset = read_local_cache(KEY_REPOSOS);
    if (runtime_dataset && es_dataset_obsoleto('reposos', runtime_dataset)) {
      runtime_dataset = null;
    }
    if (runtime_dataset && Array.isArray(runtime_dataset) && runtime_dataset.length > 0) {
      runtime_dataset = deduplicate_records(runtime_dataset);
      window.__quas_runtime_data.reposos = runtime_dataset;
    }
  }

  if (!runtime_dataset || runtime_dataset.length === 0) {
    ensure_process_ready('reposos');
    return [];
  }

  if (brand_filter && brand_filter !== 'TODAS') {
    const filter_normalized = brand_filter.trim().toUpperCase();
    // En esta parte aseguré coincidencia 1:1 entre la insignia lateral de cada pestaña y el total mostrado en la tabla.
    if (strict_sheet_only) {
      return runtime_dataset.filter(record_item => (
        String(record_item.categoria || record_item.pestaña || record_item.marca || '').trim().toUpperCase() === filter_normalized
      ));
    }
    const accepted_brand_names = get_accepted_brand_names(brand_filter);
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

/** Obtiene lista de categorías y conteos para reposos (sin pestaña inexistente LISTAS). */
export function get_reposos_categories() {
  const process_schemas = get_active_process_schemas('reposos');
  const sheet_names = Object.keys(process_schemas).filter(s => s.trim().toUpperCase() !== 'LISTAS');
  const current_records = get_reposos_data('TODAS');

  const cached_metadata = memory_categories_cache.reposos;
  if (cached_metadata && cached_metadata.dataset_len === current_records.length && cached_metadata.sheets_len === sheet_names.length) {
    return cached_metadata.list;
  }

  const category_counts = {};
  for (let record_index = 0; record_index < current_records.length; record_index++) {
    const record_entry = current_records[record_index];
    const category_name = (record_entry.categoria || record_entry.pestaña || record_entry.marca || '').trim().toUpperCase();
    if (category_name) category_counts[category_name] = (category_counts[category_name] || 0) + 1;
  }

  const categories_list = [{ id: 'TODAS', label: 'Todas las Hojas', count: current_records.length }];
  sheet_names.forEach(sheet_name => {
    const category_count = category_counts[sheet_name.trim().toUpperCase()] || 0;
    categories_list.push({ id: sheet_name, label: sheet_name, count: category_count });
  });

  memory_categories_cache.reposos = {
    dataset_len: current_records.length,
    sheets_len: sheet_names.length,
    list: categories_list
  };

  return categories_list;
}

/**
 * Obtiene los registros de integrado filtrados por pestaña/categoría o todas.
 * @param {string} category_filter - Pestaña, categoría o 'TODAS'
 * @param {boolean} [strict_sheet_only=false] - Si es true, filtra estrictamente por pestaña física
 * @returns {Array<Object>}
 */
export function get_integrado_data(category_filter = 'TODAS', strict_sheet_only = false) {
  window.__quas_runtime_data = window.__quas_runtime_data || {};
  let runtime_dataset = window.__quas_runtime_data.integrado;

  if (runtime_dataset && es_dataset_obsoleto('integrado', runtime_dataset)) {
    runtime_dataset = null;
    window.__quas_runtime_data.integrado = null;
  }

  if (!runtime_dataset || runtime_dataset.length === 0) {
    runtime_dataset = read_local_cache(KEY_INTEGRADO);
    if (runtime_dataset && es_dataset_obsoleto('integrado', runtime_dataset)) {
      runtime_dataset = null;
    }
    if (runtime_dataset && Array.isArray(runtime_dataset) && runtime_dataset.length > 0) {
      runtime_dataset = deduplicate_records(runtime_dataset);
      window.__quas_runtime_data.integrado = runtime_dataset;
    }
  }

  if (!runtime_dataset || runtime_dataset.length === 0) {
    ensure_process_ready('integrado');
    return [];
  }

  if (category_filter && category_filter !== 'TODAS') {
    const filter_normalized = category_filter.trim().toUpperCase();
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
 * Obtiene lista de categorías y conteos para integrado.
 * @returns {Array<{id: string, label: string, count: number}>}
 */
export function get_integrado_categories() {
  const process_schemas = get_active_process_schemas('integrado');
  const sheet_names = Object.keys(process_schemas);
  const current_records = get_integrado_data('TODAS');

  const cached_metadata = memory_categories_cache.integrado;
  if (cached_metadata && cached_metadata.dataset_len === current_records.length && cached_metadata.sheets_len === sheet_names.length) {
    return cached_metadata.list;
  }

  const category_counts = {};
  for (let record_index = 0; record_index < current_records.length; record_index++) {
    const record_entry = current_records[record_index];
    const category_name = (record_entry.categoria || record_entry.pestaña || record_entry.marca || '').trim().toUpperCase();
    if (category_name) category_counts[category_name] = (category_counts[category_name] || 0) + 1;
  }

  const categories_list = [{ id: 'TODAS', label: 'Todas las Hojas', count: current_records.length }];
  sheet_names.forEach(sheet_name => {
    const category_count = category_counts[sheet_name.trim().toUpperCase()] || 0;
    categories_list.push({ id: sheet_name, label: sheet_name, count: category_count });
  });

  memory_categories_cache.integrado = {
    dataset_len: current_records.length,
    sheets_len: sheet_names.length,
    list: categories_list
  };

  return categories_list;
}
