/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * data_saver.js
 * Lógica de guardado y persistencia de muestras analíticas en caliente y la nube.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { firestore_database, is_firebase_configured } from '../configuracion_config/firebase_config.js';
import { append_manual_consolidated_record } from './data_consolidator.js';
import { idb_save_dataset } from './storage_service.js';
import {
  write_local_cache,
  deduplicate_records,
  KEY_FERMENTACIONES,
  KEY_INTEGRADO,
  KEY_REPOSOS
} from './data_cache_manager.js';
import {
  get_fermentaciones_data,
  get_reposos_data,
  get_integrado_data
} from './data_service.js';

/**
 * Guarda un registro de muestra analítica en memoria, localStorage, IndexedDB y Firestore.
 * @param {Object} options - Parámetros de guardado
 * @param {string} options.process_name - 'fermentaciones', 'reposos' o 'integrado'
 * @param {Object} options.record - Objeto con datos de la muestra
 */
export async function save_sample_record({ process_name = 'fermentaciones', record }) {
  if (!record) return;

  const valid_process = ['fermentaciones', 'reposos', 'integrado'].includes(process_name)
    ? process_name
    : 'fermentaciones';

  let current_records = [];
  let target_cache_key = KEY_FERMENTACIONES;

  if (valid_process === 'fermentaciones') {
    current_records = get_fermentaciones_data('TODAS');
    target_cache_key = KEY_FERMENTACIONES;
  } else if (valid_process === 'reposos') {
    current_records = get_reposos_data('TODAS');
    target_cache_key = KEY_REPOSOS;
  } else if (valid_process === 'integrado') {
    current_records = get_integrado_data('TODAS');
    target_cache_key = KEY_INTEGRADO;
  }

  // 1. Agregar al inicio e impedir duplicaciones por ID o firma de muestra
  const updated_records = deduplicate_records([record, ...current_records]);
  window.__quas_runtime_data = window.__quas_runtime_data || {};
  window.__quas_runtime_data[valid_process] = updated_records;

  // 2. Guardar en localStorage para disponibilidad síncrona
  write_local_cache(target_cache_key, updated_records);

  // 3. Persistir en IndexedDB de forma asíncrona
  try {
    await idb_save_dataset(valid_process, updated_records);
  } catch (error) {
    console.warn(`[DATA SAVER] Error guardando en IndexedDB (${valid_process}):`, error);
  }

  // 4. Sincronizar en Google Cloud Firestore consolidado
  if (is_firebase_configured && firestore_database) {
    try {
      await append_manual_consolidated_record(valid_process, record);
    } catch (error) {
      console.warn(`[DATA SAVER] Error enviando muestra a Firestore (${valid_process}):`, error);
    }
  }

  // 5. Notificar reactivamente a toda la aplicación
  window.dispatchEvent(new CustomEvent('quas_data_synced', {
    detail: {
      process: valid_process,
      source: 'manual_entry',
      record_id: record.id
    }
  }));
}

/**
 * Guarda registro de fermentación específicamente.
 * @param {Object} record_payload - Datos de la fermentación
 */
export async function save_fermentacion_record(record_payload) {
  return save_sample_record({ process_name: 'fermentaciones', record: record_payload });
}
