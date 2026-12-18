/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * excel_import_uploader.js
 * Persistencia por lotes de archivos Excel en IndexedDB, localStorage y Firestore.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { firestore_database, is_firebase_configured } from '../../configuracion_config/firebase_config.js';
import { save_consolidated_dataset } from '../../servicios_datos_services/data_consolidator.js';
import { idb_save_dataset, idb_save_schemas } from '../../servicios_datos_services/storage_service.js';
import { deduplicate_records, write_local_cache } from '../../servicios_datos_services/data_cache_manager.js';
import { show_toast } from '../interfaz_layout/toast_notification.js';

/**
 * Guarda los registros analíticos y esquemas en IndexedDB, localStorage y Firestore.
 * Fusiona de manera inteligente registros existentes con nuevos sin duplicar información.
 * @param {Object} parsed_result - Resultado del análisis sintáctico del Excel
 * @param {HTMLElement} progress_text - Elemento de texto de progreso
 * @param {Function} close_modal_callback - Callback para cerrar el modal
 */
export async function upload_parsed_excel_dataset(parsed_result, progress_text, close_modal_callback) {
  const { process_name, schemas, full_records, new_records, modified_records, existing_records } = parsed_result;

  // 1. Guardar esquemas dinámicos combinados
  const existing_schemas = window.__quas_runtime_schemas?.[process_name] || {};
  const merged_schemas = { ...existing_schemas, ...schemas };
  await idb_save_schemas(process_name, merged_schemas);
  window.__quas_runtime_schemas = window.__quas_runtime_schemas || {};
  window.__quas_runtime_schemas[process_name] = merged_schemas;
  try {
    localStorage.setItem('quas_schemas_' + process_name, JSON.stringify(merged_schemas));
  } catch (schema_error) { }

  // 2. Fusión inteligente y deduplicación estricta:
  // Si ya existían registros, se preservan los de otras hojas y se actualizan/incorporan los del Excel subido.
  let final_dataset = [];
  if (Array.isArray(existing_records) && existing_records.length > 0) {
    const record_map = new Map();
    const make_key = (r) => {
      if (r.id) return r.id;
      const cat = (r.categoria || r.pestaña || '').trim().toUpperCase();
      const row = r.excel_row || '';
      return `${cat}::${row}`;
    };

    // Indexar registros existentes
    for (const rec of existing_records) {
      record_map.set(make_key(rec), rec);
    }

    // Insertar o sobreescribir con los registros del Excel recién analizado
    for (const rec of full_records) {
      record_map.set(make_key(rec), rec);
    }

    final_dataset = deduplicate_records(Array.from(record_map.values()));
  } else {
    final_dataset = deduplicate_records(full_records);
  }

  // 3. Guardar dataset en IndexedDB y memoria runtime
  await idb_save_dataset(process_name, final_dataset);
  window.__quas_runtime_data = window.__quas_runtime_data || {};
  window.__quas_runtime_data[process_name] = final_dataset;

  let cache_storage_key = 'quas_data_fermentaciones';
  if (process_name === 'mostos') cache_storage_key = 'quas_data_mostos';
  else if (process_name === 'integrado') cache_storage_key = 'quas_data_integrado';
  else if (process_name === 'reposos') cache_storage_key = 'quas_data_reposos';
  write_local_cache(cache_storage_key, final_dataset);

  // 4. Sincronización en la nube consolidada en Firestore (Chunks optimizados)
  if (is_firebase_configured && firestore_database) {
    try {
      if (progress_text) {
        progress_text.textContent = `Consolidando y sincronizando con Firebase Firestore (${final_dataset.length.toLocaleString()} filas)...`;
      }
      await save_consolidated_dataset(process_name, final_dataset, merged_schemas);
    } catch (firestore_error) {
      console.warn('[FIRESTORE] Sincronización consolidada omitida:', firestore_error.message);
    }
  }

  window.dispatchEvent(new CustomEvent('quas_data_synced', { detail: { process: process_name } }));

  const total_detected_changes = new_records.length + modified_records.length;
  if (existing_records.length > 0 && total_detected_changes > 0) {
    show_toast(`¡Sincronización instantánea! +${new_records.length} nuevas filas y ${modified_records.length} modificaciones actualizadas.`, 'success');
  } else {
    show_toast(`¡${full_records.length.toLocaleString()} registros y ${Object.keys(schemas).length} hojas cargadas exitosamente en ${process_name}!`, 'success');
  }
  close_modal_callback();
}
