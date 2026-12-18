/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * excel_import_comparator.js
 * Detección inteligente de procesos/encabezados (Módulo 3) y cálculo diferencial de cambios.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

const HEADER_KEYWORDS = [
  'FECHA', 'MM/DD', 'TURNO', 'SUPERVISOR', 'SUP LAC', 'OPERADOR', 'ANALISTA',
  'TCC', 'BBT', 'TANQUE', 'FILTRO', 'MARCA', 'E.A.', 'EA', 'PH', 'COLOR',
  'ALCOHOL', 'E.M.O', 'EMO', 'RDF', 'GRF', 'TURBIEDAD', 'CO2', 'OXIGENO'
];

/**
 * Detecta el nombre del proceso ('fermentaciones', 'reposos', 'integrado') según el archivo.
 * Soporta nombres oficiales como "03. Analisis fisicoquimico de cerveza terminada 2026".
 * @param {string} filename - Nombre del archivo subido
 * @returns {string} Proceso identificado
 */
export function detect_process_name(filename = '', sheet_names = []) {
  const up = String(filename || '').toUpperCase();
  const sheets_up = (sheet_names || []).map(s => String(s || '').trim().toUpperCase());
  if (up.includes('MOSTO') || up.includes('RESULTADOS') || sheets_up.includes('RESULTADOS')) return 'mostos';
  if (up.includes('FERMENT') || up.includes('FERM') || up.startsWith('01.') || up.includes('01.')) return 'fermentaciones';
  if (up.includes('REPOSO') || up.includes('MADUR') || up.startsWith('02.') || up.includes('02.')) return 'reposos';
  if (up.includes('INTEGRA') || up.includes('TERMINAD') || up.includes('BBT') || up.includes('BRILLANTE') || up.startsWith('03.') || up.includes('03.')) return 'integrado';
  const location_hash = typeof window !== 'undefined' ? (window.location?.hash || '') : '';
  if (location_hash.includes('mosto')) return 'mostos';
  if (location_hash.includes('reposos') || location_hash.includes('maduracion')) return 'reposos';
  if (location_hash.includes('integrado') || location_hash.includes('terminada')) return 'integrado';
  return 'fermentaciones';
}

/**
 * Detecta dinámicamente la fila donde se ubican los encabezados (filas 1..15) por puntuación,
 * soportando Fila 1 (LISTAS), Fila 6 (MICHELOB), Fila 7 (Monomarca) y Fila 13 (FILTROS).
 * @param {string} sheet_name_upper - Nombre de la hoja en mayúsculas
 * @param {string} process_name - Proceso identificado
 * @param {Array<Array>} rows - Filas crudas del Excel
 * @returns {number} Índice de la fila cabecera (0-indexed)
 */
export function detect_header_row_index(sheet_name_upper, process_name, rows) {
  if (sheet_name_upper === 'LISTAS') return 0;
  if (!Array.isArray(rows) || rows.length === 0) return 6;

  let best_row = -1;
  let best_score = 0;
  const max_scan = Math.min(rows.length, 15);

  for (let r = 0; r < max_scan; r++) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;
    let score = 0;
    let num_dates = 0;
    let num_pure = 0;

    for (let c = 0; c < Math.min(row.length, 30); c++) {
      const cell = row[c];
      if (cell === null || cell === undefined || cell === '') continue;
      if (cell instanceof Date) {
        num_dates++;
        continue;
      }
      if (typeof cell === 'number') {
        if (cell >= 36526 && cell <= 73050) num_dates++;
        else num_pure++;
        continue;
      }
      const txt = String(cell).trim().toUpperCase().replace(/\s+/g, ' ');
      if (!txt) continue;
      if (HEADER_KEYWORDS.some(kw => txt.includes(kw))) {
        score++;
        if (txt.includes('FECHA') || txt === 'MARCA' || txt.includes('E.A') || txt.includes('E.M.O')) {
          score++;
        }
      }
    }

    // Evitar confundir una fila de datos reales (con fechas y números) con la fila de encabezado
    if (num_dates >= 1 && num_pure >= 3 && score < 3) continue;
    if (score >= 2 && score >= best_score) {
      best_score = score;
      best_row = r;
    }
  }

  if (best_row >= 0) return best_row;

  // Respaldo clásico si la hoja no tiene texto estándar en las primeras 15 filas
  const first_row = rows[0] || [];
  const has_row0 = first_row.some(cell_value => cell_value && ['TURNO', 'SUPERVISOR', 'OPERADOR', 'FECHA', 'TCC', 'MARCA'].some(kw => String(cell_value).toUpperCase().includes(kw)));
  return has_row0 ? 0 : 6;
}

/**
 * Compara los registros entrantes con los existentes para clasificar en nuevos, modificados o sin cambios.
 */
export function compute_sync_differences(process_name, schemas, full_records, sheets_summary, existing_records) {
  const get_signature = (record) => {
    const category_str = (record.categoria || record.pestaña || '').trim().toUpperCase();
    const fecha_str = (record.fecha || '').trim();
    const turno_str = (record.turno || '').trim();
    const tanque_str = (record.tanque || '').trim();
    return (fecha_str && turno_str && tanque_str) ? `${category_str}::${fecha_str}::${turno_str}::${tanque_str}` : record.id;
  };

  const existing_by_signature = new Map(existing_records.map(record => [get_signature(record), record]));
  const existing_by_identifier = new Map(existing_records.map(record => [record.id, record]));

  const new_records = [];
  const modified_records = [];
  const unchanged_records = [];

  if (existing_records.length === 0) {
    new_records.push(...full_records);
  } else {
    for (const record_item of full_records) {
      const record_signature = get_signature(record_item);
      const previous_record = existing_by_signature.get(record_signature) || existing_by_identifier.get(record_item.id);
      if (!previous_record) {
        new_records.push(record_item);
      } else {
        let is_modified = false;
        const all_keys = new Set([...Object.keys(record_item), ...Object.keys(previous_record)]);
        for (const key_name of all_keys) {
          if (key_name === '_last_synced_at' || key_name === 'id' || key_name === 'excel_row') continue;
          const val_current = (record_item[key_name] === null || record_item[key_name] === undefined) ? '' : String(record_item[key_name]).trim();
          const val_previous = (previous_record[key_name] === null || previous_record[key_name] === undefined) ? '' : String(previous_record[key_name]).trim();
          if (val_current !== val_previous) {
            is_modified = true;
            break;
          }
        }
        if (is_modified) modified_records.push(record_item);
        else unchanged_records.push(record_item);
      }
    }
  }

  return { process_name, schemas, full_records, sheets_summary, existing_records, new_records, modified_records, unchanged_records };
}
