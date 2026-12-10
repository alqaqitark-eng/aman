// All user-visible wording, in Arabic and English. Facts and findings come from analyze(); this file only words them.
import { KNOWN_TOKENS } from './effects.js';
import { UNLIMITED } from './analyze.js';

export const LANGS = ['ar', 'en'];
export const dirOf = (l) => (l === 'ar' ? 'rtl' : 'ltr');

const short = (a) => (a && a.length > 12 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a);

export function fmtSol(lamports) {
  const neg = lamports < 0n; const v = neg ? -lamports : lamports;
  const whole = v / 1_000_000_000n; const frac = (v % 1_000_000_000n).toString().padStart(9, '0').replace(/0+$/, '');
  return `${neg ? '-' : ''}${whole.toLocaleString('en-US')}${frac ? '.' + frac : ''}`;
}
export function fmtUnits(raw, decimals) {
  if (decimals == null) return `${raw.toLocaleString('en-US')}`;
  const neg = raw < 0n; const v = neg ? -raw : raw; const p = 10n ** BigInt(decimals);
  const frac = decimals ? (v % p).toString().padStart(decimals, '0').replace(/0+$/, '') : '';
  return `${neg ? '-' : ''}${(v / p).toLocaleString('en-US')}${frac ? '.' + frac : ''}`;
}

const KIND = {
  en: { swap: 'token swap', nft: 'NFT', lending: 'lending / borrowing', trading: 'leveraged or derivatives trading', launch: 'new-token launch / purchase', staking: 'staking', transfer: 'transfer', utility: 'utility', system: 'system', unknown: 'unknown' },
  ar: { swap: 'تبديل عملات', nft: 'NFT', lending: 'إقراض واقتراض', trading: 'تداول بعقود أو رافعة', launch: 'إطلاق/شراء عملة جديدة', staking: 'تفويض ستيك', transfer: 'تحويل', utility: 'خدمة مساندة', system: 'نظام', unknown: 'غير معروف' },
};
export const kindLabel = (l, k) => KIND[l][k] ?? k;

export const VERDICT = {
  en: { ok: 'No warnings found', warn: 'Read the warnings before you sign', danger: 'Dangerous: do not sign unless you fully understand it' },
  ar: { ok: 'لم نجد تحذيرات', warn: 'اقرأ التحذيرات قبل أن توقّع', danger: 'خطِر: لا توقّع إلا إن فهمت كل شيء' },
};
export const UI = {
  en: { title: 'Aman: know what you sign', what: 'What this transaction does', effects: 'Net effect on balances', findings: 'Warnings and notes', fee: 'Network fee', none: 'Nothing to show', others: (n) => `+ ${n} other accounts changed (rent, routing, counterparties)`, send: 'Receives', pay: 'Pays', unit: 'units', unknownAmt: '(raw units)', cannot: 'Aman cannot explain this part. Do not sign what you cannot read.', offline: 'Decoded locally in your browser. Nothing is sent anywhere except your chosen RPC.' },
  ar: { title: 'أمان: اعرف ما توقّع عليه', what: 'ماذا تفعل هذه المعاملة', effects: 'الأثر الصافي على الأرصدة', findings: 'تحذيرات وملاحظات', fee: 'رسوم الشبكة', none: 'لا شيء للعرض', others: (n) => `+ ${n} حسابات أخرى تغيّرت (إيجارات وتوجيه وأطراف مقابلة)`, send: 'يستلم', pay: 'يدفع', unit: 'وحدة', unknownAmt: '(وحدات خام)', cannot: 'لا يستطيع أمان شرح هذا الجزء. لا توقّع على ما لا تستطيع قراءته.', offline: 'يُفكّ الترميز محلياً في متصفحك. لا يُرسَل شيء إلا إلى نقطة RPC التي تختارها.' },
};

