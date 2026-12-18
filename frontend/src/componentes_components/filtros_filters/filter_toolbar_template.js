/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * filter_toolbar_template.js
 * Generador de plantillas HTML para la barra de filtros avanzados.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { build_active_badges_list } from './filter_toolbar_badges.js';
export { build_active_badges_list };

/**
 * Genera el marcado HTML completo para la barra de filtros de alta precisión.
 * @param {Object} render_options - Opciones de renderizado
 * @returns {string} Código HTML estructurado
 */
export function build_filter_toolbar_html({
  filter_state, all_tanks_list, operators_list, brands_list = [],
  process_name = null, real_rdf_min, real_rdf_max, active_badges
}) {
  const is_mostos = process_name === 'mostos';
  const rdf_placeholder_min = real_rdf_min !== null ? `Mín (${real_rdf_min.toFixed(1)})` : 'Mín (60.0)';
  const rdf_placeholder_max = real_rdf_max !== null ? `Máx (${real_rdf_max.toFixed(1)})` : 'Máx (68.0)';
  const rdf_title = real_rdf_min !== null ? `Rango real detectado: ${real_rdf_min.toFixed(1)}% a ${real_rdf_max.toFixed(1)}%` : 'Nivel de RDF (%)';
  const has_any_filter = active_badges.length > 0;

  const active_badges_html = active_badges.map(badge_item => `
    <span class="filter_badge_pill">
      ${badge_item.label}
      <button type="button" class="btn_pill_remove" data-filter-key="${badge_item.key}" title="Quitar este filtro">✕</button>
    </span>
  `).join('');

  const mostos_controls = `
        <div class="filter_control_cell">
          <label class="cell_label">🔢 Cocto:</label>
          <input type="text" id="filter_cocto_input" class="filter_select_control" placeholder="Ej: 8662" value="${filter_state.cocto || ''}">
        </div>
        <div class="filter_control_cell turno_cell">
          <label class="cell_label">🏭 Línea Producción:</label>
          <div class="turno_pills_group">
            ${['ALL', '1', '2', '3', '4'].map(ln => `<button type="button" class="turno_pill linea_pill ${(filter_state.linea || 'ALL') === ln ? 'active' : ''}" data-linea="${ln}">${ln === 'ALL' ? 'Todas' : `L${ln}`}</button>`).join('')}
          </div>
        </div>
        <div class="filter_control_cell">
          <label class="cell_label">🏷️ Marca:</label>
          <select id="filter_marca_select" class="filter_select_control">
            <option value="ALL">Todas las Marcas (${brands_list.length})</option>
            ${brands_list.map(m => `<option value="${m}" ${filter_state.marca === m ? 'selected' : ''}>${m}</option>`).join('')}
          </select>
        </div>`;

  const standard_controls = `
        <div class="filter_control_cell turno_cell">
          <label class="cell_label">⏰ Turno:</label>
          <div class="turno_pills_group">
            <button type="button" class="turno_pill ${filter_state.turno === 'ALL' ? 'active' : ''}" data-turno="ALL">Todos</button>
            <button type="button" class="turno_pill ${filter_state.turno === '1' ? 'active' : ''}" data-turno="1">T1</button>
            <button type="button" class="turno_pill ${filter_state.turno === '2' ? 'active' : ''}" data-turno="2">T2</button>
            <button type="button" class="turno_pill ${filter_state.turno === '3' ? 'active' : ''}" data-turno="3">T3</button>
          </div>
        </div>
        <div class="filter_control_cell">
          <label class="cell_label">👨‍🔬 Operador:</label>
          <select id="filter_operador_select" class="filter_select_control">
            <option value="ALL">Todos los Operadores (${operators_list.length})</option>
            ${operators_list.map(operator_name => `<option value="${operator_name}" ${filter_state.operador === operator_name ? 'selected' : ''}>${operator_name}</option>`).join('')}
          </select>
        </div>`;

  return `
    <div class="filter_toolbar_card precision_filter_card">
      <div class="filter_precision_grid">
        <div class="filter_control_cell tank_cell">
          <label class="cell_label">${is_mostos ? '🛢️ TCC:' : '🛢️ Tanque:'}</label>
          <div class="tank_input_wrap">
            <input type="text" id="filter_tanque_input" class="filter_select_control tank_quick_input" list="datalist_140_tanks" placeholder="${is_mostos ? 'Ej: 138' : '1-140 (Ej: 45)'}" value="${filter_state.tanque || ''}">
            <datalist id="datalist_140_tanks">
              ${all_tanks_list.map(tank_number => `<option value="${tank_number}"></option>`).join('')}
            </datalist>
          </div>
        </div>
        ${is_mostos ? mostos_controls : standard_controls}

        <div class="filter_control_cell rdf_control_cell">
          <label class="cell_label" title="${rdf_title}">⚡ Nivel RDF (%):</label>
          <div class="rdf_inputs_wrap">
            <input type="number" step="0.1" id="filter_rdf_min" class="filter_input_num" placeholder="${rdf_placeholder_min}" value="${filter_state.rdf_min || ''}">
            <span style="color: #94a3b8; font-size: 0.8rem;">a</span>
            <input type="number" step="0.1" id="filter_rdf_max" class="filter_input_num" placeholder="${rdf_placeholder_max}" value="${filter_state.rdf_max || ''}">
          </div>
        </div>

        <div class="filter_control_cell">
          <label class="cell_label">🏷️ Calidad / Liberación:</label>
          <select id="filter_quality_select" class="filter_select_control">
            <option value="ALL" ${filter_state.quality_status === 'ALL' ? 'selected' : ''}>Todos los registros</option>
            <option value="OUT_OF_SPEC" ${filter_state.quality_status === 'OUT_OF_SPEC' ? 'selected' : ''}>⚠️ Solo Fuera de Rango (Alertas)</option>
            <option value="IN_SPEC" ${filter_state.quality_status === 'IN_SPEC' ? 'selected' : ''}>✅ Solo En Especificación</option>
            ${is_mostos ? '' : `
              <option value="CORE_OK" ${filter_state.quality_status === 'CORE_OK' ? 'selected' : ''}>🟢 Solo Liberados CORE OK</option>
              <option value="SAP_OK" ${filter_state.quality_status === 'SAP_OK' ? 'selected' : ''}>🟢 Solo Liberados SAP OK</option>
            `}
          </select>
        </div>

        <div class="filter_control_cell actions_cell">
          <label class="cell_label">&nbsp;</label>
          <div style="display: flex; gap: 0.4rem;">
            <button type="button" class="btn_filter_apply" id="btn_filter_apply" title="Aplicar filtros">
              <span>🔍</span> Filtrar
            </button>
            ${has_any_filter ? `
              <button type="button" class="btn_filter_clear" id="btn_filter_clear" title="Restablecer filtros">
                <span>🧹</span> Limpiar
              </button>
            ` : ''}
          </div>
        </div>
      </div>

      <div class="filter_sub_row">
        <div class="filter_quick_dates_wrap">
          <span class="sub_label">📅 Fecha:</span>
          <div class="quick_date_pills">
            <button type="button" class="quick_date_btn" data-date-range="all">Todo</button>
            <button type="button" class="quick_date_btn" data-date-range="today">Hoy</button>
            <button type="button" class="quick_date_btn" data-date-range="7d">7 días</button>
            <button type="button" class="quick_date_btn" data-date-range="30d">30 días</button>
            <button type="button" class="quick_date_btn" data-date-range="month">Este Mes</button>
            <button type="button" class="quick_date_btn" data-date-range="year">${new Date().getFullYear()}</button>
          </div>
          <div class="date_pickers_inline">
            <input type="date" id="filter_date_from" class="filter_input_date_sm" value="${filter_state.date_from || ''}">
            <span style="color: #64748b; font-size: 0.75rem;">-</span>
            <input type="date" id="filter_date_to" class="filter_input_date_sm" value="${filter_state.date_to || ''}">
          </div>
        </div>

        <div class="filter_inline_search">
          <span style="font-size: 0.85rem; opacity: 0.7;">🔎</span>
          <input type="text" id="filter_search_input" class="inline_search_input" placeholder="Buscar texto general..." value="${filter_state.search_text || ''}">
          ${filter_state.search_text ? '<button type="button" class="btn_clear_mini" id="btn_clear_search">✕</button>' : ''}
        </div>

        <button type="button" class="btn_extra_toggle ${filter_state.is_extra_open ? 'active' : ''}" id="btn_extra_toggle">
          <span>⚙️</span> ${is_mostos ? 'Otros Parámetros (pH, EMO, Color, SG, FR)' : 'Otros Parámetros (pH, EA, Color)'} ▾
        </button>
      </div>

      <div class="extra_params_panel" id="extra_params_panel" style="display: ${filter_state.is_extra_open ? 'flex' : 'none'};">
        <div class="extra_param_item">
          <label class="cell_label">Parámetro Adicional:</label>
          <select id="filter_extra_param" class="filter_select_control">
            <option value="ALL">Seleccionar...</option>
            ${is_mostos ? `
              <option value="ph" ${filter_state.extra_param === 'ph' ? 'selected' : ''}>pH Mosto Frío</option>
              <option value="emo" ${filter_state.extra_param === 'emo' ? 'selected' : ''}>EMO (°P)</option>
              <option value="color" ${filter_state.extra_param === 'color' ? 'selected' : ''}>Color Mosto Frío (SRM)</option>
              <option value="sg" ${filter_state.extra_param === 'sg' ? 'selected' : ''}>SG (Gravedad Específica)</option>
              <option value="fr" ${filter_state.extra_param === 'fr' ? 'selected' : ''}>FR</option>
            ` : `
              <option value="ea" ${filter_state.extra_param === 'ea' ? 'selected' : ''}>Extracto Aparente EA (°P)</option>
              <option value="ph" ${filter_state.extra_param === 'ph' ? 'selected' : ''}>pH</option>
              <option value="color" ${filter_state.extra_param === 'color' ? 'selected' : ''}>Color (EBC / Abs 430)</option>
              <option value="av" ${filter_state.extra_param === 'av' ? 'selected' : ''}>Alcohol en Volumen AV (% v/v)</option>
              <option value="ap" ${filter_state.extra_param === 'ap' ? 'selected' : ''}>Alcohol en Peso AP (% w/w)</option>
              <option value="emo" ${filter_state.extra_param === 'emo' ? 'selected' : ''}>EMO</option>
            `}
          </select>
        </div>
        <div class="extra_param_item">
          <label class="cell_label">Rango:</label>
          <div style="display: flex; align-items: center; gap: 0.4rem;">
            <input type="number" step="any" id="filter_extra_min" class="filter_input_num" placeholder="Mín" value="${filter_state.extra_min || ''}">
            <span style="color: #94a3b8; font-size: 0.8rem;">a</span>
            <input type="number" step="any" id="filter_extra_max" class="filter_input_num" placeholder="Máx" value="${filter_state.extra_max || ''}">
          </div>
        </div>
      </div>

      ${has_any_filter ? `
        <div class="filter_active_badges_row">
          <span class="active_badges_label">Filtros aplicados:</span>
          ${active_badges_html}
        </div>
      ` : ''}
    </div>
  `;
}
