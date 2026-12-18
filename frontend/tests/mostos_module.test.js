/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * mostos_module.test.js
 * En esta parte agregué pruebas unitarias para el módulo Mostos: detección de
 * libro 02. RESULTADOS H2, extracción exclusiva de las 11 columnas, filtros de
 * TCC/Cocto/Línea/Marca, especificaciones PTS y renderizado de celdas.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { detect_process_name } from '../src/componentes_components/importador_excel/excel_import_comparator.js';
import { parse_excel_workbook } from '../src/componentes_components/importador_excel/excel_import_parser.js';
import { create_default_filter_state, apply_record_filters } from '../src/componentes_components/filtros_filters/filter_toolbar_matcher.js';
import { matches_tank_number } from '../src/componentes_components/filtros_filters/filter_toolbar_value_helpers.js';
import { get_parameters_for_process } from '../src/utilidades_utils/especificaciones_pts/constants.js';
import { build_responsible_shift_table } from '../src/paginas_pages/tablero_dashboard/modal_analisis/home_modal_table_groups.js';
import { is_record_out_of_specification } from '../src/componentes_components/filtros_filters/filter_toolbar_specs.js';
import { get_brand_specifications_master } from '../src/utilidades_utils/especificaciones_pts/quality_brand_normalizer.js';
import { renderizar_celda_tabla } from '../src/componentes_components/tablas_tables/dynamic_table_cells.js';
import { agrupar_mostos_por_tcc, build_mostos_tcc_panel_html } from '../src/componentes_components/tablas_tables/mostos_tcc_panel.js';
import { build_trend_tooltip_data } from '../src/utilidades_utils/graficas_charts/chart_trend_tooltip.js';
import { render_trend_inspector_card } from '../src/utilidades_utils/graficas_charts/chart_trend_inspector.js';
import { build_trend_data_table } from '../src/paginas_pages/tablero_dashboard/modal_analisis/home_modal_table_series.js';
import { set_mostos_dashboard_mode, toggle_mostos_llenado, toggle_mostos_cocto, reset_mostos_dashboard_filters, transformar_registros_mostos_dashboard } from '../src/paginas_pages/tablero_dashboard/home_mostos_controller.js';

function crear_libro_mostos_prueba() {
  const hdr = new Array(85).fill(null);
  hdr[3] = 'Fecha'; hdr[4] = 'TCC'; hdr[5] = 'Cocto'; hdr[6] = 'Línea'; hdr[7] = 'Marca';
  hdr[8] = 'pH Cocedor'; hdr[42] = 'PH Mosto frio'; hdr[48] = 'EMO';
  hdr[55] = 'Color Mosto Frío (SRM)'; hdr[76] = 'SG (Gravedad Especifica)'; hdr[77] = 'FR'; hdr[83] = 'RDF';

  const mk_row = (fecha, tcc, cocto, linea, marca, ph, emo, col, sg, fr, rdf) => {
    const r = new Array(85).fill(null);
    r[3] = fecha; r[4] = tcc; r[5] = cocto; r[6] = linea; r[7] = marca; r[8] = ph != null ? 6.1 : null;
    r[42] = ph; r[48] = emo; r[55] = col; r[76] = sg; r[77] = fr; r[83] = rdf;
    return r;
  };

  const matriz = [
    [], [], [], [], [], [], [], [],
    hdr,
    mk_row(new Date('2026-11-27T06:00:00Z'), 138, 8662, 4, 'Corona', 5.23, 17.8, 5.7, 11.82, 4.2, 59.3),
    mk_row(new Date('2026-11-27T06:00:00Z'), 138, 8663, 1, 'Corona', 5.24, 17.79, 6.01, 11.8397, 4.2, 59.3),
    mk_row(new Date('2026-11-27T06:00:00Z'), 104, 8665, 2, 'Victoria', 5.25, 17.89, 18.1, 11.6624, 4.17, 59.41),
    mk_row(null, null, 11848, null, null, null, null, null, 0, null, null)
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Ignorar']]), 'Agua');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(matriz), 'Resultados');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Specs']]), 'ESPECIFICACIONES');
  return wb;
}

