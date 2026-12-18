/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_table_inspector.js
 * En esta parte desarrollé el inspector interactivo multi-fila para la pestaña
 * Tabla de Datos de las 12 gráficas: al seleccionar una o varias filas abre a la
 * derecha el panel de Inspección de Datos y el cajón de Detalle Completo.
 */

import { escapar_caracteres_html } from '../../../componentes_components/tablas_tables/dynamic_table_cells.js';
import { open_inspector_detail_drawer, close_inspector_detail_drawer } from '../../../utilidades_utils/graficas_charts/chart_inspector_detail_drawer.js';
import { resolve_table_row_inspection } from './home_modal_table_inspector_data.js';
import { build_modal_table_html } from './home_modal_tables.js';

function renderizar_tarjeta_fila_tabla(row_idx, info) {
  const filas_html = (info.rows || []).map(([lbl, val, col]) => `
    <div class="quas_inspector_row">
      <span class="quas_inspector_lbl">${escapar_caracteres_html(String(lbl))}</span>
      <span class="quas_inspector_val" style="${col ? `color:${col}; font-weight:700;` : ''}">${escapar_caracteres_html(String(val))}</span>
    </div>`).join('');
  return `
    <div class="quas_inspector_card_head">
      <div class="quas_inspector_card_title"><span>📌</span><span>${escapar_caracteres_html(info.title)}</span></div>
      <div class="quas_inspector_actions">
        ${info.badge ? `<span style="font-size:0.62rem; font-weight:700; background:${info.badge_alert ? '#DC2626' : '#0284C7'}; color:#FFF; padding:1px 5px; border-radius:8px;">${escapar_caracteres_html(info.badge)}</span>` : ''}
        <button type="button" class="quas_inspector_btn_close" data-unpin-row="${row_idx}" title="Quitar fila">✕</button>
      </div>
    </div>
    <div class="quas_inspector_grid">
      ${filas_html}
      ${info.detail_payload ? `<button type="button" class="inspector_detail_trigger_btn" data-open-table-detail="${row_idx}">${escapar_caracteres_html(info.detail_label || '📋 Ver detalle completo ▸')}</button>` : ''}
    </div>`;
}

/**
 * Envuelve el contenido HTML de la Tabla de Datos con selección interactiva por fila,
 * panel derecho de Inspección de Datos y cajón desplegable de Detalle Completo.
 */
