/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * dom_test_helpers.js
 * [ES] Simulador ligero de DOM con analizador HTML para pruebas unitarias de UI auth.
 * [EN] Lightweight DOM harness with HTML parser for auth UI flow tests.
 */

function parse_style_attr(raw_style = '') {
  const style_obj = {};
  for (const decl of String(raw_style).split(';')) {
    const idx = decl.indexOf(':');
    if (idx === -1) continue;
    const key = decl.slice(0, idx).trim().replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
    const val = decl.slice(idx + 1).trim();
    if (key) style_obj[key] = val;
  }
  return style_obj;
}

function create_node(tag_name, doc_ref, attrs = {}) {
  const listeners = new Map();
  const class_set = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean));
  let inner_html_val = '';
  let text_val = '';

  const node = {
    tagName: tag_name.toUpperCase(),
    id: attrs.id || '',
    type: attrs.type || '',
    value: attrs.value || '',
    disabled: Boolean(attrs.disabled),
    children: [],
    parentNode: null,
    style: parse_style_attr(attrs.style || ''),
    attrs: { ...attrs },
    classList: {
      add: (...cls) => cls.forEach((c) => class_set.add(c)),
      remove: (...cls) => cls.forEach((c) => class_set.delete(c)),
      toggle: (c, force) => {
        const should_add = force === undefined ? !class_set.has(c) : Boolean(force);
        if (should_add) class_set.add(c);
        else class_set.delete(c);
        return should_add;
      },
      contains: (c) => class_set.has(c)
    },
    get className() { return Array.from(class_set).join(' '); },
    get innerHTML() { return inner_html_val; },
    set innerHTML(html) {
      inner_html_val = String(html || '');
      node.children = parse_html_fragment(inner_html_val, doc_ref, node);
    },
    get textContent() {
      if (node.children.length === 0) return text_val;
      return text_val + node.children.map((c) => c.textContent).join('');
    },
    set textContent(val) {
      text_val = String(val ?? '');
      node.children = [];
    },
    setAttribute(k, v) { node.attrs[k] = String(v); if (k === 'id') node.id = String(v); },
    getAttribute(k) { return node.attrs[k] ?? null; },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    async dispatchEvent(ev) {
      const event_obj = { target: node, preventDefault() {}, ...ev };
      for (const fn of listeners.get(event_obj.type) || []) await fn(event_obj);
    },
    async click() { await node.dispatchEvent({ type: 'click' }); },
    focus() { doc_ref.activeElement = node; },
    querySelectorAll(selector) { return query_nodes(node, selector); },
    querySelector(selector) { return query_nodes(node, selector)[0] || null; }
  };
  node._append_text = (t) => { text_val += t; };
  return node;
}

function parse_attrs(raw_attrs = '') {
  const out = {};
  const re = /([a-zA-Z0-9_-]+)(?:="([^"]*)")?/g;
  let match;
  while ((match = re.exec(raw_attrs)) !== null) out[match[1]] = match[2] ?? '';
  return out;
}

function parse_html_fragment(html, doc_ref, root_parent) {
  const stack = [root_parent];
  const top_children = [];
  const token_re = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9]+)>|<([a-zA-Z0-9]+)([^>]*?)(\/?)>|([^<]+)/g;
  const void_tags = new Set(['input', 'br', 'hr', 'img', 'meta', 'link']);
  let m;

  while ((m = token_re.exec(html)) !== null) {
    const [, close_tag, open_tag, raw_attrs, self_close, text_chunk] = m;
    if (close_tag) {
      if (stack.length > 1) stack.pop();
    } else if (open_tag) {
      const el = create_node(open_tag, doc_ref, parse_attrs(raw_attrs));
      const parent = stack[stack.length - 1];
      el.parentNode = parent;
      if (parent === root_parent) top_children.push(el);
      else parent.children.push(el);
      if (!self_close && !void_tags.has(open_tag.toLowerCase())) stack.push(el);
    } else if (text_chunk) {
      const parent = stack[stack.length - 1];
      if (parent !== root_parent) parent._append_text(text_chunk);
    }
  }
  return top_children;
}

function query_nodes(root, selector) {
  const results = [];
  const walk = (n) => {
    for (const child of n.children || []) {
      const match =
        (selector.startsWith('#') && child.id === selector.slice(1)) ||
        (selector.startsWith('.') && child.classList.contains(selector.slice(1))) ||
        (child.tagName === selector.toUpperCase());
      if (match) results.push(child);
      walk(child);
    }
  };
  walk(root);
  return results;
}

/** Instala un DOM mock en globalThis y retorna función de limpieza. */
export function install_dom_harness() {
  const prev_doc = globalThis.document;
  const prev_session = globalThis.sessionStorage;
  const prev_local = globalThis.localStorage;
  const sess_map = new Map();
  const local_map = new Map();

  const doc = {
    activeElement: null,
    body: null,
    createElement(tag) { return create_node(tag, doc); },
    getElementById(id) { return query_nodes(doc.body, `#${id}`)[0] || null; },
    querySelector(sel) { return query_nodes(doc.body, sel)[0] || null; },
    querySelectorAll(sel) { return query_nodes(doc.body, sel); }
  };
  doc.body = create_node('body', doc);

  globalThis.document = doc;
  globalThis.sessionStorage = {
    getItem: (k) => (sess_map.has(k) ? sess_map.get(k) : null),
    setItem: (k, v) => sess_map.set(k, String(v)),
    removeItem: (k) => sess_map.delete(k)
  };
  globalThis.localStorage = {
    getItem: (k) => (local_map.has(k) ? local_map.get(k) : null),
    setItem: (k, v) => local_map.set(k, String(v)),
    removeItem: (k) => local_map.delete(k)
  };

  return {
    doc,
    cleanup() {
      globalThis.document = prev_doc;
      globalThis.sessionStorage = prev_session;
      globalThis.localStorage = prev_local;
    }
  };
}
