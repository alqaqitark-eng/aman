# Novelty check (2026-12-10)

Question: does a tool already explain a Solana transaction in Arabic before signing? Method: GitHub repository search (7 queries), web search (Chrome Web Store, product sites, Colosseum, MLH, Superteam Earn listings), the `solanabr/skill-bounty` pull-request list, and X full-archive search (English and Arabic, since 2026-06).

## Verdict

- The **general idea is taken**: at least 25 projects explain Solana transactions before signing, several are mature (SignLens, SolDecode, Ledger Clear Signing).
- The **Arabic layer is not**: none of the 13 READMEs we read mentions Arabic, SignLens publishes "English and Simplified Chinese" only (and says more are planned), and an Arabic X search returned no Solana transaction explainer. An Arabic blog post exists for `tx-explainer`, but the tool prints English.
- Our difference is therefore: **native Arabic and English explanations with a right-to-left UI, analysis that runs locally, and neutral activity-type labels**. This is a niche advantage that a bigger project could copy; it is not a moat.

## Close competitors

| Project | Link | Notes |
|---|---|---|
| SignLens | https://signlens.dev · https://github.com/signlens/signlens-extension | Extension, EN + zh-CN, explanation computed by its server |
| SolDecode | https://chromewebstore.google.com/detail/soldecode-solana-transact/hahcakjanadljdoodinadomeialnodgc · https://github.com/jvr0x/soldecode-extension | Chrome extension, local, English |
| SignSafe | https://signsafe.xyz | Simulation plus verdict |
| Clear Sign | https://github.com/Olacode01/clear-sign · https://clear-sign-beta.vercel.app | Hackathon, devnet, AI explanation |
| Docent | https://docent-kohl.vercel.app | Paste a transaction, plain English |
| TX X-Ray | https://solana-xray.vercel.app · https://github.com/mbbairagii/solana-xray | Simulator and risk score |
| Read Before You Sign | https://www.mlh.com/events/solana-hackathon/submissions/01a1bc17-f2ee-a0f8-36c3-a7813afd06b1 | MLH Solana hackathon, Chrome extension |
| Proofline | https://github.com/Darlington6/proofline | MLH hackathon, proof receipts |
| sol-security-transaction | https://github.com/AshishChikane/sol-security-transaction | Pre-sign firewall for humans and agents |
| SolGuard | https://colosseum.com/arena/projects/solguard-3 | Colosseum, AI explainer |
| ChainGPT | https://github.com/lazim17/ChainGPT · https://colosseum.com/arena/profiles/aditya007 | Colosseum, browser extension |
| Walour | https://github.com/Walour/Walour | Frontier hackathon, scam protection extension |
| solana-agentic-tx-reviewer | https://github.com/plutohan/solana-agentic-tx-reviewer | Built for the Superteam Agentic Engineering grant |
| solana-explain | https://vtx-labs.github.io/solana-explain/index.html | Library, plain-English reports |
| tx-explainer | https://github.com/AbdeldjalilChougui/tx-explainer · https://abdeldjalilchougui.biz/ar/blog/tx-explainer | CLI, English output, Arabic blog post |
| sol-tx-explainer | https://github.com/SLeePPeRR159/sol-tx-explainer | Offline explainer, drainer warnings |
| WaitWhat.SOL | https://github.com/prathignas/WaitWhat.SOL | Paste a signature, AI explanation |
| solanaguard-ai | https://github.com/sammy-nug/solanaguard-ai | Devnet risk findings |
| Wallet-Transaction-Guard | https://github.com/deeneycode/Wallet-Transaction-Guard | Rust app, simulate before signing |
| solanaut, solexplain, solana-tx-decoder, txdecode, solana-tx-parser, SolanaLens-AI | https://github.com/Asenlan/solanaut · https://github.com/jsvisa/solexplain · https://github.com/Sugusdaddy/solana-tx-decoder · https://github.com/PrajwalGraj/txdecode · https://github.com/abwajidjamali/solana-tx-parser · https://github.com/SeunOnTech/SolanaLens-AI | Decoders and explainers, English |
| Solana Preflight | https://github.com/kake4ever/solana-preflight-api | Paid per-call explainer for agents |
| PreSign, Kalyx | X: @Pre_sign_ (https://x.com/i/status/2118039322763088113), https://x.com/i/status/2122605820147888581 | Multisig explainer; wallet with drainer detection |
| Ledger Clear Signing for Solana | https://x.com/i/status/2122344707539743130 | Hardware wallet, Jupiter and Kamino first |
| Skill-bounty entries | https://github.com/solanabr/skill-bounty/pull/4 · /56 · /117 · /28 · /146 | sign-safe, tx-risk-skill, solana-tx-guard (x2), safe-onchain-agent-skill |

## Limits of this search

Search indexes are not exhaustive and GitHub code search needs a login, so "no Arabic" rests on READMEs, product pages and Chrome Store text, not on a scan of every source file. Re-run before claiming "first".
