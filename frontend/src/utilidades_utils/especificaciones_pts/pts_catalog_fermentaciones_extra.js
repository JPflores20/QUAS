/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * pts_catalog_fermentaciones_extra.js
 * Especificaciones PTS de marcas regionales y especiales para Fin de Fermentación.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { pts_spec, build_process_brand } from './pts_spec_builders.js';

export const PTS_FERMENTACIONES_EXTRA = {
  BUDWEISER: build_process_brand('Budweiser', {
    ea: pts_spec(-999, 2.20, 2.50, 2.80, 999, '°P'),
    er: pts_spec(-999, 2.05, 2.35, 2.55, 999, '°P'),
    ph: pts_spec(3.70, 3.80, 4.10, 4.20, 4.35, 'pH'),
    color: pts_spec(-999, 9.80, 11.00, 12.20, 999, '°ASBC'),
    av: pts_spec(-999, 8.10, 8.30, 8.50, 999, '% v/v'),
    emo: pts_spec(15.25, 15.50, 16.00, 16.50, 16.75, '°P'),
    rdf: pts_spec(-999, 68.0, 70.0, 72.0, 999, '%'),
    amargo: pts_spec(-999, 18.5, 20.5, 22.5, 999, 'IBU')
  }),
  BARRILITO: build_process_brand('Barrilito', {
    ea: pts_spec(2.80, 2.90, 3.30, 3.70, 3.80, '°P'),
    er: pts_spec(-999, 3.01, 3.31, 3.61, 999, '°P'),
    ph: pts_spec(3.85, 3.90, 4.10, 4.30, 4.35, 'pH'),
    color: pts_spec(-999, 6.15, 6.90, 7.65, 999, '°ASBC'),
    av: pts_spec(7.22, 7.42, 7.62, 7.82, 8.02, '% v/v'),
    emo: pts_spec(17.50, 17.75, 18.00, 18.25, 18.50, '°P'),
    rdf: pts_spec(62.2, 64.2, 66.2, 68.2, 70.2, '%'),
    amargo: pts_spec(38.6, 39.6, 41.6, 43.6, 44.6, 'IBU')
  }),
  PACIFICO: build_process_brand('Pacífico', {
    ea: pts_spec(-999, 3.45, 3.90, 4.35, 999, '°P'),
    er: pts_spec(-999, 3.50, 3.90, 4.30, 999, '°P'),
    ph: pts_spec(3.85, 3.90, 4.10, 4.30, 4.35, 'pH'),
    color: pts_spec(-999, 4.80, 5.60, 6.40, 999, '°ASBC'),
    av: pts_spec(7.10, 7.30, 7.50, 7.70, 7.90, '% v/v'),
    emo: pts_spec(17.50, 17.75, 18.00, 18.25, 18.50, '°P'),
    rdf: pts_spec(59.5, 61.5, 63.5, 65.5, 67.5, '%'),
    amargo: pts_spec(35.5, 36.5, 38.5, 40.5, 41.5, 'IBU')
  }),
  'PACIFICO LIGHT': build_process_brand('Pacífico Light', {
    ea: pts_spec(-999, 2.69, 2.90, 3.11, 999, '°P'),
    er: pts_spec(-999, 2.30, 2.70, 3.10, 999, '°P'),
    ph: pts_spec(3.85, 3.90, 4.10, 4.30, 4.35, 'pH'),
    color: pts_spec(-999, 5.90, 6.60, 7.30, 999, '°ASBC'),
    av: pts_spec(5.38, 5.58, 5.78, 5.98, 6.18, '% v/v'),
    emo: pts_spec(13.50, 13.75, 14.00, 14.25, 14.50, '°P'),
    rdf: pts_spec(60.9, 62.9, 64.9, 66.9, 68.9, '%'),
    amargo: pts_spec(27.0, 29.0, 31.0, 33.0, 35.0, 'IBU')
  }),
  'PACIFICO SUAVE': build_process_brand('Pacífico Suave', {
    ea: pts_spec(2.22, 2.54, 3.06, 3.59, 3.91, '°P'),
    er: pts_spec(-999, 3.10, 3.30, 3.50, 999, '°P'),
    ph: pts_spec(3.85, 3.95, 4.15, 4.35, 4.45, 'pH'),
    color: pts_spec(7.20, 7.40, 8.50, 9.60, 9.80, '°ASBC'),
    av: pts_spec(-999, 7.25, 7.45, 7.65, 999, '% v/v'),
    emo: pts_spec(16.40, 16.65, 16.90, 17.15, 17.40, '°P'),
    rdf: pts_spec(59.5, 61.5, 63.5, 65.5, 67.5, '%'),
    amargo: pts_spec(20.0, 22.0, 24.0, 26.0, 28.0, 'IBU')
  }),
  ESTRELLA: build_process_brand('Estrella Jalisco', {
    ea: pts_spec(-999, 3.95, 4.20, 4.70, 999, '°P'),
    er: pts_spec(-999, 3.50, 3.90, 4.30, 999, '°P'),
    ph: pts_spec(3.85, 4.10, 4.30, 4.35, 4.45, 'pH'),
    color: pts_spec(-999, 6.20, 6.85, 7.50, 999, '°ASBC'),
    av: pts_spec(7.10, 7.30, 7.50, 7.70, 7.90, '% v/v'),
    emo: pts_spec(17.50, 17.75, 18.00, 18.25, 18.50, '°P'),
    rdf: pts_spec(59.5, 61.5, 63.5, 65.5, 67.5, '%'),
    amargo: pts_spec(-999, 16.6, 21.1, 25.6, 999, 'IBU')
  }),
  'CHOCOLATE NEGRA': build_process_brand('Chocolate Negra', {
    ea: pts_spec(-999, 3.98, 4.40, 4.82, 999, '°P'),
    er: pts_spec(-999, 3.98, 4.40, 4.82, 999, '°P'),
    ph: pts_spec(3.85, 3.90, 4.10, 4.30, 4.35, 'pH'),
    color: pts_spec(-999, 24.40, 28.04, 31.69, 999, '°ASBC'),
    av: pts_spec(6.87, 7.07, 7.27, 7.47, 7.67, '% v/v'),
    emo: pts_spec(17.50, 17.75, 18.00, 18.25, 18.50, '°P'),
    rdf: pts_spec(58.1, 60.1, 62.1, 64.1, 66.1, '%'),
    amargo: pts_spec(33.26, 34.26, 36.26, 38.26, 39.26, 'IBU')
  }),
  'FLYING FISH': build_process_brand('Flying Fish', {
    ea: pts_spec(-999, 0.65, 0.90, 1.15, 999, '°P'),
    er: pts_spec(-999, 0.65, 0.90, 1.15, 999, '°P'),
    ph: pts_spec(3.70, 3.80, 4.00, 4.20, 4.30, 'pH'),
    color: pts_spec(-999, 3.50, 4.00, 4.50, 999, '°ASBC'),
    av: pts_spec(6.70, 6.80, 7.00, 7.20, 7.30, '% v/v'),
    emo: pts_spec(13.50, 13.75, 14.00, 14.25, 14.50, '°P'),
    rdf: pts_spec(-999, 76.0, 77.0, 78.0, 999, '%'),
    amargo: pts_spec(-999, 2.5, 4.5, 6.5, 999, 'IBU')
  }),
  'SAL LIMON': build_process_brand('Sal y Limón', {
    ea: pts_spec(-999, 4.20, 4.45, 4.70, 999, '°P'),
    er: pts_spec(-999, 3.98, 4.40, 4.82, 999, '°P'),
    ph: pts_spec(3.85, 3.90, 4.10, 4.30, 4.35, 'pH'),
    color: pts_spec(-999, 14.65, 16.20, 17.75, 999, '°ASBC'),
    av: pts_spec(6.77, 7.07, 7.27, 7.47, 7.77, '% v/v'),
    emo: pts_spec(17.50, 17.75, 18.00, 18.25, 18.50, '°P'),
    rdf: pts_spec(58.1, 60.1, 62.1, 64.1, 66.1, '%'),
    amargo: pts_spec(37.3, 39.3, 41.3, 43.3, 45.3, 'IBU')
  }),
  'MANGO CHAMOY': build_process_brand('Mango Chamoy', {
    ea: pts_spec(-999, 1.22, 1.47, 1.72, 999, '°P'),
    er: pts_spec(-999, 1.22, 1.47, 1.72, 999, '°P'),
    ph: pts_spec(-999, 3.95, 4.15, 4.35, 999, 'pH'),
    color: pts_spec(-999, 2.20, 2.60, 3.00, 999, '°ASBC'),
    av: pts_spec(-999, 2.60, 2.80, 3.00, 999, '% v/v'),
    emo: pts_spec(-999, 6.70, 6.95, 7.20, 999, '°P'),
    rdf: pts_spec(-999, 73.6, 75.6, 77.6, 999, '%'),
    amargo: pts_spec(-999, 9.5, 11.5, 13.5, 999, 'IBU')
  })
};
