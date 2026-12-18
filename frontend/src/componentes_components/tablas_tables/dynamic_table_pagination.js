/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * dynamic_table_pagination.js
 * Generador y controlador de eventos para la paginación interactiva de tablas de datos.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

/**
 * Genera el código HTML para el bloque de controles y selector de página de la tabla.
 */
export function generar_html_paginacion(contexto_paginacion) {
  const {
    total_filtrados,
    total_totales,
    indice_inicio,
    indice_fin,
    pagina_actual,
    total_paginas,
    tamano_pagina
  } = contexto_paginacion;

  if (total_filtrados === 0) return '';

  let html_numeros_pagina = '';
  if (total_paginas <= 7) {
    for (let numero = 1; numero <= total_paginas; numero++) {
      html_numeros_pagina += `<button class="page_button ${numero === pagina_actual ? 'active' : ''}" data-page="${numero}">${numero}</button>`;
    }
  } else {
    const lista_paginas = [1];
    let margen_izquierdo = Math.max(2, pagina_actual - 2);
    let margen_derecho = Math.min(total_paginas - 1, pagina_actual + 2);
    if (margen_izquierdo > 2) lista_paginas.push('...');
    for (let numero = margen_izquierdo; numero <= margen_derecho; numero++) lista_paginas.push(numero);
    if (margen_derecho < total_paginas - 1) lista_paginas.push('...');
    lista_paginas.push(total_paginas);

    html_numeros_pagina = lista_paginas.map(item_pagina => {
      if (item_pagina === '...') return `<span class="page_ellipsis">…</span>`;
      return `<button class="page_button ${item_pagina === pagina_actual ? 'active' : ''}" data-page="${item_pagina}">${item_pagina}</button>`;
    }).join('');
  }

  // En esta parte ajusté el contraste de los contadores de paginación con var(--color-text-primary) para máxima legibilidad en modo claro y oscuro.
  const inicio_fmt = (indice_inicio + 1).toLocaleString();
  const fin_fmt = indice_fin.toLocaleString();
  const texto_conteo = (total_filtrados === total_totales)
    ? `Mostrando <strong style="color: var(--color-text-primary, #1E293B);">${inicio_fmt}</strong> a <strong style="color: var(--color-text-primary, #1E293B);">${fin_fmt}</strong> de <strong style="color: var(--color-text-primary, #1E293B);">${total_totales.toLocaleString()}</strong> registros totales`
    : `Mostrando <strong style="color: var(--color-text-primary, #1E293B);">${inicio_fmt}</strong> a <strong style="color: var(--color-text-primary, #1E293B);">${fin_fmt}</strong> de <span style="color: #38BDF8; font-weight: 700;">${total_filtrados.toLocaleString()} filtrados</span> (de ${total_totales.toLocaleString()} totales)`;

  return `
    <div class="pagination_container">
      <div class="pagination_info">
        ${texto_conteo}
      </div>
      <div class="pagination_controls">
        <div class="page_size_selector" style="display: flex; align-items: center; gap: 0.5rem; margin-right: 0.75rem;">
          <span style="font-size: 0.8rem; color: #64748B;">Filas:</span>
          <select id="table_page_size_select" class="form_select table_size_select">
            <option value="50" ${tamano_pagina === 50 ? 'selected' : ''}>50</option>
            <option value="100" ${tamano_pagina === 100 ? 'selected' : ''}>100</option>
            <option value="250" ${tamano_pagina === 250 ? 'selected' : ''}>250</option>
            <option value="500" ${tamano_pagina === 500 ? 'selected' : ''}>500</option>
            <option value="all" ${tamano_pagina === 'all' ? 'selected' : ''}>Todas (${total_filtrados.toLocaleString()})</option>
          </select>
        </div>

        <button class="page_button" id="btn_page_first" ${pagina_actual <= 1 ? 'disabled' : ''} title="Primera página">«</button>
        <button class="page_button" id="btn_page_prev" ${pagina_actual <= 1 ? 'disabled' : ''} title="Página anterior">‹</button>
        
        ${html_numeros_pagina}

        <button class="page_button" id="btn_page_next" ${pagina_actual >= total_paginas ? 'disabled' : ''} title="Página siguiente">›</button>
        <button class="page_button" id="btn_page_last" ${pagina_actual >= total_paginas ? 'disabled' : ''} title="Última página">»</button>
      </div>
    </div>
  `;
}

/**
 * Conecta los escuchadores de eventos para la interacción de cambio de página.
 */
export function configurar_eventos_paginacion(contenedor_elemento, total_paginas, pagina_actual, callback_re_renderizado) {
  const selector_tamano = contenedor_elemento.querySelector('#table_page_size_select');
  selector_tamano?.addEventListener('change', (evento_cambio) => {
    const valor_seleccionado = evento_cambio.target.value;
    contenedor_elemento.__table_state.page_size = valor_seleccionado === 'all' ? 'all' : Number(valor_seleccionado);
    contenedor_elemento.__table_state.current_page = 1;
    callback_re_renderizado();
  });

  contenedor_elemento.querySelector('#btn_page_first')?.addEventListener('click', () => {
    if (pagina_actual > 1) {
      contenedor_elemento.__table_state.current_page = 1;
      callback_re_renderizado();
      contenedor_elemento.querySelector('.data_table_container')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  contenedor_elemento.querySelector('#btn_page_prev')?.addEventListener('click', () => {
    if (pagina_actual > 1) {
      contenedor_elemento.__table_state.current_page = pagina_actual - 1;
      callback_re_renderizado();
      contenedor_elemento.querySelector('.data_table_container')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  contenedor_elemento.querySelector('#btn_page_next')?.addEventListener('click', () => {
    if (pagina_actual < total_paginas) {
      contenedor_elemento.__table_state.current_page = pagina_actual + 1;
      callback_re_renderizado();
      contenedor_elemento.querySelector('.data_table_container')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  contenedor_elemento.querySelector('#btn_page_last')?.addEventListener('click', () => {
    if (pagina_actual < total_paginas) {
      contenedor_elemento.__table_state.current_page = total_paginas;
      callback_re_renderizado();
      contenedor_elemento.querySelector('.data_table_container')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  contenedor_elemento.querySelectorAll('button[data-page]')?.forEach(boton_pagina => {
    boton_pagina.addEventListener('click', () => {
      const pagina_destino = Number(boton_pagina.getAttribute('data-page'));
      if (pagina_destino && pagina_destino !== pagina_actual) {
        contenedor_elemento.__table_state.current_page = pagina_destino;
        callback_re_renderizado();
        contenedor_elemento.querySelector('.data_table_container')?.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });
}
