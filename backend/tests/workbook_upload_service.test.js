/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * workbook_upload_service.test.js
 * Pruebas unitarias del servicio compartido de carga Excel (.xlsx/.xlsm) para botón VBA.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {
  es_buffer_excel_openxml_valido,
  detectar_proceso_desde_nombre,
  procesar_buffer_excel_quas,
  procesar_hojas_json_quas
} from '../src/servicios_services/sincronizacion_onedrive/workbook_upload_service.js';
import {
  extraer_clave_libro,
  fusionar_registros_historicos
} from '../src/servicios_services/sincronizacion_onedrive/workbook_merge_service.js';

test('Detección automática de proceso para los 3 libros maestros 2026 (.xlsx y .xlsm)', () => {
  assert.strictEqual(
    detectar_proceso_desde_nombre('01. Analisis fisicoquimico de cerveza en fermentación 2026.xlsm'),
    'fermentaciones'
  );
  assert.strictEqual(
    detectar_proceso_desde_nombre('02. Analisis fisicoquimico de cerveza en maduracion 2026.xlsx'),
    'reposos'
  );
  assert.strictEqual(
    detectar_proceso_desde_nombre('03. Analisis fisicoquimico de cerveza terminada 2026.xlsm'),
    'integrado'
  );
  assert.strictEqual(
    detectar_proceso_desde_nombre('libro_renombrado.xlsm', ['CORONA', 'FILTROS', 'AL LLENAR']),
    'integrado'
  );
});

test('Validación de firma binaria PK (OpenXML): acepta Excel real y rechaza texto arbitrario', () => {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([['FECHA', 'TANQUE', 'EA'], ['2026-04-15', '42', 4.4]]);
  XLSX.utils.book_append_sheet(wb, ws, 'CORONA');
  const excel_buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  assert.strictEqual(es_buffer_excel_openxml_valido(excel_buffer), true);
  assert.strictEqual(es_buffer_excel_openxml_valido(Buffer.from('no es un excel', 'utf8')), false);
  assert.strictEqual(es_buffer_excel_openxml_valido(null), false);
});

test('Procesador Excel QUAS: extrae filas únicas y esquemas sin escribir en Firestore', () => {
  const wb = XLSX.utils.book_new();
  const filas_corona = [
    ['BANNER CORONA'],
    ['FECHA', 'TURNO', 'TANQUE', 'MARCA', 'EA', 'pH', 'COLOR', 'AV', 'EMO', 'SAP'],
    ['2026-04-15', '1', '45', 'CORONA', 4.42, 4.18, 2.8, 4.5, 11.3, 'OK'],
    ['2026-04-16', '2', '46', 'CORONA', 4.38, 4.21, 2.75, 4.52, 11.25, 'OK']
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(filas_corona), 'CORONA');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['sistema']]), 'HOJA2');
  const excel_buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  const resultado = procesar_buffer_excel_quas(excel_buffer, {
    nombre_archivo: '01. Analisis fisicoquimico de cerveza en fermentación 2026.xlsm'
  });

  assert.strictEqual(resultado.proceso, 'fermentaciones');
  assert.strictEqual(resultado.hojas_procesadas, 1);
  assert.strictEqual(resultado.registros_totales.length, 2);
  assert.ok(Array.isArray(resultado.esquemas_detectados.CORONA));
  assert.ok(resultado.esquemas_detectados.CORONA.length >= 9);
});

