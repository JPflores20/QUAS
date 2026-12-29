/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * chart_navigator_scales.js
 * Lógica matemática de detección de tipo de serie y cálculo de límites de escala horizontal.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

/**
 * Inspecciona la estructura de la gráfica y determina sus características de dispersión/categoría.
 * @param {Chart} grafica_instancia - Instancia de Chart.js
 * @param {number} total_elementos - Cantidad de datos
 * @returns {Object} Metadatos estructurados del tipo de datos en escala X
 */
export function inspeccionar_tipo_escala(grafica_instancia, total_elementos) {
  const es_categoria = Boolean(grafica_instancia.data?.labels && grafica_instancia.data.labels.length > 0);

  let conjunto_primario = null;
  if (!es_categoria && grafica_instancia.data?.datasets) {
    const candidatos = grafica_instancia.data.datasets.filter(ds => Array.isArray(ds.data) && ds.data.length > 0 && ds.type !== 'line');
    const lista_busqueda = candidatos.length > 0 ? candidatos : grafica_instancia.data.datasets.filter(ds => Array.isArray(ds.data));
    conjunto_primario = lista_busqueda.reduce((mejor, actual) => (
      !mejor || (actual.data.length > mejor.data.length) ? actual : mejor
    ), null);
  }

  // Identificar gráficas Q-Q explícitamente por su etiqueta para no confundir dispersión bivariada con eje X negativo.
  const etiqueta_primaria = String(conjunto_primario?.label || '').toLowerCase();
  const etiqueta_modelo_normal = String(grafica_instancia.data?.datasets?.[0]?.label || '').toLowerCase();
  const es_serie_cuantil = etiqueta_primaria.includes('cuantil') || etiqueta_modelo_normal.includes('ajuste normal');
  const es_dispersion_probabilidad = Boolean(
    !es_categoria &&
    es_serie_cuantil &&
    conjunto_primario &&
    Array.isArray(conjunto_primario.data) &&
    conjunto_primario.data.length > 1 &&
    typeof conjunto_primario.data[0]?.x === 'number'
  );

  const es_lotes_secuenciales = Boolean(
    conjunto_primario &&
    Array.isArray(conjunto_primario.data) &&
    conjunto_primario.data.length > 2 &&
    conjunto_primario.data[0]?.x === 1 &&
    conjunto_primario.data[1]?.x === 2
  );

  const es_dispersion_bivariada = !es_categoria &&
    !es_dispersion_probabilidad &&
    !es_lotes_secuenciales &&
    conjunto_primario &&
    Array.isArray(conjunto_primario.data);

  const puntos_bivariados_ordenados = es_dispersion_bivariada
    ? [...conjunto_primario.data].sort((punto_a, punto_b) => (Number(punto_a.x) || 0) - (Number(punto_b.x) || 0))
    : [];

  return {
    es_categoria,
    conjunto_primario,
    es_dispersion_probabilidad,
    es_lotes_secuenciales,
    es_dispersion_bivariada,
    puntos_bivariados_ordenados
  };
}

/**
 * Calcula y aplica los límites mínimos y máximos en la escala X según la ventana y desplazamiento.
 * @param {Chart} grafica_instancia - Instancia de Chart.js
 * @param {Object} metadatos_escala - Metadatos determinados por inspeccionar_tipo_escala
 * @param {number} desplazamiento_offset - Índice o posición de inicio
 * @param {number} tamano_ventana - Cantidad de puntos visibles
 * @param {number} total_elementos - Total de datos registrados
 */
