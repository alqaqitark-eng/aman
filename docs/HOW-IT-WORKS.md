# How Aman works

## Pipeline

```
bytes ──parseTransaction──► header, keys, instructions, lookups
      ──resolveKeys───────► full account list (static + lookup-table keys)
      ──decodeInstruction─► structured facts (no wording)
      ──effects───────────► net SOL and token changes (metadata or simulation)
      ──findRisks─────────► findings with severity
      ──render(lang)──────► sentences, effects, findings in Arabic or English
```

Facts and wording are separate on purpose. `decode.js` knows byte layouts. `i18n.js` knows language. Adding a third language touches only `i18n.js`, and a test fails if any fact type or finding code lacks text.

## Parsing

A legacy message is: header (3 bytes), account keys, blockhash, instructions. A v0 message starts with a version byte (0x80) and ends with address-table lookups. The full account order is static keys, then loaded writable keys, then loaded read-only keys. Aman fetches the lookup tables from the RPC (56-byte header, then 32-byte addresses) for unsigned transactions, and reads the already-resolved list from the metadata for confirmed ones. If a table cannot be loaded, Aman says so instead of guessing.

## Effects

- **Confirmed**: `postBalances − preBalances` for SOL, and token-balance entries grouped by owner and mint.
- **Unsigned**: read every account before, run `simulateTransaction` with `sigVerify:false` and `replaceRecentBlockhash:true`, ask for the post-state of the same accounts, then diff. Token accounts are read from the SPL layout (mint, owner, amount). If the simulation fails, no effects are shown, and the failure is itself a finding.

## Risk rules

| Code | Severity | Trigger |
|---|---|---|
| UNLIMITED_APPROVAL | critical | `Approve` with amount at or above 2^63 |
| OWNER_CHANGE | critical | `SetAuthority(AccountOwner)` |
| WALLET_ASSIGNED | critical | System `Assign` of a signer's own account |
| APPROVAL | warn | any other `Approve` |
| DURABLE_NONCE | warn | first instruction is `AdvanceNonceAccount` |
| LOOKALIKE | warn | recipient shares first and last 4 characters with a known address but differs |
| UNKNOWN_PROGRAM / UNDECODABLE / TABLES_UNRESOLVED | warn | Aman cannot read part of it |
| CLOSE_ACCOUNT / ACTIVITY_TYPE | info | closed token account; known lending, trading, launch or staking program |

The verdict is the highest severity found. There is no "safe" verdict.

## Arabic and right-to-left

Sentences are written natively, not machine-translated word by word. Addresses and amounts are wrapped in isolated left-to-right runs (`<bdi>`, `unicode-bidi: isolate`) so they do not scramble inside right-to-left text. The page switches `dir` and `lang` on the root element.

## Adding a program

Add its id to `src/programs.js` with a name and a neutral `kind`. Run `npm run check:programs` to confirm it is executable on mainnet. For instruction-level decoding, add a case in `decode.js` and a sentence in both languages; the i18n test will remind you.

## Privacy

No analytics and no server. The only network calls are JSON-RPC to the endpoint you pick: `getTransaction`, `getMultipleAccounts`, `simulateTransaction`. Run your own RPC to avoid sharing the transaction with a public one.
