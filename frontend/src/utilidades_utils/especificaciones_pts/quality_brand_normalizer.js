/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * quality_brand_normalizer.js
 * Normalización canónica de procesos, marcas cerveceras y resolución de límites PTS.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { PTS_MOSTOS } from './pts_catalog_mostos.js';
import { PTS_FERMENTACIONES } from './pts_catalog_fermentaciones.js';
import { PTS_REPOSOS } from './pts_catalog_reposos.js';
import { PTS_INTEGRADO } from './pts_catalog_integrado.js';

export const PTS_MASTER_CATALOG = {
  mostos: PTS_MOSTOS,
  fermentaciones: PTS_FERMENTACIONES,
  reposos: PTS_REPOSOS,
  integrado: PTS_INTEGRADO
};

/**
 * Normaliza la clave de proceso cervecero a su identificador estándar.
 * @param {string} process_type - Texto del proceso
 * @returns {'mostos'|'fermentaciones'|'reposos'|'integrado'}
 */
export function normalize_process_key(process_type) {
  if (!process_type || typeof process_type !== 'string') return 'fermentaciones';
  const process_lower = process_type.toLowerCase().trim();
  if (process_lower === 'mostos' || process_lower.includes('mosto') || process_lower.includes('cocim')) return 'mostos';
  if (process_lower === 'integrado' || process_lower === 'gob' || process_lower.includes('bbt') || process_lower.includes('envasado') || process_lower.includes('terminad') || process_lower.includes('fisicoquim')) {
    return 'integrado';
  }
  if (process_lower === 'reposos' || process_lower.includes('reposo') || process_lower.includes('madur')) return 'reposos';
  return 'fermentaciones';
}

const HOJAS_SISTEMA_EXCLUIDAS = new Set([
  'LISTAS', 'BD', 'PTS_SIC', 'PTS_CPK', 'CPK COLOR', 'CPK PH', 'CPK EMO', 'RESTOS',
  'RESTOS VACIO', 'PVPP', 'MONITOREOS', 'MONITOREO', 'FILTROS', 'AL LLENAR',
  'DESPUNTES', 'DESPUNTE', 'UHS', 'DILUCION', 'BLENDER', 'MUESTRA 1', 'MUESTRA 2',
  'MUESTRA 3', 'M1', 'M2', 'M3', 'M4', 'M5', 'TIERRA', 'HCVHC', 'BBT 45', 'BBT77',
  '1899-12-30', '13', '3.94', '.', 'CATALOGOS', 'CARATULA', 'RESUMEN', 'HOJA1', 'TABLA', 'SIC', 'ESTILO', 'PH',
  'EMO 2', 'EMO 3', 'D M'
]);

/**
 * Normaliza nombres de marca a claves canónicas de catálogo (sincronizado con Módulo 3).
 * @param {string} raw_brand - Nombre o sigla de marca
 * @returns {string} Clave canónica de marca
 */
