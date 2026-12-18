/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * ==============================================================================
 * 
 * semaphorization_and_monitoreos.test.js
 * Pruebas unitarias completas de semaforización analítica y columnas de Monitoreos / Integrado.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { renderizar_celda_tabla } from '../src/componentes_components/tablas_tables/dynamic_table_cells.js';
import { get_brand_specifications_master, evaluate_value_semaphorization } from '../src/utilidades_utils/especificaciones_pts/quality_semaphorization.js';

test('Semaforización Monitoreos: EMO DIL evalúa con norma Gobierno/Dilución (11.30°P es Verde)', () => {
  const specs_reposo = get_brand_specifications_master('CORONA', 'reposos');
  const specs_gob = get_brand_specifications_master('CORONA', 'integrado');
  const fila = { marca: 'CORONA', emo_dil: 11.30 };
  const col = { key: 'emo_dil', label: 'EMO DIL' };

  const html = renderizar_celda_tabla(fila, col, specs_reposo, specs_gob);
  assert.ok(html.includes('cell_in_range'), `EMO DIL 11.30 debe ser verde, obtenido: ${html}`);
  assert.ok(!html.includes('cell_out_of_range'), 'EMO DIL 11.30 no debe ser rojo');
});

test('Semaforización Monitoreos: EA GOB, AP GOB, AV GOB y COL PROY están coloreados y dentro de norma', () => {
  const specs_reposo = get_brand_specifications_master('CORONA', 'reposos');
  const specs_gob = get_brand_specifications_master('CORONA', 'integrado');

  const fila = {
    marca: 'CORONA',
    ea_gob: 2.65,
    ap_gob: 3.72,
    av_gob: 4.78,
    col_proy: 3.05,
    av_proy: 4.58
  };

  const html_ea_gob = renderizar_celda_tabla(fila, { key: 'ea_gob', label: 'EA GOB' }, specs_reposo, specs_gob);
  assert.ok(html_ea_gob.includes('cell_in_range'), `EA GOB debe ser verde: ${html_ea_gob}`);

  const html_ap_gob = renderizar_celda_tabla(fila, { key: 'ap_gob', label: 'AP GOB' }, specs_reposo, specs_gob);
  assert.ok(html_ap_gob.includes('cell_in_range'), `AP GOB debe estar coloreado y verde: ${html_ap_gob}`);

  const html_av_gob = renderizar_celda_tabla(fila, { key: 'av_gob', label: 'AV GOB' }, specs_reposo, specs_gob);
  assert.ok(html_av_gob.includes('cell_in_range'), `AV GOB debe estar coloreado y verde: ${html_av_gob}`);

  const html_col_proy = renderizar_celda_tabla(fila, { key: 'col_proy', label: 'COL PROY' }, specs_reposo, specs_gob);
  assert.ok(html_col_proy.includes('cell_in_range'), `COL PROY debe estar coloreado y verde: ${html_col_proy}`);

  const html_av_proy = renderizar_celda_tabla(fila, { key: 'av_proy', label: 'A/V' }, specs_reposo, specs_gob);
  assert.ok(html_av_proy.includes('cell_in_range'), `A/V proyectado debe estar coloreado y verde: ${html_av_proy}`);
});

test('Semaforización Integrado: CO2, Turbiedad y O2 se evalúan correctamente', () => {
  const specs_integrado = get_brand_specifications_master('MODELO', 'integrado');
  const fila = { marca: 'MODELO', co2: 2.70, turbiedad: 14, o2: 10 };

  const html_co2 = renderizar_celda_tabla(fila, { key: 'co2', label: 'CO2 (%v/v)' }, specs_integrado);
  assert.ok(html_co2.includes('cell_in_range'), `CO2 debe ser verde: ${html_co2}`);

  const html_turb = renderizar_celda_tabla(fila, { key: 'turbiedad', label: 'TURBIEDAD' }, specs_integrado);
  assert.ok(html_turb.includes('cell_in_range'), `Turbiedad debe ser verde: ${html_turb}`);

  const html_o2 = renderizar_celda_tabla(fila, { key: 'o2', label: 'Oxígeno disuelto, ppb' }, specs_integrado);
  assert.ok(html_o2.includes('cell_in_range'), `O2 debe ser verde: ${html_o2}`);
});

test('Tratamiento de ceros en fórmulas: valor 0 se muestra neutral/sin evaluar sin pintar rojo', () => {
  const specs_reposo = get_brand_specifications_master('CORONA', 'reposos');
  const fila = { marca: 'CORONA', ea: 0, emo: 0 };

  const html_ea = renderizar_celda_tabla(fila, { key: 'ea', label: 'EA' }, specs_reposo);
  assert.ok(!html_ea.includes('cell_out_of_range'), `EA con valor 0 no debe ser rojo: ${html_ea}`);

  const html_emo = renderizar_celda_tabla(fila, { key: 'emo', label: 'EMO' }, specs_reposo);
  assert.ok(!html_emo.includes('cell_out_of_range'), `EMO con valor 0 no debe ser rojo: ${html_emo}`);
});

