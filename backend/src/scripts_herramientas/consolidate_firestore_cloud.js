/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * consolidate_firestore_cloud.js
 * Consolida colecciones legadas de Firestore en chunks GZIP binarios (<720 KB c/u).
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { firestore_admin_db } from '../servicios_services/nube_firebase/firebase_admin_service.js';
import { sync_consolidated_chunks_to_firestore } from '../servicios_services/sincronizacion_onedrive/onedrive_firestore_writer.js';

const PROCESOS_A_CONSOLIDAR = ['fermentaciones', 'reposos', 'integrado'];

/**
 * Descarga una colección legada y la empaqueta en bloques GZIP dentro de _consolidated_datasets.
 * @param {string} process_name - Nombre del proceso cervecero
 */
async function consolidar_coleccion_proceso(process_name) {
  if (!firestore_admin_db) {
    console.error('[CONSOLIDATE] Error: Firebase Admin no está conectado.');
    return;
  }

  console.log(`[CONSOLIDATE] Leyendo colección legada para: ${process_name}...`);
  const snapshot_coleccion = await firestore_admin_db.collection(process_name).get();
  if (snapshot_coleccion.size === 0) {
    console.log(`[CONSOLIDATE] Colección ${process_name} vacía, omitiendo.`);
    return;
  }

  const lista_registros = [];
  snapshot_coleccion.forEach(documento_item => {
    lista_registros.push({ id: documento_item.id, ...documento_item.data() });
  });

  lista_registros.sort((primer_registro, segundo_registro) => (
    Number(primer_registro.excel_row || 0) - Number(segundo_registro.excel_row || 0)
  ));

  const res = await sync_consolidated_chunks_to_firestore(lista_registros, process_name);
  const kb = (res.total_bytes / 1024).toFixed(1);
  console.log(`[CONSOLIDATE] ${process_name}: ${lista_registros.length} filas → ${res.chunks_published} chunk(s) GZIP (${kb} KB), ${res.writes_used} escrituras.`);
}

async function ejecutar_consolidacion_global() {
  console.log('🚀 INICIANDO CONSOLIDACIÓN ULTRACOMPACTA EN FIRESTORE');
  for (const nombre_proceso of PROCESOS_A_CONSOLIDAR) {
    await consolidar_coleccion_proceso(nombre_proceso);
  }
  console.log('✅ CONSOLIDACIÓN COMPLETADA CON ÉXITO');
  process.exit(0);
}

ejecutar_consolidacion_global().catch(error => {
  console.error('[CONSOLIDATE] Error durante la ejecución:', error);
  process.exit(1);
});
