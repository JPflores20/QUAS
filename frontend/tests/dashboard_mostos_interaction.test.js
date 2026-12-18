/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * dashboard_mostos_interaction.test.js
 * En esta parte agregué pruebas unitarias para el flujo interactivo del Dashboard Mostos:
 * aislamiento estricto por tanque TCC, modo Por Tanque vs Por Coctos desenvueltos,
 * tooltip con Fecha + Especificaciones PTS por indicador (1 o todos) y KPIs Mostos.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { set_mostos_dashboard_mode, reset_mostos_dashboard_filters, toggle_mostos_cocto, transformar_registros_mostos_dashboard, extraer_tccs_individuales, listar_tccs_individuales_ordenados, obtener_cocto_uid, formatear_cocto_anio } from '../src/paginas_pages/tablero_dashboard/home_mostos_controller.js';
import { build_trend_tooltip_data } from '../src/utilidades_utils/graficas_charts/chart_trend_tooltip.js';
import { render_trend_inspector_card } from '../src/utilidades_utils/graficas_charts/chart_trend_inspector.js';
import { build_inspector_detail_drawer_html } from '../src/utilidades_utils/graficas_charts/chart_inspector_detail_drawer.js';
import { calcular_paso_navegacion_proporcional } from '../src/utilidades_utils/graficas_charts/chart_navigator.js';
import { get_bivariate_presets_for_process, build_smart_operational_advice } from '../src/componentes_components/panel_vue/actions_panel_diagnostics.js';
import { calcular_metricas_completas } from '../src/paginas_pages/tablero_dashboard/home_stats_calculator.js';
import { ordenar_registros_tabla_inteligente } from '../src/componentes_components/tablas_tables/dynamic_table_state.js';
import { agrupar_mostos_por_tcc } from '../src/componentes_components/tablas_tables/mostos_tcc_panel.js';
import { get_accepted_brand_names } from '../src/servicios_datos_services/data_brand_aliases.js';
import { get_brand_specifications_master, evaluate_value_semaphorization } from '../src/utilidades_utils/especificaciones_pts/quality_semaphorization.js';

const FILAS_DEMO = [
  { proceso: 'mostos', fecha: '2026-11-27', tcc: '138', tanque: '138', cocto: '8662', linea: '4', marca: 'Corona', ph: 5.23, emo: 17.80, color: 5.70, sg: 11.8200, fr: 4.20, rdf: 59.30 },
  { proceso: 'mostos', fecha: '2026-11-27', tcc: '138', tanque: '138', cocto: '8663', linea: '1', marca: 'Corona', ph: 5.24, emo: 17.79, color: 6.08, sg: 11.8397, fr: 4.20, rdf: 59.30 },
  { proceso: 'mostos', fecha: '2026-11-29', tcc: '65', tanque: '65', cocto: '8722', linea: '4', marca: 'Michelob Ultra', ph: 5.30, emo: 15.92, color: 4.44, sg: 8.7468, fr: null, rdf: null }
];

test('Dashboard Mostos: seleccionar TCC 138 muestra solo TCC 138 en Llenados y desenvuelve sus 2 coctos en modo Coctos', () => {
  reset_mostos_dashboard_filters();
  const filtro_tcc_138 = { is_filtering_obs: true, active_obs_set: new Set(['Tanque 138']) };

  set_mostos_dashboard_mode('llenados');
  const modo_tanque = transformar_registros_mostos_dashboard(FILAS_DEMO, filtro_tcc_138);
  assert.strictEqual(modo_tanque.registros_grafica.length, 1);
  assert.strictEqual(modo_tanque.registros_grafica[0].tcc, '138');
  assert.strictEqual(modo_tanque.registros_grafica[0].es_llenado_tcc, true);

  set_mostos_dashboard_mode('coctos');
  const modo_coctos = transformar_registros_mostos_dashboard(FILAS_DEMO, filtro_tcc_138);
  assert.strictEqual(modo_coctos.registros_grafica.length, 2);
  assert.deepStrictEqual(modo_coctos.registros_grafica.map(r => r.cocto), ['8662', '8663']);
  reset_mostos_dashboard_filters();
});

