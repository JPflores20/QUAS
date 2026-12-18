/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * data_consolidator.js
 * Motor ultracompacto de chunks GZIP binarios (Bytes) para Cloud Firestore.
 * Empaqueta datasets completos en ~1 documento por proceso y omite I/O sin cambios.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { firestore_database, is_firebase_configured } from '../configuracion_config/firebase_config.js';
import { doc, getDoc, writeBatch, Bytes } from 'firebase/firestore';
import {
  CHUNK_ENCODING_GZIP_COL,
  encode_adaptive_chunks_web,
  decode_chunk_records_web,
  compute_fast_content_hash,
  build_manifest_version_signature
} from './data_chunk_codec.js';

export const CONSOLIDATED_COLLECTION = '_consolidated_datasets';
export const RECORDS_PER_CHUNK = 1000;
export const CLOUD_VERSION_STORAGE_PREFIX = 'quas_cloud_version_';
export { build_manifest_version_signature };

/**
 * Guarda un dataset analítico en chunks GZIP binarios (<720 KB c/u) con detección por hash.
 * Si el contenido coincide con el manifiesto de la nube, consume 0 escrituras.
 * @param {string} process_name - Proceso ('fermentaciones', 'reposos', 'integrado')
 * @param {Array<Object>} full_records - Registros analíticos completos
 * @param {Object} [schemas] - Esquemas de columnas por hoja
 * @returns {Promise<boolean>} Indica si la sincronización fue exitosa
 */
export async function save_consolidated_dataset(process_name, full_records, schemas = null) {
  if (!is_firebase_configured || !firestore_database || !Array.isArray(full_records)) return false;

  try {
    const { chunks, content_hash, total_bytes } = await encode_adaptive_chunks_web(process_name, full_records);
    const total_records = full_records.length;
    const total_chunks = chunks.length;
    const chunk_hashes = chunks.map(c => c.hash);
    const timestamp_iso = new Date().toISOString();

    const manifest_ref = doc(firestore_database, CONSOLIDATED_COLLECTION, `${process_name}_manifest`);
    const prev_snap = await getDoc(manifest_ref).catch(() => null);
    const prev_data = prev_snap?.exists() ? prev_snap.data() : null;
    if (prev_data && prev_data.content_hash === content_hash && !schemas) return true;

    const prev_hashes = Array.isArray(prev_data?.chunk_hashes) ? prev_data.chunk_hashes : [];
    const prev_total = Number(prev_data?.total_chunks || 0);
    const batch = writeBatch(firestore_database);

    // 1. Escribir únicamente chunks nuevos o modificados
    chunks.forEach((chunk_item, chunk_index) => {
      if (prev_hashes[chunk_index] === chunk_item.hash) return;
      const chunk_ref = doc(firestore_database, CONSOLIDATED_COLLECTION, `${process_name}_chunk_${chunk_index}`);
      const payload_doc = {
        process: process_name, chunk_index, count: chunk_item.count,
        encoding: chunk_item.encoding, chunk_hash: chunk_item.hash,
        bytes: chunk_item.bytes, updated_at: timestamp_iso
      };
      if (chunk_item.encoding === CHUNK_ENCODING_GZIP_COL) {
        payload_doc.payload_gzip = Bytes.fromUint8Array(chunk_item.payload_bytes);
      } else {
        payload_doc.payload_json = chunk_item.payload_json;
      }
      batch.set(chunk_ref, payload_doc);
    });

    // 2. Eliminar chunks huérfanos si el dataset se compactó a menos bloques
    for (let idx = total_chunks; idx < prev_total; idx += 1) {
      batch.delete(doc(firestore_database, CONSOLIDATED_COLLECTION, `${process_name}_chunk_${idx}`));
    }

    // 3. Escribir esquemas si se proporcionaron
    if (schemas) {
      batch.set(doc(firestore_database, '_metadata', 'schemas'), {
        [process_name]: schemas,
        [`${process_name}_hash`]: compute_fast_content_hash(JSON.stringify(schemas))
      }, { merge: true });
    }

    // 4. Escribir manifiesto actualizado
    const new_manifest = {
      process: process_name, total_records, total_chunks,
      encoding: chunks[0]?.encoding || CHUNK_ENCODING_GZIP_COL,
      content_hash, chunk_hashes, total_bytes,
      has_manual_entries: prev_data?.has_manual_entries === true,
      updated_at: timestamp_iso
    };
    batch.set(manifest_ref, new_manifest, { merge: true });
    await batch.commit();

    try {
      const merged_sig = build_manifest_version_signature({ ...prev_data, ...new_manifest });
      localStorage.setItem(`${CLOUD_VERSION_STORAGE_PREFIX}${process_name}`, merged_sig);
    } catch (storage_error) {}
    return true;
  } catch (error) {
    console.warn(`[CONSOLIDATOR] Error guardando dataset consolidado (${process_name}):`, error.message);
    return false;
  }
}

