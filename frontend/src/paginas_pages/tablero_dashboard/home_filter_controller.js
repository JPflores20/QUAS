/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * home_filter_controller.js
 * Controlador de menús de selección múltiple de indicadores y observaciones/tanques.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { get_parameters_for_process } from '../../utilidades_utils/especificaciones_pts/constants.js';
import { show_toast } from '../../componentes_components/interfaz_layout/toast_notification.js';
import { extraer_tccs_individuales } from './home_mostos_controller.js';

/**
 * Inicializa o reconstruye el desplegable de indicadores exclusivamente con los parámetros del proceso activo.
 */
export function init_indicators_dropdown(obtener_indicadores_activos, fijar_indicadores_activos, al_cambiar_indicadores, proceso = 'mostos') {
  const boton_desplegable = document.getElementById('btn_indicators_dropdown');
  const menu_desplegable = document.getElementById('indicators_checkbox_menu');
  const lista_indicadores = document.getElementById('indicators_checkbox_list');

  if (!boton_desplegable || !menu_desplegable || !lista_indicadores) return;

  const parametros_proceso = get_parameters_for_process(proceso);
  const claves_validas = new Set(parametros_proceso.map(p => p.key));
  let indicadores_actuales = (obtener_indicadores_activos() || []).filter(k => claves_validas.has(k));
  if (indicadores_actuales.length === 0 && parametros_proceso.length > 0) {
    indicadores_actuales = [parametros_proceso[0].key];
    fijar_indicadores_activos(indicadores_actuales);
  }

  lista_indicadores.innerHTML = parametros_proceso.map(parametro => {
    const esta_marcado = indicadores_actuales.includes(parametro.key);
    const es_principal = indicadores_actuales[0] === parametro.key;
    return `
      <label class="ind_item_chk" data-key="${parametro.key}">
        <input type="checkbox" class="ind_chk" value="${parametro.key}" ${esta_marcado ? 'checked' : ''} />
        <span class="ind_color_dot" style="background-color: ${parametro.color};"></span>
        <span class="ind_label_text">${parametro.label}</span>
        <span class="ind_badge_tag ${es_principal ? 'primary_tag' : ''}" id="tag_ind_${parametro.key}">
          ${es_principal ? 'Principal' : (parametro.unit || 'Línea')}
        </span>
      </label>
    `;
  }).join('');

  sync_indicators_dropdown_ui(indicadores_actuales, proceso);

  boton_desplegable.onclick = (evento) => {
    evento.stopPropagation();
    const esta_oculto = menu_desplegable.style.display === 'none' || !menu_desplegable.style.display;
    const menu_obs = document.getElementById('obs_checkbox_menu');
    if (menu_obs) menu_obs.style.display = 'none';
    menu_desplegable.style.display = esta_oculto ? 'block' : 'none';
  };

  const chk_all = document.getElementById('chk_indicators_all');
  if (chk_all) {
    chk_all.onchange = () => {
      const nuevas = chk_all.checked ? parametros_proceso.map(p => p.key) : [parametros_proceso[0].key];
      fijar_indicadores_activos(nuevas);
      sync_indicators_dropdown_ui(nuevas, proceso);
      al_cambiar_indicadores();
    };
  }

  lista_indicadores.querySelectorAll('.ind_chk').forEach(casilla => {
    casilla.onchange = () => {
      const casillas_activas = Array.from(lista_indicadores.querySelectorAll('.ind_chk:checked'));
      if (casillas_activas.length === 0) {
        casilla.checked = true;
        show_toast('Debe haber al menos un indicador seleccionado para graficar.', 'warning', 2000);
        return;
      }
      const nuevas_claves = casillas_activas.map(casilla_seleccionada => casilla_seleccionada.value);
      fijar_indicadores_activos(nuevas_claves);
      sync_indicators_dropdown_ui(nuevas_claves, proceso);
      al_cambiar_indicadores();
    };
  });
}

/**
 * Sincroniza visualmente las etiquetas y casillas del selector de indicadores del proceso activo.
 */
