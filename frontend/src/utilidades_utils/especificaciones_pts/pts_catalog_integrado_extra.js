/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * pts_catalog_integrado_extra.js
 * Especificaciones PTS BBT de marcas regionales, saborizadas y CMF.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { pts_spec, build_bbt_brand, BBT_DEFAULTS } from './pts_spec_builders.js';

export const PTS_INTEGRADO_EXTRA = {
  PACIFICO: build_bbt_brand('Pacífico', {
    ea: pts_spec(1.90, 2.05, 2.30, 2.55, 2.70, '°P'),
    ph: pts_spec(3.95, 4.00, 4.20, 4.40, 4.45, 'pH'),
    color: pts_spec(2.80, 2.90, 3.30, 3.70, 3.80, '°ASBC'),
    av: pts_spec(4.00, 4.20, 4.40, 4.60, 4.80, '% v/v'),
    emo: pts_spec(10.30, 10.35, 10.60, 10.85, 10.90, '°P'),
    rdf: pts_spec(59.5, 61.5, 63.5, 65.5, 67.5, '%'),
    amargo: pts_spec(15.0, 16.0, 18.0, 20.0, 21.0, 'IBU')
  }),
  'PACIFICO LIGHT': build_bbt_brand('Pacífico Light', {
    ea: pts_spec(0.98, 1.13, 1.38, 1.63, 1.78, '°P'),
    ph: pts_spec(3.95, 4.00, 4.20, 4.40, 4.45, 'pH'),
    color: pts_spec(2.80, 2.90, 3.30, 3.70, 3.80, '°ASBC'),
    av: pts_spec(2.50, 2.70, 2.90, 3.10, 3.30, '% v/v'),
    emo: pts_spec(6.70, 6.75, 7.00, 7.25, 7.30, '°P'),
    rdf: pts_spec(60.9, 62.9, 64.9, 66.9, 68.9, '%'),
    amargo: pts_spec(9.0, 10.0, 12.0, 14.0, 15.0, 'IBU')
  }),
  'PACIFICO SUAVE': build_bbt_brand('Pacífico Suave', {
    ea: pts_spec(1.05, 1.20, 1.45, 1.70, 1.85, '°P'),
    ph: pts_spec(3.85, 3.95, 4.15, 4.35, 4.45, 'pH'),
    color: pts_spec(3.50, 3.60, 4.00, 4.40, 4.50, '°ASBC'),
    av: pts_spec(3.00, 3.20, 3.40, 3.60, 3.80, '% v/v'),
    emo: pts_spec(7.50, 7.75, 8.00, 8.25, 8.50, '°P'),
    rdf: pts_spec(59.5, 61.5, 63.5, 65.5, 67.5, '%'),
    amargo: pts_spec(7.0, 8.0, 10.0, 12.0, 13.0, 'IBU')
  }),
  ESTRELLA: build_bbt_brand('Estrella Jalisco', {
    ea: pts_spec(1.91, 2.06, 2.31, 2.56, 2.71, '°P'),
    ph: pts_spec(3.95, 4.00, 4.20, 4.40, 4.45, 'pH'),
    color: pts_spec(3.56, 3.66, 4.06, 4.46, 4.56, '°ASBC'),
    av: pts_spec(4.04, 4.24, 4.44, 4.64, 4.84, '% v/v'),
    emo: pts_spec(10.40, 10.45, 10.70, 10.95, 11.00, '°P'),
    rdf: pts_spec(59.5, 61.5, 63.5, 65.5, 67.5, '%'),
    amargo: pts_spec(-999, 10.0, 12.0, 14.0, 999, 'IBU')
  }),
  'CHOCOLATE NEGRA': build_bbt_brand('Chocolate Negra', {
    ea: pts_spec(2.41, 2.56, 2.81, 3.06, 3.21, '°P'),
    ph: pts_spec(3.95, 4.00, 4.20, 4.40, 4.45, 'pH'),
    color: pts_spec(16.40, 16.78, 19.29, 21.80, 22.18, '°ASBC'),
    av: pts_spec(4.20, 4.40, 4.60, 4.80, 5.00, '% v/v'),
    emo: pts_spec(10.99, 11.14, 11.39, 11.64, 11.79, '°P'),
    rdf: pts_spec(58.1, 60.1, 62.1, 64.1, 66.1, '%'),
    amargo: pts_spec(15.0, 16.0, 18.0, 20.0, 21.0, 'IBU'),
    turb: BBT_DEFAULTS.DARK_TURB
  }),
  'FLYING FISH': build_bbt_brand('Flying Fish', {
    ea: pts_spec(-999, 0.44, 0.61, 0.78, 999, '°P'),
    ph: pts_spec(3.90, 4.00, 4.20, 4.40, 4.50, 'pH'),
    color: pts_spec(2.168, 2.269, 2.675, 3.081, 3.183, '°ASBC'),
    av: pts_spec(4.43, 4.53, 4.73, 4.93, 5.03, '% v/v'),
    emo: pts_spec(9.06, 9.21, 9.46, 9.71, 9.86, '°P'),
    rdf: pts_spec(-999, 76.0, 77.0, 78.0, 999, '%'),
    amargo: pts_spec(-999, 2.5, 3.0, 3.5, 4.0, 'IBU')
  }),
  'SAL LIMON': build_bbt_brand('Sal y Limón', {
    ea: pts_spec(-999, 2.52, 2.77, 3.02, 999, '°P'),
    ph: pts_spec(3.95, 4.00, 4.20, 4.40, 4.45, 'pH'),
    color: pts_spec(-999, 9.31, 10.58, 11.85, 999, '°ASBC'),
    av: pts_spec(-999, 4.66, 4.76, 4.86, 999, '% v/v'),
    ap: pts_spec(-999, 3.62, 3.72, 3.82, 999, '% p/p'),
    emo: pts_spec(-999, 11.45, 11.70, 11.95, 999, '°P'),
    rdf: pts_spec(58.1, 60.1, 62.1, 64.1, 66.1, '%'),
    amargo: pts_spec(15.0, 16.0, 18.0, 20.0, 21.0, 'IBU'),
    o2: BBT_DEFAULTS.TIGHT_O2
  }),
  'BASE PIÑA': build_bbt_brand('Base Piña', {
    ea: pts_spec(-999, 1.22, 1.47, 1.72, 999, '°P'),
    ph: pts_spec(-999, 3.95, 4.15, 4.35, 999, 'pH'),
    color: pts_spec(-999, 2.30, 2.65, 3.00, 999, '°ASBC'),
    av: pts_spec(-999, 2.65, 2.85, 3.05, 999, '% v/v'),
    ap: pts_spec(-999, 1.98, 2.235, 2.49, 999, '% p/p'),
    emo: pts_spec(-999, 6.65, 6.925, 7.20, 999, '°P'),
    rdf: pts_spec(-999, 73.6, 75.6, 77.6, 999, '%'),
    amargo: pts_spec(-999, 9.5, 11.5, 13.5, 999, 'IBU'),
    turb: BBT_DEFAULTS.SPECIAL_TURB,
    o2: BBT_DEFAULTS.TIGHT_O2
  }),
  'MANGO CHAMOY': build_bbt_brand('Mango Chamoy', {
    ea: pts_spec(-999, 1.22, 1.47, 1.72, 999, '°P'),
    ph: pts_spec(-999, 3.95, 4.15, 4.35, 999, 'pH'),
    color: pts_spec(-999, 2.20, 2.60, 3.00, 999, '°ASBC'),
    av: pts_spec(-999, 2.60, 2.80, 3.00, 999, '% v/v'),
    ap: pts_spec(-999, 1.98, 2.235, 2.49, 999, '% p/p'),
    emo: pts_spec(-999, 6.70, 6.95, 7.20, 999, '°P'),
    rdf: pts_spec(-999, 73.6, 75.6, 77.6, 999, '%'),
    amargo: pts_spec(-999, 9.5, 11.5, 13.5, 999, 'IBU'),
    o2: BBT_DEFAULTS.TIGHT_O2
  }),
  'VICKY CHAMOY': build_bbt_brand('Vicky Chamoy', {
    ea: pts_spec(-999, 1.22, 1.47, 1.72, 999, '°P'),
    ph: pts_spec(-999, 3.95, 4.15, 4.35, 999, 'pH'),
    color: pts_spec(-999, 5.52, 6.32, 7.12, 999, '°ASBC'),
    av: pts_spec(-999, 2.65, 2.85, 3.05, 999, '% v/v'),
    emo: pts_spec(-999, 6.70, 6.95, 7.20, 999, '°P'),
    rdf: pts_spec(-999, 73.6, 75.6, 77.6, 999, '%'),
    amargo: pts_spec(-999, 9.5, 11.5, 13.5, 999, 'IBU'),
    o2: BBT_DEFAULTS.TIGHT_O2
  }),
  TAJIN: build_bbt_brand('Tajín', {
    ea: pts_spec(-999, 1.77, 2.02, 2.27, 999, '°P'),
    ph: pts_spec(-999, 3.95, 4.15, 4.35, 999, 'pH'),
    color: pts_spec(-999, 3.42, 3.82, 4.22, 999, '°ASBC'),
    av: pts_spec(-999, 4.03, 4.23, 4.43, 999, '% v/v'),
    ap: pts_spec(-999, 3.12, 3.32, 3.52, 999, '% p/p'),
    emo: pts_spec(-999, 9.75, 10.00, 10.25, 999, '°P'),
    rdf: pts_spec(-999, 73.6, 75.6, 77.6, 999, '%'),
    amargo: pts_spec(-999, 14.81, 16.81, 18.81, 999, 'IBU'),
    turb: BBT_DEFAULTS.SPECIAL_TURB,
    o2: BBT_DEFAULTS.TIGHT_O2
  }),
  CMF: build_bbt_brand('CMF', {
    ea: pts_spec(-999, 1.00, 2.50, 4.00, 999, '°P'),
    ph: pts_spec(-999, 4.00, 4.75, 5.50, 999, 'pH'),
    color: pts_spec(-999, 3.00, 5.50, 8.00, 999, '°ASBC'),
    av: pts_spec(-999, 4.00, 6.00, 8.00, 999, '% v/v'),
    emo: pts_spec(-999, 10.00, 12.50, 15.00, 999, '°P'),
    rdf: pts_spec(58.0, 60.0, 65.0, 70.0, 72.0, '%'),
    amargo: pts_spec(-999, 10.0, 15.0, 20.0, 999, 'IBU'),
    turb: BBT_DEFAULTS.CMF_TURB
  })
};
