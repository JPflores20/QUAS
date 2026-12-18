/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * data_mostos.js
 * En esta parte desarrollé el acceso a registros, columnas exactas y categoría
 * única (Resultados) para el módulo de Mostos (etapa previa a Fermentaciones).
 */

import {
  KEY_MOSTOS,
  read_local_cache,
  memory_categories_cache,
  ensure_process_ready,
  deduplicate_records,
  es_dataset_obsoleto
} from './data_cache_manager.js';
import { get_accepted_brand_names } from './data_brand_aliases.js';

export const MOSTOS_FIXED_COLUMNS = [
  { col_idx: 0, key: 'fecha', label: 'FECHA' },
  { col_idx: 1, key: 'tcc', label: 'TCC' },
  { col_idx: 2, key: 'cocto', label: 'COCTO' },
  { col_idx: 3, key: 'linea', label: 'LÍNEA' },
  { col_idx: 4, key: 'marca', label: 'MARCA' },
  { col_idx: 5, key: 'ph', label: 'PH MOSTO FRÍO' },
  { col_idx: 6, key: 'emo', label: 'EMO' },
  { col_idx: 7, key: 'color', label: 'COLOR MOSTO FRÍO (SRM)' },
  { col_idx: 8, key: 'sg', label: 'SG (GRAVEDAD ESPECÍFICA)' },
  { col_idx: 9, key: 'fr', label: 'FR' },
  { col_idx: 10, key: 'rdf', label: 'RDF' }
];

/**
 * Obtiene los registros de Mostos (hoja Resultados), con filtro opcional de marca para Dashboard.
 * @param {string} [filter_val='RESULTADOS'] - 'RESULTADOS', 'TODAS' o clave de marca
 * @param {boolean} [strict_sheet_only=false] - Si es true, devuelve todos los registros de la hoja Resultados
 * @returns {Array<Object>}
 */
export function get_mostos_data(filter_val = 'RESULTADOS', strict_sheet_only = false) {
  window.__quas_runtime_data = window.__quas_runtime_data || {};
  let runtime_dataset = window.__quas_runtime_data.mostos;

  if (runtime_dataset && es_dataset_obsoleto('mostos', runtime_dataset)) {
    runtime_dataset = null;
    window.__quas_runtime_data.mostos = null;
  }

  if (!runtime_dataset || runtime_dataset.length === 0) {
    runtime_dataset = read_local_cache(KEY_MOSTOS);
    if (runtime_dataset && es_dataset_obsoleto('mostos', runtime_dataset)) runtime_dataset = null;
    if (Array.isArray(runtime_dataset) && runtime_dataset.length > 0) {
      runtime_dataset = deduplicate_records(runtime_dataset);
      window.__quas_runtime_data.mostos = runtime_dataset;
    }
  }

  if (!runtime_dataset || runtime_dataset.length === 0) {
    ensure_process_ready('mostos');
    return [];
  }

  const filter_up = String(filter_val || '').trim().toUpperCase();
  if (!filter_up || filter_up === 'TODAS' || filter_up === 'RESULTADOS' || strict_sheet_only) {
    return runtime_dataset;
  }

  const accepted = get_accepted_brand_names(filter_val);
  return runtime_dataset.filter(reg => {
    const marca_up = String(reg?.marca || '').trim().toUpperCase();
    return marca_up === filter_up || accepted.includes(marca_up);
  });
}

/** Devuelve exclusivamente la única pestaña de Mostos: Resultados. */
export function get_mostos_categories() {
  const current_records = get_mostos_data('RESULTADOS', true);
  const cached = memory_categories_cache.mostos;
  if (cached && cached.dataset_len === current_records.length) return cached.list;

  const list = [{ id: 'RESULTADOS', label: 'Resultados', count: current_records.length }];
  memory_categories_cache.mostos = { dataset_len: current_records.length, sheets_len: 1, list };
  return list;
}
