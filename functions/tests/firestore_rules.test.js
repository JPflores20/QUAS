/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * firestore_rules.test.js
 * [ES] Verificación de reglas de seguridad de Firestore con @firebase/rules-unit-testing
 *      (bloqueo total de auth_pins, perfil seguro users/{uid} y acceso verificado
 *      para dominios corporativos @ab-inbev.com y @gmodelo.com.mx).
 * [EN] Firestore Security Rules integration tests against the local Firestore emulator.
 */

import test, { before, after, beforeEach } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

const current_file = fileURLToPath(import.meta.url);
const rules_path = path.resolve(path.dirname(current_file), '../../firestore.rules');

let test_env;

before(async () => {
  test_env = await initializeTestEnvironment({
    projectId: 'proyecto-quas-rules-test',
    firestore: {
      rules: fs.readFileSync(rules_path, 'utf8'),
      host: '127.0.0.1',
      port: 8080
    }
  });
});

beforeEach(async () => {
  await test_env.clearFirestore();
});

after(async () => {
  if (test_env) await test_env.cleanup();
});

test('auth_pins niega completamente lectura y escritura a clientes (autenticados o anónimos)', async () => {
  await test_env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'auth_pins/pin_1'), { pin_hash: 'secret' });
  });

  const anon_db = test_env.unauthenticatedContext().firestore();
  const verified_ab_db = test_env.authenticatedContext('user_1', {
    email: 'analista@ab-inbev.com',
    email_verified: true
  }).firestore();
  const verified_gm_db = test_env.authenticatedContext('user_2', {
    email: 'analista@gmodelo.com.mx',
    email_verified: true
  }).firestore();

  await assertFails(getDoc(doc(anon_db, 'auth_pins/pin_1')));
  await assertFails(setDoc(doc(anon_db, 'auth_pins/pin_2'), { test: 1 }));
  await assertFails(getDoc(doc(verified_ab_db, 'auth_pins/pin_1')));
  await assertFails(setDoc(doc(verified_ab_db, 'auth_pins/pin_2'), { test: 1 }));
  await assertFails(getDoc(doc(verified_gm_db, 'auth_pins/pin_1')));
  await assertFails(setDoc(doc(verified_gm_db, 'auth_pins/pin_2'), { test: 1 }));
});

test('users/{uid} permite creación inicial pendiente en @ab-inbev.com y bloquea acceso cruzado', async () => {
  const new_corp_db = test_env.authenticatedContext('uid_new', {
    email: 'nuevo@ab-inbev.com',
    email_verified: false
  }).firestore();

  await assertSucceeds(setDoc(doc(new_corp_db, 'users/uid_new'), {
    uid: 'uid_new',
    email: 'nuevo@ab-inbev.com',
    displayName: 'ANALISTA NUEVO',
    firstName: 'ANALISTA',
    paternalLastName: 'NUEVO',
    area: 'COCIMIENTOS',
    plant: 'Cervecería Zacatecas',
    phone: 'Ext. 4512',
    role: 'operator',
    status: 'pending_verification',
    emailVerified: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  }));

  await assertFails(setDoc(doc(new_corp_db, 'users/uid_new'), {
    uid: 'uid_new',
    email: 'nuevo@ab-inbev.com',
    displayName: 'Hacker',
    role: 'admin',
    status: 'active',
    emailVerified: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  }));

  const other_corp_db = test_env.authenticatedContext('uid_other', {
    email: 'otro@ab-inbev.com',
    email_verified: true
  }).firestore();
  await assertFails(getDoc(doc(other_corp_db, 'users/uid_new')));

  const verified_owner_db = test_env.authenticatedContext('uid_new', {
    email: 'nuevo@ab-inbev.com',
    email_verified: true
  }).firestore();
  await assertSucceeds(updateDoc(doc(verified_owner_db, 'users/uid_new'), {
    displayName: 'Analista Verificado',
    updatedAt: serverTimestamp()
  }));
  await assertFails(updateDoc(doc(verified_owner_db, 'users/uid_new'), {
    role: 'admin',
    updatedAt: serverTimestamp()
  }));
});

