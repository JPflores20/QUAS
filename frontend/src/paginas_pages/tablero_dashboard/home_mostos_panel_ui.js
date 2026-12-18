/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_mostos_panel_ui.js
 * En esta parte construí la interfaz interactiva de selección de Tanques TCC,
 * Llenados completos y Cocimientos individuales dentro del Dashboard Mostos.
 */

import { escapar_caracteres_html } from '../../componentes_components/tablas_tables/dynamic_table_cells.js';
import {
  estado_mostos_dash,
  set_mostos_dashboard_mode,
  reset_mostos_dashboard_filters,
  toggle_mostos_llenado,
  obtener_cocto_uid,
  formatear_cocto_anio
} from './home_mostos_controller.js';

const DEFAULT_TCC_CARDS_LIMIT = 24;
let tcc_cards_limit = DEFAULT_TCC_CARDS_LIMIT;

function render_card_dash_llenado(g, mostrar_coctos, esta_sel, coctos_sel) {
  const lineas_html = g.lineas.map(ln => `<span class="mostos_linea_chip">L${escapar_caracteres_html(ln)}</span>`).join('');
  const fmt = (v, d = 2) => (v === null || v === undefined ? '—' : Number(v).toFixed(d));
  const coctos_html = mostrar_coctos ? `
    <div class="mostos_coctos_subtable_wrap">
      <table class="mostos_coctos_subtable">
        <thead><tr><th>Sel</th><th>Cocto</th><th>Línea</th><th>Marca</th><th>Fecha</th><th>pH</th><th>EMO</th><th>Color</th><th>FR</th><th>RDF</th></tr></thead>
        <tbody>
          ${g.coctos.map(c => {
            const uid = obtener_cocto_uid(c);
            const cid_lbl = formatear_cocto_anio(c);
            const marcado = coctos_sel.has(uid) || coctos_sel.has(String(c.cocto || ''));
            const chk = coctos_sel.size === 0 || marcado;
            return `<tr class="${marcado ? 'mostos_row_selected' : ''}">
              <td><input type="checkbox" class="mostos_cocto_chk" data-cocto="${escapar_caracteres_html(uid)}" ${chk ? 'checked' : ''} /></td>
              <td><span class="mostos_cocto_badge">${escapar_caracteres_html(cid_lbl)}</span></td>
              <td><span class="mostos_linea_chip">L${escapar_caracteres_html(c.linea || '—')}</span></td>
              <td class="mostos_marca_cell">${escapar_caracteres_html(c.marca || g.marca)}</td>
              <td>${escapar_caracteres_html(c.fecha || '—')}</td>
              <td>${fmt(c.ph)}</td><td>${fmt(c.emo)}</td><td>${fmt(c.color)}</td>
              <td>${fmt(c.fr)}</td><td>${c.rdf != null ? `${fmt(c.rdf)}%` : '—'}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>` : `<div class="mostos_coctos_chips_row">${g.coctos.map(c => `<span class="mostos_cocto_chip">#${escapar_caracteres_html(c.cocto || '—')} <b>L${escapar_caracteres_html(c.linea || '')}</b></span>`).join('')}</div>`;

  return `
    <article class="mostos_tcc_card ${esta_sel ? 'selected_llenado' : ''} ${mostrar_coctos ? 'expanded' : ''}" data-tcc="${escapar_caracteres_html(g.tcc)}" data-llenado="${escapar_caracteres_html(g.llenado_key)}">
      <div class="mostos_tcc_card_head">
        <div class="mostos_tcc_title_group">
          <button type="button" class="mostos_sel_btn ${esta_sel ? 'active' : ''}" data-action="toggle_llenado" data-llenado="${escapar_caracteres_html(g.llenado_key)}">${esta_sel ? '☑ En Gráfica' : '☐ Graficar'}</button>
          <span class="mostos_tcc_badge">🛢️ TCC ${escapar_caracteres_html(g.tcc)}</span>
          <span class="mostos_brand_badge">🍺 ${escapar_caracteres_html(g.marca)}</span>
          <span class="mostos_count_badge">${g.total_coctos} ${g.total_coctos === 1 ? 'cocto' : 'cocimientos'}</span>
          ${lineas_html}
        </div>
        <div style="display:flex;align-items:center;gap:0.4rem;">
          <button type="button" class="mostos_mini_btn" data-action="solo_coctos" data-llenado="${escapar_caracteres_html(g.llenado_key)}">🔢 Desenvolver coctos</button>
          <span class="mostos_date_span">📅 ${escapar_caracteres_html(g.fecha_rango)}</span>
        </div>
      </div>
      <div class="mostos_tcc_avgs">
        <span><b>pH:</b> ${fmt(g.prom_ph)}</span><span><b>EMO:</b> ${fmt(g.prom_emo)}</span>
        <span><b>Color:</b> ${fmt(g.prom_color)}</span><span><b>FR:</b> ${fmt(g.prom_fr)}</span>
        <span><b>RDF:</b> ${g.prom_rdf != null ? `${fmt(g.prom_rdf)}%` : '—'}</span>
      </div>
      ${coctos_html}
    </article>`;
}

/** Renderiza el panel interactivo de Mostos en el Dashboard y conecta sus eventos. */
export function render_dashboard_mostos_panel(container, { grupos_todos = [], tccs_disponibles = [], tccs_activos = [], on_select_tccs, on_refresh }) {
  if (!container) return;
  if (grupos_todos.length === 0) { container.innerHTML = ''; return; }

  const modo = estado_mostos_dash.modo_grafica;
  const hay_tcc_filtrado = tccs_activos.length > 0 && tccs_activos.length < tccs_disponibles.length;
  const mostrar_coctos = modo === 'coctos';
  const mostrar_todas = hay_tcc_filtrado || mostrar_coctos || grupos_todos.length <= tcc_cards_limit;
  const visibles = mostrar_todas ? grupos_todos : grupos_todos.slice(0, tcc_cards_limit);
  const restantes = Math.max(0, grupos_todos.length - visibles.length);
  const hay_filtro_sub = estado_mostos_dash.llenados_sel.size > 0 || estado_mostos_dash.coctos_sel.size > 0 || hay_tcc_filtrado;
  const pills_tcc = [...new Set([...(hay_tcc_filtrado ? tccs_activos : []), ...tccs_disponibles])];
  const titulo_tcc = hay_tcc_filtrado ? `TCC ${tccs_activos.join(', ')} · ` : '';

  container.innerHTML = `
    <section class="mostos_tcc_panel" id="mostos_tcc_panel_box">
      <div class="mostos_tcc_panel_header">
        <div>
          <h3 class="mostos_tcc_panel_title">🌾 ${escapar_caracteres_html(titulo_tcc)}${modo === 'llenados' ? 'Resultados por Tanque (Llenados TCC)' : 'Cocimientos Desenvueltos (Por Coctos)'} <span class="mostos_panel_counter">Mostrando ${visibles.length} de ${grupos_todos.length} llenados</span></h3>
          <p class="mostos_tcc_panel_hint">${modo === 'llenados'
            ? 'Mostrando resultados agrupados por llenado del tanque seleccionado. Desliza para ver más tanques o cambia a "Por Coctos".'
            : 'Mostrando todos los cocimientos individuales desenvueltos en las gráficas. Pasa el cursor sobre cualquier punto para ver fecha y especificaciones.'}</p>
        </div>
        <div class="mostos_mode_switcher">
          <button type="button" class="mostos_mode_btn ${modo === 'llenados' ? 'active' : ''}" data-mostos-mode="llenados">🛢️ Por Tanque (Llenados)</button>
          <button type="button" class="mostos_mode_btn ${modo === 'coctos' ? 'active' : ''}" data-mostos-mode="coctos">🔢 Por Coctos</button>
          ${hay_filtro_sub ? '<button type="button" class="mostos_reset_btn" id="btn_mostos_reset_all">↺ Ver todos</button>' : ''}
        </div>
      </div>
      <div class="mostos_tcc_quick_bar">
        <div class="mostos_tcc_quick_fixed">
          <span class="mostos_quick_lbl">Tanque TCC:</span>
          <input type="text" id="mostos_quick_tcc_input" class="mostos_tcc_quick_input" list="mostos_tcc_datalist" placeholder="Ej: 7, 65, 138..." value="${hay_tcc_filtrado && tccs_activos.length === 1 ? escapar_caracteres_html(tccs_activos[0]) : ''}" />
          <datalist id="mostos_tcc_datalist">${tccs_disponibles.map(t => `<option value="${escapar_caracteres_html(t)}">`).join('')}</datalist>
          <button type="button" class="mostos_tcc_pill ${!hay_tcc_filtrado ? 'active' : ''}" data-quick-tcc="ALL">Todos (${tccs_disponibles.length})</button>
        </div>
        <div class="mostos_tcc_pills_scroll">
          ${pills_tcc.map(t => `<button type="button" class="mostos_tcc_pill ${hay_tcc_filtrado && tccs_activos.includes(t) ? 'active' : ''}" data-quick-tcc="${escapar_caracteres_html(t)}">TCC ${escapar_caracteres_html(t)}</button>`).join('')}
        </div>
      </div>
      <div class="mostos_tcc_cards_grid ${mostrar_coctos ? 'detail_mode' : ''}">
        ${visibles.map(g => render_card_dash_llenado(g, mostrar_coctos, estado_mostos_dash.llenados_sel.has(g.llenado_key), estado_mostos_dash.coctos_sel)).join('')}
      </div>
      ${restantes > 0 ? `
        <div class="mostos_tcc_more_bar" style="display:flex;align-items:center;justify-content:center;gap:0.65rem;padding-top:0.75rem;">
          <button type="button" class="mostos_mode_btn" id="btn_mostos_show_more">Mostrar +24 (${restantes} restantes)</button>
          <button type="button" class="mostos_reset_btn" id="btn_mostos_show_all_cards">Ver todos (${grupos_todos.length})</button>
        </div>` : ''}
    </section>`;

  const input_tcc = container.querySelector('#mostos_quick_tcc_input');
  const aplicar_busqueda_tcc = () => {
    const val = String(input_tcc?.value || '').trim().replace(/^TCC\s*/i, '');
    tcc_cards_limit = DEFAULT_TCC_CARDS_LIMIT;
    reset_mostos_dashboard_filters();
    on_select_tccs(val || 'ALL', { exact_replace: true });
  };
  input_tcc?.addEventListener('change', aplicar_busqueda_tcc);
  input_tcc?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); aplicar_busqueda_tcc(); } });

  container._mostos_ctx = { grupos_todos, tccs_disponibles, tccs_activos, on_select_tccs, on_refresh };
  if (!container._mostos_delegated) {
    container._mostos_delegated = true;
    container.addEventListener('click', (e) => {
      const ctx = container._mostos_ctx;
      if (!ctx) return;
      const t = e.target;
      if (t.closest('#btn_mostos_show_more')) {
        tcc_cards_limit += 48;
        render_dashboard_mostos_panel(container, ctx);
        return;
      }
      if (t.closest('#btn_mostos_show_all_cards')) {
        tcc_cards_limit = ctx.grupos_todos.length;
        render_dashboard_mostos_panel(container, ctx);
        return;
      }
      const mode_btn = t.closest('.mostos_mode_btn[data-mostos-mode]');
      if (mode_btn) { set_mostos_dashboard_mode(mode_btn.getAttribute('data-mostos-mode')); ctx.on_refresh(); return; }
      if (t.closest('#btn_mostos_reset_all')) { tcc_cards_limit = DEFAULT_TCC_CARDS_LIMIT; reset_mostos_dashboard_filters(); ctx.on_select_tccs('ALL', { exact_replace: true }); return; }
      const pill = t.closest('.mostos_tcc_pill');
      if (pill) { tcc_cards_limit = DEFAULT_TCC_CARDS_LIMIT; reset_mostos_dashboard_filters(); ctx.on_select_tccs(pill.getAttribute('data-quick-tcc')); return; }
      const toggle_btn = t.closest('[data-action="toggle_llenado"]');
      if (toggle_btn) { e.stopPropagation(); toggle_mostos_llenado(toggle_btn.getAttribute('data-llenado')); ctx.on_refresh(); return; }
      const solo_btn = t.closest('[data-action="solo_coctos"]');
      if (solo_btn) {
        e.stopPropagation();
        estado_mostos_dash.llenados_sel.clear();
        estado_mostos_dash.llenados_sel.add(solo_btn.getAttribute('data-llenado'));
        estado_mostos_dash.coctos_sel.clear();
        set_mostos_dashboard_mode('coctos');
        ctx.on_refresh();
        return;
      }
      if (t.closest('.mostos_cocto_chk')) return;
      const card = t.closest('.mostos_tcc_card:not(.expanded)');
      if (card) { tcc_cards_limit = DEFAULT_TCC_CARDS_LIMIT; reset_mostos_dashboard_filters(); ctx.on_select_tccs(card.getAttribute('data-tcc'), { exact_replace: true }); }
    });
    container.addEventListener('change', (e) => {
      const ctx = container._mostos_ctx;
      if (!ctx || !e.target?.classList?.contains('mostos_cocto_chk')) return;
      const marcados = Array.from(container.querySelectorAll('.mostos_cocto_chk:checked')).map(el => el.getAttribute('data-cocto'));
      const totales = container.querySelectorAll('.mostos_cocto_chk').length;
      estado_mostos_dash.coctos_sel.clear();
      if (marcados.length > 0 && marcados.length < totales) marcados.forEach(c => estado_mostos_dash.coctos_sel.add(c));
      set_mostos_dashboard_mode('coctos');
      ctx.on_refresh();
    });
  }
}
