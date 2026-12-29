/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * excel_import_row_extractor.js
 * Definición de esquemas de hoja LISTAS y extracción limpia de filas Excel.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { normalize_brand_key } from '../../utilidades_utils/especificaciones_pts/quality_semaphorization.js';
import { parsear_numero_seguro } from '../../utilidades_utils/nucleo_core/numeric_parser.js';

const MULTIMARCA_SHEETS = new Set(['AL LLENAR', 'MONITOREOS', 'MONITOREO', 'FILTROS', 'BD', 'CMF', 'RESTOS']);
const HEADER_PLACEHOLDER_STAFF = ['SUPERVISOR LAC', 'SUPERVISOR', 'OPERADOR QUAS', 'OPERADOR', 'ANALISTA', '—', '-', 'NAN', 'NONE'];

/**
 * Construye las columnas estándar de la pestaña LISTAS según el proceso cervecero.
 * @param {string} process_name - Proceso ('fermentaciones', 'reposos', 'integrado')
 * @param {Array<Array>} rows - Matriz cruda de filas de la hoja
 * @returns {Array<Object>} Definiciones de columnas
 */
export function build_listas_sheet_columns(process_name, rows) {
  if (process_name === 'fermentaciones') {
    const emo_label = String(rows[1]?.[11] || rows[0]?.[11] || 'EMO').trim();
    const emo_mosto_label = String(rows[1]?.[12] || rows[0]?.[12] || 'EMO MOSTO').trim();
    const factor_label = String(rows[1]?.[13] || rows[0]?.[13] || '').trim();
    return [
      { col_idx: 0, key: 'turno', label: 'TURNO' },
      { col_idx: 1, key: 'supervisor_lac', label: 'SUPERVISOR LAC' },
      { col_idx: 2, key: 'operador_quas', label: 'OPERADOR QUAS' },
      { col_idx: 4, key: 'marca', label: 'MARCA / PRODUCTO' },
      { col_idx: 5, key: 'ea_spec', label: 'E.A., °P (RCI)' },
      { col_idx: 6, key: 'ph_spec', label: 'pH (RCI)' },
      { col_idx: 7, key: 'color_spec', label: 'COLOR (RCI)' },
      { col_idx: 8, key: 'alc_peso_spec', label: 'ALCOHOL (% PESO)' },
      { col_idx: 9, key: 'alc_vol_spec', label: 'ALCOHOL (% V/V)' },
      { col_idx: 10, key: 'emo_spec', label: 'E.M.O., °P (RCI)' },
      { col_idx: 11, key: 'emo', label: emo_label },
      { col_idx: 12, key: 'emo_mosto', label: emo_mosto_label },
      { col_idx: 13, key: 'factor', label: factor_label }
    ];
  }
  if (process_name === 'reposos') {
    return [
      { col_idx: 0, key: 'turno', label: 'TURNO' },
      { col_idx: 1, key: 'supervisor_lac', label: 'SUPERVISOR LAC' },
      { col_idx: 2, key: 'operador_quas', label: 'OPERADOR QUAS' }
    ];
  }
  if (process_name === 'integrado') {
    return [
      { col_idx: 0, key: 'turno', label: 'TURNO' },
      { col_idx: 1, key: 'operador_quas', label: 'ANALISTAS' },
      { col_idx: 2, key: 'tanque', label: 'No. BBT' },
      { col_idx: 3, key: 'col_corona', label: 'MARCA CORONA' },
      { col_idx: 4, key: 'col_barrilito', label: 'BARRILITO' }
    ];
  }
  return [];
}

/**
 * Normaliza una celda individual extraída de una hoja Excel.
 */