/**
 * Fusiona los registros de chunks consolidados con capturas manuales evitando duplicados por id.
 * @param {Array<Object>} chunk_records - Registros provenientes de los chunks
 * @param {Array<Object>} manual_records - Muestras registradas manualmente desde #/captura
 * @returns {Array<Object>} Arreglo combinado con capturas manuales prioritarias al inicio
 */
export function merge_consolidated_and_manual_records(chunk_records = [], manual_records = []) {
  const seen_ids = new Set();
  const merged = [];
  for (const rec of [...manual_records, ...chunk_records]) {
    if (!rec || typeof rec !== 'object') continue;
    const rec_id = rec.id || rec._id;
    if (rec_id) {
      if (seen_ids.has(rec_id)) continue;
      seen_ids.add(rec_id);
    }
    merged.push(rec);
  }
  return merged;
}

/**
 * Carga un dataset consolidado reutilizando el manifiesto recibido por onSnapshot (ahorra 1 lectura).
 * @param {string} process_name - Nombre del proceso
 * @param {Object|null} [preloaded_manifest] - Manifiesto ya descargado por el listener
 * @returns {Promise<{records: Array<Object>, updated_at: string, version_sig: string}|null>}
 */
export async function load_consolidated_dataset(process_name, preloaded_manifest = null) {
  if (!is_firebase_configured || !firestore_database) return null;

  try {
    let manifest_data = preloaded_manifest;
    if (!manifest_data) {
      const snap = await getDoc(doc(firestore_database, CONSOLIDATED_COLLECTION, `${process_name}_manifest`));
      if (!snap.exists()) return null;
      manifest_data = snap.data();
    }

    const total_chunks = Number(manifest_data.total_chunks || 1);
    const chunk_promises = Array.from({ length: total_chunks }, (_, idx) => (
      getDoc(doc(firestore_database, CONSOLIDATED_COLLECTION, `${process_name}_chunk_${idx}`))
    ));

    const should_read_manuals = manifest_data.has_manual_entries === true || manifest_data.has_manual_entries === undefined;
    const manual_promise = should_read_manuals
      ? getDoc(doc(firestore_database, CONSOLIDATED_COLLECTION, `${process_name}_manual_entries`)).catch(() => null)
      : Promise.resolve(null);

    const [chunk_snapshots, manual_snapshot] = await Promise.all([Promise.all(chunk_promises), manual_promise]);
    const combined_records = [];
    for (const chunk_snap of chunk_snapshots) {
      if (chunk_snap.exists()) combined_records.push(...(await decode_chunk_records_web(chunk_snap.data())));
    }

    const manual_records = (manual_snapshot?.exists() && Array.isArray(manual_snapshot.data().records))
      ? manual_snapshot.data().records : [];

    return {
      records: merge_consolidated_and_manual_records(combined_records, manual_records),
      updated_at: manifest_data.updated_at || new Date().toISOString(),
      version_sig: build_manifest_version_signature(manifest_data)
    };
  } catch (error) {
    console.warn(`[CONSOLIDATOR] Aviso al cargar dataset consolidado (${process_name}):`, error.message);
    return null;
  }
}

/** Agrega una muestra manual y marca el manifiesto para sincronización mínima. */
export async function append_manual_consolidated_record(process_name, record) {
  if (!is_firebase_configured || !firestore_database || !record) return;

  try {
    const manual_ref = doc(firestore_database, CONSOLIDATED_COLLECTION, `${process_name}_manual_entries`);
    const manual_snap = await getDoc(manual_ref);
    const existing = manual_snap.exists() ? (manual_snap.data().records || []) : [];
    existing.unshift(record);
    const trimmed = existing.slice(0, 500);
    const now_iso = new Date().toISOString();

    const batch = writeBatch(firestore_database);
    batch.set(manual_ref, { process: process_name, count: trimmed.length, records: trimmed, last_updated: now_iso }, { merge: true });
    batch.set(doc(firestore_database, CONSOLIDATED_COLLECTION, `${process_name}_manifest`), { has_manual_entries: true, manual_updated_at: now_iso }, { merge: true });
    await batch.commit();
  } catch (error) {
    console.warn(`[CONSOLIDATOR] Error guardando muestra manual consolidada (${process_name}):`, error.message);
  }
}
