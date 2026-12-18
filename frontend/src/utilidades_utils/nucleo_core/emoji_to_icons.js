/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * emoji_to_icons.js
 * [ES] Reemplaza automáticamente cualquier emoticón del DOM por íconos SVG de trazo
 *      (o puntos de color para semáforos). Observa cambios para cubrir vistas dinámicas.
 * [EN] Runtime emoji → SVG icon renderer with a MutationObserver.
 */

import { EMOJI_TO_ICON, get_icon_svg } from './ui_icon_library.js';

const EMOJI_SEQUENCE = /\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;
const EMOJI_PROBE = /\p{Extended_Pictographic}/u;
const KEEP_AS_TEXT = new Set(['©', '®', '™']);
const STRIP_ZONES = 'script, style, textarea, option, title, .vue_actions_panel, #vue_actions_suggestions_container';
const SKIP_ZONES = '#quas_author_seal, svg, canvas';
const ATTRIBUTES_TO_CLEAN = ['title', 'placeholder', 'aria-label', 'alt'];

let observer = null;

function normalize_key(sequence) {
  return sequence.replace(/\uFE0F/g, '');
}

/** Construye el nodo visual (ícono SVG o punto de color) para un emoticón dado. */
function build_visual_node(sequence) {
  const mapped = EMOJI_TO_ICON[normalize_key(sequence)] || EMOJI_TO_ICON[Array.from(normalize_key(sequence))[0]];
  if (!mapped) return null;
  const span = document.createElement('span');
  span.setAttribute('aria-hidden', 'true');
  if (mapped.startsWith('dot:')) {
    span.className = `ui_dot ui_dot_${mapped.slice(4)}`;
    return span;
  }
  span.className = `ui_icon ui_icon_${mapped}`;
  span.innerHTML = get_icon_svg(mapped);
  return span;
}

/** Elimina cualquier emoticón de una cadena (conserva ©, ® y ™). */
export function strip_emoji(text) {
  return String(text || '')
    .replace(EMOJI_SEQUENCE, (match) => (KEEP_AS_TEXT.has(match) ? match : ''))
    .replace(/[ \t]{2,}/g, ' ');
}

function process_text_node(text_node) {
  const parent = text_node.parentElement;
  const value = text_node.nodeValue;
  if (!parent || !value || !EMOJI_PROBE.test(value)) return;
  if (parent.closest(SKIP_ZONES)) return;

  if (parent.closest(STRIP_ZONES)) {
    const cleaned = strip_emoji(value);
    if (cleaned !== value) text_node.nodeValue = cleaned;
    return;
  }

  const fragment = document.createDocumentFragment();
  let cursor = 0;
  let replaced = false;
  for (const match of value.matchAll(EMOJI_SEQUENCE)) {
    if (KEEP_AS_TEXT.has(match[0])) continue;
    if (match.index > cursor) fragment.appendChild(document.createTextNode(value.slice(cursor, match.index)));
    const visual = build_visual_node(match[0]);
    if (visual) fragment.appendChild(visual);
    cursor = match.index + match[0].length;
    replaced = true;
  }
  if (!replaced) return;
  if (cursor < value.length) fragment.appendChild(document.createTextNode(value.slice(cursor)));
  text_node.replaceWith(fragment);
}

function clean_attributes(element) {
  if (!element.getAttribute) return;
  ATTRIBUTES_TO_CLEAN.forEach((attr) => {
    const current = element.getAttribute(attr);
    if (current && EMOJI_PROBE.test(current)) element.setAttribute(attr, strip_emoji(current).trim());
  });
}

function process_subtree(root) {
  if (!root) return;
  if (root.nodeType === 3) { process_text_node(root); return; }
  if (root.nodeType !== 1) return;
  clean_attributes(root);
  root.querySelectorAll?.('[title], [placeholder], [aria-label], [alt]').forEach(clean_attributes);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const pending = [];
  while (walker.nextNode()) {
    if (EMOJI_PROBE.test(walker.currentNode.nodeValue || '')) pending.push(walker.currentNode);
  }
  pending.forEach(process_text_node);
}

/** Convierte de inmediato todos los emoticones del documento (o de un subárbol dado). */
export function render_emoji_icons(root = (typeof document !== 'undefined' ? document.body : null)) {
  if (!root || typeof document === 'undefined') return;
  process_subtree(root);
}

/** Activa el reemplazo automático de emoticones por íconos agrupado por frame (evita bloqueos en DOM masivo). */
export function init_emoji_icon_renderer() {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined' || observer) return;
  const watch_options = { childList: true, subtree: true };
  const pending_targets = new Set();
  let flush_scheduled = false;
  const schedule = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (fn) => setTimeout(fn, 16);

  const flush_pending = () => {
    flush_scheduled = false;
    if (pending_targets.size === 0) return;
    const batch = [...pending_targets];
    pending_targets.clear();
    observer.disconnect();
    try {
      batch.forEach((node) => { if (node.isConnected) process_subtree(node); });
    } finally {
      observer.observe(document.body, watch_options);
    }
  };

  observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType === 1 || node.nodeType === 3) pending_targets.add(node);
      }
    }
    if (pending_targets.size > 0 && !flush_scheduled) {
      flush_scheduled = true;
      schedule(flush_pending);
    }
  });

  render_emoji_icons(document.body);
  observer.observe(document.body, watch_options);
}