function sanitize_excel_cell(raw_value, column_key, sheet_upper, row_index) {
  let cell_value = raw_value;
  if (cell_value instanceof Date) {
    cell_value = cell_value.toISOString().slice(0, 10);
  } else if (typeof cell_value === 'string') {
    cell_value = cell_value.trim();
    if (cell_value.includes('#REF!') || cell_value.includes('#VALUE!') || cell_value === '') {
      cell_value = null;
    } else if (!column_key.includes('fecha') && !column_key.includes('turno') && !column_key.includes('tanque') && !column_key.includes('sap')) {
      const numero_limpio = parsear_numero_seguro(cell_value);
      if (numero_limpio !== null) {
        cell_value = numero_limpio;
      }
    }
  }
  if ((column_key === 'supervisor_lac' || column_key === 'operador_quas') && typeof cell_value === 'string') {
    if (HEADER_PLACEHOLDER_STAFF.includes(cell_value.toUpperCase())) cell_value = null;
  }
  if (sheet_upper === 'LISTAS' && row_index === 1 && (column_key === 'emo' || column_key === 'emo_mosto' || column_key === 'factor')) {
    if (typeof cell_value === 'string') cell_value = null;
  }
  return cell_value !== undefined ? cell_value : null;
}

/**
 * Extrae todos los registros válidos de una pestaña Excel en el orden exacto de sus filas.
 * @param {Object} params - { rows, columns, sheet_name, sheet_upper, process_name, header_row_index }
 * @returns {{ records: Array<Object>, rows_count: number }}
 */
export function extract_sheet_records({ rows, columns, sheet_name, sheet_upper, process_name, header_row_index }) {
  const extracted_records = [];
  let consecutive_empty_rows = 0;
  const process_prefix = process_name.slice(0, 3).toUpperCase();
  const start_data_row = sheet_upper === 'LISTAS' ? 1 : header_row_index + 1;

  for (let row_index = start_data_row; row_index < rows.length; row_index += 1) {
    const current_row = rows[row_index];
    if (!current_row) {
      consecutive_empty_rows += 1;
      if (consecutive_empty_rows > 25) break;
      continue;
    }

    if (sheet_upper === 'LISTAS') {
      const tiene_valor = current_row.slice(0, 15).some(cell => cell !== null && cell !== undefined && String(cell).trim() !== '' && !String(cell).includes('#REF!'));
      if (!tiene_valor) {
        consecutive_empty_rows += 1;
        if (consecutive_empty_rows > 35) break;
        continue;
      }
    } else {
      let tiene_fecha = false;
      let datos_operacionales = 0;
      for (const column_item of columns) {
        const raw_val = current_row[column_item.col_idx];
        if (raw_val === null || raw_val === undefined) continue;
        const text_val = String(raw_val).trim();
        if (text_val === '' || text_val === 'None' || text_val.includes('#REF!') || text_val.includes('#VALUE!')) continue;
        if (column_item.key === 'fecha') {
          if (text_val !== '0' && text_val !== '-' && text_val !== '0.0') tiene_fecha = true;
        } else if (column_item.key !== 'marca') {
          if (text_val !== '0' && text_val !== '0.0' && text_val !== '0.00' && text_val !== '-' && text_val !== 'N/A') {
            datos_operacionales += 1;
          }
        }
      }
      if (!((tiene_fecha && datos_operacionales >= 1) || (!tiene_fecha && datos_operacionales >= 2))) {
        consecutive_empty_rows += 1;
        if (consecutive_empty_rows > 35) break;
        continue;
      }
    }

    consecutive_empty_rows = 0;
    const record_id = sheet_upper === 'LISTAS'
      ? `${process_prefix}_LISTAS_${row_index + 1}`
      : `${process_prefix}_${sheet_upper.replace(/[^A-Z0-9]+/g, '_')}_${row_index + 1}`;

    const record_object = {
      id: record_id,
      excel_row: row_index + 1,
      categoria: sheet_upper,
      pestaña: sheet_name,
      proceso: process_name
    };

    columns.forEach(column_item => {
      record_object[column_item.key] = sanitize_excel_cell(current_row[column_item.col_idx], column_item.key, sheet_upper, row_index);
    });

    if (record_object.marca && String(record_object.marca).trim() !== '') {
      record_object.marca = normalize_brand_key(record_object.marca);
    } else if (sheet_upper !== 'LISTAS' && !MULTIMARCA_SHEETS.has(sheet_upper)) {
      record_object.marca = normalize_brand_key(sheet_upper);
    }

    extracted_records.push(record_object);
  }

  return { records: extracted_records, rows_count: extracted_records.length };
}
