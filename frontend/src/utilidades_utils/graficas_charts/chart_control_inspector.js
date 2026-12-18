/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * chart_control_inspector.js
 * Inspector lateral sincronizado para las Cartas de Control SPC X̄ y S:
 * seleccionar o fijar un subgrupo en cualquiera de las dos gráficas actualiza ambas
 * y despliega sus métricas X̄, S y las 4 muestras individuales en el panel derecho.
 */

import { open_inspector_detail_drawer, close_inspector_detail_drawer } from './chart_inspector_detail_drawer.js';

/** Genera el HTML de una tarjeta de inspección para un subgrupo racional (n=4). */
export function render_xs_inspector_card(sub_idx, is_pinned, ctx) {
  const {
    etiquetas_subgrupos, valores_promedio, valores_desviacion,
    media_global, desviacion_media, limite_superior_control_x, limite_inferior_control_x,
    limite_superior_control_s, limite_inferior_control_s, unidad_medida, muestras_subgrupos
  } = ctx;

  const etiqueta = etiquetas_subgrupos[sub_idx] || `Subgrupo #${sub_idx + 1}`;
  const val_x = valores_promedio[sub_idx];
  const val_s = valores_desviacion[sub_idx];
  const out_x = val_x != null && (val_x > limite_superior_control_x || val_x < limite_inferior_control_x);
  const out_s = val_s != null && (val_s > limite_superior_control_s || val_s < limite_inferior_control_s);
  const en_alerta = out_x || out_s;
  const n_muestras = muestras_subgrupos?.[sub_idx]?.length || 4;
  const fmt = (v) => (v != null && !isNaN(v) ? `${Number(v).toFixed(3)} ${unidad_medida}`.trim() : '—');

  return `
    <div class="quas_inspector_card_head">
      <div class="quas_inspector_card_title">
        <span>${is_pinned ? '📌' : '📐'}</span>
        <span>${etiqueta}</span>
      </div>
      <div class="quas_inspector_actions">
        <span style="font-size:0.62rem; font-weight:700; background:${en_alerta ? '#DC2626' : '#0284C7'}; color:#FFF; padding:1px 5px; border-radius:8px;">${en_alerta ? '⚠ 3σ' : '✓ SPC'}</span>
        ${is_pinned
          ? `<button type="button" class="quas_inspector_btn_close" data-idx="${sub_idx}" title="Desfijar">✕</button>`
          : `<button type="button" class="quas_inspector_btn_pin" data-idx="${sub_idx}" title="Fijar">📌 Fijar</button>`}
      </div>
    </div>
    <div class="quas_inspector_grid">
      <div class="quas_inspector_row">
        <span class="quas_inspector_lbl">Media Subgrupo (X̄):</span>
        <span class="quas_inspector_val" style="color:${out_x ? '#EF4444' : '#38BDF8'};">${fmt(val_x)}</span>
      </div>
      <div class="quas_inspector_row">
        <span class="quas_inspector_lbl">Control X̄ (LIC—LSC):</span>
        <span class="quas_inspector_val">${limite_inferior_control_x.toFixed(2)} — ${limite_superior_control_x.toFixed(2)}</span>
      </div>
      <div class="quas_inspector_row">
        <span class="quas_inspector_lbl">Desviación (S):</span>
        <span class="quas_inspector_val" style="color:${out_s ? '#EF4444' : '#10B981'};">${fmt(val_s)}</span>
      </div>
      <div class="quas_inspector_row">
        <span class="quas_inspector_lbl">Control S (LIC—LSC):</span>
        <span class="quas_inspector_val">${limite_inferior_control_s.toFixed(3)} — ${limite_superior_control_s.toFixed(3)}</span>
      </div>
      <div class="quas_inspector_row">
        <span class="quas_inspector_lbl">Centros (X̄̄ / S̄):</span>
        <span class="quas_inspector_val">${media_global.toFixed(2)} / ${desviacion_media.toFixed(3)}</span>
      </div>
      <div class="quas_inspector_row" style="margin-top:2px; border-top:1px solid rgba(255,255,255,0.08); padding-top:2px;">
        <span class="quas_inspector_lbl">Estatus Metrológico:</span>
        <span class="quas_inspector_val" style="color:${en_alerta ? '#EF4444' : '#10B981'};">${en_alerta ? '🔴 Fuera de Control' : '🟢 En Control'}</span>
      </div>
      <button type="button" class="inspector_detail_trigger_btn" data-open-detail-idx="${sub_idx}">🔬 Ver ${n_muestras} muestras del subgrupo ▸</button>
    </div>
  `;
}

