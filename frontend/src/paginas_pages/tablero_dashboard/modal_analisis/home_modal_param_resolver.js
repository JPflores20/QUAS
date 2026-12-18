/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_param_resolver.js
 * En esta parte desarrollé la resolución dinámica multi-indicador para que al cambiar
 * de píldora en el modal se actualicen valores, límites PTS, estadísticas, tabla e inspección.
 */

import { get_active_parameter_specification } from '../../../utilidades_utils/especificaciones_pts/quality_semaphorization.js';
import { get_parameter_unit, format_param_name } from '../home_data_extractor.js';

/** Construye la lista normalizada de indicadores activos para el modal (2, 3, 4+ indicadores). */
export function get_modal_indicators_list(render_params) {
  if (!render_params) return [];
  if (Array.isArray(render_params.multi_indicators) && render_params.multi_indicators.length > 0) {
    return render_params.multi_indicators;
  }
  const lista = [];
  if (render_params.parameter_key) {
    lista.push({
      key: render_params.parameter_key,
      label: format_param_name(render_params.parameter_key),
      unit: render_params.unit || get_parameter_unit(render_params.parameter_key),
      color: '#1A237E',
      values: render_params.values || []
    });
  }
  if (render_params.compare_param_key && render_params.compare_param_key !== render_params.parameter_key) {
    lista.push({
      key: render_params.compare_param_key,
      label: format_param_name(render_params.compare_param_key),
      unit: render_params.compare_unit || get_parameter_unit(render_params.compare_param_key),
      color: '#06B6D4',
      values: render_params.compare_values || []
    });
  }
  return lista;
}

/** Calcula media y desviación estándar muestral de un arreglo filtrando nulos. */
function calcular_media_desv_serie(valores) {
  const validos = (valores || []).filter(v => typeof v === 'number' && !isNaN(v));
  if (validos.length === 0) return { mean: 0, std_dev: 0 };
  const media = validos.reduce((acc, v) => acc + v, 0) / validos.length;
  if (validos.length < 2) return { mean: media, std_dev: 0 };
  const varianza = validos.reduce((acc, v) => acc + Math.pow(v - media, 2), 0) / (validos.length - 1);
  return { mean: media, std_dev: Math.sqrt(varianza) };
}

/**
 * Resuelve los parámetros efectivos del modal colocando el indicador de la píldora activa
 * como serie principal y conservando TODOS los demás indicadores seleccionados.
 * @param {Object} base_params - Parámetros completos enviados desde el Dashboard
 * @returns {Object} Parámetros listos para renderizar gráfica, tabla e inspección
 */
export function resolve_modal_active_params(base_params) {
  if (!base_params) return base_params;
  const indicadores = get_modal_indicators_list(base_params);
  const clave_activa = base_params.active_modal_param || base_params.parameter_key;
  if (indicadores.length <= 1 || !clave_activa || clave_activa === base_params.parameter_key) {
    return base_params;
  }

  const ind_seleccionado = indicadores.find(ind => ind.key === clave_activa);
  if (!ind_seleccionado || !Array.isArray(ind_seleccionado.values)) return base_params;

  const otros_indicadores = indicadores.filter(ind => ind.key !== clave_activa);
  const multi_reordenado = [ind_seleccionado, ...otros_indicadores];
  const { mean, std_dev } = calcular_media_desv_serie(ind_seleccionado.values);
  const spec_activa = get_active_parameter_specification(
    base_params.brand_key || 'CORONA',
    clave_activa,
    base_params.proceso || 'fermentaciones'
  );
  const limites_activos = {
    min: spec_activa?.min ?? null,
    target: spec_activa?.target ?? null,
    max: spec_activa?.max ?? null
  };
  const primer_secundario = otros_indicadores[0] || null;

  return {
    ...base_params,
    parameter_key: clave_activa,
    unit: ind_seleccionado.unit || get_parameter_unit(clave_activa),
    values: ind_seleccionado.values,
    mean,
    std_dev,
    limits: limites_activos,
    multi_indicators: multi_reordenado,
    compare_param_key: primer_secundario ? primer_secundario.key : null,
    compare_values: primer_secundario ? primer_secundario.values : null,
    compare_unit: primer_secundario ? (primer_secundario.unit || get_parameter_unit(primer_secundario.key)) : ''
  };
}
