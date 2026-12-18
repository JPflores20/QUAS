/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * workbook_merge_service.js
 * Motor de fusión multi-año y multi-libro para sincronización Excel -> Firestore.
 * Garantiza: (1) correcciones en el mismo libro actualizan sin duplicar,
 * (2) libros de nuevos años/tomos conservan 100% del histórico previo,
 * (3) seguro anti-borrado accidental si se reinicia una plantilla sin renombrar.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

const ANIO_LEGADO_POR_DEFECTO = '2026';

/**
 * Extrae el año dominante de las fechas válidas de un conjunto de registros.
 * @param {Array<Object>} registros - Lista de filas extraídas
 * @returns {string} Año de 4 dígitos o vacío
 */
function detectar_anio_dominante(registros = []) {
  const conteo_anios = new Map();
  for (const reg of registros) {
    const fecha_txt = String(reg?.fecha || '');
    const match = fecha_txt.match(/\b(20\d{2})\b/);
    if (match) {
      conteo_anios.set(match[1], (conteo_anios.get(match[1]) || 0) + 1);
    }
  }
  let mejor_anio = '';
  let max_conteo = 0;
  for (const [anio, cuenta] of conteo_anios.entries()) {
    if (cuenta > max_conteo) {
      max_conteo = cuenta;
      mejor_anio = anio;
    }
  }
  return mejor_anio;
}

/**
 * Genera una clave determinista de libro/ciclo a partir del nombre del archivo Excel.
 * Ejemplos:
 *  - "01. Analisis ... 2026.xlsx"         -> "2026"
 *  - "01. Analisis ... 2027.xlsm"         -> "2027"
 *  - "01. Analisis ... 2026 Parte 2.xlsm" -> "2026_PARTE_2"
 *  - "03. Analisis ... 2026 R2.xlsx"      -> "2026_R2"
 * @param {string} nombre_archivo - Nombre del libro Excel
 * @param {Array<Object>} [registros_nuevos=[]] - Registros para respaldo por año de fecha
 * @returns {string} Clave de libro limpia
 */
