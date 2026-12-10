// Builds web/examples.json from recorded mainnet fixtures + constructed dangerous examples.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { tx, fakeKey } from '../test/build.js';
import { bytesToB64 } from '../src/bytes.js';

const rec = (id, ar, en, file) => { const f = JSON.parse(readFileSync(new URL(`../test/fixtures/${file}.json`, import.meta.url))); return { id, kind: 'recorded', ar, en, signature: f.signature, base64: f.base64, meta: f.meta, loadedAddresses: f.loadedAddresses }; };
const A = fakeKey(1), B = fakeKey(2), C = fakeKey(3);
const ex = [
  rec('sol', 'تحويل SOL حقيقي (مسجّل من mainnet)', 'Real SOL transfer (recorded from mainnet)', 'sol_transfer'),
  rec('usdc', 'تحويل USDC حقيقي مع إنشاء حساب توكن', 'Real USDC transfer + token account (mainnet)', 'token_transfer'),
  rec('swap', 'عملية تبديل عبر Jupiter (mainnet)', 'A Jupiter swap (mainnet)', 'swap_jupiter'),
  rec('nft', 'معاملة NFT مضغوط (mainnet)', 'A compressed-NFT transaction (mainnet)', 'nft_or_metaplex'),
  { id: 'approve', kind: 'constructed', ar: 'مثال مبني للتحذير: إذن إنفاق غير محدود', en: 'Constructed warning example: unlimited spending permission', base64: bytesToB64(tx.approve(A, B, C, 2n ** 64n - 1n)) },
  { id: 'owner', kind: 'constructed', ar: 'مثال مبني للتحذير: نقل ملكية حساب توكن', en: 'Constructed warning example: token account ownership hand-over', base64: bytesToB64(tx.setOwner(A, B, C)) },
  { id: 'nonce', kind: 'constructed', ar: 'مثال مبني للتحذير: توقيع بلا انتهاء (durable nonce)', en: 'Constructed warning example: signature that never expires', base64: bytesToB64(tx.durableNonce(A, B, C, 1_000_000n)) },
];
writeFileSync(new URL('../web/examples.json', import.meta.url), JSON.stringify(ex));
console.log('examples:', ex.map((e) => e.id).join(', '));
