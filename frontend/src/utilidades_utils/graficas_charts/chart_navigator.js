/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_navigator.js
 * Barra de desplazamiento horizontal interactiva y selector de ventana visible
 * para gráficas de alta densidad de datos en QUAS Lab.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * 
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { renderizar_barra_navegador_ui } from './chart_navigator_ui.js';
import { inspeccionar_tipo_escala, aplicar_limites_escala_x, calcular_rango_visible_escala } from './chart_navigator_scales.js';

const grafica_activa = (g) => Boolean(g && g.ctx !== null && g.canvas !== null && (!g.canvas || g.canvas.ownerDocument !== null));

/** Calcula el siguiente desplazamiento horizontal proporcional sin saltarse ningún dato. */
export function calcular_paso_navegacion_proporcional(offset_actual, direccion, ventana_actual, total_elementos, modo_pagina = false) {
  const max_offset = Math.max(0, total_elementos - Math.min(ventana_actual, total_elementos));
  const paso = modo_pagina ? Math.max(1, ventana_actual - 1) : 1;
  return Math.max(0, Math.min(max_offset, offset_actual + (direccion >= 0 ? paso : -paso)));
}

/** Adjunta un navegador y barra de desplazamiento horizontal a una gráfica Chart.js. */
export function attach_horizontal_chart_navigator(contenedor_elemento, grafica_instancia, total_elementos, opciones = {}) {
  if (!contenedor_elemento || !grafica_instancia || !total_elementos || total_elementos <= 1) {
    if (contenedor_elemento) contenedor_elemento.innerHTML = '';
    return null;
  }

  const graficas_sync = [grafica_instancia, ...(Array.isArray(opciones.peer_charts) ? opciones.peer_charts : [])].filter(Boolean);
  const entradas_sync = graficas_sync.map(g => ({ grafica: g, meta: inspeccionar_tipo_escala(g, total_elementos) }));
  const metadatos_escala = entradas_sync[0].meta;
  const total_efectivo = (!metadatos_escala.es_categoria && metadatos_escala.conjunto_primario?.data?.length > 1)
    ? metadatos_escala.conjunto_primario.data.length
    : total_elementos;

  const ventana_por_defecto = opciones.default_window === 'all' ? total_efectivo : (opciones.default_window || 12);
  const etiqueta_unidad = opciones.unit || 'Lotes';
  let ventana_actual = Math.min(ventana_por_defecto, total_efectivo);
  let desplazamiento_offset = 0;

  // Enfoque inicial espacioso sincronizado en todas las gráficas acopladas
  if (total_efectivo > ventana_actual) {
    entradas_sync.forEach(({ grafica, meta }) => {
      if (!grafica_activa(grafica)) return;
      aplicar_limites_escala_x(grafica, meta, 0, ventana_actual, total_efectivo);
      try { grafica.update('none'); } catch (e) {}
    });
  }

  const { deslizador_rango, insignia_estado, boton_anterior, boton_siguiente, botones_pastillas } =
    renderizar_barra_navegador_ui(contenedor_elemento, total_efectivo, ventana_actual, etiqueta_unidad);

  const actualizar_rango_grafica = (nuevo_offset, tamano_ventana_solicitado) => {
    const ventana_segura = Math.min(tamano_ventana_solicitado, total_efectivo);
    desplazamiento_offset = Math.max(0, Math.min(nuevo_offset, Math.max(0, total_efectivo - ventana_segura)));
    ventana_actual = ventana_segura;
    entradas_sync.forEach(({ grafica, meta }) => {
      if (grafica_activa(grafica)) aplicar_limites_escala_x(grafica, meta, desplazamiento_offset, ventana_actual, total_efectivo);
    });

    if (ventana_actual >= total_efectivo) {
      if (deslizador_rango) { deslizador_rango.disabled = true; deslizador_rango.value = 0; }
      if (insignia_estado) insignia_estado.textContent = `Mostrando todos los ${total_efectivo} ${etiqueta_unidad}`;
    } else {
      if (deslizador_rango) {
        deslizador_rango.disabled = false;
        deslizador_rango.max = Math.max(0, total_efectivo - ventana_actual);
        deslizador_rango.value = desplazamiento_offset;
      }
      if (insignia_estado) insignia_estado.textContent = `${etiqueta_unidad} ${desplazamiento_offset + 1} - ${desplazamiento_offset + ventana_actual} de ${total_efectivo}`;
    }
    entradas_sync.forEach(({ grafica }) => {
      if (grafica_activa(grafica)) { try { grafica.update('none'); } catch (e) {} }
    });
  };

  deslizador_rango?.addEventListener('input', (evento_deslizador) => {
    const valor_seleccionado = parseInt(evento_deslizador.target.value, 10) || 0;
    actualizar_rango_grafica(valor_seleccionado, ventana_actual);
  });

  const vincular_avance_continuo = (boton, direccion) => {
    if (!boton) return;
    let timer_espera = null;
    let timer_repeticion = null;
    let repitio = false;
    const detener = () => { clearTimeout(timer_espera); clearInterval(timer_repeticion); timer_espera = null; timer_repeticion = null; };
    const dar_paso = (modo_pagina = false) => {
      const sig = calcular_paso_navegacion_proporcional(desplazamiento_offset, direccion, ventana_actual, total_efectivo, modo_pagina);
      actualizar_rango_grafica(sig, ventana_actual);
    };
    boton.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      repitio = false;
      detener();
      timer_espera = setTimeout(() => {
        repitio = true;
        timer_repeticion = setInterval(() => dar_paso(false), 85);
      }, 260);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => boton.addEventListener(ev, detener));
    boton.addEventListener('click', (e) => { if (!repitio) dar_paso(e.shiftKey); repitio = false; });
  };

  vincular_avance_continuo(boton_anterior, -1);
  vincular_avance_continuo(boton_siguiente, 1);

  entradas_sync.forEach(({ grafica }) => {
    grafica.canvas?.addEventListener('wheel', (e) => {
      if (ventana_actual >= total_efectivo || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 4) return;
      e.preventDefault();
      const dir = e.deltaX > 0 ? 1 : -1;
      actualizar_rango_grafica(calcular_paso_navegacion_proporcional(desplazamiento_offset, dir, ventana_actual, total_efectivo, false), ventana_actual);
    }, { passive: false });
  });

  botones_pastillas.forEach(boton_pastilla => {
    boton_pastilla.addEventListener('click', (evento_clic) => {
      botones_pastillas.forEach(pastilla_item => pastilla_item.classList.remove('active'));
      evento_clic.currentTarget.classList.add('active');
      const texto_ventana = evento_clic.currentTarget.dataset.window;
      const numero_ventana = texto_ventana === 'all' ? total_efectivo : parseInt(texto_ventana, 10);
      actualizar_rango_grafica(desplazamiento_offset, numero_ventana);
    });
  });

  sincronizar_zoom_y_pan(entradas_sync, {
    total_elementos: total_efectivo, etiqueta_unidad, deslizador_rango, insignia_estado, botones_pastillas,
    al_cambiar: (nuevo_offset, nueva_ventana) => { desplazamiento_offset = nuevo_offset; ventana_actual = nueva_ventana; }
  });

  const reiniciar_vista_inicial = () => {
    if (!entradas_sync.some(({ grafica }) => grafica_activa(grafica))) return;
    entradas_sync.forEach(({ grafica }) => {
      if (grafica_activa(grafica)) { try { grafica.resetZoom?.('none'); } catch (e) {} }
    });
    botones_pastillas.forEach(p => p.classList.toggle('active', p.dataset.window === String(ventana_por_defecto)));
    actualizar_rango_grafica(0, ventana_por_defecto);
  };

  entradas_sync.forEach(({ grafica }) => {
    grafica._quas_reset_zoom = reiniciar_vista_inicial;
    grafica.canvas?.addEventListener('dblclick', reiniciar_vista_inicial);
  });
  return { update_chart_range: actualizar_rango_grafica };
}

