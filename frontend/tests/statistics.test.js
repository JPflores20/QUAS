/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * statistics.test.js — En esta parte implementé las pruebas automatizadas para validar statistics.
 */

/**
 * statistics.test.js
 * Pruebas unitarias para las funciones estadísticas y cálculo de Cp/Cpk
 */

import test from 'node:test';
import assert from 'node:assert';
import {
  calculate_mean,
  calculate_std_dev,
  calculate_median,
  calculate_cp_cpk
} from '../src/utilidades_utils/estadistica_spc/statistics.js';

test('Cálculo correcto de la media aritmética', () => {
  const sample_dataset = [2.5, 2.7, 2.9, 2.6, 2.8];
  const computed_mean = calculate_mean(sample_dataset);
  assert.strictEqual(Number(computed_mean.toFixed(2)), 2.70);
  assert.strictEqual(calculate_mean([]), 0);
});

test('Cálculo correcto de la desviación estándar muestral', () => {
  const sample_dataset = [2.5, 2.7, 2.9, 2.6, 2.8];
  const computed_std = calculate_std_dev(sample_dataset);
  assert.ok(computed_std > 0.15 && computed_std < 0.17);
  assert.strictEqual(calculate_std_dev([5]), 0);
});

test('Cálculo de la mediana', () => {
  assert.strictEqual(calculate_median([1, 2, 3, 4, 5]), 3);
  assert.strictEqual(calculate_median([1, 2, 3, 4]), 2.5);
  assert.strictEqual(calculate_median([]), 0);
});

test('Cálculo de índices de capacidad del proceso Cp y Cpk', () => {
  const sample_data = [2.68, 2.70, 2.72, 2.69, 2.71];
  const lower_specification = 2.45;
  const upper_specification = 2.95;

  const capability_result = calculate_cp_cpk(sample_data, lower_specification, upper_specification);

  assert.ok(capability_result.cp > 1.33, 'El proceso debe tener capacidad excelente (Cp > 1.33)');
  assert.ok(capability_result.cpk > 1.33, 'El proceso debe estar centrado (Cpk > 1.33)');
});
