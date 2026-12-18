/**
 * En esta parte desarrollé: trend_chart_zoom_vs.test.js
 * Pruebas unitarias para la visualización ampliada a 12 puntos y estabilidad del modo VS (doble eje)
 * Creado por: Ing. José Eduardo Ureño Flores
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate_rdf } from '../src/utilidades_utils/estadistica_spc/analytical_formulas.js';

test('Cálculo de RDF para mosto cervecero mantiene estabilidad en escala Y1 (60-75%)', () => {
  // Mosto cerveza estándar: EMO ~ 16.5 °P, EA ~ 4.1 °P
  const rdf = calculate_rdf(16.5, 4.1);
  assert.ok(rdf >= 60 && rdf <= 75, `RDF esperado en rango 60-75%, obtenido: ${rdf}%`);
  // Verificar que jamás caiga al rango de extracto aparente (~4.1)
  assert.ok(rdf > 50, 'RDF no debe confundirse ni caer a valores de extracto aparente');
});

test('Validación de fórmula RDF con valores típicos de fermentación', () => {
  // Casos extremos de atenuación
  const rdf_alto = calculate_rdf(17.7, 3.8);
  assert.ok(rdf_alto > 62 && rdf_alto < 75);

  const rdf_bajo = calculate_rdf(15.0, 4.8);
  assert.ok(rdf_bajo > 50 && rdf_bajo < 65);
});
