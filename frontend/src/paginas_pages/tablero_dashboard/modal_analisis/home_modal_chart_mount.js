/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_chart_mount.js
 * Monta el contenedor flex de la gráfica (lienzo + inspector + cajón de detalle)
 * dentro del panel del modal y lo CONECTA al DOM vivo antes de crear cualquier
 * instancia de Chart.js, para que el hover, el tooltip y el clic funcionen siempre.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { build_modal_side_inspector_element, build_modal_detail_drawer_element } from './home_modal_dom_helpers.js';

/**
 * Construye y adjunta al panel el contenedor de la gráfica ampliada.
 * @param {HTMLElement} chart_pane - Panel destino ya conectado al DOM
 * @param {string} target_id - Identificador de la gráfica solicitada
 * @param {boolean} is_inspect_active - Indica si el inspector inicia visible
 * @returns {{canvas_element: HTMLCanvasElement|null, xs_host: HTMLElement|null}} Anfitriones donde se dibujará Chart.js
 */
export function mount_modal_chart_container(chart_pane, target_id, is_inspect_active) {
  const flex_container = document.createElement('div');
  flex_container.className = 'modal_chart_flex_container';
  flex_container.id = 'modal_chart_flex_container';

  let canvas_element = null;
  let xs_host = null;
  if (target_id === 'chart_xs_double') {
    xs_host = document.createElement('div');
    xs_host.style.cssText = 'flex: 1 1 0; min-width: 0; min-height: 0; display: flex; height: 100%; overflow: hidden;';
    flex_container.appendChild(xs_host);
  } else {
    const canvas_wrapper = document.createElement('div');
    canvas_wrapper.className = 'modal_canvas_wrapper';
    canvas_wrapper.style.cssText = 'position: relative; width: 100%; height: 100%; min-height: 0;';
    canvas_element = document.createElement('canvas');
    canvas_element.className = 'modal_canvas';
    canvas_wrapper.appendChild(canvas_element);
    flex_container.appendChild(canvas_wrapper);
  }

  flex_container.appendChild(build_modal_side_inspector_element(is_inspect_active));
  flex_container.appendChild(build_modal_detail_drawer_element());
  // En esta parte conecté primero al DOM vivo para que Chart.js registre bien los eventos de hover y clic.
  chart_pane.appendChild(flex_container);
  return { canvas_element, xs_host };
}
