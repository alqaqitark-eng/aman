// Verifies every program id in src/programs.js is an executable program on mainnet.
import { PROGRAMS } from '../src/programs.js';
const rpc = process.env.RPC || 'https://api.mainnet-beta.solana.com';
const ids = Object.keys(PROGRAMS);
const r = await fetch(rpc, { method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getMultipleAccounts', params: [ids, { encoding: 'base64', dataSlice: { offset: 0, length: 0 } }] }) });
const j = await r.json();
let bad = 0;
j.result.value.forEach((a, i) => { const ok = a && a.executable; if (!ok) { bad++; } console.log(ok ? 'OK ' : 'BAD', ids[i], PROGRAMS[ids[i]].name); });
process.exit(bad ? 1 : 0);
