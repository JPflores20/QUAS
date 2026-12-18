/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * home_stats_calculator.js
 * Cálculo de estadísticas descriptivas, capacidad y estado de salud operativa.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  calculate_mean,
  calculate_std_dev,
  calculate_variance,
  calculate_standard_error,
  calculate_confidence_interval_95,
  calculate_median,
  calculate_skewness,
  calculate_kurtosis,
  calculate_anderson_darling,
  calculate_cp_cpk
} from '../../utilidades_utils/estadistica_spc/statistics.js';
import { normalize_brand_key, get_brand_specifications_master } from '../../utilidades_utils/especificaciones_pts/quality_brand_normalizer.js';

/**
 * Calcula métricas estadísticas descriptivas y de capacidad del proceso
 */
export function calcular_metricas_completas(registros, spec_limits, specs_dict, brand_filter, has_custom_limits, parameter_key, default_limits, brand_spec, proceso = 'fermentaciones') {
  const sample_values = registros.map(r => r.value).filter(v => typeof v === 'number' && !isNaN(v));
  const target = spec_limits.target ?? ((spec_limits.min + spec_limits.max) / 2);
  const mean_val = calculate_mean(sample_values);
  const std_dev_val = calculate_std_dev(sample_values, mean_val);
  const variance_val = calculate_variance(sample_values, mean_val);
  const se_val = calculate_standard_error(sample_values, std_dev_val);
  const ci_95 = calculate_confidence_interval_95(mean_val, se_val);
  const median_val = calculate_median(sample_values);
  const skewness_val = calculate_skewness(sample_values, mean_val, std_dev_val);
  const kurtosis_val = calculate_kurtosis(sample_values, mean_val, std_dev_val);
  const ad_test = calculate_anderson_darling(sample_values);
  const cap = calculate_cp_cpk(sample_values, spec_limits.min, spec_limits.max, target, mean_val, std_dev_val);

  const resolver_limites_marca = (clave_marca) => {
    const master = get_brand_specifications_master(clave_marca, proceso) || {};
    return master[parameter_key] || (specs_dict[clave_marca] || brand_spec)?.[parameter_key] || default_limits;
  };

  let real_out_of_spec_count = 0;
  if (brand_filter === 'Todas' && !has_custom_limits) {
    registros.forEach(registro => {
      if (typeof registro.value !== 'number' || isNaN(registro.value)) return;
      const raw_marca = registro.raw_record?.marca || registro.raw_record?.categoria || registro.raw_record?.pestaña || '';
      const clave_marca = normalize_brand_key(String(raw_marca)) || String(raw_marca).trim().toUpperCase();
      const limite_marca = resolver_limites_marca(clave_marca);
      if (limite_marca?.min != null && limite_marca?.max != null && (registro.value < limite_marca.min || registro.value > limite_marca.max)) {
        real_out_of_spec_count++;
      }
    });
  } else {
    real_out_of_spec_count = cap.out_of_spec_count;
  }

  let final_cp = cap.cp;
  let final_cpk = cap.cpk;
  let final_pp = cap.pp;
  let final_ppk = cap.ppk;
  let final_cpm = cap.cpm;

  if (brand_filter === 'Todas' && !has_custom_limits) {
    const mapa_marcas = {};
    registros.forEach(registro => {
      if (typeof registro.value !== 'number' || isNaN(registro.value)) return;
      const raw_marca = registro.raw_record?.marca || registro.raw_record?.categoria || registro.raw_record?.pestaña || 'CORONA';
      const clave = normalize_brand_key(String(raw_marca)) || 'CORONA';
      if (!mapa_marcas[clave]) mapa_marcas[clave] = [];
      mapa_marcas[clave].push(registro.value);
    });
    let suma_cpk = 0, suma_cp = 0, suma_pp = 0, suma_ppk = 0, suma_cpm = 0, muestras_contadas = 0;
    for (const [clave, valores] of Object.entries(mapa_marcas)) {
      if (valores.length >= 2) {
        const lims = resolver_limites_marca(clave);
        if (lims?.min == null || lims?.max == null) continue;
        const b_mean = calculate_mean(valores);
        const b_std = calculate_std_dev(valores, b_mean);
        const b_target = lims.target ?? ((lims.min + lims.max) / 2);
        const b_cap = calculate_cp_cpk(valores, lims.min, lims.max, b_target, b_mean, b_std);
        suma_cpk += b_cap.cpk * valores.length;
        suma_cp += b_cap.cp * valores.length;
        suma_ppk += b_cap.ppk * valores.length;
        suma_pp += b_cap.pp * valores.length;
        suma_cpm += b_cap.cpm * valores.length;
        muestras_contadas += valores.length;
      }
    }
    if (muestras_contadas > 0) {
      final_cpk = Number((suma_cpk / muestras_contadas).toFixed(3));
      final_cp = Number((suma_cp / muestras_contadas).toFixed(3));
      final_ppk = Number((suma_ppk / muestras_contadas).toFixed(3));
      final_pp = Number((suma_pp / muestras_contadas).toFixed(3));
      final_cpm = Number((suma_cpm / muestras_contadas).toFixed(3));
    }
  }

  const safe_min = sample_values.length > 0 ? Math.min(...sample_values) : 0;
  const safe_max = sample_values.length > 0 ? Math.max(...sample_values) : 0;

  return {
    mean: mean_val, std_dev: std_dev_val, variance: variance_val, standard_error: se_val,
    ci_lower: ci_95.lower, ci_upper: ci_95.upper, median: median_val, min: safe_min, max: safe_max,
    range: Number((safe_max - safe_min).toFixed(4)), skewness: skewness_val, kurtosis: kurtosis_val,
    is_normal: ad_test.is_normal, ad_p_value: ad_test.p_value,
    cv: (std_dev_val / (Math.abs(mean_val) || 1)) * 100,
    cp: final_cp, cpk: final_cpk, cpl: cap.cpl, cpu: cap.cpu,
    pp: final_pp, ppk: final_ppk, cpm: final_cpm,
    z_bench: Number((final_cpk * 3).toFixed(1)), ppm_estimated_total: cap.ppm_estimated_total,
    ppm_observed: Math.round((real_out_of_spec_count / (registros.length || 1)) * 1000000),
    out_of_spec_count: real_out_of_spec_count,
    out_of_spec_percent: Number(((real_out_of_spec_count / (registros.length || 1)) * 100).toFixed(2)),
    sample_count: sample_values.length,
    status_label: final_cpk >= 1.33 ? 'CAPAZ' : (final_cpk >= 1.0 ? 'ADECUADO' : 'EN OBSERVACIÓN'),
    status_class: final_cpk >= 1.33 ? 'health_dot_green' : (final_cpk >= 1.0 ? 'health_dot_blue' : 'health_dot_amber')
  };
}
