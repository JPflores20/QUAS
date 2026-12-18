/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_table_groups.js
 * Tablas agrupadas de variabilidad por bloque de tanques y por turno operativo.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { format_param_name } from '../home_data_extractor.js';
import { agrupar_muestras_por_equipo } from '../../../utilidades_utils/graficas_charts/chart_equipment_groups.js';

/** Genera las filas HTML de resumen por cuartiles para un arreglo de grupos. */
function build_grouped_quartile_rows(groups_list, unit_label) {
  return groups_list.map(group_entry => {
    const sample_count = group_entry.data.length;
    if (sample_count === 0) {
      return `<tr><td class="font_semibold">${group_entry.label}</td><td class="text_center text_muted">0</td><td colspan="5" class="text_center text_muted">—</td></tr>`;
    }
    const sorted_vals = [...group_entry.data].sort((first_val, second_val) => first_val - second_val);
    const min_val = sorted_vals[0];
    const max_val = sorted_vals[sorted_vals.length - 1];
    const mean_val = sorted_vals.reduce((acc, current_val) => acc + current_val, 0) / sample_count;
    const median_val = sorted_vals[Math.floor(sample_count * 0.5)];
    const q1_val = sorted_vals[Math.floor(sample_count * 0.25)];
    const q3_val = sorted_vals[Math.floor(sample_count * 0.75)];

    return `
      <tr>
        <td class="font_semibold text_cyan">${group_entry.label}</td>
        <td class="text_center font_bold">${sample_count}</td>
        <td class="text_right font_bold text_primary">${median_val.toFixed(3)} ${unit_label}</td>
        <td class="text_right">${mean_val.toFixed(3)}</td>
        <td class="text_center">${q1_val.toFixed(3)} — ${q3_val.toFixed(3)}</td>
        <td class="text_right">${min_val.toFixed(3)}</td>
        <td class="text_right">${max_val.toFixed(3)}</td>
      </tr>
    `;
  }).join('');
}

/** Construye la tabla de variabilidad agrupada por bloque de tanques, TCC o BBT. */
export function build_equipment_box_table(parametros) {
  const proceso = parametros.proceso || 'fermentaciones';
  const tank_blocks = agrupar_muestras_por_equipo(parametros.raw_records || [], parametros.values || [], proceso);
  const titulos = { mostos: ['Tanque TCC', 'Grupos TCC'], reposos: ['Tanque de Reposo', 'Bloques de Reposo'], integrado: ['Tanque BBT', 'Bloques BBT'] };
  const [etiqueta_tipo, etiqueta_conteo] = titulos[proceso] || ['Bloque de Tanques', 'Bloques de Fermentación'];

  return `
    <div class="modal_table_scroll_container">
      <div class="modal_table_toolbar">
        <span class="modal_table_badge">🏭 Variabilidad por ${etiqueta_tipo}: <strong>${format_param_name(parametros.parameter_key)}</strong></span>
        <span class="modal_table_info">${tank_blocks.length} ${etiqueta_conteo}</span>
      </div>
      <table class="modal_data_table">
        <thead>
          <tr>
            <th>Bloque de Equipos</th>
            <th class="text_center">N° Muestras</th>
            <th class="text_right">Mediana (Q2)</th>
            <th class="text_right">Media (x̄)</th>
            <th class="text_center">Caja (Q1 — Q3)</th>
            <th class="text_right">Mínimo</th>
            <th class="text_right">Máximo</th>
          </tr>
        </thead>
        <tbody>${build_grouped_quartile_rows(tank_blocks, parametros.unit)}</tbody>
      </table>
    </div>
  `;
}

/** Construye la tabla de variabilidad agrupada por línea de producción (Mostos) o turno (T1-T3). */
export function build_responsible_shift_table(parametros) {
  const es_mostos = parametros.proceso === 'mostos';
  const groups = es_mostos
    ? [{ label: 'Línea 1', data: [] }, { label: 'Línea 2', data: [] }, { label: 'Línea 3', data: [] }, { label: 'Línea 4', data: [] }]
    : [{ label: 'Turno 1 (Matutino)', data: [] }, { label: 'Turno 2 (Vespertino)', data: [] }, { label: 'Turno 3 (Nocturno)', data: [] }];

  (parametros.raw_records || []).forEach((registro, sample_idx) => {
    const measured_val = parametros.values[sample_idx];
    if (typeof measured_val !== 'number' || isNaN(measured_val)) return;
    if (es_mostos) {
      const tokens = String((registro?.raw_record || registro)?.linea ?? '').match(/[1-4]/g) || [];
      tokens.forEach(t => groups[Number(t) - 1].data.push(measured_val));
    } else {
      const shift_num = parseInt(registro.turno, 10);
      if (shift_num >= 1 && shift_num <= 3) groups[shift_num - 1].data.push(measured_val);
    }
  });

  return `
    <div class="modal_table_scroll_container">
      <div class="modal_table_toolbar">
        <span class="modal_table_badge">${es_mostos ? '🏭 Variabilidad por Línea de Producción' : '⏱ Variabilidad por Turno Operativo'}: <strong>${format_param_name(parametros.parameter_key)}</strong></span>
        <span class="modal_table_info">${es_mostos ? '4 Líneas de Producción' : '3 Turnos de Laboratorio'}</span>
      </div>
      <table class="modal_data_table">
        <thead>
          <tr>
            <th>${es_mostos ? 'Línea de Producción' : 'Turno de Operación'}</th>
            <th class="text_center">N° Muestras</th>
            <th class="text_right">Mediana (Q2)</th>
            <th class="text_right">Media (x̄)</th>
            <th class="text_center">Caja (Q1 — Q3)</th>
            <th class="text_right">Mínimo</th>
            <th class="text_right">Máximo</th>
          </tr>
        </thead>
        <tbody>${build_grouped_quartile_rows(groups, parametros.unit)}</tbody>
      </table>
    </div>
  `;
}
