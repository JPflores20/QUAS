/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * firestore_gzip_codec.test.js
 * Pruebas unitarias del codec columnar GZIP web y firmas de caché anti-lecturas redundantes.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';

import {
  CHUNK_ENCODING_GZIP_COL,
  pack_records_grouped_columnar,
  encode_adaptive_chunks_web,
  decode_chunk_records_web
} from '../src/servicios_datos_services/data_chunk_codec.js';
import { build_manifest_version_signature } from '../src/servicios_datos_services/data_consolidator.js';

test('Codec GZIP Web: compresión y descompresión sin pérdida preservando orden estricto por hoja', async () => {
  const muestras = [
    { id: 'FER_COR_8', excel_row: 8, categoria: 'CORONA', pestaña: 'CORONA', proceso: 'fermentaciones', marca: 'CORONA', ea: 4.51, ph: 4.18, color: 3.12, emo: 16.5 },
    { id: 'FER_COR_9', excel_row: 9, categoria: 'CORONA', pestaña: 'CORONA', proceso: 'fermentaciones', marca: 'CORONA', ea: 4.49, ph: 4.21, color: 3.09, emo: 16.4 },
    { id: 'FER_MOD_8', excel_row: 8, categoria: 'MODELO', pestaña: 'MODELO', proceso: 'fermentaciones', marca: 'MODELO', ea: 4.62, ph: 4.24, av: 4.55 }
  ];

  const codificado = await encode_adaptive_chunks_web('fermentaciones', muestras);
  assert.strictEqual(codificado.chunks.length, 1);
  assert.strictEqual(codificado.chunks[0].encoding, CHUNK_ENCODING_GZIP_COL);
  assert.ok(codificado.chunks[0].payload_bytes instanceof Uint8Array);

  // Simular objeto Bytes del SDK Web de Firestore (.toUint8Array())
  const doc_simulado = {
    encoding: CHUNK_ENCODING_GZIP_COL,
    payload_gzip: { toUint8Array: () => codificado.chunks[0].payload_bytes }
  };
  const restaurados = await decode_chunk_records_web(doc_simulado);
  assert.deepStrictEqual(restaurados, muestras);
});

test('Interoperabilidad Backend (zlib) -> Frontend (DecompressionStream) y retrocompatibilidad legacy', async () => {
  const filas_backend = [
    { id: 'INT_BD_10', categoria: 'BD', pestaña: 'BD', proceso: 'integrado', marca: 'VICTORIA', ea_gob: 2.71, ph_gob: 4.25, turbiedad: 12 },
    { id: 'INT_BD_11', categoria: 'BD', pestaña: 'BD', proceso: 'integrado', marca: 'MICHELOB ULTRA', ea_gob: -0.45, ph_gob: 4.15 }
  ];

  const paquete = pack_records_grouped_columnar(filas_backend, 'integrado');
  const gz_node = zlib.gzipSync(Buffer.from(JSON.stringify(paquete), 'utf8'), { level: 9 });

  const restaurados_web = await decode_chunk_records_web({
    encoding: CHUNK_ENCODING_GZIP_COL,
    payload_gzip: new Uint8Array(gz_node)
  });
  assert.deepStrictEqual(restaurados_web, filas_backend);

  const restaurados_legacy = await decode_chunk_records_web({ records: filas_backend });
  assert.deepStrictEqual(restaurados_legacy, filas_backend);
});

test('Subdivisión adaptativa: divide automáticamente si supera el techo de bytes por chunk', async () => {
  const lote_grande = Array.from({ length: 300 }, (_, idx) => ({
    id: `REP_COR_${idx + 8}`,
    excel_row: idx + 8,
    categoria: 'CORONA',
    pestaña: 'CORONA',
    proceso: 'reposos',
    marca: 'CORONA',
    ea: Number((2.5 + (idx % 17) * 0.03).toFixed(3)),
    nota: `Lote_${idx}_${(idx * 7919) % 100000}`
  }));

  const codificado = await encode_adaptive_chunks_web('reposos', lote_grande, 2200);
  assert.ok(codificado.chunks.length >= 2, 'Debe subdividir en múltiples chunks bajo límite reducido');

  const reconstruido = [];
  for (const ch of codificado.chunks) {
    const parcial = await decode_chunk_records_web({ encoding: ch.encoding, payload_gzip: ch.payload_bytes });
    reconstruido.push(...parcial);
  }
  assert.strictEqual(reconstruido.length, lote_grande.length);
  assert.deepStrictEqual(reconstruido[0], lote_grande[0]);
  assert.deepStrictEqual(reconstruido[299], lote_grande[299]);
});

test('Firma de versión de manifiesto: detecta cambios en content_hash y en capturas manuales', () => {
  const sig_1 = build_manifest_version_signature({ content_hash: 'abc123', manual_updated_at: '' });
  const sig_2 = build_manifest_version_signature({ content_hash: 'abc123', manual_updated_at: '2026-11-24T20:00:00Z' });
  const sig_3 = build_manifest_version_signature({ content_hash: 'def456', manual_updated_at: '2026-11-24T20:00:00Z' });

  assert.notStrictEqual(sig_1, sig_2, 'Debe invalidar caché al agregar captura manual');
  assert.notStrictEqual(sig_2, sig_3, 'Debe invalidar caché al cambiar el dataset principal');
});