test('Valores fuera de especificación: se marcan correctamente en rojo', () => {
  const specs_gob = get_brand_specifications_master('CORONA', 'integrado');
  const fila = { marca: 'CORONA', ea_gob: 5.50, co2: 3.50 };

  const html_ea = renderizar_celda_tabla(fila, { key: 'ea_gob', label: 'EA GOB' }, specs_gob, specs_gob);
  assert.ok(html_ea.includes('cell_out_of_range'), `EA GOB fuera de norma debe ser rojo: ${html_ea}`);

  const html_co2 = renderizar_celda_tabla(fila, { key: 'co2', label: 'CO2' }, specs_gob);
  assert.ok(html_co2.includes('cell_out_of_range'), `CO2 3.50 fuera de norma debe ser rojo: ${html_co2}`);
});

test('Semaforización ER (Extracto Real): coloreado idéntico a Excel en Monitoreos', () => {
  const specs_reposo = get_brand_specifications_master('CORONA', 'reposos');

  // Caso verde óptimo en rango [4.20 - 7.50]
  const fila_verde = { marca: 'CORONA', er: 6.70 };
  const html_verde = renderizar_celda_tabla(fila_verde, { key: 'er', label: 'ER' }, specs_reposo);
  assert.ok(html_verde.includes('cell_in_range'), `ER 6.70 debe ser verde: ${html_verde}`);

  // Caso cerca de límite / amarillo en rango [7.51 - 7.90]
  const fila_amarillo = { marca: 'MODELO', er: 7.53 };
  const html_amarillo = renderizar_celda_tabla(fila_amarillo, { key: 'er', label: 'ER' }, specs_reposo);
  assert.ok(html_amarillo.includes('cell_near_limit'), `ER 7.53 debe ser amarillo: ${html_amarillo}`);

  // Caso fuera de rango / rojo <= 3.79 (como Michelob 2.44 en Excel)
  const fila_rojo = { marca: 'MICHELOB', er: 2.44 };
  const html_rojo = renderizar_celda_tabla(fila_rojo, { key: 'er', label: 'ER' }, specs_reposo);
  assert.ok(html_rojo.includes('cell_out_of_range'), `ER 2.44 debe ser rojo: ${html_rojo}`);

  // Caso cero en fórmula: neutral
  const fila_cero = { marca: 'CORONA', er: 0 };
  const html_cero = renderizar_celda_tabla(fila_cero, { key: 'er', label: 'ER' }, specs_reposo);
  assert.ok(!html_cero.includes('cell_out_of_range'), `ER 0 no debe ser rojo: ${html_cero}`);
});

test('Liberaciones CI, RCI, CORE y SAP: insignias verdes para OK y rojas para NO OK', () => {
  const specs = get_brand_specifications_master('CORONA', 'integrado');
  const fila_ok = { ci: 'OK', rci: 'OK', core: 'OK', sap: 'OK' };
  const fila_no_ok = { ci: 'NO OK', rci: 'NO', core: 'NO CORE', sap: 'RECHAZADO' };

  // CI OK vs NO OK
  const html_ci_ok = renderizar_celda_tabla(fila_ok, { key: 'ci', label: 'CI' }, specs);
  assert.ok(html_ci_ok.includes('#10b981'), `CI OK debe tener badge verde: ${html_ci_ok}`);

  const html_ci_no = renderizar_celda_tabla(fila_no_ok, { key: 'ci', label: 'CI' }, specs);
  assert.ok(html_ci_no.includes('#ef4444'), `CI NO OK debe tener badge rojo: ${html_ci_no}`);

  // RCI OK vs NO
  const html_rci_ok = renderizar_celda_tabla(fila_ok, { key: 'rci', label: 'RCI' }, specs);
  assert.ok(html_rci_ok.includes('#10b981'), `RCI OK debe tener badge verde: ${html_rci_ok}`);

  const html_rci_no = renderizar_celda_tabla(fila_no_ok, { key: 'rci', label: 'RCI' }, specs);
  assert.ok(html_rci_no.includes('#ef4444'), `RCI NO debe tener badge rojo: ${html_rci_no}`);

  // SAP OK vs RECHAZADO
  const html_sap_ok = renderizar_celda_tabla(fila_ok, { key: 'sap', label: 'LIBERADO EN SAP' }, specs);
  assert.ok(html_sap_ok.includes('#10b981'), `SAP OK debe tener badge verde: ${html_sap_ok}`);

  const html_sap_no = renderizar_celda_tabla(fila_no_ok, { key: 'sap', label: 'LIBERADO EN SAP' }, specs);
  assert.ok(html_sap_no.includes('#ef4444'), `SAP RECHAZADO debe tener badge rojo: ${html_sap_no}`);
});

test('Semaforización EBC: escala con conversión ASBC a EBC y tolera ceros de fórmula', () => {
  const specs_ferm = get_brand_specifications_master('CORONA', 'fermentaciones');
  
  // Color ASBC de Corona es [4.45 - 5.25], EBC = Color * 1.97 -> [8.76 - 10.34]
  const fila_ebc_optimo = { marca: 'CORONA', ebc: 9.50 };
  const html_ebc = renderizar_celda_tabla(fila_ebc_optimo, { key: 'ebc', label: 'EBC' }, specs_ferm);
  assert.ok(html_ebc.includes('cell_in_range'), `EBC 9.50 debe ser verde óptimo: ${html_ebc}`);

  // EBC cero en fórmula no debe ser rojo
  const fila_ebc_cero = { marca: 'CORONA', ebc: 0 };
  const html_ebc_cero = renderizar_celda_tabla(fila_ebc_cero, { key: 'ebc', label: 'EBC' }, specs_ferm);
  assert.ok(!html_ebc_cero.includes('cell_out_of_range'), `EBC 0 no debe ser rojo: ${html_ebc_cero}`);
});