function who(addr, ctx, lang) {
  if (ctx.me && addr === ctx.me) return lang === 'ar' ? 'أنت' : 'you';
  return short(addr);
}
function tok(mint, ctx) {
  const k = KNOWN_TOKENS[mint]; if (k) return k;
  return { symbol: mint ? short(mint) : '?', decimals: ctx.mintDecimals?.[mint] ?? null };
}
// For unchecked token instructions the mint is not in the instruction; recover it from the token account.
function tokOf(f, ctx, accountKey) {
  const am = ctx.accountMints?.[f[accountKey]];
  const mint = f.mint ?? am?.mint;
  const t = tok(mint, ctx);
  return { symbol: t.symbol, decimals: f.decimals ?? t.decimals ?? am?.decimals ?? null };
}

const S = {
  en: {
    sol_transfer: (f, c) => `Transfer ${fmtSol(f.lamports)} SOL from ${c.w(f.from)} to ${c.w(f.to)}`,
    token_transfer: (f, c) => { const t = tokOf(f, c, 'source'); const d = t.decimals; return `Transfer ${fmtUnits(f.amount, d)}${d == null ? ' raw units of' : ''} ${t.symbol} from token account ${c.w(f.source)} to ${c.w(f.destination)}`; },
    token_approve: (f, c) => f.amount >= UNLIMITED ? `Let ${c.w(f.delegate)} spend an UNLIMITED amount from token account ${c.w(f.source)} at any time` : `Let ${c.w(f.delegate)} spend up to ${fmtUnits(f.amount, f.decimals ?? null)} from token account ${c.w(f.source)}`,
    token_revoke: (f, c) => `Remove the spending permission on token account ${c.w(f.source)}`,
    token_set_authority: (f, c) => f.newAuthority ? `Give the ${f.authorityType} authority of ${c.w(f.account)} to ${c.w(f.newAuthority)}` : `Remove the ${f.authorityType} authority of ${c.w(f.account)} for good`,
    token_close: (f, c) => `Close token account ${c.w(f.account)} and send its rent deposit to ${c.w(f.destination)}`,
    token_mint_to: (f, c) => `Create ${fmtUnits(f.amount, tok(f.mint, c).decimals)} new units of ${tok(f.mint, c).symbol} into ${c.w(f.destination)}`,
    token_burn: (f, c) => `Destroy ${fmtUnits(f.amount, tok(f.mint, c).decimals)} units of ${tok(f.mint, c).symbol} from ${c.w(f.account)}`,
    token_init_mint: (f, c) => `Set up a new token ${c.w(f.mint)}`,
    token_init_account: (f, c) => `Set up token account ${c.w(f.account)}`,
    token_sync_native: (f, c) => `Refresh wrapped-SOL balance of ${c.w(f.account)}`,
    token_other: (f) => `Token program action (type ${f.index}) that Aman does not describe`,
    ata: (f, c) => `Create the token account ${c.w(f.ata)} for wallet ${c.w(f.owner)} (paid by ${c.w(f.payer)})${f.op === 'createIdempotent' ? ' if it does not exist yet' : ''}`,
    memo: (f) => `Write a public note on-chain: “${f.text}”`,
    compute_limit: (f) => `Allow up to ${f.units.toLocaleString('en-US')} compute units`,
    compute_price: (f) => `Pay a priority fee of ${f.microLamports} micro-lamports per compute unit`,
    compute_other: () => 'Adjust compute settings',
    system_create_account: (f, c) => `Create account ${c.w(f.account)}${f.lamports ? ` funded with ${fmtSol(f.lamports)} SOL` : ''} (paid by ${c.w(f.from)})`,
    system_assign: (f, c) => `Hand account ${c.w(f.account)} over to program ${c.w(f.owner)}`,
    system_allocate: (f, c) => `Reserve ${f.space} bytes of storage on ${c.w(f.account)}`,
    system_other: (f) => `System Program action (type ${f.index})`,
    nonce_advance: (f, c) => `Advance durable nonce ${c.w(f.nonceAccount)}`,
    nonce_withdraw: (f, c) => `Withdraw ${fmtSol(f.lamports)} SOL from nonce account ${c.w(f.nonceAccount)} to ${c.w(f.to)}`,
    nonce_init: (f, c) => `Initialise nonce account ${c.w(f.nonceAccount)}`,
    nonce_authorize: (f, c) => `Change who controls nonce account to ${c.w(f.newAuthority)}`,
    stake: (f, c) => ({ delegate: 'Delegate stake', deactivate: 'Start unstaking', withdraw: `Withdraw ${f.lamports != null ? fmtSol(f.lamports) + ' SOL' : ''} from a stake account`, authorize: 'Change who controls a stake account', initialize: 'Initialise a stake account', split: 'Split a stake account', merge: 'Merge stake accounts' }[f.op] ?? `Stake program action (${f.op})`),
    known_program: (f, c) => `Call ${f.programName} (${kindLabel('en', f.kind)}). Aman does not decode its inner details; use the net effect below`,
    unknown_program: (f, c) => `Call a program Aman does not know (${short(f.program)}). It cannot be explained`,
    undecodable: (f) => `Could not read this instruction (${f.programName ?? short(f.program)}): ${f.error}`,
    unresolved_accounts: () => 'This instruction uses accounts from a lookup table that could not be loaded',
  },
  ar: {
    sol_transfer: (f, c) => `تحويل ${fmtSol(f.lamports)} SOL من ${c.w(f.from)} إلى ${c.w(f.to)}`,
    token_transfer: (f, c) => { const t = tokOf(f, c, 'source'); const d = t.decimals; return `تحويل ${fmtUnits(f.amount, d)}${d == null ? ' وحدة خام من' : ''} ${t.symbol} من حساب التوكن ${c.w(f.source)} إلى ${c.w(f.destination)}`; },
    token_approve: (f, c) => f.amount >= UNLIMITED ? `السماح لـ ${c.w(f.delegate)} بإنفاق مبلغ غير محدود من حساب التوكن ${c.w(f.source)} في أي وقت` : `السماح لـ ${c.w(f.delegate)} بإنفاق ما يصل إلى ${fmtUnits(f.amount, f.decimals ?? null)} من حساب التوكن ${c.w(f.source)}`,
    token_revoke: (f, c) => `إلغاء إذن الإنفاق عن حساب التوكن ${c.w(f.source)}`,
    token_set_authority: (f, c) => f.newAuthority ? `نقل صلاحية ${f.authorityType} على ${c.w(f.account)} إلى ${c.w(f.newAuthority)}` : `إلغاء صلاحية ${f.authorityType} على ${c.w(f.account)} نهائياً`,
    token_close: (f, c) => `إغلاق حساب التوكن ${c.w(f.account)} وإرسال وديعة إيجاره إلى ${c.w(f.destination)}`,
    token_mint_to: (f, c) => `إنشاء ${fmtUnits(f.amount, tok(f.mint, c).decimals)} وحدة جديدة من ${tok(f.mint, c).symbol} في ${c.w(f.destination)}`,
    token_burn: (f, c) => `إتلاف ${fmtUnits(f.amount, tok(f.mint, c).decimals)} وحدة من ${tok(f.mint, c).symbol} من ${c.w(f.account)}`,
    token_init_mint: (f, c) => `تهيئة عملة جديدة ${c.w(f.mint)}`,
    token_init_account: (f, c) => `تهيئة حساب توكن ${c.w(f.account)}`,
    token_sync_native: (f, c) => `تحديث رصيد SOL المغلّف في ${c.w(f.account)}`,
    token_other: (f) => `إجراء من برنامج التوكن (نوع ${f.index}) لا يشرحه أمان`,
    ata: (f, c) => `إنشاء حساب التوكن ${c.w(f.ata)} للمحفظة ${c.w(f.owner)} (يدفع التكلفة ${c.w(f.payer)})${f.op === 'createIdempotent' ? ' إن لم يكن موجوداً' : ''}`,
    memo: (f) => `كتابة ملاحظة علنية على السلسلة: «${f.text}»`,
    compute_limit: (f) => `السماح بما يصل إلى ${f.units.toLocaleString('en-US')} وحدة حوسبة`,
    compute_price: (f) => `دفع رسوم أولوية قدرها ${f.microLamports} ميكرو-لامبورت لكل وحدة حوسبة`,
    compute_other: () => 'ضبط إعدادات الحوسبة',
    system_create_account: (f, c) => `إنشاء حساب ${c.w(f.account)}${f.lamports ? ` بتمويل ${fmtSol(f.lamports)} SOL` : ''} (يدفع ${c.w(f.from)})`,
    system_assign: (f, c) => `تسليم الحساب ${c.w(f.account)} إلى البرنامج ${c.w(f.owner)}`,
    system_allocate: (f, c) => `حجز ${f.space} بايت من التخزين في ${c.w(f.account)}`,
    system_other: (f) => `إجراء من برنامج النظام (نوع ${f.index})`,
    nonce_advance: (f, c) => `تقديم nonce الدائم ${c.w(f.nonceAccount)}`,
    nonce_withdraw: (f, c) => `سحب ${fmtSol(f.lamports)} SOL من حساب nonce ${c.w(f.nonceAccount)} إلى ${c.w(f.to)}`,
    nonce_init: (f, c) => `تهيئة حساب nonce ${c.w(f.nonceAccount)}`,
    nonce_authorize: (f, c) => `تغيير المتحكّم بحساب nonce إلى ${c.w(f.newAuthority)}`,
    stake: (f) => ({ delegate: 'تفويض ستيك', deactivate: 'بدء فكّ الستيك', withdraw: `سحب ${f.lamports != null ? fmtSol(f.lamports) + ' SOL' : ''} من حساب ستيك`, authorize: 'تغيير المتحكّم بحساب ستيك', initialize: 'تهيئة حساب ستيك', split: 'تقسيم حساب ستيك', merge: 'دمج حسابات ستيك' }[f.op] ?? `إجراء من برنامج الستيك (${f.op})`),
    known_program: (f) => `استدعاء ${f.programName} (${kindLabel('ar', f.kind)}). لا يفكّ أمان تفاصيله الداخلية؛ اعتمد على الأثر الصافي أدناه`,
    unknown_program: (f) => `استدعاء برنامج لا يعرفه أمان (${short(f.program)}). لا يمكن شرحه`,
    undecodable: (f) => `تعذّرت قراءة هذه التعليمة (${f.programName ?? short(f.program)}): ${f.error}`,
    unresolved_accounts: () => 'تستخدم هذه التعليمة حسابات من جدول بحث تعذّر تحميله',
  },
};

