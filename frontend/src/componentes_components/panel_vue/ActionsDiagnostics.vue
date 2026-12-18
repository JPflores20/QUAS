<template>
  <div class="vue_diagnostics_container">
    <!-- Comparaciones Bivariables Rápidas con Sentido Cervecero (1 Clic) -->
    <div class="vue_comparison_presets_box">
      <div class="vue_comp_header">
        <span class="vue_comp_title">🔬 COMPARACIONES BIVARIABLES (1 CLIC)</span>
        <span class="vue_comp_sub" v-if="is_comparing">
          <strong>Activa:</strong> r = {{ formatted_correlation }} ({{ correlation_degree }}) — {{ correlation_hint }}
        </span>
        <span class="vue_comp_sub" v-else>
          Cruza pares con relación fisicoquímica causal para activar doble eje Y, correlación y regresión:
        </span>
      </div>
      <div class="vue_comp_buttons_row">
        <button
          v-for="preset in comparison_presets"
          :key="preset.pair_key"
          type="button"
          class="vue_comp_btn"
          :class="{ 'is_active_vs': active_vs_key === preset.pair_key }"
          @click="ejecutar_comparacion_rapida(preset.param1, preset.param2, preset.label)"
          :title="preset.title"
        >
          {{ preset.text }}
        </button>
        <button
          v-if="is_comparing"
          type="button"
          class="vue_comp_btn vue_comp_btn_reset"
          @click="restablecer_modo_univariado"
          title="Quitar comparación bivariable y volver al análisis univariado"
        >
          ↩️ Quitar VS
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
// En esta parte implementé la lógica dinámica por etapa del módulo ActionsDiagnostics.
/**
 * ActionsDiagnostics.vue
 * Subcomponente compacto de comparaciones bivariables cerveceras adaptadas por etapa.
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */
import { computed } from 'vue';
import { get_bivariate_presets_for_process } from './actions_panel_diagnostics.js';

const props_diag = defineProps({
  is_comparing: { type: Boolean, default: false },
  formatted_correlation: { type: String, default: '0.850' },
  correlation_degree: { type: String, default: '' },
  correlation_hint: { type: String, default: '' },
  active_vs_key: { type: String, default: '' },
  process_name: { type: String, default: 'mostos' }
});

const comparison_presets = computed(() => get_bivariate_presets_for_process(props_diag.process_name));

const emitir_evento_diagnostico = defineEmits([
  'apply-comparison',
  'reset-to-single'
]);

/**
 * Emite la selección de dos parámetros de proceso para análisis bivariable.
 * @param {string} parametro_primario
 * @param {string} parametro_secundario
 * @param {string} etiqueta_descriptiva
 */
function ejecutar_comparacion_rapida(parametro_primario, parametro_secundario, etiqueta_descriptiva) {
  emitir_evento_diagnostico('apply-comparison', {
    param1: parametro_primario,
    param2: parametro_secundario,
    label: etiqueta_descriptiva
  });
}

/** Emite la solicitud de restablecer al modo de análisis univariado. */
function restablecer_modo_univariado() {
  emitir_evento_diagnostico('reset-to-single');
}
</script>
