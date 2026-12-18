/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * actions_panel_diagnostics.js
 * Diagnóstico operativo, comparaciones bivariables exclusivas por etapa
 * (Mostos, Fermentaciones, Reposos, Integrado) y sugerencias SPC del panel Vue.
 */

const PRESETS_POR_PROCESO = {
  mostos: [
    { param1: 'ph', param2: 'emo', label: 'pH vs EMO', text: '🧪 pH Mosto vs EMO (°P)', title: 'Balance de maceración y acidez del mosto frío' },
    { param1: 'emo', param2: 'color', label: 'EMO vs Color', text: '🌾 EMO (°P) vs Color (SRM)', title: 'Concentración de extracto original y color en cocimiento' },
    { param1: 'emo', param2: 'fr', label: 'EMO vs FR', text: '🎯 EMO (°P) vs FR (°P)', title: 'Extracto original frente a fermentabilidad rápida (FR)' },
    { param1: 'fr', param2: 'rdf', label: 'FR vs RDF', text: '⚡ FR (°P) vs RDF (%)', title: 'Fermentabilidad rápida contra atenuación esperada (RDF)' },
    { param1: 'ph', param2: 'color', label: 'pH vs Color', text: '🌈 pH Mosto vs Color (SRM)', title: 'Efecto del pH del mosto frío en la extracción de color' }
  ],
  fermentaciones: [
    { param1: 'extracto_aparente', param2: 'alcohol_volumen', label: 'Extracto vs Alcohol', text: '🍷 Extracto vs Alc. Vol (%v/v)', title: 'Estequiometría de Balling: consumo de azúcares vs producción de etanol' },
    { param1: 'extracto_aparente', param2: 'rdf', label: 'Extracto vs RDF', text: '⚡ Extracto vs Atenuación (RDF %)', title: 'Cinética fermentativa: extracto aparente vs atenuación real' },
    { param1: 'alcohol_volumen', param2: 'rdf', label: 'Alcohol vs RDF', text: '🎯 Alc. Vol (%v/v) vs RDF (%)', title: 'Rendimiento de levadura respecto a la atenuación alcanzada' },
    { param1: 'emo', param2: 'alcohol_volumen', label: 'EMO vs Alcohol', text: '📈 E.M.O. (°P) vs Alc. Vol (%v/v)', title: 'Balance de masa del mosto contra alcohol final' },
    { param1: 'extracto_aparente', param2: 'ph', label: 'Extracto vs pH', text: '🧪 Extracto vs pH (Acidificación)', title: 'Consumo de sustrato y descenso metabólico de pH' }
  ],
  reposos: [
    { param1: 'extracto_aparente', param2: 'extracto_real', label: 'EA vs ER', text: '🍺 Extracto Aparente vs Real (ER)', title: 'Consistencia entre extracto aparente y extracto real en maduración' },
    { param1: 'extracto_aparente', param2: 'alcohol_volumen', label: 'Extracto vs Alcohol', text: '🍷 Extracto vs Alc. Vol (%v/v)', title: 'Estabilidad alcohólica durante el reposo en tanque' },
    { param1: 'extracto_real', param2: 'rdf', label: 'ER vs RDF', text: '⚡ Extracto Real (ER) vs RDF (%)', title: 'Atenuación real consolidada al cierre de maduración' },
    { param1: 'color', param2: 'ph', label: 'Color vs pH', text: '🌈 Color (°ASBC) vs pH', title: 'Estabilidad coloidal y de color en etapa de reposos' },
    { param1: 'emo', param2: 'alcohol_volumen', label: 'EMO vs Alcohol', text: '📈 E.M.O. (°P) vs Alc. Vol (%v/v)', title: 'Relación extracto original contra alcohol en maduración' }
  ],
  integrado: [
    { param1: 'co2', param2: 'o2', label: 'CO2 vs O2', text: '🫧 CO2 (%v/v) vs Oxígeno (O2 ppb)', title: 'Control de carbonatación y captación de oxígeno disuelto en BBT' },
    { param1: 'turbiedad', param2: 'color', label: 'Turbiedad vs Color', text: '🌫️ Turbiedad (UH) vs Color (°ASBC)', title: 'Claridad de filtración y estabilidad óptica en cerveza terminada' },
    { param1: 'extracto_aparente', param2: 'alcohol_volumen', label: 'EA vs Alcohol', text: '🍷 Extracto vs Alc. Vol (%v/v)', title: 'Cumplimiento final de especificación en BBT / Gobierno' },
    { param1: 'ph', param2: 'o2', label: 'pH vs O2', text: '🧪 pH vs Oxígeno Disuelto (O2)', title: 'Estabilidad sensorial y frescura previa a envasado' },
    { param1: 'emo', param2: 'alcohol_volumen', label: 'EMO vs Alcohol', text: '📈 E.M.O. (°P) vs Alc. Vol (%v/v)', title: 'Balance final de dilución y contenido alcohólico en BBT' }
  ],
  Todos: [
    { param1: 'ph', param2: 'emo', label: 'pH vs EMO', text: '🧪 pH vs E.M.O. (°P)', title: 'Relación acidez vs extracto original a través del proceso' },
    { param1: 'emo', param2: 'color', label: 'EMO vs Color', text: '🌾 E.M.O. (°P) vs Color', title: 'Evolución de extracto original y color entre etapas' },
    { param1: 'emo', param2: 'rdf', label: 'EMO vs RDF', text: '⚡ E.M.O. (°P) vs RDF (%)', title: 'Atenuación real respecto al extracto original' },
    { param1: 'extracto_aparente', param2: 'alcohol_volumen', label: 'EA vs Alcohol', text: '🍷 Extracto vs Alc. Vol (%v/v)', title: 'Relación extracto aparente y alcohol en etapas fermentadas' }
  ]
};