export function sync_indicators_dropdown_ui(indicadores_activos, proceso = null) {
  const proc_activo = proceso || document.getElementById('filter_proceso')?.value || 'mostos';
  const parametros_proceso = get_parameters_for_process(proc_activo);
  const chk_all = document.getElementById('chk_indicators_all');
  const todos_sel = parametros_proceso.length > 0 && indicadores_activos.length >= parametros_proceso.length;
  if (chk_all) chk_all.checked = todos_sel;

  const resumen_indicadores = document.getElementById('indicators_selected_summary');
  if (resumen_indicadores) {
    const nombre_corto = (k) => (parametros_proceso.find(p => p.key === k)?.label.split(' (')[0]) || k;
    if (todos_sel) {
      resumen_indicadores.textContent = `Todos los indicadores (${parametros_proceso.length})`;
    } else if (indicadores_activos.length === 1) {
      resumen_indicadores.textContent = parametros_proceso.find(p => p.key === indicadores_activos[0])?.label || indicadores_activos[0];
    } else if (indicadores_activos.length === 2) {
      resumen_indicadores.textContent = `${nombre_corto(indicadores_activos[0])} + ${nombre_corto(indicadores_activos[1])}`;
    } else {
      resumen_indicadores.textContent = `${nombre_corto(indicadores_activos[0])} + ${indicadores_activos.length - 1} más`;
    }
  }

  parametros_proceso.forEach(parametro => {
    const casilla = document.querySelector(`.ind_chk[value="${parametro.key}"]`);
    if (casilla) casilla.checked = indicadores_activos.includes(parametro.key);

    const etiqueta_etapa = document.getElementById(`tag_ind_${parametro.key}`);
    if (etiqueta_etapa) {
      const es_principal = indicadores_activos[0] === parametro.key;
      etiqueta_etapa.className = `ind_badge_tag ${es_principal ? 'primary_tag' : ''}`;
      etiqueta_etapa.textContent = es_principal ? 'Principal' : (parametro.unit || 'Línea');
    }
  });
}

/**
 * Actualiza el resumen de observaciones / tanques seleccionados
 */
export function update_obs_summary() {
  const casillas_obs = document.querySelectorAll('.obs_item_chk');
  const resumen_el = document.getElementById('obs_selected_summary');
  const casilla_todos = document.getElementById('chk_obs_all');
  if (!resumen_el || casillas_obs.length === 0) return;

  const total_elementos = casillas_obs.length;
  const sel = Array.from(casillas_obs).filter(c => c.checked).length;
  if (sel === total_elementos) resumen_el.textContent = 'Todos';
  else if (sel === 0) resumen_el.textContent = 'Ninguno seleccionado';
  else resumen_el.textContent = `${sel} seleccionados`;
  if (casilla_todos) casilla_todos.checked = sel === total_elementos;
}

/** Rellena el menú desplegable con tanques y lotes ordenados numéricamente */
export function populate_obs_dropdown(registros_validos, al_cambiar_observaciones) {
  const lista_el = document.getElementById('obs_checkbox_list');
  if (!lista_el) return;

  const es_mostos = registros_validos.some(r => r?.proceso === 'mostos' || r?.cocto);
  const meta_por_etiqueta = new Map();
  const elementos_observacion = [];
  const etiquetas_vistas = new Set();
  for (let indice = 0; indice < registros_validos.length; indice++) {
    const registro = registros_validos[indice];
    const tanque_raw = String(registro.tanque || registro.tcc || registro.bbt || '').trim();
    if (!tanque_raw) continue;
    const tanques_fila = es_mostos ? extraer_tccs_individuales(tanque_raw) : [tanque_raw];
    for (const tanque of tanques_fila) {
      const etiqueta = `Tanque ${tanque}`;
      if (!etiquetas_vistas.has(etiqueta)) { etiquetas_vistas.add(etiqueta); elementos_observacion.push(etiqueta); }
      if (es_mostos) {
        const prev = meta_por_etiqueta.get(etiqueta) || { count: 0, marcas: new Set() };
        prev.count += 1;
        if (registro.marca) prev.marcas.add(registro.marca);
        meta_por_etiqueta.set(etiqueta, prev);
      }
    }
  }

  if (elementos_observacion.length < 5) {
    const limite = Math.min(registros_validos.length, 60);
    for (let i = 0; i < limite; i++) {
      const r = registros_validos[i];
      const et = r.tanque ? `Tanque ${r.tanque}` : (r.id ? `Lote ${r.id}` : `Muestra ${i + 1}`);
      if (!etiquetas_vistas.has(et)) { etiquetas_vistas.add(et); elementos_observacion.push(et); }
    }
  }

  elementos_observacion.sort((a, b) => {
    const ca = a.match(/^(?:Tanque|TK)\s*(\d+)/i);
    const cb = b.match(/^(?:Tanque|TK)\s*(\d+)/i);
    if (ca && cb) return parseInt(ca[1], 10) - parseInt(cb[1], 10);
    if (ca && !cb) return -1;
    if (!ca && cb) return 1;
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  });

  lista_el.innerHTML = elementos_observacion.map(el => {
    const m = meta_por_etiqueta.get(el);
    const txt = m ? `${el.replace('Tanque', 'TCC')} (${m.count} coctos${m.marcas.size === 1 ? ` · ${[...m.marcas][0]}` : ''})` : el;
    return `<label class="checkbox_item"><input type="checkbox" class="obs_item_chk" value="${el}" checked /><span>${txt}</span></label>`;
  }).join('');

  update_obs_summary();
  lista_el.onchange = (e) => { if (e.target?.classList.contains('obs_item_chk')) { update_obs_summary(); al_cambiar_observaciones(); } };
}