test('Tooltip Tendencia: con 1 indicador (pH) muestra Fecha + Especificación PTS real (5.00–5.40)', () => {
  const tip = build_trend_tooltip_data({
    tooltip_model: { dataPoints: [{ dataIndex: 0 }] }, values: [5.23], records: [FILAS_DEMO[0]],
    labels: ['TCC-138 · #8662'], has_multi: false, multi_indicators: [], parameter_key: 'ph',
    has_lower_limit: true, has_upper_limit: true, lower_limit: 5.0, upper_limit: 5.4,
    has_target: true, target: 5.2, moving_averages: [5.23], std_dev: 0.05, mean: 5.23, unit: 'pH',
    is_dual: false, proceso: 'mostos'
  });
  const texto = tip.rows.map(r => `${r.label} ${r.val}`).join(' | ');
  assert.ok(texto.includes('2026-11-27'), 'Debe incluir la fecha del cocto');
  assert.ok(texto.includes('5.00–5.40'), 'Debe incluir el rango de especificación pH de Corona Mostos');
  assert.ok(texto.includes('🟢'), 'Debe marcar pH 5.23 como conforme');
});

test('Tooltip Tendencia: con TODOS los 5 indicadores Mostos (sin SG) muestra fecha y especificaciones', () => {
  const rec = FILAS_DEMO[1];
  const todos_5 = [
    { key: 'ph', label: 'pH Mosto Frío', unit: 'pH', color: '#10B981', values: [rec.ph] },
    { key: 'emo', label: 'E.M.O (°P)', unit: '°P', color: '#FB923C', values: [rec.emo] },
    { key: 'color', label: 'Color Mosto Frío (SRM)', unit: '°ASBC', color: '#F59E0B', values: [rec.color] },
    { key: 'fr', label: 'FR (°P)', unit: '°P', color: '#EAB308', values: [rec.fr] },
    { key: 'rdf', label: 'Atenuación Real (RDF %)', unit: '%', color: '#06B6D4', values: [rec.rdf] }
  ];
  const tip = build_trend_tooltip_data({
    tooltip_model: { dataPoints: [{ dataIndex: 0 }] }, values: [rec.ph], records: [rec],
    labels: ['TCC-138 · #8663'], has_multi: true, multi_indicators: todos_5, parameter_key: 'ph',
    has_lower_limit: true, has_upper_limit: true, lower_limit: 5.0, upper_limit: 5.4,
    has_target: true, target: 5.2, moving_averages: [rec.ph], std_dev: 0.05, mean: rec.ph, unit: 'pH',
    is_dual: false, proceso: 'mostos'
  });
  const texto = tip.rows.map(r => `${r.label} ${r.val}`).join(' | ');
  assert.ok(texto.includes('2026-11-27') && texto.includes('5.00–5.40') && texto.includes('🟢') && texto.includes('17.75–18.25'));
  assert.ok(texto.includes('6.080') && texto.includes('🔴') && texto.includes('3.85–4.35') && texto.includes('62.00–64.00'));
});

test('KPIs Mostos con Marca = Todas: evalúa con especificaciones reales de Mostos (pH 5.0–5.4, nunca Fermentaciones)', () => {
  const registros = FILAS_DEMO.map(r => ({ value: r.ph, raw_record: r }));
  const lims = { min: 5.0, target: 5.2, max: 5.4 };
  const stats = calcular_metricas_completas(registros, lims, {}, 'Todas', false, 'ph', lims, {}, 'mostos');
  assert.strictEqual(stats.out_of_spec_count, 0);
  assert.strictEqual(stats.sample_count, 3);
});

