<template>
  <div class="vue_actions_panel" :class="{ 'dark_mode': is_dark_theme, 'is_compact_strip': is_collapsed_panel }">
    <!-- 1. BARRA SUPERIOR CON SUGERENCIA PERMANENTE ACTIVA -->
    <div class="vue_actions_header">
      <div class="vue_badge_wrap">
        <span class="vue_badge">💡 SUGERENCIAS Y GUÍA OPERATIVA</span>
        <span v-if="is_collapsed_panel" class="vue_compact_summary">
          <span class="summary_highlight" :class="cpk_status_badge.class">{{ cpk_status_badge.icon }} Cpk: {{ formatted_cpk }} ({{ cpk_status_badge.text }})</span>
          <span class="summary_divider">·</span>
          <span class="summary_conformity" :class="conformity_status_class">📊 {{ conformity_percentage }}% en Norma</span>
          <span class="summary_divider">·</span>
          <span v-if="nelsonCount > 0" class="summary_highlight summary_nelson_pill" @click.stop="activar_evento_nelson" title="Ver Reglas de Nelson">
            ⚡ {{ nelsonCount }} Nelson
          </span>
        </span>
      </div>

      <div class="vue_header_tools">
        <button
          type="button"
          class="vue_tool_btn"
          @click="alternar_colapso_panel"
          :title="is_collapsed_panel ? 'Expandir panel de sugerencias y comparaciones' : 'Contraer guía de navegación'"
        >
          {{ is_collapsed_panel ? '▼ Expandir Controles y Guía' : '▲ Contraer Controles' }}
        </button>
      </div>
    </div>

    <!-- BANNER DE SUGERENCIA DE CALIDAD (VISIBLE AL EXPANDIR) -->
    <div v-show="!is_collapsed_panel" class="vue_smart_advice vue_smart_advice_persistent">
      <span class="vue_advice_icon">⚡</span>
      <span class="vue_advice_text">
        <strong>Sugerencia de Calidad Operativa:</strong> {{ smart_operational_advice }}
      </span>
    </div>

    <!-- 2. CUERPO DESPLEGABLE COMPLETO SIN MÉTRICAS NI BANNERS DUPLICADOS -->
    <transition name="vue-slide">
      <div v-show="!is_collapsed_panel" class="vue_actions_body">
        <ActionsDiagnostics
          :is_comparing="is_comparing"
          :formatted_correlation="formatted_correlation"
          :correlation_degree="correlation_degree"
          :correlation_hint="correlation_hint"
          :active_vs_key="active_vs_key"
          :process_name="propiedades_panel.processName"
          @apply-comparison="aplicar_comparacion_rapida"
          @reset-to-single="restablecer_a_univariado"
        />
        <ActionsNavGuide
          :active_kpi_filter="activeKpiFilter"
          :process_name="propiedades_panel.processName"
          @filter-outliers="() => emitir_panel('filter-outliers')"
          @filter-all="() => emitir_panel('filter-all')"
          @reset-zoom="() => emitir_panel('reset-zoom')"
        />
      </div>
    </transition>
  </div>
</template>

<script setup>
// En esta parte implementé la lógica del módulo InteractiveActionsPanel.
/**
 * InteractiveActionsPanel.vue
 * Componente interactivo modular de acciones y sugerencias operativas en QUAS Lab.
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */
import { ref, computed, onMounted, onUnmounted } from 'vue';
import ActionsDiagnostics from './ActionsDiagnostics.vue';
import ActionsNavGuide from './ActionsNavGuide.vue';
import {
  resolve_active_vs_pair_key,
  build_cpk_status_badge,
  build_correlation_degree_label,
  build_correlation_hint_text,
  build_smart_operational_advice
} from './actions_panel_diagnostics.js';