test('Fusión mismo libro 2026: corregir 2 datos actualiza sin duplicar y detecta filas nuevas', () => {
  const nube_2026 = [
    { id: 'FER_CORONA_8', categoria: 'CORONA', fecha: '2026-04-15', ea: 45.0, ph: 4.2, excel_row: 8 },
    { id: 'FER_CORONA_9', categoria: 'CORONA', fecha: '2026-04-16', ea: 4.4, ph: 42.0, excel_row: 9 }
  ];
  const excel_corregido = [
    { id: 'FER_CORONA_8', categoria: 'CORONA', fecha: '2026-04-15', ea: 4.5, ph: 4.2, excel_row: 8 },
    { id: 'FER_CORONA_9', categoria: 'CORONA', fecha: '2026-04-16', ea: 4.4, ph: 4.2, excel_row: 9 },
    { id: 'FER_CORONA_10', categoria: 'CORONA', fecha: '2026-04-17', ea: 4.45, ph: 4.18, excel_row: 10 }
  ];

  const res = fusionar_registros_historicos(nube_2026, excel_corregido, '2026');
  assert.strictEqual(res.filas_actualizadas, 2, 'Debe actualizar exactamente las 2 filas corregidas');
  assert.strictEqual(res.filas_nuevas, 1, 'Debe detectar la 1 fila nueva sin duplicar las anteriores');
  assert.strictEqual(res.registros_fusionados.length, 3);
  assert.strictEqual(res.registros_fusionados.find(r => r.id === 'FER_CORONA_8').ea, 4.5);
});

test('Cambio de año (Excel 2027 nuevo en blanco) y Tomo 2: conserva 100% de 2026 sin borrar nada', () => {
  assert.strictEqual(extraer_clave_libro('01. Analisis fermentacion 2027.xlsm'), '2027');
  assert.strictEqual(extraer_clave_libro('01. Analisis fermentacion 2026 Parte 2.xlsm'), '2026_PARTE_2');

  const nube_2026 = [
    { id: 'FER_CORONA_8', categoria: 'CORONA', fecha: '2026-11-20', ea: 4.5, source_book: '2026' },
    { id: 'FER_CORONA_9', categoria: 'CORONA', fecha: '2026-11-21', ea: 4.4, source_book: '2026' }
  ];
  const nuevo_2027 = [
    { id: 'FER_CORONA_8', categoria: 'CORONA', fecha: '2027-01-03', ea: 4.48, excel_row: 8 },
    { id: 'FER_CORONA_9', categoria: 'CORONA', fecha: '2027-01-04', ea: 4.51, excel_row: 9 }
  ];

  const res = fusionar_registros_historicos(nube_2026, nuevo_2027, '2027');
  assert.strictEqual(res.filas_preservadas_otros_libros, 2, 'Debe conservar intactas todas las filas de 2026');
  assert.strictEqual(res.registros_fusionados.length, 4, 'Debe sumar 2026 + 2027 sin sobrescribir');
  assert.ok(res.registros_fusionados.some(r => r.id === 'FER_CORONA_8' && r.fecha === '2026-11-20'));
  assert.ok(res.registros_fusionados.some(r => r.id === 'FER_2027_CORONA_8' && r.fecha === '2027-01-03'));
});

test('Seguro anti-borrado accidental: reiniciar libro 2026 sin renombrarlo jamás borra el histórico', () => {
  const nube_2026 = Array.from({ length: 50 }, (_, idx) => ({
    id: `FER_CORONA_${idx + 8}`, categoria: 'CORONA', fecha: '2026-06-10', ea: 4.5, source_book: '2026'
  }));
  const plantilla_nueva_sin_renombrar = [
    { id: 'FER_CORONA_8', categoria: 'CORONA', fecha: '2027-01-02', ea: 4.42, excel_row: 8 },
    { id: 'FER_CORONA_9', categoria: 'CORONA', fecha: '2027-01-03', ea: 4.47, excel_row: 9 }
  ];

  const res = fusionar_registros_historicos(nube_2026, plantilla_nueva_sin_renombrar, '2026');
  assert.strictEqual(res.proteccion_anti_borrado, true, 'Debe activar protección anti-borrado');
  assert.strictEqual(res.clave_libro_aplicada, '2027', 'Debe inferir ciclo 2027 a partir de las fechas nuevas');
  assert.strictEqual(res.registros_fusionados.length, 52, 'Jamás debe perder las 50 filas previas');
});

