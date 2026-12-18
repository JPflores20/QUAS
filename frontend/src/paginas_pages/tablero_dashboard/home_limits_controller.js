/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * home_limits_controller.js
 * Gestión de límites interactivos manuales (LI y LS) en tarjetas de control.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */


/**
 * Aplica límites manuales especificados en los inputs de tendencia o histograma
 * @param {string} id_input_li
 * @param {string} id_input_ls
 * @param {string} clave_personalizada
 * @param {Object} custom_user_limits
 * @param {Function} al_actualizar
 */
export function apply_interactive_limits(id_input_li, id_input_ls, clave_personalizada, custom_user_limits, al_actualizar) {
  const elemento_li = document.getElementById(id_input_li);
  const elemento_ls = document.getElementById(id_input_ls);
  const cadena_li = elemento_li?.value?.trim();
  const cadena_ls = elemento_ls?.value?.trim();
  const limite_inf = (cadena_li !== '' && cadena_li !== undefined) ? parseFloat(cadena_li) : null;
  const limite_sup = (cadena_ls !== '' && cadena_ls !== undefined) ? parseFloat(cadena_ls) : null;

  if ((limite_inf === null || isNaN(limite_inf)) && (limite_sup === null || isNaN(limite_sup))) {
    reset_to_default_limits(clave_personalizada, custom_user_limits, al_actualizar);
    return;
  }

  let valor_min = (limite_inf !== null && !isNaN(limite_inf)) ? limite_inf : null;
  let valor_max = (limite_sup !== null && !isNaN(limite_sup)) ? limite_sup : null;
  if (valor_min !== null && valor_max !== null && valor_min > valor_max) {
    const auxiliar = valor_min;
    valor_min = valor_max;
    valor_max = auxiliar;
  }

  const valor_objetivo = (valor_min !== null && valor_max !== null)
    ? Number(((valor_min + valor_max) / 2).toFixed(3)) : (valor_min ?? valor_max);

  custom_user_limits[clave_personalizada] = { min: valor_min, target: valor_objetivo, max: valor_max };

  const elemento_inf = document.getElementById('input_li');
  const elemento_sup = document.getElementById('input_ls');
  if (elemento_inf && valor_min !== null) elemento_inf.value = valor_min;
  if (elemento_sup && valor_max !== null) elemento_sup.value = valor_max;  al_actualizar();
}

/**
 * Restablece los límites manuales a la especificación oficial de laboratorio
 * @param {string} clave_personalizada
 * @param {Object} custom_user_limits
 * @param {Function} al_actualizar
 */
export function reset_to_default_limits(clave_personalizada, custom_user_limits, al_actualizar) {
  delete custom_user_limits[clave_personalizada];  al_actualizar();
}

/**
 * Sincroniza los valores en los campos de entrada de límites de tendencia e histograma.
 * @param {Object} spec_limits - Límites oficiales o modificados
 * @param {string} custom_key - Clave de contexto
 */
export function sincronizar_inputs_limites(spec_limits, custom_key) {
  const tiene_min = spec_limits.min != null && !isNaN(spec_limits.min);
  const tiene_max = spec_limits.max != null && !isNaN(spec_limits.max);
  const pares_campos = [
    { par: 'trend_limit_inputs_pair', li_w: 'trend_li_wrap', ls_w: 'trend_ls_wrap', i_li: 'input_li', i_ls: 'input_ls' }
  ];

  pares_campos.forEach(({ par, li_w, ls_w, i_li, i_ls }) => {
    const el_par = document.getElementById(par);
    const el_li_w = document.getElementById(li_w);
    const el_ls_w = document.getElementById(ls_w);
    const el_i_li = document.getElementById(i_li);
    const el_i_ls = document.getElementById(i_ls);
    if (!el_par || !el_li_w || !el_ls_w || !el_i_li || !el_i_ls) return;

    if (!tiene_min && !tiene_max) {
      el_par.style.display = 'none';
    } else {
      el_par.style.display = 'inline-flex';
      el_li_w.style.display = tiene_min ? 'inline-flex' : 'none';
      if (tiene_min) { el_i_li.value = spec_limits.min; el_i_li.dataset.customKey = custom_key; } else el_i_li.value = '';
      el_ls_w.style.display = tiene_max ? 'inline-flex' : 'none';
      if (tiene_max) { el_i_ls.value = spec_limits.max; el_i_ls.dataset.customKey = custom_key; } else el_i_ls.value = '';
    }
  });
}

