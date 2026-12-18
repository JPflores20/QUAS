/**
 * En esta parte desarrollé: pROPIEDAD INTELECTUAL: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 */

/**
 * loading_spinner.js
 * Componente moderno de retroalimentación de carga (Spinner y Top Progress Bar)
 * Diseñado con los colores Azul Rey y Oro/Amarillo y animaciones suaves
 */

/**
 * Muestra el spinner de carga global con mensaje descriptivo
 * @param {string} [loading_message='Cargando información...']
 */
export function show_loading_spinner(loading_message = 'Cargando información...') {
  hide_loading_spinner();

  const spinner_html = `
    <div class="spinner_overlay" id="global_spinner">
      <div class="spinner_card">
        <div class="spinner_dual_ring"></div>
        <p class="spinner_text">${loading_message}</p>
        <span class="spinner_subtext">Por favor espere un momento</span>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', spinner_html);
}

/**
 * Oculta el spinner de carga global
 */
export function hide_loading_spinner() {
  const existing_spinner = document.getElementById('global_spinner');
  if (existing_spinner) {
    existing_spinner.classList.add('spinner_fade_out');
    setTimeout(() => existing_spinner.remove(), 250);
  }
}

/**
 * Muestra una barra de carga superior elegante al cambiar de pestañas
 */
export function start_top_progress() {
  let progress_bar = document.getElementById('top_progress_bar');
  if (!progress_bar) {
    progress_bar = document.createElement('div');
    progress_bar.id = 'top_progress_bar';
    progress_bar.className = 'top_progress_bar';
    document.body.appendChild(progress_bar);
  }
  progress_bar.style.width = '35%';
  progress_bar.style.opacity = '1';

  setTimeout(() => {
    if (progress_bar) progress_bar.style.width = '75%';
  }, 100);
}

/**
 * Completa y desvanece la barra de progreso superior
 */
export function complete_top_progress() {
  const progress_bar = document.getElementById('top_progress_bar');
  if (progress_bar) {
    progress_bar.style.width = '100%';
    setTimeout(() => {
      progress_bar.style.opacity = '0';
      setTimeout(() => progress_bar.remove(), 250);
    }, 150);
  }
}
