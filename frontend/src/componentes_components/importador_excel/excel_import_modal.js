/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * excel_import_modal.js
 * Modal interactivo para sincronización y carga de archivos Excel en QUAS Lab.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import * as XLSX from 'xlsx';
import { show_toast } from '../interfaz_layout/toast_notification.js';
import { idb_get_dataset } from '../../servicios_datos_services/storage_service.js';
import {
  build_excel_import_modal_html,
  build_smart_sync_banner_html,
  build_sheets_summary_pills_html
} from './excel_import_template.js';
import { parse_excel_workbook, detect_process_name } from './excel_import_parser.js';
import { upload_parsed_excel_dataset } from './excel_import_uploader.js';

export function open_excel_import_modal() {
  const existing_modal = document.getElementById('excel_import_modal');
  if (existing_modal) existing_modal.remove();

  document.body.insertAdjacentHTML('beforeend', build_excel_import_modal_html());

  const modal_element = document.getElementById('excel_import_modal');
  const file_input = document.getElementById('excel_file_input');
  const dropzone_element = document.getElementById('excel_dropzone');
  const preview_area = document.getElementById('import_preview_area');
  const confirm_button = document.getElementById('confirm_upload_btn');
  const progress_box = document.getElementById('import_progress_box');
  const progress_text = document.getElementById('import_progress_text');

  let parsed_data_result = null;

  const close_modal = () => modal_element?.remove();
  document.getElementById('close_import_modal_btn')?.addEventListener('click', close_modal);
  document.getElementById('cancel_import_btn')?.addEventListener('click', close_modal);

  dropzone_element.addEventListener('click', () => file_input.click());
  dropzone_element.addEventListener('dragover', (drag_event) => {
    drag_event.preventDefault();
    dropzone_element.classList.add('dropzone_active');
  });
  dropzone_element.addEventListener('dragleave', () => dropzone_element.classList.remove('dropzone_active'));
  dropzone_element.addEventListener('drop', (drop_event) => {
    drop_event.preventDefault();
    dropzone_element.classList.remove('dropzone_active');
    if (drop_event.dataTransfer.files && drop_event.dataTransfer.files.length > 0) {
      process_uploaded_file(drop_event.dataTransfer.files[0]);
    }
  });

  file_input.addEventListener('change', (change_event) => {
    if (change_event.target.files && change_event.target.files.length > 0) {
      process_uploaded_file(change_event.target.files[0]);
    }
  });

  function process_uploaded_file(file_object) {
    document.getElementById('preview_filename').textContent = file_object.name;
    progress_box.style.display = 'block';
    progress_text.textContent = `Leyendo ${file_object.name}...`;
    preview_area.style.display = 'none';
    confirm_button.disabled = true;

    const file_reader = new FileReader();
    file_reader.onload = async (load_event) => {
      try {
        const file_bytes = new Uint8Array(load_event.target.result);
        const workbook_instance = XLSX.read(file_bytes, { type: 'array', cellDates: true });
        await handle_workbook_preview(workbook_instance, file_object.name);
      } catch (read_error) {
        progress_box.style.display = 'none';
        show_toast(`Error al leer Excel: ${read_error.message}`, 'error');
      }
    };
    file_reader.readAsArrayBuffer(file_object);
  }

  async function handle_workbook_preview(workbook_instance, filename) {
    let existing_records = [];
    const detected_proc = detect_process_name(filename, workbook_instance?.SheetNames || []);

    existing_records = window.__quas_runtime_data?.[detected_proc] || [];
    if (existing_records.length === 0) {
      try {
        existing_records = (await idb_get_dataset(detected_proc)) || [];
      } catch (storage_error) {
        existing_records = [];
      }
    }

    parsed_data_result = parse_excel_workbook(workbook_instance, filename, existing_records);

    document.getElementById('preview_process').textContent = parsed_data_result.process_name.toUpperCase();
    document.getElementById('preview_sheets_count').textContent = parsed_data_result.sheets_summary.length;

    const sync_container = document.getElementById('smart_sync_container');
    const is_reupload = existing_records.length > 0;
    if (sync_container) {
      sync_container.innerHTML = build_smart_sync_banner_html({
        is_reupload,
        new_records_count: parsed_data_result.new_records.length,
        modified_records_count: parsed_data_result.modified_records.length,
        unchanged_records_count: parsed_data_result.unchanged_records.length,
        full_records_count: parsed_data_result.full_records.length
      });
    }

    const list_container = document.getElementById('sheets_summary_list');
    list_container.innerHTML = build_sheets_summary_pills_html(parsed_data_result.sheets_summary);

    progress_box.style.display = 'none';
    preview_area.style.display = 'block';
    confirm_button.disabled = false;

    if (is_reupload) {
      const changes_count = parsed_data_result.new_records.length + parsed_data_result.modified_records.length;
      confirm_button.innerHTML = changes_count > 0
        ? `⚡ Actualizar Base de Datos (${changes_count} cambios detectados)`
        : `🔄 Datos al día (Re-guardar ${parsed_data_result.full_records.length.toLocaleString()} filas)`;
    } else {
      confirm_button.innerHTML = `🚀 Cargar Base de Datos (${parsed_data_result.full_records.length.toLocaleString()} registros)`;
    }
  }

  confirm_button.addEventListener('click', async () => {
    if (!parsed_data_result) return;
    confirm_button.disabled = true;
    progress_box.style.display = 'block';
    progress_text.textContent = 'Guardando en base de datos de alta capacidad (IndexedDB)...';

    try {
      await upload_parsed_excel_dataset(parsed_data_result, progress_text, close_modal);
    } catch (save_error) {
      show_toast(`Error al procesar archivo: ${save_error.message}`, 'error');
      progress_box.style.display = 'none';
      confirm_button.disabled = false;
    }
  });
}
