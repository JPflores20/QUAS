/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * chart_inspector_detail_drawer.js
 * En esta parte desarrollé el gestor multi-tanque de la división derecha del modal:
 * apila múltiples tanques/fichas uno debajo del otro con scroll independiente y
 * píldoras de salto rápido entre tanques.
 */

import { escapar_caracteres_html } from '../../componentes_components/tablas_tables/dynamic_table_cells.js';
import { build_detail_item_meta, render_detail_section_html } from './chart_inspector_detail_templates.js';
import { bind_detail_drawer_interactive_selection } from './chart_inspector_drawer_events.js';

/**
 * Construye el HTML completo de la división derecha para uno o múltiples elementos apilados.
 * @param {Object|Array<Object>} payload_or_list - Un elemento o arreglo de elementos a mostrar
 * @returns {string} Código HTML del panel derecho con barra de navegación y bloques apilados
 */
export function build_inspector_detail_drawer_html(payload_or_list = []) {
  const lista = Array.isArray(payload_or_list) ? payload_or_list : [payload_or_list];
  const entradas = lista.map((item) => {
    const payload = item?.payload || item;
    const meta = item?.key ? item : build_detail_item_meta(payload);
    return { key: meta.key, pill_label: meta.pill_label, payload };
  });
  const total = entradas.length;
  const pills_html = total > 1
    ? `<div class="detail_jump_bar">${entradas.map((e, i) => `<button type="button" class="detail_jump_pill ${i === total - 1 ? 'active' : ''}" data-jump-key="${escapar_caracteres_html(e.key)}">${escapar_caracteres_html(e.pill_label)}</button>`).join('')}</div>`
    : '';

  return `
    <div class="detail_drawer_header">
      <div class="detail_drawer_title_wrap">
        <span class="detail_drawer_title">📋 ${total > 1 ? `Detalle Comparativo (${total} abiertos)` : 'Detalle Completo'}</span>
        <span class="detail_drawer_sub">${total > 1 ? 'Desliza hacia abajo o usa las pestañas para moverte entre tanques.' : 'Haz clic en otro tanque fijado para apilarlo abajo y comparar.'}</span>
      </div>
      <button type="button" class="detail_drawer_close" title="Cerrar división derecha">✕</button>
    </div>
    ${pills_html}
    <div class="detail_drawer_body">
      ${entradas.map(e => render_detail_section_html(e.payload, e.key)).join('')}
    </div>`;
}

function render_drawer_stack(drawer, chart_instance, focus_key = null) {
  const items_map = drawer._quas_detail_items;
  if (!items_map || items_map.size === 0) {
    drawer.style.display = 'none';
    drawer.innerHTML = '';
    requestAnimationFrame(() => { try { chart_instance?.resize?.(); } catch (err) {} });
    return;
  }

  const entradas = Array.from(items_map.values());
  drawer.innerHTML = build_inspector_detail_drawer_html(entradas);
  drawer.style.display = 'flex';
  bind_detail_drawer_interactive_selection(drawer, items_map);

  drawer.querySelector('.detail_drawer_close')?.addEventListener('click', (e) => {
    e.stopPropagation();
    close_inspector_detail_drawer(drawer, chart_instance);
  });

  drawer.querySelectorAll('[data-remove-detail-key]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      items_map.delete(btn.dataset.removeDetailKey);
      render_drawer_stack(drawer, chart_instance);
    });
  });

  drawer.querySelectorAll('[data-jump-key]').forEach(pill => {
    pill.addEventListener('click', (e) => {
      e.stopPropagation();
      drawer.querySelectorAll('.detail_jump_pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const sec = Array.from(drawer.querySelectorAll('.detail_tank_section'))
        .find(el => el.dataset.detailSection === pill.dataset.jumpKey);
      sec?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  const reajustar = () => { try { chart_instance?.resize?.(); chart_instance?.update?.('none'); } catch (err) {} };
  requestAnimationFrame(() => {
    reajustar();
    if (focus_key) {
      const target_sec = Array.from(drawer.querySelectorAll('.detail_tank_section'))
        .find(el => el.dataset.detailSection === focus_key);
      target_sec?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
  setTimeout(reajustar, 240);
}

/** Agrega (apila) un tanque o ficha a la división derecha del modal y enfoca su bloque. */
export function open_inspector_detail_drawer(anchor_el, payload, chart_instance = null) {
  const pane_root = anchor_el?.closest?.('.modal_view_pane') || anchor_el?.closest?.('.precision_modal_card') || document.getElementById('precision_chart_modal');
  const drawer = pane_root?.querySelector('.modal_detail_drawer') || document.getElementById('modal_detail_drawer');
  if (!drawer) return;

  if (!drawer._quas_detail_items) drawer._quas_detail_items = new Map();
  const meta = build_detail_item_meta(payload);
  drawer._quas_detail_items.set(meta.key, { ...meta, payload });
  render_drawer_stack(drawer, chart_instance, meta.key);
}

/** Cierra y limpia la pila de la división derecha del modal. */
export function close_inspector_detail_drawer(anchor_el = null, chart_instance = null) {
  const pane_root = anchor_el?.closest?.('.modal_view_pane') || anchor_el?.closest?.('.precision_modal_card') || document.getElementById('precision_chart_modal');
  const drawer = pane_root?.querySelector('.modal_detail_drawer') || document.getElementById('modal_detail_drawer');
  if (drawer) {
    drawer._quas_detail_items?.clear();
    drawer.style.display = 'none';
    drawer.innerHTML = '';
  }
  const reajustar = () => { try { chart_instance?.resize?.(); chart_instance?.update?.('none'); } catch (err) {} };
  requestAnimationFrame(reajustar);
  setTimeout(reajustar, 240);
}
