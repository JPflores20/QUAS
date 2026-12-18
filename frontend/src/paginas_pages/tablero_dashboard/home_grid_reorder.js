/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_grid_reorder.js
 * En esta parte implementé el reordenamiento interactivo arrastrar-y-soltar (Drag & Drop)
 * de las 12 tarjetas de gráficas del Dashboard con persistencia automática en localStorage.
 */

import Chart from 'chart.js/auto';

export const CHART_ORDER_STORAGE_KEY = 'quas_dashboard_chart_order_v1';

export const DEFAULT_CHART_CARD_ORDER = [
  'card_trend',
  'card_histogram',
  'card_box_equipment',
  'card_x_bar',
  'card_s_bar',
  'card_normal_prob',
  'card_regression',
  'card_correlation_matrix',
  'card_box_brand',
  'card_box_responsible',
  'card_stats_summary',
  'card_scatter'
];

/** Lee el orden guardado de tarjetas desde localStorage validando formato. */
export function leer_orden_guardado_tarjetas() {
  try {
    const raw = localStorage.getItem(CHART_ORDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch (err) {
    return null;
  }
}

/** Guarda el orden actual de IDs de tarjetas en localStorage. */
export function guardar_orden_tarjetas(grid_element) {
  if (!grid_element) return;
  const ids_actuales = Array.from(grid_element.children)
    .map(nodo => nodo.id)
    .filter(Boolean);
  try {
    localStorage.setItem(CHART_ORDER_STORAGE_KEY, JSON.stringify(ids_actuales));
  } catch (err) {}
}

/** Aplica una lista de IDs ordenados al contenedor de la cuadrícula de gráficas. */
export function aplicar_orden_tarjetas(grid_element, orden_ids) {
  if (!grid_element || !Array.isArray(orden_ids) || orden_ids.length === 0) return;
  const mapa_nodos = new Map();
  Array.from(grid_element.children).forEach(nodo => {
    if (nodo.id) mapa_nodos.set(nodo.id, nodo);
  });
  const usados = new Set();
  orden_ids.forEach(card_id => {
    const tarjeta = mapa_nodos.get(card_id);
    if (tarjeta) {
      grid_element.appendChild(tarjeta);
      usados.add(card_id);
    }
  });
  mapa_nodos.forEach((tarjeta, card_id) => {
    if (!usados.has(card_id)) grid_element.appendChild(tarjeta);
  });
}

/** Reajusta instancias Chart.js dentro de la cuadrícula tras mover una tarjeta. */
function redimensionar_graficas_cuadricula(grid_element) {
  if (!grid_element) return;
  requestAnimationFrame(() => {
    grid_element.querySelectorAll('canvas').forEach(lienzo => {
      try { Chart.getChart(lienzo)?.resize?.(); } catch (err) {}
    });
  });
}

/** Inyecta el icono de agarre (⋮⋮) en cada encabezado sin interferir con inputs ni botones. */
function inyectar_manijas_arrastre(grid_element) {
  grid_element.querySelectorAll(':scope > .precision_card').forEach(tarjeta => {
    const header = tarjeta.querySelector('.precision_card_header');
    if (!header || header.querySelector('.btn_drag_card')) return;
    const manija = document.createElement('span');
    manija.className = 'btn_drag_card';
    manija.setAttribute('title', 'Arrastra para mover esta gráfica de posición');
    manija.setAttribute('aria-label', 'Mover gráfica');
    manija.textContent = '⋮⋮';
    header.insertBefore(manija, header.firstChild);
  });
}

/**
 * Inicializa Drag & Drop nativo en la cuadrícula de gráficas y restaura el orden guardado.
 * @param {HTMLElement|null} [custom_grid] - Contenedor opcional (default: .precision_chart_grid)
 */
export function inicializar_reordenamiento_tarjetas(custom_grid = null) {
  const grid_element = custom_grid || document.querySelector('.precision_chart_grid');
  if (!grid_element) return;

  const orden_previo = leer_orden_guardado_tarjetas();
  if (orden_previo) aplicar_orden_tarjetas(grid_element, orden_previo);
  inyectar_manijas_arrastre(grid_element);

  if (grid_element.dataset.reorderReady === 'true') return;
  grid_element.dataset.reorderReady = 'true';

  let tarjeta_arrastrada = null;

  grid_element.querySelectorAll(':scope > .precision_card').forEach(tarjeta => {
    const header = tarjeta.querySelector('.precision_card_header');
    if (header) {
      header.addEventListener('pointerdown', (ev) => {
        const es_control = ev.target.closest('input, button, select, textarea, a, label');
        tarjeta.setAttribute('draggable', es_control ? 'false' : 'true');
      });
      header.addEventListener('pointerup', () => tarjeta.setAttribute('draggable', 'false'));
    }

    tarjeta.addEventListener('dragstart', (ev) => {
      if (tarjeta.getAttribute('draggable') !== 'true') { ev.preventDefault(); return; }
      tarjeta_arrastrada = tarjeta;
      tarjeta.classList.add('card_dragging');
      if (ev.dataTransfer) {
        ev.dataTransfer.effectAllowed = 'move';
        ev.dataTransfer.setData('text/plain', tarjeta.id || 'card');
      }
    });

    tarjeta.addEventListener('dragover', (ev) => {
      if (!tarjeta_arrastrada || tarjeta_arrastrada === tarjeta) return;
      ev.preventDefault();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
      tarjeta.classList.add('card_drag_over');
    });

    tarjeta.addEventListener('dragleave', () => {
      tarjeta.classList.remove('card_drag_over');
    });

    tarjeta.addEventListener('drop', (ev) => {
      ev.preventDefault();
      tarjeta.classList.remove('card_drag_over');
      if (!tarjeta_arrastrada || tarjeta_arrastrada === tarjeta) return;

      const hijos = Array.from(grid_element.children);
      const idx_origen = hijos.indexOf(tarjeta_arrastrada);
      const idx_destino = hijos.indexOf(tarjeta);
      if (idx_origen < idx_destino) {
        grid_element.insertBefore(tarjeta_arrastrada, tarjeta.nextSibling);
      } else {
        grid_element.insertBefore(tarjeta_arrastrada, tarjeta);
      }
      guardar_orden_tarjetas(grid_element);
      redimensionar_graficas_cuadricula(grid_element);    });

    tarjeta.addEventListener('dragend', () => {
      tarjeta.setAttribute('draggable', 'false');
      tarjeta.classList.remove('card_dragging');
      grid_element.querySelectorAll('.card_drag_over').forEach(el => el.classList.remove('card_drag_over'));
      tarjeta_arrastrada = null;
    });
  });
}

/** Restaura el orden original 1–12 de todas las gráficas del dashboard. */
export function restablecer_orden_cuadricula(custom_grid = null) {
  const grid_element = custom_grid || document.querySelector('.precision_chart_grid');
  try { localStorage.removeItem(CHART_ORDER_STORAGE_KEY); } catch (err) {}
  if (grid_element) {
    aplicar_orden_tarjetas(grid_element, DEFAULT_CHART_CARD_ORDER);
    redimensionar_graficas_cuadricula(grid_element);
  }}
