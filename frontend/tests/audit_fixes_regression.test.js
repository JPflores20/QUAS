/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * audit_fixes_regression.test.js
 * Pruebas de regresión para las correcciones de auditoría funcional 2026:
 * - Persistencia segura 2026/2027 (es_dataset_obsoleto sin conteos fijos)
 * - Filtros SAP_OK / CORE_OK en Fermentaciones, Reposos e Integrado (n_sap)
 * - Supresión de centinelas -999999 en la tabla de límites PTS
 * - Fusión de muestras manuales (#/captura) al recargar chunks consolidados
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { es_dataset_obsoleto } from '../src/servicios_datos_services/data_cache_manager.js';
import {
  apply_record_filters,
  es_registro_liberado_sap,
  es_registro_liberado_core
} from '../src/componentes_components/filtros_filters/filter_toolbar_matcher.js';
import {
  es_limite_numerico_valido,
  build_limit_table_row_html
} from '../src/componentes_components/tablas_tables/brand_limits_table_template.js';
import { merge_consolidated_and_manual_records } from '../src/servicios_datos_services/data_consolidator.js';
import { calculate_rational_subgroups } from '../src/utilidades_utils/estadistica_spc/rational_subgroups.js';
import { build_xs_subgroups_table } from '../src/paginas_pages/tablero_dashboard/modal_analisis/home_modal_table_spc.js';

test('es_dataset_obsoleto: permite cargas futuras 2026 (>1570) y 2027 limpias (<5000)', () => {
  const muestras_2027_inicio = Array.from({ length: 12 }, (_, idx) => ({
    id: `FER_2027_${idx}`,
    categoria: 'CORONA',
    marca: 'CORONA',
    fecha: '2027-01-05'
  }));
  assert.equal(es_dataset_obsoleto('fermentaciones', muestras_2027_inicio), false);
  assert.equal(es_dataset_obsoleto('reposos', muestras_2027_inicio), false);
  assert.equal(es_dataset_obsoleto('integrado', muestras_2027_inicio), false);

  const muestras_2026_crecidas = Array.from({ length: 2400 }, (_, idx) => ({
    id: `FER_2026_${idx}`,
    categoria: 'CORONA',
    marca: 'CORONA',
    fecha: '2026-11-20'
  }));
  assert.equal(es_dataset_obsoleto('fermentaciones', muestras_2026_crecidas), false);
});

test('es_dataset_obsoleto: detecta datasets corruptos o masivamente duplicados', () => {
  const corrupto = [{ foo: 'bar' }];
  assert.equal(es_dataset_obsoleto('fermentaciones', corrupto), true);

  const duplicado = Array.from({ length: 30 }, () => ({
    id: 'DUP_SAME_ID',
    categoria: 'CORONA',
    fecha: '2026-01-01'
  }));
  assert.equal(es_dataset_obsoleto('fermentaciones', duplicado), true);
});

test('Filtro SAP_OK y CORE_OK: funciona en Fermentaciones (sap/core OK) e Integrado (n_sap)', () => {
  const muestras_integrado = [
    { id: '1', marca: 'CORONA', sap: 'MONITOREO', n_sap: '2042' },
    { id: '2', marca: 'CORONA', sap: 'VER PH', n_sap: '0' },
    { id: '3', marca: 'CORONA', sap: 'PARTICULAS', n_sap: '' },
    { id: '4', marca: 'CORONA', sap: 'OK', core: 'ok' }
  ];

  assert.equal(es_registro_liberado_sap(muestras_integrado[0]), true);
  assert.equal(es_registro_liberado_sap(muestras_integrado[1]), false);
  assert.equal(es_registro_liberado_sap(muestras_integrado[2]), false);
  assert.equal(es_registro_liberado_sap(muestras_integrado[3]), true);
  assert.equal(es_registro_liberado_core(muestras_integrado[3]), true);
  assert.equal(es_registro_liberado_core(muestras_integrado[0]), false);

  const filtrados_sap = apply_record_filters(muestras_integrado, { quality_status: 'SAP_OK' });
  assert.equal(filtrados_sap.length, 2);
  assert.deepEqual(filtrados_sap.map(r => r.id), ['1', '4']);
});

test('Tabla de límites PTS: jamás renderiza valores centinela -999999 ni 999999', () => {
  assert.equal(es_limite_numerico_valido(-999999), false);
  assert.equal(es_limite_numerico_valido(999999), false);
  assert.equal(es_limite_numerico_valido(null), false);
  assert.equal(es_limite_numerico_valido(3.9), true);

  const html_color = build_limit_table_row_html('color', 'CORONA', 'fermentaciones', {});
  assert.equal(html_color.includes('-999999'), false, 'No debe aparecer el centinela -999999 en el HTML');
  assert.equal(html_color.includes('999999'), false, 'No debe aparecer el centinela 999999 en el HTML');
});

test('merge_consolidated_and_manual_records: conserva capturas manuales al frente sin duplicar IDs', () => {
  const chunks = [
    { id: 'FER_1', ea: 2.1 },
    { id: 'FER_MANUAL_1', ea: 2.0 }
  ];
  const manuals = [
    { id: 'FER_MANUAL_1', ea: 2.05 },
    { id: 'FER_MANUAL_2', ea: 2.15 }
  ];
  const merged = merge_consolidated_and_manual_records(chunks, manuals);
  assert.equal(merged.length, 3);
  assert.deepEqual(merged.map(r => r.id), ['FER_MANUAL_1', 'FER_MANUAL_2', 'FER_1']);
  assert.equal(merged[0].ea, 2.05);
});

test('Carta X̄-S: calculate_rational_subgroups devuelve labels y la tabla expandida renderiza filas', () => {
  const sample_series = [4.1, 4.2, 4.3, 4.4, 4.0, 4.1, 4.2, 4.3, 4.2, 4.3, 4.1, 4.2];
  const subgroups = calculate_rational_subgroups(sample_series, 4);
  assert.equal(subgroups.labels.length, 3);
  const table_html = build_xs_subgroups_table({
    values: sample_series,
    mean: 4.2,
    std_dev: 0.1,
    unit: '°P',
    parameter_key: 'extracto_aparente'
  });
  assert.ok(table_html.includes('Sub 1 (L1-4)'));
  assert.ok(table_html.includes('Sub 3 (L9-12)'));
});
