/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * pts_catalog_integrado.js
 * Catálogo Maestro de Especificaciones Oficiales (PTS) para Integrado / BBT / Cerveza Terminada.
 * Sincronizado al 100% con Módulos 1, 2 y 3 (CatalogoPTS BBT / Gobierno).
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { pts_spec, build_bbt_brand, BBT_DEFAULTS } from './pts_spec_builders.js';
import { PTS_INTEGRADO_EXTRA } from './pts_catalog_integrado_extra.js';

export const PTS_INTEGRADO = {
  CORONA: build_bbt_brand('Corona Nacional', {
    ea: pts_spec(2.30, 2.45, 2.70, 2.95, 3.10, '°P'),
    ph: pts_spec(3.95, 4.00, 4.20, 4.40, 4.45, 'pH'),
    color: pts_spec(2.50, 2.60, 3.00, 3.40, 3.50, '°ASBC'),
    av: pts_spec(4.18, 4.38, 4.58, 4.78, 4.98, '% v/v'),
    emo: pts_spec(11.00, 11.05, 11.30, 11.55, 11.60, '°P'),
    rdf: pts_spec(61.0, 62.0, 63.0, 64.0, 65.0, '%'),
    amargo: pts_spec(15.0, 16.0, 18.0, 20.0, 21.0, 'IBU')
  }),
  'CORONA E': build_bbt_brand('Corona Europa', {
    ea: pts_spec(2.30, 2.45, 2.70, 2.95, 3.10, '°P'),
    ph: pts_spec(3.95, 4.00, 4.20, 4.40, 4.45, 'pH'),
    color: pts_spec(2.50, 2.60, 3.00, 3.40, 3.50, '°ASBC'),
    av: pts_spec(4.18, 4.38, 4.58, 4.78, 4.98, '% v/v'),
    emo: pts_spec(11.00, 11.05, 11.30, 11.55, 11.60, '°P'),
    rdf: pts_spec(61.0, 62.0, 63.0, 64.0, 65.0, '%'),
    amargo: pts_spec(15.0, 16.0, 18.0, 20.0, 21.0, 'IBU')
  }),
  'CORONA LIGHT': build_bbt_brand('Corona Light / Shine', {
    ea: pts_spec(1.10, 1.25, 1.50, 1.75, 1.90, '°P'),
    ph: pts_spec(3.95, 4.00, 4.20, 4.40, 4.45, 'pH'),
    color: pts_spec(2.50, 2.60, 3.00, 3.40, 3.50, '°ASBC'),
    av: pts_spec(3.00, 3.20, 3.40, 3.60, 3.80, '% v/v'),
    emo: pts_spec(-999, 7.70, 8.00, 8.30, 999, '°P'),
    rdf: pts_spec(-999, 64.0, 66.0, 68.0, 999, '%'),
    amargo: pts_spec(11.0, 12.0, 14.0, 16.0, 17.0, 'IBU')
  }),
  'COR GOLDEN LIGHT': build_bbt_brand('Corona Golden Light', {
    ea: pts_spec(0.85, 1.00, 1.25, 1.50, 1.65, '°P'),
    ph: pts_spec(3.95, 4.00, 4.20, 4.40, 4.45, 'pH'),
    color: pts_spec(-999, 2.55, 3.00, 3.45, 999, '°ASBC'),
    av: pts_spec(3.60, 3.80, 4.00, 4.20, 4.40, '% v/v'),
    emo: pts_spec(8.60, 8.65, 8.90, 9.15, 9.20, '°P'),
    rdf: pts_spec(66.05, 68.05, 70.05, 72.05, 74.05, '%'),
    amargo: pts_spec(5.0, 6.0, 8.0, 10.0, 11.0, 'IBU')
  }),
  VICTORIA: build_bbt_brand('Victoria', {
    ea: pts_spec(1.93, 2.08, 2.33, 2.58, 2.73, '°P'),
    ph: pts_spec(3.95, 4.00, 4.20, 4.40, 4.45, 'pH'),
    color: pts_spec(7.65, 8.00, 9.00, 10.00, 10.35, '°ASBC'),
    av: pts_spec(3.64, 3.84, 4.04, 4.24, 4.44, '% v/v'),
    emo: pts_spec(-999, 9.70, 10.00, 10.30, 999, '°P'),
    rdf: pts_spec(58.1, 60.1, 62.1, 64.1, 66.1, '%'),
    amargo: pts_spec(15.0, 16.0, 18.0, 20.0, 21.0, 'IBU')
  }),
  MODELO: build_bbt_brand('Modelo Especial', {
    ea: pts_spec(2.20, 2.35, 2.60, 2.85, 3.00, '°P'),
    ph: pts_spec(3.95, 4.00, 4.20, 4.40, 4.45, 'pH'),
    color: pts_spec(4.50, 4.60, 5.00, 5.40, 5.50, '°ASBC'),
    av: pts_spec(4.00, 4.20, 4.40, 4.60, 4.80, '% v/v'),
    emo: pts_spec(10.60, 10.65, 10.90, 11.15, 11.20, '°P'),
    rdf: pts_spec(57.6, 59.6, 61.6, 63.6, 65.6, '%'),
    amargo: pts_spec(15.0, 16.0, 18.0, 20.0, 21.0, 'IBU')
  }),
  'NEGRA MODELO': build_bbt_brand('Negra Modelo', {
    ea: pts_spec(2.70, 2.75, 3.00, 3.25, 3.30, '°P'),
    ph: pts_spec(3.95, 4.00, 4.20, 4.40, 4.45, 'pH'),
    color: pts_spec(16.72, 17.00, 19.00, 21.00, 21.28, '°ASBC'),
    av: pts_spec(4.98, 5.18, 5.38, 5.58, 5.78, '% v/v'),
    emo: pts_spec(12.65, 12.70, 13.00, 13.30, 13.35, '°P'),
    rdf: pts_spec(58.4, 60.4, 62.4, 64.4, 66.4, '%'),
    amargo: pts_spec(16.0, 17.0, 19.0, 21.0, 22.0, 'IBU'),
    turb: BBT_DEFAULTS.DARK_TURB
  }),
  'MODELO PM': build_bbt_brand('Modelo Pura Malta', {
    ea: pts_spec(1.25, 1.50, 1.75, 2.00, 2.25, '°P'),
    ph: pts_spec(4.10, 4.20, 4.40, 4.60, 4.70, 'pH'),
    color: pts_spec(-999, 4.10, 4.50, 4.90, 999, '°ASBC'),
    av: pts_spec(4.50, 4.70, 4.90, 5.10, 5.30, '% v/v'),
    emo: pts_spec(10.50, 10.75, 11.00, 11.25, 11.50, '°P'),
    rdf: pts_spec(64.0, 66.0, 68.0, 70.0, 72.0, '%'),
    amargo: pts_spec(11.0, 12.0, 14.0, 16.0, 17.0, 'IBU')
  }),
  'MICHELOB ULTRA': build_bbt_brand('Michelob Ultra', {
    ea: pts_spec(-0.87, -0.72, -0.47, -0.22, -0.07, '°P'),
    ph: pts_spec(3.90, 4.00, 4.20, 4.40, 4.50, 'pH'),
    color: pts_spec(1.52, 1.63, 2.03, 2.44, 2.54, '°ASBC'),
    av: pts_spec(3.70, 3.90, 4.10, 4.30, 4.50, '% v/v'),
    emo: pts_spec(7.15, 7.20, 7.40, 7.60, 7.65, '°P'),
    rdf: pts_spec(83.0, 85.0, 87.0, 89.0, 91.0, '%'),
    amargo: pts_spec(-999, 1.0, 3.0, 5.0, 999, 'IBU'),
    co2: BBT_DEFAULTS.LIGHT_CO2
  }),
  'BUD LIGHT': build_bbt_brand('Bud Light', {
    ea: pts_spec(0.30, 0.45, 0.70, 0.95, 1.10, '°P'),
    ph: pts_spec(4.05, 4.15, 4.35, 4.55, 4.65, 'pH'),
    color: pts_spec(3.90, 4.10, 4.90, 5.70, 5.90, '°ASBC'),
    av: pts_spec(3.70, 3.90, 4.10, 4.30, 4.50, '% v/v'),
    emo: pts_spec(8.30, 8.35, 8.55, 8.75, 8.80, '°P'),
    rdf: pts_spec(-999, 73.5, 75.5, 77.5, 999, '%'),
    amargo: pts_spec(3.5, 4.5, 6.5, 8.5, 9.5, 'IBU'),
    co2: BBT_DEFAULTS.LIGHT_CO2
  }),
  BUDWEISER: build_bbt_brand('Budweiser', {
    ea: pts_spec(-999, 1.44, 1.69, 1.94, 999, '°P'),
    ph: pts_spec(-999, 4.15, 4.35, 4.55, 999, 'pH'),
    color: pts_spec(4.82, 5.02, 5.82, 6.62, 6.82, '°ASBC'),
    av: pts_spec(-999, 4.75, 4.95, 5.15, 999, '% v/v'),
    emo: pts_spec(-999, 10.75, 11.00, 11.25, 999, '°P'),
    rdf: pts_spec(-999, 68.0, 70.0, 72.0, 999, '%'),
    amargo: pts_spec(-999, 8.0, 10.0, 12.0, 999, 'IBU')
  }),
  BARRILITO: build_bbt_brand('Barrilito', {
    ea: pts_spec(1.04, 1.19, 1.44, 1.69, 1.84, '°P'),
    ph: pts_spec(3.95, 4.00, 4.20, 4.40, 4.45, 'pH'),
    color: pts_spec(2.50, 2.60, 3.00, 3.40, 3.50, '°ASBC'),
    av: pts_spec(2.90, 3.10, 3.30, 3.50, 3.70, '% v/v'),
    emo: pts_spec(7.45, 7.50, 7.80, 8.10, 8.15, '°P'),
    rdf: pts_spec(62.2, 64.2, 66.2, 68.2, 70.2, '%'),
    amargo: pts_spec(11.0, 12.0, 14.0, 16.0, 17.0, 'IBU')
  }),
  ...PTS_INTEGRADO_EXTRA
};
