/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL DE SOFTWARE
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 *
 * dom_signature_guardian.js
 * En esta parte blindé el guardián del DOM en un cierre privado (no desconectable
 * desde consola): vigila eliminaciones, cambios de texto y ocultamiento CSS en todas
 * las placas de firma, y solo se desactiva con la clave maestra SHA-256 del creador.
 * ==============================================================================
 */

import {
  AUTHOR_FULL_NAME,
  PROTECTED_BADGE_IDS,
  verify_author_seal,
  enforce_badge_visibility
} from './dom_author_seal.js';

let observador_dom_privado = null;
let observador_atributos_privado = null;
let reloj_integridad_privado = null;
const nodos_atributos_vigilados = new WeakSet();

/**
 * Protege y auto-restaura los elementos visuales de la firma digital en el DOM.
 * @param {boolean|Function} firma_desbloqueada - Bandera o getter en vivo de autorización
 */
export function protect_signature_dom_elements(firma_desbloqueada) {
  if (typeof document === 'undefined' || !document.body) return;

  const esta_desbloqueada = () => (typeof firma_desbloqueada === 'function' ? Boolean(firma_desbloqueada()) : Boolean(firma_desbloqueada));

  const verificar_y_restaurar = () => {
    if (esta_desbloqueada()) return;

    if (verify_author_seal(document)) {
      console.warn('[QUAS SECURITY] Sello de autoría restaurado. Requiere clave autorizada para removerlo.');
    }

    const elementos_firma = document.querySelectorAll('#sidebar_creator_signature, .sidebar_creator_name, #footer_author_name, #footer_creator_signature, .footer_creator_text, #login_creator_signature');
    elementos_firma.forEach(elemento => {
      if (!elemento.textContent.includes(AUTHOR_FULL_NAME)) {
        elemento.textContent = elemento.classList.contains('footer_creator_text')
          ? `Desarrollado por: ${AUTHOR_FULL_NAME}`
          : AUTHOR_FULL_NAME;
        console.warn('[QUAS SECURITY] Intento de alteración bloqueado. Firma de Ing. José Eduardo Ureño Flores restaurada.');
      }
      enforce_badge_visibility(elemento);
    });

    const tarjeta_login = document.querySelector('.auth_card');
    if (tarjeta_login && !document.getElementById('login_creator_badge')) {
      const placa_login = document.createElement('div');
      placa_login.className = 'auth_creator_footer';
      placa_login.id = 'login_creator_badge';
      placa_login.style.cssText = 'margin-top:16px;padding-top:12px;border-top:1px solid rgba(148,163,184,0.22);text-align:center;font-size:11px;color:#94a3b8;';
      placa_login.innerHTML = `Desarrollado por: <strong id="login_creator_signature" style="color:#e2e8f0;">${AUTHOR_FULL_NAME}</strong>`;
      tarjeta_login.appendChild(placa_login);
      console.warn('[QUAS SECURITY] Firma en pantalla de inicio restaurada.');
    }

    const pie_sidebar = document.querySelector('.sidebar_footer');
    if (pie_sidebar && !document.getElementById('sidebar_creator_badge')) {
      const placa_sidebar = document.createElement('div');
      placa_sidebar.className = 'sidebar_creator_badge';
      placa_sidebar.id = 'sidebar_creator_badge';
      placa_sidebar.innerHTML = `
        <span class="sidebar_creator_label">Desarrollado por:</span>
        <span class="sidebar_creator_name" id="sidebar_creator_signature">${AUTHOR_FULL_NAME}</span>
      `;
      pie_sidebar.appendChild(placa_sidebar);
      console.warn('[QUAS SECURITY] Elemento sidebar restaurado. Requiere clave autorizada para removerlo.');
    }

    const elementos_pie_pagina = document.querySelectorAll('.precision_footer');
    elementos_pie_pagina.forEach(pie_pagina => {
      if (!pie_pagina.querySelector('#footer_creator_signature')) {
        const placa_footer = document.createElement('div');
        placa_footer.className = 'footer_creator_badge';
        placa_footer.id = 'footer_creator_badge';
        placa_footer.innerHTML = `
          <span class="footer_creator_label">Desarrollado por:</span>
          <span class="footer_creator_text" id="footer_creator_signature">${AUTHOR_FULL_NAME}</span>
        `;
        pie_pagina.appendChild(placa_footer);
        console.warn('[QUAS SECURITY] Firma institucional en footer restaurada.');
      }
    });

    PROTECTED_BADGE_IDS.forEach(id_placa => {
      const nodo_placa = document.getElementById(id_placa);
      if (nodo_placa) enforce_badge_visibility(nodo_placa);
    });
  };

  let guardian_timer = null;
  const programar_guardian = () => {
    if (esta_desbloqueada() || guardian_timer) return;
    guardian_timer = setTimeout(() => {
      guardian_timer = null;
      verificar_y_restaurar();
      vigilar_atributos_placas();
    }, 120);
  };

  const vigilar_atributos_placas = () => {
    if (typeof MutationObserver === 'undefined') return;
    if (!observador_atributos_privado) {
      observador_atributos_privado = new MutationObserver(programar_guardian);
    }
    PROTECTED_BADGE_IDS.forEach(id_placa => {
      const nodo = document.getElementById(id_placa);
      if (nodo && !nodos_atributos_vigilados.has(nodo)) {
        nodos_atributos_vigilados.add(nodo);
        observador_atributos_privado.observe(nodo, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
      }
    });
  };

  if (!observador_dom_privado && typeof MutationObserver !== 'undefined') {
    observador_dom_privado = new MutationObserver(programar_guardian);
    observador_dom_privado.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (!reloj_integridad_privado && typeof setInterval === 'function') {
    reloj_integridad_privado = setInterval(() => {
      verificar_y_restaurar();
      vigilar_atributos_placas();
    }, 5000);
  }

  verificar_y_restaurar();
  vigilar_atributos_placas();
}
