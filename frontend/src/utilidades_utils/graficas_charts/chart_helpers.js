/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_helpers.js
 * Fachada principal de constructores de gráficas analíticas para QUAS Lab.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { CHART_COLORS, destroy_chart } from './chart_constants_colors.js';
import { create_trend_chart } from './chart_trend_builder.js';
import { create_histogram_chart } from './chart_histogram_builder.js';

export {
  CHART_COLORS,
  destroy_chart,
  create_trend_chart,
  create_histogram_chart
};
