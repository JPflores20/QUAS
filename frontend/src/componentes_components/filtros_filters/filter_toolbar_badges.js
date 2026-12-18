/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * filter_toolbar_badges.js
 * Generador de badges y píldoras visuales de filtros activos.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

/**
 * Genera la lista de badges para filtros activos.
 * @param {Object} filter_state - Estado de filtros
 * @param {number|null} real_rdf_min - RDF mínimo real en datos
 * @param {number|null} real_rdf_max - RDF máximo real en datos
 * @returns {Array<{key: string, label: string}>} Badges activos
 */
export function build_active_badges_list(filter_state, real_rdf_min, real_rdf_max) {
  const active_badges = [];
  if (filter_state.tanque) {
    active_badges.push({ key: 'tanque', label: `🛢️ TCC/Tanque ${filter_state.tanque}` });
  }
  if (filter_state.cocto) {
    active_badges.push({ key: 'cocto', label: `🔢 Cocto ${filter_state.cocto}` });
  }
  if (filter_state.linea && filter_state.linea !== 'ALL') {
    active_badges.push({ key: 'linea', label: `🏭 Línea ${filter_state.linea}` });
  }
  if (filter_state.marca && filter_state.marca !== 'ALL') {
    active_badges.push({ key: 'marca', label: `🏷️ ${filter_state.marca}` });
  }
  if (filter_state.turno !== 'ALL') {
    active_badges.push({ key: 'turno', label: `⏰ Turno ${filter_state.turno}` });
  }
  if (filter_state.operador !== 'ALL') {
    active_badges.push({ key: 'operador', label: `👨‍🔬 Op: ${filter_state.operador}` });
  }
  if (filter_state.rdf_min || filter_state.rdf_max) {
    const display_min = filter_state.rdf_min || (real_rdf_min ? real_rdf_min.toFixed(1) : 'Mín');
    const display_max = filter_state.rdf_max || (real_rdf_max ? real_rdf_max.toFixed(1) : 'Máx');
    active_badges.push({ key: 'rdf', label: `📊 RDF: ${display_min} a ${display_max}%` });
  }
  if (filter_state.quality_status !== 'ALL') {
    const quality_labels = {
      OUT_OF_SPEC: '⚠️ Fuera de Rango',
      IN_SPEC: '✅ En Rango',
      CORE_OK: '🟢 CORE: OK',
      SAP_OK: '🟢 SAP: OK'
    };
    active_badges.push({ key: 'quality_status', label: quality_labels[filter_state.quality_status] || filter_state.quality_status });
  }
  if (filter_state.date_from || filter_state.date_to) {
    active_badges.push({ key: 'dates', label: `📅 ${filter_state.date_from || 'Inicio'} → ${filter_state.date_to || 'Hoy'}` });
  }
  if (filter_state.search_text) {
    active_badges.push({ key: 'search_text', label: `🔍 "${filter_state.search_text}"` });
  }
  if (filter_state.extra_param !== 'ALL' && (filter_state.extra_min || filter_state.extra_max)) {
    active_badges.push({ key: 'extra', label: `📊 ${filter_state.extra_param.toUpperCase()}: ${filter_state.extra_min || 'Mín'} a ${filter_state.extra_max || 'Máx'}` });
  }
  return active_badges;
}