test('División derecha de inspección: despliega los 3 coctos completos de un TCC y ficha completa de otros procesos', () => {
  const llenado_106 = {
    proceso: 'mostos', es_llenado_tcc: true, tcc: '106', tanque: '106', marca: 'Victoria',
    fecha: '2026-07-01', fecha_rango: '2026-07-01', linea: '1, 2',
    cocto: '#4730, #4732, #4733', total_coctos: 3, ph: 5.287, emo: 17.85, color: 17.9, sg: 11.82, fr: 4.2, rdf: 59.3,
    coctos_detalle: [
      { cocto: '4730', linea: '1', marca: 'Victoria', fecha: '2026-07-01', ph: 5.28, emo: 17.82, color: 17.8, sg: 11.8100, fr: 4.20, rdf: 59.3 },
      { cocto: '4732', linea: '2', marca: 'Victoria', fecha: '2026-07-01', ph: 5.29, emo: 17.88, color: 18.0, sg: 11.8300, fr: 4.21, rdf: 59.4 },
      { cocto: '4733', linea: '1', marca: 'Victoria', fecha: '2026-07-01', ph: 5.29, emo: 17.85, color: 17.9, sg: 11.8200, fr: 4.19, rdf: 59.2 }
    ]
  };

  const card_fijada = render_trend_inspector_card(0, true, {
    values: [5.287], labels: ['TCC-106 (3c · 07-01)'], records: [llenado_106], parameter_key: 'ph',
    has_multi: false, multi_indicators: [], has_lower_limit: true, has_upper_limit: true,
    lower_limit: 5.0, upper_limit: 5.4, has_target: true, target: 5.2, std_dev: 0.05, mean: 5.25, unit: 'pH', proceso: 'mostos'
  });
  assert.ok(card_fijada.includes('3 coctos ▸') && card_fijada.includes('data-open-detail-idx="0"'));

  const drawer_mostos = build_inspector_detail_drawer_html({ record: llenado_106, proceso: 'mostos' });
  assert.ok(drawer_mostos.includes('TCC 106') && drawer_mostos.includes('3 Cocimientos'));
  assert.ok(drawer_mostos.includes('#4730 (2026)') && drawer_mostos.includes('#4732 (2026)') && drawer_mostos.includes('#4733 (2026)'));
  assert.ok(!drawer_mostos.includes('11.8100 SG') && drawer_mostos.includes('2026-07-01') && drawer_mostos.includes('17.900 SRM'));

  const drawer_ferm = build_inspector_detail_drawer_html({
    record: { proceso: 'fermentaciones', tanque: '45', marca: 'Corona', fecha: '2026-11-20', turno: 2, operador_quas: 'CRB', sap: 'OK', ea: 4.15, ph: 4.22, color: 4.8, av: 4.55 },
    proceso: 'fermentaciones'
  });
  assert.ok(drawer_ferm.includes('Tanque 45') && drawer_ferm.includes('CRB') && drawer_ferm.includes('4.150 °P'));

  const llenado_66 = {
    proceso: 'mostos', es_llenado_tcc: true, tcc: '66', tanque: '66', marca: 'Modelo Especial',
    fecha: '2026-07-01', fecha_rango: '2026-07-01', linea: '4', cocto: '#4731, #4734', total_coctos: 2,
    ph: 5.265, emo: 18.075, color: 9.438, sg: 18.5919, fr: 4.18, rdf: 60.7,
    coctos_detalle: [{ cocto: '4731', linea: '4', marca: 'Modelo Especial', fecha: '2026-07-01', ph: 5.30, emo: 17.91, color: 9.96, sg: 19.6212, fr: 4.18, rdf: 60.7 }]
  };
  const drawer_apilado = build_inspector_detail_drawer_html([
    { record: llenado_106, proceso: 'mostos' },
    { record: llenado_66, proceso: 'mostos' }
  ]);
  assert.ok(drawer_apilado.includes('2 abiertos') && drawer_apilado.includes('TCC 106 (3c)') && drawer_apilado.includes('TCC 66 (2c)'));
  assert.ok(drawer_apilado.includes('#4730') && drawer_apilado.includes('#4731'));
});

test('Navegador horizontal proporcional: avanza estrictamente de 1 en 1 sin saltarse datos', () => {
  assert.strictEqual(calcular_paso_navegacion_proporcional(0, 1, 12, 891, false), 1);
  assert.strictEqual(calcular_paso_navegacion_proporcional(1, 1, 12, 891, false), 2);
  assert.strictEqual(calcular_paso_navegacion_proporcional(2, -1, 12, 891, false), 1);
  assert.strictEqual(calcular_paso_navegacion_proporcional(0, -1, 12, 891, false), 0);
  assert.strictEqual(calcular_paso_navegacion_proporcional(0, 1, 12, 891, true), 11);
});

test('Guía y Sugerencias Operativas: adapta comparaciones y consejos a Mostos (sin SG), Fermentaciones, Reposos e Integrado', () => {
  const mk = get_bivariate_presets_for_process('mostos').flatMap(p => [p.param1, p.param2]);
  assert.ok(!mk.includes('sg') && mk.includes('fr') && mk.includes('rdf') && !mk.includes('alcohol_volumen'));
  assert.ok(get_bivariate_presets_for_process('integrado').flatMap(p => [p.param1, p.param2]).includes('co2'));
  assert.ok(get_bivariate_presets_for_process('reposos').flatMap(p => [p.param1, p.param2]).includes('extracto_real'));
  assert.ok(build_smart_operational_advice({ cpk: 0.9, formatted_cpk: '0.900', out_of_spec_count: 2, nelson_count: 3, process_name: 'mostos' }).includes('Mostos'));
  assert.ok(build_smart_operational_advice({ cpk: 1.5, formatted_cpk: '1.500', out_of_spec_count: 0, nelson_count: 0, process_name: 'integrado' }).includes('BBT'));
});

