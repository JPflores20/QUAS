/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * onedrive_firestore_writer.js
 * Publicación ultracompacta de chunks GZIP columnares en _consolidated_datasets.
 * Evita escrituras redundantes mediante hash SHA-256 y protege la cuota gratuita Spark.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { firestore_admin_db } from '../nube_firebase/firebase_admin_service.js';
import {
  CHUNK_ENCODING_GZIP_COL,
  encode_adaptive_gzip_chunks
} from '../../utilidades_utils/dataset_codec.js';

const TAMANIO_LOTE_FIRESTORE = 400;
export const CONSOLIDATED_COLLECTION = '_consolidated_datasets';
export const RECORDS_PER_CHUNK = 1000;

/**
 * Construye el manifiesto y chunks binarios GZIP columnares (<720 KB c/u) para Firestore.
 * Reduce 41,328 registros de 43+ chunks a solo 1 documento binario por proceso.
 * @param {string} nombre_proceso - Nombre del proceso ('fermentaciones', 'reposos', 'integrado')
 * @param {Array<Object>} lista_registros - Registros procesados
 * @param {string} [timestamp_iso] - Marca de tiempo ISO opcional
 * @returns {{manifest: Object, chunks: Array<Object>, total_bytes: number}}
 */
export function build_consolidated_chunks_payload(nombre_proceso, lista_registros, timestamp_iso = new Date().toISOString()) {
  const registros_seguros = Array.isArray(lista_registros) ? lista_registros : [];
  const { chunks_binarios, content_hash, total_bytes } = encode_adaptive_gzip_chunks(nombre_proceso, registros_seguros);
  const total_chunks = chunks_binarios.length;
  const chunk_hashes = chunks_binarios.map(c => c.hash);

  const chunks = chunks_binarios.map((bloque, chunk_index) => ({
    doc_id: `${nombre_proceso}_chunk_${chunk_index}`,
    data: {
      process: nombre_proceso,
      chunk_index,
      count: bloque.count,
      encoding: CHUNK_ENCODING_GZIP_COL,
      payload_gzip: bloque.buffer,
      chunk_hash: bloque.hash,
      bytes: bloque.bytes,
      updated_at: timestamp_iso
    }
  }));

  return {
    manifest: {
      doc_id: `${nombre_proceso}_manifest`,
      data: {
        process: nombre_proceso,
        total_records: registros_seguros.length,
        total_chunks,
        encoding: CHUNK_ENCODING_GZIP_COL,
        content_hash,
        chunk_hashes,
        total_bytes,
        source: 'onedrive_sync',
        updated_at: timestamp_iso
      }
    },
    chunks,
    total_bytes
  };
}

/**
 * Publica chunks GZIP en _consolidated_datasets con deduplicación por hash SHA-256.
 * Si el contenido no cambió respecto a la nube, consume 0 escrituras.
 * @param {Array<Object>} lista_registros - Registros completos del proceso
 * @param {string} nombre_proceso - Proceso destino
 * @returns {Promise<{chunks_published: number, writes_used: number, skipped_unchanged: boolean, total_bytes: number}>}
 */
