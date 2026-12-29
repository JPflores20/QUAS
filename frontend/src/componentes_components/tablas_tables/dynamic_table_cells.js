/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 *
 * dynamic_table_cells.js
 * Renderizador de celdas individuales para tablas analíticas cerveceras con
 * semáforos de alto contraste (#00A85E / #FFC000 / #C00000) y prioridad de encabezados.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { format_number, format_turno } from '../../utilidades_utils/nucleo_core/formatters.js';
import { parsear_numero_seguro } from '../../utilidades_utils/nucleo_core/numeric_parser.js';
import {
  evaluate_value_semaphorization,
  normalize_brand_key,
  build_spec_from_header_limits,
  map_column_to_spec_key,
  get_brand_specifications_master
} from '../../utilidades_utils/especificaciones_pts/quality_semaphorization.js';

const REPOSO_ER = { min: 4.2, target: 6.7, max: 7.5, yellow_min_inf: 3.8, yellow_max_inf: 4.19, yellow_min_sup: 7.51, yellow_max_sup: 7.9, red_min: 3.79, red_max: 7.91, has_5_val: true, unit: '°P' };
const BADGE_OK_STYLE = 'background: rgba(16, 185, 129, 0.15); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.3); font-weight: 600;';
const BADGE_NO_STYLE = 'background: rgba(239, 68, 68, 0.15); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3); font-weight: 600;';

export function escapar_caracteres_html(texto_original) {
  if (texto_original === null || texto_original === undefined) return '';
  return String(texto_original)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function resolver_especificacion_celda(registro_fila, clave_campo, etiqueta_col, especificacion_marca, especificacion_gobierno, cache_limites_libro) {
  const k = (clave_campo || '').toLowerCase();
  const l = (etiqueta_col || '').toLowerCase();
  if (l === 'ebc(%)' || l === 'ebc (%)' || l.includes('ebc(%)')) return null;

  const specs_gob = especificacion_gobierno || especificacion_marca;
  let objetivo = null;

  if (k === 'emo_dil' || l.includes('emo dil')) objetivo = specs_gob?.emo;
  else if (k === 'ea_gob' || k === 'ea_proy' || l.includes('ea gob') || l.includes('ea proy')) objetivo = specs_gob?.extracto_aparente;
  else if (k === 'ph_gob' || l.includes('ph gob')) objetivo = specs_gob?.ph;
  else if (k === 'color_gob' || k === 'col_proy' || l.includes('color gob') || l.includes('col proy')) objetivo = specs_gob?.color;
  else if (k === 'ap_gob' || l.includes('ap gob')) objetivo = specs_gob?.alcohol_peso;
  else if (k === 'av_gob' || k === 'av_proy' || l.includes('av gob') || l.includes('av proy') || (l === 'a/v' && (registro_fila.col_proy !== undefined || registro_fila.ea_proy !== undefined))) objetivo = specs_gob?.alcohol_volumen;
  else if (especificacion_marca) {
    if (especificacion_marca[clave_campo]) objetivo = especificacion_marca[clave_campo];
    else if (k === 'er' || l === 'er' || k.includes('extracto_real') || l.includes('extracto real')) objetivo = especificacion_marca.er || especificacion_marca.extracto_real || REPOSO_ER;
    else if (k === 'p_fin_fer' || l.includes('fin fer')) {
      objetivo = get_brand_specifications_master(registro_fila.marca || registro_fila.categoria || 'CORONA', 'fermentaciones')?.extracto_aparente || null;
    } else if (k === 'ph_tcc') objetivo = especificacion_marca.ph;
    else if (k === 'emo_tcc') objetivo = especificacion_marca.emo;
    else if (k === 'color_tcc') objetivo = especificacion_marca.color;
    else if (k === 'ebc' || l === 'ebc' || k === 'color_ebc_pts' || l.includes('color (ebc')) {
      const col_sp = especificacion_marca.ebc || especificacion_marca.color;
      if (col_sp && !especificacion_marca.ebc) {
        const c197 = (v) => (v != null && v > -900000 ? Number((v * 1.97).toFixed(2)) : v);
        objetivo = { ...col_sp, min: c197(col_sp.min), target: c197(col_sp.target), max: c197(col_sp.max), yellow_min_inf: c197(col_sp.yellow_min_inf), yellow_max_inf: c197(col_sp.yellow_max_inf), yellow_min_sup: c197(col_sp.yellow_min_sup), yellow_max_sup: c197(col_sp.yellow_max_sup), red_min: c197(col_sp.red_min), red_max: c197(col_sp.red_max), unit: 'EBC' };
      } else {
        objetivo = col_sp;
      }
    } else if (k === 'ea' || l.startsWith('ea') || l.includes('e.a.') || (k.includes('extracto') && !k.includes('real'))) objetivo = especificacion_marca.extracto_aparente;
    else if (k === 'ph' || (l.startsWith('ph') && !/(cocedor|premacer|macerador|riego|tacas|helada|primer|olla|tcc)/.test(l))) objetivo = especificacion_marca.ph;
    else if (k === 'color' || (l.startsWith('color') && !l.includes('ebc') && !l.includes('tcc'))) objetivo = especificacion_marca.color;
    else if ((k === 'ap' || l.includes('alcohol peso') || l.includes('% peso') || l.includes(' ap(')) && !k.includes('sap') && !l.includes('sap')) objetivo = especificacion_marca.alcohol_peso;
    else if (k === 'av' || l.includes('alcohol (% v/v)') || l.includes('% v/v') || l === 'a/v') objetivo = especificacion_marca.alcohol_volumen;
    else if (k === 'fr' || l === 'fr') objetivo = especificacion_marca.fr;
    else if (k === 'emo' || l.startsWith('emo') || l.includes('e.m.o')) objetivo = especificacion_marca.emo;
    else if (k.includes('amargo') || l.includes('amargo') || k.includes('ibu') || l.includes('ibu')) objetivo = especificacion_marca.amargo;
    else if (k.includes('rdf') || l.includes('rdf') || k.includes('grf') || l.includes('grf')) objetivo = especificacion_marca.rdf;
    else if (k.includes('co2') || l.includes('co2')) objetivo = especificacion_marca.co2;
    else if (k.includes('turb') || l.includes('turb') || k.includes('uh') || l.includes('uh')) objetivo = especificacion_marca.turbidez || especificacion_marca.turbiedad;
    else if (k === 'o2' || l.includes('oxigeno') || l.includes('oxígeno') || l.includes('o2')) objetivo = especificacion_marca.o2 || especificacion_marca.oxigeno || especificacion_marca.aire;
    else if (k === 'aire' || l.includes('aire')) objetivo = especificacion_marca.aire;
  }

  // Prioridad Módulo 3: (1) límites explícitos en encabezado de la columna, (2) herencia desde hojas Monomarca del libro
  const spec_key = map_column_to_spec_key(clave_campo, etiqueta_col);
  if (spec_key) {
    const hdr_override = build_spec_from_header_limits(etiqueta_col, spec_key, objetivo);
    if (hdr_override) return hdr_override;

    if (cache_limites_libro) {
      const marca_norm = normalize_brand_key(registro_fila.marca || registro_fila.categoria || '');
      const inherited = cache_limites_libro[`${marca_norm}|${spec_key}`];
      if (inherited) return inherited;
    }
  }
  return objetivo;
}

export function renderizar_celda_tabla(registro_fila, columna_definicion, especificacion_marca, especificacion_gobierno = null, cache_limites_libro = null) {
  const clave_campo = columna_definicion.key;
  const valor_campo = registro_fila[clave_campo];
  const clave_minusculas = (clave_campo || '').toLowerCase();
  const etiqueta_minusculas = (columna_definicion.label || '').toLowerCase();

  // 1. Fechas (preservando formato nativo de la hoja: 6-Feb, 11-Nov o YYYY-MM-DD) y turnos
  if (clave_minusculas.includes('fecha') || etiqueta_minusculas.includes('fecha')) return `<td class="font_medium">${escapar_caracteres_html(valor_campo || '—')}</td>`;
  if (clave_minusculas === 'turno' || clave_minusculas.endsWith('_turno') || etiqueta_minusculas === 'turno' || etiqueta_minusculas === 't') return `<td><span class="tank_badge">${escapar_caracteres_html(format_turno(valor_campo))}</span></td>`;

  // 2. Tanques / TCC / BBT / Cocto / Línea / Supervisores / Operadores
  if (clave_minusculas.includes('tanque') || clave_minusculas.includes('tcc') || clave_minusculas.includes('bbt') || etiqueta_minusculas.includes('tanque') || etiqueta_minusculas.includes('tcc') || etiqueta_minusculas.includes('bbt')) {
    return valor_campo ? `<td><span class="tank_badge font_medium">${escapar_caracteres_html(valor_campo)}</span></td>` : `<td class="text_muted">—</td>`;
  }
  if (clave_minusculas === 'cocto' || etiqueta_minusculas === 'cocto') {
    if (!valor_campo) return `<td class="text_muted">—</td>`;
    const anio = registro_fila.anio || (/^\d{4}/.test(String(registro_fila.fecha || '')) ? String(registro_fila.fecha).slice(0, 4) : '');
    const tag_anio = anio ? ` <span class="cocto_year_mini" title="Ciclo ${anio}">(${anio})</span>` : '';
    return `<td><span class="tank_badge font_medium" style="background: rgba(234, 179, 8, 0.16); color: #facc15; border: 1px solid rgba(234, 179, 8, 0.35);">${escapar_caracteres_html(valor_campo)}</span>${tag_anio}</td>`;
  }
  if (clave_minusculas === 'linea' || etiqueta_minusculas === 'línea' || etiqueta_minusculas === 'linea') {
    return valor_campo ? `<td><span class="tank_badge font_medium" style="background: rgba(56, 189, 248, 0.16); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.35);">L${escapar_caracteres_html(valor_campo)}</span></td>` : `<td class="text_muted">—</td>`;
  }
  if (clave_minusculas.includes('gobierno') || etiqueta_minusculas.includes('gobierno')) {
    return valor_campo ? `<td><span class="tank_badge font_medium" style="background: rgba(99, 102, 241, 0.15); color: #818cf8; border: 1px solid rgba(99, 102, 241, 0.3);">${escapar_caracteres_html(valor_campo)}</span></td>` : `<td class="text_muted">—</td>`;
  }
  if (!etiqueta_minusculas.includes('rango') && !etiqueta_minusculas.includes('target') && (clave_minusculas === 'supervisor_lac' || etiqueta_minusculas.includes('sup lac') || etiqueta_minusculas === 'supervisor lac' || etiqueta_minusculas === 'supervisor')) {
    return valor_campo ? `<td class="font_medium">${escapar_caracteres_html(valor_campo)}</td>` : `<td class="text_muted">—</td>`;
  }
  if (clave_minusculas.includes('operador') || clave_minusculas.includes('analista') || etiqueta_minusculas.includes('operador') || etiqueta_minusculas.includes('analista') || etiqueta_minusculas.includes('quas')) {
    return valor_campo ? `<td class="font_medium">${escapar_caracteres_html(valor_campo)}</td>` : `<td class="text_muted">—</td>`;
  }

  // 3. Marca comercial
  if (clave_minusculas.includes('marca') || etiqueta_minusculas.includes('marca')) {
    if (registro_fila.categoria === 'LISTAS' || registro_fila.pestaña === 'LISTAS') {
      return valor_campo ? `<td class="font_medium">${escapar_caracteres_html(valor_campo)}</td>` : `<td class="text_muted">—</td>`;
    }
    return `<td class="font_medium">${escapar_caracteres_html(valor_campo || registro_fila.categoria || registro_fila.marca || '—')}</td>`;
  }

  // 4. Liberaciones CI, RCI, CORE y SAP (alto contraste #00A85E / #C00000)
  const es_liberacion = ['sap', 'core', 'ci', 'rci'].some(k => clave_minusculas === k || etiqueta_minusculas === k) || clave_minusculas.includes('sap') || clave_minusculas.includes('core');
  if (es_liberacion) {
    if (valor_campo === null || valor_campo === undefined || valor_campo === '') return `<td class="text_muted">—</td>`;
    const txt = String(valor_campo).trim(), up = txt.toUpperCase();
    if (up === 'OK') return `<td><span class="tank_badge" style="${BADGE_OK_STYLE}">OK</span></td>`;
    if (up === 'NO OK' || up === 'NO' || up.includes('NO CORE') || up.includes('RECHAZ')) {
      return `<td><span class="tank_badge" style="${BADGE_NO_STYLE}">${escapar_caracteres_html(txt)}</span></td>`;
    }
    return `<td class="font_medium">${escapar_caracteres_html(txt)}</td>`;
  }

  // 5. Parámetros analíticos con especificaciones PTS + prioridad encabezado + herencia multimarca
  const objetivo_especificacion = resolver_especificacion_celda(
    registro_fila, clave_campo, columna_definicion.label, especificacion_marca, especificacion_gobierno, cache_limites_libro
  );

  if (registro_fila.categoria !== 'LISTAS' && registro_fila.pestaña !== 'LISTAS' && objetivo_especificacion && typeof objetivo_especificacion === 'object' && objetivo_especificacion.min !== undefined) {
    const sem_eval = evaluate_value_semaphorization(valor_campo, objetivo_especificacion);
    if (sem_eval.is_blank) return `<td class="text_muted">—</td>`;
    const valor_numerico = typeof valor_campo === 'number' ? valor_campo : (typeof valor_campo === 'string' && valor_campo.trim() !== '' && !isNaN(Number(valor_campo.trim().replace(',', '.'))) ? Number(valor_campo.trim().replace(',', '.')) : null);
    if (valor_numerico !== null) {
      const decimales = (clave_minusculas.includes('abs') || etiqueta_minusculas.includes('abs')) ? 4 : 2;
      return `<td class="${sem_eval.className}" title="${sem_eval.label}: [LI: ${objetivo_especificacion.min ?? '—'} - LS: ${objetivo_especificacion.max ?? '—'}]">${format_number(valor_numerico, decimales)}</td>`;
    }
  }

  // 6. Valores numéricos generales y vacíos
  if (typeof valor_campo === 'number') {
    const decimales = clave_minusculas === 'sg' ? 4 : (clave_minusculas.includes('abs') ? 3 : (clave_minusculas.includes('vol_mosto') && Number.isInteger(valor_campo) ? 0 : 2));
    return `<td class="font_mono">${format_number(valor_campo, decimales)}</td>`;
  }
  if (valor_campo === null || valor_campo === undefined || valor_campo === '') return `<td class="text_muted">—</td>`;

  const cadena_texto = String(valor_campo).trim();
  if (cadena_texto === '—' || cadena_texto === '-' || cadena_texto === '') return `<td class="text_muted">—</td>`;

  const up_txt = cadena_texto.toUpperCase();
  if (up_txt === 'OK') return `<td><span class="tank_badge" style="${BADGE_OK_STYLE}">OK</span></td>`;
  if (up_txt === 'NO OK' || up_txt === 'NO') return `<td><span class="tank_badge" style="${BADGE_NO_STYLE}">${escapar_caracteres_html(cadena_texto)}</span></td>`;

  const numero_parseado = parsear_numero_seguro(cadena_texto);
  if (numero_parseado !== null) return `<td class="font_mono">${format_number(numero_parseado, 2)}</td>`;

  if (cadena_texto.includes('\n')) {
    return `<td style="white-space: pre-line; line-height: 1.35; font-size: 0.8rem; min-width: 150px;">${escapar_caracteres_html(cadena_texto)}</td>`;
  }
  return `<td>${escapar_caracteres_html(cadena_texto)}</td>`;
}