test('Mostos limpio: ordena coctos secuencialmente, excluye filas programadas vacías, resuelve alias y semáforo Bud Light', () => {
  const cols = [{ key: 'fecha' }, { key: 'tcc' }, { key: 'cocto' }, { key: 'ph' }, { key: 'fr' }];
  const filas = [
    { proceso: 'mostos', fecha: '2026-12-01', tcc: null, cocto: '8743', marca: 'Corona', ph: null, emo: null, color: null, sg: null, fr: null, rdf: null },
    { proceso: 'mostos', fecha: '2026-11-27', tcc: '114', cocto: '8685', marca: 'Corona', ph: 5.2, emo: 17.9, color: 5.5, fr: 4.5 },
    { proceso: 'mostos', fecha: '2026-11-27', tcc: '114', cocto: '8687', marca: 'Corona', ph: 5.22, emo: 17.85, color: 5.6, fr: null }
  ];
  const ord = ordenar_registros_tabla_inteligente(filas, cols);
  assert.deepStrictEqual(ord.map(r => r.cocto), ['8687', '8685', '8743']);
  assert.strictEqual(agrupar_mostos_por_tcc(filas).length, 1);
  assert.ok(get_accepted_brand_names('MODELO').includes('MODELO ESPECIAL E'));
  assert.ok(get_accepted_brand_names('CORONA LIGHT').includes('LIGHT CORONA SHINE'));
  const bl_col = get_brand_specifications_master('Bud Light', 'mostos').color;
  assert.strictEqual(evaluate_value_semaphorization(6.6, bl_col).status, 'yellow');
});

test('Tanques TCC compuestos (7,22,127 / 15.16.17 / 1;16;49): descompone 1→máx y filtra exacto', () => {
  const filas = [
    { proceso: 'mostos', fecha: '2026-07-23', tcc: '7,22,127', cocto: '5351', marca: 'Corona', ph: 5.2 },
    { proceso: 'mostos', fecha: '2026-09-04', tcc: '15.16.17', cocto: '6477', marca: 'Michelob Ultra', ph: 5.25 },
    { proceso: 'mostos', fecha: '2026-08-01', tcc: '1;16;49', cocto: '5598', marca: 'Bud Light', ph: 5.3 },
    { proceso: 'mostos', fecha: '2026-11-30', tcc: '135', cocto: '8738', marca: 'Corona', ph: 5.12 }
  ];
  assert.deepStrictEqual(extraer_tccs_individuales('7,22,127'), ['7', '22', '127']);
  assert.deepStrictEqual(listar_tccs_individuales_ordenados(filas), ['1', '7', '15', '16', '17', '22', '49', '127', '135']);
  set_mostos_dashboard_mode('llenados');
  const solo7 = transformar_registros_mostos_dashboard(filas, { is_filtering_obs: true, active_obs_set: new Set(['Tanque 7']) });
  assert.strictEqual(solo7.registros_grafica.length, 1);
  assert.strictEqual(solo7.registros_grafica[0].cocto, '#5351');
  const multi = [
    { proceso: 'mostos', fecha: '2026-01-02', tcc: '10', cocto: '1', marca: 'Corona', ph: 5.2 },
    { proceso: 'mostos', fecha: '2027-01-02', tcc: '10', cocto: '1', marca: 'Corona', ph: 5.3 }
  ];
  assert.strictEqual(obtener_cocto_uid(multi[0]), '2026-1');
  assert.strictEqual(formatear_cocto_anio(multi[1]), '#1 (2027)');
  reset_mostos_dashboard_filters(); set_mostos_dashboard_mode('coctos'); toggle_mostos_cocto('2027-1');
  const solo27 = transformar_registros_mostos_dashboard(multi);
  assert.strictEqual(solo27.registros_grafica.length, 1);
  assert.strictEqual(solo27.registros_grafica[0].fecha, '2027-01-02');
  reset_mostos_dashboard_filters(); set_mostos_dashboard_mode('llenados');
});
