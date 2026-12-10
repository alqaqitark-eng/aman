// analyze(): bytes (+ optional meta / tables) -> { facts, effects, findings, verdict }. Pure; no network here.
import { parseTransaction, resolveKeys, isSigner } from './tx.js';
import { decodeInstruction } from './decode.js';
import { effectsFromMeta } from './effects.js';
import { encode } from './base58.js';

export const UNLIMITED = 1n << 63n;       // anything at or above this is treated as "unlimited"
const SEVERITY = { info: 0, warn: 1, critical: 2 };

export function analyze(bytes, { tables = {}, meta = null, loadedAddresses = null, me = null, contacts = [] } = {}) {
  const tx = parseTransaction(bytes);
  let keys, unresolved = [];
  if (loadedAddresses) keys = [...tx.staticKeys, ...loadedAddresses.writable, ...loadedAddresses.readonly];
  else ({ keys, unresolved } = resolveKeys(tx, tables));
  const facts = tx.instructions.map((ix, i) => {
    if (ix.programIdIndex >= keys.length || ix.accountIndexes.some((a) => a >= keys.length)) {
      return { index: i, type: 'unresolved_accounts', program: null, accounts: [] };
    }
    return { index: i, ...decodeInstruction(ix, keys) };
  });
  const effects = meta ? effectsFromMeta(meta, keys) : null;
  const signers = tx.staticKeys.slice(0, tx.header.numRequiredSignatures);
  const feePayer = tx.staticKeys[0];
  const findings = findRisks({ tx, facts, keys, signers, feePayer, effects, unresolved, me, contacts });
  const max = findings.reduce((m, f) => Math.max(m, SEVERITY[f.severity]), 0);
  const verdict = max === 2 ? 'danger' : max === 1 ? 'warn' : 'ok';
  return { version: tx.version, feePayer, signers, keys, facts, effects, findings, verdict, unresolvedTables: unresolved };
}

const close = (a, b) => a !== b && a.slice(0, 4) === b.slice(0, 4) && a.slice(-4) === b.slice(-4);

function findRisks({ tx, facts, signers, feePayer, effects, unresolved, me, contacts }) {
  const out = [];
  const push = (code, severity, params = {}, at = null) => out.push({ code, severity, params, at });
  if (unresolved.length) push('TABLES_UNRESOLVED', 'warn', { count: unresolved.length });
  const mine = new Set([...(me ? [me] : []), ...signers]);
  const known = [...(me ? [me] : []), ...contacts];
  facts.forEach((f, i) => {
    switch (f.type) {
      case 'unknown_program': push('UNKNOWN_PROGRAM', 'warn', { program: f.program }, i); break;
      case 'unresolved_accounts': push('TABLES_UNRESOLVED', 'warn', { count: 1 }, i); break;
      case 'undecodable': push('UNDECODABLE', 'warn', { program: f.program }, i); break;
      case 'token_approve':
        push(f.amount >= UNLIMITED ? 'UNLIMITED_APPROVAL' : 'APPROVAL', f.amount >= UNLIMITED ? 'critical' : 'warn', { delegate: f.delegate, source: f.source, amount: f.amount }, i); break;
      case 'token_set_authority':
        if (f.authorityType === 'AccountOwner') push('OWNER_CHANGE', 'critical', { account: f.account, to: f.newAuthority }, i);
        else if (f.authorityType === 'CloseAccount') push('CLOSE_AUTHORITY_CHANGE', 'warn', { account: f.account, to: f.newAuthority }, i);
        else push('MINT_AUTHORITY_CHANGE', 'warn', { account: f.account, to: f.newAuthority, kind: f.authorityType }, i);
        break;
      case 'system_assign':
        if (mine.has(f.account)) push('WALLET_ASSIGNED', 'critical', { account: f.account, owner: f.owner }, i); break;
      case 'token_close': push('CLOSE_ACCOUNT', 'info', { account: f.account, to: f.destination }, i); break;
      case 'nonce_advance': if (i === 0) push('DURABLE_NONCE', 'warn', {}, i); break;
      case 'nonce_authorize': push('NONCE_AUTHORITY_CHANGE', 'warn', { to: f.newAuthority }, i); break;
      case 'stake': if (f.op === 'authorize') push('STAKE_AUTHORITY_CHANGE', 'warn', {}, i); break;
      case 'sol_transfer':
        for (const k of known) if (close(f.to, k)) push('LOOKALIKE', 'warn', { to: f.to, looksLike: k }, i);
        break;
      case 'token_transfer': break;
      default: break;
    }
    if (['lending', 'trading', 'launch', 'staking'].includes(f.kind) && f.type === 'known_program') push('ACTIVITY_TYPE', 'info', { kind: f.kind, program: f.programName }, i);
  });
  if (effects) {
    const payerOut = effects.sol.find((s) => s.address === feePayer);
    if (payerOut && payerOut.delta < 0n && effects.fee !== null) {
      const spent = -payerOut.delta - effects.fee;
      // pre balance is not in `effects`; flagged by the caller if it has it. Keep a large-absolute rule instead:
      if (spent >= 10_000_000_000n) push('LARGE_SOL_OUTFLOW', 'warn', { lamports: spent }, null);
    }
  }
  return out;
}
