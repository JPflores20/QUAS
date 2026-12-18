/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * ==============================================================================
 *
 * modulos_1_2_3_parity.test.js
 * Suite de paridad total entre Módulos 1, 2 y 3 (VBA) y Proyecto QUAS Frontend.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEMAPHORE_HIGH_CONTRAST_COLORS,
  get_brand_specifications_master,
  evaluate_value_semaphorization,
  normalize_brand_key,
  extract_header_limits,
  build_workbook_header_limits_cache
} from '../src/utilidades_utils/especificaciones_pts/quality_semaphorization.js';
import { renderizar_celda_tabla } from '../src/componentes_components/tablas_tables/dynamic_table_cells.js';
import { es_columna_amargo_oculta } from '../src/componentes_components/tablas_tables/dynamic_table.js';
import { detect_process_name, detect_header_row_index } from '../src/componentes_components/importador_excel/excel_import_comparator.js';
import { assign_excel_column_key } from '../src/componentes_components/importador_excel/excel_column_mapper.js';

test('Módulo 3 Fronteras Exactas sin brecha y paleta UI integrada de QUAS Lab', () => {
  const spec = get_brand_specifications_master('CORONA', 'integrado').extracto_aparente;
  const g = evaluate_value_semaphorization(2.70, spec);
  const y = evaluate_value_semaphorization(2.445, spec); // sin brecha entre 2.44 y 2.45
  const r = evaluate_value_semaphorization(2.25, spec);

  assert.equal(g.status, 'green');
  assert.equal(g.color, '#10b981');
  assert.equal(g.bg, SEMAPHORE_HIGH_CONTRAST_COLORS.green.bg);

  assert.equal(y.status, 'yellow');
  assert.equal(y.color, '#f59e0b');
  assert.equal(y.bg, SEMAPHORE_HIGH_CONTRAST_COLORS.yellow.bg);

  assert.equal(r.status, 'red');
  assert.equal(r.color, '#ef4444');
  assert.equal(r.bg, SEMAPHORE_HIGH_CONTRAST_COLORS.red.bg);
});

test('Módulo 3 Catálogo 3 Etapas (Fermentaciones, Reposos, Integrado) y Marcas Especiales', () => {
  // Reposos vs Fermentaciones: Michelob Ultra EA diferente en Reposos (-1.30..-0.70) vs FF (-0.80..-0.20)
  const mu_ff = get_brand_specifications_master('MICHELOB ULTRA', 'fermentaciones');
  const mu_rep = get_brand_specifications_master('MICHELOB ULTRA', 'reposos');
  const mu_bbt = get_brand_specifications_master('MICHELOB ULTRA', 'integrado');
  assert.equal(mu_ff.extracto_aparente.min, -0.80);
  assert.equal(mu_rep.extracto_aparente.min, -1.30);
  assert.equal(mu_bbt.extracto_aparente.min, -0.72);
  assert.equal(mu_bbt.rdf.min, 85.0);
  assert.equal(mu_bbt.rdf.max, 89.0);

  // Correcciones críticas de Módulo 3 en Integrado
  assert.equal(get_brand_specifications_master('CORONA LIGHT', 'integrado').extracto_aparente.min, 1.25);
  assert.equal(get_brand_specifications_master('PACIFICO', 'integrado').alcohol_volumen.min, 4.20);
  assert.equal(get_brand_specifications_master('PACIFICO', 'integrado').alcohol_volumen.max, 4.60);
  assert.equal(get_brand_specifications_master('NEGRA MODELO', 'integrado').turbiedad.max, 30);
  assert.equal(get_brand_specifications_master('SAL LIMON', 'integrado').alcohol_volumen.min, 4.66);
  assert.equal(get_brand_specifications_master('TAJIN', 'integrado').emo.min, 9.75);
  assert.equal(get_brand_specifications_master('BASE PIÑA', 'integrado').color.min, 2.30);
  assert.equal(get_brand_specifications_master('VICKY CHAMOY', 'integrado').color.min, 5.52);
  assert.equal(get_brand_specifications_master('CMF', 'integrado').turbiedad.max, 40);
});

test('Módulo 3 Extracción de límites desde encabezados Excel (comas, negativos invertidos, <=, EBC)', () => {
  const ea_mu = extract_header_limits('EA (-0,22 a -0,72) RCI');
  assert.deepEqual(ea_mu, { min: -0.72, max: -0.22, yellow_top: null, unidirectional: false });

  const turb = extract_header_limits('Turbiedad UH (<=18) RCI');
  assert.deepEqual(turb, { min: 0, max: 18, yellow_top: null, unidirectional: true });

  const turb_vicky = extract_header_limits('Turbiedad EBC (<=0.8 a 1.10)');
  assert.deepEqual(turb_vicky, { min: 0, max: 0.8, yellow_top: 1.1, unidirectional: true });

  const grf = extract_header_limits('GRF (85 a 89 %)');
  assert.deepEqual(grf, { min: 85, max: 89, yellow_top: null, unidirectional: false });
});

