/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * data_cache_fallback.js
 * En esta parte implementé la deduplicación de registros y detección de corrupción estructural
 * para los datasets sincronizados exclusivamente desde Cloud Firestore.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

/**
 * Deduplica registros analíticos garantizando que ninguna muestra física se repita.
 * @param {Array<Object>} records_list - Lista de registros brutos
 * @returns {Array<Object>} Lista de registros únicos sin duplicados
 */
export function deduplicate_records(records_list) {
  if (!Array.isArray(records_list)) return [];
  const seen_ids = new Set();
  const seen_keys = new Set();
  const unique_results = [];

  for (let record_index = 0; record_index < records_list.length; record_index += 1) {
    const current_record = records_list[record_index];
    if (!current_record) continue;

    const record_id = current_record.id || current_record._id;
    if (record_id) {
      if (seen_ids.has(record_id)) continue;
      seen_ids.add(record_id);
      unique_results.push(current_record);
      continue;
    }

    const category_name = (current_record.categoria || current_record.pestaña || '').trim().toUpperCase();
    const excel_row_num = current_record.excel_row;
    if (excel_row_num !== undefined && excel_row_num !== null && excel_row_num !== '') {
      const row_key = `${category_name}::${excel_row_num}`;
      if (seen_keys.has(row_key)) continue;
      seen_keys.add(row_key);
      unique_results.push(current_record);
      continue;
    }

    const record_signature = [
      category_name, current_record.fecha, current_record.turno, current_record.tanque,
      current_record.marca, current_record.ea, current_record.ph, current_record.color
    ].join('|');
    if (seen_keys.has(record_signature)) continue;
    seen_keys.add(record_signature);
    unique_results.push(current_record);
  }
  return unique_results;
}

/**
 * Valida si un dataset almacenado previamente está corrupto o sufre duplicación masiva.
 * No impone límites fijos de filas para no invalidar nunca cargas legítimas futuras (2026/2027+).
 * @param {string} process_name - Nombre del proceso cervecero
 * @param {Array<Object>} records_list - Registros almacenados
 * @returns {boolean} True solo si el dataset es estructuralmente inválido o masivamente duplicado
 */
export function es_dataset_obsoleto(process_name, records_list) {
  if (!records_list || !Array.isArray(records_list) || records_list.length === 0) return false;
  const primera_muestra = records_list.find(registro => registro && typeof registro === 'object');
  if (!primera_muestra) return true;

  const tiene_campos_base = Boolean(
    primera_muestra.marca ||
    primera_muestra.categoria ||
    primera_muestra.pestaña ||
    primera_muestra.fecha
  );
  if (!tiene_campos_base) return true;

  if (records_list.length >= 20) {
    const registros_unicos = deduplicate_records(records_list);
    if (registros_unicos.length < records_list.length * 0.65) return true;
  }
  return false;
}
