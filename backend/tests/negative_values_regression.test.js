/**
 * @file negative_values_regression.test.js
 * @description Pruebas de regresión para asegurar que valores negativos localizados
 * (ej. -0.6, "-0,6", "−0.6", "(0.6)", "- 0.6") no se pierdan ni se conviertan en 0 en backend.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { parsear_numero_seguro } from '../src/utilidades_utils/numeric_parser.js';
import { calcular_campos_derivados_quas } from '../src/rutas_routes/sync_formulas_helper.js';
import { normalize_cell_value } from '../src/scripts_herramientas/firestore_uploader_helper.js';
import { limpiar_valor_flotante } from '../src/servicios_services/sincronizacion_onedrive/onedrive_data_cleaner.js';
import { process_sheet_rows_internal } from '../src/servicios_services/sincronizacion_onedrive/onedrive_row_processor.js';
import { extract_mostos_resultados_rows } from '../src/servicios_services/sincronizacion_onedrive/mostos_sheet_extractor.js';
import { data_router } from '../src/rutas_routes/data_routes.js';

test('parsear_numero_seguro convierte formatos negativos reales sin devolver -0 ni NaN', () => {
  const muestras_negativas = [-0.6, '-0.6', '-0,6', '−0.6', '–0.6', '(0.6)', '- 0.6', ' -0,60 '];
  for (const entrada_cruda of muestras_negativas) {
    assert.equal(parsear_numero_seguro(entrada_cruda), -0.6, `Falló con entrada: ${String(entrada_cruda)}`);
  }
  assert.equal(Object.is(parsear_numero_seguro('-0'), 0), true);
  assert.equal(parsear_numero_seguro('0'), 0);
  assert.equal(parsear_numero_seguro(''), null);
  assert.equal(parsear_numero_seguro('12abc'), null);
  assert.equal(parsear_numero_seguro('(-0.6)'), null);
});

test('calcular_campos_derivados_quas conserva ea negativo incluso con coma o menos Unicode', () => {
  const derivado_coma = calcular_campos_derivados_quas({
    marca: 'CORONA',
    extracto_aparente: '-0,6',
    er: '-0,2',
    emo: '15,8',
    color: '4,0',
    alcohol_peso: '6,48'
  }, 'fermentaciones');

  assert.ok(derivado_coma.ea_gob < 0, `ea_gob no debe caer a 0: ${derivado_coma.ea_gob}`);
  assert.equal(derivado_coma.ea_gob, -0.429);

  const derivado_unicode = calcular_campos_derivados_quas({
    marca: 'MICHELOB ULTRA',
    extracto_aparente: '−0.6',
    emo: 14.8
  }, 'fermentaciones');
  assert.equal(derivado_unicode.ea_gob, -0.3);
});

test('Extractores Excel/OneDrive preservan negativos en fermentaciones y mostos', () => {
  assert.equal(normalize_cell_value('-0,6', 'ea'), -0.6);
  assert.equal(normalize_cell_value('−0.6', 'ea'), -0.6);
  assert.equal(normalize_cell_value('(0.6)', 'ea'), -0.6);
  assert.equal(normalize_cell_value('- 0.6', 'ea'), -0.6);
  assert.equal(normalize_cell_value('2026-11-20', 'fecha'), '2026-11-20');

  assert.equal(limpiar_valor_flotante('−0.6'), -0.6);
  assert.equal(limpiar_valor_flotante('(0.6)'), -0.6);
  assert.equal(limpiar_valor_flotante('- 0.6'), -0.6);
  assert.equal(limpiar_valor_flotante('-0,6'), -0.6);

  const fila_ferm = [
    ['FECHA', 'TANQUE', 'TURNO', 'MARCA', 'EA', 'ER'],
    ['2026-11-20', '10', '1', 'M.ULTRA', '-0,6', '−0.2'],
    ['2026-11-21', '11', '2', 'M.ULTRA', '(0.6)', '- 0.2']
  ];
  const procesado_ferm = process_sheet_rows_internal(fila_ferm, 'M.ULTRA', 'fermentaciones');
  assert.deepEqual(
    procesado_ferm.records.map((reg_item) => [reg_item.extracto_aparente, reg_item.er]),
    [[-0.6, -0.2], [-0.6, -0.2]]
  );

  const filas_mostos = [
    ['FECHA', 'TCC', 'COCTO', 'LINEA', 'MARCA', 'FR', 'SG'],
    ['2026-11-20', '101', '1001', '1', 'M.ULTRA', '−0.6', 11.5],
    ['2026-11-21', '101', '1002', '1', 'M.ULTRA', '(0.6)', 11.5]
  ];
  const procesado_mostos = extract_mostos_resultados_rows(filas_mostos);
  assert.deepEqual(procesado_mostos.records.map((reg_item) => reg_item.fr), [-0.6, -0.6]);
});

test('POST /stats/capability acepta valores negativos con coma o signo Unicode', async () => {
  const app_prueba = express();
  app_prueba.use(express.json());
  app_prueba.use('/data', data_router);
  const servidor = await new Promise((resolve) => {
    const instancia = app_prueba.listen(0, '127.0.0.1', () => resolve(instancia));
  });

  try {
    const { port } = servidor.address();
    const respuesta = await fetch(`http://127.0.0.1:${port}/data/stats/capability`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        values: ['-0,6', '−0.5', '(0.7)', -0.6],
        parameter_name: 'extracto_aparente',
        brand_name: 'CORONA'
      })
    });
    const cuerpo = await respuesta.json();
    assert.equal(respuesta.status, 200);
    assert.equal(cuerpo.sample_size, 4);
    assert.equal(cuerpo.mean, -0.6);
  } finally {
    await new Promise((resolve) => servidor.close(resolve));
  }
});
