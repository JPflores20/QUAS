/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * capability.js
 * Motor matemático de Capacidad del Proceso (Cp, Cpk, Pp, Ppk, Cpm, Z-Bench, PPM).
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 */

import { calculate_mean, calculate_std_dev } from './statistics.js';
import { standard_normal_cdf } from './normal_distribution.js';
import { calculate_regression } from './linear_regression.js';

export { standard_normal_cdf, calculate_regression };

/**
 * Calcula los índices completos de capacidad y desempeño del proceso cervecero.
 * @param {number[]} valores_mediciones - Vector de lecturas numéricas
 * @param {number} limite_inferior_especificacion - Límite Inferior (LSL / LI)
 * @param {number} limite_superior_especificacion - Límite Superior (USL / LS)
 * @param {number} [valor_objetivo] - Valor Nominal / Objetivo (Target)
 * @param {number} [valor_media] - Media pre-calculada
 * @param {number} [desviacion_global] - Desviación estándar total
 * @param {number} [desviacion_corto_plazo] - Desviación dentro de subgrupos (Within)
 * @returns {Object} Conjunto completo de métricas de capacidad
 */
export function calculate_cp_cpk(
  valores_mediciones,
  limite_inferior_especificacion,
  limite_superior_especificacion,
  valor_objetivo,
  valor_media,
  desviacion_global,
  desviacion_corto_plazo
) {
  const cantidad_muestras = valores_mediciones?.length || 0;
  if (!valores_mediciones || cantidad_muestras === 0) {
    return obtener_resultado_capacidad_vacio('Sin Datos', 'eval_red');
  }

  const lsl = Number(limite_inferior_especificacion);
  const usl = Number(limite_superior_especificacion);
  const tiene_lsl = !isNaN(lsl) && limite_inferior_especificacion !== null && limite_inferior_especificacion !== undefined;
  const tiene_usl = !isNaN(usl) && limite_superior_especificacion !== null && limite_superior_especificacion !== undefined;

  const media_mu = valor_media ?? calculate_mean(valores_mediciones);
  const sigma_global = desviacion_global ?? calculate_std_dev(valores_mediciones, media_mu);
  const objetivo = (valor_objetivo !== undefined && valor_objetivo !== null && !isNaN(Number(valor_objetivo)))
    ? Number(valor_objetivo)
    : (tiene_lsl && tiene_usl ? (lsl + usl) / 2 : media_mu);

  const sigma_corto = estimar_sigma_corto_plazo(valores_mediciones, desviacion_corto_plazo, sigma_global, cantidad_muestras);

  if (sigma_global === 0 || sigma_corto === 0) {
    return obtener_resultado_capacidad_vacio('Varianza Cero', 'eval_amber');
  }

  /* Desempeño a Largo Plazo (Pp, Ppk) */
  let pp = 0, ppl = 0, ppu = 0, ppk = 0;
  if (tiene_lsl && tiene_usl) {
    pp = (usl - lsl) / (6 * sigma_global);
    ppl = (media_mu - lsl) / (3 * sigma_global);
    ppu = (usl - media_mu) / (3 * sigma_global);
    ppk = Math.min(ppl, ppu);
  } else if (tiene_lsl) {
    ppl = (media_mu - lsl) / (3 * sigma_global);
    ppk = ppl;
    pp = ppl;
  } else if (tiene_usl) {
    ppu = (usl - media_mu) / (3 * sigma_global);
    ppk = ppu;
    pp = ppu;
  }

  /* Capacidad a Corto Plazo (Cp, Cpk) */
  let cp = 0, cpl = 0, cpu = 0, cpk = 0;
  if (tiene_lsl && tiene_usl) {
    cp = (usl - lsl) / (6 * sigma_corto);
    cpl = (media_mu - lsl) / (3 * sigma_corto);
    cpu = (usl - media_mu) / (3 * sigma_corto);
    cpk = Math.min(cpl, cpu);
  } else if (tiene_lsl) {
    cpl = (media_mu - lsl) / (3 * sigma_corto);
    cpk = cpl;
    cp = cpl;
  } else if (tiene_usl) {
    cpu = (usl - media_mu) / (3 * sigma_corto);
    cpk = cpu;
    cp = cpu;
  }

  /* Índice Taguchi Cpm */
  let cpm = 0;
  if (tiene_lsl && tiene_usl) {
    const desvio_objetivo = media_mu - objetivo;
    const taguchi_sigma = Math.sqrt(Math.pow(sigma_global, 2) + Math.pow(desvio_objetivo, 2));
    cpm = taguchi_sigma > 0 ? (usl - lsl) / (6 * taguchi_sigma) : 0;
  }

  const z_bench = Math.max(0, cpk * 3);

  /* Estimación PPM bajo curva normal */
  let prob_inferior = tiene_lsl ? standard_normal_cdf((lsl - media_mu) / sigma_global) : 0;
  let prob_superior = tiene_usl ? (1.0 - standard_normal_cdf((usl - media_mu) / sigma_global)) : 0;
  const ppm_estimado_inferior = Math.round(prob_inferior * 1_000_000);
  const ppm_estimado_superior = Math.round(prob_superior * 1_000_000);
  const ppm_estimado_total = ppm_estimado_inferior + ppm_estimado_superior;

  /* PPM observadas */
  let conteo_fuera = 0;
  valores_mediciones.forEach(valor => {
    if ((tiene_lsl && valor < lsl) || (tiene_usl && valor > usl)) {
      conteo_fuera++;
    }
  });
  const ppm_observado = Math.round((conteo_fuera / cantidad_muestras) * 1_000_000);
  const porcentaje_fuera = (conteo_fuera / cantidad_muestras) * 100;

  const { etiqueta_estatus, clase_estatus } = clasificar_estatus_calidad(cpk);

  return {
    cp: Number(cp.toFixed(4)),
    cpk: Number(cpk.toFixed(4)),
    cpl: Number(cpl.toFixed(4)),
    cpu: Number(cpu.toFixed(4)),
    pp: Number(pp.toFixed(4)),
    ppk: Number(ppk.toFixed(4)),
    ppl: Number(ppl.toFixed(4)),
    ppu: Number(ppu.toFixed(4)),
    cpm: Number(cpm.toFixed(4)),
    z_bench: Number(z_bench.toFixed(2)),
    ppm_estimated_total: ppm_estimado_total,
    ppm_estimated_lower: ppm_estimado_inferior,
    ppm_estimated_upper: ppm_estimado_superior,
    ppm_observed: ppm_observado,
    out_of_spec_count: conteo_fuera,
    out_of_spec_percent: Number(porcentaje_fuera.toFixed(2)),
    status_label: etiqueta_estatus,
    status_class: clase_estatus
  };
}

