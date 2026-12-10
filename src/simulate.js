// Pre-sign path for an UNSIGNED transaction: simulate on the node, then diff balances.
// Nothing is signed or sent. sigVerify is off and the blockhash is replaced.
import { parseTransaction, resolveKeys } from './tx.js';
import { analyze } from './analyze.js';
import { effectsFromSimulation } from './effects.js';
import { bytesToB64 } from './bytes.js';

export async function analyzeUnsigned(bytes, rpc, opts = {}) {
  const tx = parseTransaction(bytes);
  const tables = tx.lookups.length ? await rpc.fetchLookupTables(tx.lookups.map((l) => l.accountKey)) : {};
  const base = analyze(bytes, { ...opts, tables });
  const keys = base.keys;
  const pre = await rpc.getMultipleAccounts(keys);
  const sim = await rpc.call('simulateTransaction', [bytesToB64(bytes), { encoding: 'base64', sigVerify: false, replaceRecentBlockhash: true, commitment: 'confirmed', accounts: { encoding: 'base64', addresses: keys } }]);
  const v = sim.value;
  if (v.err) base.findings.push({ code: 'SIMULATION_FAILED', severity: 'warn', params: { err: JSON.stringify(v.err) }, at: null });
  const post = (v.accounts || []).map((a) => (a ? { owner: a.owner, lamports: BigInt(a.lamports), data: Uint8Array.from(atob(a.data[0]), (c) => c.charCodeAt(0)) } : null));
  const mintCache = {};
  const getDecimals = async (mint) => {
    if (!(mint in mintCache)) { const [m] = await rpc.getMultipleAccounts([mint]); mintCache[mint] = m && m.data.length >= 45 ? m.data[44] : null; }
    return mintCache[mint];
  };
  if (!v.err && post.length === keys.length) base.effects = await effectsFromSimulation(keys, pre, post, getDecimals);
  base.simulation = { err: v.err, unitsConsumed: v.unitsConsumed ?? null, logs: v.logs ?? [] };
  return base;
}
