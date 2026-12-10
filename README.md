# Aman (أمان): know what you sign

**Aman explains a Solana transaction in plain Arabic and English before you sign it.** It runs in your browser or in a terminal, holds no keys, signs nothing and needs no server of its own.

![Arabic result for a real USDC transfer](docs/img/usdc-ar.png)

## The problem

A wallet popup says "Approve". Underneath, the transaction may move your tokens, or only grant a stranger the right to move them later, which a balance preview does not show. For Arabic readers the gap is wider: the explanation, when there is one, is English-only. People sign what they cannot read.

## What Aman does

1. **Decodes every instruction** of a legacy or v0 transaction (System, SPL Token, Token-2022, Associated Token Account, Compute Budget, Memo, Stake) into one sentence each, in Arabic or English.
2. **Shows the net effect** on balances. For a confirmed transaction it uses the on-chain metadata. For an unsigned one it runs `simulateTransaction` on a public RPC (no signature, replaced blockhash) and diffs the accounts before and after.
3. **Raises findings, ranked.** Critical: unlimited token approvals, token-account ownership hand-over, handing your own wallet to another program. Warning: limited approvals, signatures that never expire (durable nonce), address-poisoning lookalikes, authority changes, unknown programs, lookup tables that could not be loaded, a failed test run. Info: closed accounts, activity type.
4. **Never calls anything safe.** The best verdict is "No warnings found". A program Aman does not know is flagged and left unexplained.

## What is different

| | Languages | Where the analysis runs |
|---|---|---|
| [SignLens](https://signlens.dev) | English, Simplified Chinese | its server (per its own page) |
| [SolDecode](https://github.com/jvr0x/soldecode-extension) | English | local, with your RPC |
| [Clear Sign](https://github.com/Olacode01/clear-sign), [Proofline](https://github.com/Darlington6/proofline) | English | server with an AI model |
| **Aman** | **Arabic and English, right-to-left UI** | **local; only your chosen RPC is contacted** |

Aman also shows the *activity type* of a known program (swap, NFT, lending, derivatives trading, new-token launch, staking) as a neutral label, so a user can judge it by their own rules. It does not recommend any activity. We read the READMEs of 13 similar open-source projects and found no Arabic support in any of them; the full list is in [docs/NOVELTY.md](docs/NOVELTY.md).

## Try it

```bash
git clone <this repo> && cd aman-solana
npm test                      # 22 tests, no network needed
npm run demo                  # http://localhost:8080/web/  (Arabic and English, 7 examples)

node bin/aman.mjs <signature> --lang ar            # a confirmed transaction
node bin/aman.mjs <base64-or-file> --net devnet    # an UNSIGNED transaction, before signing
node bin/aman.mjs examples/unsigned-sol-transfer.b64 --lang both --me <your-address>
```

Exit code is 3 when the verdict is "danger", so a script or an agent can stop on it.

## Use as a library

```js
import { analyze, render, b64ToBytes } from './src/index.js';
const a = analyze(b64ToBytes(base64Tx), { me: myAddress, contacts: [addressesYouKnow] });
const view = render(a, 'ar');   // { dir:'rtl', headline, lines[], effects[], findings[] }
```

## How it is tested

- **Real mainnet transactions**, recorded from a finalized block: a SOL transfer, a USDC transfer, a Jupiter swap, a v0 transaction with lookup tables, an NFT transaction, a Memo. The tests assert that our parser reproduces each on-chain signature and account count, that the decoded SOL amount equals the recipient's real balance change, and that the decoded token amount equals the real token-balance change.
- **Constructed dangerous transactions** (unlimited approval, owner change, wallet assignment, durable nonce, unknown program, lookalike address) with fake keys.
- **Wording**: every instruction type and finding has Arabic and English text, and none contains `undefined`.
- **Pre-sign path** with a stubbed RPC; the same path was also run against the real mainnet RPC.
- `npm run check:programs` verifies each labelled program id is executable on mainnet (21 of 21 at the time of writing).

## Limits, stated plainly

- Not audited. Treat it as a second pair of eyes, not a guarantee.
- It lists 21 programs. Swaps and other protocols are shown by net effect, not instruction by instruction.
- Version-1 transactions are rejected with a clear message; legacy and v0 are supported.
- A simulation is a claim by the RPC node, not a fact.
- Token-2022 extension instructions are not described.
- A browser extension that intercepts wallet requests is the next milestone; today you paste the transaction.

## Layout

`src/` core (pure, no network except `rpc.js`), `web/` demo, `bin/` CLI, `test/` tests and real fixtures, `scripts/` fixture and example builders, `docs/` notes. See [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md).

MIT licensed.