const propiedades_panel = defineProps({
  cpk: { type: Number, default: 1.33 },
  cp: { type: Number, default: 1.45 },
  correlation: { type: Number, default: 0.85 },
  outOfSpecCount: { type: Number, default: 0 },
  totalSamples: { type: Number, default: 0 },
  param1Name: { type: String, default: 'Extracto Aparente' },
  param2Name: { type: String, default: 'Atenuación Real' },
  param1Key: { type: String, default: 'extracto_aparente' },
  param2Key: { type: String, default: '' },
  activeKpiFilter: { type: String, default: 'Todos' },
  nelsonCount: { type: Number, default: 0 },
  processName: { type: String, default: 'mostos' }
});

const emitir_panel = defineEmits([
  'filter-outliers', 'filter-all', 'reset-zoom', 'capture-report', 'apply-comparison', 'open-nelson'
]);

const is_collapsed_panel = ref(true);
const is_dark_theme = ref(false);

const verificar_tema_visual = () => {
  if (typeof document !== 'undefined') is_dark_theme.value = document.body.classList.contains('dark_mode_active');
};

let observador_tema_mutacion = null;
onMounted(() => {
  verificar_tema_visual();
  if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
    observador_tema_mutacion = new MutationObserver(() => verificar_tema_visual());
    observador_tema_mutacion.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
});
onUnmounted(() => { if (observador_tema_mutacion) observador_tema_mutacion.disconnect(); });

const alternar_colapso_panel = () => { is_collapsed_panel.value = !is_collapsed_panel.value; };
const is_comparing = computed(() => Boolean(propiedades_panel.param2Key && propiedades_panel.param1Key && propiedades_panel.param2Key !== propiedades_panel.param1Key));
const active_vs_key = computed(() => resolve_active_vs_pair_key(propiedades_panel.param1Key, propiedades_panel.param2Key));
const formatted_cpk = computed(() => (typeof propiedades_panel.cpk === 'number' && !isNaN(propiedades_panel.cpk) ? propiedades_panel.cpk.toFixed(3) : '—'));
const formatted_cp = computed(() => (typeof propiedades_panel.cp === 'number' && !isNaN(propiedades_panel.cp) ? propiedades_panel.cp.toFixed(3) : '—'));
const cpk_status_badge = computed(() => build_cpk_status_badge(propiedades_panel.cpk));
const formatted_correlation = computed(() => (typeof propiedades_panel.correlation === 'number' && !isNaN(propiedades_panel.correlation) ? propiedades_panel.correlation.toFixed(3) : '0.850'));
const correlation_degree = computed(() => build_correlation_degree_label(propiedades_panel.correlation));
const correlation_hint = computed(() => build_correlation_hint_text(is_comparing.value, propiedades_panel.correlation, propiedades_panel.param1Name, propiedades_panel.param2Name));
const conformity_percentage = computed(() => {
  const total = propiedades_panel.totalSamples || 0;
  if (total <= 0) return '100.0';
  return Math.max(0, Math.min(100, ((total - (propiedades_panel.outOfSpecCount || 0)) / total) * 100)).toFixed(2);
});
const conformity_status_class = computed(() => {
  const pct = Number(conformity_percentage.value);
  if (isNaN(pct) || pct >= 95) return 'status_capaz';
  if (pct >= 85) return 'status_adecuado';
  return 'status_observacion';
});
const smart_operational_advice = computed(() => build_smart_operational_advice({
  cpk: propiedades_panel.cpk,
  formatted_cpk: formatted_cpk.value,
  out_of_spec_count: propiedades_panel.outOfSpecCount || 0,
  nelson_count: propiedades_panel.nelsonCount || 0,
  process_name: propiedades_panel.processName || 'mostos'
}));

const restablecer_a_univariado = () => {
  aplicar_comparacion_rapida({ param1: propiedades_panel.param1Key || 'extracto_aparente', param2: null, label: 'Univariado' });
};
const activar_evento_nelson = () => {
  emitir_panel('open-nelson');
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('quas_open_nelson'));
};
const aplicar_comparacion_rapida = (datos_comparacion) => {
  emitir_panel('apply-comparison', datos_comparacion);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('quas_apply_comparison', { detail: datos_comparacion }));
  }
};
</script>

<style src="../../estilos_styles/interactive_actions_panel.css"></style>
