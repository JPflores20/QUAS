/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * constants.js
 * Constantes institucionales, catálogos operativos y parámetros de análisis.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * 
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

export { FERMENTACIONES_SPECIFICATIONS } from './constants_ferm_specs.js';
export { GOB_FINISHED_SPECIFICATIONS } from './constants_gob_specs.js';
export {
  BRAND_DISPLAY_LIST,
  get_all_brand_definitions,
  BEER_BRANDS_SPECIFICATIONS
} from './constants_brands.js';

/** Catálogo de supervisores LAC */
export const SUPERVISORS_LAC = [
  'KEAH', 'LMGJM', 'FMR', 'AALL', 'IEA',
  'CEMS', 'JARR', 'JMC', 'IHAE', 'MJCG',
  'JLHG', 'FLV', 'HQ'
];

/** Catálogo de operadores QUAS */
export const OPERATORS_QUAS = [
  'AESV', 'EGC', 'VMRV', 'JEAC', 'REG',
  'MARH', 'JLRB', 'OEVM', 'REJ', 'ODG',
  'CRB', 'ABAC', 'ASM'
];

/** Opciones de turno operacional */
export const SHIFT_OPTIONS = [1, 2, 3];

/** Nombres de las áreas y módulos del sistema cervecero */
export const MODULE_NAMES = {
  mostos: 'Mostos',
  fermentaciones: 'Fermentaciones',
  integrado: 'Integrado (BBT)',
  reposos: 'Reposos'
};

/** Parámetros analizables para el dashboard con unidades y colores distintivos de línea */
export const ANALYSIS_PARAMETERS = [
  { key: 'extracto_aparente', label: 'Extracto Aparente (°P)', unit: '°P', color: '#38BDF8' },
  { key: 'extracto_real', label: 'Extracto Real (ER °P)', unit: '°P', color: '#60A5FA' },
  { key: 'ph', label: 'pH', unit: 'pH', color: '#10B981' },
  { key: 'color', label: 'Color (°ASBC)', unit: '°ASBC', color: '#F59E0B' },
  { key: 'alcohol_volumen', label: 'Alcohol en Vol (% v/v)', unit: '% v/v', color: '#A855F7' },
  { key: 'alcohol_peso', label: 'Alcohol en Peso (% p/p)', unit: '% p/p', color: '#EC4899' },
  { key: 'emo', label: 'E.M.O (°P)', unit: '°P', color: '#FB923C' },
  { key: 'rdf', label: 'Atenuación Real (RDF %)', unit: '%', color: '#06B6D4' },
  { key: 'fr', label: 'FR (°P)', unit: '°P', color: '#EAB308' },
  { key: 'co2', label: 'CO2 (% v/v)', unit: '% v/v', color: '#34D399' },
  { key: 'turbiedad', label: 'Turbiedad (UH)', unit: 'UH', color: '#F472B6' },
  { key: 'o2', label: 'Oxígeno Disuelto (O2 ppb)', unit: 'ppb', color: '#818CF8' }
];

const CLAVES_POR_PROCESO = {
  mostos: ['ph', 'emo', 'color', 'fr', 'rdf'],
  fermentaciones: ['extracto_aparente', 'ph', 'color', 'alcohol_volumen', 'alcohol_peso', 'emo', 'rdf'],
  reposos: ['extracto_aparente', 'extracto_real', 'ph', 'color', 'alcohol_volumen', 'alcohol_peso', 'emo', 'rdf'],
  integrado: ['extracto_aparente', 'ph', 'color', 'alcohol_volumen', 'alcohol_peso', 'emo', 'rdf', 'co2', 'turbiedad', 'o2'],
  Todos: ['ph', 'emo', 'color', 'rdf', 'extracto_aparente', 'alcohol_volumen', 'alcohol_peso']
};

/** Variables de correlación (máx. 6) definidas por cada proceso con sus campos reales. */
const VARIABLES_CORRELACION_POR_PROCESO = {
  mostos: ['ph', 'emo', 'color', 'fr', 'rdf'],
  fermentaciones: ['extracto_aparente', 'ph', 'color', 'alcohol_volumen', 'emo', 'rdf'],
  reposos: ['extracto_aparente', 'extracto_real', 'ph', 'color', 'alcohol_volumen', 'rdf'],
  integrado: ['extracto_aparente', 'ph', 'color', 'alcohol_volumen', 'co2', 'o2'],
  Todos: ['ph', 'emo', 'color', 'rdf', 'extracto_aparente', 'alcohol_volumen']
};

/** Fuente única de las variables de la matriz/tabla de correlaciones de cada proceso (máx. 6). */
export function get_correlation_variables(proceso = 'fermentaciones') {
  return [...(VARIABLES_CORRELACION_POR_PROCESO[proceso] || VARIABLES_CORRELACION_POR_PROCESO.fermentaciones)];
}

/** Devuelve exclusivamente los parámetros analíticos reales del proceso activo. */
export function get_parameters_for_process(proceso = 'mostos') {
  const claves = CLAVES_POR_PROCESO[proceso] || CLAVES_POR_PROCESO.fermentaciones;
  return claves.map(k => {
    const base = ANALYSIS_PARAMETERS.find(p => p.key === k);
    if (!base) return null;
    if (proceso === 'mostos' && k === 'ph') return { ...base, label: 'pH Mosto Frío' };
    if (proceso === 'mostos' && k === 'color') return { ...base, label: 'Color Mosto Frío (SRM)' };
    return base;
  }).filter(Boolean);
}
