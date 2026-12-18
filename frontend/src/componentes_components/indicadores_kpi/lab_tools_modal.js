/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * lab_tools_modal.js
 * Modal de diagnóstico de Control Estadístico de Procesos (Reglas de Nelson / Western Electric)
 * Evaluado exclusivamente sobre los datos numéricos reales registrados en las muestras.
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { evaluate_nelson_rules } from '../../utilidades_utils/estadistica_spc/lab_tools.js';

/**
 * Abre el Modal de Diagnóstico Estadístico Avanzado de Western Electric / Nelson Rules
 * @param {Object} context - Parámetros estadísticos de la serie actual { values, mean, std_dev, limits, parameter_name }
 */
export function open_nelson_rules_modal(context = {}) {
  const existing = document.getElementById('quas_nelson_modal_backdrop');
  if (existing) existing.remove();

  const values = context.values || [];
  const mean = context.mean || 0;
  const std_dev = context.std_dev || 0;
  const limits = context.limits || {};
  const param_name = context.parameter_name || context.parameter_key || 'Extracto Aparente';

  const nelson_diag = evaluate_nelson_rules(values, mean, std_dev, limits);

  const modal_html = `
    <div class="quas_lab_modal_backdrop" id="quas_nelson_modal_backdrop">
      <div class="quas_lab_modal_card quas_nelson_modal_card">
        
        <!-- HEADER -->
        <div class="quas_lab_modal_header">
          <div class="header_title_group">
            <span class="modal_badge_tag">⚡ SPC AVANZADO · WESTERN ELECTRIC</span>
            <h2 class="quas_lab_modal_title">Diagnóstico de Control Estadístico: Reglas de Nelson</h2>
            <p class="quas_lab_modal_subtitle">Detección automática de causas especiales de variación, sesgos sistemáticos y tendencias en <strong>${param_name}</strong>.</p>
          </div>
          <button type="button" class="quas_lab_close_btn" id="btn_close_nelson_modal">✕</button>
        </div>

        <div class="quas_lab_modal_body">
          
          <!-- BANNER DE RESUMEN -->
          <div class="nelson_summary_banner ${nelson_diag.has_critical ? 'is_critical' : (nelson_diag.total_violations > 0 ? 'is_warning' : 'is_perfect')}">
            <div class="nelson_summary_icon">${nelson_diag.total_violations === 0 ? '✅' : (nelson_diag.has_critical ? '🚨' : '⚠️')}</div>
            <div class="nelson_summary_text">
              <strong class="nelson_summary_title">${nelson_diag.summary}</strong>
              <p class="nelson_summary_sub">
                Evaluación en tiempo real sobre ${values.length} muestras analizadas (Media μ = ${Number(mean).toFixed(3)}, Desv. Estándar σ = ${Number(std_dev).toFixed(3)}).
              </p>
            </div>
          </div>

          <!-- LISTA DE REGLAS DE CONTROL EVALUADAS -->
          <div class="nelson_rules_grid">
            
            <!-- REGLA 1 -->
            ${render_rule_card(
              1,
              'Regla 1: Punto fuera de límites de control (±3σ)',
              '1 punto individual más allá de 3 desviaciones estándar de la línea central o fuera de límites de especificación.',
              nelson_diag.rules.find(r => r.rule_id === 1)
            )}

            <!-- REGLA 2 -->
            ${render_rule_card(
              2,
              'Regla 2: Racha de 8 puntos consecutivos del mismo lado',
              '8 o más puntos seguidos arriba o abajo de la media central. Indica un sesgo sostenido (drift) en el proceso o instrumento.',
              nelson_diag.rules.find(r => r.rule_id === 2)
            )}

            <!-- REGLA 3 -->
            ${render_rule_card(
              3,
              'Regla 3: Tendencia de 6 puntos consecutivos en aumento o descenso',
              '6 o más puntos subiendo de forma continua o bajando sin interrupción. Refleja pérdida progresiva de calibración, ensuciamiento o deriva térmica.',
              nelson_diag.rules.find(r => r.rule_id === 3)
            )}

            <!-- REGLA 4 -->
            ${render_rule_card(
              4,
              'Regla 4: 14 puntos alternando arriba y abajo (Oscilación)',
              '14 puntos consecutivos zigzagueando. Sugiere sobreajuste por parte de los operadores o combinación de datos de dos orígenes distintos.',
              nelson_diag.rules.find(r => r.rule_id === 4)
            )}

            <!-- REGLA 5 -->
            ${render_rule_card(
              5,
              'Regla 5: 2 de 3 puntos en Zona A (> 2σ del mismo lado)',
              'Alerta temprana de advertencia estadística antes de que el lote cruce el umbral crítico de 3σ.',
              nelson_diag.rules.find(r => r.rule_id === 5)
            )}

          </div>

          <!-- GUÍA METROLÓGICA -->
          <div class="nelson_guide_footer">
            <span class="guide_icon">💡</span>
            <span>
              <strong>Control Estadístico de Procesos (SPC):</strong>
              Las reglas de Western Electric / Nelson evalúan directamente la serie de mediciones numéricas de las muestras registradas para advertir sobre variabilidad no aleatoria antes de que el producto salga de especificación.
            </span>
          </div>

        </div>

      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', modal_html);

  function render_rule_card(id, title, theoretical_def, violation) {
    const is_active = !!violation;
    const severity_class = is_active ? (violation.severity === 'critical' ? 'rule_critical' : 'rule_warning') : 'rule_clean';

    return `
      <div class="nelson_rule_card ${severity_class}">
        <div class="nelson_rule_header">
          <div class="nelson_rule_title_group">
            <span class="nelson_rule_badge ${is_active ? 'badge_active' : 'badge_clean'}">
              ${is_active ? '⚠️ PATRÓN DETECTADO' : '✅ BAJO CONTROL'}
            </span>
            <h4 class="nelson_rule_name">${title}</h4>
          </div>
          <span class="nelson_rule_status_icon">${is_active ? '⚡' : '🛡️'}</span>
        </div>

        <p class="nelson_rule_definition">${theoretical_def}</p>

        ${is_active ? `
          <div class="nelson_violation_details">
            <div class="violation_item">
              <strong>Diagnóstico:</strong> ${violation.description}
            </div>
            <div class="violation_item">
              <strong>Causa Raíz Probable:</strong> ${violation.root_cause}
            </div>
            <div class="violation_item corrective_box">
              <strong>Acción Sugerida:</strong> ${violation.corrective_action}
            </div>
          </div>
        ` : `
          <div class="nelson_clean_msg">
            Patrón aleatorio normal. Ninguna desviación detectada para esta regla.
          </div>
        `}
      </div>
    `;
  }

  // Cerrar modal
  const backdrop = document.getElementById('quas_nelson_modal_backdrop');
  document.getElementById('btn_close_nelson_modal')?.addEventListener('click', () => backdrop.remove());
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.remove();
  });
}
