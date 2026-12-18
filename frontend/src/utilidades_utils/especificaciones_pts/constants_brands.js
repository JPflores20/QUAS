/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * constants_brands.js
 * Catálogo de marcas de producción con sus códigos de pestaña reales y alias.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { FERMENTACIONES_SPECIFICATIONS } from './constants_ferm_specs.js';
import { GOB_FINISHED_SPECIFICATIONS } from './constants_gob_specs.js';

export const BRAND_DISPLAY_LIST = [
  { key: 'CORONA', sheet: 'CORONA', label: 'Corona Nacional' },
  { key: 'COE', sheet: 'COE', label: 'Corona Europa (COE)' },
  { key: 'MODELO', sheet: 'MODELO', label: 'Modelo Especial' },
  { key: 'CLSH', sheet: 'CLSH', label: 'Corona Light (CLSH)' },
  { key: 'VICTORIA', sheet: 'VICTORIA', label: 'Victoria' },
  { key: 'PACIFICO', sheet: 'PACIFICO', label: 'Pacífico' },
  { key: 'PAC_LIG', sheet: 'PAC_LIG', label: 'Pacífico Light' },
  { key: 'PAC_SUAVE', sheet: 'PAC_SUAVE', label: 'Pacífico Suave' },
  { key: 'M.ULTRA', sheet: 'M.ULTRA', label: 'Michelob Ultra' },
  { key: 'BL', sheet: 'BL', label: 'Bud Light (BL)' },
  { key: 'BARRIL', sheet: 'BARRIL', label: 'Barrilito (BARRIL)' },
  { key: 'ESTRELLA', sheet: 'ESTRELLA', label: 'Estrella Jalisco' },
  { key: 'NEGRA MODELO', sheet: 'NEGRA MODELO', label: 'Negra Modelo' },
  { key: 'CHOCOLATE NEGRA', sheet: 'CHOCOLATE NEGRA', label: 'Chocolate Negra' },
  { key: 'BUDWEISER', sheet: 'BUDWEISER', label: 'Budweiser' },
  { key: 'MPM', sheet: 'MPM', label: 'Modelo Pura Malta (MPM)' },
  { key: 'COR GOLDEN LIGHT', sheet: 'COR GOLDEN LIGHT', label: 'Corona Golden Light' },
  { key: 'LIMON', sheet: 'LIMON', label: 'Limón & Sal' },
  { key: 'FLY', sheet: 'FLY', label: 'Flying Fish (FLY)' },
  { key: 'TAJIN', sheet: 'TAJIN', label: 'Vicky Chamoy (Tajín)' },
  { key: 'BASE MANGO', sheet: 'BASE MANGO', label: 'Base Mango' },
  { key: 'BASE PIÑA', sheet: 'BASE PIÑA', label: 'Base Piña' }
];

// Alias de códigos de pestañas reales de Excel para compatibilidad
function registrar_alias_marcas() {
  const mapeo_alias_ferm = {
    'COE': 'CORONA E',
    'CLSH': 'CORONA LIGHT',
    'M.ULTRA': 'MICHELOB ULTRA',
    'BARRIL': 'BARRILITO',
    'BL': 'BUD LIGHT',
    'CHOCOLATE': 'CHOCOLATE NEGRA',
    'CHOCO': 'CHOCOLATE NEGRA',
    'NEGRA CHOCOLATE': 'CHOCOLATE NEGRA',
    'PACIFICO LIGHT': 'PAC_LIG',
    'PACIFICO SUAVE': 'PAC_SUAVE',
    'MODELO PURA MALTA': 'MPM',
    'FLYING FISH': 'FLY',
    'LIMON & SAL': 'LIMON',
    'SAL LIMON': 'LIMON',
    'VICKY CHAMOY': 'TAJIN',
    'Vicky chamoy': 'TAJIN',
    'Corona Golden Light': 'COR GOLDEN LIGHT',
    'GOLDEN': 'COR GOLDEN LIGHT'
  };

  Object.entries(mapeo_alias_ferm).forEach(([alias, clave_origen]) => {
    FERMENTACIONES_SPECIFICATIONS[alias] = FERMENTACIONES_SPECIFICATIONS[clave_origen];
    GOB_FINISHED_SPECIFICATIONS[alias] = GOB_FINISHED_SPECIFICATIONS[clave_origen] || FERMENTACIONES_SPECIFICATIONS[clave_origen];
  });
}

registrar_alias_marcas();