const F = {
  en: {
    UNLIMITED_APPROVAL: (p, c) => `${c.w(p.delegate)} could spend ALL the tokens in ${c.w(p.source)} at any time, even later. Most wallet drainers use this`,
    APPROVAL: (p, c) => `${c.w(p.delegate)} gets a spending permission on ${c.w(p.source)}. Make sure you know who this is`,
    OWNER_CHANGE: (p, c) => `Ownership of token account ${c.w(p.account)} goes to ${c.w(p.to)}. You would not be able to get it back`,
    CLOSE_AUTHORITY_CHANGE: (p, c) => `Someone else (${c.w(p.to)}) could close token account ${c.w(p.account)}`,
    MINT_AUTHORITY_CHANGE: (p, c) => `Control (${p.kind}) over ${c.w(p.account)} changes${p.to ? ' to ' + c.w(p.to) : ''}`,
    WALLET_ASSIGNED: (p, c) => `Your own account ${c.w(p.account)} would be handed to program ${c.w(p.owner)}. This can lock you out of your wallet`,
    CLOSE_ACCOUNT: (p, c) => `Token account ${c.w(p.account)} will be closed (its rent returns to ${c.w(p.to)})`,
    DURABLE_NONCE: () => 'This signature has no expiry: whoever holds the signed transaction can send it at any later time',
    NONCE_AUTHORITY_CHANGE: (p, c) => `Control of a nonce account moves to ${c.w(p.to)}`,
    STAKE_AUTHORITY_CHANGE: () => 'Control of a stake account changes',
    UNKNOWN_PROGRAM: (p, c) => `Program ${c.w(p.program)} is not in Aman's list, so what it does is unknown`,
    UNDECODABLE: (p, c) => `Part of the transaction could not be read (program ${c.w(p.program)})`,
    TABLES_UNRESOLVED: () => 'Some accounts come from an address lookup table that could not be loaded, so the picture is incomplete',
    LOOKALIKE: (p, c) => `Recipient ${p.to} looks like ${p.looksLike} (same first and last 4 characters) but is a different address. This is the address-poisoning trick`,
    LARGE_SOL_OUTFLOW: (p) => `Large SOL outflow: ${fmtSol(p.lamports)} SOL`,
    SIMULATION_FAILED: (p) => `The test run (simulation) failed: ${p.err}. Signing it would probably fail or waste a fee`,
    ACTIVITY_TYPE: (p) => `Activity type: ${kindLabel('en', p.kind)} (${p.program}). Shown so you can judge it by your own rules`,
  },
  ar: {
    UNLIMITED_APPROVAL: (p, c) => `يستطيع ${c.w(p.delegate)} إنفاق كل التوكنات في ${c.w(p.source)} في أي وقت، حتى لاحقاً. هذا أسلوب أغلب سارقي المحافظ`,
    APPROVAL: (p, c) => `يحصل ${c.w(p.delegate)} على إذن إنفاق من ${c.w(p.source)}. تأكد أنك تعرف من هو`,
    OWNER_CHANGE: (p, c) => `ستنتقل ملكية حساب التوكن ${c.w(p.account)} إلى ${c.w(p.to)}. ولن تستطيع استرجاعه`,
    CLOSE_AUTHORITY_CHANGE: (p, c) => `سيستطيع شخص آخر (${c.w(p.to)}) إغلاق حساب التوكن ${c.w(p.account)}`,
    MINT_AUTHORITY_CHANGE: (p, c) => `تتغيّر صلاحية (${p.kind}) على ${c.w(p.account)}${p.to ? ' إلى ' + c.w(p.to) : ''}`,
    WALLET_ASSIGNED: (p, c) => `سيُسلَّم حسابك ${c.w(p.account)} إلى البرنامج ${c.w(p.owner)}. قد يحرمك هذا من محفظتك`,
    CLOSE_ACCOUNT: (p, c) => `سيُغلق حساب التوكن ${c.w(p.account)} (وتعود وديعته إلى ${c.w(p.to)})`,
    DURABLE_NONCE: () => 'هذا التوقيع بلا انتهاء: كل من يملك المعاملة الموقّعة يستطيع إرسالها في أي وقت لاحق',
    NONCE_AUTHORITY_CHANGE: (p, c) => `ستنتقل صلاحية حساب nonce إلى ${c.w(p.to)}`,
    STAKE_AUTHORITY_CHANGE: () => 'تتغيّر صلاحية التحكم بحساب ستيك',
    UNKNOWN_PROGRAM: (p, c) => `البرنامج ${c.w(p.program)} ليس في قائمة أمان، فما يفعله مجهول`,
    UNDECODABLE: (p, c) => `تعذّرت قراءة جزء من المعاملة (البرنامج ${c.w(p.program)})`,
    TABLES_UNRESOLVED: () => 'بعض الحسابات من جدول بحث تعذّر تحميله، فالصورة ناقصة',
    LOOKALIKE: (p) => `المستلم ${p.to} يشبه ${p.looksLike} (أول 4 وآخر 4 أحرف متطابقة) لكنه عنوان مختلف. هذه خدعة تسميم العناوين`,
    LARGE_SOL_OUTFLOW: (p) => `خروج كبير من SOL: ${fmtSol(p.lamports)} SOL`,
    SIMULATION_FAILED: (p) => `فشلت التجربة المسبقة (المحاكاة): ${p.err}. التوقيع عليها سيفشل غالباً أو يهدر رسماً`,
    ACTIVITY_TYPE: (p) => `نوع النشاط: ${kindLabel('ar', p.kind)} (${p.program}). نعرضه لتحكم عليه وفق ضوابطك أنت`,
  },
};

