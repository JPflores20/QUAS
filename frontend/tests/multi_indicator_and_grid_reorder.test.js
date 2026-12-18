/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * multi_indicator_and_grid_reorder.test.js
 * En esta parte agregué pruebas unitarias para multi-indicador completo (tooltip,
 * inspección, píldoras y tabla del modal) y reordenamiento arrastrable de tarjetas.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { build_trend_tooltip_data } from '../src/utilidades_utils/graficas_charts/chart_trend_tooltip.js';
import { render_trend_inspector_card } from '../src/utilidades_utils/graficas_charts/chart_trend_inspector.js';
import { build_trend_data_table } from '../src/paginas_pages/tablero_dashboard/modal_analisis/home_modal_table_series.js';
import { build_brand_comparison_table } from '../src/paginas_pages/tablero_dashboard/modal_analisis/home_modal_table_brands.js';
import { format_sheet_display_name } from '../src/componentes_components/interfaz_layout/category_sidebar.js';
import {
  get_modal_indicators_list,
  resolve_modal_active_params
} from '../src/paginas_pages/tablero_dashboard/modal_analisis/home_modal_param_resolver.js';
import {
  DEFAULT_CHART_CARD_ORDER,
  aplicar_orden_tarjetas
} from '../src/paginas_pages/tablero_dashboard/home_grid_reorder.js';

const MULTI_4_INDICATORS = [
  { key: 'extracto_aparente', label: 'Extracto Aparente', unit: '°P', color: '#1A237E', values: [4.27, 3.89] },
  { key: 'ph', label: 'pH', unit: 'pH', color: '#10B981', values: [4.22, 4.21] },
  { key: 'color', label: 'Color (°ASBC)', unit: '°ASBC', color: '#F59E0B', values: [5.15, 5.42] },
  { key: 'alcohol_volumen', label: 'Alcohol en Vol', unit: '% v/v', color: '#8B5CF6', values: [7.01, 6.95] }
];

test('Multi-indicador (4 líneas): tooltip flotante muestra TODOS los indicadores seleccionados', () => {
  const res = build_trend_tooltip_data({
    tooltip_model: { dataPoints: [{ dataIndex: 0 }] },
    values: [4.27, 3.89],
    records: [{ tanque: '131', id: 'FER_CORONA_1' }, { tanque: '118', id: 'FER_CORONA_2' }],
    labels: ['TK-131', 'TK-118'],
    has_multi: true,
    multi_indicators: MULTI_4_INDICATORS,
    parameter_key: 'extracto_aparente',
    has_lower_limit: true,
    has_upper_limit: true,
    lower_limit: 3.9,
    upper_limit: 4.7,
    has_target: true,
    target: 4.3,
    moving_averages: [4.15, 4.02],
    std_dev: 0.25,
    mean: 4.1,
    unit: '°P',
    is_dual: false
  });

  assert.strictEqual(res.badge, '4 indicadores');
  const texto_filas = res.rows.map(r => `${r.label} ${r.val}`).join('\n');
  assert.ok(texto_filas.includes('4.270 °P'));
  assert.ok(texto_filas.includes('4.220 pH'));
  assert.ok(texto_filas.includes('5.150 °ASBC'));
  assert.ok(texto_filas.includes('7.010 % v/v'));
});

test('Multi-indicador (4 líneas): tarjeta de Inspección de Datos muestra los 4 parámetros del tanque', () => {
  const html = render_trend_inspector_card(1, true, {
    values: [4.27, 3.89],
    labels: ['TK-131', 'TK-118'],
    records: [{ tanque: '131', id: 'FER_CORONA_1' }, { tanque: '118', id: 'FER_CORONA_10', turno: 2, operador_quas: 'JLRB' }],
    parameter_key: 'extracto_aparente',
    has_multi: true,
    multi_indicators: MULTI_4_INDICATORS,
    has_lower_limit: true,
    has_upper_limit: true,
    lower_limit: 3.9,
    upper_limit: 4.7,
    has_target: true,
    target: 4.3,
    std_dev: 0.25,
    mean: 4.1,
    unit: '°P'
  });

  assert.ok(html.includes('3.890 °P'));
  assert.ok(html.includes('4.210 pH'));
  assert.ok(html.includes('5.420 °ASBC'));
  assert.ok(html.includes('6.950 % v/v'));
  assert.ok(html.includes('Tanque 118'));
});

test('Multi-indicador (4 líneas): Tabla de Datos del modal incluye columnas y valores para los 4 indicadores', () => {
  const html = build_trend_data_table({
    parameter_key: 'extracto_aparente',
    unit: '°P',
    values: [4.27, 3.89],
    labels: ['TK-131', 'TK-118'],
    raw_records: [{ tanque: '131', turno: 1 }, { tanque: '118', turno: 2 }],
    multi_indicators: MULTI_4_INDICATORS,
    limits: { min: 3.9, max: 4.7 }
  });

  assert.ok(html.includes('pH (pH)'));
  assert.ok(html.includes('Color (°ASBC)'));
  assert.ok(html.includes('Alcohol en Vol (% v/v)'));
  assert.ok(html.includes('5.150 °ASBC'));
  assert.ok(html.includes('7.010 % v/v'));
});

