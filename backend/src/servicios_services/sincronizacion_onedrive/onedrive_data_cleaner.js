/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * onedrive_data_cleaner.js
 * Funciones de sanitización, normalización y conversión segura de tipos para datos Excel
 * (incluyendo fechas cortas d-mmm como 6-Feb / 11-Nov y protección de hojas vacías).
 *
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

export const NOMBRES_PLACEHOLDER_INVALIDOS = new Set([
  'OPERADOR QUAS', 'SUPERVISOR LAC', 'SUPERVISOR', 'OPERADOR', 'ANALISTA', '—', '-', '', 'NONE', 'NAN'
]);

const MESES_CORTOS = {
  JAN: '01', ENE: '01', FEB: '02', MAR: '03', APR: '04', ABR: '04',
  MAY: '05', JUN: '06', JUL: '07', AUG: '08', AGO: '08', SEP: '09',
  SET: '09', OCT: '10', NOV: '11', DEC: '12', DIC: '12'
};

/**
 * Determina si una hoja debe ser ignorada por ser hoja de sistema, gráficos o vacía (Módulo 3).
 * NO excluye hojas operativas multimarca (MONITOREOS, FILTROS, AL LLENAR, CMF).
 * @param {string} nombre_hoja
 * @returns {boolean}
 */
export function es_hoja_sistema_ignorada(nombre_hoja) {
  const up = String(nombre_hoja || '').trim().toUpperCase();
  if (!up || up.startsWith('~$')) return true;
  if (up === 'SIC' || up.startsWith('HOJA') || up.startsWith('SHEET')) return true;
  if (up.startsWith('PTS') || up.startsWith('CPK') || up.startsWith('TABLA')) return true;
  return false;
}

/**
 * Genera un identificador seguro tipo slug en snake_case
 */
export function generar_identificador_slug(texto_original) {
  const cadena_normalizada = String(texto_original).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return cadena_normalizada.startsWith('col_') ? cadena_normalizada : `col_${cadena_normalizada}`;
}

/**
 * Limpia y redondea con precisión un valor numérico de punto flotante
 */
export function limpiar_valor_flotante(valor_crudo, decimales_redondeo = 3) {
  if (valor_crudo === null || valor_crudo === undefined || valor_crudo === '' || valor_crudo === ' ') return null;
  const texto_num = typeof valor_crudo === 'string' ? valor_crudo.trim().replace(',', '.') : valor_crudo;
  const flotante_convertido = parseFloat(texto_num);
  if (isNaN(flotante_convertido)) return null;
  return Number(flotante_convertido.toFixed(decimales_redondeo));
}

/**
 * Normaliza fechas provenientes de Excel (número serial, objeto Date, ISO, slash o d-mmm como 6-Feb / 11-Nov)
 * @param {*} valor_fecha_cruda - Dato de fecha a evaluar
 * @param {number} [anio_default] - Año por defecto para fechas cortas d-mmm sin año
 * @returns {string|null} Cadena en formato YYYY-MM-DD o null
 */
export function limpiar_valor_fecha(valor_fecha_cruda, anio_default = new Date().getFullYear()) {
  if (valor_fecha_cruda === null || valor_fecha_cruda === undefined || valor_fecha_cruda === '') return null;
  if (valor_fecha_cruda instanceof Date && !isNaN(valor_fecha_cruda.getTime())) {
    return valor_fecha_cruda.toISOString().slice(0, 10);
  }
  if (typeof valor_fecha_cruda === 'number' && valor_fecha_cruda >= 36526 && valor_fecha_cruda <= 73050) {
    const fecha_serial = new Date((valor_fecha_cruda - 25569) * 86400000);
    return fecha_serial.toISOString().slice(0, 10);
  }
  const cadena_fecha = String(valor_fecha_cruda).trim();
  if (!cadena_fecha || cadena_fecha === '0' || cadena_fecha === '-') return null;

  // ISO YYYY-MM-DD
  if (cadena_fecha.length >= 10 && /^(202[0-9]|2030)[-/]\d{2}[-/]\d{2}/.test(cadena_fecha)) {
    return cadena_fecha.substring(0, 10).replace(/\//g, '-');
  }

  // Formato corto d-mmm o dd-mmm-yy (ej. "6-Feb", "11-Nov", "6-Ene-26")
  const match_corto = cadena_fecha.match(/^(\d{1,2})[-/\s.]([A-Za-zñÑ]{3,4})(?:[-/\s.](\d{2,4}))?\.?$/);
  if (match_corto) {
    const dia = match_corto[1].padStart(2, '0');
    const mes_cod = MESES_CORTOS[match_corto[2].substring(0, 3).toUpperCase()];
    if (mes_cod) {
      let anio = String(anio_default);
      if (match_corto[3]) {
        anio = match_corto[3].length === 4 ? match_corto[3] : `20${match_corto[3]}`;
      }
      return `${anio}-${mes_cod}-${dia}`;
    }
  }

  // Slash MM/DD/YYYY o DD/MM/YYYY
  const segmentos_fecha = cadena_fecha.split('/');
  if (segmentos_fecha.length === 3) {
    let [seg1, seg2, anio_segmento] = segmentos_fecha;
    const anio_cuatro_digitos = anio_segmento.length === 4 ? anio_segmento : `20${anio_segmento}`;
    if (parseInt(anio_cuatro_digitos, 10) >= 2020 && parseInt(anio_cuatro_digitos, 10) <= 2030) {
      if (parseInt(seg1, 10) > 12 && parseInt(seg2, 10) <= 12) {
        [seg1, seg2] = [seg2, seg1];
      }
      return `${anio_cuatro_digitos}-${seg1.padStart(2, '0')}-${seg2.padStart(2, '0')}`;
    }
  }
  return null;
}

/**
 * Normaliza el turno operativo asignado (1, 2 o 3)
 */
export function limpiar_valor_turno(valor_turno_crudo) {
  if (valor_turno_crudo === null || valor_turno_crudo === undefined) return null;
  const texto_turno = String(valor_turno_crudo).trim().toUpperCase();
  if (['1', '2', '3'].includes(texto_turno)) return parseInt(texto_turno, 10);
  if (texto_turno.includes('1')) return 1;
  if (texto_turno.includes('2')) return 2;
  if (texto_turno.includes('3')) return 3;
  return null;
}
