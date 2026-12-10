// Well-known program ids. `kind` is a neutral activity type used for labelling only.
// kinds: system, transfer, swap, nft, staking, lending, trading, launch, utility, unknown
export const PROGRAMS = {
  '11111111111111111111111111111111': { name: 'System Program', kind: 'system' },
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA': { name: 'SPL Token', kind: 'transfer' },
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb': { name: 'Token-2022', kind: 'transfer' },
  'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL': { name: 'Associated Token Account', kind: 'utility' },
  'ComputeBudget111111111111111111111111111111': { name: 'Compute Budget', kind: 'utility' },
  'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr': { name: 'Memo', kind: 'utility' },
  'Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo': { name: 'Memo v1', kind: 'utility' },
  'Stake11111111111111111111111111111111111111': { name: 'Stake Program', kind: 'staking' },
  'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4': { name: 'Jupiter v6', kind: 'swap' },
  'whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc': { name: 'Orca Whirlpools', kind: 'swap' },
  '675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8': { name: 'Raydium AMM', kind: 'swap' },
  'CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK': { name: 'Raydium CLMM', kind: 'swap' },
  'metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s': { name: 'Metaplex Token Metadata', kind: 'nft' },
  'CndyV3LdqHUfDLmE5naZjVN8rBZz4tqhdefbAnjHG3JR': { name: 'Metaplex Candy Machine v3', kind: 'nft' },
  'BGUMAp9Gq7iTEuizy4pqaxsTyUCBK68MDfK752saRPUY': { name: 'Metaplex Bubblegum (compressed NFTs)', kind: 'nft' },
  // Activity types we only LABEL, never promote. Shown so the user can apply their own rules.
  'KLend2g3cP87fffoy8q1mQqGKjrxjC8boSyAYavgmjD': { name: 'Kamino Lend', kind: 'lending' },
  'MFv2hWf31Z9kbCa1snEPYctwafyhdvnV7FZnsebVacA': { name: 'marginfi', kind: 'lending' },
  'So1endDq2YkqhipRh3WViPa8hdiSpxWy6z3Z6tMCpAo': { name: 'Solend', kind: 'lending' },
  'dRiftyHA39MWEi3m9aunc5MzRF1JYuBsbn6VPcn33UH': { name: 'Drift', kind: 'trading' },
  'PhoeNiXZ8ByJGLkxNfZRnkUfjvmuYqLR89jjFHGqdXY': { name: 'Phoenix', kind: 'trading' },
  '6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P': { name: 'pump.fun', kind: 'launch' },
};
export const PROGRAM_IDS = {
  system: '11111111111111111111111111111111',
  token: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  token2022: 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
  ata: 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL',
  computeBudget: 'ComputeBudget111111111111111111111111111111',
  memo: 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr',
  memoV1: 'Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo',
  stake: 'Stake11111111111111111111111111111111111111',
};
