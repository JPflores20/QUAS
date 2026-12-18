/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * lab_tools.js
 * Diagnóstico de Reglas de Control Estadístico de Western Electric / Nelson Rules
 * Calculado exclusivamente a partir de la serie de datos numéricos reales registrados.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * 
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  detectar_regla_1_fuera_de_control,
  detectar_regla_2_rachas
} from './nelson_rules_primary.js';

import {
  detectar_regla_3_tendencias,
  detectar_reglas_4_y_5
} from './nelson_rules_secondary.js';

/**
 * Evalúa las reglas de Western Electric / Nelson en una serie cronológica de mediciones.
 * @param {Array<number>} valores_observados - Valores medidos en orden cronológico
 * @param {number} media_muestral - Media calculada de la serie
 * @param {number} desviacion_estandar - Desviación estándar de la serie
 * @param {Object} limites_especificacion - Límites de especificación o control { li, ls }
 * @returns {Object} Diagnóstico estructurado de reglas violadas y resumen
 */
export function evaluate_nelson_rules(
  valores_observados = [],
  media_muestral = 0,
  desviacion_estandar = 0,
  limites_especificacion = {}
) {
  const valores_limpios = valores_observados
    .filter(valor => valor !== null && valor !== undefined && !isNaN(valor))
    .map(Number);
  const total_muestras = valores_limpios.length;

  if (total_muestras < 4 || desviacion_estandar <= 0) {
    return {
      total_violations: 0,
      has_critical: false,
      rules: [],
      summary: 'Muestras insuficientes para evaluar reglas de control estadístico (mínimo 4 requeridas).'
    };
  }

  const desviacion_sigma = Number(desviacion_estandar);
  const media_mu = Number(media_muestral);
  const violaciones_detectadas = [];

  // 1. REGLA 1 (Nelson 1): Puntos fuera de 3-Sigma o fuera de especificación
  const violacion_regla_uno = detectar_regla_1_fuera_de_control(
    valores_limpios,
    media_mu,
    desviacion_sigma,
    limites_especificacion
  );
  if (violacion_regla_uno) {
    violaciones_detectadas.push(violacion_regla_uno);
  }

  // 2. REGLA 2 (Nelson 2): 8 o más puntos consecutivos en el mismo lado de la media
  const violacion_regla_dos = detectar_regla_2_rachas(
    valores_limpios,
    media_mu,
    total_muestras
  );
  if (violacion_regla_dos) {
    violaciones_detectadas.push(violacion_regla_dos);
  }

  // 3. REGLA 3 (Nelson 3): 6 o más puntos consecutivos en aumento o descenso continuo
  const violacion_regla_tres = detectar_regla_3_tendencias(
    valores_limpios,
    total_muestras
  );
  if (violacion_regla_tres) {
    violaciones_detectadas.push(violacion_regla_tres);
  }

  // 4 y 5. REGLAS 4 y 5: Oscilaciones sistemáticas y advertencias en Zona A
  const violaciones_cuatro_y_cinco = detectar_reglas_4_y_5(
    valores_limpios,
    media_mu,
    desviacion_sigma,
    total_muestras
  );
  violaciones_cuatro_y_cinco.forEach(infraccion => {
    violaciones_detectadas.push(infraccion);
  });

  const tiene_infraccion_critica = violaciones_detectadas.some(
    regla => regla.severity === 'critical'
  );

  return {
    total_violations: violaciones_detectadas.length,
    has_critical: tiene_infraccion_critica,
    rules: violaciones_detectadas,
    summary: violaciones_detectadas.length === 0
      ? '✅ Proceso en control estadístico estricto: Ninguna regla de Nelson violada.'
      : `⚠️ Se detectaron ${violaciones_detectadas.length} patrón(es) de variación no aleatoria según las Reglas de Nelson.`
  };
}
