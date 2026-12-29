/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * header_limits_parser.js
 * Extracción automática de límites de especificación desde encabezados Excel y
 * caché de herencia de 2 pasadas (Monomarca -> Multimarca).
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

const MULTIMARCA_NAMES = new Set(['CMF', 'FILTROS', 'FILTRO', 'MONITOREOS', 'MONITOREO', 'AL LLENAR', 'LLENAR', 'BD', 'RESTOS', 'LISTAS']);

/** Mapea clave/etiqueta de columna a la clave de especificación PTS correspondiente. */
export function map_column_to_spec_key(column_key = '', column_label = '') {
  const key_lower = String(column_key || '').toLowerCase().trim();
  const label_lower = String(column_label || '').toLowerCase().trim();
  if (label_lower === 'ebc(%)' || label_lower === 'ebc (%)' || label_lower.includes('ebc(%)')) return null;

  if (key_lower === 'emo_dil' || label_lower.includes('emo dil') || key_lower === 'emo' || label_lower.startsWith('emo') || label_lower.includes('e.m.o')) return 'emo';
  if (key_lower === 'ea_gob' || key_lower === 'ea_proy' || key_lower === 'ea' || key_lower === 'extracto_aparente' || label_lower.startsWith('ea') || label_lower.includes('e.a.') || (label_lower.includes('extracto') && !label_lower.includes('real'))) return 'extracto_aparente';
  if (key_lower === 'er' || label_lower === 'er' || label_lower.includes('extracto real')) return 'er';
  if (key_lower === 'ph_gob' || key_lower === 'ph' || label_lower.startsWith('ph') || label_lower.includes('p.h')) return 'ph';
  if (key_lower === 'color_gob' || key_lower === 'col_proy' || key_lower === 'color' || label_lower.includes('color') || label_lower.startsWith('col ')) return 'color';
  if ((key_lower === 'ap_gob' || key_lower === 'ap' || key_lower === 'alcohol_peso' || label_lower.includes('peso') || label_lower.includes('%w/w') || label_lower.includes(' ap(')) && !key_lower.includes('sap') && !label_lower.includes('sap')) return 'alcohol_peso';
  if (key_lower === 'av_gob' || key_lower === 'av_proy' || key_lower === 'av' || key_lower === 'alcohol_volumen' || label_lower.includes('v/v') || label_lower === 'a/v' || (label_lower.includes('alcohol') && !label_lower.includes('peso'))) return 'alcohol_volumen';
  if (key_lower.includes('rdf') || label_lower.includes('rdf') || label_lower.includes('grf')) return 'rdf';
  if (key_lower.includes('co2') || label_lower.includes('co2')) return 'co2';
  if (key_lower.includes('turb') || label_lower.includes('turb') || label_lower.includes('uh') || label_lower.includes('u.h')) return 'turbiedad';
  if (key_lower === 'o2' || label_lower.includes('oxigeno') || label_lower.includes('oxígeno') || label_lower.includes('o2')) return 'o2';
  if (key_lower === 'aire' || label_lower.includes('aire')) return 'aire';
  return null;
}

/**
 * Extrae límites de rango Verde desde el texto de un encabezado Excel.
 * @param {string} header_text - Encabezado de columna
 * @returns {{ min: number, max: number, yellow_top: number|null, unidirectional: boolean }|null}
 */
export function extract_header_limits(header_text) {
  if (!header_text || typeof header_text !== 'string') return null;
  const cleaned_text = header_text
    .replace(/[\u2212\uFE63\uFF0D]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(\d),(\d)/g, '$1.$2');
  if (!cleaned_text) return null;
  const normalized_text = cleaned_text.toLowerCase();

  // Caso 1: Límite unidireccional <= X o ≤ X (opcionalmente con tope amarillo)
  const unidirectional_match = normalized_text.match(/(?:<=|≤|<)\s*(\d+(?:\.\d+)?)(?:\s*(?:a|-|to)\s*(\d+(?:\.\d+)?))?/);
  if (unidirectional_match) {
    const value_max = parseFloat(unidirectional_match[1]);
    const value_top = unidirectional_match[2] ? parseFloat(unidirectional_match[2]) : null;
    if (!isNaN(value_max) && value_max > 0) {
      return {
        min: 0,
        max: value_max,
        yellow_top: (value_top !== null && !isNaN(value_top) && value_top > value_max) ? value_top : null,
        unidirectional: true
      };
    }
  }

  // Caso 2: Rango bilateral "(min a max)" — si coexisten EBC y SRM/ASBC, priorizar SRM/ASBC (unidad de la columna Color)
  const all_parens = Array.from(normalized_text.matchAll(/\(([^)]+)\)/g)).map(m => m[1]);
  const srm_paren = all_parens.find(txt => txt.includes('srm') || txt.includes('asbc'));
  const scopes_to_try = srm_paren
    ? [srm_paren, ...all_parens.filter(txt => txt !== srm_paren)]
    : (all_parens.length > 0 ? all_parens : [normalized_text]);

  for (const scope_text of scopes_to_try) {
    const bilateral_match = scope_text.match(/(-?\d+(?:\.\d+)?)\s*(?:%|°p|p|ebc|srm|asbc|uh|ppb)?\s*(?:a|to|–|—|-)\s*(-?\d+(?:\.\d+)?)/);
    if (bilateral_match) {
      const first_bound = parseFloat(bilateral_match[1]);
      const second_bound = parseFloat(bilateral_match[2]);
      if (!isNaN(first_bound) && !isNaN(second_bound) && Math.abs(first_bound - second_bound) > 0.0001) {
        return {
          min: Math.min(first_bound, second_bound),
          max: Math.max(first_bound, second_bound),
          yellow_top: null,
          unidirectional: false
        };
      }
    }
  }
  return null;
}

