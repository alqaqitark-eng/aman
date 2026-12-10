// Net balance changes. Two sources: confirmed-transaction metadata, or a pre/post simulation.
import { encode } from './base58.js';
import { u64 } from './bytes.js';
import { PROGRAM_IDS as P } from './programs.js';

export const KNOWN_TOKENS = {
  So11111111111111111111111111111111111111112: { symbol: 'wSOL', decimals: 9 },
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: { symbol: 'USDC', decimals: 6 },
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: { symbol: 'USDT', decimals: 6 },
};

// meta = getTransaction().meta; keys = full resolved account list (static + loaded)
export function effectsFromMeta(meta, keys) {
  const sol = [];
  keys.forEach((k, i) => {
    const d = BigInt(meta.postBalances[i]) - BigInt(meta.preBalances[i]);
    if (d !== 0n) sol.push({ address: k, delta: d });
  });
  const acc = new Map();
  const add = (list, sign) => {
    for (const b of list || []) {
      const key = `${b.owner}|${b.mint}`;
      const e = acc.get(key) || { owner: b.owner, mint: b.mint, decimals: b.uiTokenAmount.decimals, delta: 0n };
      e.delta += sign * BigInt(b.uiTokenAmount.amount);
      acc.set(key, e);
    }
  };
  add(meta.postTokenBalances, 1n); add(meta.preTokenBalances, -1n);
  const accountMints = {};
  for (const b of [...(meta.preTokenBalances || []), ...(meta.postTokenBalances || [])]) accountMints[keys[b.accountIndex]] = { mint: b.mint, decimals: b.uiTokenAmount.decimals };
  return { fee: BigInt(meta.fee ?? 0), sol, tokens: [...acc.values()].filter((e) => e.delta !== 0n), accountMints, source: 'confirmed' };
}

function parseTokenAccount(a) {
  if (!a || (a.owner !== P.token && a.owner !== P.token2022) || a.data.length < 165) return null;
  return { mint: encode(a.data.subarray(0, 32)), owner: encode(a.data.subarray(32, 64)), amount: u64(a.data, 64) };
}

// pre/post = arrays of {owner, lamports, data} | null aligned with keys. Mint decimals via getDecimals(mint).
export async function effectsFromSimulation(keys, pre, post, getDecimals) {
  const sol = [];
  const tokens = new Map();
  for (let i = 0; i < keys.length; i++) {
    const a = pre[i], b = post[i];
    const d = (b ? b.lamports : 0n) - (a ? a.lamports : 0n);
    if (d !== 0n) sol.push({ address: keys[i], delta: d });
    const ta = parseTokenAccount(a), tb = parseTokenAccount(b);
    if (ta || tb) {
      const t = tb || ta;
      const delta = (tb ? tb.amount : 0n) - (ta ? ta.amount : 0n);
      if (delta === 0n) continue;
      const k = `${t.owner}|${t.mint}`;
      const e = tokens.get(k) || { owner: t.owner, mint: t.mint, decimals: null, delta: 0n };
      e.delta += delta; tokens.set(k, e);
    }
  }
  for (const e of tokens.values()) e.decimals = KNOWN_TOKENS[e.mint]?.decimals ?? (await getDecimals(e.mint));
  const accountMints = {};
  keys.forEach((k, i) => { const t = parseTokenAccount(post[i] || pre[i]); if (t) accountMints[k] = { mint: t.mint, decimals: KNOWN_TOKENS[t.mint]?.decimals ?? null }; });
  for (const [k, v] of Object.entries(accountMints)) if (v.decimals == null) v.decimals = [...tokens.values()].find((e) => e.mint === v.mint)?.decimals ?? null;
  return { fee: null, sol, tokens: [...tokens.values()].filter((e) => e.delta !== 0n), accountMints, source: 'simulation' };
}
