<template>
  <div class="vue_nav_guide_container">
    <!-- Botones de Acción Rápida (sin duplicar Reglas Nelson ni sugerencia superior) -->
    <div class="vue_quick_actions_bar">
      <span class="vue_qa_title">Atajos Rápidos:</span>

      <button
        type="button"
        class="vue_act_btn vue_act_filter"
        :class="{ 'active': active_kpi_filter === 'Fuera_Especificacion' }"
        @click="alternar_filtro_fuera_rango"
        title="Alternar vista entre todos los lotes y solo lotes fuera de especificación"
      >
        {{ active_kpi_filter === 'Fuera_Especificacion' ? '✓ Solo Fuera de Rango (Ver Todos)' : '🎯 Solo Fuera de Rango' }}
      </button>

      <button
        type="button"
        class="vue_act_btn"
        @click="emitir_restablecer_zoom"
      >
        ↺ Restablecer Zoom Global
      </button>

      <button
        type="button"
        class="vue_act_btn vue_act_vs_jump"
        @click="desplazar_hacia_comparaciones"
        title="Ir a las gráficas de comparación bivariable (Regresión y Dispersión)"
      >
        🔬 Ir a Gráficas Bivariables (VS)
      </button>

      <button
        type="button"
        class="vue_act_btn"
        :class="{ 'active': mostrar_guia_gestos }"
        @click="mostrar_guia_gestos = !mostrar_guia_gestos"
        title="Mostrar u ocultar instrucciones de zoom y navegación en gráficas"
      >
        {{ mostrar_guia_gestos ? '▲ Ocultar Guía de Gestos' : '🧭 Guía de Gestos' }}
      </button>
    </div>

    <!-- Guía de Navegación bajo demanda (oculta por defecto para evitar saturación visual) -->
    <div v-if="mostrar_guia_gestos" class="vue_gestures_guide_box">
      <div class="vue_gestures_grid">
        <div class="vue_gesture_item">
          <span class="vue_gesture_icon">🖱️</span>
          <div class="vue_gesture_text">
            <strong>Doble Clic</strong>
            <small>Restablece la escala original de la gráfica.</small>
          </div>
        </div>
        <div class="vue_gesture_item">
          <span class="vue_gesture_icon">🔍</span>
          <div class="vue_gesture_text">
            <strong>Rueda del Ratón</strong>
            <small>Acercar o alejar para inspeccionar lote por lote.</small>
          </div>
        </div>
        <div class="vue_gesture_item">
          <span class="vue_gesture_icon">🖐️</span>
          <div class="vue_gesture_text">
            <strong>Clic y Arrastrar</strong>
            <small>Desplaza horizontalmente la ventana de muestras.</small>
          </div>
        </div>
        <div class="vue_gesture_item">
          <span class="vue_gesture_icon">↔️</span>
          <div class="vue_gesture_text">
            <strong>Barra Inferior</strong>
            <small>Recorre lotes con ventanas rápidas (12, 25, 50, 100).</small>
          </div>
        </div>
        <div class="vue_gesture_item">
          <span class="vue_gesture_icon">⛶</span>
          <div class="vue_gesture_text">
            <strong>Pantalla Completa</strong>
            <small>Abre gráfica ampliada, tabla detallada e inspector.</small>
          </div>
        </div>
        <div class="vue_gesture_item">
          <span class="vue_gesture_icon">🎯</span>
          <div class="vue_gesture_text">
            <strong>Enfoque del Apartado</strong>
            <small>{{ tip_etapa_actual }}</small>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
// En esta parte implementé la lógica del módulo ActionsNavGuide.
/**
 * ActionsNavGuide.vue
 * Barra de atajos rápidos sin duplicados y guía de gestos colapsable bajo demanda.
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */
import { ref, computed } from 'vue';
import { get_process_guide_tip } from './actions_panel_diagnostics.js';

const propiedades_navegacion = defineProps({
  active_kpi_filter: { type: String, default: 'Todos' },
  process_name: { type: String, default: 'mostos' }
});

const tip_etapa_actual = computed(() => get_process_guide_tip(propiedades_navegacion.process_name));

const emitir_evento_navegacion = defineEmits([
  'filter-outliers',
  'filter-all',
  'reset-zoom',
  'scroll-to-comparisons'
]);

const mostrar_guia_gestos = ref(false);

function alternar_filtro_fuera_rango() {
  if (propiedades_navegacion.active_kpi_filter === 'Fuera_Especificacion') {
    emitir_evento_navegacion('filter-all');
  } else {
    emitir_evento_navegacion('filter-outliers');
  }
}

function emitir_restablecer_zoom() {
  emitir_evento_navegacion('reset-zoom');
}

/** Desplaza la vista suavemente hasta la sección de gráficas bivariables. */
function desplazar_hacia_comparaciones() {
  const elemento_destino = document.getElementById('card_regression') || document.getElementById('card_trend');
  if (elemento_destino) {
    elemento_destino.scrollIntoView({ behavior: 'smooth', block: 'center' });
    elemento_destino.classList.add('card_highlight_pulse');
    setTimeout(() => {
      elemento_destino.classList.remove('card_highlight_pulse');
    }, 2800);
  }
  emitir_evento_navegacion('scroll-to-comparisons');
}
</script>
