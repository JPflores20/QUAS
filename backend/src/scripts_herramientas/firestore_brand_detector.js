/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * firestore_brand_detector.js
 * Normalización de marcas cerveceras y detección dinámica de fila de encabezado en Backend.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

const BACKEND_HEADER_KEYWORDS = [
  'FECHA', 'MM/DD', 'TURNO', 'SUPERVISOR', 'SUP LAC', 'OPERADOR', 'ANALISTA',
  'TCC', 'BBT', 'TANQUE', 'FILTRO', 'MARCA', 'E.A.', 'EA', 'PH', 'COLOR',
  'ALCOHOL', 'E.M.O', 'EMO', 'RDF', 'GRF', 'TURBIEDAD', 'CO2', 'OXIGENO'
];

/**
 * Normaliza nombres y siglas de marca a su clave canónica de catálogo.
 * @param {string} raw_brand - Nombre crudo de marca leído desde Excel
 * @returns {string} Clave canónica normalizada
 */
export function normalize_brand_key(raw_brand) {
  if (!raw_brand || typeof raw_brand !== 'string') return 'CORONA';
  const brand_upper = raw_brand.trim().toUpperCase().replace(/\s+/g, ' ');
  const brand_compact = brand_upper.replace(/[.\s]/g, '');

  if (brand_upper.includes('GOLDEN')) return 'COR GOLDEN LIGHT';
  if (brand_upper.includes('SAL LIMON') || brand_upper.includes('SAL Y LIMON') || brand_upper.includes('LIMON Y SAL') || brand_upper.includes('LIMON & SAL') || brand_upper.includes('LIMÓN & SAL') || brand_upper === 'LIMON' || brand_upper === 'LIMÓN') return 'SAL LIMON';
  if (brand_upper.includes('BASE PIÑA') || brand_upper.includes('BASE PINA') || brand_upper === 'PIÑA' || brand_upper === 'PINA') return 'BASE PIÑA';
  if (brand_upper.includes('TAJIN') || brand_upper.includes('TAJÍN')) return 'TAJIN';
  if (brand_upper.includes('VICKY') || brand_upper === 'VICKY CHAMOY') return 'VICKY CHAMOY';
  if (brand_upper.includes('MANGO') || brand_upper.includes('CHAMOY')) return 'MANGO CHAMOY';
  if (brand_upper === 'CMF') return 'CMF';

  if (brand_upper.includes('PACIFICO SUAVE') || brand_upper.includes('PACÍFICO SUAVE') || brand_upper.includes('PAC SUAVE') || brand_upper.includes('P.SUAVE') || brand_upper.includes('PAC_SUAVE') || brand_upper.includes('SUAVE')) return 'PACIFICO SUAVE';
  if (brand_upper.includes('PACIFICO LIGHT') || brand_upper.includes('PACIFICO LIGTH') || brand_upper.includes('PACÍFICO LIGHT') || brand_upper.includes('PAC LIGHT') || brand_upper.includes('P.LIGHT') || brand_upper.includes('PAC_LIG') || brand_upper.includes('PACIFICO L') || brand_upper.includes('P.LIG') || brand_upper === 'PL') return 'PACIFICO LIGHT';
  if (brand_upper.includes('PACIFICO') || brand_upper.includes('PACÍFICO') || brand_upper.includes('PAC CLARA') || brand_upper === 'PAC' || brand_upper.startsWith('PAC ')) return 'PACIFICO';
  if (brand_upper.includes('CORONA LIGHT') || brand_upper.includes('CLSH') || brand_upper.includes('CORONA L') || brand_upper.includes('CLS') || brand_upper.includes('SHINE') || brand_upper.includes('COR LIGHT')) return 'CORONA LIGHT';
  const es_otra_marca_europa = brand_upper.includes('MODELO') || brand_upper.includes('NEGRA') || brand_upper.includes('PACIFICO') || brand_upper.includes('ESTRELLA');
  if (!es_otra_marca_europa && (brand_upper.includes('CORONA E') || brand_upper.includes('COE') || brand_upper.includes('EUROPA') || brand_upper === 'CE')) return 'CORONA E';
  if (brand_upper.includes('CORONA') || brand_upper === 'COR' || brand_upper === 'CO' || brand_upper === 'CORE' || brand_upper === 'CEU') return 'CORONA';
  if (brand_upper.includes('VICTORIA') || brand_upper.includes('VIICT') || brand_upper === 'VIC' || brand_upper.startsWith('VIC ')) return 'VICTORIA';
  if (brand_upper.includes('MODELO PURA MALTA') || brand_upper.includes('PURA MALTA') || brand_upper.includes('MODELO PM') || brand_compact === 'MPM' || brand_compact === 'MODELOPM' || brand_upper === 'PM') return 'MODELO PM';
  if (brand_upper.includes('CHOCOLATE') || brand_upper === 'CHOCO') return 'CHOCOLATE NEGRA';
  if (brand_upper.includes('NEGRA MODELO') || brand_upper.includes('MODELO NEGRA') || brand_upper.includes('N.MODELO') || brand_upper.includes('NEGRA') || brand_compact === 'NM' || brand_upper === 'N MOD' || brand_upper === 'NE MO') return 'NEGRA MODELO';
  if (brand_upper.includes('MODELO') || brand_upper.includes('MOD ESP') || brand_upper === 'MOD' || brand_upper === 'MO' || brand_upper.startsWith('MOD ')) return 'MODELO';
  if (brand_upper.includes('MICHELOB') || brand_upper.includes('MCHELOB') || brand_upper.includes('MICHLOB') || brand_upper.includes('ULTRA') || brand_upper.includes('UTRA') || brand_compact === 'MU') return 'MICHELOB ULTRA';
  if (brand_upper.includes('BUD LIGHT') || brand_upper.includes('BUD LIGTH') || brand_upper.includes('BUDLIGHT') || brand_upper === 'BUD L' || brand_compact === 'BL' || brand_upper.startsWith('BL ')) return 'BUD LIGHT';
  if (brand_upper.includes('BUDWEISER') || brand_upper.includes('BUDWUEISER') || brand_upper === 'BW') return 'BUDWEISER';
  if (brand_upper.includes('BARRILITO') || brand_upper.includes('BARRIL') || brand_upper.includes('BARROL') || brand_upper === 'BARR' || brand_upper === 'BAR' || brand_upper.startsWith('BAR ')) return 'BARRILITO';
  if (brand_upper.includes('ESTRELLA') || brand_upper === 'EST J' || brand_upper === 'EST' || brand_upper.startsWith('EST ')) return 'ESTRELLA';
  if (brand_upper.includes('FLY') || brand_upper.includes('FISH')) return 'FLYING FISH';
  return brand_upper;
}

