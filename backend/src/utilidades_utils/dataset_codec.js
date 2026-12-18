/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * dataset_codec.js
 * Codec binario columnar agrupado por hoja + compresión GZIP (Nivel 9) para Firestore.
 * Empaqueta miles de muestras en 1 solo documento Bytes (<720 KB), ahorrando >99.9% de cuota.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import zlib from 'zlib';
import crypto from 'crypto';

export const CHUNK_ENCODING_GZIP_COL = 'gzip_col_v2';
export const MAX_CHUNK_COMPRESSED_BYTES = 720 * 1024;

/**
 * Calcula un hash SHA-256 compacto (24 hex) para detectar cambios reales sin re-subir.
 * @param {Buffer|Uint8Array|string} payload_entrada - Datos binarios o texto
 * @returns {string} Hash hexadecimal determinista
 */
export function compute_content_hash(payload_entrada) {
  return crypto.createHash('sha256').update(payload_entrada).digest('hex').slice(0, 24);
}

/**
 * Empaqueta un arreglo de registros en formato columnar agrupado por hoja/categoría.
 * Preserva el orden estricto de hojas y filas eliminando claves repetidas y celdas vacías.
 * @param {Array<Object>} lista_registros - Registros planos de laboratorio
 * @param {string} nombre_proceso - Nombre del proceso cervecero
 * @returns {{v: number, p: string, g: Array<{c: string, k: Array<string>, r: Array<Array<any>>}>}}
 */
export function pack_records_grouped_columnar(lista_registros, nombre_proceso) {
  const mapa_grupos = new Map();
  for (const registro of (lista_registros || [])) {
    if (!registro || typeof registro !== 'object') continue;
    const categoria_hoja = String(registro.categoria || registro.pestaña || '_');
    if (!mapa_grupos.has(categoria_hoja)) {
      mapa_grupos.set(categoria_hoja, []);
    }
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
 * Restaura los registros completos desde el formato columnar agrupado sin pérdida de datos.
 * @param {Object} paquete_columnar - Estructura { v: 2, p, g }
 * @returns {Array<Object>} Arreglo reconstruido de registros de laboratorio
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
      if (nombre_proceso) {
        registro_obj.proceso = nombre_proceso;
      }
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

/**
 * Comprime un bloque de registros en GZIP columnar y lo subdivide automáticamente
 * solo si supera el límite seguro por documento de Firestore (720 KB < 1 MiB).
 * @param {string} nombre_proceso - Nombre del proceso
 * @param {Array<Object>} lista_registros - Registros completos
 * @param {number} [max_bytes] - Techo de bytes comprimidos por chunk
 * @returns {{chunks_binarios: Array<{buffer: Buffer, count: number, hash: string, bytes: number}>, content_hash: string, total_bytes: number}}
 */
export function encode_adaptive_gzip_chunks(nombre_proceso, lista_registros, max_bytes = MAX_CHUNK_COMPRESSED_BYTES) {
  const registros_seguros = Array.isArray(lista_registros) ? lista_registros : [];

  function dividir_y_comprimir(segmento) {
    const json_str = JSON.stringify(pack_records_grouped_columnar(segmento, nombre_proceso));
    const gzip_buffer = zlib.gzipSync(Buffer.from(json_str, 'utf8'), { level: 9 });
    if (gzip_buffer.length <= max_bytes || segmento.length <= 50) {
      return [{
        buffer: gzip_buffer,
        count: segmento.length,
        hash: compute_content_hash(gzip_buffer),
        bytes: gzip_buffer.length
      }];
    }
    const mitad = Math.ceil(segmento.length / 2);
    return [
      ...dividir_y_comprimir(segmento.slice(0, mitad)),
      ...dividir_y_comprimir(segmento.slice(mitad))
    ];
  }

  const chunks_binarios = dividir_y_comprimir(registros_seguros);
  const firmas_concat = chunks_binarios.map(c => c.hash).join('|');
  const total_bytes = chunks_binarios.reduce((acc, item) => acc + item.bytes, 0);

  return {
    chunks_binarios,
    content_hash: compute_content_hash(`${nombre_proceso}:${registros_seguros.length}:${firmas_concat}`),
    total_bytes
  };
}

/**
 * Decodifica cualquier documento de chunk (GZIP columnar v2 o formato legacy records[]).
 * @param {Object} datos_documento - Contenido del documento de Firestore
 * @returns {Array<Object>} Registros decodificados
 */
export function decode_chunk_records(datos_documento) {
  if (!datos_documento || typeof datos_documento !== 'object') return [];
  if (datos_documento.encoding === CHUNK_ENCODING_GZIP_COL && datos_documento.payload_gzip) {
    const crudo = datos_documento.payload_gzip;
    const buffer_gz = Buffer.isBuffer(crudo)
      ? crudo
      : (typeof crudo === 'string' ? Buffer.from(crudo, 'base64') : Buffer.from(crudo));
    const texto_json = zlib.gunzipSync(buffer_gz).toString('utf8');
    return unpack_records_grouped_columnar(JSON.parse(texto_json));
  }
  if (Array.isArray(datos_documento.records)) {
    return datos_documento.records;
  }
  return [];
}
