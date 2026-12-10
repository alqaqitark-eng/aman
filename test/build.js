// Builds CONSTRUCTED legacy transactions for tests and for the demo's "dangerous example" cards.
// Keys are deterministic fake addresses; nothing here touches a network.
import { encode, decode } from '../src/base58.js';
import { PROGRAM_IDS as P } from '../src/programs.js';

export const fakeKey = (n) => encode(Uint8Array.from({ length: 32 }, (_, i) => (n * 37 + i * 11 + 5) & 0xff));
const sv = (n) => (n < 128 ? [n] : [(n & 0x7f) | 0x80, n >> 7]);
export const u32le = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
export const u64le = (n) => { let v = BigInt(n); const o = []; for (let i = 0; i < 8; i++) { o.push(Number(v & 0xffn)); v >>= 8n; } return o; };

// accounts: [{key, signer, writable}] in required order (signers first); ix: [{program: key, accounts:[key...], data:[bytes]}]
export function buildLegacy(accounts, ix) {
  for (const i of ix) for (const k of i.accounts) if (!accounts.some((a) => a.key === k)) accounts.push({ key: k, signer: false, writable: false });
  const keys = accounts.map((a) => a.key);
  for (const i of ix) if (!keys.includes(i.program)) { keys.push(i.program); accounts.push({ key: i.program, signer: false, writable: false }); }
  const nSign = accounts.filter((a) => a.signer).length;
  const roSigned = accounts.filter((a) => a.signer && !a.writable).length;
  const roUnsigned = accounts.filter((a) => !a.signer && !a.writable).length;
  const msg = [nSign, roSigned, roUnsigned, ...sv(keys.length)];
  for (const k of keys) msg.push(...decode(k));
  msg.push(...new Array(32).fill(7)); // blockhash
  msg.push(...sv(ix.length));
  for (const i of ix) { msg.push(keys.indexOf(i.program), ...sv(i.accounts.length), ...i.accounts.map((k) => keys.indexOf(k)), ...sv(i.data.length), ...i.data); }
  return Uint8Array.from([...sv(nSign), ...new Array(64 * nSign).fill(0), ...msg]);
}

export const SYSTEM = P.system, TOKEN = P.token;
export const tx = {
  solTransfer(from, to, lamports) {
    return buildLegacy([{ key: from, signer: true, writable: true }, { key: to, signer: false, writable: true }], [{ program: SYSTEM, accounts: [from, to], data: [...u32le(2), ...u64le(lamports)] }]);
  },
  approve(owner, source, delegate, amount) {
    return buildLegacy([{ key: owner, signer: true, writable: true }, { key: source, signer: false, writable: true }, { key: delegate, signer: false, writable: false }], [{ program: TOKEN, accounts: [source, delegate, owner], data: [4, ...u64le(amount)] }]);
  },
  setOwner(owner, account, newOwner) {
    return buildLegacy([{ key: owner, signer: true, writable: true }, { key: account, signer: false, writable: true }], [{ program: TOKEN, accounts: [account, owner], data: [6, 2, 1, ...decode(newOwner)] }]);
  },
  assign(wallet, program) {
    return buildLegacy([{ key: wallet, signer: true, writable: true }], [{ program: SYSTEM, accounts: [wallet], data: [...u32le(1), ...decode(program)] }]);
  },
  durableNonce(payer, nonce, to, lamports) {
    return buildLegacy([{ key: payer, signer: true, writable: true }, { key: nonce, signer: false, writable: true }, { key: to, signer: false, writable: true }], [
      { program: SYSTEM, accounts: [nonce, 'SysvarRecentB1ockHashes11111111111111111111', payer], data: [...u32le(4)] },
      { program: SYSTEM, accounts: [payer, to], data: [...u32le(2), ...u64le(lamports)] }]);
  },
  unknownProgram(payer, program, acct) {
    return buildLegacy([{ key: payer, signer: true, writable: true }, { key: acct, signer: false, writable: true }], [{ program, accounts: [payer, acct], data: [9, 9, 9] }]);
  },
};