const CONTEXTO_ETAPA = {
  mostos: {
    nombre: 'Mostos',
    foco_ok: 'Los cocimientos y llenados de TCC operan dentro de norma PTS. Mantener control estable en líneas L1–L4 y maceración.',
    foco_nelson: 'Auditar líneas de cocimiento (L1–L4), pH de maceración y variación entre coctos del mismo TCC.',
    foco_cpk: 'Revisar el centrado de pH Mosto Frío, EMO, Color SRM y FR entre cocimientos y líneas de producción.',
    foco_mod: 'Alterna entre "Por Tanque (Llenados)" y "Por Coctos" para aislar desviaciones en cocimientos específicos.',
    tip_etapa: 'Mostos: cambia entre Llenados TCC y Coctos, o abre Inspección y haz clic en "N coctos" para ver cada cocimiento.'
  },
  fermentaciones: {
    nombre: 'Fermentaciones',
    foco_ok: 'La cinética fermentativa mantiene alta consistencia fisicoquímica. Continuar el seguimiento de EA, pH, Alcohol y RDF por TCC.',
    foco_nelson: 'Auditar curvas de fermentación, temperatura de tanques TCC y desempeño de levadura entre turnos.',
    foco_cpk: 'Revisar el centrado de Extracto Aparente (EA), Alcohol y atenuación RDF en tanques TCC.',
    foco_mod: 'Usa el filtro de Tanques y la barra horizontal para comparar la evolución de fermentación por turno.',
    tip_etapa: 'Fermentaciones: cruza EA vs Alcohol o RDF para validar la cinética de Balling por tanque y turno.'
  },
  reposos: {
    nombre: 'Reposos',
    foco_ok: 'La etapa de maduración opera en estricto cumplimiento PTS. Conservar estabilidad de Extracto Real (ER), Color y Alcohol.',
    foco_nelson: 'Auditar tiempos de maduración, cambios de turno y estabilidad de Color / ER en tanques de reposo.',
    foco_cpk: 'Revisar dispersión de Extracto Real (ER), Extracto Aparente y Color entre marcas en maduración.',
    foco_mod: 'Audita tanques de reposo y verifica la estabilidad entre EA, ER y pH previo a filtración.',
    tip_etapa: 'Reposos: evalúa estabilidad de ER, Color y Alcohol antes de liberar tanques hacia filtración.'
  },
  integrado: {
    nombre: 'Integrado (BBT)',
    foco_ok: 'La cerveza terminada en BBT cumple especificaciones de liberación. Mantener control de CO2, O2 (ppb) y Turbiedad.',
    foco_nelson: 'Auditar filtración, carbonatación (CO2), captación de O2 en BBT y liberación SAP/envasado.',
    foco_cpk: 'Revisar ajuste de dilución (GOB), CO2, Oxígeno Disuelto (O2) y Turbiedad antes de liberar BBT.',
    foco_mod: 'Filtra por liberación SAP y revisa CO2, O2 y Turbiedad en tanques BBT antes de envasado.',
    tip_etapa: 'Integrado (BBT): controla CO2, O2 (ppb), Turbiedad y estatus SAP previo al envasado.'
  },
  Todos: {
    nombre: 'Todos los Procesos',
    foco_ok: 'El consolidado global de etapas mantiene consistencia fisicoquímica dentro de límites PTS.',
    foco_nelson: 'Auditar la transición entre Mostos, Fermentación, Reposos y BBT para ubicar el origen de rachas.',
    foco_cpk: 'Selecciona una etapa específica arriba para analizar capacidad Cpk con los límites exactos de cada área.',
    foco_mod: 'Cambia entre pestañas de proceso para revisar indicadores exclusivos y comparaciones de cada área.',
    tip_etapa: 'Vista global: selecciona Mostos, Fermentación, Reposos o Integrado para activar herramientas de esa etapa.'
  }
};

