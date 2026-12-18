/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * drawer_drilldown_interactive.test.js
 * En esta parte validé el despliegue interactivo multi-selección de muestras y
 * coctos en el panel derecho (X̄–S, Histograma, Box Plots y Tendencia).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { formatear_etiqueta_muestra, render_selectable_samples_grid_html, render_selectable_coctos_block_html } from '../src/utilidades_utils/graficas_charts/chart_inspector_drawer_interactive.js';
import { build_inspector_detail_drawer_html } from '../src/utilidades_utils/graficas_charts/chart_inspector_detail_drawer.js';
import { render_cocto_full_card_html, render_sample_drilldown_card_html } from '../src/utilidades_utils/graficas_charts/chart_inspector_record_cards.js';
import { calcular_limites_eje_y_box } from '../src/utilidades_utils/graficas_charts/chart_box_stats.js';
import { attach_horizontal_chart_navigator } from '../src/utilidades_utils/graficas_charts/chart_navigator.js';
import { resolve_table_row_inspection } from '../src/paginas_pages/tablero_dashboard/modal_analisis/home_modal_table_inspector_data.js';
import { build_bivariate_regression_table } from '../src/paginas_pages/tablero_dashboard/modal_analisis/home_modal_table_spc.js';

const LLENADO_107 = {
  proceso: 'mostos', es_llenado_tcc: true, tcc: '107', tanque: '107', marca: 'Corona',
  linea: '3, 4', fecha: '2026-07-09', fecha_rango: '2026-07-09',
  cocto: '#4966, #4968, #4970', total_coctos: 3, ph: 5.03, emo: 17.85, color: 5.55,
  coctos_detalle: [
    { cocto: '#4966', linea: '3', marca: 'Corona', fecha: '2026-07-09', ph: 5.02, emo: 17.82, color: 5.50, color_ebc: 10.84, vol_mosto: 1520, sg: 11.2000 },
    { cocto: '4968', linea: '4', marca: 'Corona', fecha: '2026-07-09', ph: 5.04, emo: 17.88, color: 5.60, fr: 4.10, rdf: 63.0 }
  ]
};

test('Etiquetas de muestras y coctos: jamás duplican ## y muestran badge de coctos en llenados', () => {
  const info_llen = formatear_etiqueta_muestra(LLENADO_107);
  assert.strictEqual(info_llen.titulo, 'TCC 107');
  assert.strictEqual(info_llen.pill, '3 coctos');
  assert.ok(!info_llen.titulo.includes('##'));

  const info_cocto = formatear_etiqueta_muestra({ cocto: '##4966', tcc: '107', linea: '3', fecha: '2026-07-09', marca: 'Corona' });
  assert.strictEqual(info_cocto.titulo, '#4966 (2026)');
  assert.strictEqual(info_cocto.pill, 'L3');
});

test('Panel derecho X̄–S, Histograma y Box Plot: genera recuadros seleccionables con acciones Todas/Limpiar', () => {
  const html_xs = build_inspector_detail_drawer_html({
    type: 'subgroup_xs', sub_idx: 13, label: 'Sub 14 (L53-56)', mean_val: 5.117, s_val: 0.076,
    lsc_x: 5.305, lic_x: 5.137, cl_x: 5.221, lsc_s: 0.116, lic_s: 0, cl_s: 0.051, unit: 'pH', proceso: 'mostos',
    samples: [{ valor: 5.03, registro: LLENADO_107 }, { valor: 5.21, registro: { tcc: '71', cocto: '4976', linea: '4', marca: 'Barrilito', fecha: '2026-07-09' } }]
  });
  assert.ok(html_xs.includes('detail_spc_kpi_pair'));
  assert.ok(html_xs.includes('detail_sample_chip_btn'));
  assert.ok(html_xs.includes('TCC 107') && html_xs.includes('3 coctos'));
  assert.ok(!html_xs.includes('##'));
  assert.ok(html_xs.includes('data-select-all-samples'));

  const html_hist = build_inspector_detail_drawer_html({
    type: 'histogram_bin', bin_idx: 2, range_from: '5.000', range_to: '5.100', count: 1, relative_pct: '25.0',
    gaussian: '1.20', lower_limit: 5.0, upper_limit: 5.4, is_out: false, unit: 'pH', proceso: 'mostos',
    samples: [{ valor: 5.03, registro: LLENADO_107 }]
  });
  assert.ok(html_hist.includes('Muestras en esta Clase') && html_hist.includes('TCC 107'));

  const html_box = build_inspector_detail_drawer_html({
    type: 'box_group', label: 'Corona', stats: { n: 1, min: 5.03, q1: 5.03, median: 5.03, mean: 5.03, q3: 5.03, max: 5.03, iqr: 0 },
    unit: 'pH', lower_limit: 5.0, upper_limit: 5.4, proceso: 'mostos',
    samples: [{ valor: 5.03, registro: LLENADO_107 }]
  });
  assert.ok(html_box.includes('Muestras de Corona') && html_box.includes('detail_sample_chip_btn'));
});

