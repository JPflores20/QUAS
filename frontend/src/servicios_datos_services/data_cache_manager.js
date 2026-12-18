/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * data_cache_manager.js
 * Gestor de almacenamiento local, versiones y caché indexado para Proyecto QUAS Lab.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { idb_get_dataset, idb_get_schemas, idb_clear_all } from './storage_service.js';
import { deduplicate_records, es_dataset_obsoleto } from './data_cache_fallback.js';
export { deduplicate_records, es_dataset_obsoleto };

export const CACHE_VERSION_KEY = 'quas_cache_version';
export const CURRENT_VERSION = 'v25.0_cloud_strict_purge';
let necesita_purgar_idb = false;
let cache_purge_promise = null;
const idb_checked_processes = new Set();
const inflight_ready_promises = {};

export const KEY_MOSTOS = 'quas_data_mostos';
export const KEY_FERMENTACIONES = 'quas_data_fermentaciones';
export const KEY_INTEGRADO = 'quas_data_integrado';
export const KEY_REPOSOS = 'quas_data_reposos';
export const KEY_CATALOGOS = 'quas_data_catalogos';

/** Caché memoizado para agilizar la obtención de categorías sin recálculos repetidos. */
export const memory_categories_cache = { mostos: null, fermentaciones: null, reposos: null, integrado: null };

/** Limpieza sincrónica de claves de versiones previas obsoletas de localStorage. */
export function check_cache_version_sync() {
  try {
    const saved_version = localStorage.getItem(CACHE_VERSION_KEY);
    if (saved_version !== CURRENT_VERSION) {
      necesita_purgar_idb = true;
      [
        KEY_MOSTOS, KEY_FERMENTACIONES, KEY_INTEGRADO, KEY_REPOSOS,
        'quas_schemas_mostos', 'quas_schemas_fermentaciones', 'quas_schemas_reposos', 'quas_schemas_integrado',
        'quas_cloud_version_mostos', 'quas_cloud_version_fermentaciones', 'quas_cloud_version_reposos', 'quas_cloud_version_integrado'
      ]
        .forEach(storage_key => localStorage.removeItem(storage_key));
      localStorage.setItem(CACHE_VERSION_KEY, CURRENT_VERSION);
    }
  } catch (storage_error) {}
}
check_cache_version_sync();

/** Verifica la versión del caché local y purga versiones previas de IndexedDB una sola vez antes de leer. */
export async function check_cache_version() {
  if (!cache_purge_promise) {
    cache_purge_promise = (async () => {
      try {
        const saved_version = localStorage.getItem(CACHE_VERSION_KEY);
        if (necesita_purgar_idb || saved_version !== CURRENT_VERSION) {
          check_cache_version_sync();
          necesita_purgar_idb = false;
          if (typeof window !== 'undefined') {
            window.__quas_runtime_data = {};
            window.__quas_runtime_schemas = {};
            window.__quas_last_synced = {};
          }
          await idb_clear_all();
        }
      } catch (version_error) {
        console.warn('[CACHE MANAGER] Error verificando versión de almacenamiento:', version_error);
      }
    })();
  }
  return cache_purge_promise;
}

/** Lee datos serializados en JSON desde el almacenamiento local. */
export function read_local_cache(storage_key) {
  try {
    const raw_payload = localStorage.getItem(storage_key);
    return raw_payload ? JSON.parse(raw_payload) : null;
  } catch (parse_error) { return null; }
}

/** Guarda datos serializados en JSON en el almacenamiento local omitiendo arreglos masivos (>500). */
export function write_local_cache(storage_key, data_payload) {
  try {
    if (Array.isArray(data_payload) && data_payload.length > 500) return;
    localStorage.setItem(storage_key, JSON.stringify(data_payload));
  } catch (quota_error) {}
}

/**
 * Garantiza de forma asíncrona que el dataset del proceso especificado esté cargado desde IndexedDB una sola vez.
 * En esta parte evité bucles infinitos de re-render cuando IndexedDB está vacío esperando a Firebase Firestore.
 * @param {string} process_name - 'fermentaciones', 'reposos', 'integrado'
 * @returns {Promise<Array<Object>>}
 */