export async function sync_consolidated_chunks_to_firestore(lista_registros, nombre_proceso) {
  if (!firestore_admin_db || !Array.isArray(lista_registros) || lista_registros.length === 0) {
    return { chunks_published: 0, writes_used: 0, skipped_unchanged: false, total_bytes: 0 };
  }

  const { manifest, chunks, total_bytes } = build_consolidated_chunks_payload(nombre_proceso, lista_registros);
  const coleccion_consolidada = firestore_admin_db.collection(CONSOLIDATED_COLLECTION);
  const manifest_ref = coleccion_consolidada.doc(manifest.doc_id);

  // 1. Verificar hash previo (solo 1 lectura) para omitir escrituras si nada cambió
  const manifest_previo_snap = await manifest_ref.get().catch(() => null);
  const manifest_previo = manifest_previo_snap?.exists ? manifest_previo_snap.data() : null;
  if (manifest_previo && manifest_previo.content_hash === manifest.data.content_hash) {
    return { chunks_published: chunks.length, writes_used: 0, skipped_unchanged: true, total_bytes };
  }

  const hashes_previos = Array.isArray(manifest_previo?.chunk_hashes) ? manifest_previo.chunk_hashes : [];
  const total_previo = Number(manifest_previo?.total_chunks || 0);
  let escrituras_usadas = 0;

  // 2. Escribir únicamente los chunks nuevos o modificados (reemplazo limpio sin merge de campos viejos)
  const chunks_a_escribir = chunks.filter((chunk, idx) => hashes_previos[idx] !== chunk.data.chunk_hash);
  for (let i = 0; i < chunks_a_escribir.length; i += TAMANIO_LOTE_FIRESTORE) {
    const lote_chunks = firestore_admin_db.batch();
    chunks_a_escribir.slice(i, i + TAMANIO_LOTE_FIRESTORE).forEach(chunk => {
      lote_chunks.set(coleccion_consolidada.doc(chunk.doc_id), chunk.data);
      escrituras_usadas += 1;
    });
    await lote_chunks.commit();
  }

  // 3. Limpiar chunks huérfanos si el dataset se compactó a menos documentos
  if (total_previo > chunks.length) {
    const lote_limpieza = firestore_admin_db.batch();
    for (let idx = chunks.length; idx < total_previo; idx += 1) {
      lote_limpieza.delete(coleccion_consolidada.doc(`${nombre_proceso}_chunk_${idx}`));
    }
    await lote_limpieza.commit().catch(() => {});
  }

  // 4. Escribir el manifiesto al final para disparar onSnapshot cuando los chunks ya estén listos
  await manifest_ref.set({
    ...manifest.data,
    has_manual_entries: manifest_previo?.has_manual_entries === true
  }, { merge: true });
  escrituras_usadas += 1;

  return {
    chunks_published: chunks.length,
    writes_used: escrituras_usadas,
    skipped_unchanged: false,
    total_bytes
  };
}

/**
 * Sincroniza registros de un proceso exclusivamente en formato consolidado ultracompacto.
 * Ya no genera miles de documentos individuales por fila (ahorra 99.98% de cuota Spark).
 * @param {Array<Object>} lista_registros - Registros a sincronizar
 * @param {string} nombre_coleccion - Proceso destino ('fermentaciones', 'reposos', 'integrado')
 * @returns {Promise<Object>} Resumen de sincronización y ahorro de escrituras
 */
export async function sync_records_to_firestore(lista_registros, nombre_coleccion) {
  if (!firestore_admin_db) {
    console.warn('[SYNC FIRESTORE] Firestore no disponible. Datos procesados pero no guardados.');
    return { added: 0, updated: 0, deleted: 0, total: lista_registros.length, chunks_published: 0, writes_used: 0 };
  }

  const resultado_chunks = await sync_consolidated_chunks_to_firestore(lista_registros, nombre_coleccion);
  const kb_comprimidos = (resultado_chunks.total_bytes / 1024).toFixed(1);
  if (resultado_chunks.skipped_unchanged) {
    console.log(`[FIRESTORE OPT] ${nombre_coleccion.toUpperCase()}: sin cambios (hash idéntico) → 0 escrituras consumidas.`);
  } else {
    console.log(`[FIRESTORE OPT] ${nombre_coleccion.toUpperCase()}: ${lista_registros.length} filas empaquetadas en ${resultado_chunks.chunks_published} chunk(s) GZIP (${kb_comprimidos} KB) → solo ${resultado_chunks.writes_used} escrituras.`);
  }

  return {
    added: resultado_chunks.skipped_unchanged ? 0 : lista_registros.length,
    updated: resultado_chunks.skipped_unchanged ? 0 : lista_registros.length,
    deleted: 0,
    total: lista_registros.length,
    chunks_published: resultado_chunks.chunks_published,
    writes_used: resultado_chunks.writes_used,
    skipped_unchanged: resultado_chunks.skipped_unchanged
  };
}
