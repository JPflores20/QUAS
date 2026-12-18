/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * modal_charts_audit.test.js
 * Auditoría integral de las 12 ventanas modales del Dashboard: pestañas,
 * inspector lateral compartido X̄–S, navegador sincronizado, Histograma, Q-Q,
 * Dispersión, Regresión, Box Plots y Tablas de Datos.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { attach_horizontal_chart_navigator } from '../src/utilidades_utils/graficas_charts/chart_navigator.js';
import { apply_modal_view_dom_state } from '../src/paginas_pages/tablero_dashboard/modal_analisis/home_modal_dom_helpers.js';
import { build_modal_table_html } from '../src/paginas_pages/tablero_dashboard/modal_analisis/home_modal_tables.js';
import { configurar_inspector_lateral_xs, render_xs_inspector_card } from '../src/utilidades_utils/graficas_charts/chart_control_inspector.js';
import { configurar_inspector_lateral_histograma, configurar_inspector_lateral_dispersion, render_histogram_inspector_card } from '../src/utilidades_utils/graficas_charts/chart_generic_inspector.js';
import { construir_datasets_carta_x } from '../src/utilidades_utils/graficas_charts/chart_control_datasets.js';
import { build_inspector_detail_drawer_html } from '../src/utilidades_utils/graficas_charts/chart_inspector_detail_drawer.js';
import { generar_tarjeta_inspector_box } from '../src/utilidades_utils/graficas_charts/chart_box_inspector.js';

function crear_elemento_mock(tag = 'div', id = '') {
  const clases = new Set();
  const hijos = [];
  const el = {
    tagName: tag.toUpperCase(), id, style: {}, dataset: {}, innerHTML: '', textContent: '', value: '', disabled: false, children: hijos,
    get childElementCount() { return this.innerHTML ? 1 : hijos.length; },
    classList: { add: (c) => clases.add(c), remove: (c) => clases.delete(c), toggle: (c, f) => (f ? clases.add(c) : clases.delete(c)), contains: (c) => clases.has(c) },
    appendChild: (child) => { hijos.push(child); return child; },
    addEventListener: () => {},
    querySelector: (sel) => el._map?.[sel] || null,
    querySelectorAll: (sel) => el._all?.[sel] || [],
    closest: (sel) => el._closest?.[sel] || null
  };
  return el;
}

function crear_chart_mock(labels = []) {
  return {
    data: { labels, datasets: [{ label: 'Serie', data: labels.map((_, i) => i + 1) }] },
    options: { scales: { x: { ticks: {} } }, plugins: { zoom: { pan: {}, zoom: {} } } },
    scales: { x: { min: 0, max: Math.min(24, Math.max(0, labels.length - 1)) } },
    canvas: crear_elemento_mock('canvas'), update: () => {}, resize: () => {}, resetZoom: () => {}
  };
}

test('Modal pestañas: alterna Gráfica/Tabla/Inspección y oculta Inspección en Matriz y Resumen', () => {
  const nodos = {
    btn_modal_tab_chart: crear_elemento_mock('button', 'btn_modal_tab_chart'),
    btn_modal_tab_table: crear_elemento_mock('button', 'btn_modal_tab_table'),
    btn_modal_tab_inspect: crear_elemento_mock('button', 'btn_modal_tab_inspect'),
    modal_view_chart_pane: crear_elemento_mock('div', 'modal_view_chart_pane'),
    modal_view_table_pane: crear_elemento_mock('div', 'modal_view_table_pane'),
    modal_side_inspector: crear_elemento_mock('div', 'modal_side_inspector'),
    modal_detail_drawer: crear_elemento_mock('aside', 'modal_detail_drawer'),
    modal_hnav_box: crear_elemento_mock('div', 'modal_hnav_box')
  };
  nodos.modal_hnav_box.innerHTML = '<div>nav</div>';
  globalThis.document = { getElementById: (id) => nodos[id] || null };

  const chart_mock = crear_chart_mock(['A', 'B']);
  let refrescos = 0;
  chart_mock._quas_refresh_inspector = () => { refrescos += 1; };

  assert.strictEqual(apply_modal_view_dom_state('table', [chart_mock], { inspect_enabled: true }), false);
  assert.strictEqual(nodos.modal_view_chart_pane.style.display, 'none');
  assert.strictEqual(nodos.modal_view_table_pane.style.display, 'flex');
  assert.strictEqual(nodos.modal_hnav_box.style.display, 'none');

  assert.strictEqual(apply_modal_view_dom_state('inspect', [chart_mock], { inspect_enabled: true }), true);
  assert.strictEqual(nodos.modal_side_inspector.style.display, 'flex');
  assert.strictEqual(refrescos, 1);

  assert.strictEqual(apply_modal_view_dom_state('inspect', [], { inspect_enabled: false }), false);
  assert.strictEqual(nodos.btn_modal_tab_inspect.style.display, 'none');
  assert.strictEqual(nodos.btn_modal_tab_chart.classList.contains('active'), true);
  delete globalThis.document;
});

