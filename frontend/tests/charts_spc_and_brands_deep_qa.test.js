/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * charts_spc_and_brands_deep_qa.test.js
 * Pruebas de regresión profunda para normalización de marcas, Q-Q plot,
 * posicionamiento lateral de tooltips, Box Plots vacíos y reglas de Nelson.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { normalize_brand_key } from '../src/utilidades_utils/especificaciones_pts/quality_brand_normalizer.js';
import { get_accepted_brand_names } from '../src/servicios_datos_services/data_brand_aliases.js';
import { inspeccionar_tipo_escala, calcular_rango_visible_escala } from '../src/utilidades_utils/graficas_charts/chart_navigator_scales.js';
import { position_tooltip_to_right } from '../src/utilidades_utils/graficas_charts/chart_tooltip_templates.js';
import { calcular_estadisticas_box_plots } from '../src/utilidades_utils/graficas_charts/chart_box_stats.js';
import { evaluate_nelson_rules } from '../src/utilidades_utils/estadistica_spc/lab_tools.js';
import { calculate_rational_subgroups } from '../src/utilidades_utils/estadistica_spc/statistics.js';
import {
  filtrar_columnas_visibles_con_datos,
  ordenar_registros_tabla_inteligente
} from '../src/componentes_components/tablas_tables/dynamic_table_state.js';
import { apply_record_filters, create_default_filter_state } from '../src/componentes_components/filtros_filters/filter_toolbar_matcher.js';
import { extract_header_limits } from '../src/utilidades_utils/especificaciones_pts/header_limits_parser.js';

test('Normalizador de marcas: MODELO EUROPA y NEGRA MODELO EUROPA jamás se confunden con CORONA E', () => {
  assert.strictEqual(normalize_brand_key('MODELO EUROPA'), 'MODELO');
  assert.strictEqual(normalize_brand_key('MODELO NACIONAL'), 'MODELO');
  assert.strictEqual(normalize_brand_key('MODELO EXPORTACION'), 'MODELO');
  assert.strictEqual(normalize_brand_key('NEGRA MODELO EUROPA'), 'NEGRA MODELO');
  assert.strictEqual(normalize_brand_key('CORONA EUROPA'), 'CORONA E');
  assert.strictEqual(normalize_brand_key('COR. EU.'), 'CORONA E');
  assert.strictEqual(normalize_brand_key('PACIFICO LIGTH'), 'PACIFICO LIGHT');
  assert.strictEqual(normalize_brand_key('LIMON Y SAL'), 'SAL LIMON');

  const aliases_modelo = get_accepted_brand_names('MODELO');
  assert.ok(aliases_modelo.includes('MODELO NACIONAL'), 'Alias de MODELO debe incluir MODELO NACIONAL');
  assert.ok(aliases_modelo.includes('MODELO EUROPA'), 'Alias de MODELO debe incluir MODELO EUROPA');
});

test('Navegador Q-Q Plot: selecciona cuantiles reales (1500 pts) y jamás genera rango invertido 1 - 0', () => {
  const puntos_qq = Array.from({ length: 1500 }, (_, indice) => ({
    x: Number((-3.2 + (indice / 1499) * 6.4).toFixed(3)),
    y: Number((4.0 + (indice / 1499) * 1.2).toFixed(3))
  }));
  const grafica_simulada = {
    data: {
      datasets: [
        { type: 'line', label: 'Ajuste Normal', data: [{ x: -3.5, y: 3.8 }, { x: 0, y: 4.6 }, { x: 3.5, y: 5.4 }] },
        { label: 'Cuantiles Muestrales', data: puntos_qq }
      ]
    }
  };

  const metadatos = inspeccionar_tipo_escala(grafica_simulada, 1564);
  assert.strictEqual(metadatos.conjunto_primario.data.length, 1500);
  assert.strictEqual(metadatos.es_dispersion_probabilidad, true);

  const rango_parcial = calcular_rango_visible_escala({ min: -0.9, max: -0.2 }, metadatos, 1500);
  assert.ok(rango_parcial.cantidad_visible > 0, 'Debe contar puntos reales dentro del rango Z [-0.9, -0.2]');
  assert.ok(rango_parcial.minimo_pan <= rango_parcial.maximo_pan, 'El índice inicial jamás puede superar al final');

  const rango_vacio = calcular_rango_visible_escala({ min: 4.5, max: 5.0 }, metadatos, 1500);
  assert.strictEqual(rango_vacio.cantidad_visible, 0);
});

