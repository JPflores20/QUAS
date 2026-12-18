/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_constants_colors.js
 * Paleta de colores de metrología institucional y tipografías para gráficos.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

/** Paleta de colores de metrología institucional */
export const CHART_COLORS = {
  primary: '#1E3A8A',
  primary_light: 'rgba(30, 58, 138, 0.78)',
  primary_fill: 'rgba(37, 99, 235, 0.09)',
  accent: '#FACC15',
  accent_light: 'rgba(250, 204, 21, 0.18)',
  success: '#16A34A',
  success_fill: 'rgba(22, 163, 74, 0.08)',
  danger: '#DC2626',
  danger_light: 'rgba(220, 38, 38, 0.15)',
  info: '#3B82F6',
  white: '#FFFFFF',
  border: '#E5E7EB',
  grid: '#F1F5F9',
  histogram_bar: 'rgba(30, 58, 138, 0.78)',
  histogram_border: '#1E3A8A',
  gaussian_line: '#DC2626'
};

export const BASE_FONT_FAMILY = "'Montserrat', system-ui, -apple-system, sans-serif";

/**
 * Normaliza nombres técnicos de parámetros para títulos y leyendas de gráficos.
 * @param {string} param_key - Clave del parámetro
 * @returns {string} Nombre formateado
 */
export function format_parameter_name(param_key) {
  const parameters_map = {
    extracto_aparente: 'Extracto Aparente',
    ph: 'pH',
    color: 'Color',
    alcohol_volumen: 'Alcohol Vol.',
    alcohol_peso: 'Alcohol Peso',
    emo: 'E.M.O',
    rdf: 'Atenuación Real (RDF)'
  };
  return parameters_map[param_key] || (param_key ? param_key.toUpperCase() : 'Medición');
}

/**
 * Destruye una gráfica de forma segura evitando fugas de memoria en Canvas.
 * @param {Object|null} chart_instance - Instancia de Chart.js
 */
export function destroy_chart(chart_instance) {
  if (chart_instance && typeof chart_instance.destroy === 'function') {
    try {
      chart_instance.destroy();
    } catch (destroy_error) {}
  }
}