test('Modal píldoras: resolve_modal_active_params cambia al 3er indicador conservando los 4 activos', () => {
  const base_params = {
    parameter_key: 'extracto_aparente',
    unit: '°P',
    values: [4.27, 3.89],
    brand_key: 'CORONA',
    proceso: 'fermentaciones',
    multi_indicators: MULTI_4_INDICATORS,
    active_modal_param: 'color',
    limits: { min: 3.9, target: 4.3, max: 4.7 }
  };

  assert.strictEqual(get_modal_indicators_list(base_params).length, 4);
  const resolved = resolve_modal_active_params(base_params);
  assert.strictEqual(resolved.parameter_key, 'color');
  assert.deepStrictEqual(resolved.values, [5.15, 5.42]);
  assert.strictEqual(resolved.multi_indicators.length, 4);
  assert.strictEqual(resolved.multi_indicators[0].key, 'color');
});

test('Drag & Drop cuadrícula: aplicar_orden_tarjetas reordena tarjetas preservando las 12', () => {
  assert.strictEqual(DEFAULT_CHART_CARD_ORDER.length, 12);
  const hijos = DEFAULT_CHART_CARD_ORDER.map(id => ({ id }));
  const mock_grid = {
    children: hijos,
    appendChild(nodo) {
      const idx = this.children.indexOf(nodo);
      if (idx >= 0) this.children.splice(idx, 1);
      this.children.push(nodo);
    }
  };
  aplicar_orden_tarjetas(mock_grid, ['card_correlation_matrix', 'card_scatter', 'card_trend']);
  assert.strictEqual(mock_grid.children[0].id, 'card_correlation_matrix');
  assert.strictEqual(mock_grid.children[1].id, 'card_scatter');
  assert.strictEqual(mock_grid.children[2].id, 'card_trend');
  assert.strictEqual(mock_grid.children.length, 12);
});

test('Comparativo por Marca modal: cambiar a Alcohol en Vol con valores null jamás falla', () => {
  const resolved = resolve_modal_active_params({
    parameter_key: 'extracto_aparente',
    unit: '°P',
    values: [4.27, 3.89, 4.10],
    brand_key: 'CORONA',
    proceso: 'fermentaciones',
    multi_indicators: [
      { key: 'extracto_aparente', label: 'Extracto Aparente', unit: '°P', color: '#1A237E', values: [4.27, 3.89, 4.10] },
      { key: 'alcohol_volumen', label: 'Alcohol en Vol', unit: '% v/v', color: '#8B5CF6', values: [null, 7.01, null] }
    ],
    active_modal_param: 'alcohol_volumen',
    limits: { min: 3.9, target: 4.3, max: 4.7 }
  });
  const html = build_brand_comparison_table(resolved);
  assert.ok(html.includes('Alcohol Volumen'));
  assert.ok(html.includes('7.010'));
});

test('Nombres completos de pestañas en los 3 módulos: traduce siglas a nombres oficiales', () => {
  assert.strictEqual(format_sheet_display_name('COR'), 'Corona');
  assert.strictEqual(format_sheet_display_name('CORONA'), 'Corona');
  assert.strictEqual(format_sheet_display_name('CORONA NACIONAL'), 'Corona Nacional');
  assert.strictEqual(format_sheet_display_name('COE'), 'Corona Europa');
  assert.strictEqual(format_sheet_display_name('CORONA E'), 'Corona Europa');
  assert.strictEqual(format_sheet_display_name('CLSH'), 'Corona Light Shine');
  assert.strictEqual(format_sheet_display_name('CLS'), 'Corona Light Shine');
  assert.strictEqual(format_sheet_display_name('M.ULTRA'), 'Michelob Ultra');
  assert.strictEqual(format_sheet_display_name('MICHELOB'), 'Michelob Ultra');
  assert.strictEqual(format_sheet_display_name('MU'), 'Michelob Ultra');
  assert.strictEqual(format_sheet_display_name('PAC_LIG'), 'Pacífico Light');
  assert.strictEqual(format_sheet_display_name('PAC LIGHT'), 'Pacífico Light');
  assert.strictEqual(format_sheet_display_name('PAC_SUAVE'), 'Pacífico Suave');
  assert.strictEqual(format_sheet_display_name('EST J'), 'Estrella Jalisco');
  assert.strictEqual(format_sheet_display_name('ESTRELLA JAL.'), 'Estrella Jalisco');
  assert.strictEqual(format_sheet_display_name('COR GOLDEN LIGHT'), 'Corona Golden Light');
  assert.strictEqual(format_sheet_display_name('GOLDEN'), 'Corona Golden Light');
  assert.strictEqual(format_sheet_display_name('MOD'), 'Modelo Especial');
  assert.strictEqual(format_sheet_display_name('MPM'), 'Modelo Pura Malta');
  assert.strictEqual(format_sheet_display_name('BL'), 'Bud Light');
  assert.strictEqual(format_sheet_display_name('BW'), 'Budweiser');
  assert.strictEqual(format_sheet_display_name('BARR'), 'Barrilito');
  assert.strictEqual(format_sheet_display_name('CHOCO'), 'Chocolate Negra');
  assert.strictEqual(format_sheet_display_name('CHOCOLATE'), 'Chocolate Negra');
  assert.strictEqual(format_sheet_display_name('LIMON'), 'Limón & Sal');
  assert.strictEqual(format_sheet_display_name('SAL LIMON'), 'Limón & Sal');
});