test('Módulo 3 Herencia 2 Pasadas (Monomarca -> Multimarca FILTROS / AL LLENAR / MONITOREOS)', () => {
  // Simular libro donde hoja CORONA define pH personalizado (4.10 a 4.30) en su encabezado
  const schemas_libro = {
    CORONA: [
      { key: 'fecha', label: 'Fecha' },
      { key: 'ph', label: 'pH (4.10 a 4.30) RCI' }
    ],
    FILTROS: [
      { key: 'fecha', label: 'Fecha' },
      { key: 'marca', label: 'MARCA' },
      { key: 'ph', label: 'pH RCI' }
    ]
  };

  const cache = build_workbook_header_limits_cache(
    schemas_libro,
    normalize_brand_key,
    get_brand_specifications_master,
    'integrado'
  );
  assert.ok(cache['CORONA|ph'], 'Caché debe capturar regla de encabezado de hoja CORONA');
  assert.equal(cache['CORONA|ph'].min, 4.10);
  assert.equal(cache['CORONA|ph'].max, 4.30);

  // En FILTROS (sin límites en su encabezado), una fila CORONA con pH 4.36 debe evaluar con la regla heredada (4.10..4.30 -> fuera de verde!)
  const specs_corona = get_brand_specifications_master('CORONA', 'integrado');
  const html_filtros = renderizar_celda_tabla(
    { categoria: 'FILTROS', marca: 'CORONA', ph: 4.36 },
    { key: 'ph', label: 'pH RCI' },
    specs_corona,
    specs_corona,
    cache
  );
  assert.ok(!html_filtros.includes('cell_in_range'), `pH 4.36 en FILTROS debe heredar 4.10..4.30 de hoja CORONA: ${html_filtros}`);
});

test('Módulos 1-3 Ocultamiento automático de columnas IBU / AMARGO / TBU en tablas', () => {
  assert.equal(es_columna_amargo_oculta({ key: 'ibu', label: 'IBUS' }), true);
  assert.equal(es_columna_amargo_oculta({ key: 'amargo', label: 'Amargor' }), true);
  assert.equal(es_columna_amargo_oculta({ key: 'col_22', label: 'TBU' }), true);
  assert.equal(es_columna_amargo_oculta({ key: 'color', label: 'Color (°ASBC)' }), false);
});

test('Módulo 3 Detección de proceso y fila de encabezado dinámica (Fila 6 MICHELOB y Fila 13 FILTROS)', () => {
  assert.equal(detect_process_name('01. Analisis fisicoquimico de cerveza en fermentación 2026.xlsx'), 'fermentaciones');
  assert.equal(detect_process_name('02. Analisis fisicoquimico de cerveza en maduracion 2026.xlsx'), 'reposos');
  assert.equal(detect_process_name('03. Analisis fisicoquimico de cerveza terminada 2026.xlsx'), 'integrado');
  assert.equal(detect_process_name('03. Analisis fisicoquimico de cerveza terminada 2026 COPY.xlsx'), 'integrado');
  // Compatibilidad retroactiva con nombres anteriores
  assert.equal(detect_process_name('REPOSOS_2026.xlsx'), 'reposos');
  assert.equal(detect_process_name('FERMENTACIONES 2026.xlsx'), 'fermentaciones');
  assert.equal(detect_process_name('INTEGRADO_2026 R1.xlsx'), 'integrado');

  // Simular hoja FILTROS con encabezado en fila 13 (índice 12)
  const filas_filtros = Array.from({ length: 15 }, () => []);
  filas_filtros[12] = ['Fecha', 'Turno', 'Analista', 'No. BBT', 'MARCA', 'E.A., °P RCI', 'pH RCI', 'Color'];
  filas_filtros[13] = ['6-Feb', 3, 'AESV', 'F-7', 'M ULTRA', -0.27, 3.99, 1.64];
  assert.equal(detect_header_row_index('FILTROS', 'integrado', filas_filtros), 12);

  // Simular hoja MICHELOB con encabezado en fila 6 (índice 5)
  const filas_michelob = Array.from({ length: 10 }, () => []);
  filas_michelob[5] = [null, 'Fecha', 'Turno', 'Analista QUAS', 'No. BBT', null, 'MARCA', 'EA (-0,22 a -0,72) RCI'];
  filas_michelob[6] = [null, '11-Nov', 2, 'AESV', 6, null, 'MICHELOB ULTRA', -0.23];
  assert.equal(detect_header_row_index('MICHELOB', 'integrado', filas_michelob), 5);

  // Guardas de mapeo Módulo 3: TAJIN AP(...), ESTRELLA TBU, PACIFICO SUAVE EBC (%)
  assert.equal(assign_excel_column_key('Alcohol AP(3.12-3.52)', 10, new Set()), 'ap');
  assert.equal(assign_excel_column_key('TBU', 15, new Set()), 'ibu');
  assert.notEqual(assign_excel_column_key('EBC(%)', 16, new Set()), 'ebc');
});