export function extraer_clave_libro(nombre_archivo = '', registros_nuevos = []) {
  const sin_ext = String(nombre_archivo || '')
    .replace(/^.*[\\/]/, '')
    .replace(/\.(xlsx|xlsm|xls)$/i, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();

  const es_temporal = sin_ext.startsWith('QUAS_SYNC_TMP_') || !sin_ext;
  const match_anio = !es_temporal ? sin_ext.match(/\b(20\d{2})\b/) : null;
  const anio_base = match_anio ? match_anio[1] : (detectar_anio_dominante(registros_nuevos) || ANIO_LEGADO_POR_DEFECTO);

  if (!es_temporal) {
    const match_parte = sin_ext.match(/\b(PARTE|TOMO|VOL|LIBRO|CICLO|SEMESTRE|TRIMESTRE|R|H)\s*[-_#]?\s*(\d+)\b/);
    if (match_parte) {
      const etiqueta = (match_parte[1] === 'R' || match_parte[1] === 'H') ? match_parte[1] : `${match_parte[1]}_`;
      const sufijo = `${etiqueta}${match_parte[2]}`;
      if (sufijo !== 'R1') return `${anio_base}_${sufijo}`;
    }
  }

  return anio_base;
}

/**
 * Etiqueta cada registro con su clave de libro y garantiza un ID sin colisiones entre años/tomos.
 * Mantiene compatibilidad exacta con IDs existentes del ciclo base 2026.
 * @param {Array<Object>} registros - Registros crudos extraídos del libro
 * @param {string} clave_libro - Clave de ciclo/libro ('2026', '2027', '2026_PARTE_2', etc.)
 * @returns {Array<Object>} Registros etiquetados
 */
export function asignar_identidad_libro(registros = [], clave_libro = ANIO_LEGADO_POR_DEFECTO) {
  const prefijo_libro = clave_libro === ANIO_LEGADO_POR_DEFECTO ? '' : `${clave_libro}_`;
  return registros.map(reg => {
    const id_base = String(reg.id || '');
    let id_final = id_base;
    if (prefijo_libro && !id_base.includes(`_${prefijo_libro}`)) {
      const pos_guion = id_base.indexOf('_');
      id_final = pos_guion > 0
        ? `${id_base.slice(0, pos_guion + 1)}${prefijo_libro}${id_base.slice(pos_guion + 1)}`
        : `${prefijo_libro}${id_base}`;
    }
    return { ...reg, id: id_final, source_book: clave_libro };
  });
}

/** Genera huella estable de contenido de un registro (excluyendo metadatos técnicos). */
function huella_contenido_registro(registro) {
  const claves = Object.keys(registro || {})
    .filter(k => k !== 'source_book' && k !== 'updated_at')
    .sort();
  return JSON.stringify(claves.map(k => [k, registro[k] ?? null]));
}

/** Genera huella de negocio (independiente de fila/ID) para evitar duplicados entre copias de libros. */
function huella_negocio_antiduplicado(r) {
  if (!r || !r.fecha) return '';
  const campos = [r.proceso, r.marca, r.fecha, r.turno, r.tanque, r.cocto, r.linea, r.ea, r.ph, r.color, r.ap, r.av, r.emo, r.sg, r.fr, r.rdf, r.o2, r.co2, r.turbiedad];
  return campos.map(v => (v === null || v === undefined ? '' : String(v).trim().toUpperCase())).join('|');
}

/**
 * Fusiona registros de un libro con el histórico en Firestore: actualiza correcciones en el mismo libro,
 * conserva 100% de libros/años previos, omite duplicados entre copias y protege contra borrados accidentales.
 * @param {Array<Object>} registros_nube - Registros actuales en Firestore
 * @param {Array<Object>} registros_nuevos - Registros extraídos del Excel actual
 * @param {string} clave_libro - Clave de libro detectada
 * @returns {Object} Resultado fusionado y estadísticas exactas de cambios
 */
export function fusionar_registros_historicos(registros_nube = [], registros_nuevos = [], clave_libro = ANIO_LEGADO_POR_DEFECTO) {
  const nube_segura = Array.isArray(registros_nube) ? registros_nube : [];
  const nuevos_seguros = Array.isArray(registros_nuevos) ? registros_nuevos : [];

  const otros_libros = [];
  const mismo_libro = [];
  for (const reg of nube_segura) {
    const libro_reg = String(reg?.source_book || ANIO_LEGADO_POR_DEFECTO);
    if (libro_reg === clave_libro) mismo_libro.push(reg);
    else otros_libros.push(reg);
  }

  // Seguro anti-borrado accidental: plantilla totalmente vacía o reiniciada sin cambiar el año en el nombre
  if (mismo_libro.length >= 20 && nuevos_seguros.length === 0) {
    return {
      registros_fusionados: nube_segura,
      clave_libro_aplicada: clave_libro,
      filas_nuevas: 0,
      filas_actualizadas: 0,
      filas_preservadas_otros_libros: nube_segura.length,
      proteccion_anti_borrado: true
    };
  }
  let clave_aplicada = clave_libro;
  let proteccion_anti_borrado = false;
  let otros_activos = otros_libros;
  let mismo_activo = mismo_libro;
  if (mismo_libro.length >= 20 && nuevos_seguros.length > 0 && nuevos_seguros.length < Math.floor(mismo_libro.length * 0.5)) {
    proteccion_anti_borrado = true;
    const anio_fechas = detectar_anio_dominante(nuevos_seguros);
    if (anio_fechas && anio_fechas !== clave_libro) {
      clave_aplicada = anio_fechas;
    } else {
      // En esta parte reutilizo el tomo protegido activo (ej. 2026_N2) para que ediciones como SUP LAC actualicen en sitio sin duplicar.
      const prefijo_n = `${clave_libro}_N`;
      const libros_n = [...new Set(nube_segura.map(r => String(r?.source_book || '')).filter(b => b.startsWith(prefijo_n)))]
        .sort((a, b) => Number(a.slice(prefijo_n.length)) - Number(b.slice(prefijo_n.length)));
      const ultimo_n = libros_n[libros_n.length - 1] || '';
      const filas_ultimo_n = ultimo_n ? nube_segura.filter(r => String(r?.source_book || '') === ultimo_n) : [];
      if (ultimo_n && (filas_ultimo_n.length < 20 || nuevos_seguros.length >= Math.floor(filas_ultimo_n.length * 0.5))) {
        clave_aplicada = ultimo_n;
      } else {
        let consecutivo = 2;
        const libros_existentes = new Set(nube_segura.map(r => String(r?.source_book || ANIO_LEGADO_POR_DEFECTO)));
        while (libros_existentes.has(`${prefijo_n}${consecutivo}`)) consecutivo += 1;
        clave_aplicada = `${prefijo_n}${consecutivo}`;
      }
    }
    otros_activos = nube_segura.filter(r => String(r?.source_book || ANIO_LEGADO_POR_DEFECTO) !== clave_aplicada);
    mismo_activo = nube_segura.filter(r => String(r?.source_book || ANIO_LEGADO_POR_DEFECTO) === clave_aplicada);
  }

  const huellas_otros = new Set(otros_activos.map(huella_negocio_antiduplicado).filter(Boolean));
  const nuevos_etiquetados = asignar_identidad_libro(nuevos_seguros, clave_aplicada)
    .filter(r => { const h = huella_negocio_antiduplicado(r); return !h || !huellas_otros.has(h); });
  const mapa_previo = new Map(mismo_activo.map(r => [String(r.id), huella_contenido_registro(r)]));
  let filas_nuevas = 0;
  let filas_actualizadas = 0;

  for (const reg of nuevos_etiquetados) {
    const huella_previa = mapa_previo.get(String(reg.id));
    if (huella_previa === undefined) {
      filas_nuevas += 1;
    } else if (huella_previa !== huella_contenido_registro(reg)) {
      filas_actualizadas += 1;
    }
  }

  return {
    registros_fusionados: [...otros_activos, ...nuevos_etiquetados],
    clave_libro_aplicada: clave_aplicada,
    filas_nuevas,
    filas_actualizadas,
    filas_preservadas_otros_libros: otros_activos.length,
    proteccion_anti_borrado
  };
}