export function get_all_brand_definitions() {
  return BRAND_DISPLAY_LIST.map(marca_elemento => ({
    key: marca_elemento.key,
    label: marca_elemento.label.split(' (')[0],
    aliases: [
      marca_elemento.key,
      marca_elemento.sheet,
      marca_elemento.label.toUpperCase(),
      ...(marca_elemento.key === 'CORONA' ? ['CORONA NACIONAL', 'COR', 'CORONA', 'COR.'] : []),
      ...(marca_elemento.key === 'COE' ? ['CORONA E', 'CORONA EUROPA', 'CO E', 'COR E', 'COR. E', 'CO. E', 'COR. EU.', 'COR.EU.', 'CO-E'] : []),
      ...(marca_elemento.key === 'MODELO' ? ['MODELO ESPECIAL', 'MOD', 'MODELO NACIONAL', 'MODELO EXPORTACION', 'MODELO EXP'] : []),
      ...(marca_elemento.key === 'CLSH' ? ['CORONA LIGHT', 'CLS', 'CORONA LIGHT SHINE', 'COR. LIGHT', 'COR LIGHT', 'CLE', 'C L S', 'C.L.', 'CL'] : []),
      ...(marca_elemento.key === 'VICTORIA' ? ['VIC', 'VICTORIA', 'VIICT'] : []),
      ...(marca_elemento.key === 'PACIFICO' ? ['PACÍFICO', 'PAC', 'PAC CLARA'] : []),
      ...(marca_elemento.key === 'PAC_LIG' ? ['PACIFICO LIGHT', 'PAC LIGHT', 'PAC..L.', 'PAC LIG', 'PACIFICO L', 'PL'] : []),
      ...(marca_elemento.key === 'PAC_SUAVE' ? ['PACIFICO SUAVE', 'PAC SUAVE', 'P.SUAVE', 'SUAVE'] : []),
      ...(marca_elemento.key === 'M.ULTRA' ? ['MICHELOB ULTRA', 'ULTRA', 'MICHELOB', 'MU', 'ULT', 'ULRA'] : []),
      ...(marca_elemento.key === 'BL' ? ['BUD LIGHT', 'BUD LIGTH', 'BUD L'] : []),
      ...(marca_elemento.key === 'BARRIL' ? ['BARRILITO', 'BARR', 'BAR'] : []),
      ...(marca_elemento.key === 'ESTRELLA' ? ['ESTRELLA JALISCO', 'ESTRELLA JAL.', 'EST J', 'EST'] : []),
      ...(marca_elemento.key === 'NEGRA MODELO' ? ['NEGRA_MODELO', 'NEGRA', 'N.MODELO', 'N MODELO', 'NE MO', 'NM'] : []),
      ...(marca_elemento.key === 'CHOCOLATE NEGRA' ? ['CHOCOLATE', 'CHOCO', 'NEGRA CHOCOLATE'] : []),
      ...(marca_elemento.key === 'BUDWEISER' ? ['BW', 'BUD'] : []),
      ...(marca_elemento.key === 'MPM' ? ['MODELO PURA MALTA', 'MODELO PM', 'PURA MALTA', 'MALTA', 'P MALTA', 'M P MALTA', 'M P M', 'M.P.M.'] : []),
      ...(marca_elemento.key === 'COR GOLDEN LIGHT' ? ['CORONA GOLDEN LIGHT', 'GOLDEN', 'CGL', 'CLG', 'C G L', 'CO G'] : []),
      ...(marca_elemento.key === 'LIMON' ? ['LIMÓN', 'LIMON & SAL', 'SAL LIMON', 'LIMON Y SAL', 'LIMÓN & SAL'] : []),
      ...(marca_elemento.key === 'FLY' ? ['FLYING FISH', 'FLYING', 'FLYINNG', 'FLAYEN', 'FF'] : []),
      ...(marca_elemento.key === 'TAJIN' ? ['VICKY CHAMOY', 'VICKY CHAMOY (TAJIN)', 'VICKY', 'TAJÍN'] : []),
      ...(marca_elemento.key === 'BASE MANGO' ? ['MANGO', 'BASE MANGO', 'MANGO CHAMOY'] : []),
      ...(marca_elemento.key === 'BASE PIÑA' ? ['BASE PINA', 'PIÑA', 'PINA'] : [])
    ].map(texto => (texto || '').trim().toUpperCase())
  }));
}

export const BEER_BRANDS_SPECIFICATIONS = FERMENTACIONES_SPECIFICATIONS;
