/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * chart_control_datasets.js
 * Generador de series de datos (datasets) para cartas de control SPC X̄ y S.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

/**
 * Genera el arreglo de datasets para la carta X̄ de promedios.
 * @param {Object} configuracion_datos - Valores, límites y estilos calculados
 * @returns {Array<Object>} Lista de datasets para Chart.js
 */
export function construir_datasets_carta_x(configuracion_datos) {
  const {
    valores_promedio,
    colores_puntos_x,
    radios_puntos_x,
    limites_especificacion,
    limite_superior_control_x,
    limite_inferior_control_x,
    media_global,
    cantidad_subgrupos
  } = configuracion_datos;

  const tiene_ls = limites_especificacion?.max != null && !isNaN(Number(limites_especificacion.max));
  const tiene_li = limites_especificacion?.min != null && !isNaN(Number(limites_especificacion.min));
  const ls_num = tiene_ls ? Number(limites_especificacion.max) : null;
  const li_num = tiene_li ? Number(limites_especificacion.min) : null;

  return [
    {
      label: 'X̄ Subgrupo',
      data: valores_promedio,
      borderColor: '#1E88E5',
      backgroundColor: 'rgba(30, 136, 229, 0.1)',
      borderWidth: 2,
      pointBackgroundColor: colores_puntos_x,
      pointBorderColor: '#FFFFFF',
      pointBorderWidth: 1.5,
      pointRadius: radios_puntos_x,
      pointHoverRadius: 8,
      pointHoverBackgroundColor: '#38BDF8',
      pointHoverBorderColor: '#FFFFFF',
      pointHoverBorderWidth: 2.5,
      tension: 0.1,
      order: 1
    },
    ...(tiene_ls ? [{
      label: `LS (${ls_num.toFixed(2)})`,
      data: Array(cantidad_subgrupos).fill(ls_num),
      borderColor: '#DC2626',
      borderWidth: 1.4,
      borderDash: [5, 4],
      pointRadius: 0,
      fill: false,
      order: 2
    }] : []),
    {
      label: `LSC (${limite_superior_control_x.toFixed(2)})`,
      data: Array(cantidad_subgrupos).fill(limite_superior_control_x),
      borderColor: '#F59E0B',
      borderWidth: 1.2,
      borderDash: [3, 2],
      pointRadius: 0,
      fill: false,
      order: 3
    },
    {
      label: `X̄̄ (${media_global.toFixed(2)})`,
      data: Array(cantidad_subgrupos).fill(media_global),
      borderColor: '#10B981',
      borderWidth: 1.6,
      pointRadius: 0,
      fill: false,
      order: 4
    },
    {
      label: `LIC (${limite_inferior_control_x.toFixed(2)})`,
      data: Array(cantidad_subgrupos).fill(limite_inferior_control_x),
      borderColor: '#F59E0B',
      borderWidth: 1.2,
      borderDash: [3, 2],
      pointRadius: 0,
      fill: false,
      order: 5
    },
    ...(tiene_li ? [{
      label: `LI (${li_num.toFixed(2)})`,
      data: Array(cantidad_subgrupos).fill(li_num),
      borderColor: '#DC2626',
      borderWidth: 1.4,
      borderDash: [5, 4],
      pointRadius: 0,
      fill: false,
      order: 6
    }] : [])
  ];
}

/**
 * Genera el arreglo de datasets para la carta S de desviaciones estándar.
 * @param {Object} configuracion_datos - Valores, límites y estilos calculados
 * @returns {Array<Object>} Lista de datasets para Chart.js
 */
export function construir_datasets_carta_s(configuracion_datos) {
  const {
    valores_desviacion,
    colores_puntos_s,
    radios_puntos_s,
    limite_superior_control_s,
    limite_inferior_control_s,
    desviacion_media,
    cantidad_subgrupos
  } = configuracion_datos;

  return [
    {
      label: 'S Subgrupo',
      data: valores_desviacion,
      borderColor: '#0284C7',
      backgroundColor: 'rgba(2, 132, 199, 0.1)',
      borderWidth: 2,
      pointBackgroundColor: colores_puntos_s,
      pointBorderColor: '#FFFFFF',
      pointBorderWidth: 1.5,
      pointRadius: radios_puntos_s,
      pointHoverRadius: 8,
      pointHoverBackgroundColor: '#38BDF8',
      pointHoverBorderColor: '#FFFFFF',
      pointHoverBorderWidth: 2.5,
      tension: 0.1,
      order: 1
    },
    {
      label: `LSC (${limite_superior_control_s.toFixed(3)})`,
      data: Array(cantidad_subgrupos).fill(limite_superior_control_s),
      borderColor: '#F59E0B',
      borderWidth: 1.2,
      borderDash: [3, 2],
      pointRadius: 0,
      fill: false,
      order: 2
    },
    {
      label: `S̄ (${desviacion_media.toFixed(3)})`,
      data: Array(cantidad_subgrupos).fill(desviacion_media),
      borderColor: '#10B981',
      borderWidth: 1.6,
      pointRadius: 0,
      fill: false,
      order: 3
    },
    {
      label: `LIC (${limite_inferior_control_s.toFixed(3)})`,
      data: Array(cantidad_subgrupos).fill(limite_inferior_control_s),
      borderColor: '#F59E0B',
      borderWidth: 1.2,
      borderDash: [3, 2],
      pointRadius: 0,
      fill: false,
      order: 4
    }
  ];
}