test('users/{uid} acepta @gmodelo.com.mx insensible a mayúsculas y rechaza dominios no autorizados', async () => {
  const gm_unverified_db = test_env.authenticatedContext('uid_gm', {
    email: 'Analista.QA@GModelo.COM.MX',
    email_verified: false
  }).firestore();

  await assertSucceeds(setDoc(doc(gm_unverified_db, 'users/uid_gm'), {
    uid: 'uid_gm',
    email: 'analista.qa@gmodelo.com.mx',
    displayName: 'ANALISTA MODELO',
    role: 'operator',
    status: 'pending_verification',
    emailVerified: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(gm_unverified_db, 'users/uid_gm')));
  await assertFails(updateDoc(doc(gm_unverified_db, 'users/uid_gm'), {
    displayName: 'Sin PIN',
    updatedAt: serverTimestamp()
  }));

  const gm_verified_db = test_env.authenticatedContext('uid_gm', {
    email: 'Analista.QA@GModelo.COM.MX',
    email_verified: true
  }).firestore();
  await assertSucceeds(updateDoc(doc(gm_verified_db, 'users/uid_gm'), {
    displayName: 'Analista Modelo Verificado',
    updatedAt: serverTimestamp()
  }));
  await assertFails(updateDoc(doc(gm_verified_db, 'users/uid_gm'), {
    emailVerified: true,
    updatedAt: serverTimestamp()
  }));

  const fake_sub_db = test_env.authenticatedContext('uid_sub', {
    email: 'externo@sub.gmodelo.com.mx',
    email_verified: false
  }).firestore();
  await assertFails(setDoc(doc(fake_sub_db, 'users/uid_sub'), {
    uid: 'uid_sub',
    email: 'externo@sub.gmodelo.com.mx',
    displayName: 'Externo',
    role: 'operator',
    status: 'pending_verification',
    emailVerified: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  }));
});

test('Colecciones operativas exigen correo @ab-inbev.com o @gmodelo.com.mx verificado', async () => {
  const unv_ab = test_env.authenticatedContext('u_unv_ab', { email: 'pend@ab-inbev.com', email_verified: false }).firestore();
  const unv_gm = test_env.authenticatedContext('u_unv_gm', { email: 'pend@gmodelo.com.mx', email_verified: false }).firestore();
  const gmail_db = test_env.authenticatedContext('u_ext', { email: 'externo@gmail.com', email_verified: true }).firestore();
  const spoof_db = test_env.authenticatedContext('u_spf', { email: 'fake@gmodelo.com', email_verified: true }).firestore();
  const ok_ab = test_env.authenticatedContext('u_ok_ab', { email: 'Calidad@AB-InBev.COM', email_verified: true }).firestore();
  const ok_gm = test_env.authenticatedContext('u_ok_gm', { email: 'Calidad.Zac@GModelo.COM.MX', email_verified: true }).firestore();

  const manifest = { process: 'mostos', total_records: 1, total_chunks: 1, encoding: 'gzip_col_v2' };
  await assertFails(setDoc(doc(unv_ab, '_consolidated_datasets/mostos_manifest'), manifest));
  await assertFails(setDoc(doc(unv_gm, '_consolidated_datasets/mostos_manifest'), manifest));
  await assertFails(setDoc(doc(gmail_db, '_consolidated_datasets/mostos_manifest'), manifest));
  await assertFails(setDoc(doc(spoof_db, '_consolidated_datasets/mostos_manifest'), manifest));

  await assertSucceeds(setDoc(doc(ok_ab, '_consolidated_datasets/mostos_manifest'), manifest));
  await assertSucceeds(getDoc(doc(ok_ab, '_consolidated_datasets/mostos_manifest')));
  await assertSucceeds(setDoc(doc(ok_gm, '_metadata/schemas'), { mostos_hash: 'h1' }));
  await assertSucceeds(setDoc(doc(ok_gm, 'mostos/lote_001'), { proceso: 'mostos', marca: 'Corona' }));
  await assertSucceeds(getDoc(doc(ok_gm, '_consolidated_datasets/mostos_manifest')));
  await assertFails(getDoc(doc(unv_gm, 'mostos/lote_001')));
});
