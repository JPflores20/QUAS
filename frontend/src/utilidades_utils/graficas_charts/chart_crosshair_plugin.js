/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_crosshair_plugin.js
 * Plugin de barra vertical interactiva y crosshair metrológico para Chart.js.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { get_chart_theme_colors } from './chart_theme_tokens.js';

export const verticalGuideCrosshairPlugin = {
  id: 'verticalGuideCrosshairPlugin',
  afterDatasetsDraw(chart_instance) {
    if (chart_instance.options.plugins?.verticalGuide === false) return;

    const { ctx, chartArea, scales } = chart_instance;
    if (!chartArea || !scales.x || !scales.y) return;

    // 1. Renderizar puntos fijados en rojo
    if (chart_instance._quas_pinned_points && chart_instance._quas_pinned_points.size > 0) {
      ctx.save();
      chart_instance._quas_pinned_points.forEach((pinned_item) => {
        const x_coord_val = Number(pinned_item.x_val !== undefined ? pinned_item.x_val : (pinned_item.index !== undefined ? pinned_item.index : pinned_item.point?.x));
        const y_coord_val = Number(pinned_item.y_val !== undefined ? pinned_item.y_val : (pinned_item.val !== undefined ? pinned_item.val : pinned_item.point?.y));
        if (isNaN(x_coord_val)) return;

        const pixel_x = scales.x.getPixelForValue(x_coord_val);
        const pixel_y = !isNaN(y_coord_val) ? scales.y.getPixelForValue(y_coord_val) : null;

        if (pixel_x >= chartArea.left - 4 && pixel_x <= chartArea.right + 4) {
          ctx.beginPath();
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
          ctx.moveTo(pixel_x, chartArea.top);
          ctx.lineTo(pixel_x, chartArea.bottom);
          ctx.stroke();

          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(pixel_x, chartArea.top + 3.5, 4, 0, Math.PI * 2);
          ctx.fillStyle = '#EF4444';
          ctx.fill();

          const points_to_render = (pinned_item.raw_points && pinned_item.raw_points.length > 0) ? pinned_item.raw_points : (pinned_item.point ? [pinned_item.point] : [{ y: y_coord_val }]);
          points_to_render.forEach(point_element => {
            const y_val_pt = Number(point_element?.y !== undefined ? point_element.y : y_coord_val);
            const pixel_y_pt = !isNaN(y_val_pt) ? scales.y.getPixelForValue(y_val_pt) : pixel_y;
            if (pixel_y_pt !== null && !isNaN(pixel_y_pt) && pixel_y_pt >= chartArea.top - 4 && pixel_y_pt <= chartArea.bottom + 4) {
              ctx.beginPath();
              ctx.arc(pixel_x, pixel_y_pt, 11, 0, Math.PI * 2);
              ctx.strokeStyle = '#EF4444';
              ctx.lineWidth = 2.5;
              ctx.shadowColor = 'rgba(239, 68, 68, 0.85)';
              ctx.shadowBlur = 10;
              ctx.stroke();

              ctx.beginPath();
              ctx.arc(pixel_x, pixel_y_pt, 5, 0, Math.PI * 2);
              ctx.fillStyle = '#EF4444';
              ctx.shadowBlur = 0;
              ctx.fill();
              ctx.strokeStyle = '#FFFFFF';
              ctx.lineWidth = 1.5;
              ctx.stroke();
            }
          });
        }
      });
      ctx.restore();
    }

    // 2. Renderizar Crosshair bajo el cursor
    if (typeof chart_instance._quas_mouse_x !== 'number' || chart_instance._quas_mouse_x === null) {
      return;
    }
    if (!chart_instance.tooltip?._active || !chart_instance.tooltip._active.length) {
      return;
    }

    let active_point_element = chart_instance.tooltip._active[0];
    const candidate_points = chart_instance.tooltip._active.filter(point_item => {
      const dataset_entry = chart_instance.data.datasets?.[point_item.datasetIndex];
      if (!dataset_entry) return false;
      const label_upper = String(dataset_entry.label || '').toUpperCase();
      return (dataset_entry.type === 'scatter') || (
        !label_upper.includes('AJUSTE') &&
        !label_upper.includes('LS ') &&
        !label_upper.includes('LI ') &&
        !label_upper.includes('LSC') &&
        !label_upper.includes('LIC') &&
        !label_upper.includes('MEDIA') &&
        !label_upper.includes('OBJETIVO') &&
        !label_upper.includes('TARGET') &&
        !label_upper.startsWith('X̄̄') &&
        !label_upper.startsWith('S̄')
      );
    });

    if (candidate_points.length > 0) {
      if (typeof chart_instance._quas_mouse_y === 'number') {
        active_point_element = candidate_points.reduce((best_pt, current_pt) => {
          const dist_best = Math.abs((best_pt.element?.y ?? 0) - chart_instance._quas_mouse_y);
          const dist_curr = Math.abs((current_pt.element?.y ?? 0) - chart_instance._quas_mouse_y);
          return dist_curr < dist_best ? current_pt : best_pt;
        }, candidate_points[0]);
      } else {
        active_point_element = candidate_points[0];
      }
    }
    chart_instance._quas_active_point = active_point_element;

    const coord_x = active_point_element.element?.x;
    const coord_y = active_point_element.element?.y;
    if (coord_x === undefined || isNaN(coord_x)) return;

    const distance_x = Math.abs(chart_instance._quas_mouse_x - coord_x);
    const max_snap_x = Math.max(85, chartArea.width / Math.max(2, scales.x.ticks?.length || 12));
    if (distance_x > max_snap_x) return;

    const theme_tokens = get_chart_theme_colors();
    ctx.save();

    const column_width = active_point_element.element?.width
      ? Math.max(30, Math.min(46, active_point_element.element.width + 10))
      : 30;

    const column_gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
    column_gradient.addColorStop(0, theme_tokens.guide_bar_start);
    column_gradient.addColorStop(0.5, theme_tokens.guide_bar_mid);
    column_gradient.addColorStop(1, theme_tokens.guide_bar_end);

    ctx.fillStyle = column_gradient;
    ctx.fillRect(coord_x - column_width / 2, chartArea.top, column_width, chartArea.bottom - chartArea.top);

    ctx.strokeStyle = theme_tokens.is_dark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(37, 99, 235, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.strokeRect(coord_x - column_width / 2, chartArea.top, column_width, chartArea.bottom - chartArea.top);

    ctx.beginPath();
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = theme_tokens.guide_line;
    ctx.moveTo(coord_x, chartArea.top);
    ctx.lineTo(coord_x, chartArea.bottom);
    ctx.stroke();

    if (coord_y !== undefined && !isNaN(coord_y)) {
      ctx.beginPath();
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.0;
      ctx.strokeStyle = theme_tokens.is_dark ? 'rgba(148, 163, 184, 0.5)' : 'rgba(100, 116, 139, 0.4)';
      ctx.moveTo(chartArea.left, coord_y);
      ctx.lineTo(chartArea.right, coord_y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(coord_x, coord_y, 10, 0, Math.PI * 2);
      ctx.strokeStyle = theme_tokens.guide_glow;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(coord_x, coord_y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = theme_tokens.is_dark ? '#38BDF8' : '#2563EB';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.restore();
  }
};
