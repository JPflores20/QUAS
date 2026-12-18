/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * pin_test_helpers.js
 * [ES] Dobles en memoria (Firestore transaccional y Firebase Auth Admin) para pruebas unitarias.
 * [EN] In-memory transactional Firestore & Admin Auth test doubles.
 */

/** Crea Firestore en memoria con soporte transaccional serializado para probar concurrencia. */
export function create_mock_firestore(initial_collections = {}) {
  const store = new Map();
  for (const [col, docs] of Object.entries(initial_collections)) {
    const col_map = new Map();
    for (const [id, data] of Object.entries(docs)) {
      col_map.set(id, structuredClone(data));
    }
    store.set(col, col_map);
  }

  let tx_queue = Promise.resolve();

  const get_col = (name) => {
    if (!store.has(name)) store.set(name, new Map());
    return store.get(name);
  };

  const make_doc_ref = (col_name, doc_id) => ({
    id: doc_id,
    path: `${col_name}/${doc_id}`,
    async get() {
      const col = get_col(col_name);
      const exists = col.has(doc_id);
      return { exists, id: doc_id, data: () => (exists ? structuredClone(col.get(doc_id)) : undefined) };
    },
    async set(data, opts = {}) {
      const col = get_col(col_name);
      const next = opts.merge && col.has(doc_id) ? { ...col.get(doc_id), ...structuredClone(data) } : structuredClone(data);
      col.set(doc_id, next);
    }
  });

  const db = {
    collection: (col_name) => ({ doc: (doc_id) => make_doc_ref(col_name, doc_id) }),
    async runTransaction(fn) {
      let result;
      const run = async () => {
        const staged = [];
        const tx = {
          async get(doc_ref) { return doc_ref.get(); },
          set(doc_ref, data, opts) { staged.push({ op: 'set', doc_ref, data: structuredClone(data), opts }); },
          update(doc_ref, patch) { staged.push({ op: 'update', doc_ref, patch: structuredClone(patch) }); },
          delete(doc_ref) { staged.push({ op: 'delete', doc_ref }); }
        };
        result = await fn(tx);
        for (const action of staged) {
          const [col_name, doc_id] = action.doc_ref.path.split('/');
          const col = get_col(col_name);
          if (action.op === 'set') {
            const next = action.opts?.merge && col.has(doc_id) ? { ...col.get(doc_id), ...action.data } : action.data;
            col.set(doc_id, next);
          } else if (action.op === 'update') {
            if (!col.has(doc_id)) throw new Error(`Missing document for tx.update: ${action.doc_ref.path}`);
            col.set(doc_id, { ...col.get(doc_id), ...action.patch });
          } else if (action.op === 'delete') {
            col.delete(doc_id);
          }
        }
      };
      const exec = tx_queue.then(run, run);
      tx_queue = exec.catch(() => {});
      await exec;
      return result;
    },
    _dump(col_name) {
      return Object.fromEntries(get_col(col_name).entries());
    }
  };

  return db;
}

/** Crea un doble de Firebase Auth Admin con seguimiento de llamadas y tokens revocados. */
export function create_mock_auth(initial_users = []) {
  const by_uid = new Map();
  for (const u of initial_users) by_uid.set(u.uid, structuredClone(u));

  return {
    revoked_uids: [],
    claims_updates: [],
    async getUser(uid) {
      if (!by_uid.has(uid)) { const e = new Error('not found'); e.code = 'auth/user-not-found'; throw e; }
      return structuredClone(by_uid.get(uid));
    },
    async getUserByEmail(email) {
      const target = String(email || '').trim().toLowerCase();
      for (const user of by_uid.values()) {
        if (String(user.email || '').toLowerCase() === target) return structuredClone(user);
      }
      const e = new Error('not found'); e.code = 'auth/user-not-found'; throw e;
    },
    async updateUser(uid, patch) {
      const user = by_uid.get(uid);
      if (!user) throw new Error('missing user');
      Object.assign(user, patch);
      return structuredClone(user);
    },
    async setCustomUserClaims(uid, claims) {
      const user = by_uid.get(uid);
      if (!user) throw new Error('missing user');
      user.customClaims = structuredClone(claims);
      this.claims_updates.push({ uid, claims: structuredClone(claims) });
    },
    async revokeRefreshTokens(uid) {
      this.revoked_uids.push(uid);
    }
  };
}
