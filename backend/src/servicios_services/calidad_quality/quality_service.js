/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * quality_service.js
 * Servicio de procesamiento analítico y cálculo de métricas de calidad cervecera
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

/**
 * Límites de especificación estándar por marca de cerveza
 */
export const BEER_SPECIFICATIONS_CATALOG = {
  CORONA: {
    extracto_aparente: { target: 1.50, lower_spec_limit: 1.30, upper_spec_limit: 1.70 },
    ph: { target: 4.25, lower_spec_limit: 4.05, upper_spec_limit: 4.45 },
    color: { target: 5.50, lower_spec_limit: 4.80, upper_spec_limit: 6.20 },
    alcohol_volumen: { target: 4.55, lower_spec_limit: 4.35, upper_spec_limit: 4.75 },
    emo: { target: 2.10, lower_spec_limit: 1.80, upper_spec_limit: 2.40 }
  },
  VICTORIA: {
    extracto_aparente: { target: 1.70, lower_spec_limit: 1.50, upper_spec_limit: 1.90 },
    ph: { target: 4.30, lower_spec_limit: 4.10, upper_spec_limit: 4.50 },
    color: { target: 12.00, lower_spec_limit: 11.00, upper_spec_limit: 13.00 },
    alcohol_volumen: { target: 4.00, lower_spec_limit: 3.80, upper_spec_limit: 4.20 },
    emo: { target: 2.40, lower_spec_limit: 2.10, upper_spec_limit: 2.70 }
  },
  MODELO: {
    extracto_aparente: { target: 2.10, lower_spec_limit: 1.90, upper_spec_limit: 2.30 },
    ph: { target: 4.35, lower_spec_limit: 4.15, upper_spec_limit: 4.55 },
    color: { target: 7.20, lower_spec_limit: 6.50, upper_spec_limit: 7.90 },
    alcohol_volumen: { target: 5.30, lower_spec_limit: 5.10, upper_spec_limit: 5.50 },
    emo: { target: 2.50, lower_spec_limit: 2.20, upper_spec_limit: 2.80 }
  }
};

/**
 * Calcula la media aritmética de una serie numérica
 * @param {Array<number>} values_array
 * @returns {number}
 */
export function calculate_arithmetic_mean(values_array) {
  if (!Array.isArray(values_array) || values_array.length === 0) return 0;
  const values_sum = values_array.reduce((accumulator, current_value) => accumulator + current_value, 0);
  return Number((values_sum / values_array.length).toFixed(4));
}

/**
 * Calcula la desviación estándar muestral
 * @param {Array<number>} values_array
 * @param {number} arithmetic_mean
 * @returns {number}
 */
export function calculate_sample_standard_deviation(values_array, arithmetic_mean) {
  if (!Array.isArray(values_array) || values_array.length <= 1) return 0;
  const variance_sum = values_array.reduce((accumulator, current_value) => {
    return accumulator + Math.pow(current_value - arithmetic_mean, 2);
  }, 0);
  return Number(Math.sqrt(variance_sum / (values_array.length - 1)).toFixed(4));
}

/**
 * Calcula el índice de capacidad de proceso (Cp)
 * @param {number} lower_spec_limit
 * @param {number} upper_spec_limit
 * @param {number} standard_deviation
 * @returns {number}
 */
export function calculate_process_capability_cp(lower_spec_limit, upper_spec_limit, standard_deviation) {
  if (standard_deviation <= 0) return 0;
  return Number(((upper_spec_limit - lower_spec_limit) / (6 * standard_deviation)).toFixed(2));
}

/**
 * Genera registros de muestra para un módulo y marca específicos
 * @param {string} process_type
 * @param {string} brand_name
 * @param {number} total_records
 * @returns {Array<Object>}
 */
export function generate_process_records(process_type, brand_name = 'CORONA', total_records = 25) {
  const brand_specification = BEER_SPECIFICATIONS_CATALOG[brand_name] || BEER_SPECIFICATIONS_CATALOG.CORONA;
  const records_list = [];

  for (let record_index = 1; record_index <= total_records; record_index++) {
    const variance_factor = (Math.random() - 0.48) * 0.2;
    const sampling_date = new Date(Date.now() - (total_records - record_index) * 86400000).toISOString().slice(0, 10);

    records_list.push({
      record_id: `Q-${process_type.substring(0, 3).toUpperCase()}-${record_index.toString().padStart(4, '0')}`,
      process_type,
      sampling_date,
      tank_identifier: `TK-${Math.floor(Math.random() * 20 + 100)}`,
      brand_name,
      shift_period: `Turno ${(record_index % 3) + 1}`,
      analyst_name: ['Carlos Ruiz', 'Ana Morales', 'David Sanchez'][record_index % 3],
      extracto_aparente: Number((brand_specification.extracto_aparente.target + variance_factor * 0.25).toFixed(2)),
      ph: Number((brand_specification.ph.target + variance_factor * 0.15).toFixed(2)),
      color: Number((brand_specification.color.target + variance_factor * 0.5).toFixed(2)),
      alcohol_volumen: Number((brand_specification.alcohol_volumen.target + variance_factor * 0.3).toFixed(2)),
      emo: Number((brand_specification.emo.target + variance_factor * 0.2).toFixed(2))
    });
  }

  return records_list;
}
