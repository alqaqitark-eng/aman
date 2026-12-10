#!/usr/bin/env node
// aman <signature | base64-transaction | file> [--net mainnet|devnet] [--rpc URL] [--lang ar|en|both] [--me ADDRESS] [--json]
import { readFileSync, existsSync } from 'node:fs';
import { Rpc, ENDPOINTS, analyze, renderText, render, b64ToBytes } from '../src/index.js';
import { analyzeUnsigned } from '../src/simulate.js';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = (n) => { const i = args.indexOf(`--${n}`); if (i < 0) return false; args.splice(i, 1); return true; };
const net = opt('net', 'mainnet'), lang = opt('lang', 'both'), me = opt('me', null), rpcUrl = opt('rpc', null), json = flag('json'), help = flag('help') || flag('h');
let input = args[0];
if (help || !input) {
  console.log(`Aman أمان: explain a Solana transaction in Arabic and English\n\nUsage:\n  aman <signature>            explain a confirmed transaction\n  aman <base64 | file>        explain an UNSIGNED transaction before signing (simulates on the RPC)\n\nOptions: --net mainnet|devnet  --rpc URL  --lang ar|en|both  --me ADDRESS  --json`);
  process.exit(help ? 0 : 1);
}
if (existsSync(input)) input = readFileSync(input, 'utf8').trim();
const rpc = new Rpc(rpcUrl || ENDPOINTS[net]);
let analysis;
try {
  if (/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(input)) {
    const t = await rpc.getTransaction(input);
    if (!t) { console.error('Transaction not found on this network/RPC (public RPCs keep limited history).'); process.exit(2); }
    const loaded = t.meta?.loadedAddresses ?? null;
    analysis = analyze(t.bytes, { meta: t.meta, loadedAddresses: loaded, me });
  } else {
    analysis = await analyzeUnsigned(b64ToBytes(input), rpc, { me });
  }
} catch (e) { console.error('Error:', e.message); process.exit(2); }
const out = (l) => (json ? JSON.stringify(render(analysis, l, { me }), (k, v) => (typeof v === 'bigint' ? v.toString() : v), 2) : renderText(analysis, l, { me }));
if (lang === 'both') console.log(out('en') + '\n\n' + '-'.repeat(60) + '\n\n' + out('ar')); else console.log(out(lang));
process.exit(analysis.verdict === 'danger' ? 3 : 0);
