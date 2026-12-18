/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * process_parity_and_seal.test.js
 * Valida: sello de autoría auto-restaurable + marca de agua PNG, PTS Extracto Real (ER),
 * agrupación de equipos TK/BBT/TCC, tabla de tendencia por proceso y montaje DOM vivo.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  verify_author_seal,
  enforce_badge_visibility,
  stamp_author_watermark_on_canvas,
  get_author_seal_text,
  AUTHOR_FULL_NAME
} from '../src/utilidades_utils/seguridad_security/dom_author_seal.js';
import { get_correlation_variables } from '../src/utilidades_utils/especificaciones_pts/constants.js';
import { get_brand_specifications_master } from '../src/utilidades_utils/especificaciones_pts/quality_brand_normalizer.js';
import { render_general_params_html } from '../src/utilidades_utils/graficas_charts/chart_inspector_record_cards.js';
import { agrupar_muestras_por_equipo, formatear_etiqueta_equipo } from '../src/utilidades_utils/graficas_charts/chart_equipment_groups.js';
import { build_trend_data_table } from '../src/paginas_pages/tablero_dashboard/modal_analisis/home_modal_table_series.js';
import { build_bivariate_regression_table } from '../src/paginas_pages/tablero_dashboard/modal_analisis/home_modal_table_spc.js';
import { mount_modal_chart_container } from '../src/paginas_pages/tablero_dashboard/modal_analisis/home_modal_chart_mount.js';
import { sanitizar_valor_fisico_parametro } from '../src/utilidades_utils/especificaciones_pts/value_sanitizer.js';
import { calcular_limites_eje_y_box } from '../src/utilidades_utils/graficas_charts/chart_box_stats.js';
import { calcular_limites_encuadre } from '../src/utilidades_utils/graficas_charts/chart_bounds_helper.js';
import { resolve_indicator_spec_for_record } from '../src/utilidades_utils/graficas_charts/chart_trend_tooltip.js';
import { generar_html_tarjetas_primarias } from '../src/paginas_pages/tablero_dashboard/plantillas_templates/home_template_cards_primary.js';
import { attach_horizontal_chart_navigator } from '../src/utilidades_utils/graficas_charts/chart_navigator.js';

function crear_documento_mock() {
  const metas = [];
  const crear_elemento = (tag) => ({
    tagName: tag, id: '', textContent: '', parentNode: null, attrs: {}, children: [], className: '', innerHTML: '', dataset: {}, hidden: false,
    style: {
      props: {},
      getPropertyValue(nombre) { return this.props[nombre] || ''; },
      set cssText(valor) {
        valor.split(';').forEach((decl) => {
          const [nombre, ...resto] = decl.split(':');
          if (nombre && resto.length) this.props[nombre.trim()] = resto.join(':').replace('!important', '').trim();
        });
      }
    },
    setAttribute(clave, valor) { this.attrs[clave] = valor; },
    getAttribute(clave) { return this.attrs[clave] ?? null; },
    removeAttribute(clave) { delete this.attrs[clave]; },
    appendChild(hijo) { hijo.parentNode = this; this.children.push(hijo); return hijo; }
  });
  const body = crear_elemento('body');
  const head = Object.assign(crear_elemento('head'), {
    querySelector: () => metas[0] || null,
    appendChild(meta) { metas.push(meta); return meta; }
  });
  return { body, head, metas, createElement: crear_elemento, getElementById: (id) => body.children.find(el => el.id === id) || null };
}

test('Sello de autoría y marca de agua PNG: se restauran si los borran, ocultan o editan', () => {
  const doc = crear_documento_mock();
  assert.equal(verify_author_seal(doc), true, 'Primera ejecución debe crear el sello');
  assert.equal(verify_author_seal(doc), false, 'Sin manipulación no debe tocar el DOM (evita ciclos)');

  const sello = doc.getElementById('quas_author_seal');
  assert.ok(sello.textContent.includes(AUTHOR_FULL_NAME));
  assert.equal(sello.style.getPropertyValue('right'), '10px', 'Debe ubicarse abajo a la derecha sin tapar el sidebar');
  assert.equal(doc.metas[0].getAttribute('content'), AUTHOR_FULL_NAME);

  sello.style.props.display = 'none';
  assert.equal(verify_author_seal(doc), true);
  assert.equal(doc.getElementById('quas_author_seal').style.getPropertyValue('display'), 'inline-flex');

  sello.textContent = 'Alterado';
  verify_author_seal(doc);
  assert.equal(sello.textContent, get_author_seal_text());

  const placa_oculta = { hidden: true, style: { display: 'none', visibility: 'hidden', opacity: '0' } };
  assert.equal(enforce_badge_visibility(placa_oculta), true);
  assert.equal(placa_oculta.hidden, false);
  assert.equal(placa_oculta.style.visibility, 'visible');

  let texto_estampado = '';
  const canvas_mock = {
    width: 1200, height: 800,
    getContext: () => ({ save() {}, restore() {}, measureText: () => ({ width: 420 }), fillRect() {}, strokeRect() {}, fillText(t) { texto_estampado = t; } })
  };
  assert.equal(stamp_author_watermark_on_canvas(canvas_mock), true);
  assert.ok(texto_estampado.includes(AUTHOR_FULL_NAME));
});

