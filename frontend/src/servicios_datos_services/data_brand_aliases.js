/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * data_brand_aliases.js
 * Mapeo de alias y variantes de nombres de marcas cerveceras.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

/**
 * Mapa exhaustivo de alias y variantes de nombres de marcas cerveceras.
 * Normaliza nombres abreviados o variantes históricas de planillas Excel.
 */
export const BRAND_ALIAS_MAP = {
  'CORONA': ['CORONA', 'CORONA NACIONAL', 'COR', 'CO', 'CORE'],
  'COR': ['CORONA', 'CORONA NACIONAL', 'COR', 'CO', 'CORE'],
  'COE': ['COE', 'CORONA E', 'CORONA EUROPA', 'CE', 'CO E', 'COR E', 'COR. E', 'CO. E', 'COR. EU.'],
  'CORONA E': ['COE', 'CORONA E', 'CORONA EUROPA', 'CE', 'CO E', 'COR E', 'COR. E', 'CO. E', 'COR. EU.'],
  'CORONA EUROPA': ['COE', 'CORONA E', 'CORONA EUROPA', 'CE', 'CO E', 'COR E', 'COR. E', 'CO. E', 'COR. EU.'],
  'MODELO': ['MODELO', 'MODELO ESPECIAL', 'MODELO ESPECIAL E', 'MODELO VHG', 'MODELO NACIONAL', 'MODELO EXPORTACION', 'MODELO EXPORTACIÓN', 'MODELO EXPO', 'MODELO EUROPA', 'MODELO E', 'MOD', 'MO'],
  'MOD': ['MODELO', 'MODELO ESPECIAL', 'MODELO ESPECIAL E', 'MODELO VHG', 'MODELO NACIONAL', 'MODELO EXPORTACION', 'MODELO EXPORTACIÓN', 'MODELO EXPO', 'MODELO EUROPA', 'MODELO E', 'MOD', 'MO'],
  'MODELO ESPECIAL': ['MODELO', 'MODELO ESPECIAL', 'MODELO ESPECIAL E', 'MODELO VHG', 'MODELO NACIONAL', 'MODELO EXPORTACION', 'MODELO EXPORTACIÓN', 'MODELO EXPO', 'MODELO EUROPA', 'MODELO E', 'MOD', 'MO'],
  'CLSH': ['CLSH', 'CORONA LIGHT', 'CORONA LIGHT (CLSH)', 'CLS', 'CORONA LIGHT SHINE', 'LIGHT CORONA SHINE', 'CORONA LIGHT SH E', 'SHINE', 'COR LIGHT SHINE', 'C L S', 'COR. LIGHT', 'C.L.SH.'],
  'CLS': ['CLSH', 'CORONA LIGHT', 'CORONA LIGHT (CLSH)', 'CLS', 'CORONA LIGHT SHINE', 'LIGHT CORONA SHINE', 'CORONA LIGHT SH E', 'SHINE', 'COR LIGHT SHINE', 'C L S', 'COR. LIGHT', 'C.L.SH.'],
  'CORONA LIGHT': ['CLSH', 'CORONA LIGHT', 'CORONA LIGHT (CLSH)', 'CLS', 'CORONA LIGHT SHINE', 'LIGHT CORONA SHINE', 'CORONA LIGHT SH E', 'SHINE', 'COR LIGHT SHINE', 'C L S', 'COR. LIGHT', 'C.L.SH.'],
  'CORONA LIGHT SHINE': ['CLSH', 'CORONA LIGHT', 'CORONA LIGHT (CLSH)', 'CLS', 'CORONA LIGHT SHINE', 'LIGHT CORONA SHINE', 'CORONA LIGHT SH E', 'SHINE', 'COR LIGHT SHINE', 'C L S', 'COR. LIGHT', 'C.L.SH.'],
  'VICTORIA': ['VICTORIA', 'VIC', 'VIICTORIA'],
  'VIC': ['VICTORIA', 'VIC', 'VIICTORIA'],
  'ESTRELLA': ['ESTRELLA', 'ESTRELLA JALISCO', 'ESTRELLA JAL.', 'ESTRELLA E', 'EST J', 'EST'],
  'EST J': ['ESTRELLA', 'ESTRELLA JALISCO', 'ESTRELLA JAL.', 'ESTRELLA E', 'EST J', 'EST'],
  'ESTRELLA JAL.': ['ESTRELLA', 'ESTRELLA JALISCO', 'ESTRELLA JAL.', 'ESTRELLA E', 'EST J', 'EST'],
  'M.ULTRA': ['M.ULTRA', 'MICHELOB ULTRA', 'ULTRA', 'MU', 'MICHELOB', 'M ULTRA', 'M U', 'M.U', 'M.U.', 'MULTRA'],
  'MU': ['M.ULTRA', 'MICHELOB ULTRA', 'ULTRA', 'MU', 'MICHELOB', 'M ULTRA', 'M U', 'M.U', 'M.U.', 'MULTRA'],
  'MICHELOB ULTRA': ['M.ULTRA', 'MICHELOB ULTRA', 'ULTRA', 'MU', 'MICHELOB', 'M ULTRA', 'M U', 'M.U', 'M.U.', 'MULTRA'],
  'MICHELOB': ['M.ULTRA', 'MICHELOB ULTRA', 'ULTRA', 'MU', 'MICHELOB', 'M ULTRA', 'M U', 'M.U', 'M.U.', 'MULTRA'],
  'BARRIL': ['BARRIL', 'BARRILITO', 'BARR', 'BAR'],
  'BARR': ['BARRIL', 'BARRILITO', 'BARR', 'BAR'],
  'BARRILITO': ['BARRIL', 'BARRILITO', 'BARR', 'BAR'],
  'BL': ['BL', 'B L', 'B.L', 'B.L.', 'BUD LIGHT', 'BUD L', 'BUD LIGTH'],
  'BUD LIGHT': ['BL', 'B L', 'B.L', 'B.L.', 'BUD LIGHT', 'BUD L', 'BUD LIGTH'],
  'PACIFICO': ['PACIFICO', 'PACÍFICO', 'PACIFICO EUROPA', 'PACIFICO E', 'PAC', 'PAC CLARA'],
  'PAC': ['PACIFICO', 'PACÍFICO', 'PACIFICO EUROPA', 'PACIFICO E', 'PAC', 'PAC CLARA'],
  'PAC_LIG': ['PAC_LIG', 'PACIFICO LIGHT', 'PACIFICO LIGTH', 'PAC LIGHT', 'P.LIGHT', 'PACIFICO L', 'PAC..L.'],
  'PAC LIGHT': ['PAC_LIG', 'PACIFICO LIGHT', 'PACIFICO LIGTH', 'PAC LIGHT', 'P.LIGHT', 'PACIFICO L', 'PAC..L.'],
  'PACIFICO LIGHT': ['PAC_LIG', 'PACIFICO LIGHT', 'PACIFICO LIGTH', 'PAC LIGHT', 'P.LIGHT', 'PACIFICO L', 'PAC..L.'],
  'PAC_SUAVE': ['PAC_SUAVE', 'PACIFICO SUAVE', 'PAC SUAVE', 'P.SUAVE', 'PACÍFICO SUAVE'],
  'PAC SUAVE': ['PAC_SUAVE', 'PACIFICO SUAVE', 'PAC SUAVE', 'P.SUAVE', 'PACÍFICO SUAVE'],
  'PACIFICO SUAVE': ['PAC_SUAVE', 'PACIFICO SUAVE', 'PAC SUAVE', 'P.SUAVE', 'PACÍFICO SUAVE'],
  'SAL LIMON': ['SAL LIMON', 'SAL Y LIMON', 'LIMON Y SAL', 'LIMON & SAL', 'LIMÓN & SAL', 'LIMON', 'LIMÓN'],
  'LIMON & SAL': ['SAL LIMON', 'SAL Y LIMON', 'LIMON Y SAL', 'LIMON & SAL', 'LIMÓN & SAL', 'LIMON', 'LIMÓN'],
  'LIMON': ['SAL LIMON', 'SAL Y LIMON', 'LIMON Y SAL', 'LIMON & SAL', 'LIMÓN & SAL', 'LIMON', 'LIMÓN'],
  'NEGRA MODELO': ['NEGRA MODELO', 'NEGRA MODELO NACIONAL', 'NEGRA MODELO EUROPA', 'NEGRA_MODELO', 'NEGRA', 'N.MODELO', 'N MODELO', 'NEGRA M', 'NE MO', 'NM'],
  'NEGRA': ['NEGRA MODELO', 'NEGRA MODELO NACIONAL', 'NEGRA MODELO EUROPA', 'NEGRA_MODELO', 'NEGRA', 'N.MODELO', 'N MODELO', 'NEGRA M', 'NE MO', 'NM'],
  'CHOCOLATE NEGRA': ['CHOCOLATE NEGRA', 'CHOCOLATE', 'CHOCO', 'NEGRA CHOCOLATE'],
  'CHOCO': ['CHOCOLATE NEGRA', 'CHOCOLATE', 'CHOCO', 'NEGRA CHOCOLATE'],
  'CHOCOLATE': ['CHOCOLATE NEGRA', 'CHOCOLATE', 'CHOCO', 'NEGRA CHOCOLATE'],
  'BUDWEISER': ['BUDWEISER', 'BW', 'BUDWUEISER'],
  'BW': ['BUDWEISER', 'BW', 'BUDWUEISER'],
  'MPM': ['MPM', 'M P M', 'M.P.M.', 'MODELO PURA MALTA', 'MODELO PURA MALTA (MPM)', 'MODELO PM', 'PURA MALTA', 'MALTA'],
  'MODELO PM': ['MPM', 'M P M', 'M.P.M.', 'MODELO PURA MALTA', 'MODELO PURA MALTA (MPM)', 'MODELO PM', 'PURA MALTA', 'MALTA'],
  'MODELO PURA MALTA': ['MPM', 'M P M', 'M.P.M.', 'MODELO PURA MALTA', 'MODELO PURA MALTA (MPM)', 'MODELO PM', 'PURA MALTA', 'MALTA'],
  'GOLDEN': ['COR GOLDEN LIGHT', 'CORONA GOLDEN LIGHT', 'CORONA GOLDEN', 'COR LIGHT GOLDEN', 'COR LIG GOLDEN', 'CO GOLDEN', 'C.GOLDEN', 'GOLDEN'],
  'COR GOLDEN LIGHT': ['COR GOLDEN LIGHT', 'CORONA GOLDEN LIGHT', 'CORONA GOLDEN', 'COR LIGHT GOLDEN', 'COR LIG GOLDEN', 'CO GOLDEN', 'C.GOLDEN', 'GOLDEN'],
  'CORONA GOLDEN LIGHT': ['COR GOLDEN LIGHT', 'CORONA GOLDEN LIGHT', 'CORONA GOLDEN', 'COR LIGHT GOLDEN', 'COR LIG GOLDEN', 'CO GOLDEN', 'C.GOLDEN', 'GOLDEN'],
  'Corona Golden Light': ['COR GOLDEN LIGHT', 'CORONA GOLDEN LIGHT', 'CORONA GOLDEN', 'COR LIGHT GOLDEN', 'COR LIG GOLDEN', 'CO GOLDEN', 'C.GOLDEN', 'GOLDEN'],
  'FLY': ['FLY', 'FLYING FISH', 'FLYING FISH (FLY)', 'FISH'],
  'FLYING FISH': ['FLY', 'FLYING FISH', 'FLYING FISH (FLY)', 'FISH'],
  'TAJIN': ['TAJIN', 'TAJÍN', 'BASE CHAMOY TAJIN', 'VICKY CHAMOY', 'VICKY CHAMOY (TAJIN)'],
  'VICKY CHAMOY': ['VICKY CHAMOY', 'VICKY', 'BASE CHAMOY TAJIN', 'TAJIN', 'VICKY CHAMOY (TAJIN)'],
  'Vicky chamoy': ['VICKY CHAMOY', 'VICKY', 'BASE CHAMOY TAJIN', 'TAJIN', 'VICKY CHAMOY (TAJIN)'],
  'MANGO CHAMOY': ['MANGO CHAMOY', 'BASE MANGO', 'MANGO', 'CHAMOY'],
  'BASE MANGO': ['MANGO CHAMOY', 'BASE MANGO', 'MANGO', 'CHAMOY'],
  'BASE PIÑA': ['BASE PIÑA', 'BASE PINA', 'PIÑA', 'PINA'],
  'CMF': ['CMF'],
  'MONITOREOS': ['MONITOREOS', 'MONITOREO'],
  'AL LLENAR': ['AL LLENAR', 'LLENAR'],
  'FILTROS': ['FILTROS', 'FILTRO']
};

/**
 * Obtiene la lista de nombres aceptados para una marca dada según los alias configurados.
 * @param {string} raw_filter - Nombre de marca recibido
 * @returns {Array<string>} Lista de nombres normalizados aceptados
 */
export function get_accepted_brand_names(raw_filter) {
  if (!raw_filter) return [];
  const normalized_key = raw_filter.trim().toUpperCase();
  if (BRAND_ALIAS_MAP[normalized_key]) {
    return BRAND_ALIAS_MAP[normalized_key];
  }
  // Búsqueda inversa si no está directa
  for (const [key, aliases] of Object.entries(BRAND_ALIAS_MAP)) {
    if (aliases.includes(normalized_key)) {
      return aliases;
    }
  }
  return [normalized_key];
}
