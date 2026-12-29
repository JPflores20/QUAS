/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * firestore_rules.test.js
 * [ES] Pruebas de reglas de seguridad de Firestore: auth_pins cerrado, users/{uid},
 *      email_verified obligatorio, RBAC supervisor/admin y protección de manifiestos.
 * [EN] Firestore Security Rules integration tests covering RBAC and manifest guards.
 */

import test, { before, after, beforeEach } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';

const current_file = fileURLToPath(import.meta.url);
const rules_path = path.resolve(path.dirname(current_file), '../../firestore.rules');
let test_env;

before(async () => {
  test_env = await initializeTestEnvironment({
    projectId: 'proyecto-quas-rules-test',
    firestore: { rules: fs.readFileSync(rules_path, 'utf8'), host: '127.0.0.1', port: 8080 }
  });
});
beforeEach(async () => { await test_env.clearFirestore(); });
after(async () => { if (test_env) await test_env.cleanup(); });

test('auth_pins niega lectura y escritura a clientes autenticados o anónimos', async () => {
  await test_env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'auth_pins/pin_1'), { pin_hash: 'secret' });
  });
  const anon_db = test_env.unauthenticatedContext().firestore();
  const ab_db = test_env.authenticatedContext('u1', { email: 'analista@ab-inbev.com', email_verified: true }).firestore();
  const gm_db = test_env.authenticatedContext('u2', { email: 'analista@gmodelo.com.mx', email_verified: true }).firestore();

  for (const client_db of [anon_db, ab_db, gm_db]) {
    await assertFails(getDoc(doc(client_db, 'auth_pins/pin_1')));
    await assertFails(setDoc(doc(client_db, 'auth_pins/pin_2'), { test: 1 }));
  }
});