export function attach_modal_table_inspector(table_pane, target_id, render_params) {
  if (!table_pane) return;
  const tabla = table_pane.querySelector('table.modal_data_table');
  if (!tabla) return;

  const html_original = table_pane.innerHTML;
  table_pane.innerHTML = '';

  const flex = document.createElement('div');
  flex.className = 'modal_table_flex_container';

  const scroll_host = document.createElement('div');
  scroll_host.className = 'modal_table_main_host';
  scroll_host.innerHTML = html_original;

  const side_inspector = document.createElement('div');
  side_inspector.className = 'chart_side_inspector modal_side_inspector table_side_inspector';
  side_inspector.style.display = 'none';
  side_inspector.innerHTML = `
    <div class="inspector_header">
      <div class="inspector_header_title"><span class="inspector_header_icon">🔬</span><span>INSPECCIÓN DE DATOS</span></div>
      <div class="inspector_header_stats">
        <span class="inspector_badge_pinned_count" style="display:none;">0 fijados</span>
        <button type="button" class="inspector_btn_clear_all" title="Limpiar selección" style="display:none;">✕ Limpiar</button>
      </div>
    </div>
    <div class="inspector_body">
      <div class="inspector_pinned_container"></div>
    </div>`;

  const detail_drawer = document.createElement('aside');
  detail_drawer.className = 'modal_detail_drawer table_detail_drawer';
  detail_drawer.style.display = 'none';

  flex.append(scroll_host, side_inspector, detail_drawer);
  table_pane.appendChild(flex);

  const seleccionadas = new Map();
  let filas_dom = [];
  const sincronizar_filas_dom = () => {
    const toolbar = scroll_host.querySelector('.modal_table_toolbar');
    if (toolbar && !toolbar.querySelector('.modal_table_click_hint')) {
      const hint = document.createElement('span');
      hint.className = 'modal_table_click_hint';
      hint.textContent = '🎯 Clic en 1 o varias filas para inspeccionar';
      toolbar.appendChild(hint);
    }
    filas_dom = Array.from(scroll_host.querySelectorAll('table.modal_data_table tbody tr'));
    filas_dom.forEach((tr, idx) => {
      const orig_idx = tr.dataset.origIdx !== undefined ? Number(tr.dataset.origIdx) : idx;
      tr.classList.add('modal_table_row_selectable');
      tr.dataset.tableRowIdx = String(orig_idx);
      tr.classList.toggle('is_row_selected', seleccionadas.has(orig_idx));
    });
  };
  sincronizar_filas_dom();

  const pinned_container = side_inspector.querySelector('.inspector_pinned_container');
  const count_badge = side_inspector.querySelector('.inspector_badge_pinned_count');
  const clear_btn = side_inspector.querySelector('.inspector_btn_clear_all');

  const refrescar_panel_tabla = (focus_idx = null) => {
    filas_dom.forEach((tr) => {
      const r_idx = Number(tr.dataset.tableRowIdx);
      tr.classList.toggle('is_row_selected', seleccionadas.has(r_idx));
    });
    const total = seleccionadas.size;
    if (total === 0) {
      side_inspector.style.display = 'none';
      close_inspector_detail_drawer(side_inspector);
      if (pinned_container) pinned_container.innerHTML = '';
      return;
    }

    side_inspector.style.display = 'flex';
    if (count_badge) {
      count_badge.style.display = 'inline-block';
      count_badge.textContent = `${total} ${total === 1 ? 'fijado' : 'fijados'}`;
    }
    if (clear_btn) clear_btn.style.display = 'inline-block';

    if (pinned_container) {
      pinned_container.innerHTML = '';
      seleccionadas.forEach((info, row_idx) => {
        const card = document.createElement('div');
        card.className = 'quas_inspector_card pinned';
        card.dataset.tableCardIdx = String(row_idx);
        card.innerHTML = renderizar_tarjeta_fila_tabla(row_idx, info);
        card.querySelector('[data-unpin-row]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          seleccionadas.delete(row_idx);
          refrescar_panel_tabla();
        });
        card.querySelector('[data-open-table-detail]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          if (info.detail_payload) open_inspector_detail_drawer(side_inspector, info.detail_payload);
        });
        pinned_container.appendChild(card);
      });
      if (focus_idx !== null) {
        const target_card = pinned_container.querySelector(`[data-table-card-idx="${focus_idx}"]`);
        target_card?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
      }
    }
  };

  if (clear_btn) {
    clear_btn.onclick = (e) => {
      e.stopPropagation();
      seleccionadas.clear();
      refrescar_panel_tabla();
    };
  }

  scroll_host.addEventListener('click', (e) => {
    const page_btn = e.target.closest?.('[data-modal-table-goto]');
    if (page_btn && !page_btn.disabled) {
      e.stopPropagation();
      const target_page = Number(page_btn.dataset.modalTableGoto);
      if (!isNaN(target_page) && target_page >= 1) {
        scroll_host.innerHTML = build_modal_table_html(target_id, render_params, { page: target_page });
        sincronizar_filas_dom();
        const cont = scroll_host.querySelector('.modal_table_scroll_container');
        if (cont) cont.scrollTop = 0;
      }
      return;
    }
    const tr = e.target.closest?.('tbody tr.modal_table_row_selectable');
    if (!tr) return;
    const row_idx = Number(tr.dataset.tableRowIdx);
    if (isNaN(row_idx)) return;
    if (seleccionadas.has(row_idx)) {
      seleccionadas.delete(row_idx);
      refrescar_panel_tabla();
    } else {
      const info = resolve_table_row_inspection(target_id, row_idx, render_params, tr);
      if (!info) return;
      seleccionadas.set(row_idx, info);
      refrescar_panel_tabla(row_idx);
    }
  });
}
