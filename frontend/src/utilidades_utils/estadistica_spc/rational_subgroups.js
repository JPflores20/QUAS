/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * rational_subgroups.js
 * Subgrupos racionales para gráficas SPC X̄ - S y medias móviles simples.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { calculate_mean, calculate_std_dev } from './statistics_core.js';

/**
 * Calcula la media móvil simple de tamaño k (SMA).
 * @param {number[]} valores_datos - Vector numérico
 * @param {number} [tamano_ventana=5] - Cantidad de observaciones
 * @returns {Array<number|null>} Serie de medias móviles
 */
export function calculate_moving_average(valores_datos, tamano_ventana = 5) {
  if (!valores_datos || valores_datos.length === 0) return [];
  const resultado = [];
  for (let indice = 0; indice < valores_datos.length; indice++) {
    if (indice < tamano_ventana - 1) {
      const subconjunto_inicial = valores_datos.slice(0, indice + 1);
      resultado.push(Number(calculate_mean(subconjunto_inicial).toFixed(4)));
    } else {
      const subconjunto_ventana = valores_datos.slice(indice - tamano_ventana + 1, indice + 1);
      resultado.push(Number(calculate_mean(subconjunto_ventana).toFixed(4)));
    }
  }
  return resultado;
}

/**
 * Divide la serie de lecturas en subgrupos racionales para la gráfica X̄ - S
 * Con constantes de control SPC (A3, B3, B4, c4) para tamaño n.
 * @param {number[]} valores_datos - Vector de observaciones
 * @param {number} [tamano_subgrupo=4] - Tamaño de subgrupo (4 o 5)
 * @returns {Object} Medias, desviaciones y límites SPC calculados
 */
export function calculate_rational_subgroups(valores_datos, tamano_subgrupo = 4) {
  const total_datos = valores_datos?.length || 0;
  if (!valores_datos || total_datos === 0) {
    return {
      subgroups: [], labels: [], means: [], s_values: [],
      overall_mean: 0, s_mean: 0,
      ucl_x: 0, lcl_x: 0, ucl_s: 0, lcl_s: 0,
      within_std: 0
    };
  }

  const tamano_k = tamano_subgrupo;
  const grupos = [];
  for (let indice = 0; indice < total_datos; indice += tamano_k) {
    const segmento = valores_datos.slice(indice, indice + tamano_k);
    if (segmento.length >= 2) {
      grupos.push(segmento);
    }
  }

  const es_n5 = tamano_k >= 5;
  const constante_a3 = es_n5 ? 1.427 : 1.628;
  const constante_b3 = 0;
  const constante_b4 = es_n5 ? 2.089 : 2.266;
  const constante_c4 = es_n5 ? 0.9400 : 0.9213;

  const valores_media = grupos.map(g => calculate_mean(g));
  const valores_desviacion = grupos.map(g => calculate_std_dev(g));

  const media_global = calculate_mean(valores_media);
  const desviacion_media = calculate_mean(valores_desviacion);

  const limite_superior_x = media_global + constante_a3 * desviacion_media;
  const limite_inferior_x = media_global - constante_a3 * desviacion_media;
  const limite_superior_s = constante_b4 * desviacion_media;
  const limite_inferior_s = constante_b3 * desviacion_media;
  const desviacion_within = constante_c4 > 0 ? desviacion_media / constante_c4 : desviacion_media;

  return {
    subgroups: grupos,
    labels: grupos.map((_, indice_sub) => `Sub ${indice_sub + 1} (L${indice_sub * tamano_k + 1}-${indice_sub * tamano_k + grupos[indice_sub].length})`),
    means: valores_media.map(m => Number(m.toFixed(4))),
    s_values: valores_desviacion.map(s => Number(s.toFixed(4))),
    overall_mean: Number(media_global.toFixed(4)),
    s_mean: Number(desviacion_media.toFixed(4)),
    ucl_x: Number(limite_superior_x.toFixed(4)),
    lcl_x: Number(limite_inferior_x.toFixed(4)),
    ucl_s: Number(limite_superior_s.toFixed(4)),
    lcl_s: Number(limite_inferior_s.toFixed(4)),
    within_std: Number(desviacion_within.toFixed(4))
  };
}
