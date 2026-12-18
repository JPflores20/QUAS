/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * ==============================================================================
 * 
 * excel_mapping_and_brands.test.js
 * Verificación de asignación determinista de columnas Excel y normalización de marcas.
 */

import test from 'node:test';
import assert from 'node:assert';
import { assign_excel_column_key } from '../src/componentes_components/importador_excel/excel_column_mapper.js';
import { normalize_brand_key } from '../src/utilidades_utils/especificaciones_pts/quality_semaphorization.js';
import { get_accepted_brand_names } from '../src/servicios_datos_services/data_brand_aliases.js';

test('Column Mapper: mapeo determinista de encabezados con puntos y formatos especiales', () => {
  const seen = new Set();
  const test_cases = [
    { header: 'E.A.,°P RCI', expected: 'ea' },
    { header: 'E.A.,°P  (0.45 a 0.95) RCI', expected: 'ea' },
    { header: 'pH\n      RCI', expected: 'ph' },
    { header: 'Color', expected: 'color' },
    { header: 'Alcohol  (% peso) CI', expected: 'ap' },
    { header: 'Alcohol (% v/v) RCI', expected: 'av' },
    { header: '  E.M.O, °P RCI ', expected: 'emo' },
    { header: 'Turbiedad U.H. RCI', expected: 'turbiedad' },
    { header: 'No. BBT/F', expected: 'tanque' },
    { header: 'No. BBT', expected: 'tanque' },
    { header: 'TCC', expected: 'tanque' },
    { header: 'MARCA', expected: 'marca' },
    { header: 'Analista\nQUAS', expected: 'operador_quas' },
    { header: 'SUP LAC', expected: 'supervisor_lac' },
    { header: 'ER', expected: 'er' },
    { header: 'E.R.', expected: 'er' },
    { header: 'AW', expected: 'aw' },
    { header: 'A/W', expected: 'aw' },
    { header: 'A.W.', expected: 'aw' },
    { header: 'RDF', expected: 'rdf' },
    { header: 'GRF', expected: 'rdf' },
    { header: 'AR', expected: 'rdf' },
    { header: 'A.R.', expected: 'rdf' },
    { header: 'VOLUMEN BBT', expected: 'volumen_bbt' },
    { header: 'CO2 (%v/v)', expected: 'co2' },
    { header: 'LIBERADO EN SAP', expected: 'liberado_sap' },
    { header: 'SUPERVISOR GOBIERNO', expected: 'supervisor_gobierno' }
  ];

  test_cases.forEach(({ header, expected }, idx) => {
    const assigned = assign_excel_column_key(header, idx, new Set());
    assert.strictEqual(assigned, expected, `Encabezado "${header}" debe mapear a "${expected}", pero dio "${assigned}"`);
  });
});

test('Brand Normalizer: normalización canónica de marcas y siglas oficiales de Grupo Modelo', () => {
  const marcas_prueba = [
    { raw: 'COR', expected: 'CORONA' },
    { raw: 'CORONA', expected: 'CORONA' },
    { raw: 'COE', expected: 'CORONA E' },
    { raw: 'MOD', expected: 'MODELO' },
    { raw: 'MODELO', expected: 'MODELO' },
    { raw: 'VIC', expected: 'VICTORIA' },
    { raw: 'MU', expected: 'MICHELOB ULTRA' },
    { raw: 'M.ULTRA', expected: 'MICHELOB ULTRA' },
    { raw: 'BL', expected: 'BUD LIGHT' },
    { raw: 'BW', expected: 'BUDWEISER' },
    { raw: 'CLS', expected: 'CORONA LIGHT' },
    { raw: 'CLSH', expected: 'CORONA LIGHT' },
    { raw: 'BARR', expected: 'BARRILITO' },
    { raw: 'PAC', expected: 'PACIFICO' },
    { raw: 'SAL LIMON', expected: 'SAL LIMON' },
    { raw: 'LIMON & SAL', expected: 'SAL LIMON' },
    { raw: 'PACIFICO SUAVE', expected: 'PACIFICO SUAVE' },
    { raw: 'PAC LIGHT', expected: 'PACIFICO LIGHT' },
    { raw: 'CHOCO', expected: 'CHOCOLATE NEGRA' },
    { raw: 'MPM', expected: 'MODELO PM' },
    { raw: 'GOLDEN', expected: 'COR GOLDEN LIGHT' },
    { raw: 'TAJIN', expected: 'TAJIN' },
    { raw: 'VICKY CHAMOY', expected: 'VICKY CHAMOY' },
    { raw: 'BASE PIÑA', expected: 'BASE PIÑA' },
    { raw: 'BASE MANGO', expected: 'MANGO CHAMOY' }
  ];

  marcas_prueba.forEach(({ raw, expected }) => {
    const normalizado = normalize_brand_key(raw);
    assert.strictEqual(normalizado, expected, `Marca "${raw}" debe normalizarse a "${expected}", pero dio "${normalizado}"`);
  });
});

test('Brand Aliases: resolución bidireccional de alias de marcas para filtros multimarca', () => {
  const aliases_corona = get_accepted_brand_names('COR');
  assert.ok(aliases_corona.includes('CORONA'), 'Aliases de "COR" deben incluir "CORONA"');
  assert.ok(aliases_corona.includes('COR'), 'Aliases de "COR" deben incluir "COR"');

  const aliases_bud_light = get_accepted_brand_names('BL');
  assert.ok(aliases_bud_light.includes('BUD LIGHT'), 'Aliases de "BL" deben incluir "BUD LIGHT"');

  const aliases_pacifico = get_accepted_brand_names('PAC');
  assert.ok(aliases_pacifico.includes('PACIFICO'), 'Aliases de "PAC" deben incluir "PACIFICO"');
});
