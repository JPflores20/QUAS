/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * nelson_rules_secondary.js
 * Detectores de Reglas 3 (Tendencias), 4 (Alternancia) y 5 (Zona A).
 * Cumple con estándar snake_case y límite de menos de 200 líneas.
 * ==============================================================================
 */

/**
 * Evalúa la Regla 3: Tendencia de 6 o más puntos en aumento o disminución continua.
 * @param {Array<number>} valores_limpios - Vector de datos
 * @param {number} total_muestras - Longitud del vector
 * @returns {Object|null} Objeto de infracción o null
 */
export function detectar_regla_3_tendencias(valores_limpios, total_muestras) {
  const tendencias_detectadas = [];
  let direccion_tendencia = 0;
  let longitud_tendencia = 1;
  let indice_inicio_tendencia = 0;

  for (let indice = 1; indice < total_muestras; indice++) {
    const diferencia = valores_limpios[indice] - valores_limpios[indice - 1];
    const direccion = diferencia > 0 ? 1 : (diferencia < 0 ? -1 : 0);

    if (direccion === direccion_tendencia && direccion !== 0) {
      longitud_tendencia++;
    } else {
      if (longitud_tendencia >= 6) {
        tendencias_detectadas.push({
          start: indice_inicio_tendencia + 1,
          end: indice,
          length: longitud_tendencia,
          direction: direccion_tendencia > 0 ? 'Tendencia ascendente persistente' : 'Tendencia descendente persistente'
        });
      }
      direccion_tendencia = direccion;
      longitud_tendencia = direccion !== 0 ? 2 : 1;
      indice_inicio_tendencia = indice - 1;
    }
  }

  if (longitud_tendencia >= 6) {
    tendencias_detectadas.push({
      start: indice_inicio_tendencia + 1,
      end: total_muestras,
      length: longitud_tendencia,
      direction: direccion_tendencia > 0 ? 'Tendencia ascendente persistente' : 'Tendencia descendente persistente'
    });
  }

  if (tendencias_detectadas.length === 0) return null;

  return {
    rule_id: 3,
    name: 'Regla 3 (Nelson): Tendencia de 6+ puntos consecutivos en aumento o descenso',
    severity: 'warning',
    count: tendencias_detectadas.length,
    affected_points: tendencias_detectadas,
    description: `Se detectaron ${tendencias_detectadas.length} tendencia(s) continua(s) de 6 o más lotes subiendo o bajando progresivamente.`,
    root_cause: 'Desgaste mecánico, ensuciamiento paulatino de celdas ópticas, o pérdida térmica continua en el circuito de enfriamiento.',
    corrective_action: 'Ejecutar limpieza CIP de celdas de medición y comprobar intercambiadores de calor.'
  };
}

/**
 * Evalúa la Regla 4 (14 oscilaciones continuas) y Regla 5 (2 de 3 en Zona A).
 * @param {Array<number>} valores_limpios - Vector de datos
 * @param {number} media_muestral - Media calculada
 * @param {number} desviacion_sigma - Desviación estándar
 * @param {number} total_muestras - Longitud del vector
 * @returns {Array<Object>} Lista de infracciones detectadas para reglas 4 y 5
 */
export function detectar_reglas_4_y_5(valores_limpios, media_muestral, desviacion_sigma, total_muestras) {
  const infracciones = [];

  // Regla 4: 14 puntos alternando consecutivamente (12 cambios de dirección seguidos)
  let contador_alternancia = 0;
  let max_alternancia = 0;
  for (let indice = 2; indice < total_muestras; indice++) {
    const diferencia_uno = valores_limpios[indice - 1] - valores_limpios[indice - 2];
    const diferencia_dos = valores_limpios[indice] - valores_limpios[indice - 1];
    if ((diferencia_uno > 0 && diferencia_dos < 0) || (diferencia_uno < 0 && diferencia_dos > 0)) {
      contador_alternancia++;
      if (contador_alternancia > max_alternancia) max_alternancia = contador_alternancia;
    } else {
      contador_alternancia = 0;
    }
  }

  if (max_alternancia >= 12) {
    infracciones.push({
      rule_id: 4,
      name: 'Regla 4 (Nelson): 14 puntos alternando continuamente hacia arriba y hacia abajo',
      severity: 'info',
      count: 1,
      affected_points: [{ note: 'Oscilación sistemática detectada en serie' }],
      description: 'El proceso oscila de forma excesiva entre valores altos y bajos consecutivamente.',
      root_cause: 'Sobreajuste del proceso (operadores corrigiendo excesivamente) o alternancia de dos tanques/equipos con diferente promedio.',
      corrective_action: 'Evitar ajustes reactivos lote a lote y verificar si los datos provienen de dos fuentes independientes combinadas.'
    });
  }

  // Regla 5: 2 de 3 en Zona A (> 2σ)
  let contador_regla_cinco = 0;
  for (let indice = 0; indice <= total_muestras - 3; indice++) {
    const tercia_valores = [valores_limpios[indice], valores_limpios[indice + 1], valores_limpios[indice + 2]];
    const cantidad_altos = tercia_valores.filter(v => (v - media_muestral) > 2 * desviacion_sigma).length;
    const cantidad_bajos = tercia_valores.filter(v => (media_muestral - v) > 2 * desviacion_sigma).length;
    if (cantidad_altos >= 2 || cantidad_bajos >= 2) {
      contador_regla_cinco++;
      indice += 2;
    }
  }

  if (contador_regla_cinco > 0) {
    infracciones.push({
      rule_id: 5,
      name: 'Regla 5 (Nelson): 2 de 3 puntos consecutivos en Zona A (> 2σ)',
      severity: 'warning',
      count: contador_regla_cinco,
      affected_points: [{ count: contador_regla_cinco }],
      description: `Advertencia temprana: ${contador_regla_cinco} evento(s) con 2 de 3 puntos aproximándose al límite crítico de 3σ.`,
      root_cause: 'Pérdida de centrado del proceso hacia la zona de advertencia superior o inferior.',
      corrective_action: 'Aumentar frecuencia de muestreo preventivo en el lote siguiente.'
    });
  }

  return infracciones;
}
