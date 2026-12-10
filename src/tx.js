// Parses a serialized Solana transaction (legacy or v0). Pure, offline.
import { Reader } from './bytes.js';

export function parseTransaction(bytes) {
  const r = new Reader(bytes);
  const nsig = r.shortvec();
  const signatures = [];
  for (let i = 0; i < nsig; i++) signatures.push(r.bytes(64));
  return { signatures, ...parseMessage(r) };
}

export function parseMessage(r) {
  const first = r.b[r.o];
  let version = 'legacy';
  if (first & 0x80) { version = first & 0x7f; r.o++; if (version !== 0) throw new Error(`unsupported transaction version ${version}`); }
  const numRequiredSignatures = r.u8();
  const numReadonlySigned = r.u8();
  const numReadonlyUnsigned = r.u8();
  const nkeys = r.shortvec();
  const staticKeys = [];
  for (let i = 0; i < nkeys; i++) staticKeys.push(r.pubkey());
  const recentBlockhash = r.pubkey();
  const ninstr = r.shortvec();
  const instructions = [];
  for (let i = 0; i < ninstr; i++) {
    const programIdIndex = r.u8();
    const accountIndexes = Array.from(r.bytes(r.shortvec()));
    const data = Uint8Array.from(r.bytes(r.shortvec()));
    instructions.push({ programIdIndex, accountIndexes, data });
  }
  const lookups = [];
  if (version === 0) {
    const n = r.shortvec();
    for (let i = 0; i < n; i++) {
      const accountKey = r.pubkey();
      const writableIndexes = Array.from(r.bytes(r.shortvec()));
      const readonlyIndexes = Array.from(r.bytes(r.shortvec()));
      lookups.push({ accountKey, writableIndexes, readonlyIndexes });
    }
  }
  return { version, header: { numRequiredSignatures, numReadonlySigned, numReadonlyUnsigned }, staticKeys, recentBlockhash, instructions, lookups };
}

// Full account list = static keys + (resolved) lookup-table keys: writable first, then readonly.
// `tables` maps lookup-table address -> array of addresses (see rpc.fetchLookupTable).
export function resolveKeys(tx, tables = {}) {
  const keys = [...tx.staticKeys];
  const unresolved = [];
  const w = [], ro = [];
  for (const l of tx.lookups) {
    const t = tables[l.accountKey];
    if (!t) { unresolved.push(l.accountKey); continue; }
    for (const i of l.writableIndexes) w.push(t[i]);
    for (const i of l.readonlyIndexes) ro.push(t[i]);
  }
  return { keys: [...keys, ...w, ...ro], unresolved };
}

export function isSigner(tx, index) { return index < tx.header.numRequiredSignatures; }
export function isWritable(tx, index, totalKeys) {
  const h = tx.header, nStatic = tx.staticKeys.length;
  if (index < nStatic) {
    if (index < h.numRequiredSignatures) return index < h.numRequiredSignatures - h.numReadonlySigned;
    return index < nStatic - h.numReadonlyUnsigned;
  }
  const nWritableLoaded = tx.lookups.reduce((s, l) => s + l.writableIndexes.length, 0);
  return index < nStatic + nWritableLoaded;
}
