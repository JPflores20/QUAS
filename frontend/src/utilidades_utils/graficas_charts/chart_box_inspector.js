/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * chart_box_inspector.js
 * Generador de tarjetas de inspección lateral e interacción de fijado de datos para Box Plots.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { open_inspector_detail_drawer, close_inspector_detail_drawer } from './chart_inspector_detail_drawer.js';

/**
 * Genera el marcado HTML de la tarjeta de inspección lateral de un grupo.
 */
export function generar_tarjeta_inspector_box(indice_grupo, esta_fijado, contexto_inspeccion) {
  const {
    etiquetas_grupos,
    estadisticas_cajas,
    tiene_limites,
    limite_inferior,
    limite_superior,
    limits_by_group,
    unidad_medida
  } = contexto_inspeccion;

  const nombre_etiqueta = etiquetas_grupos[indice_grupo] || `Grupo #${indice_grupo + 1}`;
  const estadisticas = estadisticas_cajas[indice_grupo] || {};
  const lim_g = limits_by_group?.[indice_grupo] || { min: limite_inferior, max: limite_superior };
  const li_eff = lim_g.min != null && !isNaN(lim_g.min) ? Number(lim_g.min) : null;
  const ls_eff = lim_g.max != null && !isNaN(lim_g.max) ? Number(lim_g.max) : null;
  const tiene_lims_eff = Boolean(limits_by_group ? (li_eff != null || ls_eff != null) : tiene_limites);
  const esta_fuera = tiene_lims_eff && (
    (li_eff != null && estadisticas.min < li_eff) ||
    (ls_eff != null && estadisticas.max > ls_eff)
  );
  const insignia_estatus = (estadisticas.n || 0) === 0
    ? '<span style="color:#94A3B8; font-weight:700;">⚪ Sin datos</span>'
    : (esta_fuera
      ? '<span style="color:#EF4444; font-weight:700;">🔴 Fuera de Especificación</span>'
      : '<span style="color:#10B981; font-weight:700;">🟢 Conforme</span>');

  return `
    <div class="quas_inspector_card_head">
      <div class="quas_inspector_card_title">
        <span>${esta_fijado ? '📌' : '🏭'}</span>
        <span>${nombre_etiqueta}</span>
      </div>
      <div class="quas_inspector_actions">
        <span style="font-size:0.62rem; font-weight:700; background:#0284C7; color:#FFF; padding:1px 5px; border-radius:8px;">n = ${estadisticas.n || 0}</span>
        ${esta_fijado
          ? `<button type="button" class="quas_inspector_btn_close" data-idx="${indice_grupo}" title="Desfijar">✕</button>`
          : `<button type="button" class="quas_inspector_btn_pin" data-idx="${indice_grupo}" title="Fijar">📌 Fijar</button>`}
      </div>
    </div>
    <div class="quas_inspector_grid">
      <div class="quas_inspector_row">
        <span class="quas_inspector_lbl">Mediana (Q2):</span>
        <span class="quas_inspector_val" style="color:#38BDF8;">${estadisticas.median != null ? estadisticas.median.toFixed(3) : '-'} ${unidad_medida}</span>
      </div>
      <div class="quas_inspector_row">
        <span class="quas_inspector_lbl">Media (Promedio):</span>
        <span class="quas_inspector_val" style="color:#10B981;">${estadisticas.mean != null ? estadisticas.mean.toFixed(3) : '-'} ${unidad_medida}</span>
      </div>
      <div class="quas_inspector_row">
        <span class="quas_inspector_lbl">Caja (Q1 — Q3):</span>
        <span class="quas_inspector_val">${estadisticas.q1 != null ? estadisticas.q1.toFixed(3) : '-'} — ${estadisticas.q3 != null ? estadisticas.q3.toFixed(3) : '-'}</span>
      </div>
      <div class="quas_inspector_row">
        <span class="quas_inspector_lbl">Rango IQR:</span>
        <span class="quas_inspector_val">${estadisticas.iqr != null ? estadisticas.iqr.toFixed(3) : '-'} ${unidad_medida}</span>
      </div>
      <div class="quas_inspector_row">
        <span class="quas_inspector_lbl">Mínimo — Máximo:</span>
        <span class="quas_inspector_val">${estadisticas.min != null ? estadisticas.min.toFixed(3) : '-'} — ${estadisticas.max != null ? estadisticas.max.toFixed(3) : '-'}</span>
      </div>
      ${tiene_lims_eff ? `
        <div class="quas_inspector_row">
          <span class="quas_inspector_lbl">Límites (LI — LS):</span>
          <span class="quas_inspector_val" style="color:#EF4444;">${li_eff?.toFixed(2) ?? '-'} — ${ls_eff?.toFixed(2) ?? '-'} ${unidad_medida}</span>
        </div>
      ` : ''}
      <div class="quas_inspector_row" style="margin-top:2px; border-top:1px solid rgba(255,255,255,0.08); padding-top:2px;">
        <span class="quas_inspector_lbl">Estatus:</span>
        <span class="quas_inspector_val" style="font-size:0.65rem;">${insignia_estatus}</span>
      </div>
      <button type="button" class="inspector_detail_trigger_btn" data-open-detail-idx="${indice_grupo}">📊 Ver detalle completo (n = ${estadisticas.n || 0}) ▸</button>
    </div>
  `;
}