export function aplicar_limites_escala_x(
  grafica_instancia,
  metadatos_escala,
  desplazamiento_offset,
  tamano_ventana,
  total_elementos
) {
  if (!grafica_instancia.options.scales?.x) return;

  const {
    es_categoria,
    conjunto_primario,
    es_dispersion_probabilidad,
    es_dispersion_bivariada,
    puntos_bivariados_ordenados
  } = metadatos_escala;

  if (tamano_ventana >= total_elementos) {
    if (es_dispersion_probabilidad) {
      grafica_instancia.options.scales.x.min = -3.2;
      grafica_instancia.options.scales.x.max = 3.2;
    } else {
      delete grafica_instancia.options.scales.x.min;
      delete grafica_instancia.options.scales.x.max;
    }
    return;
  }

  if (es_categoria) {
    grafica_instancia.options.scales.x.min = desplazamiento_offset;
    grafica_instancia.options.scales.x.max = desplazamiento_offset + tamano_ventana - 1;
    if (grafica_instancia.options.scales.x.ticks) {
      grafica_instancia.options.scales.x.ticks.autoSkip = tamano_ventana > 25;
    }
  } else if (es_dispersion_probabilidad && conjunto_primario?.data) {
    const puntos = conjunto_primario.data;
    const indice_inicio = Math.max(0, desplazamiento_offset);
    const indice_fin = Math.min(puntos.length - 1, desplazamiento_offset + tamano_ventana - 1);
    const z_inicio = puntos[indice_inicio]?.x ?? -3;
    const z_fin = puntos[indice_fin]?.x ?? 3;
    const relleno_margen = Math.max(0.08, (z_fin - z_inicio) * 0.05);
    grafica_instancia.options.scales.x.min = Number((z_inicio - relleno_margen).toFixed(3));
    grafica_instancia.options.scales.x.max = Number((z_fin + relleno_margen).toFixed(3));
  } else if (es_dispersion_bivariada) {
    const indice_inicio = Math.max(0, desplazamiento_offset);
    const indice_fin = Math.min(puntos_bivariados_ordenados.length - 1, desplazamiento_offset + tamano_ventana - 1);
    const x_inicio = puntos_bivariados_ordenados[indice_inicio]?.x ?? 0;
    const x_fin = puntos_bivariados_ordenados[indice_fin]?.x ?? 10;
    const relleno_margen = Math.max(0.1, (x_fin - x_inicio) * 0.05);
    grafica_instancia.options.scales.x.min = Number((x_inicio - relleno_margen).toFixed(3));
    grafica_instancia.options.scales.x.max = Number((x_fin + relleno_margen).toFixed(3));
  } else {
    grafica_instancia.options.scales.x.min = desplazamiento_offset + 1;
    grafica_instancia.options.scales.x.max = desplazamiento_offset + tamano_ventana;
  }
}

/**
 * Calcula el rango de índices visibles tras un pan o zoom en cualquier tipo de escala X.
 * Evita rangos invertidos (como 1 - 0) en escalas Z de probabilidad o dispersión bivariada.
 * @param {Object} escala_x - Escala X activa de Chart.js
 * @param {Object} metadatos_escala - Metadatos de escala
 * @param {number} total_elementos - Total de elementos en el conjunto
 * @returns {{minimo_pan: number, maximo_pan: number, cantidad_visible: number}}
 */
export function calcular_rango_visible_escala(escala_x, metadatos_escala, total_elementos) {
  if (metadatos_escala.es_categoria) {
    const minimo_pan = Math.max(0, Math.round(escala_x.min));
    const maximo_pan = Math.min(total_elementos - 1, Math.round(escala_x.max));
    const cantidad_visible = maximo_pan >= minimo_pan ? (maximo_pan - minimo_pan + 1) : 0;
    return { minimo_pan, maximo_pan, cantidad_visible };
  }

  if (metadatos_escala.es_dispersion_probabilidad || metadatos_escala.es_dispersion_bivariada) {
    const puntos_ordenados = metadatos_escala.es_dispersion_probabilidad
      ? (metadatos_escala.conjunto_primario?.data || [])
      : (metadatos_escala.puntos_bivariados_ordenados || []);
    let primer_indice = -1;
    let ultimo_indice = -1;
    for (let indice = 0; indice < puntos_ordenados.length; indice++) {
      const coord_x = Number(puntos_ordenados[indice]?.x);
      if (isNaN(coord_x)) continue;
      if (coord_x >= escala_x.min && coord_x <= escala_x.max) {
        if (primer_indice === -1) primer_indice = indice;
        ultimo_indice = indice;
      }
    }
    if (primer_indice === -1 || ultimo_indice < primer_indice) {
      return { minimo_pan: 0, maximo_pan: -1, cantidad_visible: 0 };
    }
    return { minimo_pan: primer_indice, maximo_pan: ultimo_indice, cantidad_visible: ultimo_indice - primer_indice + 1 };
  }

  const minimo_pan = Math.max(0, Math.round(escala_x.min - 1));
  const maximo_pan = Math.min(total_elementos - 1, Math.round(escala_x.max - 1));
  const cantidad_visible = maximo_pan >= minimo_pan ? (maximo_pan - minimo_pan + 1) : 0;
  return { minimo_pan, maximo_pan, cantidad_visible };
}