/** Devuelve las comparaciones bivariables válidas para el apartado activo. */
export function get_bivariate_presets_for_process(process_name = 'mostos') {
  const lista = PRESETS_POR_PROCESO[process_name] || PRESETS_POR_PROCESO.fermentaciones;
  return lista.map(p => ({ ...p, pair_key: resolve_active_vs_pair_key(p.param1, p.param2) }));
}

/** Devuelve el tip contextual de la etapa activa para la Guía de Navegación. */
export function get_process_guide_tip(process_name = 'mostos') {
  return (CONTEXTO_ETAPA[process_name] || CONTEXTO_ETAPA.mostos).tip_etapa;
}

/** Determina la clave canónica de par bivariable activo entre dos parámetros. */
export function resolve_active_vs_pair_key(param_uno = '', param_dos = '') {
  if (!param_uno || !param_dos || param_uno === param_dos) return '';
  return [param_uno, param_dos].sort().join('__');
}

/** Construye la insignia de estado de capacidad según Cpk. */
export function build_cpk_status_badge(cpk_value) {
  if (typeof cpk_value !== 'number' || isNaN(cpk_value)) return { icon: '📊', text: 'SPC', class: 'status_unknown' };
  if (cpk_value >= 1.33) return { icon: '✅', text: 'Capaz', class: 'status_capaz' };
  if (cpk_value >= 1.00) return { icon: '🔵', text: 'Adecuado', class: 'status_adecuado' };
  return { icon: '⚠️', text: 'En Observación', class: 'status_observacion' };
}

/** Evalúa el grado de consistencia estadística de la correlación lineal. */
export function build_correlation_degree_label(correlation_value) {
  const abs_corr = Math.abs(correlation_value || 0.85);
  if (abs_corr >= 0.7) return 'Alta Consistencia';
  if (abs_corr >= 0.4) return 'Consistencia Moderada';
  return 'Parámetros Independientes';
}

/** Genera la descripción interpretativa de la correlación activa. */
export function build_correlation_hint_text(is_comparing, correlation_value, param1_name, param2_name) {
  if (!is_comparing) return `Evaluación univariada de ${param1_name} lote por lote en cartas de control SPC`;
  if ((correlation_value || 0) > 0.5) return `Excelente covariación positiva entre ${param1_name} y ${param2_name}`;
  if ((correlation_value || 0) < -0.5) return `Correlación inversa consistente entre ${param1_name} y ${param2_name}`;
  return 'Comportamiento balanceado dentro de parámetros esperados';
}

/** Genera la sugerencia operativa inteligente adaptada a la etapa activa. */
export function build_smart_operational_advice({ cpk, formatted_cpk, out_of_spec_count, nelson_count, process_name = 'mostos' }) {
  const ctx = CONTEXTO_ETAPA[process_name] || CONTEXTO_ETAPA.mostos;
  if (cpk >= 1.33 && out_of_spec_count === 0 && nelson_count === 0) return ctx.foco_ok;
  if (nelson_count > 0) return `Se detectaron ${nelson_count} violaciones a las Reglas de Nelson en ${ctx.nombre}. ${ctx.foco_nelson}`;
  if (cpk < 1.0) return `Capacidad en observación en ${ctx.nombre} (Cpk: ${formatted_cpk}). ${ctx.foco_cpk}`;
  return `Variabilidad moderada en ${ctx.nombre}. ${ctx.foco_mod}`;
}