/**
 * Conecta los métodos de fijado e inspección interactiva a la instancia de la gráfica.
 */
export function configurar_inspector_lateral_box(grafica_instancia, canvas_elemento, contexto_inspeccion) {
  grafica_instancia._quas_pinned_points = grafica_instancia._quas_pinned_points || new Map();
  grafica_instancia._render_pinned_card_custom = (el) => generar_tarjeta_inspector_box(el.index, true, contexto_inspeccion);
  grafica_instancia._quas_open_detail = (idx) => {
    const lim_g = contexto_inspeccion.limits_by_group?.[idx];
    open_inspector_detail_drawer(canvas_elemento, {
      type: 'box_group',
      label: contexto_inspeccion.etiquetas_grupos[idx],
      stats: contexto_inspeccion.estadisticas_cajas[idx],
      unit: contexto_inspeccion.unidad_medida,
      lower_limit: lim_g ? lim_g.min : contexto_inspeccion.limite_inferior,
      upper_limit: lim_g ? lim_g.max : contexto_inspeccion.limite_superior,
      samples: contexto_inspeccion.samples_by_group?.[idx] || [],
      proceso: contexto_inspeccion.proceso || 'mostos'
    }, grafica_instancia);
  };

  grafica_instancia._quas_toggle_box_pin = function (indice_grupo) {
    const clave_fijado = `group_${indice_grupo}`;
    if (grafica_instancia._quas_pinned_points.has(clave_fijado)) {
      grafica_instancia._quas_pinned_points.delete(clave_fijado);
    } else {
      grafica_instancia._quas_pinned_points.set(clave_fijado, {
        index: indice_grupo,
        x_val: indice_grupo,
        label: contexto_inspeccion.etiquetas_grupos[indice_grupo],
        stats: contexto_inspeccion.estadisticas_cajas[indice_grupo]
      });
    }
    if (typeof grafica_instancia._quas_refresh_inspector === 'function') {
      grafica_instancia._quas_refresh_inspector();
    }
    grafica_instancia.update?.('none');
  };

  grafica_instancia._quas_refresh_inspector = function () {
    const tarjeta_modal = canvas_elemento.closest('.modal_view_pane') || canvas_elemento.closest('.precision_modal_card');
    const elemento_inspector = tarjeta_modal?.querySelector('.chart_side_inspector');
    if (!elemento_inspector) return;

    const ranura_hover = elemento_inspector.querySelector('.inspector_hover_slot');
    const contenedor_fijados = elemento_inspector.querySelector('.inspector_pinned_container');
    const elemento_espera = elemento_inspector.querySelector('.inspector_standby_placeholder');
    const insignia_contador = elemento_inspector.querySelector('.inspector_badge_pinned_count');
    const boton_limpiar = elemento_inspector.querySelector('.inspector_btn_clear_all');

    if (contenedor_fijados) {
      contenedor_fijados.innerHTML = '';
      grafica_instancia._quas_pinned_points.forEach((elemento_fijado, clave) => {
        const tarjeta_dom = document.createElement('div');
        tarjeta_dom.className = 'quas_inspector_card pinned';
        tarjeta_dom.innerHTML = generar_tarjeta_inspector_box(elemento_fijado.index, true, contexto_inspeccion);
        const boton_cerrar = tarjeta_dom.querySelector('.quas_inspector_btn_close');
        if (boton_cerrar) {
          boton_cerrar.onclick = (e) => {
            e.stopPropagation();
            grafica_instancia._quas_pinned_points.delete(clave);
            grafica_instancia._quas_refresh_inspector();
            grafica_instancia.update?.('none');
          };
        }
        tarjeta_dom.querySelectorAll('[data-open-detail-idx]').forEach(btn => {
          btn.onclick = (e) => { e.stopPropagation(); grafica_instancia._quas_open_detail(Number(btn.dataset.openDetailIdx)); };
        });
        contenedor_fijados.appendChild(tarjeta_dom);
      });
    }

    const cantidad_fijados = grafica_instancia._quas_pinned_points.size;
    const tiene_hover = ranura_hover && ranura_hover.innerHTML.trim().length > 0;
    if (elemento_espera) elemento_espera.style.display = (cantidad_fijados > 0 || tiene_hover) ? 'none' : 'flex';
    if (insignia_contador) {
      insignia_contador.style.display = cantidad_fijados > 0 ? 'inline-block' : 'none';
      insignia_contador.textContent = `${cantidad_fijados} ${cantidad_fijados === 1 ? 'fijado' : 'fijados'}`;
    }
    if (boton_limpiar) {
      boton_limpiar.style.display = cantidad_fijados > 0 ? 'inline-block' : 'none';
      boton_limpiar.onclick = (e) => {
        e.stopPropagation();
        grafica_instancia._quas_pinned_points.clear();
        close_inspector_detail_drawer(elemento_inspector, grafica_instancia);
        grafica_instancia._quas_refresh_inspector();
        grafica_instancia.resize?.();
        grafica_instancia.update?.('none');
      };
    }
  };
  grafica_instancia._quas_refresh_inspector_locked = true;
}
