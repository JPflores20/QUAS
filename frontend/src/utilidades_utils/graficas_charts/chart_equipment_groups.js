/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * chart_equipment_groups.js
 * Agrupación unificada de equipos (TCC, TK y BBT) para las gráficas Box Plot,
 * tablas de equipos e inspectores en Mostos, Fermentaciones, Reposos e Integrado.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

/**
 * Formatea una etiqueta limpia de equipo evitando prefijos duplicados (ej. TK-TK-12).
 * @param {Object} registro - Registro de medición crudo o envuelto
 * @param {string} proceso - Proceso activo ('mostos'|'fermentaciones'|'reposos'|'integrado')
 * @returns {string} Etiqueta normalizada ('TCC 106', 'TK-12', 'BBT-6', o '')
 */
export function formatear_etiqueta_equipo(registro, proceso = 'fermentaciones') {
  const raw = registro?.raw_record || registro || {};
  const valor_bruto = String(raw.tcc ?? raw.bbt ?? raw.tanque ?? '').trim();
  if (!valor_bruto) return '';
  const es_mostos = proceso === 'mostos' || Boolean(raw.cocto) || raw.proceso === 'mostos';
  const es_integrado = proceso === 'integrado' || raw.proceso === 'integrado';
  const limpio = valor_bruto.replace(/^(?:TCC|BBT|TK)[-\s]*/i, '').trim() || valor_bruto;
  if (es_mostos) return `TCC ${limpio}`;
  if (es_integrado) return /^F[-\s]*\d/i.test(valor_bruto) ? valor_bruto.toUpperCase() : `BBT-${limpio}`;
  return `TK-${limpio}`;
}

/**
 * Extrae el identificador textual y el número de tanque desde cualquier formato (12, TK-12, BBT 6, F-7).
 * @param {Object} registro - Registro de medición
 * @returns {{ clave: string, numero: number }}
 */
export function extraer_clave_y_numero_equipo(registro) {
  const raw = registro?.raw_record || registro || {};
  const bruto = String(raw.tcc ?? raw.bbt ?? raw.tanque ?? '').trim();
  if (!bruto) return { clave: '', numero: NaN };
  const clave = bruto.replace(/^(?:TCC|BBT|TK)[-\s]*/i, '').trim() || bruto;
  const coincidencia = clave.match(/\d+/);
  return { clave, numero: coincidencia ? parseInt(coincidencia[0], 10) : NaN };
}

/**
 * Agrupa muestras por equipo individual (cuando hay ≤ 12 equipos) o por bloques numéricos 1-30..121+.
 * Soporta Mostos (TCC), Fermentaciones (TK), Reposos (TK) e Integrado (BBT).
 * @param {Array<Object>} registros - Registros alineados a valores
 * @param {Array<number>} valores - Valores numéricos medidos
 * @param {string} proceso - Proceso activo
 * @returns {Array<{ label: string, data: number[], samples: Array<{ valor: number, registro: Object }> }>}
 */
export function agrupar_muestras_por_equipo(registros = [], valores = [], proceso = 'fermentaciones') {
  const prefijo = proceso === 'mostos' ? 'TCC' : (proceso === 'integrado' ? 'BBT' : 'TK');
  const claves_unicas = [...new Set(registros.map(r => extraer_clave_y_numero_equipo(r).clave).filter(Boolean))]
    .sort((a, b) => {
      const na = parseInt(a.match(/\d+/)?.[0] || '', 10);
      const nb = parseInt(b.match(/\d+/)?.[0] || '', 10);
      if (!isNaN(na) && !isNaN(nb) && na !== nb) return na - nb;
      return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
    });

  if (claves_unicas.length > 0 && claves_unicas.length <= 12) {
    const mapa = new Map(claves_unicas.map(c => [c, { data: [], samples: [] }]));
    registros.forEach((reg, idx) => {
      const val = valores[idx];
      const { clave } = extraer_clave_y_numero_equipo(reg);
      if (typeof val === 'number' && !isNaN(val) && mapa.has(clave)) {
        mapa.get(clave).data.push(val);
        mapa.get(clave).samples.push({ valor: val, registro: reg });
      }
    });
    return claves_unicas.map(c => ({
      label: /^F[-\s]*\d/i.test(c) ? c.toUpperCase() : `${prefijo} ${c}`,
      data: mapa.get(c).data,
      samples: mapa.get(c).samples
    }));
  }

  const bloques = ['1-30', '31-60', '61-90', '91-120', '121+'].map(rango => ({
    label: `${prefijo} ${rango}`, data: [], samples: []
  }));
  const otros = { label: `${prefijo} Otros`, data: [], samples: [] };

  registros.forEach((reg, idx) => {
    const val = valores[idx];
    if (typeof val !== 'number' || isNaN(val)) return;
    const { clave, numero } = extraer_clave_y_numero_equipo(reg);
    if (!clave) return;
    if (isNaN(numero)) {
      otros.data.push(val);
      otros.samples.push({ valor: val, registro: reg });
      return;
    }
    const bi = numero <= 30 ? 0 : (numero <= 60 ? 1 : (numero <= 90 ? 2 : (numero <= 120 ? 3 : 4)));
    bloques[bi].data.push(val);
    bloques[bi].samples.push({ valor: val, registro: reg });
  });

  return otros.data.length > 0 ? [...bloques, otros] : bloques;
}