export function normalize_brand_key(raw_brand) {
  if (!raw_brand || typeof raw_brand !== 'string') return '';
  const brand_upper = raw_brand.trim().toUpperCase().replace(/\s+/g, ' ');
  if (brand_upper === 'CMF') return 'CMF';
  if (HOJAS_SISTEMA_EXCLUIDAS.has(brand_upper)) return '';
  const brand_compact = brand_upper.replace(/[.\s\-_,]/g, '');

  if (brand_upper.includes('GOLDEN') || brand_compact === 'CGL' || brand_compact === 'CLG' || brand_compact === 'COG' || brand_compact === 'COLGOL') return 'COR GOLDEN LIGHT';
  if (brand_upper.includes('SAL LIMON') || brand_upper.includes('SAL Y LIMON') || brand_upper.includes('LIMON Y SAL') || brand_upper.includes('LIMON & SAL') || brand_upper.includes('LIMÓN & SAL') || brand_upper === 'LIMON' || brand_upper === 'LIMÓN' || brand_compact === 'LYSAL') return 'SAL LIMON';
  if (brand_upper.includes('BASE PIÑA') || brand_upper.includes('BASE PINA') || brand_upper === 'PIÑA' || brand_upper === 'PINA') return 'BASE PIÑA';
  if (brand_upper.includes('VICKY') || brand_upper.includes('CHAMOY')) return 'VICKY CHAMOY';
  if (brand_upper.includes('TAJIN') || brand_upper.includes('TAJÍN')) return 'TAJIN';
  if (brand_upper.includes('MANGO')) return 'MANGO CHAMOY';

  if (brand_upper.includes('PACIFICO SUAVE') || brand_upper.includes('PACÍFICO SUAVE') || brand_upper.includes('PAC SUAVE') || brand_upper.includes('P.SUAVE') || brand_upper.includes('PAC_SUAVE') || brand_upper.includes('SUAVE')) return 'PACIFICO SUAVE';
  if (brand_upper.includes('PACIFICO LIGHT') || brand_upper.includes('PACÍFICO LIGHT') || brand_upper.includes('PAC LIGHT') || brand_upper.includes('P.LIGHT') || brand_upper.includes('PAC_LIG') || brand_upper.includes('PACIFICO L') || brand_upper.includes('P.LIG') || brand_upper === 'PL' || brand_compact.startsWith('PACL') || brand_compact.startsWith('PASIFICOL') || brand_compact === 'PCLIGTH') return 'PACIFICO LIGHT';
  if (brand_upper.includes('PACIFICO') || brand_upper.includes('PACÍFICO') || brand_upper.includes('PAC CLARA') || brand_upper === 'PAC' || brand_upper.startsWith('PAC ') || brand_compact === 'PAC' || brand_compact === 'OACIFICOE') return 'PACIFICO';

  if (brand_upper.includes('CORONA LIGHT') || brand_upper.includes('CLSH') || brand_upper.includes('CORONA L') || brand_upper.includes('CLS') || brand_upper.includes('SHINE') || brand_upper.includes('COR LIGHT') || brand_compact === 'CLS' || brand_compact === 'CLSH' || brand_compact === 'CL' || brand_compact === 'COLSH' || brand_compact === 'COLS' || brand_compact === 'CORLSH' || brand_compact === 'LINGHTSCHINE' || brand_compact === 'COROLIGHT' || brand_compact === 'CLE') return 'CORONA LIGHT';
  const es_otra_marca_europa = brand_upper.includes('MODELO') || brand_upper.includes('NEGRA') || brand_upper.includes('PACIFICO') || brand_upper.includes('ESTRELLA');
  if (!es_otra_marca_europa && (brand_upper.includes('CORONA E') || brand_upper.includes('COE') || brand_upper.includes('EUROPA') || brand_upper.includes('COR E') || brand_upper.includes('CO E') || brand_upper.includes('CO.E') || brand_upper.includes('COR.E') || brand_compact === 'CE' || brand_compact === 'COE' || brand_compact === 'CORE' || brand_compact === 'CORONAE' || brand_compact.startsWith('COE') || brand_compact.startsWith('CORONAE') || brand_compact === 'CORONAEUROPA' || brand_upper.includes('COR. EU'))) return 'CORONA E';
  if (brand_upper.includes('CORONA') || brand_upper.includes('COR.NA') || brand_upper === 'COR' || brand_upper === 'CO' || brand_upper === 'CORE' || brand_upper === 'CEU' || brand_upper === 'C0R0NA' || brand_upper === 'CORONS' || brand_upper === 'COR.' || brand_compact === 'COR' || brand_compact === 'CO' || brand_compact.startsWith('CORONA') || brand_compact.startsWith('CORNA') || brand_compact === 'COL') return 'CORONA';

  if (brand_upper.includes('VICTORIA') || brand_upper.includes('VIICT') || brand_upper === 'VIC' || brand_upper.startsWith('VIC ') || brand_compact.startsWith('VIC')) return 'VICTORIA';
  if (brand_upper.includes('CHOCOLATE') || brand_upper === 'CHOCO' || brand_compact.includes('CHOCOLATE') || brand_compact === 'CHOCO') return 'CHOCOLATE NEGRA';
  if (brand_upper.includes('NEGRA MODELO') || brand_upper.includes('MODELO NEGRA') || brand_upper.includes('N.MODELO') || brand_upper.includes('NEGRA') || brand_compact === 'NM' || brand_compact === 'NMOD' || brand_compact === 'NMODN' || brand_compact === 'NMN' || brand_compact === 'NMODELO' || brand_compact === 'NEMODELO' || brand_upper === 'NE MO') return 'NEGRA MODELO';
  if (brand_upper.includes('PURA MALTA') || brand_upper.includes('MODELO PM') || brand_compact === 'MPM' || brand_compact === 'MODELOPM' || brand_compact === 'MALTA' || brand_compact === 'PM' || brand_compact === 'PMALTA' || brand_compact === 'MPMALTA') return 'MODELO PM';
  if (brand_upper.includes('MODELO') || brand_upper.includes('MOD ESP') || brand_upper === 'MOD' || brand_upper === 'MO' || brand_upper.startsWith('MOD ') || brand_compact.startsWith('MOD') || brand_compact.startsWith('MODELO')) return 'MODELO';

  if (brand_upper.includes('MICHELOB') || brand_upper.includes('MCHELOB') || brand_upper.includes('MICHLOB') || brand_upper.includes('ULTRA') || brand_upper.includes('UTRA') || brand_upper.includes('ULRA') || brand_compact === 'MU' || brand_compact === 'MULTRA' || brand_compact === 'ULT') return 'MICHELOB ULTRA';
  if (brand_upper.includes('BUD LIGHT') || brand_upper.includes('BUD LIGTH') || brand_upper.includes('BUDLIGHT') || brand_upper.includes('BUDLIGTH') || brand_upper === 'BUD L' || brand_compact === 'BL' || brand_compact === 'BUDLIGHT' || brand_compact === 'BUDLIGTH') return 'BUD LIGHT';
  if (brand_upper.includes('BUDWEISER') || brand_upper.includes('BUDWUEISER') || brand_upper === 'BW' || brand_compact === 'BW') return 'BUDWEISER';
  if (brand_upper.includes('BARRILITO') || brand_upper.includes('BARRIL') || brand_upper.includes('BARROL') || brand_upper === 'BARR' || brand_upper === 'BAR' || brand_upper.startsWith('BAR ') || brand_compact.startsWith('BAR')) return 'BARRILITO';
  if (brand_upper.includes('ESTRELLA') || brand_upper === 'EST J' || brand_upper === 'EST' || brand_upper.startsWith('EST ') || brand_compact.startsWith('ESTRELLA')) return 'ESTRELLA';
  if (brand_upper.includes('FLY') || brand_upper.includes('FISH') || brand_compact.includes('FLAYEN') || brand_compact.includes('FLIYIN') || brand_compact.includes('FLYINNG') || brand_compact === 'FF') return 'FLYING FISH';

  return brand_upper;
}

