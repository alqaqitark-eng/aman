import { analyze, render, Rpc, ENDPOINTS, b64ToBytes } from '../src/index.js';
import { analyzeUnsigned } from '../src/simulate.js';

const $ = (id) => document.getElementById(id);
const T = {
  ar: { title: 'أمان: اعرف ما توقّع عليه', sub: 'يشرح معاملة Solana بالعربية والإنجليزية قبل أن توقّع', net: 'الشبكة', label: 'الصق توقيع معاملة (للمعاملات المؤكدة) أو معاملة غير موقّعة بصيغة base64 (قبل التوقيع)', go: 'اشرح', ex: 'أمثلة:', what: 'ماذا تفعل هذه المعاملة', priv: 'يعمل التحليل كله في متصفحك. لا نرسل شيئاً إلا إلى نقطة RPC العامة التي تختارها (للتجربة المسبقة وقراءة جداول البحث).', limits: 'أمان لا يوقّع ولا يحتفظ بمفاتيح. «لم نجد تحذيرات» لا تعني أن الصفقة جيدة أو آمنة، بل أن أمان لم يجد ما يحذّر منه. البرامج غير المعروفة تُعلَّم ولا تُعدّ آمنة.', busy: 'جارٍ التحليل…', err: 'تعذّر التحليل: ', fallback: 'تعذّر الاتصال بـ RPC فعرضنا التحليل الثابت دون الأثر على الأرصدة. ' },
  en: { title: 'Aman: know what you sign', sub: 'Explains a Solana transaction in Arabic and English before you sign', net: 'Network', label: 'Paste a transaction signature (confirmed) or an UNSIGNED base64 transaction (pre-sign)', go: 'Explain', ex: 'Examples:', what: 'What this transaction does', priv: 'All analysis runs in your browser. Nothing is sent except to the public RPC you choose (for the test run and lookup tables).', limits: 'Aman does not sign and holds no keys. "No warnings found" does not mean a trade is good or safe, only that Aman found nothing to warn about. Unknown programs are flagged, never called safe.', busy: 'Analysing…', err: 'Could not analyse: ', fallback: 'Could not reach the RPC, so this is the static reading without balance effects. ' },
};
let lang = localStorage.getItem('aman-lang') || ((navigator.language || '').startsWith('ar') ? 'ar' : 'en');
let last = null, examples = [];

function setLang(l) {
  lang = l; localStorage.setItem('aman-lang', l);
  document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  const t = T[l];
  $('t-title').textContent = t.title; $('t-sub').textContent = t.sub; $('t-net').textContent = t.net; $('t-label').textContent = t.label;
  $('go').textContent = t.go; $('t-ex').textContent = t.ex; $('t-priv').textContent = t.priv; $('t-limits').textContent = t.limits;
  $('l-ar').classList.toggle('on', l === 'ar'); $('l-en').classList.toggle('on', l === 'en');
  chips(); if (last) show(last);
}
const bdi = (s) => s.replace(/([1-9A-HJ-NP-Za-km-z]{4}…[1-9A-HJ-NP-Za-km-z]{4})/g, '<bdi>$1</bdi>');
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

function show(analysis, note = '') {
  last = analysis; const r = render(analysis, lang); const t = T[lang];
  $('result').hidden = false;
  const v = $('verdict'); v.className = `verdict ${r.verdict}`; v.textContent = (note ? '' : '') + r.headline;
  $('h-what').textContent = t.what;
  $('lines').innerHTML = r.lines.map((l) => `<li>${bdi(esc(l.text))}</li>`).join('');
  $('h-effects').textContent = r.ui.effects;
  const eff = r.mineEffects.length ? r.mineEffects : r.effects.slice(0, 6);
  $('effects').innerHTML = eff.map((e) => `<li><span><bdi>${esc(e.who)}</bdi></span><span class="amt ${e.sign > 0 ? 'pos' : 'neg'}">${esc(e.text)}</span></li>`).join('') + (r.mineEffects.length && r.otherEffects.length ? `<li class="muted">${esc(r.ui.others(r.otherEffects.length))}</li>` : '');
  $('effects-card').hidden = !r.effects.length;
  $('fee').textContent = r.fee != null ? `${r.ui.fee}: ${Number(r.fee) / 1e9} SOL` : '';
  $('h-findings').textContent = r.ui.findings;
  $('findings').innerHTML = r.findings.map((f) => `<li class="${f.severity}"><span class="tag">${f.severity}</span>${bdi(esc(f.text))}${f.count > 1 ? ` ×${f.count}` : ''}</li>`).join('');
  $('findings-card').hidden = !r.findings.length;
  $('status').textContent = note;
}

function chips() {
  $('chips').innerHTML = '';
  for (const e of examples) { const b = document.createElement('button'); b.className = 'chip' + (e.kind === 'constructed' ? ' warnchip' : ''); b.textContent = e[lang]; b.onclick = () => runExample(e); $('chips').appendChild(b); }
}
function runExample(e) {
  $('tx').value = e.signature || e.base64;
  show(analyze(b64ToBytes(e.base64), e.meta ? { meta: e.meta, loadedAddresses: e.loadedAddresses } : {}));
}

async function explain() {
  const raw = $('tx').value.trim(); if (!raw) return;
  const rpc = new Rpc(ENDPOINTS[$('net').value]); $('status').textContent = T[lang].busy;
  try {
    if (/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(raw)) {
      const t = await rpc.getTransaction(raw);
      if (!t) throw new Error('not found on this network (public RPCs keep limited history)');
      show(analyze(t.bytes, { meta: t.meta, loadedAddresses: t.meta?.loadedAddresses ?? null }));
    } else {
      const bytes = b64ToBytes(raw);
      try { show(await analyzeUnsigned(bytes, rpc)); }
      catch (e) { show(analyze(bytes), T[lang].fallback + e.message); }
    }
    if (!$('status').textContent.startsWith(T[lang].fallback.slice(0, 8))) $('status').textContent = '';
  } catch (e) { $('status').textContent = T[lang].err + e.message; }
}

$('go').onclick = explain; $('l-ar').onclick = () => setLang('ar'); $('l-en').onclick = () => setLang('en');
examples = await fetch('examples.json').then((r) => r.json()).catch(() => []);
setLang(lang);
const q = new URLSearchParams(location.search);
if (q.get('example')) { const e = examples.find((x) => x.id === q.get('example')); if (e) runExample(e); }
if (q.get('lang') === 'en' || q.get('lang') === 'ar') setLang(q.get('lang'));
