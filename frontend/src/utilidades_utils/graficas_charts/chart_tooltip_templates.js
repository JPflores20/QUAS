/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_tooltip_templates.js
 * Plantillas HTML y posicionamiento geométrico para tooltips flotantes en Chart.js.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

let highest_tooltip_z_index = 10000;

export function standard_normal_cdf(standard_z) {
  const polynomial_constant = 0.2316419;
  const coeff_1 = 0.319381530;
  const coeff_2 = -0.356563782;
  const coeff_3 = 1.781477937;
  const coeff_4 = -1.821255978;
  const coeff_5 = 1.330274429;
  const abs_z_value = Math.abs(standard_z);
  const factor_t = 1.0 / (1.0 + polynomial_constant * abs_z_value);
  const probability_density = (1.0 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * abs_z_value * abs_z_value);
  const polynomial_result = ((((coeff_5 * factor_t + coeff_4) * factor_t + coeff_3) * factor_t + coeff_2) * factor_t + coeff_1) * factor_t;
  const cumulative_density = 1.0 - probability_density * polynomial_result;
  return standard_z < 0 ? (1.0 - cumulative_density) : cumulative_density;
}

export function position_tooltip_to_right(tooltip_element, target_coord_x, target_coord_y, canvas_bounding_rect) {
  tooltip_element.style.display = 'flex';
  const viewport_width = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : (canvas_bounding_rect?.width || 1280);
  const viewport_height = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : (canvas_bounding_rect?.height || 800);
  const screen_coord_x = (canvas_bounding_rect?.left || 0) + target_coord_x;
  const screen_coord_y = (canvas_bounding_rect?.top || 0) + target_coord_y;
  const element_width = tooltip_element.offsetWidth || Math.min(296, viewport_width - 24);
  const element_height = tooltip_element.offsetHeight || 150;
  const clearance_offset = 22;

  let is_lateral = true;
  let is_positioned_right = true;
  let calculated_left = 0;
  let calculated_top = 0;

  // 1. Posicionamiento lateral en viewport: jamás tapa el cursor ni el punto activo
  if (screen_coord_x + clearance_offset + element_width <= viewport_width - 10) {
    calculated_left = screen_coord_x + clearance_offset;
    is_positioned_right = true;
  } else if (screen_coord_x - clearance_offset - element_width >= 10) {
    calculated_left = screen_coord_x - clearance_offset - element_width;
    is_positioned_right = false;
  } else {
    is_lateral = false;
    calculated_left = Math.max(10, Math.min(viewport_width - element_width - 10, screen_coord_x - element_width / 2));
  }

  // 2. Alineación vertical y flecha láser apuntando al punto medido
  if (is_lateral) {
    calculated_top = screen_coord_y - (element_height / 2);
    if (calculated_top < 10) calculated_top = 10;
    if (calculated_top + element_height > viewport_height - 10) {
      calculated_top = Math.max(10, viewport_height - element_height - 10);
    }
    const arrow_top = Math.max(16, Math.min(element_height - 16, screen_coord_y - calculated_top));
    tooltip_element.style.setProperty('--arrow-top', `${arrow_top}px`);
  } else {
    const place_above = screen_coord_y >= element_height + 24;
    calculated_top = place_above ? (screen_coord_y - element_height - 20) : (screen_coord_y + 20);
    if (calculated_top < 10) calculated_top = 10;
    if (calculated_top + element_height > viewport_height - 10) {
      calculated_top = Math.max(10, viewport_height - element_height - 10);
    }
    const arrow_left = Math.max(16, Math.min(element_width - 16, screen_coord_x - calculated_left));
    tooltip_element.style.setProperty('--arrow-left', `${arrow_left}px`);
    tooltip_element.classList.toggle('pos_above', place_above);
    tooltip_element.classList.toggle('pos_below', !place_above);
  }

  tooltip_element.style.left = `${Math.round(calculated_left)}px`;
  tooltip_element.style.top = `${Math.round(calculated_top)}px`;
  tooltip_element.classList.toggle('pos_right', is_lateral && is_positioned_right);
  tooltip_element.classList.toggle('pos_left', is_lateral && !is_positioned_right);
  if (is_lateral) {
    tooltip_element.classList.remove('pos_above', 'pos_below');
  }
}

