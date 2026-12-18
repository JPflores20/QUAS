/**
 * En esta parte desarrollé: pROPIEDAD INTELECTUAL: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 */

/**
 * toast_notification.js
 * Sistema de notificaciones tipo toast
 * Aparecen en la esquina superior derecha y desaparecen automáticamente
 */

/** Duración por defecto de un toast en milisegundos */
const TOAST_DURATION_MS = 3500;

/**
 * Inicializa el contenedor de toasts en el DOM
 * Se llama una vez al cargar la aplicación
 */
export function initialize_toast_container() {
  if (document.getElementById('toast_container')) return;

  const toast_container_element = document.createElement('div');
  toast_container_element.id = 'toast_container';
  toast_container_element.className = 'toast_container';
  document.body.appendChild(toast_container_element);
}

/**
 * Muestra un toast de notificación
 * @param {string} message_text - Texto del mensaje
 * @param {string} [toast_type='info'] - Tipo: success, error, warning, info
 * @param {number} [duration_ms] - Duración en ms
 */
export function show_toast(message_text, toast_type = 'info', duration_ms = TOAST_DURATION_MS) {
  initialize_toast_container();

  const toast_container = document.getElementById('toast_container');
  const toast_element = document.createElement('div');
  toast_element.className = `toast toast_${toast_type}`;
  toast_element.textContent = message_text;

  toast_container.appendChild(toast_element);

  /* Remover el toast después de la duración */
  setTimeout(() => {
    toast_element.style.opacity = '0';
    toast_element.style.transform = 'translateX(100%)';
    toast_element.style.transition = 'all 0.3s ease';

    setTimeout(() => {
      if (toast_element.parentNode) {
        toast_element.parentNode.removeChild(toast_element);
      }
    }, 300);
  }, duration_ms);
}
