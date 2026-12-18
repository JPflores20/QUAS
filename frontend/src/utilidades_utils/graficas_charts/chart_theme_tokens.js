/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_theme_tokens.js
 * Tokens de color, cuadrícula y tipografía según modo claro u oscuro en Chart.js.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import Chart from 'chart.js/auto';

/**
 * Obtiene los colores de diseño según el modo actual (claro u oscuro).
 * @returns {Object} Paleta de tokens de diseño para gráficos
 */
export function get_chart_theme_colors() {
  const is_dark_mode = typeof document !== 'undefined' && document.body.classList.contains('dark_mode_active');
  return {
    is_dark: is_dark_mode,
    grid: is_dark_mode ? 'rgba(255, 255, 255, 0.10)' : '#F1F5F9',
    grid_bold: is_dark_mode ? 'rgba(255, 255, 255, 0.18)' : '#E2E8F0',
    ticks: is_dark_mode ? '#CBD5E1' : '#475569',
    text: is_dark_mode ? '#FFFFFF' : '#0F172A',
    subtext: is_dark_mode ? '#94A3B8' : '#64748B',
    tooltip_bg: is_dark_mode ? 'rgba(11, 15, 25, 0.96)' : 'rgba(15, 23, 42, 0.94)',
    tooltip_border: is_dark_mode ? 'rgba(59, 130, 246, 0.55)' : 'rgba(30, 58, 138, 0.3)',
    guide_line: is_dark_mode ? '#3B82F6' : '#2563EB',
    guide_bar_start: is_dark_mode ? 'rgba(59, 130, 246, 0.25)' : 'rgba(37, 99, 235, 0.15)',
    guide_bar_mid: is_dark_mode ? 'rgba(59, 130, 246, 0.12)' : 'rgba(37, 99, 235, 0.06)',
    guide_bar_end: is_dark_mode ? 'rgba(99, 102, 241, 0.03)' : 'rgba(37, 99, 235, 0.01)',
    guide_glow: is_dark_mode ? 'rgba(59, 130, 246, 0.7)' : 'rgba(37, 99, 235, 0.45)',
    box_border: is_dark_mode ? '#475569' : '#CBD5E1'
  };
}

/**
 * Aplica los valores por defecto globales en Chart.js según el tema activo.
 */
export function apply_chart_global_defaults() {
  const theme_tokens = get_chart_theme_colors();
  Chart.defaults.color = theme_tokens.ticks;
  Chart.defaults.borderColor = theme_tokens.grid;
  if (!Chart.defaults.font) Chart.defaults.font = {};
  Chart.defaults.font.family = "'Montserrat', system-ui, -apple-system, sans-serif";
}

apply_chart_global_defaults();
