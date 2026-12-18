/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * excel_column_mapper.js
 * Asignación determinista de claves analíticas normalizadas a partir de encabezados Excel.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

/**
 * Asigna una clave canónica normalizada para una columna del Excel según su encabezado.
 * @param {string} label - Rótulo de la columna
 * @param {number} col_idx - Índice de columna
 * @param {Set<string>} seen_keys - Claves ya vistas en la hoja
 * @param {boolean} is_after_fd - Bandera que indica si la columna está después del factor de dilución
 * @returns {string} Clave única normalizada
 */
export function assign_excel_column_key(label, col_idx, seen_keys, is_after_fd = false) {
  const label_upper = (label || '').toUpperCase().trim();
  if (label_upper === 'FD') return 'fd';
  if (!label) return `col_${col_idx}`;
  if (['0.35', '0.3', '0.4', '0.5'].includes(label)) return `col_${col_idx}`;

  // 1. Liberado en SAP antes de SAP genérico
  if (label_upper.includes('LIBERADO') && !seen_keys.has('liberado_sap')) return 'liberado_sap';

  // 2. SAP primero antes de cualquier coincidencia con AP (ej. 'N° SAP', 'SAP')
  if (label_upper.includes('SAP') && !seen_keys.has('sap')) return 'sap';

  // 3. Rangos de especificaciones antes de supervisores
  if (label_upper.includes('RANGO') || label_upper.includes('TARGET')) {
    const slug_key = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || (`col_${col_idx}`);
    return seen_keys.has(slug_key) ? `${slug_key}_${col_idx}` : slug_key;
  }

  // 4. Supervisor de Gobierno en Integrado
  if (label_upper.includes('SUPERVISOR GOBIERNO') || label_upper.includes('SUPERVISOR DEGOBIERNO') || label_upper.includes('SUPERVISORGOBIERNO')) {
    return 'supervisor_gobierno';
  }

  // 5. CO2 antes de cualquier chequeo de % v/v
  if ((label_upper.includes('CO2') || label_upper === 'CO2') && !seen_keys.has('co2')) return 'co2';

  // 6. Volumen BBT antes de tanque o alcohol volumen
  if ((label_upper.includes('VOLUMEN BBT') || label_upper.includes('VOLUMEN DE BBT') || label_upper === 'VOLUMEN') && !seen_keys.has('volumen_bbt')) {
    return 'volumen_bbt';
  }

  const compact = label_upper.replace(/[^A-Z0-9°]/g, '');
  const clean_spaces = label_upper.replace(/[\.\,\/]/g, ' ').replace(/\s+/g, ' ').trim();

  // 7. Columnas Proyectadas (Monitoreos en Reposos)
  if (label_upper.includes('EA PROY')) return 'ea_proy';
  if (label_upper.includes('COL PROY')) return 'col_proy';
  if (label_upper.includes('AV PROY') || ((compact === 'AV' || label_upper === 'A/V') && (seen_keys.has('col_proy') || seen_keys.has('ea_proy')))) return 'av_proy';

  // 8. Columnas de Gobierno / posterior a factor de dilución
  const es_emo_hdr = label_upper.includes('EMO') || compact.startsWith('EMO');
  if (is_after_fd || label_upper.includes('GOB')) {
    if (!es_emo_hdr && (label_upper.includes('EA') || compact.startsWith('EA') || label_upper.includes('EXTRACTO') || label_upper.includes('°P'))) return 'ea_gob';
    if (label_upper.includes('PH') || compact.startsWith('PH')) return 'ph_gob';
    if (label_upper.includes('COLOR')) return 'color_gob';
    if ((compact === 'AP' || compact === 'AW' || label_upper.includes('PESO') || label_upper.includes(' AP(')) && !label_upper.includes('SAP')) return 'ap_gob';
    if (compact === 'AV' || label_upper.includes('VOLUMEN') || label_upper.includes('V/V')) return 'av_gob';
  }

  // 9. Datos operacionales base
  if ((label_upper.includes('FECHA') || label_upper.includes('MM/DD')) && !seen_keys.has('fecha')) return 'fecha';
  if ((label_upper === 'TURNO' || label_upper === 'T' || label_upper.startsWith('TURNO')) && !seen_keys.has('turno')) return 'turno';

  // Supervisor LAC de laboratorio
  if ((label_upper === 'SUP LAC' || label_upper.includes('SUP LAC') || label_upper === 'SUPERVISOR' || label_upper.startsWith('SUP ') || label_upper.endsWith(' LAC')) &&
      !label_upper.includes('GOBIERNO') && !label_upper.includes('DEGOBIERNO') && !seen_keys.has('supervisor_lac')) {
    return 'supervisor_lac';
  }

  if ((label_upper.includes('OP') || label_upper.includes('ANALISTA')) && !seen_keys.has('operador_quas')) return 'operador_quas';
  if ((label_upper.includes('TCC') || label_upper.includes('BBT') || label_upper.includes('TANQUE')) && !seen_keys.has('tanque')) return 'tanque';
  if (label_upper.includes('MARCA') && !seen_keys.has('marca')) return 'marca';

  // E.M.O. y mosto
  if (label_upper.includes('EMO DIL')) return 'emo_dil';
  if (label_upper.includes('EMO FILTRO') || clean_spaces.includes('EMO FILTRO')) return 'emo_filtro';
  if (label_upper.includes('EMO MOSTO')) return 'emo_mosto';
  if ((label_upper.includes('EMO') || compact.startsWith('EMO')) && !seen_keys.has('emo')) return 'emo';

  // Parámetros analíticos estándar (soportando puntos como E.A., P.H., E.R., A.R.)
  if ((label_upper.includes('EA') || compact.startsWith('EA') || label_upper.includes('EXTRACTO') || label_upper === '°P') && !seen_keys.has('ea')) return 'ea';
  if ((label_upper.includes('PH') || compact.startsWith('PH')) && !seen_keys.has('ph')) return 'ph';
  if (label_upper.includes('COLOR') && !seen_keys.has('color')) return 'color';
  if (compact.includes('ABS430')) return 'abs_430';
  if (compact.includes('ABS700')) return 'abs_700';
  if (compact === 'AW' && !seen_keys.has('aw')) return 'aw';
  if ((compact === 'ER' || label_upper.includes('REAL')) && !seen_keys.has('er')) return 'er';
  if ((compact === 'AP' || label_upper.includes('PESO') || label_upper.includes('%W/W') || label_upper.startsWith('AP ') || label_upper.endsWith(' AP') || label_upper.includes(' AP(')) && !label_upper.includes('SAP') && !seen_keys.has('ap')) return 'ap';
  if ((compact === 'AV' || label_upper.includes('ALCOHOL (% V/V)') || label_upper.includes('V/V') || (label_upper.includes('VOLUMEN') && !label_upper.includes('BBT'))) && !seen_keys.has('av')) return 'av';
  if ((label_upper.includes('RDF') || label_upper.includes('GRF') || compact === 'AR') && !seen_keys.has('rdf')) return 'rdf';
  if ((label_upper.includes('HRS') || label_upper.includes('HORAS')) && !seen_keys.has('hrs')) return 'hrs';
  if ((label_upper === 'O2' || label_upper === 'OD' || label_upper.includes('OXIGENO') || label_upper.includes('OXÍGENO')) && !seen_keys.has('o2')) return 'o2';
  if (label_upper.includes('EBC') && label_upper.includes('%')) return 'ebc_pct';
  if (label_upper === 'EBC' && !label_upper.includes('%') && !seen_keys.has('ebc')) return 'ebc';
  if ((compact === 'CI' || label_upper === 'CI' || clean_spaces === 'CI') && !seen_keys.has('ci')) return 'ci';
  if ((compact === 'RCI' || label_upper === 'RCI' || clean_spaces === 'RCI') && !seen_keys.has('rci')) return 'rci';
  if (label_upper.includes('CORE') && !seen_keys.has('core')) return 'core';
  if (label_upper.includes('OBS') && !seen_keys.has('observaciones')) return 'observaciones';

  // Integrado / Gobierno
  if (label_upper.includes('MES') && !seen_keys.has('mes')) return 'mes';
  if (label_upper.includes('SEMANA') && !seen_keys.has('semana')) return 'semana';
  if ((label_upper.includes('AÑO') || label_upper.includes('ANO')) && !seen_keys.has('ano')) return 'ano';
  if (label_upper.includes('FILTRO') && !seen_keys.has('filtro')) return 'filtro';
  if (label_upper.includes('LOTE SILICA') || label_upper.includes('LOTE DE SILICA')) return 'lote_silica';
  if (label_upper.includes('LOTE') && !seen_keys.has('lote')) return 'lote';
  if (label_upper.includes('RELACION SILICA')) return 'relacion_silica';
  if (label_upper.includes('GR SILICA')) return 'gr_silica';
  if (label_upper.includes('CONDUCTIVIDAD')) return 'conductividad';
  if (label_upper.includes('TURBIEDAD') || compact.includes('UH') || compact.includes('UHS')) return 'turbiedad';
  if (label_upper.includes('POLIFENOL') && !seen_keys.has('polifenoles')) return 'polifenoles';
  if ((label_upper.includes('IBU') || label_upper.includes('AMARGOR') || label_upper.includes('TBU')) && !seen_keys.has('ibu')) return 'ibu';
  if (label_upper.includes('NIBEM') && !seen_keys.has('nibem')) return 'nibem';
  if (label_upper.includes('ITT') && !seen_keys.has('itts')) return 'itts';

  const slug_fallback = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || (`col_${col_idx}`);
  let final_key = slug_fallback;
  if (seen_keys.has(final_key)) final_key = `${slug_fallback}_${col_idx}`;
  return final_key;
}
