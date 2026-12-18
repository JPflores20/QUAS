/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * home_template_grid.js
 * Plantilla HTML de la cuadrícula de 12 paneles SPC y gráficas analíticas.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { generar_html_tarjetas_primarias } from './home_template_cards_primary.js';
import { generar_html_tarjetas_secundarias } from './home_template_cards_secondary.js';

/**
 * Genera el marcado HTML de la cuadrícula de 12 paneles analíticos de alta precisión.
 * @returns {string} Código HTML de la cuadrícula de gráficas
 */
export function generar_html_cuadricula_graficas() {
  const tarjetas_primarias = generar_html_tarjetas_primarias();
  const tarjetas_secundarias = generar_html_tarjetas_secundarias();

  return `
    <div class="grid_reorder_toolbar">
      <span class="grid_reorder_hint">⋮⋮ Arrastra el encabezado de cualquier gráfica para moverla a tu gusto</span>
      <button type="button" class="btn_reset_grid_order" id="btn_reset_chart_order" title="Restaurar orden original de las gráficas">↺ Restablecer orden</button>
    </div>
    <div class="precision_chart_grid" id="precision_chart_grid">
      ${tarjetas_primarias}
      ${tarjetas_secundarias}
    </div>
  `;
}
