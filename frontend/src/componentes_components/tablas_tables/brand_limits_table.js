/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * brand_limits_table.js
 * Componente Interactivo: Tabla Maestra de Especificaciones, Límites PTS y Semáforos.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  get_brand_specifications_master,
  get_active_parameter_specification,
  normalize_brand_key,
  normalize_process_key
} from '../../utilidades_utils/especificaciones_pts/quality_semaphorization.js';
import { format_param_name } from '../../paginas_pages/tablero_dashboard/home_data_extractor.js';
import {
  build_limit_table_row_html,
  build_limits_card_html
} from './brand_limits_table_template.js';
import { parsear_numero_seguro } from '../../utilidades_utils/nucleo_core/numeric_parser.js';

// Parámetros analíticos activos en la tabla (amargo oculto temporalmente a solicitud del usuario)
const PARAMETER_KEYS = [
  'extracto_aparente', 'ph', 'color', 'alcohol_volumen',
  'alcohol_peso', 'emo', 'fr', 'rdf', 'co2', 'turbidez', 'o2', 'aire'
];

/**
 * Renderiza la tabla interactiva de límites y semáforos dentro del contenedor dado
 * @param {HTMLElement} container_el 
 * @param {Object} options
 */
export function render_brand_limits_table(container_el, options = {}) {
  if (!container_el) return;

  const {
    brand_name = 'CORONA',
    process_type = 'fermentaciones',
    custom_limits = {},
    on_limits_change = () => {},
    on_reset_limits = () => {}
  } = options;

  const brand_key = normalize_brand_key(brand_name);
  const proc = normalize_process_key(process_type);
  const master_specs = get_brand_specifications_master(brand_key, proc);
  const available_params = PARAMETER_KEYS.filter(k => master_specs[k] !== undefined);

  let has_any_custom = false;
  available_params.forEach(param_key => {
    const custom_key = `${proc}_${brand_key}_${param_key}`;
    if (custom_limits && custom_limits[custom_key]) has_any_custom = true;
  });

  const proc_title = proc === 'mostos' ? 'Mostos' : (proc === 'integrado' ? 'Integrado (BBT / Envasado)' : (proc === 'reposos' ? 'Reposos' : 'Fermentaciones'));
  const rows_html = available_params.map(param_key =>
    build_limit_table_row_html(param_key, brand_key, proc, custom_limits)
  ).join('');

  container_el.innerHTML = build_limits_card_html({ brand_name, proc_title, has_any_custom, rows_html });

  // 1. Manejo de inputs editables
  container_el.querySelectorAll('.limit_table_input').forEach(input_el => {
    const handle_edit = () => {
      const param_key = input_el.dataset.param;
      const field = input_el.dataset.field;
      const custom_key = `${proc}_${brand_key}_${param_key}`;
      const raw_val = input_el.value.trim();
      const num_val = parsear_numero_seguro(raw_val);

      const active_spec = get_active_parameter_specification(brand_key, param_key, proc, custom_limits);
      custom_limits[custom_key] = {
        min: active_spec.min, target: active_spec.target, max: active_spec.max,
        ...(custom_limits[custom_key] || {})
      };

      if (num_val !== null && !isNaN(num_val)) {
        custom_limits[custom_key][field] = num_val;
        input_el.classList.add('input_customized');
      } else {
        custom_limits[custom_key][field] = null;
        input_el.classList.remove('input_customized');
      }      on_limits_change(param_key, custom_limits[custom_key]);
    };

    input_el.addEventListener('change', handle_edit);
    input_el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        input_el.blur();
        handle_edit();
      }
    });
  });

  // 2. Restablecer parámetro individual
  container_el.querySelectorAll('.btn_reset_param_row').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const param_key = btn.dataset.param;
      delete custom_limits[`${proc}_${brand_key}_${param_key}`];      on_reset_limits(param_key);
    });
  });

  // 3. Restablecer toda la marca
  container_el.querySelector('#btn_reset_all_brand_limits')?.addEventListener('click', () => {
    available_params.forEach(param_key => {
      delete custom_limits[`${proc}_${brand_key}_${param_key}`];
    });    on_reset_limits('ALL');
  });

  // 4. Toggle colapsar/expandir tabla
  const btn_toggle = container_el.querySelector('#btn_toggle_limits_table');
  const table_body = container_el.querySelector('#brand_limits_table_body');
  const icon_toggle = container_el.querySelector('#icon_toggle_table');
  const text_toggle = container_el.querySelector('#text_toggle_table');
  btn_toggle?.addEventListener('click', () => {
    const is_hidden = table_body.style.display === 'none';
    table_body.style.display = is_hidden ? 'block' : 'none';
    if (icon_toggle) icon_toggle.textContent = is_hidden ? '▲' : '▼';
    if (text_toggle) text_toggle.textContent = is_hidden ? 'Ocultar Tabla' : 'Ver Tabla de Límites';
  });
}