/** Conecta el inspector lateral compartido y fijado sincronizado para Carta X̄ y Carta S. */
export function configurar_inspector_lateral_xs(chart_x, chart_s, canvas_x, canvas_s, ctx) {
  chart_x._quas_pinned_points = chart_x._quas_pinned_points || new Map();
  chart_s._quas_pinned_points = chart_s._quas_pinned_points || new Map();

  const abrir_detalle_subgrupo = (sub_idx) => {
    const anchor = canvas_x.closest('.modal_view_pane') || canvas_s.closest('.modal_view_pane') || canvas_x.closest('.precision_modal_card') || canvas_x;
    open_inspector_detail_drawer(anchor, {
      type: 'subgroup_xs',
      sub_idx,
      label: ctx.etiquetas_subgrupos[sub_idx] || `Subgrupo #${sub_idx + 1}`,
      mean_val: ctx.valores_promedio[sub_idx],
      s_val: ctx.valores_desviacion[sub_idx],
      lsc_x: ctx.limite_superior_control_x,
      lic_x: ctx.limite_inferior_control_x,
      cl_x: ctx.media_global,
      lsc_s: ctx.limite_superior_control_s,
      lic_s: ctx.limite_inferior_control_s,
      cl_s: ctx.desviacion_media,
      unit: ctx.unidad_medida,
      proceso: ctx.proceso || 'fermentaciones',
      samples: ctx.muestras_subgrupos?.[sub_idx] || []
    }, chart_x);
    requestAnimationFrame(() => { try { chart_s.resize?.(); chart_s.update?.('none'); } catch (e) {} });
  };

  const refrescar_inspector_compartido = () => {
    const tarjeta_modal = canvas_x.closest('.modal_view_pane') || canvas_s.closest('.modal_view_pane') || canvas_x.closest('.precision_modal_card');
    const panel = tarjeta_modal?.querySelector('.chart_side_inspector');
    if (!panel) return;

    const hover_slot = panel.querySelector('.inspector_hover_slot');
    const pinned_container = panel.querySelector('.inspector_pinned_container');
    const standby = panel.querySelector('.inspector_standby_placeholder');
    const count_badge = panel.querySelector('.inspector_badge_pinned_count');
    const clear_btn = panel.querySelector('.inspector_btn_clear_all');

    if (pinned_container) {
      pinned_container.innerHTML = '';
      chart_x._quas_pinned_points.forEach((item, clave) => {
        const card = document.createElement('div');
        card.className = 'quas_inspector_card pinned';
        card.innerHTML = render_xs_inspector_card(item.index, true, ctx);
        const btn_x = card.querySelector('.quas_inspector_btn_close');
        if (btn_x) {
          btn_x.onclick = (e) => {
            e.stopPropagation();
            chart_x._quas_pinned_points.delete(clave);
            chart_s._quas_pinned_points.delete(clave);
            refrescar_inspector_compartido();
            chart_x.update?.('none');
            chart_s.update?.('none');
          };
        }
        card.querySelectorAll('[data-open-detail-idx]').forEach(btn => {
          btn.onclick = (e) => { e.stopPropagation(); abrir_detalle_subgrupo(Number(btn.dataset.openDetailIdx)); };
        });
        pinned_container.appendChild(card);
      });
    }

    const total = chart_x._quas_pinned_points.size;
    const tiene_hover = hover_slot && hover_slot.innerHTML.trim().length > 0;
    if (standby) standby.style.display = (total > 0 || tiene_hover) ? 'none' : 'flex';
    if (count_badge) {
      count_badge.style.display = total > 0 ? 'inline-block' : 'none';
      count_badge.textContent = `${total} ${total === 1 ? 'fijado' : 'fijados'}`;
    }
    if (clear_btn) {
      clear_btn.style.display = total > 0 ? 'inline-block' : 'none';
      clear_btn.onclick = (e) => {
        e.stopPropagation();
        chart_x._quas_pinned_points.clear();
        chart_s._quas_pinned_points.clear();
        close_inspector_detail_drawer(panel, chart_x);
        refrescar_inspector_compartido();
        chart_x.resize?.(); chart_x.update?.('none');
        chart_s.resize?.(); chart_s.update?.('none');
      };
    }
  };

  const alternar_fijado_subgrupo = (target) => {
    const sub_idx = typeof target === 'number' ? target : Number(target?.index);
    if (isNaN(sub_idx) || sub_idx < 0 || sub_idx >= ctx.etiquetas_subgrupos.length) return;
    const clave = `sub_${sub_idx}`;
    if (chart_x._quas_pinned_points.has(clave)) {
      chart_x._quas_pinned_points.delete(clave);
      chart_s._quas_pinned_points.delete(clave);
    } else {
      const val_x = ctx.valores_promedio[sub_idx];
      const val_s = ctx.valores_desviacion[sub_idx];
      chart_x._quas_pinned_points.set(clave, { index: sub_idx, x_val: sub_idx, y_val: val_x, val: val_x });
      chart_s._quas_pinned_points.set(clave, { index: sub_idx, x_val: sub_idx, y_val: val_s, val: val_s });
    }
    refrescar_inspector_compartido();
    chart_x.update?.('none');
    chart_s.update?.('none');
  };

  [chart_x, chart_s].forEach(inst => {
    inst._quas_toggle_pin = alternar_fijado_subgrupo;
    inst._quas_open_detail = abrir_detalle_subgrupo;
    inst._render_pinned_card_custom = (item) => render_xs_inspector_card(item.index, true, ctx);
    inst._quas_refresh_inspector = refrescar_inspector_compartido;
    inst._quas_refresh_inspector_locked = true;
  });
}
