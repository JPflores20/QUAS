/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * correlation_matrix.js
 * Matriz de Correlaciones Pearson Multivariable de Alta Precisión
 * Con mapa de calor institucional, valores a 4 decimales y niveles de significancia estadística.
 * 
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { compute_pearson_pairs, get_heatmap_color } from './correlation_helpers.js';
import { sanitizar_valor_fisico_parametro } from '../especificaciones_pts/value_sanitizer.js';

export { compute_pearson_pairs as _compute_pearson_pairs, get_heatmap_color as _get_heatmap_color };

/**
 * Renderiza la matriz de correlaciones en el contenedor especificado
 * @param {HTMLElement} contenedor_elemento - Elemento HTML contenedor
 * @param {Array<string>} claves_parametros - Claves de variables seleccionadas
 * @param {Array<Object>} registros_muestras - Datos reales analíticos
 */
export function render_correlation_matrix(contenedor_elemento, claves_parametros, registros_muestras) {
  const mapa_etiquetas = {
    extracto_aparente: 'Extr. Aparente',
    extracto_real: 'Extr. Real',
    ph: 'pH',
    color: 'Color',
    alcohol_volumen: 'Alc. Vol (%v/v)',
    alcohol_peso: 'Alc. Peso (%p/p)',
    emo: 'E.M.O (°P)',
    sg: 'SG (Grav. Esp.)',
    fr: 'FR (°P)',
    rdf: 'RDF (%)',
    co2: 'CO2 (%v/v)',
    turbiedad: 'Turbiedad',
    o2: 'O2 (ppb)'
  };

  const claves_seleccionadas = (claves_parametros && claves_parametros.length > 0)
    ? claves_parametros.slice(0, 6)
    : ['extracto_aparente', 'ph', 'color', 'alcohol_volumen', 'emo'];

  const extraer_valor_campo = (registro_fila, clave_campo) => {
    if (!registro_fila) return null;
    const raw = registro_fila.raw_record || registro_fila;
    let valor_campo;
    if (clave_campo === 'extracto_aparente') valor_campo = raw.ea ?? raw.ea_gob ?? raw.ea_proy ?? raw.extracto_aparente ?? raw.e_a;
    else if (clave_campo === 'ph') valor_campo = raw.ph ?? raw.ph_gob;
    else if (clave_campo === 'color') valor_campo = raw.color ?? raw.color_gob ?? raw.col_proy ?? raw.ebc;
    else if (clave_campo === 'alcohol_volumen') valor_campo = raw.av ?? raw.av_gob ?? raw.av_proy ?? raw.alcohol_volumen ?? raw.alcohol_vol;
    else if (clave_campo === 'alcohol_peso') valor_campo = raw.aw ?? raw.ap ?? raw.ap_gob ?? raw.alcohol_peso;
    else if (clave_campo === 'emo') valor_campo = raw.emo ?? raw.emo_gob ?? raw.emo_dil ?? raw.e_m_o;
    else if (clave_campo === 'rdf') valor_campo = raw.rdf;
    else if (clave_campo === 'extracto_real') valor_campo = raw.er ?? raw.extracto_real;
    else valor_campo = raw[clave_campo];

    const numero_convertido = Number(valor_campo);
    if (isNaN(numero_convertido) || valor_campo === null || valor_campo === undefined || valor_campo === '') return null;
    return sanitizar_valor_fisico_parametro(clave_campo, numero_convertido);
  };

  const muestras_muestreo = (registros_muestras && registros_muestras.length > 1500)
    ? (() => {
        const paso_stride = registros_muestras.length / 1500;
        const resultado_stride = [];
        for (let indice = 0; indice < 1500; indice++) resultado_stride.push(registros_muestras[Math.floor(indice * paso_stride)]);
        return resultado_stride;
      })()
    : (registros_muestras || []);

  const columnas_extraidas = {};
  claves_seleccionadas.forEach(clave => { columnas_extraidas[clave] = []; });
  for (let indice_fila = 0; indice_fila < muestras_muestreo.length; indice_fila++) {
    const fila = muestras_muestreo[indice_fila];
    for (let indice_col = 0; indice_col < claves_seleccionadas.length; indice_col++) {
      const clave = claves_seleccionadas[indice_col];
      columnas_extraidas[clave].push(extraer_valor_campo(fila, clave));
    }
  }

  const cache_coeficientes_r = {};
  const cache_significancia_p = {};

  let codigo_html_matriz = `
    <div class="correlation_matrix_wrapper">
      <div class="matrix_table_scroll">
        <table class="matrix_table">
          <thead>
            <tr>
              <th class="matrix_th_header">Variables</th>
              ${claves_seleccionadas.map(clave => `<th>${mapa_etiquetas[clave] || clave}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
  `;

  claves_seleccionadas.forEach((clave_fila, indice_fila) => {
    codigo_html_matriz += `<tr><td class="matrix_row_label">${mapa_etiquetas[clave_fila] || clave_fila}</td>`;

    claves_seleccionadas.forEach((clave_columna, indice_columna) => {
      let coeficiente_r = 1.0;
      let asterisco_significancia = '';

      if (indice_fila === indice_columna) {
        coeficiente_r = 1.0;
        asterisco_significancia = '';
      } else {
        const clave_par = indice_fila < indice_columna ? `${indice_fila}_${indice_columna}` : `${indice_columna}_${indice_fila}`;
        if (cache_coeficientes_r[clave_par] !== undefined) {
          coeficiente_r = cache_coeficientes_r[clave_par];
          asterisco_significancia = cache_significancia_p[clave_par] || '';
        } else {
          const valores_columna_x = columnas_extraidas[clave_fila] || [];
          const valores_columna_y = columnas_extraidas[clave_columna] || [];
          const pares_emparejados = [];
          for (let idx = 0; idx < valores_columna_x.length; idx++) {
            const val_x = valores_columna_x[idx];
            const val_y = valores_columna_y[idx];
            if (val_x !== null && val_y !== null) pares_emparejados.push({ x: val_x, y: val_y });
          }

          if (pares_emparejados.length >= 3) {
            coeficiente_r = compute_pearson_pairs(pares_emparejados);
            const total_n = pares_emparejados.length;
            const t_calculado = Math.abs(coeficiente_r) * Math.sqrt((total_n - 2) / Math.max(0.0001, 1 - coeficiente_r * coeficiente_r));
            if (t_calculado > 2.8) asterisco_significancia = '**';
            else if (t_calculado > 2.0) asterisco_significancia = '*';
          } else {
            coeficiente_r = 0.0000;
          }
          cache_coeficientes_r[clave_par] = coeficiente_r;
          cache_significancia_p[clave_par] = asterisco_significancia;
        }
      }

      const modo_oscuro_activo = typeof document !== 'undefined' && document.body.classList.contains('dark_mode_active');
      const fondo_celda = get_heatmap_color(coeficiente_r, modo_oscuro_activo);
      const color_texto = modo_oscuro_activo
        ? (Math.abs(coeficiente_r) > 0.4 ? '#FFFFFF' : '#E2E8F0')
        : (Math.abs(coeficiente_r) > 0.45 ? '#FFFFFF' : '#0F172A');
      const texto_titulo = `r = ${coeficiente_r.toFixed(4)}${asterisco_significancia ? ` (p < 0.05)` : ''}`;

      codigo_html_matriz += `
        <td style="background-color: ${fondo_celda}; color: ${color_texto}; font-weight: 700;" class="matrix_cell" title="${texto_titulo}">
          ${coeficiente_r.toFixed(4)}${asterisco_significancia ? `<sup style="font-size:0.6rem;">${asterisco_significancia}</sup>` : ''}
        </td>
      `;
    });

    codigo_html_matriz += '</tr>';
  });

  codigo_html_matriz += `
          </tbody>
        </table>
      </div>
      <div class="matrix_legend_bar">
        <span>-1.00 (Inversa)</span>
        <div class="matrix_gradient_strip"></div>
        <span>0.00</span>
        <div class="matrix_gradient_strip_right"></div>
        <span>+1.00 (Directa)</span>
      </div>
    </div>
  `;

  contenedor_elemento.innerHTML = codigo_html_matriz;
}
