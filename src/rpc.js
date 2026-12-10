// Minimal JSON-RPC client. `fetchImpl` is injectable so tests and extensions can supply their own.
import { b64ToBytes } from './bytes.js';
import { encode } from './base58.js';

export const ENDPOINTS = { mainnet: 'https://api.mainnet-beta.solana.com', devnet: 'https://api.devnet.solana.com' };

export class Rpc {
  constructor(url = ENDPOINTS.mainnet, fetchImpl = globalThis.fetch) { this.url = url; this.f = fetchImpl; }
  async call(method, params) {
    const res = await this.f(this.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
    if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
    const j = await res.json();
    if (j.error) throw new Error(`RPC error ${j.error.code}: ${j.error.message}`);
    return j.result;
  }
  // Returns { bytes, meta, slot, blockTime } for a confirmed signature, or null.
  async getTransaction(signature) {
    const r = await this.call('getTransaction', [signature, { encoding: 'base64', maxSupportedTransactionVersion: 0, commitment: 'confirmed' }]);
    if (!r) return null;
    return { bytes: b64ToBytes(r.transaction[0]), meta: r.meta, slot: r.slot, blockTime: r.blockTime };
  }
  async getMultipleAccounts(addresses) {
    const out = [];
    for (let i = 0; i < addresses.length; i += 100) {
      const r = await this.call('getMultipleAccounts', [addresses.slice(i, i + 100), { encoding: 'base64' }]);
      for (const a of r.value) out.push(a ? { owner: a.owner, lamports: BigInt(a.lamports), data: b64ToBytes(a.data[0]), executable: a.executable } : null);
    }
    return out;
  }
  // Address lookup table: 56-byte header, then 32-byte addresses.
  async fetchLookupTables(addresses) {
    const accts = await this.getMultipleAccounts(addresses);
    const tables = {};
    accts.forEach((a, i) => {
      if (!a) return;
      const list = [];
      for (let o = 56; o + 32 <= a.data.length; o += 32) list.push(encode(a.data.subarray(o, o + 32)));
      tables[addresses[i]] = list;
    });
    return tables;
  }
}