/**
 * Obtiene las especificaciones completas para una marca y proceso.
 * @param {string} brand_name - Nombre de marca
 * @param {string} [process_type='fermentaciones'] - Etapa del proceso
 * @returns {Object} Catálogo de especificaciones por parámetro
 */
export function get_brand_specifications_master(brand_name, process_type = 'fermentaciones') {
  const brand_key = normalize_brand_key(brand_name);
  const process_key = normalize_process_key(process_type);
  const catalog = PTS_MASTER_CATALOG[process_key] || PTS_MASTER_CATALOG.fermentaciones;
  return { ...(catalog[brand_key] || catalog['CORONA'] || {}) };
}

/**
 * Obtiene la especificación activa de un parámetro aplicando sobrescrituras del usuario.
 * @param {string} brand_name - Nombre de marca
 * @param {string} param_key - Clave del parámetro analítico
 * @param {string} [process_type='fermentaciones'] - Etapa del proceso
 * @param {Object} [custom_limits_store={}] - Límites personalizados por el analista
 * @returns {Object} Especificación activa
 */
export function get_active_parameter_specification(brand_name, param_key, process_type = 'fermentaciones', custom_limits_store = {}) {
  const brand_key = normalize_brand_key(brand_name);
  const process_key = normalize_process_key(process_type);
  const custom_key = `${process_key}_${brand_key}_${param_key}`;

  const master_specs = get_brand_specifications_master(brand_key, process_key);
  const default_spec = master_specs[param_key] || {
    min: 2.0, target: 2.5, max: 3.0,
    yellow_min_inf: 1.8, yellow_max_inf: 2.0,
    yellow_min_sup: 3.0, yellow_max_sup: 3.2,
    red_min: 1.8, red_max: 3.2,
    has_5_val: false, unit: ''
  };

  if (custom_limits_store && custom_limits_store[custom_key]) {
    const user_override = custom_limits_store[custom_key];
    const val_min = (user_override.min != null && !isNaN(user_override.min)) ? Number(user_override.min) : default_spec.min;
    const val_max = (user_override.max != null && !isNaN(user_override.max)) ? Number(user_override.max) : default_spec.max;
    const val_target = (user_override.target != null && !isNaN(user_override.target))
      ? Number(user_override.target) : Number(((val_min + val_max) / 2).toFixed(3));
    const tolerance_delta = (val_max - val_min) * 0.1;

    return {
      ...default_spec,
      min: val_min, max: val_max, target: val_target,
      yellow_min_inf: Number((val_min - tolerance_delta).toFixed(3)),
      yellow_max_inf: val_min,
      yellow_min_sup: val_max,
      yellow_max_sup: Number((val_max + tolerance_delta).toFixed(3)),
      red_min: Number((val_min - tolerance_delta).toFixed(3)),
      red_max: Number((val_max + tolerance_delta).toFixed(3)),
      is_custom: true
    };
  }

  return { ...default_spec, is_custom: false };
}
