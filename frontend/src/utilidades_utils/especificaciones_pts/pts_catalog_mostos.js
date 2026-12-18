/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * pts_catalog_mostos.js
 * En esta parte calibré el catálogo oficial completo de semaforización PTS para
 * Mostos (pH Mosto Frío, EMO, Color SRM/EBC, FR, RDF Classic y etapas de
 * cocimiento) sincronizado con Especificaciones_Marcas_Modelo_Completo_v2.xlsx.
 */

import { pts_spec, pts_unidir } from './pts_spec_builders.js';

const PH_STD = pts_spec(4.90, 5.00, 5.20, 5.40, 5.50, 'pH');
const PH_FF = pts_spec(4.70, 4.80, 5.10, 5.30, 5.40, 'pH');
const EMO_18 = pts_spec(17.50, 17.75, 18.00, 18.25, 18.50, '°P');

const MOSTOS_ETAPAS_STD = {
  ph_cocedor: pts_spec(6.00, 6.10, 6.30, 6.40, 7.00, 'pH'),
  ph_premaceracion: pts_spec(7.00, 7.20, 7.80, 8.00, 8.40, 'pH'),
  ph_macerador: pts_spec(5.20, 5.30, 5.60, 5.70, 6.00, 'pH'),
  ph_agua_de_riego: pts_spec(5.80, 5.90, 6.10, 6.20, 7.00, 'pH'),
  ph_tacas: pts_spec(5.80, 5.90, 6.10, 6.20, 7.00, 'pH'),
  ph_agua_helada: pts_spec(6.80, 6.90, 7.10, 7.20, 7.40, 'pH'),
  p_ultima_agua: pts_unidir(3.50, 7.00, '°P')
};

function build_mosto_brand(label, spec) {
  const res = { label, ...MOSTOS_ETAPAS_STD };
  if (spec.ph) res.ph = spec.ph;
  if (spec.emo) res.emo = spec.emo;
  if (spec.color) res.color = spec.color;
  if (spec.ebc) res.ebc = spec.ebc;
  if (spec.fr) res.fr = spec.fr;
  if (spec.rdf) res.rdf = spec.rdf;
  return res;
}

