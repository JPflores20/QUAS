/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * pts_catalog_reposos.js
 * Catálogo Maestro de Especificaciones Oficiales de Calidad (PTS) para Fin de Reposo.
 * Sincronizado al 100% con Módulos 1, 2 y 3 (CatalogoPTS FIN_REPOSO).
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { pts_spec, build_process_brand } from './pts_spec_builders.js';
import { PTS_REPOSOS_EXTRA } from './pts_catalog_reposos_extra.js';

export const PTS_REPOSOS = {
  CORONA: build_process_brand('Corona Nacional', {
    ea: pts_spec(-999, 3.84, 4.30, 4.76, 999, '°P'),
    er: pts_spec(3.80, 3.85, 4.10, 4.35, 4.40, '°P'),
    ph: pts_spec(3.85, 3.90, 4.10, 4.30, 4.35, 'pH'),
    color: pts_spec(-999, 4.45, 4.85, 5.25, 999, '°ASBC'),
    av: pts_spec(-999, 7.00, 7.30, 7.60, 999, '% v/v'),
    emo: pts_spec(17.50, 17.75, 18.00, 18.25, 18.50, '°P'),
    rdf: pts_spec(61.0, 62.0, 63.0, 64.0, 65.0, '%'),
    amargo: pts_spec(25.8, 26.8, 28.8, 30.8, 31.8, 'IBU')
  }),
  'CORONA E': build_process_brand('Corona Europa', {
    ea: pts_spec(-999, 3.84, 4.30, 4.76, 999, '°P'),
    er: pts_spec(3.80, 3.85, 4.10, 4.35, 4.40, '°P'),
    ph: pts_spec(3.85, 3.90, 4.10, 4.30, 4.35, 'pH'),
    color: pts_spec(-999, 4.45, 4.85, 5.25, 999, '°ASBC'),
    av: pts_spec(-999, 7.00, 7.30, 7.60, 999, '% v/v'),
    emo: pts_spec(17.50, 17.75, 18.00, 18.25, 18.50, '°P'),
    rdf: pts_spec(61.0, 62.0, 63.0, 64.0, 65.0, '%'),
    amargo: pts_spec(25.8, 26.8, 28.8, 30.8, 31.8, 'IBU')
  }),
  'CORONA LIGHT': build_process_brand('Corona Light / Shine', {
    ea: pts_spec(-999, 2.90, 3.20, 3.50, 999, '°P'),
    er: pts_spec(-999, 2.60, 3.00, 3.70, 999, '°P'),
    ph: pts_spec(3.85, 3.90, 4.10, 4.30, 4.35, 'pH'),
    color: pts_spec(-999, 6.23, 6.68, 7.13, 999, '°ASBC'),
    av: pts_spec(6.80, 7.00, 7.20, 7.40, 7.60, '% v/v'),
    emo: pts_spec(17.50, 17.75, 18.00, 18.25, 18.50, '°P'),
    rdf: pts_spec(-999, 64.0, 66.0, 68.0, 999, '%'),
    amargo: pts_spec(27.9, 28.9, 30.9, 32.9, 33.9, 'IBU')
  }),
  'COR GOLDEN LIGHT': build_process_brand('Corona Golden Light', {
    ea: pts_spec(0.85, 1.00, 1.25, 1.50, 1.65, '°P'),
    er: pts_spec(-999, 1.95, 2.20, 2.45, 999, '°P'),
    ph: pts_spec(3.85, 3.90, 4.10, 4.30, 4.35, 'pH'),
    color: pts_spec(-999, 5.10, 5.60, 6.10, 999, '°ASBC'),
    av: pts_spec(7.03, 7.13, 7.33, 7.53, 7.63, '% v/v'),
    emo: pts_spec(15.80, 16.05, 16.30, 16.55, 16.80, '°P'),
    rdf: pts_spec(66.05, 68.05, 70.05, 72.05, 74.05, '%'),
    amargo: pts_spec(-999, 17.0, 19.0, 21.0, 999, 'IBU')
  }),
  VICTORIA: build_process_brand('Victoria', {
    ea: pts_spec(-999, 4.20, 4.45, 4.70, 999, '°P'),
    er: pts_spec(-999, 3.98, 4.40, 4.82, 999, '°P'),
    ph: pts_spec(3.85, 3.90, 4.10, 4.30, 4.35, 'pH'),
    color: pts_spec(-999, 14.65, 16.20, 17.75, 999, '°ASBC'),
    av: pts_spec(6.86, 7.06, 7.26, 7.46, 7.66, '% v/v'),
    emo: pts_spec(17.50, 17.75, 18.00, 18.25, 18.50, '°P'),
    rdf: pts_spec(58.1, 60.1, 62.1, 64.1, 66.1, '%'),
    amargo: pts_spec(29.4, 30.4, 32.4, 34.4, 35.4, 'IBU')
  }),
  MODELO: build_process_brand('Modelo Especial', {
    ea: pts_spec(-999, 4.19, 4.52, 4.85, 999, '°P'),
    er: pts_spec(-999, 4.04, 4.24, 4.44, 999, '°P'),
    ph: pts_spec(3.85, 3.90, 4.10, 4.30, 4.35, 'pH'),
    color: pts_spec(-999, 7.51, 8.26, 9.01, 999, '°ASBC'),
    av: pts_spec(6.77, 7.07, 7.27, 7.47, 7.77, '% v/v'),
    emo: pts_spec(17.50, 17.75, 18.00, 18.25, 18.50, '°P'),
    rdf: pts_spec(57.6, 59.6, 61.6, 63.6, 65.6, '%'),
    amargo: pts_spec(26.73, 27.73, 29.73, 31.73, 32.73, 'IBU')
  }),
  'NEGRA MODELO': build_process_brand('Negra Modelo', {
    ea: pts_spec(-999, 3.41, 3.80, 4.19, 999, '°P'),
    er: pts_spec(-999, 3.40, 3.75, 4.10, 999, '°P'),
    ph: pts_spec(3.85, 3.90, 4.10, 4.30, 4.35, 'pH'),
    color: pts_spec(-999, 22.00, 24.00, 26.00, 999, '°ASBC'),
    av: pts_spec(6.24, 6.54, 6.74, 6.94, 7.24, '% v/v'),
    emo: pts_spec(16.00, 16.05, 16.30, 16.55, 16.80, '°P'),
    rdf: pts_spec(58.4, 60.4, 62.4, 64.4, 66.4, '%'),
    amargo: pts_spec(20.8, 21.8, 23.8, 25.8, 26.8, 'IBU')
  }),
  'MODELO PM': build_process_brand('Modelo Pura Malta', {
    ea: pts_spec(1.75, 1.95, 2.20, 2.45, 2.65, '°P'),
    er: pts_spec(-999, 1.80, 2.00, 2.20, 999, '°P'),
    ph: pts_spec(3.85, 3.95, 4.15, 4.35, 4.45, 'pH'),
    color: pts_spec(-999, 2.85, 3.05, 3.25, 999, '°ASBC'),
    av: pts_spec(5.60, 5.80, 6.00, 6.20, 6.40, '% v/v'),
    emo: pts_spec(13.00, 13.25, 13.50, 13.75, 14.00, '°P'),
    rdf: pts_spec(64.0, 66.0, 68.0, 70.0, 72.0, '%'),
    amargo: pts_spec(14.2, 15.2, 17.2, 19.2, 20.2, 'IBU')
  }),
  'MICHELOB ULTRA': build_process_brand('Michelob Ultra', {
    ea: pts_spec(-999, -1.30, -1.00, -0.70, 999, '°P'),
    er: pts_spec(-999, -1.30, -1.00, -0.70, 999, '°P'),
    ph: pts_spec(3.70, 3.80, 4.00, 4.20, 4.30, 'pH'),
    color: pts_spec(3.25, 3.48, 4.34, 5.21, 5.44, '°ASBC'),
    av: pts_spec(8.45, 8.55, 8.75, 8.95, 9.05, '% v/v'),
    emo: pts_spec(15.30, 15.55, 15.80, 16.05, 16.30, '°P'),
    rdf: pts_spec(83.0, 85.0, 87.0, 89.0, 91.0, '%'),
    amargo: pts_spec(-999, 4.44, 6.40, 8.40, 999, 'IBU')
  }),
  'BUD LIGHT': build_process_brand('Bud Light', {
    ea: pts_spec(-999, 0.96, 1.46, 1.96, 999, '°P'),
    er: pts_spec(-999, 1.30, 1.60, 1.90, 999, '°P'),
    ph: pts_spec(-999, 3.80, 4.00, 4.20, 999, 'pH'),
    color: pts_spec(-999, 3.76, 5.26, 6.76, 999, '°ASBC'),
    av: pts_spec(-999, 8.23, 8.63, 9.03, 999, '% v/v'),
    emo: pts_spec(17.50, 17.75, 18.00, 18.25, 18.75, '°P'),
    rdf: pts_spec(-999, 73.5, 75.5, 77.5, 999, '%'),
    amargo: pts_spec(-999, 11.7, 13.7, 15.7, 999, 'IBU')
  }),
  ...PTS_REPOSOS_EXTRA
};
