/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * data_chunk_codec.js
 * Codec web columnar agrupado + compresión GZIP nativa (CompressionStream) para Firestore.
 * Compatible con formato binario v2 (Bytes) y retrocompatible al 100% con chunks legacy.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

export const CHUNK_ENCODING_GZIP_COL = 'gzip_col_v2';
export const CHUNK_ENCODING_JSON_COL = 'col_v2';
export const MAX_CHUNK_COMPRESSED_BYTES = 720 * 1024;

/**
 * Calcula un hash determinista FNV-1a de 64 bits (dos bloques de 32 bits) sin depender de librerías.
 * @param {Uint8Array|string} datos_entrada - Arreglo de bytes o texto
 * @returns {string} Firma hexadecimal de 16 caracteres
 */
export function compute_fast_content_hash(datos_entrada) {
  const bytes = typeof datos_entrada === 'string'
    ? new TextEncoder().encode(datos_entrada)
    : datos_entrada;
  let hash_a = 0x811c9dc5;
  let hash_b = 0x01000193;
  for (let idx = 0; idx < bytes.length; idx += 1) {
    hash_a ^= bytes[idx];
    hash_a = Math.imul(hash_a, 0x01000193) >>> 0;
    hash_b ^= bytes[idx] ^ (idx & 0xff);
    hash_b = Math.imul(hash_b, 0x85ebca6b) >>> 0;
  }
  return `${hash_a.toString(16).padStart(8, '0')}${hash_b.toString(16).padStart(8, '0')}`;
}

/**
 * Empaqueta registros en formato columnar agrupado por hoja eliminando claves repetidas y vacíos.
 * @param {Array<Object>} lista_registros - Registros de laboratorio
 * @param {string} nombre_proceso - Nombre del proceso
 * @returns {{v: number, p: string, g: Array<{c: string, k: Array<string>, r: Array<Array<any>>}>}}
 */
export function pack_records_grouped_columnar(lista_registros, nombre_proceso) {
  const mapa_grupos = new Map();
  for (const registro of (lista_registros || [])) {
    if (!registro || typeof registro !== 'object') continue;
    const categoria_hoja = String(registro.categoria || registro.pestaña || '_');
    if (!mapa_grupos.has(categoria_hoja)) mapa_grupos.set(categoria_hoja, []);
    mapa_grupos.get(categoria_hoja).push(registro);
  }

  const grupos_compactos = [];
  for (const [categoria_hoja, filas_hoja] of mapa_grupos.entries()) {
    const conjunto_claves = new Set();
    for (const fila_obj of filas_hoja) {
      for (const [clave_campo, valor_campo] of Object.entries(fila_obj)) {
        if (clave_campo === 'categoria' || clave_campo === 'pestaña' || clave_campo === 'proceso') continue;
        if (valor_campo !== null && valor_campo !== undefined && valor_campo !== '') {
          conjunto_claves.add(clave_campo);
        }
      }
    }
    const lista_claves = Array.from(conjunto_claves);
    const matriz_filas = filas_hoja.map(fila_obj => lista_claves.map(clave_col => {
      const valor = fila_obj[clave_col];
      return (valor === undefined || valor === '') ? null : valor;
    }));
    grupos_compactos.push({ c: categoria_hoja, k: lista_claves, r: matriz_filas });
  }

  return { v: 2, p: nombre_proceso, g: grupos_compactos };
}

/**
 * Restaura los registros completos desde el formato columnar agrupado.
 * @param {Object} paquete_columnar - Estructura { v: 2, p, g }
 * @returns {Array<Object>} Registros restaurados con orden original intacto
 */
export function unpack_records_grouped_columnar(paquete_columnar) {
  if (!paquete_columnar || !Array.isArray(paquete_columnar.g)) return [];
  const nombre_proceso = paquete_columnar.p || '';
  const registros_restaurados = [];

  for (const grupo of paquete_columnar.g) {
    const categoria_hoja = grupo.c === '_' ? '' : grupo.c;
    const lista_claves = grupo.k || [];
    for (const fila_valores of (grupo.r || [])) {
      const registro_obj = {};
      if (categoria_hoja) {
        registro_obj.categoria = categoria_hoja;
        registro_obj.pestaña = categoria_hoja;
      }
      if (nombre_proceso) registro_obj.proceso = nombre_proceso;
      for (let idx = 0; idx < lista_claves.length; idx += 1) {
        const valor_celda = fila_valores[idx];
        if (valor_celda !== null && valor_celda !== undefined) {
          registro_obj[lista_claves[idx]] = valor_celda;
        }
      }
      registros_restaurados.push(registro_obj);
    }
  }
  return registros_restaurados;
}