test('Drill-down de coctos y muestras: despliega parámetros completos (con extras y sin SG) y soporte anidado', () => {
  const bloque_coctos = render_selectable_coctos_block_html(LLENADO_107, 'sub_test', [0]);
  assert.ok(bloque_coctos.includes('#4966 (2026)') && bloque_coctos.includes('#4968 (2026)'));
  assert.ok(bloque_coctos.includes('data-select-all-coctos="sub_test"'));

  const ficha_cocto = render_cocto_full_card_html(LLENADO_107.coctos_detalle[0], LLENADO_107, 0, 'sub_test', 'card_c0');
  assert.ok(ficha_cocto.includes('#4966 (2026)') && ficha_cocto.includes('10.840 EBC') && ficha_cocto.includes('1520.000 hl'));
  assert.ok(!ficha_cocto.includes('11.2000 SG'));

  const ficha_muestra = render_sample_drilldown_card_html(LLENADO_107, 'mostos', 'sub_13', 0, 'card_s0', bloque_coctos, 5.03, 'pH');
  assert.ok(ficha_muestra.includes('detail_nested_coctos_wrap') && ficha_muestra.includes('TCC 107'));

  const grid_grande = render_selectable_samples_grid_html(
    Array.from({ length: 15 }, (_, i) => ({ valor: 5.1 + i * 0.01, registro: { tanque: String(i + 1), marca: 'Corona' } })),
    'box_corona', 'pH', 'Muestras de Corona'
  );
  assert.ok(grid_grande.includes('detail_samples_search'));
});

test('Box Plot límites Y y navegador sin recursión Proxy en Chart.js v4', () => {
  const lim_ph = calcular_limites_eje_y_box(
    [{ n: 10, min: 5.05, q1: 5.15, median: 5.22, mean: 5.21, q3: 5.28, max: 5.36 }],
    true, 5.0, 5.4
  );
  assert.ok(lim_ph.min > 4.8 && lim_ph.max < 5.6, `Rango pH debe estar ajustado sin forzar 0: ${JSON.stringify(lim_ph)}`);

  const raw_zoom = { pan: { enabled: true }, zoom: { mode: 'x' } };
  const proxy_zoom = new Proxy(raw_zoom, {
    set() { throw new RangeError('Proxy trap no debe reescribirse si existe config.options'); }
  });
  const nav_box = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  const chart_con_proxy = {
    data: { labels: Array.from({ length: 40 }, (_, i) => `Sub ${i + 1}`), datasets: [{ data: Array(40).fill(5.2) }] },
    config: { options: { plugins: { zoom: raw_zoom } } },
    options: { scales: { x: { ticks: {} } }, plugins: { zoom: proxy_zoom } },
    scales: { x: { min: 0, max: 24 } },
    canvas: { addEventListener: () => {} },
    update: () => {},
    resetZoom: () => {}
  };
  const nav = attach_horizontal_chart_navigator(nav_box, chart_con_proxy, 40, { default_window: 25, unit: 'Subgrupos' });
  assert.ok(nav && typeof nav.update_chart_range === 'function');
  assert.strictEqual(typeof raw_zoom.pan.onPan, 'function');
});

test('Tabla de Datos interactiva: resuelve inspección y detalle en las 12 gráficas sin doble ##', () => {
  const registros = [
    LLENADO_107,
    { proceso: 'mostos', tcc: '71', tanque: '71', cocto: '#4976', linea: '4', marca: 'Barrilito', fecha: '2026-07-09', ph: 5.21, emo: 16.5, color: 5.2 },
    { proceso: 'mostos', tcc: '114', tanque: '114', cocto: '4980', linea: '1', marca: 'Corona', fecha: '2026-07-10', ph: 5.18, emo: 17.9, color: 5.5 },
    { proceso: 'mostos', tcc: '135', tanque: '135', cocto: '4985', linea: '2', marca: 'Corona', fecha: '2026-07-10', ph: 5.25, emo: 17.8, color: 5.4 }
  ];
  const params = {
    proceso: 'mostos', parameter_key: 'ph', unit: 'pH', is_tank_filtered: true,
    values: [5.03, 5.21, 5.18, 5.25], labels: ['TCC 107', 'TCC 71', 'TCC 114', 'TCC 135'],
    limits: { min: 5.0, max: 5.4, target: 5.2 }, mean: 5.1675, std_dev: 0.09, raw_records: registros
  };

  const reg_html = build_bivariate_regression_table(params);
  assert.ok(!reg_html.includes('##'), 'Tabla de Regresión jamás debe mostrar doble ##');

  const objetivos = [
    'chart_trend', 'chart_xs_double', 'chart_histogram', 'chart_normal_prob',
    'chart_regression', 'chart_scatter', 'chart_box_equipment',
    'chart_box_responsible', 'chart_box_brand', 'correlation_matrix_container', 'card_stats_summary'
  ];
  const fake_tr = { querySelectorAll: () => [{ textContent: 'Capacidad' }, { textContent: 'Cpk' }, { textContent: '1.42' }, { textContent: 'Índice' }, { textContent: 'CAPAZ' }] };
  objetivos.forEach(t_id => {
    const res = resolve_table_row_inspection(t_id, 0, params, fake_tr);
    assert.ok(res && res.title && res.rows.length > 0 && res.detail_payload, `Debe resolver inspección en tabla ${t_id}`);
  });
});