test('Tooltip lateral en viewport: nunca cubre la coordenada del punto en tarjetas compactas', () => {
  const clases_activas = new Set();
  const propiedades_css = {};
  const tooltip_simulado = {
    offsetWidth: 296,
    offsetHeight: 165,
    style: {
      setProperty: (clave, valor) => { propiedades_css[clave] = valor; }
    },
    classList: {
      toggle: (clase, condicion) => { if (condicion) clases_activas.add(clase); else clases_activas.delete(clase); },
      remove: (...clases) => { clases.forEach(c => clases_activas.delete(c)); }
    }
  };

  // Simular tarjeta compacta de 380x220 ubicada en medio de una pantalla 1440x900
  globalThis.window = { innerWidth: 1440, innerHeight: 900 };
  const rect_canvas = { left: 480, top: 260, width: 380, height: 220 };
  position_tooltip_to_right(tooltip_simulado, 190, 110, rect_canvas);

  const left_final = parseInt(tooltip_simulado.style.left, 10);
  const punto_pantalla_x = rect_canvas.left + 190;
  assert.ok(clases_activas.has('pos_right'), 'Debe abrir lateralmente a la derecha en viewport');
  assert.ok(left_final >= punto_pantalla_x + 20, 'El tooltip debe respetar holgura lateral sin cubrir el punto');
  assert.ok(propiedades_css['--arrow-top'], 'Debe calcular la altura de la flecha indicadora lateral');
  delete globalThis.window;
});

test('Box Plot: marcas sin muestras devuelven n=0 y null (jamás fabrican puntos falsos)', () => {
  const stats = calcular_estadisticas_box_plots(['Corona Nacional', 'Base Mango'], [[4.2, 4.4, 4.5, 4.6], []]);
  assert.strictEqual(stats[0].n, 4);
  assert.strictEqual(stats[0].median, 4.45);
  assert.strictEqual(stats[1].n, 0);
  assert.strictEqual(stats[1].median, null);
  assert.strictEqual(stats[1].mean, null);
});

test('Reglas de Nelson: Regla 3 dispara con 6 puntos en tendencia y Regla 4 detecta 14 alternancias intermedias', () => {
  const serie_tendencia_6 = [2.50, 2.52, 2.54, 2.56, 2.58, 2.60, 2.40, 2.45];
  const diag_r3 = evaluate_nelson_rules(serie_tendencia_6, 2.52, 0.08, { li: 2.0, ls: 3.0 });
  assert.ok(diag_r3.rules.some(r => r.rule_id === 3), 'Regla 3 debe activarse con exactamente 6 puntos consecutivos ascendentes');

  const serie_alternante_14 = [
    2.5, 2.6, 2.4, 2.7, 2.3, 2.65, 2.35, 2.62, 2.38, 2.61, 2.39, 2.60, 2.40, 2.59,
    2.50, 2.50, 2.50
  ];
  const diag_r4 = evaluate_nelson_rules(serie_alternante_14, 2.50, 0.12, { li: 2.0, ls: 3.0 });
  assert.ok(diag_r4.rules.some(r => r.rule_id === 4), 'Regla 4 debe detectarse aunque la serie termine estable');
});

test('SPC Subgrupos: parámetros negativos como Michelob Ultra EA conservan LIC negativo sin recortar a cero', () => {
  const muestras_ultra = [-0.55, -0.48, -0.52, -0.50, -0.60, -0.45, -0.51, -0.49];
  const resultado = calculate_rational_subgroups(muestras_ultra, 4);
  assert.ok(resultado.overall_mean < 0, 'Media de Michelob Ultra EA debe ser negativa');
  assert.ok(resultado.lcl_x < resultado.overall_mean, 'LIC de Carta X debe ser menor a la media negativa');
  assert.strictEqual(resultado.lcl_s, 0, 'LIC de Carta S para n=4 permanece en 0');
});