export function render(analysis, lang = 'en', opts = {}) {
  const ctx = { me: opts.me ?? null, mintDecimals: {}, accountMints: analysis.effects?.accountMints ?? {} };
  for (const t of analysis.effects?.tokens ?? []) ctx.mintDecimals[t.mint] = t.decimals;
  ctx.w = (a) => who(a, ctx, lang);
  const lines = analysis.facts
    .filter((f) => f.type !== 'compute_limit' && f.type !== 'compute_price' && f.type !== 'compute_other' || opts.showCompute)
    .map((f) => ({ index: f.index, type: f.type, text: (S[lang][f.type] ?? (() => f.type))(f, ctx), program: f.programName }));
  const effects = [];
  if (analysis.effects) {
    for (const s of analysis.effects.sol) effects.push({ who: ctx.w(s.address), whoFull: s.address, text: `${s.delta > 0n ? '+' : ''}${fmtSol(s.delta)} SOL`, sign: s.delta > 0n ? 1 : -1 });
    for (const t of analysis.effects.tokens) { const k = tok(t.mint, ctx); effects.push({ who: ctx.w(t.owner), whoFull: t.owner, text: `${t.delta > 0n ? '+' : ''}${fmtUnits(t.delta, t.decimals)} ${k.symbol}`, sign: t.delta > 0n ? 1 : -1 }); }
  }
  const seen = new Map();
  for (const f of analysis.findings) {
    const text = F[lang][f.code](f.params, ctx); const key = f.code + '|' + text;
    if (seen.has(key)) { seen.get(key).count++; seen.get(key).at.push(f.at); continue; }
    seen.set(key, { code: f.code, severity: f.severity, text, count: 1, at: [f.at] });
  }
  const findings = [...seen.values()].sort((a, b) => ({ critical: 0, warn: 1, info: 2 }[a.severity] - { critical: 0, warn: 1, info: 2 }[b.severity]));
  const mineSet = new Set([...(analysis.signers || []), ...(opts.me ? [opts.me] : [])]);
  effects.sort((a, b) => (mineSet.has(b.whoFull) ? 1 : 0) - (mineSet.has(a.whoFull) ? 1 : 0));
  const mineEffects = effects.filter((e) => mineSet.has(e.whoFull));
  const otherEffects = effects.filter((e) => !mineSet.has(e.whoFull));
  return { lang, dir: dirOf(lang), verdict: analysis.verdict, headline: VERDICT[lang][analysis.verdict], lines, effects, mineEffects, otherEffects, findings, fee: analysis.effects?.fee ?? null, ui: UI[lang] };
}

export function renderText(analysis, lang = 'en', opts = {}) {
  const r = render(analysis, lang, opts); const u = r.ui; const out = [];
  out.push(`[${r.verdict.toUpperCase()}] ${r.headline}`, '', `${u.what}:`);
  r.lines.forEach((l, i) => out.push(`  ${i + 1}. ${l.text}`));
  if (r.effects.length) {
    out.push('', `${u.effects}:`);
    (r.mineEffects.length ? r.mineEffects : r.effects.slice(0, 6)).forEach((e) => out.push(`  ${e.who}: ${e.text}`));
    if (r.mineEffects.length && r.otherEffects.length) out.push(`  ${u.others(r.otherEffects.length)}`);
  }
  if (r.fee != null) out.push(`  ${u.fee}: ${fmtSol(r.fee)} SOL`);
  if (r.findings.length) { out.push('', `${u.findings}:`); r.findings.forEach((f) => out.push(`  [${f.severity}] ${f.text}${f.count > 1 ? ` (x${f.count})` : ''}`)); }
  return out.join('\n');
}
