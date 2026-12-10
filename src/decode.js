// Turns each instruction into a structured "fact". No wording here: wording lives in i18n.js.
import { PROGRAMS, PROGRAM_IDS as P } from './programs.js';
import { u32, u64 } from './bytes.js';
import { encode } from './base58.js';

const AUTH_TYPES = ['MintTokens', 'FreezeAccount', 'AccountOwner', 'CloseAccount'];
const text = (d) => new TextDecoder('utf-8', { fatal: false }).decode(d);

export function decodeInstruction(ix, keys) {
  const program = keys[ix.programIdIndex];
  const acc = ix.accountIndexes.map((i) => keys[i]);
  const d = ix.data;
  const info = PROGRAMS[program];
  const base = { program, programName: info?.name ?? null, kind: info?.kind ?? 'unknown', accounts: acc };
  try {
    switch (program) {
      case P.system: return { ...base, ...system(d, acc) };
      case P.token: case P.token2022: return { ...base, ...token(d, acc, program === P.token2022) };
      case P.ata: return { ...base, type: 'ata', op: d.length === 0 ? 'create' : ['create', 'createIdempotent', 'recoverNested'][d[0]] ?? 'unknown', payer: acc[0], ata: acc[1], owner: acc[2], mint: acc[3] };
      case P.computeBudget: return { ...base, ...computeBudget(d) };
      case P.memo: case P.memoV1: return { ...base, type: 'memo', text: text(d) };
      case P.stake: return { ...base, ...stake(d, acc) };
      default: return { ...base, type: info ? 'known_program' : 'unknown_program', dataLength: d.length };
    }
  } catch (e) {
    return { ...base, type: 'undecodable', error: String(e.message || e) };
  }
}

function system(d, a) {
  const i = u32(d);
  switch (i) {
    case 0: return { type: 'system_create_account', from: a[0], account: a[1], lamports: u64(d, 4), space: u64(d, 12), owner: encode(d.subarray(20, 52)) };
    case 1: return { type: 'system_assign', account: a[0], owner: encode(d.subarray(4, 36)) };
    case 2: return { type: 'sol_transfer', from: a[0], to: a[1], lamports: u64(d, 4) };
    case 3: { const sl = Number(u64(d, 36)); const o = 44 + sl; return { type: 'system_create_account', from: a[0], account: a[1], lamports: u64(d, o), space: u64(d, o + 8), owner: encode(d.subarray(o + 16, o + 48)), withSeed: true }; }
    case 4: return { type: 'nonce_advance', nonceAccount: a[0] };
    case 5: return { type: 'nonce_withdraw', nonceAccount: a[0], to: a[1], lamports: u64(d, 4) };
    case 6: return { type: 'nonce_init', nonceAccount: a[0] };
    case 7: return { type: 'nonce_authorize', nonceAccount: a[0], newAuthority: encode(d.subarray(4, 36)) };
    case 8: return { type: 'system_allocate', account: a[0], space: u64(d, 4) };
    case 10: return { type: 'system_assign', account: a[0], owner: encode(d.subarray(d.length - 32)), withSeed: true };
    case 11: return { type: 'sol_transfer', from: a[0], to: a[2], lamports: u64(d, 4), withSeed: true };
    default: return { type: 'system_other', index: i };
  }
}

function token(d, a, is2022) {
  const t = d[0];
  const common = { token2022: is2022 };
  switch (t) {
    case 3: return { ...common, type: 'token_transfer', source: a[0], destination: a[1], authority: a[2], amount: u64(d, 1), checked: false };
    case 12: return { ...common, type: 'token_transfer', source: a[0], mint: a[1], destination: a[2], authority: a[3], amount: u64(d, 1), decimals: d[9], checked: true };
    case 4: return { ...common, type: 'token_approve', source: a[0], delegate: a[1], owner: a[2], amount: u64(d, 1), checked: false };
    case 13: return { ...common, type: 'token_approve', source: a[0], mint: a[1], delegate: a[2], owner: a[3], amount: u64(d, 1), decimals: d[9], checked: true };
    case 5: return { ...common, type: 'token_revoke', source: a[0], owner: a[1] };
    case 6: return { ...common, type: 'token_set_authority', account: a[0], authorityType: AUTH_TYPES[d[1]] ?? `type${d[1]}`, newAuthority: d[2] === 1 ? encode(d.subarray(3, 35)) : null };
    case 7: case 14: return { ...common, type: 'token_mint_to', mint: a[0], destination: a[1], authority: a[2], amount: u64(d, 1) };
    case 8: case 15: return { ...common, type: 'token_burn', account: a[0], mint: a[1], authority: a[2], amount: u64(d, 1) };
    case 9: return { ...common, type: 'token_close', account: a[0], destination: a[1], owner: a[2] };
    case 0: case 20: return { ...common, type: 'token_init_mint', mint: a[0] };
    case 1: case 16: case 18: return { ...common, type: 'token_init_account', account: a[0], mint: a[1] };
    case 17: return { ...common, type: 'token_sync_native', account: a[0] };
    default: return { ...common, type: 'token_other', index: t };
  }
}

function computeBudget(d) {
  switch (d[0]) {
    case 2: return { type: 'compute_limit', units: u32(d, 1) };
    case 3: return { type: 'compute_price', microLamports: u64(d, 1) };
    case 1: return { type: 'compute_other', what: 'heap' };
    case 4: return { type: 'compute_other', what: 'loaded_accounts' };
    default: return { type: 'compute_other', what: 'other' };
  }
}

function stake(d, a) {
  const i = u32(d);
  const names = { 0: 'initialize', 2: 'delegate', 3: 'split', 4: 'withdraw', 5: 'deactivate', 7: 'authorize', 9: 'merge' };
  return { type: 'stake', op: names[i] ?? `index${i}`, account: a[0], lamports: i === 4 ? u64(d, 4) : null };
}
