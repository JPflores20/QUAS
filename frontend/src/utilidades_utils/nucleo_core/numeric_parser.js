/**
 * @file numeric_parser.js
 * @description Responsabilidad única: convertir valores numéricos crudos o formateados
 * (incluyendo coma decimal, signo menos Unicode y notación contable entre paréntesis)
 * a números finitos de JavaScript sin truncar negativos a cero.
 */

const REGEX_MILES_COMA = /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/;
const REGEX_DECIMAL_COMA = /^[+-]?(\d+)?,\d+$/;
const REGEX_NUMERO_ESTRICTO = /^[+-]?(\d+\.?\d*|\.\d+)$/;

/**
 * Parsea un valor crudo (número o texto localizado de laboratorio/Excel) a número finito.
 *
 * @param {number|string|null|undefined} valor_crudo - Celda o entrada textual a interpretar.
 * @returns {number|null} Número finito normalizado (evitando `-0`), o `null` si no es numérico.
 */
export function parsear_numero_seguro(valor_crudo) {
  if (typeof valor_crudo === 'number') {
    if (!Number.isFinite(valor_crudo)) return null;
    return Object.is(valor_crudo, -0) ? 0 : valor_crudo;
  }
  if (typeof valor_crudo !== 'string') return null;

  let texto_normalizado = valor_crudo
    .trim()
    .replace(/[\u2212\u2013\u2014\uFE63\uFF0D]/g, '-');

  if (
    !texto_normalizado
    || texto_normalizado === '-'
    || texto_normalizado === '|'
    || texto_normalizado.startsWith('#')
  ) {
    return null;
  }

  // En Excel el formato contable representa valores negativos entre paréntesis, ej. (0.6).
  let es_negativo_contable = false;
  const coincidencia_contable = texto_normalizado.match(/^\(([^)]+)\)$/);
  if (coincidencia_contable) {
    const contenido_interno = coincidencia_contable[1].trim();
    if (!contenido_interno || contenido_interno.startsWith('-') || contenido_interno.startsWith('+')) {
      return null;
    }
    es_negativo_contable = true;
    texto_normalizado = contenido_interno;
  }

  texto_normalizado = texto_normalizado.replace(/^([+-])\s+(?=\d|\.)/, '$1');

  // Evita parseFloat("-0,6") => -0 validando explícitamente separadores antes de convertir.
  if (REGEX_MILES_COMA.test(texto_normalizado)) {
    texto_normalizado = texto_normalizado.replace(/,/g, '');
  } else if (REGEX_DECIMAL_COMA.test(texto_normalizado)) {
    texto_normalizado = texto_normalizado.replace(',', '.');
  }

  if (!REGEX_NUMERO_ESTRICTO.test(texto_normalizado)) return null;

  const numero_convertido = Number(texto_normalizado);
  if (!Number.isFinite(numero_convertido)) return null;

  const resultado_final = es_negativo_contable ? -numero_convertido : numero_convertido;
  return Object.is(resultado_final, -0) ? 0 : resultado_final;
}