test('Mostos: detecta "02. RESULTADOS H2 (JULIO-DICIEMBRE).xlsx" como mostos y no reposos', () => {
  assert.strictEqual(detect_process_name('02. RESULTADOS H2 (JULIO-DICIEMBRE).xlsx', ['Agua', 'Resultados']), 'mostos');
  assert.strictEqual(detect_process_name('02. Analisis fisicoquimico de cerveza en maduracion 2026.xlsx', ['CORONA', 'MONITOREOS']), 'reposos');
});

test('Mostos: extrae dinámicamente todas las columnas reales de Resultados y omite filas plantilla/auxiliares', () => {
  const wb = crear_libro_mostos_prueba();
  const res = parse_excel_workbook(wb, '02. RESULTADOS H2 (JULIO-DICIEMBRE).xlsx', []);
  assert.strictEqual(res.process_name, 'mostos');
  assert.deepStrictEqual(Object.keys(res.schemas), ['RESULTADOS']);
  assert.deepStrictEqual(
    res.schemas.RESULTADOS.map(c => c.key),
    ['fecha', 'tcc', 'cocto', 'linea', 'marca', 'ph_cocedor', 'ph', 'emo', 'color', 'sg', 'fr', 'rdf']
  );
  assert.strictEqual(res.full_records.length, 3);
  assert.strictEqual(res.full_records[0].cocto, '8662');
  assert.strictEqual(res.full_records[0].cocto_uid, '2026-8662');
  assert.strictEqual(res.full_records[0].ph_cocedor, 6.1);
  assert.strictEqual(res.full_records[0].linea, '4');
});

test('Mostos: filtra múltiples cocimientos por TCC 138, Cocto, Línea (1-4) y Marca', () => {
  const registros = [
    { proceso: 'mostos', fecha: '2026-11-27', tcc: '138', tanque: '138', cocto: '8662', linea: '4', marca: 'Corona', ph: 5.23, emo: 17.8, color: 5.7, sg: 11.82, fr: 4.2, rdf: 59.3 },
    { proceso: 'mostos', fecha: '2026-11-27', tcc: '138', tanque: '138', cocto: '8663', linea: '1', marca: 'Corona', ph: 5.24, emo: 17.79, color: 6.01, sg: 11.8397, fr: 4.2, rdf: 59.3 },
    { proceso: 'mostos', fecha: '2026-11-27', tcc: '104', tanque: '104', cocto: '8665', linea: '2', marca: 'Victoria', ph: 5.25, emo: 17.89, color: 18.1, sg: 11.6624, fr: 4.17, rdf: 59.41 }
  ];

  const por_tcc = apply_record_filters(registros, { ...create_default_filter_state(), tanque: '138' });
  assert.strictEqual(por_tcc.length, 2);

  const por_linea4 = apply_record_filters(registros, { ...create_default_filter_state(), tanque: '138', linea: '4' });
  assert.strictEqual(por_linea4.length, 1);
  assert.strictEqual(por_linea4[0].cocto, '8662');

  const por_marca = apply_record_filters(registros, { ...create_default_filter_state(), marca: 'Victoria' });
  assert.strictEqual(por_marca.length, 1);
  assert.strictEqual(por_marca[0].tcc, '104');
});

