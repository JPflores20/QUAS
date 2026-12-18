/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL DE SOFTWARE
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * dom_author_seal.js
 * En esta parte implementé el sello permanente de autoría (paleta institucional
 * Azul Rey, Amarillo y Blanco), blindaje anti-ocultamiento CSS en placas de firma
 * y marca de agua indeleble en capturas PNG. Solo se detiene con la clave maestra.
 */

export const AUTHOR_FULL_NAME = 'Ing. José Eduardo Ureño Flores';
export const SEAL_ELEMENT_ID = 'quas_author_seal';
export const PROTECTED_BADGE_IDS = [SEAL_ELEMENT_ID, 'sidebar_creator_badge', 'footer_creator_badge', 'login_creator_badge'];

const SEAL_STYLE_TEXT = [
  'position:fixed!important', 'right:10px!important', 'bottom:5px!important', 'left:auto!important',
  'display:inline-flex!important', 'align-items:center!important', 'gap:5px!important',
  'visibility:visible!important', 'opacity:0.82!important',
  'z-index:99990!important', 'pointer-events:none!important', 'transform:none!important',
  'width:auto!important', 'height:auto!important', 'max-width:calc(100vw - 24px)!important',
  'font:700 9.5px/1.3 Inter,sans-serif!important', 'color:#FFFFFF!important',
  'background:linear-gradient(135deg,rgba(26,35,126,0.90),rgba(15,23,42,0.90))!important',
  'border:1px solid rgba(250,204,21,0.72)!important',
  'box-shadow:0 3px 10px rgba(15,23,42,0.28)!important',
  'padding:2px 9px!important', 'border-radius:999px!important',
  'letter-spacing:0.02em!important', 'clip-path:none!important'
].join(';');

/** Texto oficial e inmutable de la placa permanente de autoría. */
export function get_author_seal_text() {
  return `QUAS Lab · Desarrollado por ${AUTHOR_FULL_NAME} · © 2026`;
}

/** Revisa que las propiedades críticas de visibilidad del sello sigan intactas. */
function seal_style_is_intact(seal_element) {
  const style_ref = seal_element.style;
  if (!style_ref || typeof style_ref.getPropertyValue !== 'function') return false;
  const opacity_value = Number(style_ref.getPropertyValue('opacity'));
  return style_ref.getPropertyValue('display') === 'inline-flex'
    && style_ref.getPropertyValue('visibility') === 'visible'
    && style_ref.getPropertyValue('position') === 'fixed'
    && style_ref.getPropertyValue('pointer-events') === 'none'
    && opacity_value >= 0.5;
}

/** Restaura visibilidad si alguien intenta ocultar una placa de firma por estilo o atributo hidden. */
export function enforce_badge_visibility(badge_element) {
  if (!badge_element) return false;
  let restored = false;
  if (badge_element.hidden) { badge_element.hidden = false; restored = true; }
  if (typeof badge_element.removeAttribute === 'function' && badge_element.getAttribute?.('hidden') !== null) {
    badge_element.removeAttribute('hidden');
    restored = true;
  }
  const style_ref = badge_element.style;
  if (style_ref) {
    const disp = style_ref.display || style_ref.getPropertyValue?.('display') || '';
    const vis = style_ref.visibility || style_ref.getPropertyValue?.('visibility') || '';
    const op = style_ref.opacity || style_ref.getPropertyValue?.('opacity') || '';
    if (disp === 'none' || vis === 'hidden' || vis === 'collapse' || (op !== '' && Number(op) < 0.25)) {
      style_ref.display = '';
      style_ref.visibility = 'visible';
      style_ref.opacity = '1';
      restored = true;
    }
  }
  return restored;
}

/** Garantiza que exista la etiqueta meta de autor en el encabezado del documento. */
function ensure_author_meta(document_ref) {
  const head_ref = document_ref.head;
  if (!head_ref || typeof head_ref.querySelector !== 'function') return false;
  let meta_author = head_ref.querySelector('meta[name="author"]');
  let restored = false;
  if (!meta_author) {
    meta_author = document_ref.createElement('meta');
    meta_author.setAttribute('name', 'author');
    head_ref.appendChild(meta_author);
    restored = true;
  }
  if (meta_author.getAttribute('content') !== AUTHOR_FULL_NAME) {
    meta_author.setAttribute('content', AUTHOR_FULL_NAME);
    restored = true;
  }
  return restored;
}

/**
 * Verifica y restaura la placa fija de autoría y la meta de autor. Es idempotente.
 * @param {Document} document_ref - Documento a proteger
 * @returns {boolean} true si tuvo que restaurar algo
 */
export function verify_author_seal(document_ref = (typeof document !== 'undefined' ? document : null)) {
  if (!document_ref || !document_ref.body) return false;
  let restored = false;

  let seal_element = document_ref.getElementById(SEAL_ELEMENT_ID);
  if (!seal_element) {
    seal_element = document_ref.createElement('div');
    seal_element.id = SEAL_ELEMENT_ID;
    document_ref.body.appendChild(seal_element);
    restored = true;
  }
  if (seal_element.parentNode !== document_ref.body) {
    document_ref.body.appendChild(seal_element);
    restored = true;
  }
  if (seal_element.hidden) {
    seal_element.hidden = false;
    restored = true;
  }
  if (seal_element.textContent !== get_author_seal_text()) {
    seal_element.textContent = get_author_seal_text();
    restored = true;
  }
  if (!seal_style_is_intact(seal_element)) {
    seal_element.style.cssText = SEAL_STYLE_TEXT;
    restored = true;
  }
  return ensure_author_meta(document_ref) || restored;
}

/** Estampa marca de agua de autoría indeleble sobre reportes PNG exportados del tablero. */
export function stamp_author_watermark_on_canvas(canvas_element) {
  const ctx = canvas_element?.getContext?.('2d');
  if (!ctx || !canvas_element.width || !canvas_element.height) return false;
  const texto = `QUAS Lab · Desarrollado por ${AUTHOR_FULL_NAME} · Cervecería Zacatecas`;
  ctx.save();
  ctx.font = 'bold 20px Inter, Arial, sans-serif';
  const metrics = ctx.measureText(texto);
  const pad_x = 18;
  const box_w = (metrics?.width || 460) + pad_x * 2;
  const box_h = 34;
  const x = Math.max(12, canvas_element.width - box_w - 18);
  const y = Math.max(12, canvas_element.height - box_h - 14);
  ctx.fillStyle = 'rgba(26, 35, 126, 0.90)';
  ctx.fillRect(x, y, box_w, box_h);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, box_w, box_h);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(texto, x + pad_x, y + 23);
  ctx.restore();
  return true;
}