test('Fermentaciones, Reposos e Integrado: PTS oficiales y correlaciones por proceso', () => {
  const corona_ferm = get_brand_specifications_master('CORONA', 'fermentaciones');
  const corona_rep = get_brand_specifications_master('CORONA', 'reposos');
  const corona_bbt = get_brand_specifications_master('CORONA', 'integrado');
  assert.equal(corona_ferm.extracto_aparente?.min, 3.90);
  assert.equal(corona_rep.extracto_aparente?.min, 3.84);
  assert.equal(corona_bbt.co2?.min, 2.65);

  ['mostos', 'fermentaciones', 'reposos', 'integrado', 'Todos'].forEach((proceso) => {
    const variables = get_correlation_variables(proceso);
    assert.ok(variables.length >= 5 && variables.length <= 6);
  });
  assert.ok(get_correlation_variables('reposos').includes('extracto_real'));
  assert.ok(get_correlation_variables('integrado').includes('co2'));
});

test('Equipos y Tablas de Tendencia: soporte TK/BBT sin prefijos duplicados ni NaN', () => {
  assert.equal(formatear_etiqueta_equipo({ tanque: 'TK-12' }, 'fermentaciones'), 'TK-12');
  assert.equal(formatear_etiqueta_equipo({ bbt: '45' }, 'integrado'), 'BBT-45');
  assert.equal(formatear_etiqueta_equipo({ tanque: 'F-7' }, 'integrado'), 'F-7');
  assert.equal(formatear_etiqueta_equipo({ tcc: '106' }, 'mostos'), 'TCC 106');

  const regs_bbt = [{ bbt: 'BBT 6', marca: 'CORONA', turno: 1, fecha: '2026-03-10' }, { bbt: 'F-7', marca: 'CORONA', turno: 2, fecha: '2026-03-11' }];
  const grupos_bbt = agrupar_muestras_por_equipo(regs_bbt, [2.71, 2.68], 'integrado');
  assert.equal(grupos_bbt.length, 2);
  assert.equal(grupos_bbt[0].label, 'BBT 6');
  assert.equal(grupos_bbt[1].label, 'F-7');

  const html_tabla_bbt = build_trend_data_table({
    proceso: 'integrado', parameter_key: 'extracto_aparente', unit: '°P',
    values: [2.71, 2.68], labels: ['BBT-6', 'F-7'], raw_records: regs_bbt, limits: { min: 2.45, max: 2.95 }
  });
  assert.ok(html_tabla_bbt.includes('BBT / Equipo') && html_tabla_bbt.includes('Marca') && html_tabla_bbt.includes('2026-03-10'));
  assert.ok(!html_tabla_bbt.includes('TK-undefined') && !html_tabla_bbt.includes('TK-TK-'));
});

test('Cajón de detalle y montaje de modal en DOM vivo', () => {
  const html_reposo = render_general_params_html({ marca: 'CORONA', proceso: 'reposos', ea: 4.3, ph: 4.1, ea_proy: 2.7, av_proy: 4.5 }, 'reposos');
  assert.ok(html_reposo.includes('EA Proyectado (GOB)') && html_reposo.includes('detail_param_ok'));

  const html_integrado = render_general_params_html({ marca: 'CORONA', proceso: 'integrado', ea: 2.7, co2: 2.75, turbiedad: 60, o2: 20 }, 'integrado');
  assert.ok(html_integrado.includes('CO2') && html_integrado.includes('detail_param_out'));

  const crear = () => ({ children: [], style: {}, dataset: {}, className: '', id: '', innerHTML: '', appendChild(hijo) { this.children.push(hijo); return hijo; } });
  const documento_previo = globalThis.document;
  globalThis.document = { createElement: crear };
  try {
    let hijos_al_adjuntar = -1;
    const panel = { appendChild(nodo) { hijos_al_adjuntar = nodo.children.length; return nodo; } };
    const sencillo = mount_modal_chart_container(panel, 'chart_trend', false);
    assert.ok(sencillo.canvas_element && !sencillo.xs_host && hijos_al_adjuntar === 3);
  } finally {
    globalThis.document = documento_previo;
  }
});