test('Anti-duplicado entre libros: si un libro nuevo trae filas ya subidas en 2026, las omite y solo agrega lo nuevo', () => {
  const nube_2026 = [
    { id: 'FER_CORONA_8', proceso: 'fermentaciones', marca: 'CORONA', fecha: '2026-11-20', turno: 1, tanque: '12', ea: 4.5, ph: 4.1, source_book: '2026' },
    { id: 'FER_CORONA_9', proceso: 'fermentaciones', marca: 'CORONA', fecha: '2026-11-21', turno: 2, tanque: '14', ea: 4.4, ph: 4.2, source_book: '2026' }
  ];
  const copia_parte2_con_repetidas = [
    { id: 'FER_CORONA_3', proceso: 'fermentaciones', marca: 'CORONA', fecha: '2026-11-20', turno: 1, tanque: '12', ea: 4.5, ph: 4.1 },
    { id: 'FER_CORONA_4', proceso: 'fermentaciones', marca: 'CORONA', fecha: '2026-11-21', turno: 2, tanque: '14', ea: 4.4, ph: 4.2 },
    { id: 'FER_CORONA_5', proceso: 'fermentaciones', marca: 'CORONA', fecha: '2026-12-01', turno: 1, tanque: '18', ea: 4.3, ph: 4.15 }
  ];

  const res = fusionar_registros_historicos(nube_2026, copia_parte2_con_repetidas, '2026_PARTE_2');
  assert.strictEqual(res.filas_nuevas, 1, 'Debe detectar solo 1 fila realmente nueva y omitir las 2 repetidas');
  assert.strictEqual(res.registros_fusionados.length, 3, 'Total exacto: 2 previas + 1 nueva (0 duplicados)');
});

test('Office Script OneDrive (JSON): procesa hojas, convierte serial Excel 46352 y actualiza tomo 2026_N2 en sitio', () => {
  const parsed = procesar_hojas_json_quas([
    {
      nombre: 'CMF',
      filas: [
        ['BANNER CMF'],
        ['FECHA', 'TURNO', 'SUP LAC', 'OP QUAS', 'TANQUE', 'MARCA', 'E.A. °P (1 - 4)', 'pH (4 - 5.5)', 'Color SRM (3 - 8)'],
        [46352, 1, 'N', 'PRUEBA', 4, 'CMF', 3.0, 3.0, 3.0],
        [null, null, null, null, null, 'CMF', null, null, null]
      ]
    },
    { nombre: 'HOJA1', filas: [['TURNO'], [1]] }
  ], { nombre_archivo: '03. Analisis fisicoquimico de cerveza terminada.xlsx' });

  assert.strictEqual(parsed.proceso, 'integrado');
  assert.strictEqual(parsed.hojas_procesadas, 1);
  assert.strictEqual(parsed.registros_totales.length, 1);
  assert.strictEqual(parsed.registros_totales[0].fecha, '2026-11-26', 'Debe convertir serial Excel 46352 a 2026-11-26');
  assert.strictEqual(parsed.registros_totales[0].supervisor_lac, 'N');

  const nube_previa = [
    ...Array.from({ length: 25 }, (_, i) => ({
      id: `INT_CMF_${i + 8}`, proceso: 'integrado', categoria: 'CMF', fecha: '2026-10-01', tanque: i + 10, ea: 1.5, source_book: '2026'
    })),
    {
      id: 'INT_2026_N2_CMF_3', proceso: 'integrado', categoria: 'CMF', fecha: 46352, turno: 1,
      supervisor_lac: 'PRUEBA', operador_quas: 'PRUEBA', tanque: 4, marca: 'CMF', ea: 3.0, ph: 3.0, color: 3.0, source_book: '2026_N2'
    }
  ];

  const fusion = fusionar_registros_historicos(nube_previa, parsed.registros_totales, parsed.clave_libro);
  assert.strictEqual(fusion.clave_libro_aplicada, '2026_N2');
  assert.strictEqual(fusion.filas_actualizadas, 1, 'Debe detectar el cambio SUP LAC PRUEBA -> N y fecha 46352 -> 2026-11-26');
  assert.strictEqual(fusion.filas_nuevas, 0, 'No debe duplicar la fila');
  assert.strictEqual(fusion.registros_fusionados.length, 26, 'Debe preservar las 25 filas de 2026 + 1 actualizada de 2026_N2');
  const fila_upd = fusion.registros_fusionados.find(r => r.id === 'INT_2026_N2_CMF_3');
  assert.strictEqual(fila_upd.supervisor_lac, 'N');
  assert.strictEqual(fila_upd.fecha, '2026-11-26');
});