export async function ensure_process_ready(process_name) {
  await check_cache_version();
  window.__quas_runtime_data = window.__quas_runtime_data || {};
  if (window.__quas_runtime_data[process_name]?.length > 0 || idb_checked_processes.has(process_name)) {
    return window.__quas_runtime_data[process_name] || [];
  }
  if (inflight_ready_promises[process_name]) return inflight_ready_promises[process_name];

  inflight_ready_promises[process_name] = (async () => {
    try {
      let records_dataset = await idb_get_dataset(process_name);
      const process_schemas = await idb_get_schemas(process_name);
      let loaded_any = false;

      if (records_dataset && es_dataset_obsoleto(process_name, records_dataset)) records_dataset = null;
      if (Array.isArray(records_dataset) && records_dataset.length > 0) {
        records_dataset = deduplicate_records(records_dataset);
        window.__quas_runtime_data[process_name] = records_dataset;
        write_local_cache('quas_data_' + process_name, records_dataset);
        invalidate_categories_cache(process_name);
        loaded_any = true;
      }

      if (process_schemas && Object.keys(process_schemas).length > 0) {
        window.__quas_runtime_schemas = window.__quas_runtime_schemas || {};
        window.__quas_runtime_schemas[process_name] = process_schemas;
        try { localStorage.setItem('quas_schemas_' + process_name, JSON.stringify(process_schemas)); } catch (e) {}
        loaded_any = true;
      }

      idb_checked_processes.add(process_name);
      if (loaded_any) {
        window.dispatchEvent(new CustomEvent('quas_data_synced', { detail: { process: process_name, source: 'process_ready' } }));
      }
      return window.__quas_runtime_data[process_name] || [];
    } catch (ready_error) {
      idb_checked_processes.add(process_name);
      console.warn(`[CACHE MANAGER] Error asegurando ${process_name}:`, ready_error);
      return [];
    } finally {
      delete inflight_ready_promises[process_name];
    }
  })();

  return inflight_ready_promises[process_name];
}

/** Inicialización asíncrona paralela de los cuatro procesos desde IndexedDB. */
export async function init_indexeddb_storage() {
  await check_cache_version();
  await Promise.all(['mostos', 'fermentaciones', 'reposos', 'integrado'].map(proc => ensure_process_ready(proc)));
}

if (typeof window !== 'undefined') {
  init_indexeddb_storage();
}

/**
 * Obtiene los esquemas analíticos activos para el proceso solicitado.
 * @param {string} process_name - Nombre del proceso cervecero
 * @returns {Object} Esquemas de columnas por pestaña
 */
export function get_active_process_schemas(process_name) {
  if (window.__quas_runtime_schemas && window.__quas_runtime_schemas[process_name]) {
    return window.__quas_runtime_schemas[process_name];
  }
  try {
    const saved_schemas_json = localStorage.getItem('quas_schemas_' + process_name);
    if (saved_schemas_json) {
      const parsed_schemas = JSON.parse(saved_schemas_json);
      if (parsed_schemas && Object.keys(parsed_schemas).length > 0) {
        window.__quas_runtime_schemas = window.__quas_runtime_schemas || {};
        window.__quas_runtime_schemas[process_name] = parsed_schemas;
        return parsed_schemas;
      }
    }
  } catch (schema_error) {
    console.warn(`[CACHE MANAGER] Error obteniendo esquemas para ${process_name}:`, schema_error);
  }
  return {};
}

/**
 * Invalida el caché de conteos de categorías para forzar su recálculo.
 * @param {string|null} process_name - Proceso cervecero o null para todos
 */
export function invalidate_categories_cache(process_name = null) {
  if (process_name && memory_categories_cache[process_name] !== undefined) {
    memory_categories_cache[process_name] = null;
  } else {
    memory_categories_cache.mostos = null;
    memory_categories_cache.fermentaciones = null;
    memory_categories_cache.reposos = null;
    memory_categories_cache.integrado = null;
  }
}
