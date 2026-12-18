/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * dataset_codec_optimization.test.js
 * Pruebas unitarias del codec GZIP columnar backend y empaquetado óptimo para Plan Spark.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CHUNK_ENCODING_GZIP_COL,
  encode_adaptive_gzip_chunks,
  decode_chunk_records
} from '../src/utilidades_utils/dataset_codec.js';
import { build_consolidated_chunks_payload } from '../src/servicios_services/sincronizacion_onedrive/onedrive_firestore_writer.js';

test('Dataset Codec Backend: round-trip exacto GZIP columnar + detección determinista de hash', () => {
  const registros = [
    { id: 'FER_COR_8', excel_row: 8, categoria: 'CORONA', pestaña: 'CORONA', proceso: 'fermentaciones', marca: 'CORONA', ea: 4.5, ph: 4.2, color: 3.1 },
    { id: 'FER_COR_9', excel_row: 9, categoria: 'CORONA', pestaña: 'CORONA', proceso: 'fermentaciones', marca: 'CORONA', ea: 4.45, ph: 4.19, color: 3.15 },
    { id: 'FER_MU_8', excel_row: 8, categoria: 'M.ULTRA', pestaña: 'M.ULTRA', proceso: 'fermentaciones', marca: 'MICHELOB ULTRA', ea: -0.52, ph: 4.12 }
  ];

  const pack_1 = encode_adaptive_gzip_chunks('fermentaciones', registros);
  const pack_2 = encode_adaptive_gzip_chunks('fermentaciones', registros);

  assert.strictEqual(pack_1.chunks_binarios.length, 1);
  assert.strictEqual(pack_1.content_hash, pack_2.content_hash, 'Mismo dataset debe generar hash idéntico para 0 escrituras');

  const restaurados = decode_chunk_records({
    encoding: CHUNK_ENCODING_GZIP_COL,
    payload_gzip: pack_1.chunks_binarios[0].buffer
  });
  assert.deepStrictEqual(restaurados, registros);
});

test('OneDrive Writer Payload: compacta miles de filas en 1 solo chunk GZIP (<720 KB)', () => {
  const lote_5000 = Array.from({ length: 5000 }, (_, idx) => ({
    id: `INT_COR_${idx + 8}`,
    excel_row: idx + 8,
    categoria: 'CORONA',
    pestaña: 'CORONA',
    proceso: 'integrado',
    marca: 'CORONA',
    fecha: '2026-04-12',
    tanque: String((idx % 120) + 1),
    ea_gob: Number((2.55 + (idx % 15) * 0.02).toFixed(2)),
    ph_gob: Number((4.15 + (idx % 10) * 0.01).toFixed(2)),
    color_gob: 3.05,
    av_gob: 4.55,
    emo_gob: 11.30
  }));

  const payload = build_consolidated_chunks_payload('integrado', lote_5000);
  assert.strictEqual(payload.manifest.data.total_records, 5000);
  assert.strictEqual(payload.manifest.data.total_chunks, 1, '5,000 filas deben caber en 1 solo documento Firestore');
  assert.strictEqual(payload.chunks[0].data.encoding, CHUNK_ENCODING_GZIP_COL);
  assert.ok(payload.chunks[0].data.bytes < 100 * 1024, '5,000 filas comprimidas deben pesar menos de 100 KB');
  assert.ok(payload.manifest.data.content_hash.length === 24);
});