test('Mostos: especificaciones PTS oficiales y renderizado de celdas (Cocto, Línea L4, SG 4 decimales)', () => {
  const specs_corona = get_brand_specifications_master('Corona', 'mostos');
  assert.strictEqual(specs_corona.ph.min, 5.0);
  assert.strictEqual(specs_corona.ph.max, 5.4);
  assert.strictEqual(specs_corona.emo.min, 17.75);
  assert.strictEqual(specs_corona.fr.min, 3.85);
  assert.strictEqual(specs_corona.fr.max, 4.35);
  assert.strictEqual(specs_corona.rdf.min, 62.0);
  assert.strictEqual(specs_corona.rdf.max, 64.0);

  const ok_rec = { proceso: 'mostos', marca: 'Corona', ph: 5.22, emo: 17.85, color: 5.7, fr: 4.2, rdf: 63.0 };
  const bad_rec = { proceso: 'mostos', marca: 'Corona', ph: 5.22, emo: 17.85, color: 6.08, fr: 4.2, rdf: 63.0 };
  assert.strictEqual(is_record_out_of_specification(ok_rec), false);
  assert.strictEqual(is_record_out_of_specification(bad_rec), true);

  const fila = { cocto: '8662', linea: '4', sg: 11.8397 };
  assert.ok(renderizar_celda_tabla(fila, { key: 'cocto', label: 'COCTO' }, specs_corona).includes('>8662<'));
  assert.ok(renderizar_celda_tabla(fila, { key: 'linea', label: 'LÍNEA' }, specs_corona).includes('>L4<'));
  assert.ok(renderizar_celda_tabla(fila, { key: 'sg', label: 'SG (GRAVEDAD ESPECÍFICA)' }, specs_corona).includes('11.8397'));
});

test('Mostos TCC Panel y Dashboard: agrupa cocimientos por TCC y muestra Cocto, Línea y Marca en tooltip, inspector y tabla', () => {
  const filas = [
    { proceso: 'mostos', fecha: '2026-11-27', tcc: '138', tanque: '138', cocto: '8662', linea: '4', marca: 'Corona', ph: 5.23, emo: 17.8, color: 5.7, sg: 11.82, fr: 4.2, rdf: 59.3 },
    { proceso: 'mostos', fecha: '2026-11-27', tcc: '138', tanque: '138', cocto: '8663', linea: '1', marca: 'Corona', ph: 5.24, emo: 17.79, color: 6.01, sg: 11.8397, fr: 4.2, rdf: 59.3 },
    { proceso: 'mostos', fecha: '2026-10-15', tcc: '138', tanque: '138', cocto: '7100', linea: '2', marca: 'Victoria', ph: 5.20, emo: 17.9, color: 18.1, sg: 11.6, fr: 4.3, rdf: 60.0 }
  ];
  const grupos = agrupar_mostos_por_tcc(filas);
  assert.strictEqual(grupos.length, 2);
  assert.strictEqual(grupos[0].tcc, '138');
  assert.strictEqual(grupos[0].marca, 'Corona');
  assert.strictEqual(grupos[0].total_coctos, 2);
  assert.deepStrictEqual(grupos[0].lineas, ['1', '4']);

  const panel_html = build_mostos_tcc_panel_html(filas, { tcc_filtrado: '138' });
  assert.ok(panel_html.includes('TCC 138') && panel_html.includes('#8662') && panel_html.includes('Corona') && panel_html.includes('Victoria'));

  const tip = build_trend_tooltip_data({
    tooltip_model: { dataPoints: [{ dataIndex: 0 }] }, values: [5.23], records: [filas[0]],
    labels: ['TCC-138 · #8662'], has_multi: false, multi_indicators: [], parameter_key: 'ph',
    has_lower_limit: true, has_upper_limit: true, lower_limit: 5.0, upper_limit: 5.4,
    has_target: true, target: 5.2, moving_averages: [5.23], std_dev: 0.05, mean: 5.23, unit: 'pH', is_dual: false
  });
  assert.ok(tip.card_title.includes('TCC 138') && tip.card_title.includes('#8662') && tip.card_title.includes('Corona'));

  const card_html = render_trend_inspector_card(0, true, {
    values: [5.23], labels: ['TCC-138 · #8662'], records: [filas[0]], parameter_key: 'ph',
    has_multi: false, multi_indicators: [], has_lower_limit: true, has_upper_limit: true,
    lower_limit: 5.0, upper_limit: 5.4, has_target: true, target: 5.2, std_dev: 0.05, mean: 5.23, unit: 'pH'
  });
  assert.ok(card_html.includes('TCC 138') && card_html.includes('#8662') && card_html.includes('L4') && card_html.includes('Corona'));

  const tabla_html = build_trend_data_table({
    proceso: 'mostos', parameter_key: 'ph', unit: 'pH', values: [5.23], labels: ['TCC-138 · #8662'],
    raw_records: [filas[0]], multi_indicators: [], limits: { min: 5.0, max: 5.4 }
  });
  assert.ok(tabla_html.includes('<th>TCC</th>') && tabla_html.includes('#8662') && tabla_html.includes('Corona'));
});

