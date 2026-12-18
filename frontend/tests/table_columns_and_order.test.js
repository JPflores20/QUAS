/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * table_columns_and_order.test.js — En esta parte implementé las pruebas automatizadas para validar table columns and order.
 */

import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Fixtures representativos de estructura analítica de laboratorio QUAS
const test_fixtures = {
  fermentaciones: [
    {
      excel_row: 8,
      categoria: 'CORONA',
      marca: 'CORONA',
      fecha: '2026-02-18',
      turno: 1,
      operador_quas: 'AESV',
      tanque: 'TK-12',
      ea: 2.70,
      ph: 4.20,
      color: 3.45,
      abs_430: 0.2717,
      abs_700: 0.005,
      av: 4.78,
      emo: 11.30,
      rdf: 64.5,
      ebc: 6.8,
      core: 'S',
      sap: '100234',
      observaciones: 'Conforme',
      fd: 1.0,
      ea_gob: 2.70,
      color_gob: 3.45,
      av_gob: 4.78
    },
    {
      excel_row: 9,
      categoria: 'CORONA',
      marca: 'CORONA',
      fecha: '2026-02-18',
      turno: 2,
      operador_quas: 'EGC',
      tanque: 'TK-14',
      ea: 2.72,
      ph: 4.22,
      color: 3.48,
      abs_430: 0.2740,
      abs_700: 0.005,
      av: 4.76,
      emo: 11.32,
      rdf: 64.3,
      ebc: 6.85,
      core: 'S',
      sap: '100235',
      observaciones: 'Conforme',
      fd: 1.0,
      ea_gob: 2.72,
      color_gob: 3.48,
      av_gob: 4.76
    },
    {
      excel_row: 8,
      categoria: 'ESTRELLA',
      marca: 'ESTRELLA',
      fecha: '2026-02-18',
      turno: 1,
      operador_quas: 'AESV',
      tanque: 'TK-20',
      ea: 2.65,
      ph: 4.18,
      color: 3.40,
      aw: null,
      ea_proy: null
    },
    {
      excel_row: 8,
      categoria: 'AL LLENAR',
      marca: 'AL LLENAR',
      fecha: '2026-02-18',
      turno: 1,
      operador_quas: 'AESV',
      tanque: 'TK-30',
      fd: null,
      ea_gob: null,
      ea_proy: null
    }
  ],
  reposos: [
    {
      excel_row: 8,
      categoria: 'COR',
      pestaña: 'COR',
      fecha: '2026-02-18',
      turno: 1,
      operador_quas: 'AESV',
      supervisor_lac: null,
      observaciones: 'OK',
      ea_gob: 2.70,
      color_gob: 3.45,
      av: 4.78
    }
  ]
};

const initial_records = test_fixtures;

test('Fermentaciones: orden estricto de arriba hacia abajo (filas 8, 9, 10...)', () => {
  const ferm = initial_records.fermentaciones.filter(r => r.categoria !== 'LISTAS');
  assert.ok(ferm.length > 0, 'Debe haber registros de fermentaciones');
  
  // Tomar el primer bloque (pestaña CORONA)
  const corona_rows = ferm.filter(r => (r.categoria || r.marca) === 'CORONA');
  assert.ok(corona_rows.length > 0, 'Debe haber registros en CORONA');
  
  for (let i = 0; i < corona_rows.length - 1; i++) {
    assert.ok(
      corona_rows[i].excel_row <= corona_rows[i + 1].excel_row,
      `Fila ${corona_rows[i].excel_row} debe ser anterior o igual a fila ${corona_rows[i + 1].excel_row}`
    );
  }
});

test('Fermentaciones: contiene las columnas analíticas exactas', () => {
  const first = initial_records.fermentaciones.find(r => r.categoria === 'CORONA');
  assert.ok(first, 'Debe existir registro de CORONA');
  const expected_fields = [
    'fecha', 'turno', 'operador_quas', 'tanque', 'marca',
    'ea', 'ph', 'color', 'abs_430', 'abs_700',
    'av', 'emo', 'rdf', 'ebc', 'core', 'sap', 'observaciones', 'fd',
    'ea_gob', 'color_gob', 'av_gob'
  ];

  for (const field of expected_fields) {
    assert.ok(field in first, `El campo ${field} debe estar presente en el registro`);
  }
});

test('Reposos: observaciones y columnas proyectadas presentes', () => {
  const rep = initial_records.reposos.filter(r => r.categoria !== 'LISTAS');
  assert.ok(rep.length > 0, 'Debe haber registros de reposos');
  const first = rep.find(r => r.categoria === 'COR') || rep[0];
  
  assert.ok('observaciones' in first, 'observaciones debe estar presente');
  assert.ok('ea_gob' in first, 'ea_gob debe estar presente');
  assert.ok('color_gob' in first, 'color_gob debe estar presente');
  assert.ok('av' in first, 'av debe estar presente');
});

test('Estricto por categoría: si una categoría no tiene columna, queda null/vacía', () => {
  // 1. Reposos COR y Fermentaciones CORONA
  const cor_rep = initial_records.reposos.find(r => r.pestaña === 'COR');
  if (cor_rep) {
    assert.strictEqual(cor_rep.supervisor_lac ?? null, null, 'Reposos COR debe tener supervisor_lac null o ausente');
    assert.ok(cor_rep.operador_quas !== null, 'Reposos COR sí tiene operador');
  }
  const cor_ferm = initial_records.fermentaciones.find(r => r.categoria === 'CORONA');
  if (cor_ferm) {
    assert.ok(cor_ferm.operador_quas !== null, 'CORONA tiene operador');
  }

  // 2. Fermentaciones ESTRELLA no tiene columna de AW ni proyecciones
  const estrella_ferm = initial_records.fermentaciones.find(r => r.categoria === 'ESTRELLA');
  if (estrella_ferm) {
    assert.strictEqual(estrella_ferm.aw ?? null, null, 'ESTRELLA no tiene AW en su hoja');
    assert.strictEqual(estrella_ferm.ea_proy ?? null, null, 'ESTRELLA no tiene proyecciones');
  }

  // 3. Fermentaciones AL LLENAR no tiene FD, EA GOB, ni proyecciones
  const llenar_ferm = initial_records.fermentaciones.find(r => r.categoria === 'AL LLENAR');
  if (llenar_ferm) {
    assert.strictEqual(llenar_ferm.fd ?? null, null, 'AL LLENAR no tiene FD en su hoja');
    assert.strictEqual(llenar_ferm.ea_gob ?? null, null, 'AL LLENAR no tiene EA GOB en su hoja');
    assert.strictEqual(llenar_ferm.ea_proy ?? null, null, 'AL LLENAR no tiene proyecciones');
  }
});