export function render_tooltip_content(points_to_render, is_pinned_point, options_config = {}) {
  const {
    title_prefix = 'Línea Vertical',
    x_label = 'X',
    y_label = 'Y',
    is_regression = false,
    is_probability_plot = false,
    unit = '°P',
    m = 0,
    b = 0,
    se = 0,
    cluster_count = 0
  } = options_config;

  const total_points_count = points_to_render.length;
  const first_point = points_to_render[0] || {};
  const x_num_val = Number(first_point.x);
  const x_display_str = !isNaN(x_num_val) ? x_num_val.toFixed(3) : (first_point.x ?? 'N/A');

  const title_text = is_probability_plot ? `Cuantil Z = ${x_display_str}σ` : (cluster_count >= 3 ? `Muestra: X = ${x_display_str}` : `${title_prefix}: X = ${x_display_str}`);
  const badge_text = cluster_count >= 3 ? `1 de ${cluster_count} agrupadas` : `${total_points_count} ${total_points_count === 1 ? 'muestra' : 'muestras'}`;

  let header_html = `
    <div class="quas_html_tooltip_header">
      <div class="quas_html_tooltip_title_wrap">
        <span class="quas_tooltip_icon">${is_pinned_point ? '📌' : '📍'}</span>
        <span class="quas_tooltip_title">${title_text}</span>
      </div>
      <div class="quas_tooltip_header_actions">
        <span class="quas_tooltip_badge_count" style="${cluster_count >= 3 ? 'background:#0284C7; font-size:0.64rem;' : ''}">${badge_text}</span>
      </div>
    </div>
  `;

  if (total_points_count > 1 && cluster_count < 3) {
    header_html += `
      <div class="quas_tooltip_scroll_indicator">
        <span>↕️ Desplaza la barra vertical para examinar las ${total_points_count} muestras</span>
      </div>
    `;
  }

  let items_html = '';
  points_to_render.forEach((pt_item, pt_idx) => {
    const pt_tank = pt_item.tk ? `TK-${pt_item.tk}` : '';
    const pt_id_str = pt_item.id ? `(${pt_item.id})` : (pt_tank ? '' : `#${pt_idx + 1}`);
    const sample_tag = [pt_tank, pt_id_str].filter(Boolean).join(' ') || `Muestra #${pt_idx + 1}`;

    const num_x = Number(pt_item.x);
    const num_y = Number(pt_item.y);
    const fitted_y = is_regression ? (m * num_x + b) : null;
    const residual_val = is_regression && fitted_y !== null ? (num_y - fitted_y) : null;
    const percentile_pct = is_probability_plot && !isNaN(num_x) ? (standard_normal_cdf(num_x) * 100).toFixed(1) : null;

    items_html += `
      <div class="quas_tooltip_item_card">
        <div class="quas_tooltip_item_head">
          <span class="quas_tooltip_item_dot" style="${is_pinned_point ? 'background:#EF4444; color:#EF4444;' : ''}">■</span>
          <span class="quas_tooltip_item_name">${sample_tag}</span>
        </div>
        <div class="quas_tooltip_item_grid">
          <div class="quas_tooltip_row">
            <span class="quas_tooltip_lbl">${is_probability_plot ? 'Valor Medido:' : `X (${x_label}):`}</span>
            <span class="quas_tooltip_val">${!isNaN(num_y) && is_probability_plot ? `${num_y.toFixed(3)} ${unit}` : (!isNaN(num_x) ? num_x.toFixed(3) : pt_item.x)}</span>
          </div>
          <div class="quas_tooltip_row">
            <span class="quas_tooltip_lbl">${is_probability_plot ? 'Cuantil Teórico Z:' : `Y (${y_label}):`}</span>
            <span class="quas_tooltip_val">${is_probability_plot ? `${!isNaN(num_x) ? num_x.toFixed(3) : pt_item.x}σ` : (!isNaN(num_y) ? num_y.toFixed(3) : pt_item.y)}</span>
          </div>
          ${percentile_pct !== null ? `
            <div class="quas_tooltip_row">
              <span class="quas_tooltip_lbl">Percentil Acumulado:</span>
              <span class="quas_tooltip_val">${percentile_pct}%</span>
            </div>
          ` : ''}
          ${fitted_y !== null ? `
            <div class="quas_tooltip_row">
              <span class="quas_tooltip_lbl">Ajustado:</span>
              <span class="quas_tooltip_val">${fitted_y.toFixed(3)}</span>
            </div>
          ` : ''}
          ${residual_val !== null ? `
            <div class="quas_tooltip_row">
              <span class="quas_tooltip_lbl">Residual:</span>
              <span class="quas_tooltip_val ${Math.abs(residual_val) > 1.2 ? 'quas_val_warn' : ''}">${residual_val.toFixed(4)}</span>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  });

  const cluster_hint_html = cluster_count >= 3 ? `
    <div class="quas_tooltip_cluster_hint">
      <span class="quas_tooltip_cluster_icon">🔍</span>
      <div class="quas_tooltip_cluster_msg">
        <span><b>${cluster_count} muestras agrupadas</b> en esta línea.</span>
        <span>Abre la gráfica en grande (⛶) para inspeccionarlas en detalle.</span>
      </div>
    </div>
  ` : '';

  return `${header_html}<div class="quas_html_tooltip_body">${items_html}</div>${cluster_hint_html}`;
}
