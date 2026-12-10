import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { encode, decode } from '../src/base58.js';
import { parseTransaction } from '../src/tx.js';
import { analyze } from '../src/analyze.js';
import { analyzeUnsigned } from '../src/simulate.js';
import { render, renderText, fmtSol, fmtUnits, LANGS } from '../src/i18n.js';
import { b64ToBytes, bytesToB64 } from '../src/bytes.js';
import { tx, fakeKey, buildLegacy } from './build.js';
import { PROGRAMS } from '../src/programs.js';

const fx = Object.fromEntries(readdirSync(new URL('./fixtures/', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url)))]));
const run = (f, extra = {}) => analyze(b64ToBytes(f.base64), { meta: f.meta, loadedAddresses: f.loadedAddresses, ...extra });
const A = fakeKey(1), B = fakeKey(2), C = fakeKey(3);

test('base58 round-trips and matches a known value', () => {
  assert.equal(encode(new Uint8Array(32)), '11111111111111111111111111111111');
  const k = decode('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
  assert.equal(k.length, 32);
  assert.equal(encode(k), 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
  assert.throws(() => decode('0OIl'), /invalid base58/);
});

test('real mainnet fixtures: parser reproduces the on-chain signature and account count', () => {
  const names = Object.keys(fx);
  assert.ok(names.length >= 6, `expected 6+ real fixtures, got ${names.length}`);
  for (const n of names) {
    const f = fx[n]; const t = parseTransaction(b64ToBytes(f.base64));
    assert.equal(encode(t.signatures[0]), f.signature, n);
    const a = run(f);
    assert.equal(a.keys.length, f.meta.preBalances.length, `${n}: resolved keys must equal on-chain account count`);
  }
});

test('SOL transfer fixture: decoded amount equals the recipient balance change on chain', () => {
  const f = fx.sol_transfer; const a = run(f);
  const t = a.facts.find((x) => x.type === 'sol_transfer');
  const i = a.keys.indexOf(t.to);
  assert.equal(BigInt(f.meta.postBalances[i]) - BigInt(f.meta.preBalances[i]), t.lamports);
});

test('token transfer fixture: decoded amount equals the on-chain token balance change', () => {
  const f = fx.token_transfer; const a = run(f);
  const t = a.facts.find((x) => x.type === 'token_transfer');
  const dst = a.effects.accountMints[t.destination];
  assert.ok(dst, 'destination token account is known from metadata');
  const e = a.effects.tokens.find((x) => x.mint === dst.mint && x.delta > 0n);
  assert.equal(e.delta, t.amount);
});

test('v0 transaction with lookup tables resolves through loadedAddresses', () => {
  const f = fx.v0_lookup; const a = run(f);
  assert.equal(a.version, 0);
  assert.ok(f.loadedAddresses.writable.length + f.loadedAddresses.readonly.length > 0);
  assert.equal(a.unresolvedTables.length, 0);
});

test('without lookup tables a v0 transaction says so instead of guessing', () => {
  const a = analyze(b64ToBytes(fx.v0_lookup.base64));
  assert.ok(a.unresolvedTables.length > 0);
  assert.ok(a.findings.some((f) => f.code === 'TABLES_UNRESOLVED'));
});

test('swap fixture is labelled as a swap and its effect comes from the net balances', () => {
  const a = run(fx.swap_jupiter);
  assert.ok(a.facts.some((f) => f.programName === 'Jupiter v6' && f.kind === 'swap'));
  assert.ok(a.effects.tokens.length >= 2);
});

test('clean SOL transfer: OK verdict, no findings', () => {
  const a = analyze(tx.solTransfer(A, B, 1_500_000_000n));
  assert.equal(a.verdict, 'ok'); assert.equal(a.findings.length, 0);
  assert.match(renderText(a, 'en'), /1\.5 SOL/);
});

test('unlimited token approval is critical', () => {
  const a = analyze(tx.approve(A, B, C, 2n ** 64n - 1n));
  assert.equal(a.verdict, 'danger');
  assert.equal(a.findings[0].code, 'UNLIMITED_APPROVAL');
  assert.match(renderText(a, 'ar'), /غير محدود/);
});

test('limited approval is a warning, not critical', () => {
  const a = analyze(tx.approve(A, B, C, 5_000_000n));
  assert.equal(a.verdict, 'warn'); assert.equal(a.findings[0].code, 'APPROVAL');
});

test('token account ownership hand-over is critical', () => {
  const a = analyze(tx.setOwner(A, B, C));
  assert.equal(a.verdict, 'danger'); assert.equal(a.findings[0].code, 'OWNER_CHANGE');
});

test('assigning your own wallet to another program is critical', () => {
  const a = analyze(tx.assign(A, C));
  assert.equal(a.findings[0].code, 'WALLET_ASSIGNED'); assert.equal(a.verdict, 'danger');
});

test('durable nonce as first instruction warns about no expiry', () => {
  const a = analyze(tx.durableNonce(A, B, C, 1000n));
  assert.ok(a.findings.some((f) => f.code === 'DURABLE_NONCE'));
});

test('unknown program is a warning and is never called safe', () => {
  const a = analyze(tx.unknownProgram(A, fakeKey(9), B));
  assert.equal(a.verdict, 'warn'); assert.equal(a.findings[0].code, 'UNKNOWN_PROGRAM');
});

test('address-poisoning lookalike is flagged against contacts', () => {
  const contact = A;                                   // real contact
  const mid = A.length >> 1; const swap = A[mid] === 'a' ? 'b' : 'a';
  const lookalike = A.slice(0, mid) + swap + A.slice(mid + 1);
  assert.equal(decode(lookalike).length, 32);
  assert.equal(lookalike.slice(0, 4), contact.slice(0, 4)); assert.equal(lookalike.slice(-4), contact.slice(-4));
  const a = analyze(tx.solTransfer(B, lookalike, 1n), { contacts: [contact] });
  assert.ok(a.findings.some((f) => f.code === 'LOOKALIKE'));
});

test('lending and trading programs are only LABELLED, with neutral wording', () => {
  const kamino = Object.entries(PROGRAMS).find(([, v]) => v.kind === 'lending')[0];
  const a = analyze(tx.unknownProgram(A, kamino, B));
  const f = a.findings.find((x) => x.code === 'ACTIVITY_TYPE');
  assert.ok(f && f.severity === 'info');
  const en = renderText(a, 'en'); const ar = renderText(a, 'ar');
  assert.match(en, /your own rules/); assert.match(ar, /ضوابطك/);
  assert.doesNotMatch(en, /recommend|profit|earn|APY/i);
});

test('garbage input throws a clear error instead of a wrong explanation', () => {
  assert.throws(() => analyze(new Uint8Array([1, 2, 3])), /unexpected end|invalid/);
  assert.throws(() => analyze(Uint8Array.from([0, 0x81, 0, 0, 0])), /unsupported transaction version/);
});

test('i18n: every fact type and finding code has Arabic and English wording', () => {
  const types = new Set(); const codes = new Set();
  for (const f of Object.values(fx)) { const a = run(f); a.facts.forEach((x) => types.add(x.type)); a.findings.forEach((x) => codes.add(x.code)); }
  for (const t of [tx.approve(A, B, C, 1n), tx.setOwner(A, B, C), tx.assign(A, C), tx.durableNonce(A, B, C, 1n), tx.unknownProgram(A, fakeKey(9), B)]) { const a = analyze(t); a.facts.forEach((x) => types.add(x.type)); a.findings.forEach((x) => codes.add(x.code)); }
  for (const l of LANGS) for (const f of Object.values(fx)) { const r = render(run(f), l); assert.ok(r.lines.length > 0); r.lines.forEach((x) => assert.ok(x.text && !/undefined|\[object/.test(x.text), `${l}: ${x.text}`)); r.findings.forEach((x) => assert.ok(!/undefined|NaN/.test(x.text))); }
  assert.ok(types.size >= 8 && codes.size >= 6);
  const ar = render(run(fx.sol_transfer), 'ar');
  assert.equal(ar.dir, 'rtl'); assert.match(ar.lines[0].text, /[\u0600-\u06FF]/);
  assert.equal(render(run(fx.sol_transfer), 'en').dir, 'ltr');
});

test('number formatting', () => {
  assert.equal(fmtSol(1_500_000_000n), '1.5'); assert.equal(fmtSol(-1n), '-0.000000001'); assert.equal(fmtSol(0n), '0');
  assert.equal(fmtUnits(19_590_000n, 6), '19.59'); assert.equal(fmtUnits(5n, 0), '5');
});

test('pre-sign path: simulation diff gives the net effect (stubbed RPC, no network)', async () => {
  const bytes = tx.solTransfer(A, B, 2_000_000_000n);
  const rpc = {
    fetchLookupTables: async () => ({}),
    getMultipleAccounts: async (keys) => keys.map((k) => ({ owner: '11111111111111111111111111111111', lamports: k === A ? 5_000_000_000n : 1n, data: new Uint8Array(0) })),
    call: async (m) => { assert.equal(m, 'simulateTransaction'); return { value: { err: null, unitsConsumed: 150, logs: [], accounts: [
      { owner: '11111111111111111111111111111111', lamports: 2_999_995_000, data: ['', 'base64'] },
      { owner: '11111111111111111111111111111111', lamports: 2_000_000_001, data: ['', 'base64'] },
      null] } }; },
  };
  const a = await analyzeUnsigned(bytes, rpc);
  const mine = a.effects.sol.find((s) => s.address === A);
  assert.equal(mine.delta, -2_000_005_000n);
  assert.equal(a.effects.sol.find((s) => s.address === B).delta, 2_000_000_000n);
  assert.equal(a.effects.source, 'simulation');
});

test('failed simulation becomes a finding', async () => {
  const rpc = { fetchLookupTables: async () => ({}), getMultipleAccounts: async (k) => k.map(() => null), call: async () => ({ value: { err: { InstructionError: [0, 'Custom'] }, accounts: null, logs: [] } }) };
  const a = await analyzeUnsigned(tx.solTransfer(A, B, 1n), rpc);
  assert.ok(a.findings.some((f) => f.code === 'SIMULATION_FAILED'));
});

test('round trip through base64 helpers', () => { const b = tx.solTransfer(A, B, 9n); assert.deepEqual(b64ToBytes(bytesToB64(b)), b); });