test('users/{uid} exige esquema inicial seguro, updatedAt obligatorio al actualizar y bloquea cruce', async () => {
  const new_db = test_env.authenticatedContext('uid_new', { email: 'nuevo@ab-inbev.com', email_verified: false }).firestore();
  const base_profile = {
    uid: 'uid_new', email: 'nuevo@ab-inbev.com', displayName: 'ANALISTA NUEVO',
    firstName: 'ANALISTA', paternalLastName: 'NUEVO', area: 'COCIMIENTOS', plant: 'Zacatecas', phone: '4512',
    role: 'operator', status: 'pending_verification', emailVerified: false,
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  };
  await assertSucceeds(setDoc(doc(new_db, 'users/uid_new'), base_profile));
  await assertFails(setDoc(doc(new_db, 'users/uid_new'), { ...base_profile, displayName: 'Hacker', role: 'admin', status: 'active', emailVerified: true }));

  const other_db = test_env.authenticatedContext('uid_other', { email: 'otro@ab-inbev.com', email_verified: true }).firestore();
  await assertFails(getDoc(doc(other_db, 'users/uid_new')));

  const verified_db = test_env.authenticatedContext('uid_new', { email: 'nuevo@ab-inbev.com', email_verified: true }).firestore();
  await assertFails(updateDoc(doc(verified_db, 'users/uid_new'), { displayName: 'Sin Timestamp' }));
  await assertSucceeds(updateDoc(doc(verified_db, 'users/uid_new'), { displayName: 'Analista Verificado', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(verified_db, 'users/uid_new'), { role: 'admin', updatedAt: serverTimestamp() }));
});

test('users/{uid} acepta @gmodelo.com.mx insensible a mayúsculas y rechaza subdominios falsos', async () => {
  const gm_unv = test_env.authenticatedContext('uid_gm', { email: 'Analista.QA@GModelo.COM.MX', email_verified: false }).firestore();
  const gm_doc = {
    uid: 'uid_gm', email: 'analista.qa@gmodelo.com.mx', displayName: 'ANALISTA MODELO',
    role: 'operator', status: 'pending_verification', emailVerified: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  };
  await assertSucceeds(setDoc(doc(gm_unv, 'users/uid_gm'), gm_doc));
  await assertSucceeds(getDoc(doc(gm_unv, 'users/uid_gm')));
  await assertFails(updateDoc(doc(gm_unv, 'users/uid_gm'), { displayName: 'Sin PIN', updatedAt: serverTimestamp() }));

  const gm_ver = test_env.authenticatedContext('uid_gm', { email: 'Analista.QA@GModelo.COM.MX', email_verified: true }).firestore();
  await assertSucceeds(updateDoc(doc(gm_ver, 'users/uid_gm'), { displayName: 'Verificado', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(gm_ver, 'users/uid_gm'), { emailVerified: true, updatedAt: serverTimestamp() }));

  const sub_db = test_env.authenticatedContext('uid_sub', { email: 'externo@sub.gmodelo.com.mx', email_verified: false }).firestore();
  await assertFails(setDoc(doc(sub_db, 'users/uid_sub'), { ...gm_doc, uid: 'uid_sub', email: 'externo@sub.gmodelo.com.mx' }));
});

test('RBAC y seguridad operativa: exige email_verified + rol editor en chunks/schemas/borrado y protege manifiesto', async () => {
  const unv_ab = test_env.authenticatedContext('u_unv', { email: 'pend@ab-inbev.com', email_verified: false, role: 'supervisor' }).firestore();
  const gmail_db = test_env.authenticatedContext('u_ext', { email: 'externo@gmail.com', email_verified: true, role: 'admin' }).firestore();
  const op_db = test_env.authenticatedContext('u_op', { email: 'operador@ab-inbev.com', email_verified: true, role: 'operator' }).firestore();
  const sup_db = test_env.authenticatedContext('u_sup', { email: 'Calidad.Zac@GModelo.COM.MX', email_verified: true, role: 'supervisor' }).firestore();

  const manifest = { process: 'mostos', total_records: 1, total_chunks: 1, encoding: 'gzip_col_v2', content_hash: 'h1' };
  const chunk = { process: 'mostos', chunk_index: 0, count: 1, encoding: 'col_v2', updated_at: '2026-04-01', payload_json: '[]' };

  await assertFails(setDoc(doc(unv_ab, '_consolidated_datasets/mostos_manifest'), manifest));
  await assertFails(setDoc(doc(gmail_db, '_consolidated_datasets/mostos_manifest'), manifest));
  await assertFails(setDoc(doc(op_db, '_consolidated_datasets/mostos_manifest'), manifest));
  await assertFails(setDoc(doc(op_db, '_consolidated_datasets/mostos_chunk_0'), chunk));
  await assertFails(setDoc(doc(op_db, '_metadata/schemas'), { mostos_hash: 'h1' }));
  await assertFails(setDoc(doc(op_db, 'mostos/lote_001'), { proceso: 'mostos', marca: 'Corona' }));

  await assertSucceeds(setDoc(doc(sup_db, '_consolidated_datasets/mostos_manifest'), manifest));
  await assertSucceeds(setDoc(doc(sup_db, '_consolidated_datasets/mostos_chunk_0'), chunk));
  await assertSucceeds(setDoc(doc(sup_db, '_metadata/schemas'), { mostos_hash: 'h1' }));
  await assertSucceeds(setDoc(doc(sup_db, 'mostos/lote_001'), { proceso: 'mostos', marca: 'Corona' }));

  await assertSucceeds(getDoc(doc(op_db, '_consolidated_datasets/mostos_manifest')));
  await assertSucceeds(setDoc(doc(op_db, '_consolidated_datasets/mostos_manual_entries'), {
    process: 'mostos', count: 1, records: [{ id: 'M_1', marca: 'Corona' }], last_updated: '2026-04-01'
  }));
  await assertSucceeds(updateDoc(doc(op_db, '_consolidated_datasets/mostos_manifest'), {
    has_manual_entries: true, manual_updated_at: '2026-04-01T12:00:00Z'
  }));
  await assertFails(updateDoc(doc(op_db, '_consolidated_datasets/mostos_manifest'), { total_chunks: 99 }));
  await assertSucceeds(updateDoc(doc(sup_db, '_consolidated_datasets/mostos_manifest'), { total_chunks: 2, updated_at: '2026-04-02' }));
  await assertFails(deleteDoc(doc(op_db, '_consolidated_datasets/mostos_chunk_0')));
  await assertFails(deleteDoc(doc(op_db, 'mostos/lote_001')));
  await assertFails(getDoc(doc(unv_ab, 'mostos/lote_001')));

  await assertSucceeds(deleteDoc(doc(sup_db, '_consolidated_datasets/mostos_chunk_0')));
  await assertSucceeds(deleteDoc(doc(sup_db, 'mostos/lote_001')));
});
