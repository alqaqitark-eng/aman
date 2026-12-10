// Collects REAL mainnet transactions from one recent block as test fixtures (bytes + meta).
// Usage: node scripts/fetch-fixtures.mjs   -> writes test/fixtures/*.json
import { writeFileSync, mkdirSync } from 'node:fs';
import { Rpc } from '../src/rpc.js';
import { parseTransaction, resolveKeys } from '../src/tx.js';
import { decodeInstruction } from '../src/decode.js';
import { bytesToB64, b64ToBytes } from '../src/bytes.js';
import { encode } from '../src/base58.js';

const rpc = new Rpc();
const want = {
  sol_transfer: (f) => f.some((x) => x.type === 'sol_transfer') && f.length <= 3 && f.every((x) => ['sol_transfer', 'compute_limit', 'compute_price', 'memo'].includes(x.type)),
  token_transfer: (f) => f.some((x) => x.type === 'token_transfer') && f.every((x) => ['token_transfer', 'compute_limit', 'compute_price', 'ata', 'memo'].includes(x.type)),
  swap_jupiter: (f) => f.some((x) => x.programName === 'Jupiter v6'),
  nft_or_metaplex: (f) => f.some((x) => x.kind === 'nft'),
  approve: (f) => f.some((x) => x.type === 'token_approve'),
  close_account: (f) => f.some((x) => x.type === 'token_close'),
  memo: (f) => f.some((x) => x.type === 'memo'),
  v0_lookup: null,
};
const found = {};
const top = (await rpc.call('getSlot', [{ commitment: 'finalized' }])) - 50;
for (let k = 0; k < 12 && Object.keys(found).length < Object.keys(want).length; k++) {
const slot = top - k * 200;
let blk; try { blk = await rpc.call('getBlock', [slot, { encoding: 'base64', transactionDetails: 'full', rewards: false, maxSupportedTransactionVersion: 1 }]); } catch (e) { console.log('skip', slot, e.message.slice(0, 60)); continue; }
console.log('slot', slot, 'txs', blk.transactions.length);
for (const t of blk.transactions) {
  if (t.meta?.err) continue;
  const bytes = b64ToBytes(t.transaction[0]);
  let tx; try { tx = parseTransaction(bytes); } catch { continue; }
  const lk = tx.lookups.map((l) => l.accountKey);
  const keys = tx.lookups.length ? null : tx.staticKeys;
  let facts;
  if (keys) facts = tx.instructions.map((ix) => decodeInstruction(ix, keys));
  else { // use meta-loaded addresses to resolve without extra RPC
    const la = t.meta.loadedAddresses; const all = [...tx.staticKeys, ...la.writable, ...la.readonly];
    facts = tx.instructions.map((ix) => decodeInstruction(ix, all));
  }
  for (const [name, test] of Object.entries(want)) {
    if (found[name]) continue;
    if (name === 'v0_lookup' ? (lk.length > 0 && facts.every((f) => f.type !== 'undecodable')) : test(facts)) {
      found[name] = { signature: encode(tx.signatures[0]), slot, base64: t.transaction[0], meta: t.meta, loadedAddresses: t.meta.loadedAddresses };
    }
  }
}
}
mkdirSync(new URL('../test/fixtures/', import.meta.url), { recursive: true });
for (const [k, v] of Object.entries(found)) { writeFileSync(new URL(`../test/fixtures/${k}.json`, import.meta.url), JSON.stringify(v)); console.log('saved', k, v.signature.slice(0, 16)); }
console.log('missing:', Object.keys(want).filter((k) => !found[k]).join(', ') || 'none');