test('Tablas dinámicas: oculta columnas vacías (ej. Temperatura) y las reaparece al recibir un dato', () => {
  const esquema = [
    { key: 'fecha', label: 'Fecha' },
    { key: 'ea', label: 'EA' },
    { key: 'temperatura', label: 'Temperatura (°C)' },
    { key: 'o2', label: 'O2 (ppb)' },
    { key: 'ibu', label: 'IBU' }
  ];

  const filas_sin_temp = [
    { fecha: '2026-04-10', ea: 4.5, temperatura: null, o2: '—', ibu: 18 },
    { fecha: '2026-04-11', ea: 4.4, temperatura: '', o2: '-', ibu: 19 }
  ];
  const cols_ocultas = filtrar_columnas_visibles_con_datos(esquema, filas_sin_temp).map(c => c.key);
  assert.deepStrictEqual(cols_ocultas, ['fecha', 'ea'], 'Debe ocultar temperatura, o2 (vacías) e ibu (regla negocio)');

  const filas_con_temp_cero = [
    ...filas_sin_temp,
    { fecha: '2026-04-12', ea: 4.45, temperatura: 0, o2: null, ibu: 18 }
  ];
  const cols_con_temp = filtrar_columnas_visibles_con_datos(esquema, filas_con_temp_cero).map(c => c.key);
  assert.deepStrictEqual(cols_con_temp, ['fecha', 'ea', 'temperatura'], 'Debe mostrar temperatura automáticamente al agregar 0 °C');
});

test('Filtros de fecha: ordena estrictamente de más reciente arriba a más antigua abajo', () => {
  const registros_desordenados = [
    { fecha: '2026-11-12', turno: '2', excel_row: 10 },
    { fecha: '2026-10-27', turno: '1', excel_row: 20 },
    { fecha: '2026-10-29', turno: '2', excel_row: 25 },
    { fecha: '2026-11-10', turno: '1', excel_row: 30 },
    { fecha: '2026-11-10', turno: '3', excel_row: 31 }
  ];
  const estado = { ...create_default_filter_state(), date_from: '2026-10-27', date_to: '2026-11-26' };
  const ordenados = apply_record_filters(registros_desordenados, estado);
  assert.deepStrictEqual(
    ordenados.map(r => `${r.fecha}_T${r.turno}`),
    ['2026-11-12_T2', '2026-11-10_T3', '2026-11-10_T1', '2026-10-29_T2', '2026-10-27_T1']
  );
});

test('Encabezado dual EBC + SRM: prioriza rango SRM (2.60 a 3.40) en columna Color de CORONA E', () => {
  const limites = extract_header_limits('COLOR (5.2 A 6.8 EBC) (2.60 A 3.40 SRM) RCI');
  assert.deepStrictEqual({ min: limites.min, max: limites.max }, { min: 2.6, max: 3.4 });
});

test('Tablas sin filtro: ordena más reciente arriba y envía filas sin fecha o LISTAS hasta el fondo', () => {
  const cols = [{ key: 'fecha' }, { key: 'turno' }, { key: 'ea' }, { key: 'ph' }];
  const filas = [
    { id: 'lista_1', categoria: 'LISTAS', fecha: null, turno: '1', supervisor_lac: 'KEAH' },
    { id: 'hueco_1', categoria: 'CORONA', fecha: '', turno: '2' },
    { id: 'viejo_1', categoria: 'CORONA', fecha: '2026-10-20', turno: '1', ea: 4.5, ph: 4.2 },
    { id: 'nuevo_1', categoria: 'CORONA', fecha: '2026-11-18', turno: '2', ea: 4.4, ph: 4.18 },
    { id: 'sin_param', categoria: 'CORONA', fecha: '2026-11-19', turno: '1' }
  ];
  const ordenados = ordenar_registros_tabla_inteligente(filas, cols).map(r => r.id);
  assert.deepStrictEqual(ordenados, ['nuevo_1', 'viejo_1', 'sin_param', 'hueco_1', 'lista_1']);
});

test('Tablas: baja hasta el final fechas corruptas o futuras imposibles (2255/12-01, l, AESV, 7/10/20252)', () => {
  const cols = [{ key: 'fecha' }, { key: 'ea' }];
  const filas = [
    { id: 'letra', fecha: 'l', ea: 4.39 }, { id: 'texto', fecha: 'AESV', ea: 2.78 },
    { id: 'futuro_2255', fecha: '2255/12-01', ea: 4.1 }, { id: 'futuro_2029', fecha: '2029-12-29', ea: 2.66 },
    { id: 'cinco_dig', fecha: '7/10/20252', ea: 4.65 }, { id: 'mal_fmt', fecha: '521/2024', ea: 2.85 },
    { id: 'corta_ok', fecha: '28/07/26', ea: 1.66 }, { id: 'reciente_ok', fecha: '2026-11-30', ea: 4.2 }
  ];
  const ids = ordenar_registros_tabla_inteligente(filas, cols).map(r => r.id);
  assert.deepStrictEqual(ids.slice(0, 2), ['reciente_ok', 'corta_ok']);
  assert.strictEqual(ids.length, 8);
});
