/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * navbar.js
 * Controlador de eventos y renderizado de la barra de navegación superior.
 * Cumple con límite estricto de menos de 200 líneas y estándar snake_case.
 */

import { logout_user, get_current_user, get_user_data } from '../../autenticacion_auth/auth_service.js';
import { navigate_to } from '../../utilidades_utils/nucleo_core/router.js';
import { show_toast } from './toast_notification.js';
import { open_excel_import_modal } from '../importador_excel/excel_import_modal.js';
import { apply_chart_global_defaults } from '../../utilidades_utils/graficas_charts/chart_plugins.js';
import { get_navbar_html } from './navbar_template.js';

/**
 * Renderiza la barra de navegación en el contenedor indicado e inicializa eventos.
 * @param {HTMLElement} contenedor_elemento - Elemento HTML contenedor
 * @param {Object} opciones_configuracion - Opciones de título, subtítulo y filtros
 */
export function render_navbar(contenedor_elemento, opciones_configuracion = {}) {
  const {
    title: titulo_principal = 'Dashboard Estadístico de Calidad',
    subtitle: subtitulo_descriptivo = 'Monitoreo en tiempo real de especificaciones y capacidad de proceso',
    controls_type: tipo_controles = 'dashboard',
    on_filter_change: callback_cambio_filtro = null
  } = opciones_configuracion;

  contenedor_elemento.innerHTML = get_navbar_html(titulo_principal, subtitulo_descriptivo, tipo_controles);

  configurar_eventos_navbar(tipo_controles, callback_cambio_filtro);
  cargar_informacion_usuario();
}

/**
 * Configura los escuchadores de eventos para los botones y selectores del navbar.
 * @param {string} tipo_controles - Tipo de selector activo
 * @param {Function} callback_cambio_filtro - Función a ejecutar ante cambios de filtro
 */
function configurar_eventos_navbar(tipo_controles, callback_cambio_filtro) {
  const boton_tema = document.getElementById('navbar_btn_toggle_theme');
  const icono_tema = document.getElementById('navbar_theme_icon');

  const actualizar_interfaz_tema = (es_modo_oscuro) => {
    if (icono_tema) icono_tema.textContent = es_modo_oscuro ? '☀️' : '🌙';
    if (boton_tema) boton_tema.title = es_modo_oscuro ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro';
  };

  const esta_oscuro_actualmente = document.body.classList.contains('dark_mode_active');
  actualizar_interfaz_tema(esta_oscuro_actualmente);

  boton_tema?.addEventListener('click', () => {
    const nuevo_estado_oscuro = document.body.classList.toggle('dark_mode_active');
    try {
      localStorage.setItem('quas_theme_mode', nuevo_estado_oscuro ? 'dark' : 'light');
    } catch (error_almacenamiento) {
      console.warn('No se pudo guardar la preferencia de tema:', error_almacenamiento);
    }
    actualizar_interfaz_tema(nuevo_estado_oscuro);
    apply_chart_global_defaults();
    window.dispatchEvent(new CustomEvent('quas_theme_changed', { detail: { is_dark: nuevo_estado_oscuro } }));  });

  document.getElementById('btn_open_excel_import')?.addEventListener('click', () => {
    open_excel_import_modal();
  });

  document.getElementById('logout_btn')?.addEventListener('click', async () => {
    try {
      await logout_user();      navigate_to('/login');
    } catch (error_cierre_sesion) {
      show_toast('Error al cerrar la sesión de usuario', 'error');
    }
  });

  document.getElementById('sidebar_toggle_btn')?.addEventListener('click', () => {
    const barra_lateral = document.getElementById('sidebar_container');
    if (!barra_lateral) return;
    if (window.innerWidth <= 1100) {
      barra_lateral.classList.toggle('expanded_mobile');
    } else {
      barra_lateral.classList.toggle('collapsed');
    }
  });

  configurar_escuchadores_filtros(tipo_controles, callback_cambio_filtro);
}

/**
 * Enlaza los eventos de cambio para los selectores de etapa, marca y parámetro.
 * @param {string} tipo_controles - Tipo de selector
 * @param {Function} callback_cambio_filtro - Notificación de cambio
 */
function configurar_escuchadores_filtros(tipo_controles, callback_cambio_filtro) {
  if (tipo_controles === 'dashboard') {
    const selector_etapa = document.getElementById('stage_selector');
    const selector_marca = document.getElementById('brand_selector');
    const selector_parametro = document.getElementById('parameter_selector');

    const actualizar_texto_subtitulo = () => {
      const elemento_subtitulo = document.getElementById('navbar_dynamic_subtitle');
      if (elemento_subtitulo && selector_marca && selector_parametro) {
        const nombre_marca = selector_marca.options[selector_marca.selectedIndex]?.text || '';
        const nombre_parametro = selector_parametro.options[selector_parametro.selectedIndex]?.text || '';
        const nombre_etapa = selector_etapa?.value === 'gob' ? 'Proyectado GOB' : 'Fermentación';
        elemento_subtitulo.textContent = `Monitoreo activo: ${nombre_marca} · ${nombre_parametro} (${nombre_etapa})`;
      }
    };

    selector_etapa?.addEventListener('change', () => {
      actualizar_texto_subtitulo();
      if (callback_cambio_filtro) callback_cambio_filtro();
    });
    selector_marca?.addEventListener('change', () => {
      actualizar_texto_subtitulo();
      if (callback_cambio_filtro) callback_cambio_filtro();
    });
    selector_parametro?.addEventListener('change', () => {
      actualizar_texto_subtitulo();
      if (callback_cambio_filtro) callback_cambio_filtro();
    });
    actualizar_texto_subtitulo();
  } else if (tipo_controles === 'brand_filter') {
    const filtro_marca_pagina = document.getElementById('page_brand_filter');
    filtro_marca_pagina?.addEventListener('change', (evento_cambio) => {
      const valor_marca_seleccionada = evento_cambio.target.value;
      const etiqueta_marca = filtro_marca_pagina.options[filtro_marca_pagina.selectedIndex]?.text || '';
      const elemento_subtitulo = document.getElementById('navbar_dynamic_subtitle');
      if (elemento_subtitulo) elemento_subtitulo.textContent = `Filtro activo: ${etiqueta_marca}`;
      if (callback_cambio_filtro) callback_cambio_filtro(valor_marca_seleccionada);
    });
  }
}

/**
 * Carga y refleja en pantalla el nombre del usuario autenticado actualmente.
 */
async function cargar_informacion_usuario() {
  const usuario_actual = get_current_user();
  if (!usuario_actual) return;
  try {
    const datos_usuario = await get_user_data(usuario_actual.uid);
    const elemento_nombre = document.getElementById('navbar_display_name');
    if (datos_usuario && elemento_nombre) {
      elemento_nombre.textContent = datos_usuario.display_name || usuario_actual.email?.split('@')[0];
    }
  } catch (error_carga_usuario) {
    console.warn('No se pudo recuperar la información del perfil de usuario:', error_carga_usuario);
  }
}