test('Sanitización física y encuadre robusto: outliers o celdas 480/46050 jamás aplastan gráficas', () => {
  assert.equal(sanitizar_valor_fisico_parametro('ph', 480), 4.8);
  assert.equal(sanitizar_valor_fisico_parametro('ph', 48), 4.8);
  assert.equal(sanitizar_valor_fisico_parametro('ph', 46050), null);
  assert.equal(sanitizar_valor_fisico_parametro('ph', 0), null);
  assert.equal(sanitizar_valor_fisico_parametro('color', 345), 3.45);
  assert.equal(sanitizar_valor_fisico_parametro('emo', 1790), 17.9);

  const lim_box = calcular_limites_eje_y_box(
    [{ n: 500, min: 1.16, q1: 4.05, median: 4.18, mean: 4.19, q3: 4.30, max: 48.0 }],
    true, 3.90, 4.30
  );
  assert.ok(lim_box.min > 3.5 && lim_box.max < 4.7, `Box Plot no debe aplastarse por max=48: ${JSON.stringify(lim_box)}`);

  const serie_y = [...Array.from({ length: 40 }, (_, i) => 4.0 + (i % 5) * 0.08), 11.5];
  const enc = calcular_limites_encuadre(serie_y.map((_, i) => i + 1), serie_y);
  assert.ok(enc.view_max_y < 5.0 && enc.bound_max_y > 11.0, `Vista inicial robusta con zoom out disponible: ${JSON.stringify(enc)}`);
});

test('Paginación >30k filas, prioridad GOB, subtítulo equipo y reset seguro', () => {
  const n_gran = 30000;
  const vals = Array.from({ length: n_gran }, (_, i) => 2.6 + (i % 5) * 0.05);
  const regs = Array.from({ length: n_gran }, (_, i) => ({ bbt: `BBT-${(i % 20) + 1}`, marca: 'CORONA', proceso: 'integrado' }));
  const html_p2 = build_trend_data_table({ proceso: 'integrado', parameter_key: 'extracto_aparente', unit: '°P', values: vals, labels: [], raw_records: regs, limits: { min: 2.45, max: 2.95 } }, { page: 2 });
  assert.equal((html_p2.match(/<tr data-orig-idx=/g) || []).length, 200, 'Solo renderiza 200 filas por página');
  assert.ok(html_p2.includes('data-orig-idx="200"') && html_p2.includes('Página <strong>2</strong> de <strong>150</strong>'));

  const html_reg = build_bivariate_regression_table({ proceso: 'integrado', parameter_key: 'extracto_aparente', unit: '°P', values: vals, raw_records: regs }, { page: 1 });
  assert.equal((html_reg.match(/<tr data-orig-idx=/g) || []).length, 200);

  const esp_gob = resolve_indicator_spec_for_record({ marca: 'CORONA', proceso: 'fermentaciones' }, 'integrado', 'extracto_aparente');
  assert.ok(esp_gob.min <= 2.7 && esp_gob.max >= 2.7, `GOB debe usar límites Integrado y no Fermentación: ${JSON.stringify(esp_gob)}`);
  const html_gob = render_general_params_html({ marca: 'CORONA', proceso: 'fermentaciones', ea_gob: 2.7 }, 'fermentaciones');
  assert.ok(html_gob.includes('EA Proyectado (GOB)') && html_gob.includes('detail_param_ok'));

  assert.ok(generar_html_tarjetas_primarias().includes('id="subtitle_box_equipment"'));

  const g_destruida = { ctx: {}, canvas: { addEventListener() {} }, data: { labels: ['A', 'B', 'C'], datasets: [{ data: [1, 2, 3] }] }, options: { scales: { x: {} } }, update() {}, resetZoom() { throw new Error('no debe invocarse'); } };
  const cont_mock = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  attach_horizontal_chart_navigator(cont_mock, g_destruida, 3, { default_window: 2 });
  g_destruida.ctx = null;
  g_destruida.canvas = null;
  assert.doesNotThrow(() => g_destruida._quas_reset_zoom(), 'Reset sobre gráfica destruida no debe lanzar TypeError');
});
