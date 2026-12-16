/* =========================================================
   Management Dashboard
   ========================================================= */
const DASH = { period: 'month', dept: '', from: '', to: '', days: 14, loaded: false, appr: 'qc' };
function periodRange(p = DASH.period) {
  const T = today(); const t1 = addDays(T, 1);
  let r;
  if (p === 'today') r = [T, t1];
  else if (p === 'yesterday') r = [addDays(T, -1), T];
  else if (p === 'week') r = [addDays(T, -((T.getDay() + 6) % 7)), t1];
  else if (p === 'month') r = [new Date(T.getFullYear(), T.getMonth(), 1), t1];
  else { const f = DASH.from ? pd(DASH.from) : addDays(T, -13); const t = DASH.to ? addDays(pd(DASH.to), 1) : t1; r = [f, t]; }
  const len = r[1] - r[0]; return { cur: r, prev: [new Date(r[0] - len), r[0]] };
}
const inR = (s, r) => { const d = pd(s); return d >= r[0] && d < r[1]; };
const dOk = d => !DASH.dept || d === DASH.dept;
const PERIOD_LABEL = { today: 'Today', yesterday: 'Yesterday', week: 'This week', month: 'This month', custom: 'Custom range' };

function dashMetrics(r) {
  const inw = S.inwards.filter(i => dOk(i.dept));
  const m = {};
  m.inward = inw.filter(i => inR(i.at, r)).reduce((s, i) => s + i.qty, 0);
  m.inwardN = inw.filter(i => inR(i.at, r)).length;
  m.qcApproved = inw.filter(i => i.qc && i.qc.decision === 'QC Approved' && inR(i.qc.at, r)).reduce((s, i) => s + i.qc.approvedQty, 0);
  m.consumed = S.issues.filter(x => dOk(x.dept) && inR(x.at, r)).reduce((s, x) => s + x.qty, 0);
  m.output = S.outputs.filter(o => dOk(o.dept) && inR(o.at, r)).reduce((s, o) => s + o.qty, 0);
  m.receipts = S.stockTx.filter(t => t.type === 'Store Receipt' && inR(t.at, r) && (!DASH.dept || mat(t.mat).dept === DASH.dept)).reduce((s, t) => s + t.qty, 0);
  m.fgIn = S.fgTx.filter(t => t.qty > 0 && inR(t.at, r) && (!DASH.dept || prod(t.product).dept === DASH.dept)).reduce((s, t) => s + t.qty, 0);
  m.fgOut = -S.fgTx.filter(t => t.qty < 0 && inR(t.at, r) && (!DASH.dept || prod(t.product).dept === DASH.dept)).reduce((s, t) => s + t.qty, 0);
  return m;
}
function dailySeries(n, fn) { const T = today(); return Array.from({ length: n }, (_, i) => { const d0 = addDays(T, i - n + 1); return fn([d0, addDays(d0, 1)]); }); }
function snapshot() {
  const qcPend = S.inwards.filter(i => dOk(i.dept) && ['Pending QC', 'Under QC Inspection'].includes(i.status));
  const fqcPend = S.outputs.filter(o => dOk(o.dept) && o.status === 'Pending Final QC');
  const stock = S.materials.filter(m => dOk(m.dept)).reduce((s, m) => s + matBalance(m.code), 0);
  const fg = S.fgStock.filter(f => dOk(prod(f.product).dept)).reduce((s, f) => s + f.avail, 0);
  return { qcPend, fqcPend, stock, fg };
}