test('Dashboard Mostos: alterna modo Llenados (TCC completo vs demás TCCs) y modo Coctos individuales', () => {
  const filas = [
    { proceso: 'mostos', fecha: '2026-11-29', tcc: '65', tanque: '65', cocto: '8722', linea: '4', marca: 'Michelob Ultra', ph: 5.30, emo: 15.92, color: 4.44, sg: 8.7468, fr: null, rdf: null },
    { proceso: 'mostos', fecha: '2026-11-29', tcc: '65', tanque: '65', cocto: '8724', linea: '3', marca: 'Michelob Ultra', ph: 5.07, emo: 15.81, color: 4.69, sg: 9.2393, fr: null, rdf: null },
    { proceso: 'mostos', fecha: '2026-11-27', tcc: '138', tanque: '138', cocto: '8662', linea: '4', marca: 'Corona', ph: 5.23, emo: 17.8, color: 5.7, sg: 11.82, fr: 4.2, rdf: 59.3 }
  ];

  reset_mostos_dashboard_filters();
  set_mostos_dashboard_mode('llenados');
  const res_llen = transformar_registros_mostos_dashboard(filas);
  assert.strictEqual(res_llen.registros_grafica.length, 2);
  assert.strictEqual(res_llen.registros_grafica[1].tcc, '65');
  assert.strictEqual(res_llen.registros_grafica[1].total_coctos, 2);
  assert.ok(res_llen.registros_grafica[1].cocto.includes('#8722') && res_llen.registros_grafica[1].cocto.includes('#8724'));

  toggle_mostos_llenado(res_llen.grupos_todos[0].llenado_key);
  set_mostos_dashboard_mode('coctos');
  const res_coctos = transformar_registros_mostos_dashboard(filas);
  assert.strictEqual(res_coctos.registros_grafica.length, 2);
  toggle_mostos_cocto('8722');
  const res_uno = transformar_registros_mostos_dashboard(filas);
  assert.strictEqual(res_uno.registros_grafica.length, 1);
  assert.strictEqual(res_uno.registros_grafica[0].cocto, '8722');
  reset_mostos_dashboard_filters();
});

test('Tanque exacto (7 ≠ 127/75/70/17) e indicadores exclusivos por etapa (sin alcohol en Mostos)', () => {
  assert.strictEqual(matches_tank_number('7', '7') && matches_tank_number('TK-7', '7') && matches_tank_number('138', '7, 138'), true);
  assert.strictEqual(['127', '75', '70', '2,7,9'].some(t => matches_tank_number(t, '7')), false);

  assert.deepStrictEqual(get_parameters_for_process('mostos').map(p => p.key), ['ph', 'emo', 'color', 'fr', 'rdf']);
  const keys_ferm = get_parameters_for_process('fermentaciones').map(p => p.key);
  assert.ok(!keys_ferm.includes('sg') && !keys_ferm.includes('fr'));

  const html_lineas = build_responsible_shift_table({
    proceso: 'mostos', parameter_key: 'ph', unit: 'pH', values: [5.23, 5.10], raw_records: [{ linea: '4' }, { linea: '1' }]
  });
  assert.ok(html_lineas.includes('Línea 4') && html_lineas.includes('Línea 1') && !html_lineas.includes('Turno 1'));
});
