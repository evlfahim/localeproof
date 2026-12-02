import type { CoverageReport } from './coverage.js';
import { relativizeReport } from './report.js';

// Render a self-contained static HTML dashboard (no network, no dependencies).
export function renderDashboard(report: CoverageReport): string {
  const data = JSON.stringify(relativizeReport(report)).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LocaleProof Dashboard</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { font-family: system-ui, -apple-system, sans-serif; margin: 0; background: #0f1115; color: #e6e8ee; }
  header { padding: 24px 32px; border-bottom: 1px solid #262a33; background: #14171d; }
  h1 { margin: 0 0 4px; font-size: 22px; }
  .sub { color: #9aa3b2; font-size: 13px; }
  main { padding: 24px 32px; max-width: 1200px; margin: 0 auto; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin-bottom: 24px; }
  .card { background: #171b22; border: 1px solid #262a33; border-radius: 10px; padding: 14px; }
  .card .num { font-size: 26px; font-weight: 700; }
  .card .lbl { color: #9aa3b2; font-size: 12px; text-transform: uppercase; letter-spacing: .05em; }
  .locale-row { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 24px; }
  .locale-chip { background: #171b22; border: 1px solid #262a33; border-radius: 8px; padding: 10px 14px; flex: 1; min-width: 180px; }
  .bar { height: 6px; background: #262a33; border-radius: 3px; overflow: hidden; margin-top: 8px; }
  .bar > div { height: 100%; background: #4ade80; }
  input[type=search] { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid #2a2f3a; background: #171b22; color: inherit; margin-bottom: 16px; font-size: 14px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #22262f; vertical-align: top; }
  th { color: #9aa3b2; text-transform: uppercase; font-size: 11px; letter-spacing: .05em; }
  tr.key-row { cursor: pointer; }
  tr.key-row:hover { background: #171b22; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; margin-right: 4px; }
  .badge.missing { background: #3b1d1d; color: #fca5a5; }
  .badge.unused { background: #2a2413; color: #fcd34d; }
  .badge.mismatch { background: #1d2a3b; color: #93c5fd; }
  .badge.ok { background: #14291c; color: #86efac; }
  .value { font-family: ui-monospace, monospace; font-size: 12px; }
  .missing-val { color: #f87171; font-style: italic; }
  .copy-btn { background: #22262f; color: #e6e8ee; border: 1px solid #2a2f3a; border-radius: 6px; padding: 3px 8px; cursor: pointer; font-size: 11px; margin-left: 6px; }
  .copy-btn:hover { background: #2a2f3a; }
  .detail { display: none; background: #14171d; padding: 12px 16px; border-radius: 8px; margin: 6px 0 16px; }
  .detail.open { display: block; }
  .detail pre { background: #0f1115; padding: 10px; border-radius: 6px; overflow-x: auto; font-size: 12px; }
  .tag { color: #9aa3b2; font-size: 11px; }
  footer { text-align: center; color: #5b6472; font-size: 11px; padding: 24px; }
</style>
</head>
<body>
<header>
  <h1>LocaleProof Dashboard</h1>
  <div class="sub" id="root"></div>
</header>
<main>
  <div class="cards" id="cards"></div>
  <div class="locale-row" id="locales"></div>
  <input type="search" id="filter" placeholder="Filter keys…">
  <table>
    <thead><tr><th>Key</th><th>Status</th><th>Locales</th><th></th></tr></thead>
    <tbody id="rows"></tbody>
  </table>
</main>
<footer>LocaleProof — local-first i18n proof</footer>
<script>
const REPORT = ${data};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
document.getElementById('root').textContent = REPORT.rootDir;
const cards = [
  ['Overall coverage', REPORT.overallCoverage===null?'no data':(REPORT.overallCoverage*100).toFixed(1)+'%'],
  ['Used keys', REPORT.totalUsedKeys],
  ['Locale keys', REPORT.totalLocaleKeys],
  ['Missing', REPORT.missing.length],
  ['Unused', REPORT.unused.length],
  ['Mismatched', REPORT.mismatched.length],
];
document.getElementById('cards').innerHTML = cards.map(([l,n]) => '<div class="card"><div class="num">'+n+'</div><div class="lbl">'+l+'</div></div>').join('');
document.getElementById('locales').innerHTML = REPORT.localeCoverage.map((lc) => {
  const pct = lc.coverage===null?'0.0':(lc.coverage*100).toFixed(1);
  const pctLabel = lc.coverage===null?'no data':pct+'%';
  return '<div class="locale-chip"><div><strong>'+esc(lc.locale)+'</strong> <span class="tag">'+pctLabel+' ('+lc.coveredKeys+'/'+lc.usedKeys+')</span></div><div class="bar"><div style="width:'+pct+'%"></div></div></div>';
}).join('');
function statusBadges(k) {
  const b = [];
  if (k.missingLocales.length) b.push('<span class="badge missing">missing: '+esc(k.missingLocales.join(','))+'</span>');
  if (!k.usages.length) b.push('<span class="badge unused">unused</span>');
  if (k.placeholderMismatch) b.push('<span class="badge mismatch">placeholder mismatch</span>');
  if (!b.length) b.push('<span class="badge ok">ok</span>');
  return b.join('');
}
function render(filter) {
  const q = (filter||'').toLowerCase();
  const rows = REPORT.keys.filter((k) => !q || k.key.toLowerCase().includes(q));
  const tbody = document.getElementById('rows');
  tbody.innerHTML = '';
  for (const k of rows) {
    const tr = document.createElement('tr');
    tr.className = 'key-row';
    const localeCells = REPORT.locales.map((l) => {
      const v = k.values[l];
      return '<div class="value"><span class="tag">'+esc(l)+'</span> ' + (v === undefined ? '<span class="missing-val">(missing)</span>' : esc(v)) + '</div>';
    }).join('');
    tr.innerHTML = '<td><code>'+esc(k.key)+'</code></td><td>'+statusBadges(k)+'</td><td>'+localeCells+'</td><td><button class="copy-btn" data-key="'+esc(k.key)+'">Copy</button></td>';
    tr.addEventListener('click', (e) => {
      if (e.target.classList.contains('copy-btn')) return;
      const existing = tbody.querySelector('.detail[data-key="'+CSS.escape(k.key)+'"]');
      if (existing) { existing.remove(); return; }
      const d = document.createElement('tr');
      d.innerHTML = '<td colspan="4"><div class="detail open" data-key="'+esc(k.key)+'"><div class="tag">Usages</div><pre>'+(k.usages.length ? esc(k.usages.map((u) => u.file+':'+u.line+':'+u.column+' ('+u.call+')').join('\\n')) : '(none)')+'</pre></div></td>';
      tr.after(d);
    });
    tbody.appendChild(tr);
  }
}
document.getElementById('filter').addEventListener('input', (e) => render(e.target.value));
document.getElementById('rows').addEventListener('click', (e) => {
  const btn = e.target.closest('.copy-btn');
  if (!btn) return;
  const key = btn.getAttribute('data-key');
  const k = REPORT.keys.find((x) => x.key === key);
  if (!k) return;
  const text = REPORT.locales.map((l) => l + ': ' + (k.values[l] ?? '(missing)')).join('\\n');
  navigator.clipboard?.writeText(text).then(() => { btn.textContent = 'Copied!'; setTimeout(() => btn.textContent = 'Copy', 1200); }).catch(() => { btn.textContent = 'Copy failed'; setTimeout(() => btn.textContent = 'Copy', 1200); });
});
render('');
</script>
</body>
</html>`;
}
