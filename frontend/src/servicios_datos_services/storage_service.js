/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * storage_service.js
 * Capa de persistencia local mediante IndexedDB para QUAS Lab
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

const DB_NAME = 'QUAS_LAB_DATABASE';
const DB_VERSION = 1;
const STORE_DATASETS = 'quas_datasets';
const STORE_SCHEMAS = 'quas_schemas';

function _open_db() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB no soportado'));
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_DATASETS)) {
        db.createObjectStore(STORE_DATASETS);
      }
      if (!db.objectStoreNames.contains(STORE_SCHEMAS)) {
        db.createObjectStore(STORE_SCHEMAS);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Guarda un conjunto completo de registros para un proceso en IndexedDB
 * @param {string} process_name - 'fermentaciones', 'reposos', 'integrado'
 * @param {Array<Object>} records - Lista completa de registros
 */
export async function idb_save_dataset(process_name, records) {
  try {
    const db = await _open_db();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DATASETS, 'readwrite');
      const store = tx.objectStore(STORE_DATASETS);
      store.put(records, process_name);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('[STORAGE] Error guardando dataset en IndexedDB:', err);
    return false;
  }
}

/**
 * Recupera el conjunto completo de registros para un proceso desde IndexedDB
 * @param {string} process_name - 'fermentaciones', 'reposos', 'integrado'
 * @returns {Promise<Array<Object>|null>}
 */
export async function idb_get_dataset(process_name) {
  try {
    const db = await _open_db();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DATASETS, 'readonly');
      const store = tx.objectStore(STORE_DATASETS);
      const request = store.get(process_name);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn('[STORAGE] Error leyendo dataset de IndexedDB:', err);
    return null;
  }
}

/**
 * Guarda los esquemas de columnas en IndexedDB
 */
export async function idb_save_schemas(process_name, schemas) {
  try {
    const db = await _open_db();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SCHEMAS, 'readwrite');
      const store = tx.objectStore(STORE_SCHEMAS);
      store.put(schemas, process_name);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    return false;
  }
}

/**
 * Recupera los esquemas de columnas desde IndexedDB
 */
export async function idb_get_schemas(process_name) {
  try {
    const db = await _open_db();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SCHEMAS, 'readonly');
      const store = tx.objectStore(STORE_SCHEMAS);
      const request = store.get(process_name);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    return null;
  }
}

/**
 * Limpia todos los almacenes de datos y esquemas en IndexedDB
 */
export async function idb_clear_all() {
  try {
    const db = await _open_db();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_DATASETS, STORE_SCHEMAS], 'readwrite');
      tx.objectStore(STORE_DATASETS).clear();
      tx.objectStore(STORE_SCHEMAS).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    return false;
  }
}


