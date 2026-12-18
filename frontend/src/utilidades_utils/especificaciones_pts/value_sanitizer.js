/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * value_sanitizer.js
 * Sanitización fisicoquímica unificada contra corrimientos decimales (ej. 480 -> 4.80)
 * y valores físicamente imposibles en celdas de Excel (ej. fechas seriales 46050 en pH).
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

/**
 * Normaliza corrimientos decimales repetidos y descarta lecturas físicamente imposibles.
 * @param {string} clave_parametro - Clave canónica del parámetro analítico
 * @param {number} valor_bruto - Valor numérico recién convertido
 * @returns {number|null} Valor sanitizado o null si está fuera de todo rango físico posible
 */
export function sanitizar_valor_fisico_parametro(clave_parametro, valor_bruto) {
  let numero = valor_bruto;
  if (typeof numero !== 'number' || isNaN(numero) || !isFinite(numero)) return null;

  if (clave_parametro === 'color') {
    if (numero > 50 && numero <= 5000) numero = numero / 100;
    return (numero < 0 || numero > 100) ? null : numero;
  }
  if (clave_parametro === 'ph') {
    while (numero > 14 && numero <= 14000) numero = numero / 10;
    return (numero <= 0 || numero > 14) ? null : numero;
  }
  if (clave_parametro === 'alcohol_volumen' || clave_parametro === 'alcohol_peso') {
    while (numero > 20 && numero <= 2000) numero = numero / 10;
    return (numero < 0 || numero > 25) ? null : numero;
  }
  if (clave_parametro === 'rdf') {
    while (numero > 100 && numero <= 10000) numero = numero / 10;
    return (numero <= 0 || numero > 100) ? null : numero;
  }
  if (clave_parametro === 'extracto_aparente' || clave_parametro === 'extracto_real' || clave_parametro === 'er' || clave_parametro === 'fr') {
    while (numero > 25 && numero <= 2500) numero = numero / 10;
    return (numero < -5 || numero > 35) ? null : numero;
  }
  if (clave_parametro === 'emo') {
    while (numero > 50 && numero <= 5000) numero = numero / 10;
    return (numero <= 0 || numero > 40) ? null : numero;
  }
  if (clave_parametro === 'co2') {
    while (numero > 10 && numero <= 1000) numero = numero / 10;
    return (numero < 0 || numero > 10) ? null : numero;
  }
  if (clave_parametro === 'turbiedad' || clave_parametro === 'turbidez') {
    return (numero < 0 || numero > 500) ? null : numero;
  }
  if (clave_parametro === 'o2' || clave_parametro === 'oxigeno') {
    return (numero < 0 || numero > 5000) ? null : numero;
  }
  return numero;
}