PAGES.dashboard = {
  render() {
    const e = me(); const h = new Date().getHours();
    const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    const who = role() === 'Admin' ? 'Administrator' : e.name.split(' ')[0];
    const head = `<div class="ph"><div><div class="eyebrow">${ic('activity')}Management dashboard · ${PERIOD_LABEL[DASH.period]}</div><h1>${greet}, ${esc(who)}</h1><p>Here's what's happening across your manufacturing operations today.</p></div>
      <div class="ph-actions">${seg('dashPeriod', [['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'This week'], ['month', 'This month'], ['custom', 'Custom']], DASH.period)}
      <select class="fsel" id="dashDept" style="height:36px"><option value="">All departments</option>${INWARD_DEPTS.map(d => `<option ${DASH.dept === d ? 'selected' : ''}>${d}</option>`).join('')}</select>
      <button class="btn" data-act="exportMenu" data-id="dash">${ic('download')}Export</button></div></div>
      <div id="customRange" class="card ${DASH.period === 'custom' ? '' : 'hidden'}" style="padding:12px 16px;margin:-8px 0 18px;display:${DASH.period === 'custom' ? 'flex' : 'none'};gap:12px;align-items:center;flex-wrap:wrap">${ic('calendar-range')}<span class="muted">Custom range</span><input type="date" class="inp" style="width:170px" id="dFrom" value="${DASH.from || isoD(addDays(today(), -13))}"><span class="faint">to</span><input type="date" class="inp" style="width:170px" id="dTo" value="${DASH.to || isoD(today())}"><button class="btn sm primary" id="dApply">Apply</button></div>`;
    if (!DASH.loaded) return head + dashSkeleton();
    return head + dashBody();
  },
  mount() {
    SEG_HANDLERS.dashPeriod = v => { DASH.period = v; rerender(); };
    $('#dashDept').onchange = e => { DASH.dept = e.target.value; rerender(); };
    const ap = $('#dApply'); if (ap) ap.onclick = () => { DASH.from = $('#dFrom').value; DASH.to = $('#dTo').value; if (pd(DASH.from) > pd(DASH.to)) { toast('Invalid range', 'From date must be before To date', 'err'); return; } rerender(); };
    if (!DASH.loaded) { setTimeout(() => { DASH.loaded = true; if (CUR.route === 'dashboard') rerender(); }, 520); return; }
    drawDashCharts();
    SEG_HANDLERS.prodDays = v => { DASH.days = +v; const c = CHARTS.find(x => x.canvas.id === 'cProd'); if (c) { c.destroy(); CHARTS.splice(CHARTS.indexOf(c), 1); } drawProdChart(); };
    SEG_HANDLERS.apprTab = v => { DASH.appr = v; $('#apprList').innerHTML = approvalsList(); icons($('#apprList')); };
  },
};
function dashSkeleton() {
  const blk = (h, w = '100%') => `<div class="sk" style="height:${h}px;width:${w}"></div>`;
  return `<div class="kpis">${Array(8).fill(0).map(() => `<div class="kpi">${blk(14, '55%')}<div style="height:14px"></div>${blk(26, '70%')}<div style="height:12px"></div>${blk(12, '45%')}</div>`).join('')}</div>
  <div class="card mt" style="padding:18px">${blk(52)}</div>
  <div class="grid g-dash mt"><div class="card" style="padding:18px">${blk(16, '30%')}<div style="height:16px"></div>${blk(250)}</div><div class="card" style="padding:18px">${blk(16, '40%')}<div style="height:16px"></div>${blk(250)}</div></div>`;
}
function dashBody() {
  const { cur, prev } = periodRange(); const m = dashMetrics(cur); const p = dashMetrics(prev); const sn = snapshot();
  const sp = (fn) => dailySeries(14, fn);
  const pl = PERIOD_LABEL[DASH.period].toLowerCase();
  const K = [
    { l: 'Total material inward', i: 'truck', v: m.inward, d: deltaHtml(m.inward, p.inward), s: sp(r => dashMetrics(r).inward), nav: 'inward', c: SER[0] },
    { l: 'QC pending', i: 'flask-conical', v: sn.qcPend.reduce((s, i) => s + i.qty, 0), d: `<span class="delta ${sn.qcPend.length > 4 ? 'down' : 'flat'}">${ic('clock-3')}${sn.qcPend.length} entries<span class="delta-note">waiting</span></span>`, s: sp(r => S.inwards.filter(i => dOk(i.dept) && inR(i.at, r)).length), nav: 'qc', c: SER[1] },
    { l: 'QC approved', i: 'badge-check', v: m.qcApproved, d: deltaHtml(m.qcApproved, p.qcApproved), s: sp(r => dashMetrics(r).qcApproved), nav: 'qc', c: SER[0] },
    { l: 'Available raw material stock', i: 'boxes', v: sn.stock, d: `<span class="delta ${m.receipts - m.consumed >= 0 ? 'up' : 'down'}">${ic(m.receipts - m.consumed >= 0 ? 'arrow-up-right' : 'arrow-down-right')}${fN(Math.abs(m.receipts - m.consumed))} kg<span class="delta-note">net</span></span>`, s: sp(r => dashMetrics(r).receipts), nav: 'inventory', c: SER[2] },
    { l: 'Production material consumed', i: 'flame', v: m.consumed, d: deltaHtml(m.consumed, p.consumed), s: sp(r => dashMetrics(r).consumed), nav: 'usage', c: SER[1] },
    { l: 'Production output', i: 'package-check', v: m.output, d: deltaHtml(m.output, p.output), s: sp(r => dashMetrics(r).output), nav: 'output', c: SER[0] },
    { l: 'Final QC pending', i: 'shield-check', v: sn.fqcPend.reduce((s, o) => s + o.qty, 0), d: `<span class="delta flat">${ic('clock-3')}${sn.fqcPend.length} batches<span class="delta-note">waiting</span></span>`, s: sp(r => S.outputs.filter(o => dOk(o.dept) && inR(o.at, r)).length), nav: 'finalqc', c: SER[1] },
    { l: 'Finished goods stock', i: 'package', v: sn.fg, d: `<span class="delta ${m.fgIn - m.fgOut >= 0 ? 'up' : 'down'}">${ic(m.fgIn - m.fgOut >= 0 ? 'arrow-up-right' : 'arrow-down-right')}${fN(Math.abs(m.fgIn - m.fgOut))} kg<span class="delta-note">net</span></span>`, s: sp(r => dashMetrics(r).fgIn), nav: 'fginventory', c: SER[2] },
  ];
  const kpis = `<div class="kpis stagger">${K.map(k => `<div class="kpi" data-nav="${k.nav}" title="Open ${k.l}"><div class="k-top"><span class="k-ic">${ic(k.i)}</span>${k.l}</div><div class="k-val"><span data-count="${Math.round(k.v)}">0</span><small>kg</small></div><div class="k-foot">${k.d}${sparkline(k.s, k.c)}</div></div>`).join('')}</div>`;

  // pipeline
  const stages = [
    ['Material inward', 'truck', S.inwards.filter(i => dOk(i.dept) && i.status === 'Pending QC'), 'inward', i => i.qty],
    ['QC', 'flask-conical', S.inwards.filter(i => dOk(i.dept) && ['Under QC Inspection', 'Hold'].includes(i.status)), 'qc', i => i.qty],
    ['Store', 'warehouse', S.inwards.filter(i => dOk(i.dept) && i.status === 'QC Approved'), 'store', i => i.qc.approvedQty],
    ['Production', 'factory', S.batches.filter(b => dOk(b.dept) && b.status === 'Running'), 'resin', b => b.mats.reduce((s, x) => s + x.qty, 0)],
    ['Final QC', 'shield-check', S.outputs.filter(o => dOk(o.dept) && o.status === 'Pending Final QC'), 'finalqc', o => o.qty],
    ['Final store', 'archive', S.outputs.filter(o => dOk(o.dept) && o.status === 'FQC Approved'), 'finalstore', o => o.qty],
  ];
  const maxN = Math.max(...stages.map(s => s[2].length), 1);
  const pipeline = `<div class="card-h" style="padding:0 0 10px"><h3>${ic('git-commit-horizontal')}Production pipeline <span class="sub" style="margin:0 0 0 6px">records currently waiting at each stage</span></h3><button class="link-btn" data-nav="flow">Process flow ${ic('arrow-right')}</button></div>
  <div class="pipeline">${stages.map(([t, i, arr, nav, q]) => `<div class="pl-stage" data-nav="${nav}"><div class="t">${ic(i)}${t}</div><div class="n" data-count="${arr.length}">0</div><div class="q">${fQ(arr.reduce((s, x) => s + q(x), 0))}</div><div class="pl-bar"><i data-w="${Math.max(4, arr.length / maxN * 100)}"></i></div></div>`).join('')}</div>`;

  // stock distribution
  const avail = sn.stock;
  const reserved = S.batches.filter(b => dOk(b.dept) && b.status === 'Running').reduce((s, b) => s + b.mats.reduce((a, x) => a + x.qty, 0), 0);
  const consumed = S.issues.filter(x => dOk(x.dept) && inR(x.at, periodRange('month').cur) && S.batches.find(b => b.no === x.batch)?.status !== 'Running').reduce((s, x) => s + x.qty, 0);
  const qcp = S.inwards.filter(i => dOk(i.dept) && ['Pending QC', 'Under QC Inspection', 'QC Approved'].includes(i.status)).reduce((s, i) => s + i.qty, 0);
  window._dist = [['Available stock', avail], ['Reserved for running batches', reserved], ['Consumed this month', consumed], ['QC pending / awaiting store', qcp]];
  const tot = window._dist.reduce((s, x) => s + x[1], 0) || 1;

  // material flow
  const flowStages = [
    ['Material inward', m.inward], ['QC approved', m.qcApproved], ['Store received', m.receipts], ['Issued to production', m.consumed], ['Production output', m.output],
    ['Final QC approved', S.outputs.filter(o => dOk(o.dept) && o.fqc && o.fqc.decision === 'Approved' && inR(o.fqc.at, cur)).reduce((s, o) => s + o.qty, 0)],
    ['Final store received', m.fgIn], ['Dispatched / invoiced', m.fgOut]];
  const fMax = Math.max(...flowStages.map(f => f[1]), 1);

  return `${kpis}
  <div class="mt2">${pipeline}</div>
  <div class="grid g-dash mt">
    <div class="card"><div class="card-h"><div><h3>Production overview</h3><div class="sub">Daily output vs material consumption (kg)</div></div>${seg('prodDays', [['14', '14 days'], ['30', '30 days']], String(DASH.days))}</div>
      <div class="card-b"><div class="legend" style="margin-bottom:10px"><span><i style="background:${SER[0]}"></i>Production output</span><span><i class="ln" style="background:${SER[1]}"></i>Material consumption</span><span id="yieldNote" class="faint"></span></div><div class="chart-box"><canvas id="cProd"></canvas></div></div></div>
    <div class="card"><div class="card-h"><div><h3>Material stock distribution</h3><div class="sub">Raw material position by state (kg)</div></div></div>
      <div class="card-b"><div class="donut-wrap"><div class="donut-c"><canvas id="cDist"></canvas><div class="donut-center"><div><b data-count="${Math.round(tot)}">0</b><span>kg tracked</span></div></div></div>
      <div>${window._dist.map((d, i) => `<div class="dl-row"><i style="background:${SER[i]}"></i><span>${d[0]}</span><span class="v">${fN(d[1])}</span><span class="p">${(d[1] / tot * 100).toFixed(1)}%</span></div>`).join('')}</div></div></div></div>
  </div>
  <div class="grid g2 mt">
    <div class="card"><div class="card-h"><div><h3>Material flow</h3><div class="sub">Quantity moving through each stage · ${PERIOD_LABEL[DASH.period].toLowerCase()}</div></div><button class="link-btn" data-nav="flow">Details ${ic('arrow-right')}</button></div>
      <div class="card-b"><div class="mflow">${flowStages.map((f, i) => `<div class="mf-row" title="${f[0]}: ${fQ(f[1])}"><span class="lbl">${f[0]}</span><div class="mf-track"><div class="mf-bar" data-w="${f[1] / fMax * 100}" style="background:${i < 3 ? SER[0] : i < 5 ? SER[2] : i < 7 ? SER[0] : SER[1]};opacity:${1 - (i % 3) * 0.12}"></div></div><span class="v">${fN(f[1])} <small>kg</small></span></div>`).join('')}</div>
      <div class="legend" style="margin-top:14px"><span><i style="background:${SER[0]}"></i>Receiving & quality</span><span><i style="background:${SER[2]}"></i>Production</span><span><i style="background:${SER[1]}"></i>Dispatch</span></div></div></div>
    <div class="card"><div class="card-h"><div><h3>Department performance</h3><div class="sub">Records processed · ${PERIOD_LABEL[DASH.period].toLowerCase()} · hover for turnaround</div></div></div>
      <div class="card-b"><div class="chart-box sm"><canvas id="cDept"></canvas></div><div id="deptStats" class="summary-bar mt"></div></div></div>
  </div>
  <div class="grid g-dash mt">
    <div class="card"><div class="card-h"><div><h3>Recent material inward</h3><div class="sub">Latest receipts from suppliers</div></div><button class="link-btn" data-nav="inward">View all ${ic('arrow-right')}</button></div>
      <div class="card-b" style="padding:12px 0 0">${miniTable(S.inwards.filter(i => dOk(i.dept)).slice(-6).reverse(), [
    ['Inward no.', i => `<span class="mono">${i.id}</span>`], ['Supplier', i => `<div class="cell-2"><span>${esc(i.supplier)}</span><small>${esc(i.dept)}</small></div>`], ['Material', i => esc(mat(i.mat).name)], ['Quantity', i => fQ(i.qty), 'r'], ['Date', i => `<div class="cell-2"><span>${fDateS(i.at)}</span><small>${fTime(i.at)}</small></div>`], ['Status', i => badge(i.status)]], 'viewInward', i => i.id)}</div></div>
    <div class="card"><div class="card-h"><div><h3>Pending approvals</h3><div class="sub">Items waiting for a decision</div></div></div>
      <div style="padding:12px 18px 0">${seg('apprTab', [['qc', `QC · ${S.inwards.filter(i => ['Pending QC', 'Under QC Inspection'].includes(i.status)).length}`], ['store', `Store · ${S.inwards.filter(i => i.status === 'QC Approved').length}`], ['fqc', `Final QC · ${S.outputs.filter(o => o.status === 'Pending Final QC').length}`]], DASH.appr)}</div>
      <div class="list" id="apprList" style="margin-top:12px">${approvalsList()}</div></div>
  </div>
  <div class="grid g-dash mt">
    <div class="card"><div class="card-h"><div><h3>Production activity</h3><div class="sub">Latest batches across Resin and Distillation</div></div><button class="link-btn" data-nav="batches">Batch register ${ic('arrow-right')}</button></div>
      <div class="card-b" style="padding:12px 0 0">${miniTable(S.batches.filter(b => dOk(b.dept)).slice(-6).reverse(), [
    ['Batch no.', b => `<span class="mono strong">${b.no}</span>`], ['Department', b => esc(b.dept)], ['Reactor / column', b => `<span class="tag">${ic('cylinder')}${b.reactor}</span>`], ['Material', b => `<div class="cell-2"><span>${esc(prod(b.product).name)}</span><small>${b.mats.length} input material${b.mats.length > 1 ? 's' : ''}</small></div>`], ['Employee', b => empCell(b.emp, false)], ['Status', b => badge(b.status)]], 'viewBatch', b => b.no)}</div></div>
    <div class="card"><div class="card-h"><div><h3>Low stock alerts</h3><div class="sub">Materials at or below minimum level</div></div><button class="link-btn" data-nav="inventory">Inventory ${ic('arrow-right')}</button></div>
      <div class="list" style="margin-top:12px">${lowStockList()}</div></div>
  </div>
  <div class="card mt"><div class="card-h"><div><h3>Recent transactions</h3><div class="sub">Every action is recorded with employee, department, date and time</div></div><button class="link-btn" data-nav="audit">Audit trail ${ic('arrow-right')}</button></div>
    <div class="card-b" style="padding:12px 0 0">${miniTable(S.audit.slice(-8).reverse(), [
    ['Employee', a => empCell(a.emp)], ['Activity', a => `<div class="cell-2"><span>${esc(a.action)}</span><small class="mono">${esc(a.record)}</small></div>`], ['Department', a => esc(a.dept)], ['Timestamp', a => `<div class="cell-2"><span>${fDate(a.at)}</span><small>${fTime(a.at)} · ${ago(a.at)}</small></div>`], ['Status', a => a.next && a.next !== '—' ? badge(a.next) : '<span class="faint">—</span>']])}</div></div>`;
}
function miniTable(rows, cols, act, key) {
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr>${cols.map(c => `<th class="${c[2] || ''}">${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map(r => `<tr ${act ? `class="click" data-act="${act}" data-id="${esc(key(r))}"` : ''}>${cols.map(c => `<td class="${c[2] || ''}">${c[1](r)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length}"><div class="empty-mini">Nothing to show for this filter</div></td></tr>`}</tbody></table></div>`;
}
function approvalsList() {
  let items;
  if (DASH.appr === 'qc') items = S.inwards.filter(i => ['Pending QC', 'Under QC Inspection'].includes(i.status)).slice(-6).reverse().map(i => ({ ic: 'flask-conical', tone: 'amber', t: `${mat(i.mat).name}`, s: `${i.id} · ${fQ(i.qty)} · ${ago(i.at)}`, b: badge(i.status), nav: 'qc', q: `open=${i.id}` }));
  else if (DASH.appr === 'store') items = S.inwards.filter(i => i.status === 'QC Approved').slice(-6).reverse().map(i => ({ ic: 'warehouse', tone: 'blue', t: `${mat(i.mat).name}`, s: `${i.qc.lot} · ${fQ(i.qc.approvedQty)} · approved ${ago(i.qc.at)}`, b: badge('QC Approved', 'Verify'), nav: 'store', q: `open=${i.id}` }));
  else items = S.outputs.filter(o => o.status === 'Pending Final QC').slice(-6).reverse().map(o => ({ ic: 'shield-check', tone: 'green', t: prod(o.product).name, s: `Batch ${o.batch} · ${fQ(o.qty)} · ${o.drums} drums`, b: badge('Pending Final QC', 'Pending'), nav: 'finalqc', q: `open=${o.id}` }));
  if (!items.length) return `<div class="empty-mini" style="border-top:1px solid var(--hairline)">${ic('circle-check')} No pending approvals</div>`;
  return items.map(x => `<div class="li"><span class="ic ${x.tone}">${ic(x.ic)}</span><div style="min-width:0"><div class="tt">${esc(x.t)}</div><div class="ts">${esc(x.s)}</div></div><div class="end"><button class="btn xs" data-nav="${x.nav}" data-q="${x.q}">Review</button></div></div>`).join('');
}
function lowStockList() {
  const rows = S.materials.map(m => ({ m, bal: matBalance(m.code) })).filter(x => x.bal < x.m.min * 1.25).sort((a, b) => a.bal / a.m.min - b.bal / b.m.min).slice(0, 6);
  if (!rows.length) return `<div class="empty-mini">All materials above minimum level</div>`;
  return rows.map(({ m, bal }) => { const r = bal / m.min; const lvl = r < .5 ? 'Critical' : r < 1 ? 'Low' : 'Reorder'; const col = r < .5 ? 'var(--danger)' : r < 1 ? 'var(--warning-strong)' : 'var(--orange)';
    return `<div class="li" data-nav="inventory" data-q="mat=${m.code}" style="cursor:pointer"><div style="min-width:0;flex:1"><div class="tt">${esc(m.name)}</div><div class="ts"><span class="mono">${m.code}</span> · ${fN(bal)} / ${fN(m.min)} kg min</div></div><div class="end"><div class="meter"><i data-w="${Math.min(100, r * 100)}" style="background:${col}"></i></div>${badge(lvl)}</div></div>`; }).join('');
}
function drawProdChart() {
  const n = DASH.days; const T = today(); const labels = [], out = [], cons = [];
  for (let i = n - 1; i >= 0; i--) { const d0 = addDays(T, -i); const r = [d0, addDays(d0, 1)]; labels.push(fDateS(isoD(d0))); out.push(S.outputs.filter(o => dOk(o.dept) && inR(o.at, r)).reduce((s, o) => s + o.qty, 0)); cons.push(S.issues.filter(x => dOk(x.dept) && inR(x.at, r)).reduce((s, x) => s + x.qty, 0)); }
  const so = out.reduce((a, b) => a + b, 0), sc = cons.reduce((a, b) => a + b, 0);
  const yn = $('#yieldNote'); if (yn) yn.textContent = sc ? `· ${n}-day output ${fN(so)} kg vs ${fN(sc)} kg consumed` : '';
  mkChart('cProd', {
    data: { labels, datasets: [
      { type: 'line', label: 'Material consumption', data: cons, borderColor: SER[1], backgroundColor: SER[1], borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, pointHoverBorderWidth: 2, pointHoverBorderColor: '#fff', tension: .35, order: 0 },
      { type: 'bar', label: 'Production output', data: out, backgroundColor: SER[0], hoverBackgroundColor: '#0B7A61', borderRadius: { topLeft: 4, topRight: 4 }, borderSkipped: 'bottom', maxBarThickness: 18, categoryPercentage: .7, order: 1 },
    ] },
    options: { interaction: { mode: 'index', intersect: false }, scales: { x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 14 } }, y: { beginAtZero: true, ticks: { callback: v => v >= 1000 ? (v / 1000) + 'K' : v, maxTicksLimit: 6 } } },
      plugins: { tooltip: { extra: dps => { const o = dps.find(d => d.dataset.type === 'bar')?.raw || 0, c = dps.find(d => d.dataset.type === 'line')?.raw || 0; return c ? `<div class="r" style="border-top:1px solid #2C3846;margin-top:6px;padding-top:6px">Output / consumption<b>${(o / c * 100).toFixed(0)}%</b></div>` : ''; } } } },
  });
}
function drawDashCharts() {
  drawProdChart();
  mkChart('cDist', { type: 'doughnut', data: { labels: window._dist.map(d => d[0]), datasets: [{ label: 'Stock', data: window._dist.map(d => d[1]), backgroundColor: SER, borderColor: '#fff', borderWidth: 2, hoverOffset: 4 }] }, options: { cutout: '72%', plugins: { tooltip: { fmt: (v) => fN(v) + ' kg' } } } });
  const { cur } = periodRange();
  const hrs = (a, b) => (pd(b) - pd(a)) / 36e5;
  const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
  const pct = (a, lim) => a.length ? Math.round(a.filter(x => x <= lim).length / a.length * 100) : 0;
  const d = [
    ['Resin', S.batches.filter(b => b.dept === 'Resin' && inR(b.startAt, cur)), b => b.endAt ? hrs(b.startAt, b.endAt) : null, 12, 'batch cycle'],
    ['Distillation', S.batches.filter(b => b.dept === 'Distillation' && inR(b.startAt, cur)), b => b.endAt ? hrs(b.startAt, b.endAt) : null, 12, 'batch cycle'],
    ['Store', S.inwards.filter(i => i.store && inR(i.store.at, cur)), i => hrs(i.qc.at, i.store.at), 12, 'QC → store'],
    ['QC', S.inwards.filter(i => i.qc && inR(i.qc.at, cur)), i => hrs(i.at, i.qc.at), 24, 'inward → QC'],
  ].map(([n, arr, f, lim, lbl]) => { const t = arr.map(f).filter(x => x !== null); return { n, c: arr.length, avg: avg(t), sla: pct(t, lim), lim, lbl }; });
  window._deptPerf = d;
  mkChart('cDept', {
    type: 'bar', data: { labels: d.map(x => x.n), datasets: [{ label: 'Records processed', data: d.map(x => x.c), backgroundColor: SER[2], hoverBackgroundColor: '#2F63A6', borderRadius: { topRight: 4, bottomRight: 4 }, borderSkipped: 'left', maxBarThickness: 22 }] },
    options: { indexAxis: 'y', scales: { x: { beginAtZero: true, ticks: { precision: 0, maxTicksLimit: 6 } }, y: { grid: { display: false }, ticks: { color: '#5C6876', font: { size: 12, weight: 500 } } } },
      plugins: { tooltip: { fmt: v => fN(v), extra: dps => { const x = d[dps[0].dataIndex]; return `<div class="r">Avg ${x.lbl}<b>${x.avg ? x.avg.toFixed(1) + ' h' : '—'}</b></div><div class="r">Within ${x.lim} h target<b>${x.c ? x.sla + '%' : '—'}</b></div>`; } } } },
  });
  $('#deptStats').innerHTML = d.map(x => `<div><div class="l">${x.n} · within target</div><div class="v">${x.c ? x.sla + '%' : '—'}</div></div>`).join('');
}
EXPORTS.dash = () => {
  const { cur } = periodRange(); const m = dashMetrics(cur); const sn = snapshot();
  return { name: 'FactoryFlow_dashboard_summary', title: 'Management Dashboard Summary', subtitle: `${PERIOD_LABEL[DASH.period]}${DASH.dept ? ' · ' + DASH.dept : ''}`, headers: ['Metric', 'Value (kg)', 'Note'], rows: [
    ['Total material inward', m.inward, `${m.inwardN} entries`], ['QC pending', sn.qcPend.reduce((s, i) => s + i.qty, 0), `${sn.qcPend.length} entries`], ['QC approved', m.qcApproved, ''], ['Available raw material stock', sn.stock, 'snapshot'],
    ['Production material consumed', m.consumed, ''], ['Production output', m.output, ''], ['Final QC pending', sn.fqcPend.reduce((s, o) => s + o.qty, 0), `${sn.fqcPend.length} batches`], ['Finished goods stock', sn.fg, 'snapshot']] };
};
