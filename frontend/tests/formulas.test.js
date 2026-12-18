/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * formulas.test.js — En esta parte implementé las pruebas automatizadas para validar formulas.
 */

/**
 * formulas.test.js
 * Pruebas unitarias para las fórmulas analíticas cerveceras
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculate_abs_430,
  calculate_ebc_from_srm,
  calculate_alcohol_volume,
  calculate_rdf,
  is_out_of_specification
} from '../src/utilidades_utils/estadistica_spc/analytical_formulas.js';

test('Cálculo exacto de Absorbancia 430 nm (Color / 12.7)', () => {
  const color_sample = 5.08;
  const calculated_abs = calculate_abs_430(color_sample);
  // 5.08 / 12.7 = 0.400
  assert.equal(calculated_abs, 0.4);
});

test('Conversión de SRM a EBC (SRM * 1.97)', () => {
  const srm_sample = 3.0;
  const calculated_ebc = calculate_ebc_from_srm(srm_sample);
  // 3.0 * 1.97 = 5.91
  assert.equal(calculated_ebc, 5.91);
});

test('Conversión de Alcohol en Peso a Alcohol en Volumen (peso * 1.25)', () => {
  const alcohol_peso = 3.6;
  const calculated_av = calculate_alcohol_volume(alcohol_peso);
  // 3.6 * 1.25 = 4.50
  assert.equal(calculated_av, 4.5);
});

test('Cálculo de Grado Real de Fermentación (RDF)', () => {
  const original_extract = 11.5;
  const apparent_extract = 2.5;
  const rdf_val = calculate_rdf(original_extract, apparent_extract);
  assert.ok(rdf_val > 60 && rdf_val < 85);
});

test('Detección de valores fuera de especificación', () => {
  assert.equal(is_out_of_specification(4.5, 3.8, 4.3), true);
  assert.equal(is_out_of_specification(4.1, 3.8, 4.3), false);
  assert.equal(is_out_of_specification(3.5, 3.8, 4.3), true);
});