export const PTS_MOSTOS = {
  CORONA: build_mosto_brand('Corona', {
    ph: PH_STD, emo: EMO_18,
    color: pts_spec(-999, 5.05, 5.45, 5.85, 999, '°ASBC'),
    fr: pts_spec(3.80, 3.85, 4.10, 4.35, 4.40, '°P'),
    rdf: pts_spec(61.0, 62.0, 63.0, 64.0, 65.0, '%')
  }),
  'CORONA E': build_mosto_brand('Corona Europa', {
    ph: PH_STD, emo: EMO_18,
    color: pts_spec(-999, 5.05, 5.45, 5.85, 999, '°ASBC'),
    fr: pts_spec(3.80, 3.85, 4.10, 4.35, 4.40, '°P'),
    rdf: pts_spec(61.0, 62.0, 63.0, 64.0, 65.0, '%')
  }),
  'CORONA LIGHT': build_mosto_brand('Corona Light Shine', {
    ph: PH_STD, emo: EMO_18,
    color: pts_spec(-999, 6.52, 7.28, 7.54, 999, '°ASBC'),
    ebc: pts_spec(-999, 12.85, 14.35, 14.85, 999, 'EBC'),
    fr: pts_spec(-999, 2.60, 3.00, 3.70, 999, '°P'),
    rdf: pts_spec(-999, 64.0, 66.0, 68.0, 999, '%')
  }),
  'COR GOLDEN LIGHT': build_mosto_brand('Corona Golden Light', {
    ph: PH_STD, emo: pts_spec(15.80, 16.05, 16.30, 16.55, 16.80, '°P'),
    color: pts_spec(-999, 5.35, 5.85, 6.35, 999, '°ASBC'),
    fr: pts_spec(-999, 1.95, 2.20, 2.45, 999, '°P'),
    rdf: pts_spec(66.05, 68.05, 70.05, 72.05, 74.05, '%')
  }),
  VICTORIA: build_mosto_brand('Victoria', {
    ph: PH_STD, emo: EMO_18,
    color: pts_spec(-999, 16.09, 18.15, 20.21, 999, '°ASBC'),
    fr: pts_spec(-999, 3.98, 4.40, 4.82, 999, '°P'),
    rdf: pts_spec(58.1, 60.1, 62.1, 64.1, 66.1, '%')
  }),
  MODELO: build_mosto_brand('Modelo Especial', {
    ph: PH_STD, emo: EMO_18,
    color: pts_spec(-999, 8.30, 9.05, 9.80, 999, '°ASBC'),
    fr: pts_spec(-999, 4.04, 4.24, 4.44, 999, '°P'),
    rdf: pts_spec(57.6, 59.6, 61.6, 63.6, 65.6, '%')
  }),
  'MODELO PM': build_mosto_brand('Modelo Pura Malta', {
    ph: PH_STD, emo: pts_spec(13.00, 13.25, 13.50, 13.75, 14.00, '°P'),
    color: pts_spec(-999, 6.60, 7.00, 7.40, 999, '°ASBC'),
    fr: pts_spec(-999, 1.80, 2.00, 2.20, 999, '°P'),
    rdf: pts_spec(64.0, 66.0, 68.0, 70.0, 72.0, '%')
  }),
  'NEGRA MODELO': build_mosto_brand('Negra Modelo', {
    ph: PH_STD, emo: pts_spec(15.80, 16.05, 16.30, 16.55, 16.80, '°P'),
    color: pts_spec(-999, 23.00, 26.00, 29.00, 999, '°ASBC'),
    fr: pts_spec(-999, 3.40, 3.75, 4.10, 999, '°P'),
    rdf: pts_spec(58.4, 60.4, 62.4, 64.4, 66.4, '%')
  }),
  'CHOCOLATE NEGRA': build_mosto_brand('Chocolate Negra', {
    ph: PH_STD, emo: EMO_18,
    color: pts_spec(-999, 27.40, 31.50, 35.60, 999, '°ASBC'),
    fr: pts_spec(-999, 3.98, 4.40, 4.82, 999, '°P'),
    rdf: pts_spec(58.1, 60.1, 62.1, 64.1, 66.1, '%')
  }),
  PACIFICO: build_mosto_brand('Pacífico', {
    ph: PH_STD, emo: EMO_18,
    color: pts_spec(-999, 5.60, 6.00, 6.40, 999, '°ASBC'),
    fr: pts_spec(-999, 3.50, 3.90, 4.30, 999, '°P'),
    rdf: pts_spec(59.5, 61.5, 63.5, 65.5, 67.5, '%')
  }),
  'PACIFICO LIGHT': build_mosto_brand('Pacífico Light', {
    ph: PH_STD, emo: pts_spec(13.50, 13.75, 14.00, 14.25, 14.50, '°P'),
    color: pts_spec(-999, 6.70, 7.75, 8.20, 999, '°ASBC'),
    fr: pts_spec(-999, 2.30, 2.70, 3.10, 999, '°P'),
    rdf: pts_spec(60.9, 62.9, 64.9, 66.9, 68.9, '%')
  }),
  'PACIFICO SUAVE': build_mosto_brand('Pacífico Suave', {
    ph: PH_STD, emo: pts_spec(16.40, 16.65, 16.90, 17.15, 17.40, '°P'),
    color: pts_spec(8.10, 8.30, 9.50, 10.70, 10.90, '°ASBC'),
    fr: pts_spec(-999, 3.10, 3.30, 3.50, 999, '°P')
  }),
  BARRILITO: build_mosto_brand('Barrilito', {
    ph: PH_STD, emo: EMO_18,
    color: pts_spec(-999, 7.19, 7.69, 8.19, 999, '°ASBC'),
    fr: pts_spec(-999, 3.01, 3.31, 3.61, 999, '°P'),
    rdf: pts_spec(62.2, 64.2, 66.2, 68.2, 70.2, '%')
  }),
  'BUD LIGHT': build_mosto_brand('Bud Light', {
    ph: PH_STD, emo: EMO_18,
    color: pts_spec(5.08, 5.08, 5.84, 6.599, 7.32, '°ASBC'),
    ebc: pts_spec(-999, 11.44, 12.94, 14.44, 999, 'EBC'),
    fr: pts_spec(-999, 1.30, 1.60, 1.90, 999, '°P'),
    rdf: pts_spec(-999, 73.5, 75.5, 77.5, 999, '%')
  }),
  BUDWEISER: build_mosto_brand('Budweiser', {
    ph: PH_STD, emo: pts_spec(15.25, 15.50, 16.00, 16.50, 16.75, '°P'),
    color: pts_spec(-999, 4.56, 5.62, 6.59, 999, '°ASBC'),
    ebc: pts_spec(-999, 11.07, 12.07, 13.07, 999, 'EBC'),
    fr: pts_spec(-999, 2.05, 2.35, 2.55, 999, '°P'),
    rdf: pts_spec(-999, 68.0, 70.0, 72.0, 999, '%')
  }),
  'MICHELOB ULTRA': build_mosto_brand('Michelob Ultra', {
    ph: PH_STD, emo: pts_spec(15.30, 15.55, 15.80, 16.05, 16.30, '°P'),
    color: pts_spec(-999, 4.47, 5.28, 6.09, 999, '°ASBC'),
    ebc: pts_spec(-999, 8.80, 10.40, 12.00, 999, 'EBC'),
    fr: pts_spec(-999, -1.30, -1.00, -0.70, 999, '°P'),
    rdf: pts_spec(83.0, 85.0, 87.0, 89.0, 91.0, '%')
  }),
  ESTRELLA: build_mosto_brand('Estrella Jalisco', {
    ph: PH_STD, emo: EMO_18,
    color: pts_spec(-999, 6.95, 7.70, 8.45, 999, '°ASBC'),
    fr: pts_spec(-999, 3.50, 3.90, 4.30, 999, '°P'),
    rdf: pts_spec(59.5, 61.5, 63.5, 65.5, 67.5, '%')
  }),
  'FLYING FISH': build_mosto_brand('Flying Fish', {
    ph: PH_FF, emo: pts_spec(13.60, 13.65, 14.00, 14.25, 14.40, '°P'),
    color: pts_spec(3.00, 3.60, 4.10, 4.60, 5.10, '°ASBC'),
    fr: pts_spec(-999, 0.65, 0.90, 1.15, 999, '°P'),
    rdf: pts_spec(-999, 76.0, 77.0, 78.0, 999, '%')
  }),
  'SAL LIMON': build_mosto_brand('Limón & Sal', {
    ph: PH_STD, emo: EMO_18
  })
};
