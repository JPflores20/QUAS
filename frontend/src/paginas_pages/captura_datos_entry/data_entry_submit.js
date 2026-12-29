/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * data_entry_submit.js
 * Construcción del objeto de muestra y guardado asíncrono con validaciones.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { BEER_BRANDS_SPECIFICATIONS } from '../../utilidades_utils/especificaciones_pts/constants.js';
import { save_sample_record } from '../../servicios_datos_services/data_service.js';
import { calculate_abs_430, calculate_rdf } from '../../utilidades_utils/estadistica_spc/analytical_formulas.js';
import { show_toast } from '../../componentes_components/interfaz_layout/toast_notification.js';
import { show_loading_spinner, hide_loading_spinner } from '../../componentes_components/interfaz_layout/loading_spinner.js';
import { navigate_to } from '../../utilidades_utils/nucleo_core/router.js';
import { parsear_numero_seguro } from '../../utilidades_utils/nucleo_core/numeric_parser.js';

/**
 * Valida y envía el registro de muestra analítica al servicio de persistencia.
 * @param {HTMLFormElement} form_element - Formulario DOM
 * @param {Object} inputs - Elementos de entrada de datos
 * @param {string} today_iso_date - Fecha predeterminada
 */
export async function handle_entry_form_submit(form_element, inputs, today_iso_date) {
  const raw_tank = inputs.tank.value.trim();
  if (!raw_tank) {
    show_toast('Por favor especifica el número de tanque (1 al 140)', 'warning');
    inputs.tank.focus();
    return;
  }

  const extracto_num = parsear_numero_seguro(inputs.extracto.value);
  const ph_num = parsear_numero_seguro(inputs.ph.value);
  const color_num = parsear_numero_seguro(inputs.color.value);
  const emo_num = parsear_numero_seguro(inputs.emo.value);
  const alcohol_volumen_num = parsear_numero_seguro(inputs.alcohol_volumen.value);

  if (extracto_num === null || ph_num === null || color_num === null || emo_num === null || alcohol_volumen_num === null) {
    show_toast('Por favor completa los parámetros obligatorios (E.A., pH, Color, EMO, Alcohol)', 'warning');
    return;
  }

  const save_button = document.getElementById('save_entry_button');
  save_button.disabled = true;
  show_loading_spinner('Guardando muestra y actualizando base de datos...');

  const process_key = document.getElementById('entry_process').value;
  const category_select = document.getElementById('entry_category');
  const brand_select = document.getElementById('entry_brand');
  const category_val = category_select.value || brand_select.value || 'CORONA';
  const brand_val = brand_select.value;
  const date_val = document.getElementById('entry_date').value || today_iso_date;
  const shift_val = parseInt(document.getElementById('entry_shift').value, 10) || 1;
  const prefix = process_key.slice(0, 3).toUpperCase();
  const clean_cat = category_val.replace(/[^A-Z0-9]+/g, '_');
  const record_id = `${prefix}_${clean_cat}_MANUAL_${Date.now()}`;

  const new_record = {
    id: record_id,
    excel_row: 1,
    fecha: date_val,
    turno: shift_val,
    tanque: !isNaN(Number(raw_tank)) ? Number(raw_tank) : raw_tank,
    tcc: !isNaN(Number(raw_tank)) ? Number(raw_tank) : raw_tank,
    bbt: !isNaN(Number(raw_tank)) ? Number(raw_tank) : raw_tank,
    marca: BEER_BRANDS_SPECIFICATIONS[brand_val]?.label || brand_val,
    categoria: category_val,
    pestaña: category_val,
    proceso: process_key,
    supervisor_lac: document.getElementById('entry_supervisor').value,
    operador_quas: document.getElementById('entry_analyst').value,
    ea: extracto_num,
    extracto_aparente: extracto_num,
    ph: ph_num,
    color: color_num,
    abs_430: parsear_numero_seguro(inputs.abs_430.value) ?? calculate_abs_430(color_num),
    abs_700: parsear_numero_seguro(document.getElementById('entry_abs_700').value) ?? 0.0100,
    ap: parsear_numero_seguro(inputs.alcohol_peso.value) ?? Number((alcohol_volumen_num / 1.25).toFixed(2)),
    alcohol_peso: parsear_numero_seguro(inputs.alcohol_peso.value) ?? Number((alcohol_volumen_num / 1.25).toFixed(2)),
    av: alcohol_volumen_num,
    alcohol_volumen: alcohol_volumen_num,
    emo: emo_num,
    er: Number(((0.1808 * emo_num) + (0.8192 * extracto_num)).toFixed(2)),
    rdf: calculate_rdf(emo_num, extracto_num),
    fd: parsear_numero_seguro(document.getElementById('entry_fd').value),
    core: document.getElementById('entry_core').value,
    sap: document.getElementById('entry_sap').value,
    observaciones: document.getElementById('entry_notes').value.trim() || null,
    _creado_en: new Date().toISOString()
  };

  try {
    await save_sample_record({ process_name: process_key, record: new_record });
    hide_loading_spinner();
    show_toast(`¡Muestra de ${category_val} registrada con éxito!`, 'success');
    setTimeout(() => navigate_to(`/${process_key}`), 500);
  } catch (error_instance) {
    hide_loading_spinner();
    save_button.disabled = false;
    show_toast(`Error al registrar la muestra: ${error_instance.message}`, 'error');
  }
}
