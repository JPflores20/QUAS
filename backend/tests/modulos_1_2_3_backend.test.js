/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * ==============================================================================
 *
 * modulos_1_2_3_backend.test.js
 * Pruebas unitarias de paridad de Módulos 1, 2 y 3 en el backend (OneDrive sync,
 * fechas cortas d-mmm, encabezados dinámicos fila 13/6, hojas vacías y Target EMO).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { limpiar_valor_fecha, es_hoja_sistema_ignorada } from '../src/servicios_services/sincronizacion_onedrive/onedrive_data_cleaner.js';
import { process_sheet_rows_internal } from '../src/servicios_services/sincronizacion_onedrive/onedrive_row_processor.js';
import { calcular_campos_derivados_quas } from '../src/rutas_routes/sync_routes.js';
import { extract_mostos_resultados_rows } from '../src/servicios_services/sincronizacion_onedrive/mostos_sheet_extractor.js';

test('OneDrive Cleaner: soporta fechas cortas d-mmm (6-Feb, 11-Nov, 6-Ene) y seriales Excel', () => {
  assert.equal(limpiar_valor_fecha('6-Feb', 2026), '2026-02-06');
  assert.equal(limpiar_valor_fecha('11-Nov', 2026), '2026-11-11');
  assert.equal(limpiar_valor_fecha('6-Ene-26', 2026), '2026-01-06');
  assert.equal(limpiar_valor_fecha('2026-08-16'), '2026-08-16');
  assert.equal(limpiar_valor_fecha(46060), '2026-02-07');
});

test('OneDrive Cleaner: ignora hojas vacías/sistema (HOJA2, Sheet1, PTS, CPK) pero NO ignora MONITOREOS/FILTROS/CMF', () => {
  assert.equal(es_hoja_sistema_ignorada('HOJA1'), true);
  assert.equal(es_hoja_sistema_ignorada('Hoja2'), true);
  assert.equal(es_hoja_sistema_ignorada('Hoja4'), true);
  assert.equal(es_hoja_sistema_ignorada('Sheet1'), true);
  assert.equal(es_hoja_sistema_ignorada('PTS_SIC'), true);
  assert.equal(es_hoja_sistema_ignorada('CPK COLOR'), true);
  assert.equal(es_hoja_sistema_ignorada('SIC'), true);

  assert.equal(es_hoja_sistema_ignorada('MONITOREOS'), false);
  assert.equal(es_hoja_sistema_ignorada('FILTROS'), false);
  assert.equal(es_hoja_sistema_ignorada('AL LLENAR'), false);
  assert.equal(es_hoja_sistema_ignorada('CMF'), false);
  assert.equal(es_hoja_sistema_ignorada('MICHELOB'), false);
});

test('OneDrive Row Processor: detecta encabezado en Fila 13 (FILTROS) y preserva orden y marcas normalizadas', () => {
  const matriz = Array.from({ length: 16 }, () => []);
  matriz[12] = ['Fecha', 'Turno', 'Analista', 'No. BBT', 'MARCA', 'E.A., °P RCI', 'pH RCI', 'Color'];
  matriz[13] = ['6-Feb', '3', 'AESV', 'F-7', 'M ULTRA', -0.27, 3.99, 1.64];
  matriz[14] = ['7-Feb', '1', 'JEAC', 'F-2', 'CLSH', 1.64, 4.28, 2.15];
  matriz[15] = ['8-Feb', '2', 'REG', 'F-6', 'NEGRA', 2.75, 4.25, 20.02];

  const { records, columns } = process_sheet_rows_internal(matriz, 'FILTROS', 'integrado');
  assert.equal(records.length, 3);
  assert.equal(records[0].marca, 'MICHELOB ULTRA');
  assert.equal(records[1].marca, 'CORONA LIGHT');
  assert.equal(records[2].marca, 'NEGRA MODELO');
  assert.equal(records[0].excel_row, 14);
  assert.equal(records[2].excel_row, 16);
  // Preserva texto original de encabezado con límites para herencia en Frontend
  assert.ok(columns.some(c => c.key === 'extracto_aparente' && c.label.includes('E.A.')));
});

test('Sync Routes: usa Target EMO oficial por marca (sin hardcodear 11.3) y sin referencias circulares', () => {
  // Negra Modelo tiene Target EMO = 13.0 (no 11.3!)
  const res_nm = calcular_campos_derivados_quas({
    marca: 'NEGRA',
    emo: 16.3,
    extracto_aparente: 3.8,
    color: 24.0,
    alcohol_peso: 5.39,
    alcohol_volumen: 6.74,
    ph: 4.15,
    turbiedad: 16
  }, 'NEGRA MODELO');

  assert.equal(res_nm.marca, 'NEGRA MODELO');
  assert.equal(res_nm.emo_dil, 13.0);
  assert.equal(res_nm.fd, Number((16.3 / 13.0).toFixed(3)));
  assert.equal(res_nm.ebc_turb, 0.4);
  assert.equal(res_nm.ph_gob, 4.15);
  assert.ok(res_nm.ap_gob > 4.0 && res_nm.ap_gob < 4.5);
});

test('Mostos Extractor: descubre columnas reales y futuras, omite auxiliares/vacías y genera cocto_uid anual', () => {
  const hdr = ['Fecha', 'TCC', 'Cocto', 'Línea', 'Marca', 'pH Cocedor', 'phcocri', 'PH Mosto frio', 'EMO', 'Color Mosto Frío (SRM)', 'SG (Gravedad Especifica)', 'Nueva Columna 2027'];
  const matriz = [
    hdr,
    [new Date('2026-11-30T06:00:00Z'), 114, 8737, 2, 'Corona', 5.7, 6.0, 5.28, 17.89, 5.6, 11.032, null],
    [new Date('2027-01-02T06:00:00Z'), 10, 1, 1, 'Corona', 5.65, 6.0, 5.21, 17.95, 5.4, 10.638, 42.5],
    [new Date('2026-11-30T06:00:00Z'), 114, 8739, 1, 'Corona', null, 6.0, null, null, null, 0, null],
    [null, null, 8737, 2, 'Corona', null, 6.0, 5.28, 17.89, 5.6, 11.032, null]
  ];
  const { columns, records } = extract_mostos_resultados_rows(matriz);
  const keys = columns.map(c => c.key);
  assert.ok(keys.includes('ph_cocedor') && keys.includes('nueva_columna_2027') && !keys.includes('phcocri'));
  assert.equal(records.length, 2);
  assert.equal(records[0].cocto_uid, '2026-8737');
  assert.equal(records[1].cocto_uid, '2027-1');
  assert.equal(records[1].nueva_columna_2027, 42.5);
});
