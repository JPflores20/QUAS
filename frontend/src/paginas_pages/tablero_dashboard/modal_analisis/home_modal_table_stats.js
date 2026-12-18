/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_table_stats.js
 * Tabla metrológica detallada de estadística descriptiva y capacidad ISO 7870-2.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { format_param_name } from '../home_data_extractor.js';

/**
 * Construye el HTML de la tabla de resumen estadístico y capacidad Six Sigma.
 * @param {Object} parametros - Parámetros estadísticos calculados
 * @returns {string} HTML de tabla metrológica
 */
export function build_stats_summary_table(parametros) {
  const stats = parametros.stats || {};
  const unit = parametros.unit || '°P';
  const param_name = format_param_name(parametros.parameter_key || 'extracto_aparente');
  const target = parametros.limits?.target ?? ((parametros.limits?.min + parametros.limits?.max) / 2);

  const metric_rows = [
    ['Muestras', 'N (Total de Lotes Analizados)', `${stats.sample_count || parametros.values?.length || 0}`, 'Lotes', 'Base estadística analizada', ''],
    ['Tendencia Central', 'Media Aritmética (x̄)', Number(stats.mean || 0).toFixed(4), unit, 'Centro de masa de la distribución', 'color: #0284C7;'],
    ['Tendencia Central', 'Mediana (Q2)', Number(stats.median || 0).toFixed(4), unit, 'Percentil 50 libre de atípicos', ''],
    ['Dispersión', 'Desviación Estándar Total (s)', Number(stats.std_dev || 0).toFixed(4), unit, 'Variabilidad global observada', 'color: #0284C7;'],
    ['Dispersión', 'Varianza Muestral (s²)', Number(stats.variance || 0).toFixed(5), `${unit}²`, 'Dispersión cuadrática promedio', ''],
    ['Dispersión', 'Rango Operativo (Max - Min)', Number(stats.range || 0).toFixed(4), unit, `Amplitud total [${Number(stats.min || 0).toFixed(4)} a ${Number(stats.max || 0).toFixed(4)}]`, ''],
    ['Forma', 'Coeficiente de Variación (CV)', `${Number(stats.cv || 0).toFixed(2)}%`, '% Relativo', Number(stats.cv || 0) < 10 ? 'Excelente homogeneidad (< 10%)' : 'Variabilidad moderada (≥ 10%)', ''],
    ['Forma', 'Asimetría (Skewness)', Number(stats.skewness || 0).toFixed(4), 'Adimensional', Math.abs(stats.skewness || 0) < 0.5 ? 'Distribución simétrica' : (stats.skewness > 0 ? 'Sesgo a la derecha' : 'Sesgo a la izquierda'), ''],
    ['Forma', 'Curtosis en Exceso', Number(stats.kurtosis || 0).toFixed(4), 'Adimensional', stats.kurtosis > 1 ? 'Leptocúrtica (colas pesadas/picos)' : 'Mesocúrtica / Platicúrtica', ''],
    ['Capacidad Corto Plazo', 'Cp (Potencial Corto Plazo)', Number(stats.cp || 0).toFixed(3), 'Índice', stats.cp >= 1.33 ? 'Alta capacidad intrínseca (tolerancia holgada)' : 'Capacidad marginal o ajustada', `color: ${stats.cp >= 1.33 ? '#10B981' : (stats.cp >= 1.0 ? '#0284C7' : '#EF4444')};`],
    ['Capacidad Corto Plazo', 'Cpk (Real Corto Plazo)', Number(stats.cpk || 0).toFixed(3), 'Índice', `<span class="table_status_badge ${stats.cpk >= 1.33 ? 'status_success' : (stats.cpk >= 1.0 ? 'status_muted' : 'status_danger')}">${stats.cpk >= 1.33 ? 'CAPAZ' : (stats.cpk >= 1.0 ? 'ADECUADO' : 'OBSERVACIÓN')}</span>`, `color: ${stats.cpk >= 1.33 ? '#10B981' : (stats.cpk >= 1.0 ? '#0284C7' : '#EF4444')};`],
    ['Desempeño Global', 'Pp (Desempeño Largo Plazo)', Number(stats.pp || 0).toFixed(3), 'Índice', 'Potencial considerando toda la variación temporal', ''],
    ['Desempeño Global', 'Ppk (Real Largo Plazo)', Number(stats.ppk || 0).toFixed(3), 'Índice', 'Desempeño efectivo general a largo plazo', ''],
    ['Taguchi', 'Cpm (Índice de Pérdida Taguchi)', Number(stats.cpm || 0).toFixed(3), 'Índice', `Penalización por distancia al objetivo (${target.toFixed(3)} ${unit})`, ''],
    ['Defectología', 'Nivel Sigma (Z)', `${Number(stats.z_bench || 0).toFixed(2)} σ`, 'Sigma', 'Capacidad de la curva normal estandarizada', ''],
    ['Defectología', 'Lotes Fuera de Tolerancia', `${stats.out_of_spec_count || 0} (${Number(stats.out_of_spec_percent || 0).toFixed(2)}%)`, 'Muestras', 'Lotes que transgredieron límites de especificación', `color: ${stats.out_of_spec_count > 0 ? '#EF4444' : '#10B981'};`]
  ];

  const rows_html = metric_rows.map(([category, metric, value_txt, unit_txt, interpretation, value_style]) => `
    <tr>
      <td><strong>${category}</strong></td>
      <td>${metric}</td>
      <td style="text-align: right; font-weight: 700; ${value_style}">${value_txt}</td>
      <td>${unit_txt}</td>
      <td>${interpretation}</td>
    </tr>
  `).join('');

  return `
    <div class="modal_table_scroll_container">
      <div style="margin-bottom: 1.25rem;">
        <h4 class="modal_table_title">📊 Resumen Estadístico Detallado — ${param_name}</h4>
        <span class="modal_table_sub">Métricas normativas ISO 7870-2 / Six Sigma Metrology aplicadas a los ${parametros.values?.length || 0} lotes del proceso.</span>
      </div>
      <table class="modal_data_table">
        <thead>
          <tr>
            <th>Categoría</th>
            <th>Métrica Metrológica</th>
            <th style="text-align: right;">Valor Calculado</th>
            <th>Unidad / Referencia</th>
            <th>Interpretación Metrológica</th>
          </tr>
        </thead>
        <tbody>${rows_html}</tbody>
      </table>
    </div>
  `;
}
