/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * chart_inspector_drawer_events.js
 * En esta parte desarrollé el controlador dinámico de eventos del panel derecho:
 * administra multi-selección de muestras y coctos, filtrado rápido, saltos
 * suaves con scrollIntoView y despliegue anidado de fichas completas.
 */

import {
  formatear_etiqueta_muestra,
  render_selectable_coctos_block_html,
  build_deck_selection_bar_html
} from './chart_inspector_drawer_interactive.js';
import { render_cocto_full_card_html, render_sample_drilldown_card_html } from './chart_inspector_record_cards.js';

const buscar_attr = (raiz, sel, attr, val) => Array.from(raiz.querySelectorAll(sel)).find(el => el.getAttribute(attr) === val) || null;
const enfocar_tarjeta = (raiz, card_id) => {
  if (!card_id) return;
  const mover = () => buscar_attr(raiz, '[data-deck-card-id]', 'data-deck-card-id', card_id)?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(mover); else mover();
};

/** Conecta toda la interacción dinámica (muestras y coctos multi-selección) dentro del panel derecho. */
export function bind_detail_drawer_interactive_selection(drawer, items_map) {
  if (!drawer || !items_map) return;

  const bloques_coctos = new Map();
  const sel_coctos = new Map();
  const sel_muestras = new Map();

  items_map.forEach((entrada) => {
    const raw = entrada?.payload?.record?.raw_record || entrada?.payload?.record || {};
    if (raw.es_llenado_tcc || (Array.isArray(raw.coctos_detalle) && raw.coctos_detalle.length > 0)) {
      const blk = `llen_${entrada.key}`;
      bloques_coctos.set(blk, { raw_rec: raw, coctos: raw.coctos_detalle?.length ? raw.coctos_detalle : [raw] });
      sel_coctos.set(blk, new Set([0]));
    }
  });

  const pintar_coctos = (blk, focus_id = null) => {
    const info = bloques_coctos.get(blk);
    const deck = buscar_attr(drawer, '[data-cocto-deck]', 'data-cocto-deck', blk);
    const grid = buscar_attr(drawer, '[data-coctos-grid]', 'data-coctos-grid', blk);
    const btn_clr = buscar_attr(drawer, '[data-clear-coctos]', 'data-clear-coctos', blk);
    if (!info || !deck) return;

    const activos = sel_coctos.get(blk) || new Set();
    grid?.querySelectorAll('.detail_cocto_chip_btn').forEach(btn => {
      const sel = activos.has(Number(btn.dataset.coctoIdx));
      btn.classList.toggle('is_selected', sel);
      const cta = btn.querySelector('.detail_sample_chip_cta');
      if (cta) cta.textContent = sel ? '✓ Abierto' : '▸ Abrir cocto';
    });
    if (btn_clr) btn_clr.style.display = activos.size > 0 ? '' : 'none';
    if (activos.size === 0) { deck.style.display = 'none'; deck.innerHTML = ''; return; }

    const items = Array.from(activos).sort((a, b) => a - b).map(idx => {
      const c = info.coctos[idx] || {};
      const num = String(c.cocto || `${idx + 1}`).replace(/^#+/, '').trim();
      return { idx, c, card_id: `${blk}_c_${idx}`, pill_label: `#${num}` };
    });
    deck.innerHTML = `${build_deck_selection_bar_html(items, 'cocto', blk)}<div class="detail_deck_cards_list">${items.map(e => render_cocto_full_card_html(e.c, info.raw_rec, e.idx, blk, e.card_id)).join('')}</div>`;
    deck.style.display = 'flex';
    enfocar_tarjeta(deck, focus_id);
  };

  const pintar_muestras = (sec, focus_id = null) => {
    const entrada = items_map.get(sec);
    const samples = entrada?.payload?.samples || [];
    const deck = buscar_attr(drawer, '[data-drilldown-deck]', 'data-drilldown-deck', sec);
    const grid = buscar_attr(drawer, '[data-samples-grid]', 'data-samples-grid', sec);
    const btn_clr = buscar_attr(drawer, '[data-clear-samples]', 'data-clear-samples', sec);
    if (!deck) return;

    const activos = sel_muestras.get(sec) || new Set();
    grid?.querySelectorAll('.detail_sample_chip_btn').forEach(btn => {
      const sel = activos.has(Number(btn.dataset.sampleIdx));
      btn.classList.toggle('is_selected', sel);
      const cta = btn.querySelector('.detail_sample_chip_cta');
      if (cta) cta.textContent = sel ? '✓ Seleccionado' : '▸ Ver detalle';
    });
    if (btn_clr) btn_clr.style.display = activos.size > 0 ? '' : 'none';
    if (activos.size === 0) { deck.style.display = 'none'; deck.innerHTML = ''; return; }

    const proc = entrada?.payload?.proceso || 'mostos';
    const items = Array.from(activos).sort((a, b) => a - b).map(idx => {
      const sample = samples[idx] || {};
      const raw = sample?.registro?.raw_record || sample?.registro || {};
      return { idx, sample, raw, card_id: `${sec}_s_${idx}`, pill_label: formatear_etiqueta_muestra(raw, sample?.etiqueta || `Muestra #${idx + 1}`).titulo };
    });

    const tarjetas = items.map(e => {
      const es_llen = Boolean(e.raw.es_llenado_tcc || (Array.isArray(e.raw.coctos_detalle) && e.raw.coctos_detalle.length > 0));
      let coctos_html = '';
      if (es_llen) {
        const sub_blk = `sub_${e.card_id}`;
        bloques_coctos.set(sub_blk, { raw_rec: e.raw, coctos: e.raw.coctos_detalle?.length ? e.raw.coctos_detalle : [e.raw] });
        if (!sel_coctos.has(sub_blk)) sel_coctos.set(sub_blk, new Set());
        coctos_html = render_selectable_coctos_block_html(e.raw, sub_blk, Array.from(sel_coctos.get(sub_blk)));
      }
      return render_sample_drilldown_card_html(e.raw, proc, sec, e.idx, e.card_id, coctos_html, e.sample?.valor, entrada?.payload?.unit || '');
    }).join('');

    deck.innerHTML = `${build_deck_selection_bar_html(items, 'sample', sec)}<div class="detail_deck_cards_list">${tarjetas}</div>`;
    deck.style.display = 'flex';
    items.forEach(e => { const sb = `sub_${e.card_id}`; if (sel_coctos.get(sb)?.size > 0) pintar_coctos(sb); });
    enfocar_tarjeta(deck, focus_id);
  };

  bloques_coctos.forEach((_, blk) => pintar_coctos(blk));

  const alternar = (mapa, clave, idx) => {
    const s = mapa.get(clave) || new Set();
    const agregado = !s.has(idx);
    if (agregado) s.add(idx); else s.delete(idx);
    mapa.set(clave, s);
    return agregado;
  };

  if (drawer._quas_interactive_click) drawer.removeEventListener('click', drawer._quas_interactive_click);
  drawer._quas_interactive_click = (e) => {
    const t = e.target;
    const hit = (sel) => t.closest?.(sel);
    let el;
    if ((el = hit('.detail_sample_chip_btn'))) {
      e.stopPropagation();
      const sec = el.dataset.sampleSection, idx = Number(el.dataset.sampleIdx);
      pintar_muestras(sec, alternar(sel_muestras, sec, idx) ? `${sec}_s_${idx}` : null);
    } else if ((el = hit('[data-select-all-samples]'))) {
      e.stopPropagation();
      const sec = el.dataset.selectAllSamples;
      const vis = Array.from(buscar_attr(drawer, '[data-samples-grid]', 'data-samples-grid', sec)?.querySelectorAll('.detail_sample_chip_btn') || [])
        .filter(b => b.style.display !== 'none').slice(0, 12);
      sel_muestras.set(sec, new Set(vis.map(b => Number(b.dataset.sampleIdx))));
      pintar_muestras(sec, vis[0] ? `${sec}_s_${vis[0].dataset.sampleIdx}` : null);
    } else if ((el = hit('[data-clear-samples]'))) {
      e.stopPropagation(); sel_muestras.set(el.dataset.clearSamples, new Set()); pintar_muestras(el.dataset.clearSamples);
    } else if ((el = hit('[data-remove-sample-idx]'))) {
      e.stopPropagation(); sel_muestras.get(el.dataset.removeSampleSec)?.delete(Number(el.dataset.removeSampleIdx)); pintar_muestras(el.dataset.removeSampleSec);
    } else if ((el = hit('.detail_cocto_chip_btn'))) {
      e.stopPropagation();
      const blk = el.dataset.coctoBlock, idx = Number(el.dataset.coctoIdx);
      pintar_coctos(blk, alternar(sel_coctos, blk, idx) ? `${blk}_c_${idx}` : null);
    } else if ((el = hit('[data-select-all-coctos]'))) {
      e.stopPropagation();
      const blk = el.dataset.selectAllCoctos, tot = bloques_coctos.get(blk)?.coctos?.length || 0;
      sel_coctos.set(blk, new Set(Array.from({ length: tot }, (_, i) => i)));
      pintar_coctos(blk, tot > 0 ? `${blk}_c_0` : null);
    } else if ((el = hit('[data-clear-coctos]'))) {
      e.stopPropagation(); sel_coctos.set(el.dataset.clearCoctos, new Set()); pintar_coctos(el.dataset.clearCoctos);
    } else if ((el = hit('[data-remove-cocto-idx]'))) {
      e.stopPropagation(); sel_coctos.get(el.dataset.removeCoctoBlock)?.delete(Number(el.dataset.removeCoctoIdx)); pintar_coctos(el.dataset.removeCoctoBlock);
    } else if ((el = hit('[data-deck-jump]'))) {
      e.stopPropagation();
      el.closest('.detail_selection_bar')?.querySelectorAll('.detail_deck_jump_pill').forEach(p => p.classList.remove('active'));
      el.classList.add('active');
      enfocar_tarjeta(drawer, el.dataset.deckJump);
    }
  };
  drawer.addEventListener('click', drawer._quas_interactive_click);

  if (drawer._quas_interactive_input) drawer.removeEventListener('input', drawer._quas_interactive_input);
  drawer._quas_interactive_input = (e) => {
    const inp = e.target.closest?.('[data-filter-samples]');
    if (!inp) return;
    const q = inp.value.trim().toLowerCase();
    buscar_attr(drawer, '[data-samples-grid]', 'data-samples-grid', inp.dataset.filterSamples)
      ?.querySelectorAll('.detail_sample_chip_btn')
      .forEach(btn => { btn.style.display = (!q || (btn.dataset.searchText || '').includes(q)) ? '' : 'none'; });
  };
  drawer.addEventListener('input', drawer._quas_interactive_input);
}