/** Comprime un Uint8Array en GZIP usando CompressionStream nativo del navegador/Node. */
export async function gzip_compress_bytes(bytes_crudos) {
  if (typeof CompressionStream === 'undefined') return null;
  const flujo = new Blob([bytes_crudos]).stream().pipeThrough(new CompressionStream('gzip'));
  const buffer_resultado = await new Response(flujo).arrayBuffer();
  return new Uint8Array(buffer_resultado);
}

/** Descomprime bytes GZIP a texto UTF-8 usando DecompressionStream nativo del navegador/Node. */
export async function gzip_decompress_to_text(bytes_gzip) {
  const flujo = new Blob([bytes_gzip]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(flujo).text();
}

/**
 * Codifica adaptativamente un dataset en el mínimo número posible de chunks (<720 KB).
 * @param {string} nombre_proceso - Proceso cervecero
 * @param {Array<Object>} lista_registros - Registros completos
 * @param {number} [max_bytes] - Límite seguro por documento Firestore
 * @returns {Promise<{chunks: Array<Object>, content_hash: string, total_bytes: number}>}
 */
export async function encode_adaptive_chunks_web(nombre_proceso, lista_registros, max_bytes = MAX_CHUNK_COMPRESSED_BYTES) {
  const registros_seguros = Array.isArray(lista_registros) ? lista_registros : [];
  const encoder = new TextEncoder();

  async function dividir_y_codificar(segmento) {
    const json_texto = JSON.stringify(pack_records_grouped_columnar(segmento, nombre_proceso));
    const bytes_json = encoder.encode(json_texto);
    const bytes_gzip = await gzip_compress_bytes(bytes_json);

    if (bytes_gzip) {
      if (bytes_gzip.byteLength <= max_bytes || segmento.length <= 50) {
        return [{ encoding: CHUNK_ENCODING_GZIP_COL, payload_bytes: bytes_gzip, count: segmento.length, hash: compute_fast_content_hash(bytes_gzip), bytes: bytes_gzip.byteLength }];
      }
    } else if (bytes_json.byteLength <= max_bytes || segmento.length <= 50) {
      return [{ encoding: CHUNK_ENCODING_JSON_COL, payload_json: json_texto, count: segmento.length, hash: compute_fast_content_hash(bytes_json), bytes: bytes_json.byteLength }];
    }

    const mitad = Math.ceil(segmento.length / 2);
    return [...(await dividir_y_codificar(segmento.slice(0, mitad))), ...(await dividir_y_codificar(segmento.slice(mitad)))];
  }

  const chunks = await dividir_y_codificar(registros_seguros);
  const total_bytes = chunks.reduce((acc, item) => acc + item.bytes, 0);
  const content_hash = compute_fast_content_hash(`${nombre_proceso}:${registros_seguros.length}:${chunks.map(c => c.hash).join('|')}`);
  return { chunks, content_hash, total_bytes };
}

/**
 * Decodifica un documento de chunk de Firestore en cualquier formato (GZIP Bytes, col_v2 o legacy).
 * @param {Object} datos_chunk - Objeto leído de Firestore
 * @returns {Promise<Array<Object>>} Registros restaurados
 */
export async function decode_chunk_records_web(datos_chunk) {
  if (!datos_chunk || typeof datos_chunk !== 'object') return [];
  if (datos_chunk.encoding === CHUNK_ENCODING_GZIP_COL && datos_chunk.payload_gzip) {
    const crudo = datos_chunk.payload_gzip;
    const bytes_gz = typeof crudo.toUint8Array === 'function'
      ? crudo.toUint8Array()
      : (crudo instanceof Uint8Array
          ? crudo
          : (typeof crudo === 'string' ? Uint8Array.from(atob(crudo), ch => ch.charCodeAt(0)) : new Uint8Array(crudo)));
    return unpack_records_grouped_columnar(JSON.parse(await gzip_decompress_to_text(bytes_gz)));
  }
  if (datos_chunk.encoding === CHUNK_ENCODING_JSON_COL && typeof datos_chunk.payload_json === 'string') {
    return unpack_records_grouped_columnar(JSON.parse(datos_chunk.payload_json));
  }
  return Array.isArray(datos_chunk.records) ? datos_chunk.records : [];
}

/** Construye una firma compacta de versión para caché persistente en localStorage. */
export function build_manifest_version_signature(manifest_data) {
  if (!manifest_data || typeof manifest_data !== 'object') return '';
  return `${manifest_data.content_hash || manifest_data.updated_at || ''}|${manifest_data.manual_updated_at || ''}`;
}
