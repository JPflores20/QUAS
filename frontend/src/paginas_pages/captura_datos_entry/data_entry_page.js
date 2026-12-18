/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * data_entry_page.js
 * Formulario de captura analítica de muestras para Proyecto QUAS Lab.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { BEER_BRANDS_SPECIFICATIONS } from '../../utilidades_utils/especificaciones_pts/constants.js';
import {
  get_fermentaciones_categories,
  get_reposos_categories,
  get_integrado_categories
} from '../../servicios_datos_services/data_service.js';
import { render_navbar } from '../../componentes_components/interfaz_layout/navbar.js';
import { render_sidebar } from '../../componentes_components/interfaz_layout/sidebar.js';
import { show_toast } from '../../componentes_components/interfaz_layout/toast_notification.js';
import { build_data_entry_page_html } from './data_entry_template.js';
import {
  update_spec_targets,
  recalculate_entry_formulas,
  auto_fill_brand_values
} from './data_entry_calculator.js';
import { handle_entry_form_submit } from './data_entry_submit.js';

export function render_data_entry_page(container_element) {
  const today_iso_date = new Date().toISOString().slice(0, 10);
  const tank_options_list = Array.from({ length: 140 }, (_, tank_index) => String(tank_index + 1));

  container_element.innerHTML = build_data_entry_page_html(today_iso_date, tank_options_list);

  render_navbar(document.getElementById('navbar_container'), {
    title: 'Captura de Muestras Analíticas',
    subtitle: 'Registro de laboratorio con cálculos fisicoquímicos en tiempo real',
    controls_type: 'none'
  });
  render_sidebar(document.getElementById('sidebar_container'));
  setup_entry_form_events(today_iso_date);
}

function setup_entry_form_events(today_iso_date) {
  const process_select = document.getElementById('entry_process');
  const category_select = document.getElementById('entry_category');
  const brand_select = document.getElementById('entry_brand');

  const inputs = {
    tank: document.getElementById('entry_tank'),
    extracto: document.getElementById('entry_extracto'),
    ph: document.getElementById('entry_ph'),
    color: document.getElementById('entry_color'),
    abs_430: document.getElementById('entry_abs_430'),
    emo: document.getElementById('entry_emo'),
    alcohol_peso: document.getElementById('entry_alcohol_peso'),
    alcohol_volumen: document.getElementById('entry_alcohol_volumen')
  };

  const displays = {
    live_er_value: document.getElementById('live_er_value'),
    live_rdf_value: document.getElementById('live_rdf_value'),
    live_rdf_bar: document.getElementById('live_rdf_bar'),
    live_rdf_status: document.getElementById('live_rdf_status')
  };

  const targets = {
    extracto: document.getElementById('target_extracto'),
    ph: document.getElementById('target_ph'),
    color: document.getElementById('target_color'),
    emo: document.getElementById('target_emo'),
    alcohol_peso: document.getElementById('target_alcohol_peso'),
    alcohol_vol: document.getElementById('target_alcohol_vol')
  };

  const sync_categories = () => {
    const process_value = process_select.value;
    let categories = [];
    if (process_value === 'fermentaciones') categories = get_fermentaciones_categories();
    else if (process_value === 'reposos') categories = get_reposos_categories();
    else if (process_value === 'integrado') categories = get_integrado_categories();

    category_select.innerHTML = '';
    const valid_categories = categories.filter(category_item => category_item.id !== 'TODAS' && category_item.id !== 'LISTAS');
    if (valid_categories.length === 0) {
      Object.keys(BEER_BRANDS_SPECIFICATIONS).forEach(brand_key => {
        const option_element = document.createElement('option');
        option_element.value = brand_key;
        option_element.textContent = brand_key;
        category_select.appendChild(option_element);
      });
    } else {
      valid_categories.forEach(category_item => {
        const option_element = document.createElement('option');
        option_element.value = category_item.id;
        option_element.textContent = category_item.label;
        category_select.appendChild(option_element);
      });
    }

    const current_category = category_select.value;
    if (BEER_BRANDS_SPECIFICATIONS[current_category]) {
      brand_select.value = current_category;
    }
    update_spec_targets(brand_select.value, targets);
    recalculate_entry_formulas(inputs, displays);
  };

  process_select?.addEventListener('change', sync_categories);
  category_select?.addEventListener('change', () => {
    if (BEER_BRANDS_SPECIFICATIONS[category_select.value]) {
      brand_select.value = category_select.value;
      update_spec_targets(brand_select.value, targets);
      recalculate_entry_formulas(inputs, displays);
    }
  });

  brand_select?.addEventListener('change', () => {
    update_spec_targets(brand_select.value, targets);
    recalculate_entry_formulas(inputs, displays);
  });

  ['input', 'change'].forEach(event_name => {
    inputs.color?.addEventListener(event_name, () => recalculate_entry_formulas(inputs, displays));
    inputs.extracto?.addEventListener(event_name, () => recalculate_entry_formulas(inputs, displays));
    inputs.emo?.addEventListener(event_name, () => recalculate_entry_formulas(inputs, displays));
    inputs.alcohol_peso?.addEventListener(event_name, () => recalculate_entry_formulas(inputs, displays));
    inputs.alcohol_volumen?.addEventListener(event_name, () => recalculate_entry_formulas(inputs, displays));
  });

  document.getElementById('auto_fill_btn')?.addEventListener('click', () => {
    auto_fill_brand_values(brand_select.value, inputs);
    recalculate_entry_formulas(inputs, displays);
    show_toast(`Valores óptimos de ${brand_select.value} cargados con éxito`, 'info');
  });

  document.getElementById('reset_form_btn')?.addEventListener('click', () => {
    document.getElementById('data_entry_form').reset();
    document.getElementById('entry_date').value = today_iso_date;
    document.getElementById('entry_core').value = 'OK';
    document.getElementById('entry_sap').value = 'OK';
    recalculate_entry_formulas(inputs, displays);
    show_toast('Formulario restablecido', 'info');
  });

  sync_categories();

  document.getElementById('data_entry_form')?.addEventListener('submit', (submit_event) => {
    submit_event.preventDefault();
    handle_entry_form_submit(document.getElementById('data_entry_form'), inputs, today_iso_date);
  });
}
