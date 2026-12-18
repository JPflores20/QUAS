/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * data_listeners.js
 * Sincronización inteligente de mínimo consumo Firestore (1 listener de esquemas compartido +
 * caché persistente de firmas de versión que evita re-descargar chunks al recargar con F5).
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { firestore_database, auth_service, is_firebase_configured } from '../configuracion_config/firebase_config.js';
import { onSnapshot, doc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { idb_save_dataset, idb_save_schemas, idb_get_dataset } from './storage_service.js';
import { write_local_cache, invalidate_categories_cache, KEY_MOSTOS, KEY_FERMENTACIONES, KEY_INTEGRADO, KEY_REPOSOS } from './data_cache_manager.js';
import { CONSOLIDATED_COLLECTION, CLOUD_VERSION_STORAGE_PREFIX, build_manifest_version_signature, load_consolidated_dataset } from './data_consolidator.js';

const ALL_PROCESS_KEYS = ['mostos', 'fermentaciones', 'reposos', 'integrado'];
const process_subscribers_map = { mostos: new Set(), fermentaciones: new Set(), reposos: new Set(), integrado: new Set() };
const active_listeners_map = { mostos: null, fermentaciones: null, reposos: null, integrado: null };
const write_debounce_timers_map = {};
let shared_schemas_unsubscribe = null;
let auth_bridge_initialized = false;

/** Cierra todos los listeners activos de Firestore al cerrar sesión o re-autenticar. */
function teardown_all_listeners() {
  if (shared_schemas_unsubscribe) { try { shared_schemas_unsubscribe(); } catch (err) {} shared_schemas_unsubscribe = null; }
  ALL_PROCESS_KEYS.forEach(proc => {
    if (active_listeners_map[proc]) { try { active_listeners_map[proc](); } catch (err) {} active_listeners_map[proc] = null; }
  });
}

/** En esta parte enlacé onAuthStateChanged para abrir los listeners de Firestore únicamente con sesión JWT válida. */
function ensure_auth_sync_bridge() {
  if (auth_bridge_initialized || !is_firebase_configured || !auth_service) return;
  auth_bridge_initialized = true;
  onAuthStateChanged(auth_service, (firebase_user) => {
    teardown_all_listeners();
    if (!firebase_user || !firebase_user.emailVerified) return;
    ensure_shared_schemas_listener();
    ALL_PROCESS_KEYS.forEach(proc => init_singleton_listener(proc));
  });
}

/** Planifica guardado asíncrono debounced en localStorage e IndexedDB. */
export function schedule_background_save(process_name, cache_key, dataset_records) {
  if (write_debounce_timers_map[process_name]) clearTimeout(write_debounce_timers_map[process_name]);
  write_debounce_timers_map[process_name] = setTimeout(() => {
    write_local_cache(cache_key, dataset_records);
    idb_save_dataset(process_name, dataset_records).catch(() => {});
  }, 350);
}

/** Notifica a todos los suscriptores registrados para el proceso. */
export function notify_process_subscribers(process_name) {
  const subscribers_set = process_subscribers_map[process_name];
  if (!subscribers_set || subscribers_set.size === 0) return;
  subscribers_set.forEach(callback_function => {
    try {
      if (typeof callback_function === 'function') callback_function();
    } catch (error) {
      console.error(`[DATA LISTENERS] Error en suscriptor de ${process_name}:`, error);
    }
  });
}

/** Conecta UN solo listener compartido para _metadata/schemas (ahorra 2 de 3 lecturas). */
function ensure_shared_schemas_listener() {
  if (shared_schemas_unsubscribe || !is_firebase_configured || !firestore_database) return;
  if (auth_service && (!auth_service.currentUser || !auth_service.currentUser.emailVerified)) return;
  try {
    const schemas_ref = doc(firestore_database, '_metadata', 'schemas');
    shared_schemas_unsubscribe = onSnapshot(schemas_ref, (doc_snapshot) => {
      if (!doc_snapshot.exists()) return;
      const metadata_payload = doc_snapshot.data();
      if (!metadata_payload) return;

      ALL_PROCESS_KEYS.forEach(proc => {
        if (!metadata_payload[proc]) return;
        window.__quas_runtime_schemas = window.__quas_runtime_schemas || {};
        window.__quas_runtime_schemas[proc] = metadata_payload[proc];
        write_local_cache('quas_schemas_' + proc, metadata_payload[proc]);
        idb_save_schemas(proc, metadata_payload[proc]).catch(() => {});
        invalidate_categories_cache(proc);
        notify_process_subscribers(proc);
      });
    }, (error) => {
      shared_schemas_unsubscribe = null;
      console.warn('[DATA LISTENERS] Aviso en listener compartido de esquemas:', error.message);
    });
  } catch (error) {
    shared_schemas_unsubscribe = null;
    console.warn('[DATA LISTENERS] Error iniciando listener compartido de esquemas:', error);
  }
}

/** Verifica si el navegador ya posee en memoria o IndexedDB exactamente esta versión de la nube. */
async function tiene_version_local_actualizada(process_name, cloud_version_sig) {
  if (!cloud_version_sig) return false;
  let stored_sig = '';
  try { stored_sig = localStorage.getItem(`${CLOUD_VERSION_STORAGE_PREFIX}${process_name}`) || ''; } catch (e) {}
  if (stored_sig !== cloud_version_sig) return false;

  if (window.__quas_runtime_data?.[process_name]?.length > 0) return true;
  const cached_idb = await idb_get_dataset(process_name).catch(() => null);
  return Array.isArray(cached_idb) && cached_idb.length > 0;
}

/**
 * Inicializa listener singleton en Firestore para el manifiesto del proceso.
 * Si la firma en localStorage coincide con la nube, omite la descarga de chunks (0 lecturas).
 * @param {string} process_name - Nombre del proceso
 */
export function init_singleton_listener(process_name) {
  if (!is_firebase_configured || !firestore_database) return;
  ensure_auth_sync_bridge();
  if (auth_service && (!auth_service.currentUser || !auth_service.currentUser.emailVerified)) return;
  if (active_listeners_map[process_name]) return;

  ensure_shared_schemas_listener();

  try {
    const manifest_reference = doc(firestore_database, CONSOLIDATED_COLLECTION, `${process_name}_manifest`);
    const unsubscribe_manifest = onSnapshot(manifest_reference, async (manifest_snapshot) => {
      if (!manifest_snapshot.exists()) return;

      let cache_key = KEY_FERMENTACIONES;
      if (process_name === 'mostos') cache_key = KEY_MOSTOS;
      else if (process_name === 'integrado') cache_key = KEY_INTEGRADO;
      else if (process_name === 'reposos') cache_key = KEY_REPOSOS;

      const manifest_payload = manifest_snapshot.data();
      const cloud_version_sig = build_manifest_version_signature(manifest_payload);
      const last_ram_sig = window.__quas_last_synced?.[process_name];
      if (last_ram_sig && last_ram_sig === cloud_version_sig) return;

      if (await tiene_version_local_actualizada(process_name, cloud_version_sig)) {
        window.__quas_last_synced = window.__quas_last_synced || {};
        window.__quas_last_synced[process_name] = cloud_version_sig;
        return;
      }

      const loaded_result = await load_consolidated_dataset(process_name, manifest_payload);
      if (loaded_result && loaded_result.records && loaded_result.records.length > 0) {
        window.__quas_last_synced = window.__quas_last_synced || {};
        window.__quas_last_synced[process_name] = loaded_result.version_sig;
        try { localStorage.setItem(`${CLOUD_VERSION_STORAGE_PREFIX}${process_name}`, loaded_result.version_sig); } catch (e) {}
        window.__quas_runtime_data = window.__quas_runtime_data || {};
        window.__quas_runtime_data[process_name] = loaded_result.records;
        invalidate_categories_cache(process_name);
        schedule_background_save(process_name, cache_key, loaded_result.records);
        notify_process_subscribers(process_name);
      }
    }, (error) => {
      active_listeners_map[process_name] = null;
      console.warn(`[DATA LISTENERS] Aviso de manifiesto en ${process_name}:`, error.message);
    });

    active_listeners_map[process_name] = () => {
      try { unsubscribe_manifest(); } catch (error) {}
    };
  } catch (error) {
    active_listeners_map[process_name] = null;
    console.warn(`[DATA LISTENERS] Error iniciando listener para ${process_name}:`, error);
  }
}

/** Suscribe un callback a las actualizaciones en tiempo real del proceso. */
export function subscribe_process_updates(process_name, callback_function) {
  if (!process_subscribers_map[process_name]) process_subscribers_map[process_name] = new Set();

  const handle_local_sync = (custom_event) => {
    if ((!custom_event.detail?.process || custom_event.detail?.process === process_name) && typeof callback_function === 'function') {
      callback_function();
    }
  };
  window.addEventListener('quas_data_synced', handle_local_sync);
  if (typeof callback_function === 'function') process_subscribers_map[process_name].add(callback_function);
  init_singleton_listener(process_name);

  return () => {
    window.removeEventListener('quas_data_synced', handle_local_sync);
    if (typeof callback_function === 'function') process_subscribers_map[process_name]?.delete(callback_function);
  };
}

/** Inicializa la sincronización global en segundo plano para los cuatro procesos. */
export function initialize_background_sync() {
  ALL_PROCESS_KEYS.forEach(proc => init_singleton_listener(proc));
}
