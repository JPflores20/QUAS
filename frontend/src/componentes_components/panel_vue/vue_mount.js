/**
 * En esta parte desarrollé: vue_mount.js
 * Módulo de integración de Vue 3 para paneles reactivos de alta interactividad en QUAS Lab
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { createApp, reactive, h } from 'vue';
import InteractiveActionsPanel from './InteractiveActionsPanel.vue';

let vue_app_instance = null;
let vue_reactive_state = null;
let vue_mounted_container = null;

/**
 * Monta o actualiza el componente Vue 3 de Acciones y Sugerencias Operativas
 * @param {HTMLElement} container_el 
 * @param {Object} data 
 * @param {Object} callbacks 
 */
export function mount_vue_actions_panel(container_el, data = {}, callbacks = {}) {
  if (!container_el) return null;

  const sanitize_data = {
    cpk: data.cpk !== undefined ? Number(data.cpk) : 1.33,
    cp: data.cp !== undefined ? Number(data.cp) : 1.45,
    correlation: data.correlation !== undefined ? Number(data.correlation) : 0.85,
    outOfSpecCount: data.outOfSpecCount !== undefined ? Number(data.outOfSpecCount) : 0,
    totalSamples: data.totalSamples !== undefined ? Number(data.totalSamples) : 0,
    param1Name: data.param1Name || 'Extracto Aparente',
    param2Name: data.param2Name || 'Atenuación Real',
    param1Key: data.param1Key || 'extracto_aparente',
    param2Key: data.param2Key || '',
    activeKpiFilter: data.activeKpiFilter || 'Todos',
    nelsonCount: data.nelsonCount !== undefined ? Number(data.nelsonCount) : 0,
    processName: data.processName || 'mostos'
  };

  if (vue_app_instance && vue_reactive_state && vue_mounted_container === container_el && container_el.childElementCount > 0) {
    Object.assign(vue_reactive_state, sanitize_data);
    return vue_app_instance;
  }

  unmount_vue_actions_panel();

  vue_reactive_state = reactive({ ...sanitize_data });

  const app = createApp({
    render() {
      return h(InteractiveActionsPanel, {
        ...vue_reactive_state,
        onFilterOutliers: () => callbacks.onFilterOutliers?.(),
        onFilterAll: () => callbacks.onFilterAll?.(),
        onResetZoom: () => callbacks.onResetZoom?.(),
        onCaptureReport: () => callbacks.onCaptureReport?.(),
        onOpenNelson: () => callbacks.onOpenNelson?.()
      });
    }
  });

  app.provide('onFilterOutliers', () => callbacks.onFilterOutliers?.());
  app.provide('onFilterAll', () => callbacks.onFilterAll?.());
  app.provide('onResetZoom', () => callbacks.onResetZoom?.());
  app.provide('onCaptureReport', () => callbacks.onCaptureReport?.());
  app.provide('onOpenNelson', () => callbacks.onOpenNelson?.());

  app.mount(container_el);

  if (callbacks.onFilterOutliers) container_el.addEventListener('filter-outliers', callbacks.onFilterOutliers);
  if (callbacks.onFilterAll) container_el.addEventListener('filter-all', callbacks.onFilterAll);
  if (callbacks.onResetZoom) container_el.addEventListener('reset-zoom', callbacks.onResetZoom);
  if (callbacks.onCaptureReport) container_el.addEventListener('capture-report', callbacks.onCaptureReport);
  if (callbacks.onOpenNelson) container_el.addEventListener('open-nelson', callbacks.onOpenNelson);

  vue_app_instance = app;
  vue_mounted_container = container_el;
  return app;
}

/**
 * Desmonta la aplicación Vue limpiamente
 */
export function unmount_vue_actions_panel() {
  if (vue_app_instance) {
    try {
      vue_app_instance.unmount();
    } catch (e) {}
    vue_app_instance = null;
    vue_reactive_state = null;
    vue_mounted_container = null;
  }
}
