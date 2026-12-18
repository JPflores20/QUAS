/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_zoom_controller.js
 * Controlador de zoom focal, pan por arrastre y doble clic para restablecer vista.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { hide_global_hover_tooltip } from './chart_tooltip_engine.js';

/**
 * Conecta los eventos de ratón para zoom de precisión, arrastre y restablecimiento.
 * @param {HTMLCanvasElement} canvas_element - Canvas DOM
 * @param {Object} chart_instance - Instancia de Chart.js
 */
export function attach_chart_zoom_reset(canvas_element, chart_instance) {
  if (!canvas_element || !chart_instance) return;

  chart_instance._quas_pinned_points = chart_instance._quas_pinned_points || new Map();
  canvas_element.style.cursor = 'grab';

  let pointer_down_position = null;
  let last_drag_distance = 0;
  canvas_element.addEventListener('mousedown', (mouse_event) => {
    if (mouse_event.button === 0) {
      canvas_element.style.cursor = 'grabbing';
      pointer_down_position = { x: mouse_event.clientX, y: mouse_event.clientY };
      last_drag_distance = 0;
    }
  });

  const handle_mouse_up = (mouse_event) => {
    if (canvas_element?.style.cursor === 'grabbing') canvas_element.style.cursor = 'grab';
    if (pointer_down_position && mouse_event) last_drag_distance = Math.hypot(mouse_event.clientX - pointer_down_position.x, mouse_event.clientY - pointer_down_position.y);
    pointer_down_position = null;
  };
  window.addEventListener('mouseup', handle_mouse_up);

  canvas_element.addEventListener('mousemove', (mouse_event) => {
    const canvas_bounds = canvas_element.getBoundingClientRect();
    chart_instance._quas_mouse_x = mouse_event.clientX - canvas_bounds.left;
    chart_instance._quas_mouse_y = mouse_event.clientY - canvas_bounds.top;
  });

  canvas_element.addEventListener('click', (mouse_event) => {
    const is_inside_expanded_modal = Boolean(canvas_element.closest('.precision_modal_card'));
    if (!is_inside_expanded_modal) return;
    if (mouse_event.detail >= 2) return;

    const drag_dist = pointer_down_position
      ? Math.hypot(mouse_event.clientX - pointer_down_position.x, mouse_event.clientY - pointer_down_position.y)
      : last_drag_distance;
    pointer_down_position = null;
    last_drag_distance = 0;
    if (drag_dist > 8) return;

    const modal_scope = canvas_element.closest('.modal_view_pane') || canvas_element.closest('.precision_modal_card');
    const side_inspector = modal_scope?.querySelector('.chart_side_inspector');
    if (!side_inspector) return;
    const is_inspector_open = side_inspector.style.display !== 'none';

    if (!chart_instance?.ctx || !chart_instance?.canvas) return;
    if (typeof chart_instance.getElementsAtEventForMode === 'function') {
      try {
        const hit_axis = chart_instance.config?.type === 'scatter' ? 'xy' : 'x';
        const nearest_elements = chart_instance.getElementsAtEventForMode(mouse_event, 'nearest', { intersect: false, axis: hit_axis }, false);
        if (nearest_elements && nearest_elements.length > 0) {
          const target_point = nearest_elements.find(pt => {
            const ds = chart_instance.data.datasets?.[pt.datasetIndex];
            const label_str = String(ds?.label || '').toUpperCase();
            return !label_str.includes('AJUSTE') && !label_str.includes('LS ') && !label_str.includes('LI ') && !label_str.includes('LSC') && !label_str.includes('LIC') && !label_str.includes('OBJETIVO') && !label_str.includes('TARGET') && !label_str.includes('MEDIA') && !label_str.startsWith('X̄̄') && !label_str.startsWith('S̄');
          }) || nearest_elements[0];

          if (!is_inspector_open && typeof window._quas_activate_modal_inspect === 'function') {
            window._quas_activate_modal_inspect();
          }

          if (typeof chart_instance._quas_toggle_trend_pin === 'function') {
            chart_instance._quas_toggle_trend_pin(target_point.index);
          } else if (typeof chart_instance._quas_toggle_box_pin === 'function') {
            chart_instance._quas_toggle_box_pin(target_point.index);
          } else if (typeof chart_instance._quas_toggle_pin === 'function') {
            chart_instance._quas_toggle_pin(target_point);
          } else {
            const raw_item = chart_instance.data.datasets?.[target_point.datasetIndex]?.data?.[target_point.index];
            if (raw_item !== undefined && raw_item !== null) {
              const p_key = `pt_${raw_item.x ?? target_point.index}_${raw_item.y ?? raw_item}`;
              if (chart_instance._quas_pinned_points.has(p_key)) chart_instance._quas_pinned_points.delete(p_key);
              else chart_instance._quas_pinned_points.set(p_key, { x_val: raw_item.x ?? target_point.index, point: raw_item, raw_points: [raw_item] });
              chart_instance._quas_refresh_inspector?.();
              if (chart_instance.ctx) {
                try { chart_instance.update?.('none'); } catch (e) {}
              }
            }
          }
        }
      } catch (click_error) {}
    }
  });

  canvas_element.addEventListener('wheel', (wheel_event) => {
    if (wheel_event.target?.closest?.('.quas_scrollable_html_tooltip')) return;

    if (wheel_event.deltaY >= 0) {
      const is_currently_zoomed = typeof chart_instance.isZoomedOrPanned === 'function' ? chart_instance.isZoomedOrPanned() : false;
      const current_zoom_level = typeof chart_instance.getZoomLevel === 'function' ? chart_instance.getZoomLevel() : 1;
      if (!is_currently_zoomed || current_zoom_level <= 1.05) {
        wheel_event.preventDefault();
        wheel_event.stopPropagation();
        if (typeof chart_instance.resetZoom === 'function' && is_currently_zoomed && chart_instance.ctx) {
          try { chart_instance.resetZoom('none'); } catch (e) {}
        }
        return;
      }
    }

    let active_element_focus = chart_instance._quas_active_point?.element || chart_instance.tooltip?._active?.[0]?.element;
    if (!active_element_focus && typeof chart_instance.getElementsAtEventForMode === 'function') {
      try {
        const nearest_elements = chart_instance.getElementsAtEventForMode(wheel_event, 'nearest', { intersect: false, axis: 'x' }, false);
        if (nearest_elements?.length > 0) active_element_focus = nearest_elements[0].element;
      } catch (nearest_error) {}
    }

    if (active_element_focus && typeof active_element_focus.x === 'number' && !isNaN(active_element_focus.x)) {
      wheel_event.preventDefault();
      wheel_event.stopPropagation();
      const zoom_options = chart_instance.options.plugins?.zoom?.zoom;
      const zoom_speed = zoom_options?.wheel?.speed || 0.08;
      const scale_ratio = wheel_event.deltaY >= 0 ? 2 - 1 / (1 - zoom_speed) : 1 + zoom_speed;
      const zoom_mode = zoom_options?.mode || 'x';
      const focal_coord_y = active_element_focus.y !== undefined && !isNaN(active_element_focus.y)
        ? active_element_focus.y
        : (wheel_event.clientY - canvas_element.getBoundingClientRect().top);
      const zoom_arguments = {
        x: (zoom_mode === 'x' || zoom_mode === 'xy') ? scale_ratio : 1,
        y: (zoom_mode === 'y' || zoom_mode === 'xy') ? scale_ratio : 1,
        focalPoint: { x: active_element_focus.x, y: focal_coord_y }
      };
      if (typeof chart_instance.zoom === 'function' && chart_instance.ctx) {
        try { chart_instance.zoom(zoom_arguments, 'zoom'); } catch (e) {}
      }
    }
  }, { capture: true, passive: false });

  canvas_element.addEventListener('mouseleave', () => {
    chart_instance._quas_active_point = null;
    chart_instance._quas_mouse_x = null;
    chart_instance._quas_mouse_y = null;

    if (chart_instance.tooltip && typeof chart_instance.tooltip.setActiveElements === 'function') {
      try {
        chart_instance.tooltip.setActiveElements([], { x: 0, y: 0 });
      } catch (tooltip_error) {}
    }

    hide_global_hover_tooltip(chart_instance);
    canvas_element.parentNode?.querySelectorAll('.quas_scrollable_html_tooltip').forEach(tooltip_node => {
      tooltip_node.style.opacity = '0';
      tooltip_node.style.display = 'none';
    });

    const card_element = canvas_element.closest('.modal_view_pane') || canvas_element.closest('.precision_modal_card') || canvas_element.closest('.precision_card') || canvas_element.parentNode;
    const side_inspector = card_element?.querySelector('.chart_side_inspector');
    if (side_inspector) {
      const hover_slot = side_inspector.querySelector('.inspector_hover_slot');
      if (hover_slot) hover_slot.innerHTML = '';
      const standby_placeholder = side_inspector.querySelector('.inspector_standby_placeholder');
      const has_pinned_points = chart_instance._quas_pinned_points && chart_instance._quas_pinned_points.size > 0;
      if (standby_placeholder) standby_placeholder.style.display = has_pinned_points ? 'none' : 'flex';
    }

    if (chart_instance && chart_instance.ctx) {
      try { chart_instance.update('none'); } catch (e) {}
    }
  });

  canvas_element.addEventListener('dblclick', (double_click_event) => {
    double_click_event.stopPropagation();
    if (!chart_instance?.ctx || !chart_instance?.canvas) return;
    if (typeof chart_instance._quas_reset_zoom === 'function') {
      try { chart_instance._quas_reset_zoom(); } catch (e) {}
      return;
    }
    if (typeof chart_instance.resetZoom === 'function') {
      try { chart_instance.resetZoom('default'); } catch (e) {}
    }
  });
}