export function calculate_cp(valores, limite_inferior, limite_superior) {
  return calculate_cp_cpk(valores, limite_inferior, limite_superior).cp;
}

export function calculate_cpk(valores, limite_inferior, limite_superior) {
  return calculate_cp_cpk(valores, limite_inferior, limite_superior).cpk;
}

function estimar_sigma_corto_plazo(valores, desviacion_provista, sigma_global, cantidad_muestras) {
  if (desviacion_provista && !isNaN(desviacion_provista) && desviacion_provista > 0) {
    return desviacion_provista;
  }
  if (cantidad_muestras >= 2) {
    let suma_rango_movil = 0;
    for (let indice = 1; indice < cantidad_muestras; indice++) {
      suma_rango_movil += Math.abs(valores[indice] - valores[indice - 1]);
    }
    const promedio_rango_movil = suma_rango_movil / (cantidad_muestras - 1);
    return promedio_rango_movil / 1.128;
  }
  return sigma_global;
}

function clasificar_estatus_calidad(cpk) {
  if (cpk >= 1.67) return { etiqueta_estatus: 'Excelente / Clase 1 (≥ 1.67)', clase_estatus: 'eval_blue' };
  if (cpk >= 1.33) return { etiqueta_estatus: 'Capaz / Conforme (1.33 - 1.67)', clase_estatus: 'eval_green' };
  if (cpk >= 1.00) return { etiqueta_estatus: 'Marginal / Alerta (1.00 - 1.33)', clase_estatus: 'eval_amber' };
  return { etiqueta_estatus: 'No Capaz (< 1.00)', clase_estatus: 'eval_red' };
}

function obtener_resultado_capacidad_vacio(etiqueta, clase) {
  return {
    cp: 0, cpk: 0, cpl: 0, cpu: 0,
    pp: 0, ppk: 0, ppl: 0, ppu: 0,
    cpm: 0, z_bench: 0,
    ppm_estimated_total: 0, ppm_estimated_lower: 0, ppm_estimated_upper: 0,
    ppm_observed: 0, out_of_spec_count: 0, out_of_spec_percent: 0,
    status_label: etiqueta, status_class: clase
  };
}
