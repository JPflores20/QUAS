/**
 * @file negative_values_regression.test.js
 * @description Pruebas unitarias y de integración frontend que verifican la preservación
 * íntegra de valores negativos (ej. -0.6) en importadores, extractor, SPC, tablas y gráficas.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { install_dom_harness } from './dom_test_helpers.js';
import { parsear_numero_seguro } from '../src/utilidades_utils/nucleo_core/numeric_parser.js';
import {
  evaluate_value_semaphorization,
  extract_header_limits
} from '../src/utilidades_utils/especificaciones_pts/quality_semaphorization.js';
import { calculate_mean, calculate_std_dev } from '../src/utilidades_utils/estadistica_spc/statistics_core.js';
import {
  calculate_moving_average,
  calculate_rational_subgroups
} from '../src/utilidades_utils/estadistica_spc/rational_subgroups.js';
import { inspeccionar_tipo_escala } from '../src/utilidades_utils/graficas_charts/chart_navigator_scales.js';
import { renderizar_celda_tabla } from '../src/componentes_components/tablas_tables/dynamic_table_cells.js';
import {
  extract_parameter_value,
  is_record_out_of_specification
} from '../src/componentes_components/filtros_filters/filter_toolbar_matcher.js';
import { extract_raw_value } from '../src/paginas_pages/tablero_dashboard/home_data_extractor.js';
import { recalculate_entry_formulas } from '../src/paginas_pages/captura_datos_entry/data_entry_calculator.js';
import { build_xs_subgroups_table } from '../src/paginas_pages/tablero_dashboard/modal_analisis/home_modal_table_spc.js';
import { calcular_metricas_completas } from '../src/paginas_pages/tablero_dashboard/home_stats_calculator.js';

test('parsear_numero_seguro evita truncar negativos localizados a cero', () => {
  for (const formato_negativo of [-0.6, '-0.6', '-0,6', '−0.6', '–0.6', '(0.6)', '- 0.6']) {
    assert.equal(parsear_numero_seguro(formato_negativo), -0.6);
  }
  assert.equal(Object.is(parsear_numero_seguro('-0,0'), 0), true);
  assert.equal(parsear_numero_seguro('sin dato'), null);
});

test('extract_raw_value conserva -0.6 en formatos variados y con respaldo ""', () => {
  assert.equal(extract_raw_value({ ea: '-0,6' }, 'extracto_aparente', 'Todas'), -0.6);
  assert.equal(extract_raw_value({ ea: '−0.6' }, 'extracto_aparente', 'Todas'), -0.6);
  assert.equal(extract_raw_value({ ea: '(0.6)' }, 'extracto_aparente', 'Todas'), -0.6);
  assert.equal(extract_raw_value({ ea: '- 0.6' }, 'extracto_aparente', 'Todas'), -0.6);
  assert.equal(extract_raw_value({ ea: '', extracto_aparente: -0.6 }, 'extracto_aparente', 'Todas'), -0.6);
});

test('SPC y media móvil excluyen nulls en lugar de sumarlos como 0 junto a -0.6', () => {
  assert.equal(calculate_mean([-0.6, null, -0.4]), -0.5);
  assert.ok(Math.abs(calculate_std_dev([-0.6, null, -0.4]) - Math.sqrt(0.02)) < 1e-9);
  assert.deepEqual(calculate_moving_average([-0.6, null, -0.4], 3), [-0.6, -0.6, -0.5]);
  assert.deepEqual(calculate_moving_average([null, null], 2), [null, null]);

  const subgrupos = calculate_rational_subgroups([-0.6, null, -0.4, -0.5], 4);
  assert.deepEqual(subgrupos.means, [-0.5]);
  assert.equal(subgrupos.overall_mean, -0.5);
  assert.ok(subgrupos.lcl_x < -0.5);
});

test('inspeccionar_tipo_escala no confunde dispersión bivariada con X negativo como Q-Q', () => {
  const escala_scatter = inspeccionar_tipo_escala({
    data: {
      datasets: [{
        label: 'Muestras Observadas',
        data: [{ x: -0.7, y: 3.95 }, { x: -0.6, y: 4.0 }, { x: -0.5, y: 4.05 }]
      }]
    }
  }, 3);
  assert.equal(escala_scatter.es_dispersion_probabilidad, false);
  assert.equal(escala_scatter.es_dispersion_bivariada, true);

  const escala_qq = inspeccionar_tipo_escala({
    data: {
      datasets: [
        { type: 'line', label: 'Ajuste Normal (R² = 0.99)', data: [{ x: -3.5, y: -1 }, { x: 3.5, y: 0 }] },
        { label: 'Cuantiles Muestrales', data: [{ x: -1.1, y: -0.7 }, { x: 1.1, y: -0.5 }] }
      ]
    }
  }, 2);
  assert.equal(escala_qq.es_dispersion_probabilidad, true);
  assert.equal(escala_qq.es_dispersion_bivariada, false);
});

test('Semáforos, filtros, captura en vivo, límites, estadísticas y tabla X-S manejan -0.6 sin volverlo 0', () => {
  assert.equal(extract_header_limits('EA (−0.80 a −0.20)').min, -0.8);
  assert.equal(extract_header_limits('EA (−0.80 a −0.20)').max, -0.2);

  const sem_neg = evaluate_value_semaphorization('−0.6', { min: -0.8, target: -0.3, max: -0.2, unit: '°P' });
  assert.equal(sem_neg.status, 'green');
  assert.equal(extract_parameter_value({ ea: '-0,6' }, 'ea'), -0.6);
  assert.equal(is_record_out_of_specification({ marca: 'CORONA', ea: '-0,6' }), true);
  assert.equal(is_record_out_of_specification({ marca: 'MICHELOB ULTRA', ea: '(0.6)' }), false);

  const celda = renderizar_celda_tabla({ ea: '−0.6', marca: 'MICHELOB ULTRA' }, { key: 'ea', label: 'EA' }, null);
  assert.ok(celda.includes('-0.60'));

  const inputs = { color: { value: '' }, alcohol_peso: { value: '' }, alcohol_volumen: { value: '' }, abs_430: { value: '' }, extracto: { value: '-0,6' }, emo: { value: '15,8' } };
  const displays = {
    live_er_value: { textContent: '' },
    live_rdf_value: { textContent: '' },
    live_rdf_bar: { style: { width: '' } },
    live_rdf_status: { style: { display: '' }, textContent: '', className: '' }
  };
  recalculate_entry_formulas(inputs, displays);
  assert.equal(displays.live_er_value.textContent, '2.37 °P');

  inputs.emo.value = '2,0';
  recalculate_entry_formulas(inputs, displays);
  assert.equal(displays.live_er_value.textContent, '-0.13 °P');

  const metricas = calcular_metricas_completas([{ value: -0.6 }, { value: -0.6 }], { min: -0.8, target: -0.3, max: -0.2 });
  assert.equal(metricas.mean, -0.6);
  assert.equal(metricas.min, -0.6);
  assert.equal(metricas.max, -0.6);

  const html_xs = build_xs_subgroups_table({
    proceso: 'fermentaciones', parameter_key: 'extracto_aparente', unit: '°P',
    values: [-0.6, -0.5, -0.7, -0.6], mean: -0.6, std_dev: 0.08
  });
  assert.ok(html_xs.includes('-0.600'));
});

test('Excel import y compute_home_dataset conservan -0.6 con harness DOM inicializado antes del módulo', async () => {
  const { doc, cleanup } = install_dom_harness();
  const prev_window = globalThis.window;
  globalThis.localStorage.setItem('quas_cache_version', 'v25.0_cloud_strict_purge');
  globalThis.window = globalThis;
  globalThis.dispatchEvent = globalThis.dispatchEvent || (() => true);
  globalThis.CustomEvent = globalThis.CustomEvent || class {
    constructor(tipo, opciones) {
      this.type = tipo;
      this.detail = opciones?.detail;
    }
  };
  for (const [id_campo, valor_campo] of [
    ['filter_proceso', 'fermentaciones'], ['filter_marca', 'M.ULTRA'], ['filter_etapa', 'Todas'],
    ['filter_kpi', 'Todos'], ['filter_turno', 'Todas'], ['filter_fecha_desde', ''],
    ['filter_fecha_hasta', ''], ['filter_sap_status', 'Todos'], ['filter_responsable', 'Todos']
  ]) {
    const campo = doc.createElement('select');
    campo.id = id_campo;
    campo.value = valor_campo;
    doc.body.children.push(campo);
  }
  try {
    const { init_indexeddb_storage } = await import('../src/servicios_datos_services/data_cache_manager.js');
    await init_indexeddb_storage();

    const { parse_excel_workbook } = await import('../src/componentes_components/importador_excel/excel_import_parser.js');
    const libro_ferm = XLSX.utils.book_new();
    const hoja_ferm = XLSX.utils.aoa_to_sheet([
      ['FECHA', 'TANQUE', 'TURNO', 'MARCA', 'EA', 'ER'],
      ['2026-11-20', '10', '1', 'M.ULTRA', '-0,6', '−0.2'],
      ['2026-11-21', '11', '2', 'M.ULTRA', '(0.6)', '- 0.2']
    ]);
    XLSX.utils.book_append_sheet(libro_ferm, hoja_ferm, 'M.ULTRA');
    const resultado_ferm = parse_excel_workbook(libro_ferm, 'fermentaciones');
    assert.deepEqual(resultado_ferm.new_records.map((fila) => fila.ea), [-0.6, -0.6]);

    const libro_mostos = XLSX.utils.book_new();
    const hoja_mostos = XLSX.utils.aoa_to_sheet([
      ['FECHA', 'LINEA', 'COCTO', 'TCC', 'MARCA', 'pH', 'EMO', 'COLOR', 'FR', 'RDF', 'SG'],
      ['2026-11-20', '1', '1001', '101', 'M.ULTRA', 5.2, 15.8, 3.2, '−0.6', 87, 11.5],
      ['2026-11-21', '1', '1002', '101', 'M.ULTRA', 5.2, 15.8, 3.2, '(0.6)', 87, 11.5]
    ]);
    XLSX.utils.book_append_sheet(libro_mostos, hoja_mostos, 'RESULTADOS');
    const resultado_mostos = parse_excel_workbook(libro_mostos, 'mostos');
    assert.deepEqual(resultado_mostos.new_records.map((fila) => fila.fr), [-0.6, -0.6]);

    globalThis.__quas_runtime_data = {
      fermentaciones: [
        { id: 'U1', fecha: '2026-11-20', tanque: '10', turno: 1, marca: 'MICHELOB ULTRA', proceso: 'fermentaciones', ea: '-0,6' },
        { id: 'U2', fecha: '2026-11-21', tanque: '11', turno: 2, marca: 'MICHELOB ULTRA', proceso: 'fermentaciones', ea: '−0.6' }
      ],
      reposos: [], integrado: [], mostos: []
    };
    const { compute_home_dataset } = await import('../src/paginas_pages/tablero_dashboard/home_data_computer.js');
    const resultado_ds = compute_home_dataset({ active_indicator_keys: ['extracto_aparente'] });
    assert.deepEqual(resultado_ds.sample_values, [-0.6, -0.6]);
    assert.equal(resultado_ds.stats.mean, -0.6);
  } finally {
    delete globalThis.__quas_runtime_data;
    if (prev_window === undefined) delete globalThis.window;
    else globalThis.window = prev_window;
    cleanup();
  }
});
