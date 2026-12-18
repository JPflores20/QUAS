/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * register_page.js
 * [ES] Punto de entrada SPA (#/register) de la vista dividida iniciando en Registro.
 * [EN] SPA route entrypoint (#/register) launching the split auth view in Register mode.
 */

import { render_login_page } from './login_page.js';

/** Renderiza la pantalla dividida iniciando directamente en el panel de Registro. */
export function render_register_page(container_element, deps = {}) {
  render_login_page(container_element, { ...deps, start_registering: true });
}
