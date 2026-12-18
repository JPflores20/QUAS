/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * excel_import_parser.js
 * Lector y analizador sintáctico de libros Excel con soporte de esquemas dinámicos.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import * as XLSX from 'xlsx';
import { assign_excel_column_key } from './excel_column_mapper.js';
import {
  detect_process_name,
  detect_header_row_index,
  compute_sync_differences
} from './excel_import_comparator.js';
import {
  build_listas_sheet_columns,
  extract_sheet_records
} from './excel_import_row_extractor.js';
import { parse_mostos_workbook } from './excel_mostos_parser.js';

export { detect_process_name, detect_header_row_index, compute_sync_differences };

/**
 * Determina si una pestaña Excel es de sistema o resumen no analítico.
 * @param {string} sheet_upper - Nombre de hoja en mayúsculas
 * @returns {boolean}
 */
function es_hoja_ignorada_o_vacia(sheet_upper) {
  if (!sheet_upper || sheet_upper.startsWith('~$')) return true;
  if (sheet_upper === 'SIC' || sheet_upper.startsWith('HOJA') || sheet_upper.startsWith('SHEET')) return true;
  if (sheet_upper.startsWith('PTS') || sheet_upper.startsWith('CPK') || sheet_upper.startsWith('TABLA')) return true;
  return false;
}

/**
 * Construye las columnas dinámicas detectando encabezados combinados en 1-3 filas.
 * @param {Array<Array>} rows - Matriz de filas de la hoja
 * @param {number} header_row_index - Índice de encabezado detectado
 * @param {string} sheet_upper - Nombre de pestaña en mayúsculas
 * @returns {Array<Object>} Columnas mapeadas
 */
function detect_dynamic_sheet_columns(rows, header_row_index, sheet_upper) {
  const header_row = rows[header_row_index] || [];
  let max_columns_count = header_row.length;

  for (let row_index = header_row_index; row_index < Math.min(rows.length, header_row_index + 60); row_index += 1) {
    if (rows[row_index] && rows[row_index].length > max_columns_count) {
      max_columns_count = rows[row_index].length;
    }
  }

  const columns = [];
  const seen_keys = new Set();
  let is_after_factor_dilution = false;

  for (let col_index = 0; col_index < max_columns_count; col_index += 1) {
    let raw_label = header_row[col_index];
    if ((raw_label === null || raw_label === undefined || String(raw_label).trim() === '') && header_row_index >= 1) {
      raw_label = rows[header_row_index - 1]?.[col_index];
    }
    if ((raw_label === null || raw_label === undefined || String(raw_label).trim() === '') && header_row_index >= 2) {
      raw_label = rows[header_row_index - 2]?.[col_index];
    }
    if (sheet_upper === 'M.ULTRA' && col_index === 5 && (raw_label === null || String(raw_label).trim() === '')) {
      raw_label = 'MARCA';
    }
    let label_text = (raw_label !== null && raw_label !== undefined) ? String(raw_label).trim().replace(/\s+/g, ' ') : '';
    if (label_text.includes('1900-01') || label_text.includes('1899-')) label_text = 'FECHA MM/DD/AA';

    let column_contains_data = false;
    for (let row_index = header_row_index + 1; row_index < Math.min(rows.length, header_row_index + 60); row_index += 1) {
      const current_cell = rows[row_index]?.[col_index];
      if (current_cell !== null && current_cell !== undefined && String(current_cell).trim() !== '' && !String(current_cell).includes('#REF!')) {
        column_contains_data = true;
        break;
      }
    }
    if (!label_text && !column_contains_data) continue;

    const assigned_key = assign_excel_column_key(label_text, col_index, seen_keys, is_after_factor_dilution);
    if (assigned_key === 'fd') is_after_factor_dilution = true;
    seen_keys.add(assigned_key);
    columns.push({ col_idx: col_index, key: assigned_key, label: label_text });
  }

  return columns;
}

/**
 * Analiza un libro Excel completo y calcula diferencias respecto a los registros existentes.
 * @param {Object} workbook - Objeto Workbook de SheetJS
 * @param {string} filename - Nombre del archivo importado
 * @param {Array<Object>} [existing_records=[]] - Registros ya almacenados
 * @returns {Object} Resumen de sincronización, esquemas y registros
 */
export function parse_excel_workbook(workbook, filename, existing_records = []) {
  const process_name = detect_process_name(filename, workbook?.SheetNames || []);
  if (process_name === 'mostos') {
    const { schemas, full_records, sheets_summary } = parse_mostos_workbook(workbook);
    return compute_sync_differences(process_name, schemas, full_records, sheets_summary, existing_records);
  }
  const sheets_summary = [];
  const full_records = [];
  const schemas = {};

  workbook.SheetNames.forEach((sheet_name) => {
    const sheet_upper = sheet_name.trim().toUpperCase();
    if (es_hoja_ignorada_o_vacia(sheet_upper)) return;
    if (process_name === 'reposos' && sheet_upper === 'LISTAS') return;

    const worksheet = workbook.Sheets[sheet_name];
    if (worksheet && worksheet['!ref']) {
      try {
        const cell_range = XLSX.utils.decode_range(worksheet['!ref']);
        if (cell_range.e.r > 50000) {
          cell_range.e.r = 50000;
          worksheet['!ref'] = XLSX.utils.encode_range(cell_range);
        }
      } catch (range_error) {}
    }

    const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: null });
    if (!rows || rows.length < 2) return;

    const header_row_index = detect_header_row_index(sheet_upper, process_name, rows);
    const columns = sheet_upper === 'LISTAS'
      ? build_listas_sheet_columns(process_name, rows)
      : detect_dynamic_sheet_columns(rows, header_row_index, sheet_upper);

    if (columns.length === 0) return;
    schemas[sheet_upper] = columns.map(col_item => ({ col_idx: col_item.col_idx, key: col_item.key, label: col_item.label }));

    const { records, rows_count } = extract_sheet_records({
      rows,
      columns,
      sheet_name,
      sheet_upper,
      process_name,
      header_row_index
    });
    full_records.push(...records);
    sheets_summary.push({ name: sheet_name, cols_count: columns.length, rows_count });
  });

  return compute_sync_differences(process_name, schemas, full_records, sheets_summary, existing_records);
}