test('Navegador horizontal sincronizado: mueve Carta X̄ y Carta S exactamente al mismo rango', () => {
  const labels = Array.from({ length: 60 }, (_, i) => `Sub ${i + 1}`);
  const chart_x = crear_chart_mock(labels);
  const chart_s = crear_chart_mock(labels);
  const nav_box = crear_elemento_mock('div', 'modal_hnav_box');
  nav_box._map = {
    '.hnav_slider': crear_elemento_mock('input'),
    '.hnav_status': crear_elemento_mock('span'),
    '.hnav_prev': crear_elemento_mock('button'),
    '.hnav_next': crear_elemento_mock('button')
  };
  nav_box._all = { '.hnav_pill': [] };

  const nav = attach_horizontal_chart_navigator(nav_box, chart_x, labels.length, {
    default_window: 25, unit: 'Subgrupos', peer_charts: [chart_s]
  });

  assert.strictEqual(chart_x.options.scales.x.min, 0);
  assert.strictEqual(chart_x.options.scales.x.max, 24);
  assert.strictEqual(chart_s.options.scales.x.min, 0);
  assert.strictEqual(chart_s.options.scales.x.max, 24);

  nav.update_chart_range(12, 25);
  assert.strictEqual(chart_x.options.scales.x.min, 12);
  assert.strictEqual(chart_x.options.scales.x.max, 36);
  assert.strictEqual(chart_s.options.scales.x.min, 12);
  assert.strictEqual(chart_s.options.scales.x.max, 36);
});

