/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_plugins.js
 * Plugins interactivos de alta gama para Chart.js en QUAS Lab.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import Chart from 'chart.js/auto';
import zoomPlugin from 'chartjs-plugin-zoom';
import { get_chart_theme_colors, apply_chart_global_defaults } from './chart_theme_tokens.js';
import { verticalGuideCrosshairPlugin } from './chart_crosshair_plugin.js';
import { attach_chart_zoom_reset } from './chart_zoom_controller.js';
import { create_scrollable_html_tooltip } from './chart_tooltip_engine.js';

// Registrar plugins oficiales y personalizados en Chart.js
Chart.register(zoomPlugin);
Chart.register(verticalGuideCrosshairPlugin);

export {
  get_chart_theme_colors,
  apply_chart_global_defaults,
  verticalGuideCrosshairPlugin,
  attach_chart_zoom_reset,
  create_scrollable_html_tooltip
};