/**
 * Detecta dinámicamente la fila de encabezado (filas 1..15) por puntuación (Módulo 3).
 * @param {string} sheet_upper - Nombre de la pestaña en mayúsculas
 * @param {Array<Array>} rows - Matriz de filas de la hoja
 * @returns {number} Índice base cero de la fila de encabezado
 */
export function detect_header_row_index_backend(sheet_upper, rows) {
  if (sheet_upper === 'LISTAS') return 0;
  if (!Array.isArray(rows) || rows.length === 0) return 6;

  let best_row_index = -1;
  let best_row_score = 0;
  const max_scan_rows = Math.min(rows.length, 15);

  for (let row_index = 0; row_index < max_scan_rows; row_index += 1) {
    const current_row = rows[row_index];
    if (!Array.isArray(current_row)) continue;
    let row_score = 0;
    let date_cells_count = 0;
    let numeric_cells_count = 0;

    for (let col_index = 0; col_index < Math.min(current_row.length, 30); col_index += 1) {
      const cell_value = current_row[col_index];
      if (cell_value === null || cell_value === undefined || cell_value === '') continue;
      if (cell_value instanceof Date) { date_cells_count += 1; continue; }
      if (typeof cell_value === 'number') {
        if (cell_value >= 36526 && cell_value <= 73050) date_cells_count += 1;
        else numeric_cells_count += 1;
        continue;
      }
      const normalized_cell = String(cell_value).trim().toUpperCase().replace(/\s+/g, ' ');
      if (!normalized_cell) continue;
      if (BACKEND_HEADER_KEYWORDS.some(keyword => normalized_cell.includes(keyword))) {
        row_score += 1;
        if (normalized_cell.includes('FECHA') || normalized_cell === 'MARCA' || normalized_cell.includes('E.A') || normalized_cell.includes('E.M.O')) {
          row_score += 1;
        }
      }
    }

    if (date_cells_count >= 1 && numeric_cells_count >= 3 && row_score < 3) continue;
    if (row_score >= 2 && row_score >= best_row_score) {
      best_row_score = row_score;
      best_row_index = row_index;
    }
  }
  return best_row_index >= 0 ? best_row_index : 6;
}