/**
 * Construye una especificación completa a partir de límites extraídos del encabezado.
 * @param {string} header_label - Texto del encabezado
 * @param {string} spec_key - Clave del parámetro
 * @param {Object|null} base_spec - Especificación PTS base
 * @returns {Object|null}
 */
export function build_spec_from_header_limits(header_label, spec_key, base_spec) {
  const parsed = extract_header_limits(header_label);
  if (!parsed) return null;
  const label_upper = String(header_label || '').toUpperCase();

  // Guardas anti-placeholder de plantilla (Módulo 3)
  if (base_spec) {
    if (spec_key === 'ph' && Math.abs(parsed.min - 4.19) < 0.01 && Math.abs(parsed.max - 4.85) < 0.01) return null;
    if (spec_key === 'rdf' && Math.abs(parsed.min) < 0.01 && Math.abs(parsed.max - 100) < 0.01) return null;
    if (!parsed.yellow_top && Math.abs(Number(base_spec.min) - parsed.min) <= 0.02 && Math.abs(Number(base_spec.max) - parsed.max) <= 0.02) {
      return null;
    }
  }

  // Caso BUDWEISER Color EBC vs SRM
  if (spec_key === 'color' && label_upper.includes('EBC') && parsed.min > 0 && parsed.max <= 4.0) {
    return {
      ...(base_spec || {}),
      min: parsed.min, target: Number(((parsed.min + parsed.max) / 2).toFixed(2)), max: parsed.max,
      yellow_min_inf: Number((parsed.min - 0.1).toFixed(2)), yellow_max_inf: parsed.min,
      yellow_min_sup: parsed.max, yellow_max_sup: Number((parsed.max + 0.1).toFixed(2)),
      red_min: Number((parsed.min - 0.1).toFixed(2)), red_max: Number((parsed.max + 0.1).toFixed(2)),
      has_5_val: true, unit: 'EBC', from_header: true
    };
  }

  // Caso unidireccional (Turbiedad UH / EBC, Oxígeno ppb)
  if (parsed.unidirectional || (parsed.min === 0 && (spec_key === 'turbiedad' || spec_key === 'o2'))) {
    let yellow_upper = parsed.yellow_top;
    if (yellow_upper == null) {
      if (spec_key === 'o2') yellow_upper = parsed.max >= 50 ? Math.round(parsed.max * 1.4) : 50;
      else if (label_upper.includes('EBC') && parsed.max <= 5) yellow_upper = Number((parsed.max * 1.3).toFixed(2));
      else yellow_upper = parsed.max <= 18 ? 25 : Math.round(parsed.max * 1.3);
    }
    return {
      ...(base_spec || {}),
      min: 0, target: Number((parsed.max / 2).toFixed(2)), max: parsed.max,
      yellow_min_inf: -999999, yellow_max_inf: -999999, yellow_min_sup: parsed.max, yellow_max_sup: yellow_upper,
      red_min: 0, red_max: yellow_upper, has_5_val: true, unidirectional: true,
      unit: base_spec?.unit || (spec_key === 'o2' ? 'ppb' : 'UH'), from_header: true
    };
  }

  // Caso bilateral definido por encabezado
  const tolerance_delta = Number(((parsed.max - parsed.min) * 0.1).toFixed(4));
  return {
    ...(base_spec || {}),
    min: parsed.min, target: Number(((parsed.min + parsed.max) / 2).toFixed(3)), max: parsed.max,
    yellow_min_inf: Number((parsed.min - tolerance_delta).toFixed(4)), yellow_max_inf: parsed.min,
    yellow_min_sup: parsed.max, yellow_max_sup: Number((parsed.max + tolerance_delta).toFixed(4)),
    red_min: Number((parsed.min - tolerance_delta).toFixed(4)), red_max: Number((parsed.max + tolerance_delta).toFixed(4)),
    has_5_val: false, unit: base_spec?.unit || '', from_header: true
  };
}

/**
 * PASADA 1: construye caché de reglas de encabezado por marca para herencia a hojas Multimarca.
 * @param {Object} process_schemas - Esquemas de columnas por hoja
 * @param {Function} normalize_brand_fn - Normalizador de marca
 * @param {Function} get_brand_specs_fn - Consultor de catálogo PTS
 * @param {string} process_name - Proceso activo
 * @returns {Object} Mapa `MARCA|PARAMETRO -> especificación`
 */
export function build_workbook_header_limits_cache(process_schemas, normalize_brand_fn, get_brand_specs_fn, process_name) {
  const limits_cache = {};
  if (!process_schemas || typeof process_schemas !== 'object') return limits_cache;

  for (const [sheet_name, sheet_columns] of Object.entries(process_schemas)) {
    const sheet_upper = String(sheet_name || '').trim().toUpperCase();
    if (!Array.isArray(sheet_columns) || MULTIMARCA_NAMES.has(sheet_upper)) continue;
    if (sheet_upper.startsWith('HOJA') || sheet_upper.startsWith('SHEET') || sheet_upper.startsWith('PTS') || sheet_upper.startsWith('CPK') || sheet_upper === 'SIC') continue;

    const brand_key = normalize_brand_fn(sheet_upper);
    const base_brand_specs = get_brand_specs_fn(brand_key, process_name);

    for (const column_def of sheet_columns) {
      const spec_key = map_column_to_spec_key(column_def.key, column_def.label);
      if (!spec_key) continue;
      const header_override = build_spec_from_header_limits(column_def.label, spec_key, base_brand_specs?.[spec_key]);
      if (header_override) limits_cache[`${brand_key}|${spec_key}`] = header_override;
    }
  }
  return limits_cache;
}
