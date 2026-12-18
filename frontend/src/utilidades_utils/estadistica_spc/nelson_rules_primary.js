/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * nelson_rules_primary.js
 * Detectores de Reglas 1 (Fuera de 3-Sigma/Especificación) y 2 (Rachas).
 * Cumple con estándar snake_case y límite de menos de 200 líneas.
 * ==============================================================================
 */

/**
 * Evalúa la Regla 1: Puntos que sobrepasan ±3 desviaciones estándar o límites de especificación.
 * @param {Array<number>} valores_limpios - Vector numérico de mediciones
 * @param {number} media_muestral - Media calculada
 * @param {number} desviacion_sigma - Desviación estándar
 * @param {Object} limites_especificacion - Límites de especificación { li, ls }
 * @returns {Object|null} Objeto de infracción o null si no existe
 */
export function detectar_regla_1_fuera_de_control(valores_limpios, media_muestral, desviacion_sigma, limites_especificacion) {
  const indices_afectados = [];
  valores_limpios.forEach((valor_individual, indice_posicion) => {
    const distancia_a_media = Math.abs(valor_individual - media_muestral);
    const supera_tres_sigma = distancia_a_media > (3 * desviacion_sigma);
    const fuera_de_especificacion = (limites_especificacion.li !== undefined && valor_individual < limites_especificacion.li) ||
                                    (limites_especificacion.ls !== undefined && valor_individual > limites_especificacion.ls);

    if (supera_tres_sigma || fuera_de_especificacion) {
      indices_afectados.push({
        index: indice_posicion + 1,
        value: valor_individual,
        dist_sigma: (distancia_a_media / desviacion_sigma).toFixed(2)
      });
    }
  });

  if (indices_afectados.length === 0) return null;

  return {
    rule_id: 1,
    name: 'Regla 1 (Nelson): Punto fuera de 3σ o fuera de especificación',
    severity: 'critical',
    count: indices_afectados.length,
    affected_points: indices_afectados,
    description: `${indices_afectados.length} punto(s) exceden el límite de 3 desviaciones estándar (±3σ) o la especificación nominal.`,
    root_cause: 'Causa especial de variación severa: descalibración de equipo, error en muestreo o desvío crítico de proceso.',
    corrective_action: 'Reanalizar muestra por duplicado de inmediato. Si persiste, retener lote y notificar a supervisión de bodega.'
  };
}

/**
 * Evalúa la Regla 2: Racha de 8 o más puntos consecutivos en el mismo lado de la media.
 * @param {Array<number>} valores_limpios - Vector numérico de mediciones
 * @param {number} media_muestral - Media calculada
 * @param {number} total_muestras - Cantidad de observaciones
 * @returns {Object|null} Objeto de infracción o null si no existe
 */
export function detectar_regla_2_rachas(valores_limpios, media_muestral, total_muestras) {
  const rachas_detectadas = [];
  let lado_actual = 0;
  let longitud_racha_actual = 0;
  let indice_inicio_racha = 0;

  for (let indice = 0; indice < total_muestras; indice++) {
    const valor_actual = valores_limpios[indice];
    const lado = valor_actual > media_muestral ? 1 : (valor_actual < media_muestral ? -1 : 0);

    if (lado === lado_actual && lado !== 0) {
      longitud_racha_actual++;
    } else {
      if (longitud_racha_actual >= 8) {
        rachas_detectadas.push({
          start: indice_inicio_racha + 1,
          end: indice,
          length: longitud_racha_actual,
          side: lado_actual > 0 ? 'Por encima de la media' : 'Por debajo de la media'
        });
      }
      lado_actual = lado;
      longitud_racha_actual = 1;
      indice_inicio_racha = indice;
    }
  }

  if (longitud_racha_actual >= 8) {
    rachas_detectadas.push({
      start: indice_inicio_racha + 1,
      end: total_muestras,
      length: longitud_racha_actual,
      side: lado_actual > 0 ? 'Por encima de la media' : 'Por debajo de la media'
    });
  }

  if (rachas_detectadas.length === 0) return null;

  return {
    rule_id: 2,
    name: 'Regla 2 (Nelson): Racha de 8+ puntos consecutivos del mismo lado de la media',
    severity: 'warning',
    count: rachas_detectadas.length,
    affected_points: rachas_detectadas,
    description: `Se detectaron ${rachas_detectadas.length} racha(s) de 8 o más lotes consecutivos estancados en un solo lado de la media.`,
    root_cause: 'Desvío sistemático sostenido (Drift): nuevo lote de malta, calibración desfasada del densímetro o temperatura de fermentación fija.',
    corrective_action: 'Verificar cero/calibración con agua destilada en Anton Paar y revisar perfil de temperatura en tanques activos.'
  };
}
