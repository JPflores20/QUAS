/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * data_entry_calculator.js
 * Lógica analítica interactiva y autocompletado para el formulario de muestras.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { BEER_BRANDS_SPECIFICATIONS } from '../../utilidades_utils/especificaciones_pts/constants.js';
import {
  calculate_abs_430,
  calculate_alcohol_volume,
  calculate_rdf
} from '../../utilidades_utils/estadistica_spc/analytical_formulas.js';
import { parsear_numero_seguro } from '../../utilidades_utils/nucleo_core/numeric_parser.js';

/**
 * Actualiza las etiquetas de rangos de norma según la marca seleccionada.
 * @param {string} selected_brand - Marca cervecera
 * @param {Object} dom_targets - Referencias a elementos span en el DOM
 */
export function update_spec_targets(selected_brand, dom_targets) {
  const brand_specification = BEER_BRANDS_SPECIFICATIONS[selected_brand] || BEER_BRANDS_SPECIFICATIONS['CORONA'] || {};

  if (brand_specification.extracto_aparente && dom_targets.extracto) {
    dom_targets.extracto.textContent = `Norma: ${brand_specification.extracto_aparente.min} a ${brand_specification.extracto_aparente.max}`;
  }
  if (brand_specification.ph && dom_targets.ph) {
    dom_targets.ph.textContent = `Norma: ${brand_specification.ph.min} a ${brand_specification.ph.max}`;
  }
  if (brand_specification.color && dom_targets.color) {
    dom_targets.color.textContent = `Norma: ${brand_specification.color.min} a ${brand_specification.color.max}`;
  }
  if (brand_specification.emo && dom_targets.emo) {
    dom_targets.emo.textContent = `Norma: ${brand_specification.emo.min} a ${brand_specification.emo.max}`;
  }
  if (brand_specification.alcohol_peso && dom_targets.alcohol_peso) {
    dom_targets.alcohol_peso.textContent = `Norma: ${brand_specification.alcohol_peso.min} a ${brand_specification.alcohol_peso.max}`;
  }
  if (brand_specification.alcohol_volumen && dom_targets.alcohol_vol) {
    dom_targets.alcohol_vol.textContent = `Norma: ${brand_specification.alcohol_volumen.min} a ${brand_specification.alcohol_volumen.max}`;
  }
}

/**
 * Recalcula en tiempo real ABS 430, ER y RDF según los inputs del usuario.
 * @param {Object} input_elements - Elementos de entrada de datos
 * @param {Object} display_elements - Elementos para mostrar los resultados en vivo
 */
export function recalculate_entry_formulas(input_elements, display_elements) {
  const color_value = parsear_numero_seguro(input_elements.color.value);
  if (color_value !== null && color_value > 0) {
    input_elements.abs_430.value = calculate_abs_430(color_value);
  }

  const alcohol_peso_value = parsear_numero_seguro(input_elements.alcohol_peso.value);
  if (alcohol_peso_value !== null && alcohol_peso_value > 0 && !input_elements.alcohol_volumen.value) {
    input_elements.alcohol_volumen.value = calculate_alcohol_volume(alcohol_peso_value);
  }

  const extracto_aparente_val = parsear_numero_seguro(input_elements.extracto.value);
  const extracto_materia_orig_val = parsear_numero_seguro(input_elements.emo.value);

  if (extracto_aparente_val !== null && extracto_materia_orig_val !== null && extracto_materia_orig_val > 0) {
    const extracto_real_calculado = (0.1808 * extracto_materia_orig_val) + (0.8192 * extracto_aparente_val);
    display_elements.live_er_value.textContent = `${extracto_real_calculado.toFixed(2)} °P`;

    const rdf_calculado = calculate_rdf(extracto_materia_orig_val, extracto_aparente_val);
    display_elements.live_rdf_value.textContent = `${rdf_calculado.toFixed(1)} %`;

    const porcentaje_barra = Math.min(100, Math.max(0, rdf_calculado));
    display_elements.live_rdf_bar.style.width = `${porcentaje_barra}%`;

    display_elements.live_rdf_status.style.display = 'inline-block';
    if (rdf_calculado >= 60 && rdf_calculado <= 68) {
      display_elements.live_rdf_status.textContent = 'Óptimo (60-68%)';
      display_elements.live_rdf_status.style.background = 'rgba(16, 185, 129, 0.2)';
      display_elements.live_rdf_status.style.color = '#10b981';
      display_elements.live_rdf_status.style.border = '1px solid rgba(16, 185, 129, 0.4)';
      display_elements.live_rdf_bar.style.background = '#10b981';
    } else if (rdf_calculado < 60) {
      display_elements.live_rdf_status.textContent = 'Bajo (<60%)';
      display_elements.live_rdf_status.style.background = 'rgba(239, 68, 68, 0.2)';
      display_elements.live_rdf_status.style.color = '#ef4444';
      display_elements.live_rdf_status.style.border = '1px solid rgba(239, 68, 68, 0.4)';
      display_elements.live_rdf_bar.style.background = '#ef4444';
    } else {
      display_elements.live_rdf_status.textContent = 'Alto (>68%)';
      display_elements.live_rdf_status.style.background = 'rgba(245, 158, 11, 0.2)';
      display_elements.live_rdf_status.style.color = '#f59e0b';
      display_elements.live_rdf_status.style.border = '1px solid rgba(245, 158, 11, 0.4)';
      display_elements.live_rdf_bar.style.background = '#f59e0b';
    }
  } else {
    display_elements.live_er_value.textContent = '— °P';
    display_elements.live_rdf_value.textContent = '— %';
    display_elements.live_rdf_bar.style.width = '0%';
    display_elements.live_rdf_status.style.display = 'none';
  }
}

/**
 * Llena el formulario con los valores analíticos objetivo de la marca.
 * @param {string} selected_brand - Marca cervecera
 * @param {Object} input_elements - Elementos de formulario
 */
export function auto_fill_brand_values(selected_brand, input_elements) {
  const brand_specification = BEER_BRANDS_SPECIFICATIONS[selected_brand] || BEER_BRANDS_SPECIFICATIONS['CORONA'];

  input_elements.tank.value = String(Math.floor(Math.random() * 140) + 1);
  input_elements.extracto.value = brand_specification.extracto_aparente ? brand_specification.extracto_aparente.target : 2.70;
  input_elements.ph.value = brand_specification.ph ? brand_specification.ph.target : 4.20;
  input_elements.color.value = brand_specification.color ? brand_specification.color.target : 3.45;
  input_elements.abs_430.value = calculate_abs_430(parseFloat(input_elements.color.value));
  input_elements.emo.value = brand_specification.emo ? brand_specification.emo.target : 11.30;
  input_elements.alcohol_peso.value = brand_specification.alcohol_peso ? brand_specification.alcohol_peso.target : 3.84;
  input_elements.alcohol_volumen.value = brand_specification.alcohol_volumen ? brand_specification.alcohol_volumen.target : 4.78;
}