/** Sincroniza la barra de control y gráficas pares con eventos de arrastre o zoom. */
function sincronizar_zoom_y_pan(entradas_sync, ctx) {
  const { total_elementos, etiqueta_unidad, deslizador_rango, insignia_estado, botones_pastillas, al_cambiar } = ctx;
  let bloqueado = false;

  entradas_sync.forEach(({ grafica, meta }) => {
    const sincronizar_desde_grafica = () => {
      if (bloqueado) return;
      const escala_x = grafica.scales?.x;
      if (!escala_x || escala_x.min === undefined || escala_x.max === undefined) return;
      bloqueado = true;
      const { minimo_pan, maximo_pan, cantidad_visible } = calcular_rango_visible_escala(escala_x, meta, total_elementos);
      const tamano_ventana_calculado = Math.max(2, cantidad_visible || 2);
      al_cambiar(minimo_pan, tamano_ventana_calculado);
      entradas_sync.forEach(({ grafica: par, meta: meta_par }) => {
        if (par === grafica || !grafica_activa(par)) return;
        aplicar_limites_escala_x(par, meta_par, minimo_pan, tamano_ventana_calculado, total_elementos);
        try { par.update('none'); } catch (e) {}
      });
      if (deslizador_rango && !deslizador_rango.disabled) {
        deslizador_rango.max = Math.max(0, total_elementos - tamano_ventana_calculado);
        deslizador_rango.value = minimo_pan;
      }
      if (insignia_estado) {
        insignia_estado.textContent = cantidad_visible > 0
          ? `${etiqueta_unidad} ${minimo_pan + 1} - ${maximo_pan + 1} de ${total_elementos}`
          : `0 ${etiqueta_unidad} en vista (doble clic para restablecer)`;
      }
      botones_pastillas.forEach(p => p.classList.toggle('active', p.dataset.window === String(tamano_ventana_calculado)));
      bloqueado = false;
    };

    const z = grafica.config?.options?.plugins?.zoom || grafica.options?.plugins?.zoom;
    if (z) {
      if (!z.pan) z.pan = {};
      const pan_orig = z.pan.onPan;
      z.pan.onPan = (ev) => { pan_orig?.(ev); sincronizar_desde_grafica(); };
      if (!z.zoom) z.zoom = {};
      const zoom_orig = z.zoom.onZoom;
      z.zoom.onZoom = (ev) => { zoom_orig?.(ev); sincronizar_desde_grafica(); };
    }
  });
}