test('Cartas X̄–S, Histograma, Dispersión y Box Multimarca: fijado inmediato y plantillas de detalle', () => {
  const c_x = crear_elemento_mock('canvas');
  const c_s = crear_elemento_mock('canvas');
  const chart_x = crear_chart_mock(['Sub 1 (L1-4)', 'Sub 2 (L5-8)']);
  const chart_s = crear_chart_mock(['Sub 1 (L1-4)', 'Sub 2 (L5-8)']);
  const ctx_xs = {
    etiquetas_subgrupos: ['Sub 1 (L1-4)', 'Sub 2 (L5-8)'],
    valores_promedio: [5.21, 5.48], valores_desviacion: [0.04, 0.22],
    media_global: 5.25, desviacion_media: 0.08,
    limite_superior_control_x: 5.38, limite_inferior_control_x: 5.12,
    limite_superior_control_s: 0.18, limite_inferior_control_s: 0,
    unidad_medida: 'pH',
    muestras_subgrupos: [[], [{ valor: 5.48, registro: { tcc: '135', cocto: '8738', marca: 'Corona', fecha: '2026-11-30' } }]]
  };
  configurar_inspector_lateral_xs(chart_x, chart_s, c_x, c_s, ctx_xs);

  chart_s._quas_toggle_pin({ index: 1 });
  assert.strictEqual(chart_x._quas_pinned_points.size, 1);
  assert.strictEqual(chart_s._quas_pinned_points.size, 1);
  assert.ok(render_xs_inspector_card(1, true, ctx_xs).includes('Sub 2 (L5-8)'));

  const drawer_sub = build_inspector_detail_drawer_html({
    type: 'subgroup_xs', sub_idx: 1, label: 'Sub 2 (L5-8)', mean_val: 5.48, s_val: 0.22,
    lsc_x: 5.38, lic_x: 5.12, cl_x: 5.25, lsc_s: 0.18, lic_s: 0, cl_s: 0.08, unit: 'pH',
    samples: ctx_xs.muestras_subgrupos[1]
  });
  assert.ok(drawer_sub.includes('TCC 135'));
  assert.ok(drawer_sub.includes('#8738 (2026)'));

  const hist_chart = crear_chart_mock(['5.10', '5.20']);
  const ctx_hist = {
    min_bound: 5.05, bin_width: 0.1, bin_frequencies: [0, 12], gaussian_density_curve: [1.1, 10.5],
    bin_centers: [5.1, 5.2], sample_count: 12, lower_limit: 5.0, upper_limit: 5.4, unit: 'pH'
  };
  configurar_inspector_lateral_histograma(hist_chart, c_x, ctx_hist);
  hist_chart._quas_toggle_pin({ index: 0 });
  assert.strictEqual(hist_chart._quas_pinned_points.size, 1);
  assert.ok(render_histogram_inspector_card(0, true, ctx_hist).includes('0 muestras'));

  const scatter_chart = crear_chart_mock([]);
  scatter_chart.data.datasets = [{ data: [{ x: 1, y: 5.25, tk: '135', id: 'Cocto #8738' }] }];
  configurar_inspector_lateral_dispersion(scatter_chart, c_x, { x_label: 'Lote', y_label: 'pH', unit: 'pH' });
  scatter_chart._quas_toggle_pin({ datasetIndex: 0, index: 0 });
  assert.strictEqual(scatter_chart._quas_pinned_points.size, 1);

  const card_brand = generar_tarjeta_inspector_box(0, true, {
    etiquetas_grupos: ['Corona', 'Michelob Ultra'],
    estadisticas_cajas: [{ n: 5, min: 4.1, q1: 4.2, median: 4.3, mean: 4.3, q3: 4.4, max: 4.5, iqr: 0.2 }],
    tiene_limites: false, limite_inferior: null, limite_superior: null,
    limits_by_group: [{ min: 3.85, max: 4.35 }], unidad_medida: '°P'
  });
  assert.ok(card_brand.includes('3.85 — 4.35 °P'));
  assert.ok(card_brand.includes('Fuera de Especificación'));
});

test('Tablas dedicadas del modal (Correlaciones, Equipos Mostos, Regresión) y datasets X̄ sin límites', () => {
  const ds_x = construir_datasets_carta_x({
    valores_promedio: [5.2], colores_puntos_x: ['#1E88E5'], radios_puntos_x: [4],
    limites_especificacion: { min: null, max: null },
    limite_superior_control_x: 5.4, limite_inferior_control_x: 5.0, media_global: 5.2, cantidad_subgrupos: 1
  });
  assert.strictEqual(ds_x.length, 4);

  const params_mostos = {
    proceso: 'mostos', parameter_key: 'ph', unit: 'pH',
    values: [5.12, 5.25, 5.31, 5.19], labels: ['TCC 135', 'TCC 114', 'TCC 135', 'TCC 114'],
    limits: { min: 5.0, max: 5.4 }, mean: 5.2175, std_dev: 0.08,
    raw_records: [
      { tcc: '135', cocto: '8738', ph: 5.12, emo: 17.87, color: 5.3, marca: 'Corona' },
      { tcc: '114', cocto: '8737', ph: 5.25, emo: 17.89, color: 5.6, marca: 'Corona' },
      { tcc: '135', cocto: '8736', ph: 5.31, emo: 17.86, color: 5.51, marca: 'Corona' },
      { tcc: '114', cocto: '8735', ph: 5.19, emo: 18.01, color: 5.52, marca: 'Corona' }
    ]
  };

  const html_corr = build_modal_table_html('correlation_matrix_container', params_mostos);
  assert.ok(html_corr.includes('Pares de Correlación de Pearson'));
  assert.ok(html_corr.includes('Coeficiente r'));

  const html_eq = build_modal_table_html('chart_box_equipment', params_mostos);
  assert.ok(html_eq.includes('TCC 114') && html_eq.includes('TCC 135'));

  const html_reg = build_modal_table_html('chart_regression', params_mostos);
  assert.ok(html_reg.includes('X: Lote Consecutivo'));
  assert.ok(html_reg.includes('TCC 135 · #8738'));
});
