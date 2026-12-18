/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * pts_spec_builders.js
 * Constructores reutilizables de especificaciones PTS de 5 valores (Fermentación,
 * Reposos e Integrado BBT) sincronizados con Módulos 1, 2 y 3.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

/**
 * Construye una especificación bilateral de 5 valores (RL, LIE, Target, LSE, RS).
 * @param {number} red_low - Límite rojo inferior (-999 si no aplica)
 * @param {number} lower_spec - Límite inferior de especificación (LIE)
 * @param {number} target_value - Valor objetivo nominal
 * @param {number} upper_spec - Límite superior de especificación (LSE)
 * @param {number} red_high - Límite rojo superior (999 si no aplica)
 * @param {string} unit_label - Unidad metrológica
 * @returns {Object} Especificación PTS normalizada
 */
export function pts_spec(red_low, lower_spec, target_value, upper_spec, red_high, unit_label) {
  const has_low_red = red_low > -900;
  const has_high_red = red_high < 900;
  return {
    min: lower_spec,
    target: target_value,
    max: upper_spec,
    yellow_min_inf: has_low_red ? red_low : -999999,
    yellow_max_inf: has_low_red ? lower_spec : -999999,
    yellow_min_sup: has_high_red ? upper_spec : -999999,
    yellow_max_sup: has_high_red ? red_high : -999999,
    red_min: has_low_red ? red_low : null,
    red_max: has_high_red ? red_high : null,
    has_5_val: true,
    unit: unit_label
  };
}

/**
 * Construye una especificación unidireccional superior (ej. Turbiedad, O2, Aire).
 * @param {number} green_max - Máximo en zona óptima verde
 * @param {number} yellow_max - Tope de advertencia amarilla antes de rechazo rojo
 * @param {string} unit_label - Unidad metrológica
 * @returns {Object} Especificación PTS unidireccional
 */
export function pts_unidir(green_max, yellow_max, unit_label) {
  return {
    min: 0,
    target: Number((green_max / 2).toFixed(2)),
    max: green_max,
    yellow_min_inf: -999999,
    yellow_max_inf: -999999,
    yellow_min_sup: green_max,
    yellow_max_sup: yellow_max,
    red_min: 0,
    red_max: yellow_max,
    has_5_val: true,
    unidirectional: true,
    unit: unit_label
  };
}

/**
 * Deriva la especificación de Alcohol en Peso (% p/p) desde Alcohol en Volumen (% v/v).
 * @param {Object} av_spec - Especificación de Alcohol en Volumen
 * @returns {Object} Especificación equivalente en peso
 */
export function pts_ap_from_av(av_spec) {
  const scale_density = (value) => (value == null || value <= -900000 ? value : Number((value * 0.793).toFixed(4)));
  return {
    ...av_spec,
    min: scale_density(av_spec.min),
    target: scale_density(av_spec.target),
    max: scale_density(av_spec.max),
    yellow_min_inf: scale_density(av_spec.yellow_min_inf),
    yellow_max_inf: scale_density(av_spec.yellow_max_inf),
    yellow_min_sup: scale_density(av_spec.yellow_min_sup),
    yellow_max_sup: scale_density(av_spec.yellow_max_sup),
    red_min: av_spec.red_min != null ? scale_density(av_spec.red_min) : null,
    red_max: av_spec.red_max != null ? scale_density(av_spec.red_max) : null,
    unit: '% p/p'
  };
}

/**
 * Ensambla una entrada de marca para Fermentaciones o Fin de Reposo.
 */
export function build_process_brand(label, { ea, ph, color, av, emo, rdf, amargo }) {
  return {
    label,
    extracto_aparente: ea,
    ph,
    color,
    alcohol_volumen: av,
    alcohol_peso: pts_ap_from_av(av),
    emo,
    rdf,
    amargo
  };
}

export const BBT_DEFAULTS = {
  STD_CO2: pts_spec(2.55, 2.65, 2.75, 2.85, 2.95, '% v/v'),
  LIGHT_CO2: pts_spec(2.40, 2.50, 2.70, 2.90, 3.00, '% v/v'),
  STD_TURB: pts_unidir(18, 25, 'UH'),
  SPECIAL_TURB: pts_unidir(17, 25, 'UH'),
  DARK_TURB: pts_unidir(30, 40, 'UH'),
  CMF_TURB: pts_unidir(40, 50, 'UH'),
  STD_O2: pts_unidir(50, 80, 'ppb'),
  TIGHT_O2: pts_unidir(18, 50, 'ppb'),
  STD_AIRE: pts_unidir(0.15, 0.20, 'mL')
};

/**
 * Ensambla una entrada de marca para Integrado / Cerveza Terminada (BBT).
 */
export function build_bbt_brand(label, {
  ea, ph, color, av, ap = null, emo, rdf, amargo,
  co2 = BBT_DEFAULTS.STD_CO2,
  turb = BBT_DEFAULTS.STD_TURB,
  o2 = BBT_DEFAULTS.STD_O2,
  aire = BBT_DEFAULTS.STD_AIRE
}) {
  return {
    label,
    extracto_aparente: ea,
    ph,
    color,
    alcohol_volumen: av,
    alcohol_peso: ap || pts_ap_from_av(av),
    emo,
    rdf,
    amargo,
    co2,
    turbidez: turb,
    turbiedad: turb,
    o2,
    oxigeno: o2,
    aire
  };
}
