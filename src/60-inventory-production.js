/* =========================================================
   RM Inventory · Distillation · Resin · Batch Numbering · Usage Report
   ========================================================= */
function matSummary(code) {
  const tx = S.stockTx.filter(t => t.mat === code);
  const sum = type => tx.filter(t => t.type === type).reduce((s, t) => s + t.qty, 0);
  const opening = sum('Opening Stock');
  const totalInward = S.inwards.filter(i => i.mat === code).reduce((s, i) => s + i.qty, 0);
  const qcApproved = S.inwards.filter(i => i.mat === code && i.qc && i.qc.decision === 'QC Approved').reduce((s, i) => s + i.qc.approvedQty, 0);
  const storeRecv = sum('Store Receipt');
  const issue = -sum('Production Issue');
  const running = new Set(S.batches.filter(b => b.status === 'Running').map(b => b.no));
  const consumption = S.issues.filter(x => x.mat === code && !running.has(x.batch)).reduce((s, x) => s + x.qty, 0);
  const adjust = sum('Stock Adjustment');
  const balance = matBalance(code);
  const lots = S.lots.filter(l => l.mat === code && l.bal > 0).sort((a, b) => pd(a.recvAt) - pd(b.recvAt));
  return { opening, totalInward, qcApproved, storeRecv, issue, consumption, adjust, balance, lots };
}
const stockLevel = (bal, min) => bal < min * .5 ? 'Critical' : bal < min ? 'Low' : bal < min * 1.25 ? 'Reorder' : 'Healthy';

/* ---------------- RM Inventory ---------------- */
const INV = { tab: 'register' };
PAGES.inventory = {
  render(p) {
    if (p.tab) INV.tab = p.tab;
    const sums = S.materials.map(m => ({ m, ...matSummary(m.code) }));
    const value = sums.reduce((s, x) => s + x.balance * x.m.price, 0);
    const mon = periodRange('month').cur;
    const stats = `<div class="mini-stats mb stagger">
      <div class="mstat"><div class="l">${ic('boxes')}Total raw material stock</div><div class="v"><span data-count="${sums.reduce((s, x) => s + x.balance, 0)}">0</span><small>kg</small></div><div class="s">${S.materials.length} materials · ${S.lots.filter(l => l.bal > 0).length} active lots</div></div>
      <div class="mstat"><div class="l">${ic('indian-rupee')}Stock value</div><div class="v">${compact(value)}<small>₹</small></div><div class="s">At latest purchase price</div></div>
      <div class="mstat"><div class="l">${ic('triangle-alert')}Below minimum</div><div class="v"><span data-count="${sums.filter(x => x.balance < x.m.min).length}">0</span><small>materials</small></div><div class="s">Reorder recommended</div></div>
      <div class="mstat"><div class="l">${ic('arrow-left-right')}Movements this month</div><div class="v"><span data-count="${S.stockTx.filter(t => inR(t.at, mon)).length}">0</span><small>entries</small></div><div class="s">Receipts, issues & adjustments</div></div></div>`;
    let body;
    if (INV.tab === 'register') body = dataTable('invReg', {
      rows: sums, rowAct: 'viewMaterial', rowKey: r => r.m.code, ph: 'Search material…', pageSize: 20, text: r => r.m.code + r.m.name + r.m.cat, flash: r => p.mat === r.m.code, sort: 'name', dir: 'asc',
      filters: [{ key: 'cat', label: 'Category', get: r => r.m.cat }, { key: 'loc', label: 'Location', get: r => r.m.loc }, { key: 'lvl', label: 'Level', get: r => stockLevel(r.balance, r.m.min), options: ['Critical', 'Low', 'Reorder', 'Healthy'] }],
      tools: `<button class="btn sm" data-act="exportMenu" data-id="invReg">${ic('download')}Export</button>`, cls: 'tight',
      columns: [
        { key: 'name', label: 'Material', render: r => `<div class="cell-2"><span class="strong">${esc(r.m.name)}</span><small class="mono">${r.m.code} · ${r.m.cat}</small></div>`, sortVal: r => r.m.name },
        { key: 'opening', label: 'Opening', align: 'r', render: r => fN(r.opening) },
        { key: 'totalInward', label: 'Total inward', align: 'r', render: r => fN(r.totalInward) },
        { key: 'qcApproved', label: 'QC approved', align: 'r', render: r => fN(r.qcApproved) },
        { key: 'storeRecv', label: 'Store received', align: 'r', render: r => fN(r.storeRecv) },
        { key: 'issue', label: 'Prod. issue', align: 'r', render: r => r.issue ? `<span style="color:var(--danger)">−${fN(r.issue)}</span>` : '0' },
        { key: 'consumption', label: 'Prod. consumption', align: 'r', render: r => fN(r.consumption) },
        { key: 'balance', label: 'Balance', align: 'r', render: r => `<span class="strong num" style="font-size:13.5px">${fN(r.balance)}</span>` },
        { key: 'unit', label: 'Unit', render: r => 'kg', sortable: false },
        { key: 'loc', label: 'Location', render: r => `<div class="cell-2"><span>${r.m.loc}</span><small>${r.lots.length} lot${r.lots.length === 1 ? '' : 's'}</small></div>`, sortVal: r => r.m.loc },
        { key: 'batch', label: 'Batch / lot no.', render: r => r.lots[0] ? `<span class="mono">${r.lots[0].lot}</span>${r.lots.length > 1 ? ` <span class="faint">+${r.lots.length - 1}</span>` : ''}` : '<span class="faint">—</span>', sortable: false },
        { key: 'lvl', label: 'Level', render: r => { const l = stockLevel(r.balance, r.m.min); const pct = Math.min(100, r.balance / (r.m.min * 2) * 100); return `<div class="alert-level"><div class="meter" style="width:60px"><i data-w="${pct}" style="width:${pct}%;background:${l === 'Healthy' ? 'var(--success)' : l === 'Reorder' ? 'var(--orange)' : l === 'Low' ? 'var(--warning-strong)' : 'var(--danger)'}"></i></div>${badge(l)}</div>`; }, sortVal: r => r.balance / r.m.min },
      ] });
    else if (INV.tab === 'lots') body = dataTable('invLots', { rows: S.lots.slice().sort((a, b) => pd(b.recvAt) - pd(a.recvAt)), rowAct: 'viewLot', rowKey: r => r.lot, ph: 'Search lot or material…', text: r => r.lot + mat(r.mat).name + (r.inward || ''),
      filters: [{ key: 'st', label: 'Status', get: r => lotStatus(r), options: ['Available', 'Partially Used', 'Fully Used'] }, { key: 'mat', label: 'Material', get: r => mat(r.mat).name }, { key: 'loc', label: 'Location', get: r => r.loc }],
      columns: [{ key: 'lot', label: 'Batch / lot no.', render: r => `<span class="mono strong">${r.lot}</span>` }, { key: 'mat', label: 'Material', render: r => esc(mat(r.mat).name) }, { key: 'inward', label: 'Inward no.', render: r => r.inward ? `<span class="mono">${r.inward}</span>` : '<span class="faint">Opening</span>' }, { key: 'qty', label: 'Received', align: 'r', render: r => fN(r.qty) }, { key: 'bal', label: 'Balance', align: 'r', render: r => `<span class="strong">${fN(r.bal)}</span>` }, { key: 'loc', label: 'Location / rack', render: r => `${r.loc} · ${r.rack}` }, { key: 'recvAt', label: 'Received on', render: r => fDate(r.recvAt) }, { key: 'qcEmp', label: 'QC / store', render: r => `<div class="cell-2"><span>${esc(emp(r.qcEmp).name)}</span><small>${esc(emp(r.storeEmp).name)}</small></div>` }, { key: 'st', label: 'Status', render: r => badge(lotStatus(r)) }] });
    else body = dataTable('invTx', { rows: S.stockTx.slice().reverse(), ph: 'Search movements…', text: r => r.mat + mat(r.mat).name + r.lot + r.ref + r.type + emp(r.emp).name, flash: r => FLASH === r.id,
      filters: [{ key: 'type', label: 'Transaction', get: r => r.type, options: ['Opening Stock', 'Inward', 'QC Approval', 'Store Receipt', 'Production Issue', 'Production Consumption', 'Stock Adjustment'] }, { key: 'mat', label: 'Material', get: r => mat(r.mat).name }],
      columns: [{ key: 'at', label: 'Date & time', render: r => `<div class="cell-2"><span>${fDate(r.at)}</span><small>${fTime(r.at)}</small></div>` }, { key: 'type', label: 'Transaction type', render: r => `<span class="tag">${ic({ 'Opening Stock': 'flag', Inward: 'truck', 'QC Approval': 'badge-check', 'Store Receipt': 'warehouse', 'Production Issue': 'arrow-up-right', 'Production Consumption': 'flame', 'Stock Adjustment': 'sliders-horizontal' }[r.type])}${r.type}</span>` }, { key: 'mat', label: 'Material', render: r => esc(mat(r.mat).name) }, { key: 'lot', label: 'Lot', render: r => `<span class="mono">${r.lot || '—'}</span>` },
        { key: 'qty', label: 'Quantity', align: 'r', render: r => r.type === 'Production Consumption' ? '<span class="faint">recorded</span>' : `<span class="num strong" style="color:${!r.affects ? 'var(--text-3)' : r.qty < 0 ? 'var(--danger)' : 'var(--success)'}">${r.qty > 0 ? '+' : r.qty < 0 ? '−' : ''}${fN(Math.abs(r.qty))}</span>` },
        { key: 'aff', label: 'Stock effect', render: r => r.affects ? `<span class="tag">${ic(r.qty >= 0 ? 'plus' : 'minus')}Balance</span>` : '<span class="faint">Info only</span>', sortable: false }, { key: 'ref', label: 'Reference', render: r => `<span class="mono">${esc(r.ref)}</span>` }, { key: 'emp', label: 'Employee', render: r => esc(emp(r.emp).name) }] });
    const admin = role() === 'Admin';
    return pageHead('Raw Material Inventory', 'Material-wise stock is maintained automatically: <b>Opening + Store received − Production issue ± Adjustments = Balance</b>.',
      `<button class="btn ${admin ? '' : ''}" data-act="stockAdjust">${ic(admin ? 'sliders-horizontal' : 'lock')}Stock adjustment${admin ? '' : ' (Admin)'}</button><button class="btn primary" data-nav="store">${ic('warehouse')}Store verification</button>`) + stats +
      tabs('invTabs', [['register', `${ic('table-2')}Stock register`, S.materials.length], ['lots', `${ic('layers')}Lots / batches`, S.lots.length], ['moves', `${ic('arrow-left-right')}Stock movements`, S.stockTx.length]], INV.tab) + `<div class="card">${body}</div>`;
  },
  mount(p) { SEG_HANDLERS.invTabs = v => { INV.tab = v; rerender(); }; if (p.mat) setTimeout(() => ACT.viewMaterial(p.mat), 250); setTimeout(() => FLASH = null, 1800); },
};
EXPORTS.invReg = () => ({ name: 'FactoryFlow_RM_stock_register', title: 'Raw Material Stock Register', headers: ['Material Code', 'Material', 'Opening', 'Total Inward', 'QC Approved', 'Store Received', 'Production Issue', 'Production Consumption', 'Adjustments', 'Balance', 'Unit', 'Location', 'Min Stock'],
  rows: S.materials.map(m => { const s = matSummary(m.code); return [m.code, m.name, s.opening, s.totalInward, s.qcApproved, s.storeRecv, s.issue, s.consumption, s.adjust, s.balance, 'kg', m.loc, m.min]; }) });

ACT.viewMaterial = code => {
  const m = mat(code); const s = matSummary(code);
  const tx = S.stockTx.filter(t => t.mat === code && t.affects).sort((a, b) => pd(a.at) - pd(b.at));
  openDrawer({
    title: esc(m.name), sub: `<span class="mono">${code}</span> · ${m.cat} · ${m.loc}`, wide: true,
    body: `<div class="summary-bar">${[['Opening', s.opening], ['Store received', s.storeRecv], ['Production issue', -s.issue], ['Adjustments', s.adjust], ['Balance', s.balance]].map(([l, v], i) => `<div><div class="l">${i ? (i < 4 ? (v < 0 ? '−' : '+') + ' ' : '= ') : ''}${l}</div><div class="v" style="${i === 4 ? 'color:var(--primary)' : ''}">${fN(Math.abs(v))}</div></div>`).join('')}</div>
      <div class="callout ok mt">${ic('calculator')}<div>Automatic calculation: ${fN(s.opening)} + ${fN(s.storeRecv)} − ${fN(s.issue)} ${s.adjust >= 0 ? '+' : '−'} ${fN(Math.abs(s.adjust))} = <b>${fN(s.opening + s.storeRecv - s.issue + s.adjust)} kg</b> · minimum level ${fN(m.min)} kg · ${badge(stockLevel(s.balance, m.min))}</div></div>
      <div class="sec-t">Balance trend</div><div class="chart-box xs"><canvas id="cMatBal"></canvas></div>
      <div class="sec-t">Available lots (FIFO order)</div>${s.lots.length ? `<table class="ltbl"><thead><tr><th>Lot</th><th>Received</th><th class="r">Qty</th><th class="r">Balance</th><th>Location</th><th>Status</th></tr></thead><tbody>${s.lots.map(l => `<tr><td class="mono">${l.lot}</td><td>${fDate(l.recvAt)}</td><td class="r">${fN(l.qty)}</td><td class="r strong">${fN(l.bal)}</td><td>${l.loc} · ${l.rack}</td><td>${badge(lotStatus(l))}</td></tr>`).join('')}</tbody></table>` : '<div class="empty-mini">No stock available</div>'}
      <div class="sec-t">Stock movement history</div><table class="ltbl"><thead><tr><th>Date</th><th>Type</th><th>Reference</th><th class="r">Qty</th><th>Employee</th></tr></thead><tbody>${tx.slice(-14).reverse().map(t => `<tr><td>${fDT(t.at)}</td><td>${t.type}</td><td class="mono">${esc(t.ref)}</td><td class="r strong" style="color:${t.qty < 0 ? 'var(--danger)' : 'var(--success)'}">${t.qty > 0 ? '+' : '−'}${fN(Math.abs(t.qty))}</td><td>${esc(emp(t.emp).name)}</td></tr>`).join('')}</tbody></table>`,
    foot: `<button class="btn" data-nav="usage" data-q="mat=${code}">${ic('calendar-range')}Usage report</button><button class="btn primary" data-act="stockAdjust" data-id="${code}">${ic('sliders-horizontal')}Adjust stock</button>`,
  });
  let bal = 0; const pts = tx.map(t => { bal += t.qty; return { x: fDateS(t.at), y: bal }; });
  setTimeout(() => mkChart('cMatBal', { type: 'line', data: { labels: pts.map(p => p.x), datasets: [{ label: 'Balance', data: pts.map(p => p.y), borderColor: SER[0], backgroundColor: 'rgba(14,138,110,.08)', fill: true, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: .25, stepped: false }] }, options: { interaction: { mode: 'index', intersect: false }, scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 6, maxRotation: 0 } }, y: { beginAtZero: true, ticks: { maxTicksLimit: 4 } } } } }), 340);
};
ACT.viewLot = lotNo => {
  const l = S.lots.find(x => x.lot === lotNo); if (!l) return; const iss = S.issues.filter(x => x.lot === lotNo);
  openDrawer({ title: `<span class="mono">${l.lot}</span>`, sub: `${esc(mat(l.mat).name)} · ${l.loc} / ${l.rack}`,
    body: `<div class="row" style="margin-bottom:14px">${badge('QC Approved')}${badge('Store Approved')}${badge(lotStatus(l))}</div>${kv([['Material', esc(mat(l.mat).name)], ['Material code', `<span class="mono">${l.mat}</span>`], ['Inward no.', l.inward ? `<span class="mono">${l.inward}</span>` : 'Opening stock'], ['Supplier', esc(l.supplier || '—')], ['Received qty', fQ(l.qty)], ['Balance', `<b>${fQ(l.bal)}</b>`], ['QC approved by', esc(emp(l.qcEmp).name)], ['QC date', fDT(l.qcAt)], ['Store verified by', esc(emp(l.storeEmp).name)], ['Date of receiving', fDT(l.recvAt)]])}
    <div class="progress mt"><i data-w="${l.qty ? (l.qty - l.bal) / l.qty * 100 : 0}" style="background:var(--orange)"></i></div><div class="faint mt" style="font-size:12px;margin-top:6px">${fN(l.qty - l.bal)} of ${fN(l.qty)} kg issued to production</div>
    <div class="sec-t">Issued to batches</div>${iss.length ? `<table class="ltbl"><thead><tr><th>Date</th><th>Batch</th><th>Dept</th><th>Reactor</th><th class="r">Qty</th></tr></thead><tbody>${iss.map(x => `<tr><td>${fDT(x.at)}</td><td class="mono"><button class="link-btn mono" data-act="viewBatch" data-id="${x.batch}">${x.batch}</button></td><td>${x.dept}</td><td>${x.reactor}</td><td class="r strong">${fN(x.qty)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty-mini">Not yet issued</div>'}`,
    foot: l.inward ? `<button class="btn" data-act="viewInward" data-id="${l.inward}">${ic('truck')}Open inward record</button>` : '' });
  animateNumbers($('.drawer'));
};
ACT.stockAdjust = code => {
  if (role() !== 'Admin') { toast('Admin only', 'Manual stock modification is restricted to authorised Admin users. Switch role to Admin to try it.', 'err'); return; }
  const m = openModal({ title: 'Manual stock adjustment', sub: 'Restricted to authorised Admin users · recorded in the audit trail', icon: 'sliders-horizontal', size: 'md',
    body: `<div class="callout warn mb">${ic('shield-alert')}<div>Adjustments bypass the normal inward → QC → store flow. A reason is mandatory and the action is logged against your employee code.</div></div><form class="form-grid" id="adjForm">
      ${fld('Material', sel('mat', S.materials.map(x => [x.code, `${x.name} (${x.code})`]), code || '', { req: true, ph: 'Select material' }), { span: 12, req: true })}
      ${fld('Lot', sel('lot', [], '', { req: true }), { span: 6, req: true })}
      ${fld('Adjustment', sel('dir', [['+', 'Increase (+)'], ['-', 'Decrease (−)']], '-'), { span: 3 })}
      ${fld('Quantity (kg)', inp('qty', '', { type: 'number', req: true, min: 1 }), { span: 3, req: true })}
      ${fld('Reason', sel('reason', ['Physical count variance', 'Spillage / damage', 'Sampling loss', 'Data entry correction'], '', { req: true, ph: 'Select reason' }), { span: 6, req: true })}
      ${fld('Remarks', inp('rem', '', { ph: 'Reference / approval note' }), { span: 6 })}
    </form><div class="summary-bar mt" id="adjSum"></div>`,
    foot: `<button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="adjOk">${ic('check')}Post adjustment</button>` });
  const f = $('#adjForm', m);
  const fillLots = () => { const ls = S.lots.filter(l => l.mat === f.mat.value).sort((a, b) => b.bal - a.bal); f.lot.innerHTML = ls.map(l => `<option value="${l.lot}">${l.lot} · bal ${fN(l.bal)} kg</option>`).join(''); upd(); };
  const upd = () => { const b = matBalance(f.mat.value || ''); const q = (+f.qty.value || 0) * (f.dir.value === '-' ? -1 : 1); $('#adjSum', m).innerHTML = f.mat.value ? `<div><div class="l">Current balance</div><div class="v">${fN(b)} kg</div></div><div><div class="l">Adjustment</div><div class="v" style="color:${q < 0 ? 'var(--danger)' : 'var(--success)'}">${q >= 0 ? '+' : '−'}${fN(Math.abs(q))} kg</div></div><div><div class="l">New balance</div><div class="v">${fN(b + q)} kg</div></div>` : ''; };
  f.mat.onchange = fillLots; f.qty.oninput = upd; f.dir.onchange = upd; if (code) fillLots();
  $('#adjOk', m).onclick = () => {
    if (!validate(f)) return; const d = formData(f); const l = S.lots.find(x => x.lot === d.lot); const q = +d.qty * (d.dir === '-' ? -1 : 1);
    if (l.bal + q < 0) { toast('Adjustment exceeds lot balance', `Lot ${l.lot} has only ${fN(l.bal)} kg`, 'err'); return; }
    l.bal += q; const id = 'TX' + Date.now();
    S.stockTx.push({ id, at: nowDT(), mat: d.mat, lot: d.lot, type: 'Stock Adjustment', qty: q, ref: d.reason, emp: me().code, affects: true });
    logAudit('Manual Stock Adjustment', d.lot, fN(l.bal - q) + ' kg', fN(l.bal) + ' kg', `${d.reason}${d.rem ? ' · ' + d.rem : ''}`);
    saveStore(); closeModal(); closeDrawer(); FLASH = id; INV.tab = 'moves'; toast('Stock adjusted', `${mat(d.mat).name}: ${q > 0 ? '+' : '−'}${fN(Math.abs(q))} kg`); if (CUR.route === 'inventory') rerender(); else go('inventory');
  };
};

/* ---------------- shared production logic ---------------- */
function availableLots(code) { return S.lots.filter(l => l.mat === code && l.bal > 0).sort((a, b) => pd(a.recvAt) - pd(b.recvAt)); }
/* Issues qty from lots (preferred lot first, then FIFO). Enforces: cannot issue more than available stock. */
function issueStock({ batch, dept, code, qty, lotPref, reactor, empCode, at }) {
  const lots = availableLots(code); const total = lots.reduce((s, l) => s + l.bal, 0);
  if (qty > total) throw new Error(`${mat(code).name}: requested ${fN(qty)} kg but only ${fN(total)} kg is available`);
  if (lotPref) lots.sort((a, b) => (b.lot === lotPref) - (a.lot === lotPref));
  let rem = qty; const used = [];
  for (const l of lots) {
    if (rem <= 0) break; const take = Math.min(rem, l.bal); l.bal -= take; rem -= take; used.push({ mat: code, lot: l.lot, qty: take });
    S.stockTx.push({ id: 'TX' + Date.now() + Math.random(), at, mat: code, lot: l.lot, type: 'Production Issue', qty: -take, ref: batch, emp: empCode, affects: true });
    S.issues.push({ id: 'ISS' + Date.now() + Math.random(), batch, dept, mat: code, lot: l.lot, qty: take, at, emp: empCode, reactor, bal: matBalance(code) });
  }
  return used;
}
function reactorCards(dept) {
  return `<div class="grid ${dept === 'Resin' ? 'g4' : 'g2'} mb stagger">${REACTORS[dept].map(r => {
    const b = S.batches.filter(x => x.reactor === r && x.status === 'Running').pop(); const last = S.batches.filter(x => x.reactor === r).pop();
    const hrs = b ? (Date.now() - pd(b.startAt)) / 36e5 : 0;
    return `<div class="card" style="padding:16px 18px;${b ? 'cursor:pointer' : ''}" ${b ? `data-act="viewBatch" data-id="${b.no}"` : ''}><div class="row"><span class="k-ic" style="width:32px;height:32px;border-radius:8px;display:grid;place-items:center;background:${b ? 'var(--info-bg)' : 'var(--surface-3)'};color:${b ? 'var(--info)' : 'var(--text-3)'}">${ic('cylinder')}</span><div><div style="font-weight:650">${r}</div><div class="faint" style="font-size:12px">${dept === 'Resin' ? 'Reactor' : 'Distillation column'}</div></div><span style="margin-left:auto">${b ? badge('Running') : badge('Available', 'Idle')}</span></div>
      ${b ? `<div class="mt" style="font-size:12.5px"><div class="row"><span class="mono strong">${b.no}</span><span class="faint">·</span><span>${esc(prod(b.product).name)}</span></div><div class="progress" style="margin-top:10px"><i data-w="${Math.min(95, hrs / 10 * 100)}"></i></div><div class="row faint" style="font-size:11.5px;margin-top:6px"><span>Started ${fTime(b.startAt)} · ${esc(emp(b.emp).name)}</span><span style="margin-left:auto">${hrs.toFixed(1)} h elapsed</span></div></div>`
        : `<div class="mt faint" style="font-size:12.5px">Last batch ${last ? `<span class="mono">${last.no}</span> · ${ago(last.endAt || last.startAt)}` : '—'}</div>`}</div>`;
  }).join('')}</div>`;
}
function availMaterialsTable(id, dept) {
  const rows = S.lots.filter(l => l.bal > 0).map(l => ({ l, m: mat(l.mat), inw: S.inwards.find(i => i.id === l.inward) }));
  return dataTable(id, { rows, ph: 'Search available material…', rowAct: 'viewLot', rowKey: r => r.l.lot, text: r => r.m.name + r.l.lot + r.m.code, pageSize: 8,
    filters: [{ key: 'scope', label: 'Used by', get: r => r.m.dept, options: ['Resin', 'Distillation'] }, { key: 'm', label: 'Material', get: r => r.m.name }],
    columns: [{ key: 'm', label: 'Material', render: r => `<div class="cell-2"><span class="strong">${esc(r.m.name)}</span><small class="mono">${r.m.code}</small></div>`, sortVal: r => r.m.name }, { key: 'lot', label: 'Lot no.', render: r => `<span class="mono">${r.l.lot}</span>` },
      { key: 'bal', label: 'Available qty', align: 'r', render: r => `<span class="strong">${fQ(r.l.bal)}</span>`, sortVal: r => r.l.bal }, { key: 'qc', label: 'QC result', render: r => `<div class="cell-2"><span>${badge('Pass', 'QC Approved')}</span></div>` }, { key: 'qce', label: 'QC approved by', render: r => esc(emp(r.l.qcEmp).name) }, { key: 'sa', label: 'Store approval', render: r => badge('Store Approved') },
      { key: 'st', label: 'Material status', render: r => badge(lotStatus(r.l)) }, { key: 'bal2', label: 'Stock balance', align: 'r', render: r => fN(matBalance(r.l.mat)), sortable: false }, { key: 'rd', label: 'Received', render: r => fDate(r.l.recvAt), sortVal: r => r.l.recvAt }] });
}
function batchTable(id, dept) {
  return dataTable(id, { rows: S.batches.filter(b => !dept || b.dept === dept).slice().reverse(), rowAct: 'viewBatch', rowKey: r => r.no, ph: 'Search batch…', flash: r => flashIf(r.no), text: r => r.no + prod(r.product).name + r.reactor + emp(r.emp).name,
    filters: [{ key: 'st', label: 'Status', get: r => r.status, options: ['Running', 'Output Submitted', 'Completed'] }, { key: 'rx', label: dept === 'Distillation' ? 'Column' : 'Reactor', get: r => r.reactor }, ...(dept ? [] : [{ key: 'd', label: 'Department', get: r => r.dept }])],
    columns: [{ key: 'no', label: 'Batch no.', render: r => `<span class="mono strong">${r.no}</span>`, sortVal: r => r.startAt }, ...(dept ? [] : [{ key: 'dept', label: 'Department' }]), { key: 'product', label: 'Product', render: r => esc(prod(r.product).name) }, { key: 'reactor', label: 'Reactor / column', render: r => `<span class="tag">${ic('cylinder')}${r.reactor}</span>` },
      { key: 'mats', label: 'Materials', align: 'r', render: r => `${r.mats.map(x => x.mat).filter((v, i, a) => a.indexOf(v) === i).length}`, sortVal: r => r.mats.length }, { key: 'qty', label: 'Qty issued', align: 'r', render: r => fQ(r.mats.reduce((s, x) => s + x.qty, 0)), sortVal: r => r.mats.reduce((s, x) => s + x.qty, 0) },
      { key: 'emp', label: 'Start employee', render: r => empCell(r.emp, false) }, { key: 'startAt', label: 'Started', render: r => `<div class="cell-2"><span>${fDate(r.startAt)}</span><small>${fTime(r.startAt)}</small></div>` }, { key: 'status', label: 'Status', render: r => badge(r.status) }] });
}
ACT.viewBatch = no => {
  const b = S.batches.find(x => x.no === no); if (!b) return; const o = S.outputs.find(x => x.batch === no); const p = prod(b.product);
  const idx = b.status === 'Running' ? 0 : !o ? 1 : o.status === 'Pending Final QC' ? 1 : o.status === 'FQC Approved' ? 2 : o.status === 'In Final Store' ? 3 : 2;
  const bad = o && ['Rejected', 'Hold'].includes(o.status) ? 2 : -1;
  const agg = {}; b.mats.forEach(x => { agg[x.mat] = agg[x.mat] || { qty: 0, lots: [] }; agg[x.mat].qty += x.qty; agg[x.mat].lots.push(x.lot); });
  openDrawer({ title: `Batch <span class="mono">${b.no}</span>`, sub: `${esc(p.name)} · ${b.dept} · ${b.reactor}`, wide: true,
    head: `<span style="width:40px;height:40px;border-radius:10px;background:var(--info-bg);color:var(--info);display:grid;place-items:center;flex-shrink:0">${ic(b.dept === 'Resin' ? 'beaker' : 'test-tubes')}</span>`,
    body: `<div class="row" style="margin-bottom:14px">${badge(b.status)}${o ? badge(o.status) : ''}</div>${stepper(['Material issued', 'Output → Final QC', bad > 0 ? 'Final QC ' + o.status.toLowerCase() : 'Final QC approved', 'Final store'], idx, bad)}
    ${kv([['Batch number', `<span class="mono">${b.no}</span>`], ['Department', b.dept], ['Product (create material)', esc(p.name)], ['Reactor / column', b.reactor], ['Start employee', esc(emp(b.emp).name)], ['Started', fDT(b.startAt)], ['From department', 'Raw Material Store'], ['Remarks', esc(b.remarks || '—')]])}
    <div class="sec-t">Material consumption · ${Object.keys(agg).length} material${Object.keys(agg).length > 1 ? 's' : ''}</div><table class="ltbl"><thead><tr><th>#</th><th>Material</th><th>Code</th><th>Lot(s)</th><th class="r">Used qty</th><th class="r">Current balance</th></tr></thead><tbody>${Object.entries(agg).map(([c, a], i) => `<tr><td class="idx">${i + 1}</td><td>${esc(mat(c).name)}</td><td class="mono">${c}</td><td class="mono" style="font-size:11.5px">${[...new Set(a.lots)].join(', ')}</td><td class="r strong">${fN(a.qty)} kg</td><td class="r">${fN(matBalance(c))} kg</td></tr>`).join('')}<tr><td></td><td colspan="3" class="strong">Total consumed</td><td class="r strong">${fN(b.mats.reduce((s, x) => s + x.qty, 0))} kg</td><td></td></tr></tbody></table>
    ${o ? `<div class="sec-t">Production output</div>${kv([['Output no.', `<span class="mono">${o.id}</span>`], ['Output quantity', fQ(o.qty)], ['Drums', `${o.drums} (${o.drumFrom}–${o.drumTo})`], ['Shift', `${SHIFTS[o.shift].name} · ${o.start}–${o.end}`], ['Submitted by', esc(emp(o.emp).name)], ['Yield', `${(o.qty / b.mats.reduce((s, x) => s + x.qty, 0) * 100).toFixed(1)}%`]])}` : ''}
    ${o && o.fqc ? `<div class="sec-t">Final QC</div>${kv([['Final QC no.', `<span class="mono">${o.fqc.no}</span>`], ['Decision', badge(o.fqc.decision)], ['QC employee', esc(emp(o.fqc.emp).name)], ['Date & time', fDT(o.fqc.at)], ['Remarks', esc(o.fqc.remarks)]])}` : ''}
    ${o && o.fs ? `<div class="sec-t">Final store</div>${kv([['Entry no.', `<span class="mono">${o.fs.no}</span>`], ['Location', `${o.fs.loc} · ${o.fs.rack}`], ['Store employee', esc(emp(o.fs.emp).name)], ['Confirmed', fDT(o.fs.at)]])}` : ''}`,
    foot: b.status === 'Running' ? `<button class="btn primary" data-act="newOutput" data-id="${b.no}">${ic('package-check')}Submit production output</button>` : o && o.status === 'Pending Final QC' ? `<button class="btn primary" data-nav="finalqc" data-q="open=${o.id}">${ic('shield-check')}Open in Final QC</button>` : '' });
};

/* ---------------- Distillation ---------------- */
const DIST = { tab: 'available' };
PAGES.distillation = {
  render(p) {
    if (p.tab) DIST.tab = p.tab;
    const mon = periodRange('month').cur; const bs = S.batches.filter(b => b.dept === 'Distillation');
    const iss = S.issues.filter(x => x.dept === 'Distillation' && inR(x.at, mon));
    const outs = S.outputs.filter(o => o.dept === 'Distillation' && inR(o.at, mon));
    const stats = `<div class="mini-stats mb stagger">
      <div class="mstat"><div class="l">${ic('activity')}Running batches</div><div class="v"><span data-count="${bs.filter(b => b.status === 'Running').length}">0</span><small>of ${REACTORS.Distillation.length} columns</small></div><div class="s">Live column status below</div></div>
      <div class="mstat"><div class="l">${ic('arrow-up-right')}Issued this month</div><div class="v"><span data-count="${iss.reduce((s, x) => s + x.qty, 0)}">0</span><small>kg</small></div><div class="s">${new Set(iss.map(x => x.batch)).size} batches</div></div>
      <div class="mstat"><div class="l">${ic('package-check')}Output this month</div><div class="v"><span data-count="${outs.reduce((s, o) => s + o.qty, 0)}">0</span><small>kg</small></div><div class="s">${outs.length} outputs submitted</div></div>
      <div class="mstat"><div class="l">${ic('gauge')}Average yield</div><div class="v"><span data-count="${outs.length ? outs.reduce((s, o) => s + o.qty, 0) / Math.max(1, S.issues.filter(x => outs.some(o => o.batch === x.batch)).reduce((s, x) => s + x.qty, 0)) * 100 : 0}" data-dec="1">0</span><small>%</small></div><div class="s">Output ÷ material issued</div></div></div>`;
    let body;
    if (DIST.tab === 'available') body = `<div class="callout info" style="margin:14px 14px 0">${ic('filter')}<div>Production sees only material that is <b>QC approved + Store approved + has available stock</b>. Rejected or held material never appears here.</div></div>` + availMaterialsTable('distAvail');
    else if (DIST.tab === 'batches') body = batchTable('distBatches', 'Distillation');
    else body = usageTable('distUsage', S.issues.filter(x => x.dept === 'Distillation'));
    return pageHead('Distillation Production', 'Issue QC- and store-approved material to distillation columns. Stock is reduced automatically on issue.',
      `<button class="btn" data-nav="usage" data-q="dept=Distillation">${ic('calendar-range')}Usage report</button><button class="btn primary" data-act="newDistIssue">${ic('plus')}New material issue</button>`) + stats + reactorCards('Distillation') +
      tabs('distTabs', [['available', `${ic('boxes')}Available materials`, S.lots.filter(l => l.bal > 0).length], ['batches', `${ic('list')}Batches`, bs.length], ['usage', `${ic('calendar-range')}Date-wise usage`]], DIST.tab) + `<div class="card">${body}</div>`;
  },
  mount(p) { SEG_HANDLERS.distTabs = v => { DIST.tab = v; rerender(); }; if (p.batch) ACT.viewBatch(p.batch); if (TBL.distAvail && !TBL.distAvail.st.f.scope && DIST.tab === 'available' && !p.all) { TBL.distAvail.st.f.scope = 'Distillation'; refreshTable('distAvail'); const s = $('[data-tf=distAvail][data-k=scope]'); if (s) s.value = 'Distillation'; } setTimeout(() => FLASH = null, 1800); },
};
ACT.newDistIssue = () => {
  if (!guard('distillation', 'issue material to distillation')) return;
  const n = new Date(); const e = me(); const bno = peekBatchNo(n);
  const mats = S.materials.filter(m => matBalance(m.code) > 0).sort((a, b) => (a.dept === 'Distillation' ? -1 : 1) - (b.dept === 'Distillation' ? -1 : 1));
  const m = openModal({ title: 'Distillation — Production Material Issue', sub: 'Material is issued from the Raw Material Store against an auto-generated production batch', icon: 'test-tubes', size: 'lg',
    body: `<form class="form-grid" id="diForm" autocomplete="off">
      <div class="f-section">Material details</div>
      ${fld('Used material name', sel('mat', mats.map(x => [x.code, `${x.name}${x.dept === 'Distillation' ? '' : ' (' + x.dept + ')'}`]), '', { req: true, ph: 'Select material' }), { span: 5, req: true })}
      ${fld('Material code', inp('code', '', { ro: true, cls: 'mono' }), { span: 3, auto: true })}
      ${fld('Batch number', inp('bno', bno, { ro: true, cls: 'mono' }), { span: 4, auto: true, hint: 'Resets to 001 every month' })}
      ${fld('Lot', sel('lot', [['', 'Auto — FIFO across lots']], ''), { span: 4 })}
      ${fld('Required quantity (kg)', inp('qty', '', { type: 'number', req: true, min: 1 }), { span: 4, req: true, id: 'qtyWrap', err: 'Quantity exceeds available stock' })}
      ${fld('Available quantity', inp('avail', '', { ro: true }), { span: 4, auto: true })}
      ${fld('From department', inp('from', 'Raw Material Store', { ro: true }), { span: 3, auto: true })}
      ${fld('QC status', inp('qcs', '', { ro: true }), { span: 3, auto: true })}
      ${fld('Approved quantity', inp('aq', '', { ro: true }), { span: 3, auto: true })}
      ${fld('Date of receiving', inp('rd', '', { ro: true }), { span: 3, auto: true })}
      <div class="f-section">Production details</div>
      ${fld('Product', sel('product', PRODUCTS.filter(x => x.dept === 'Distillation').map(x => [x.code, x.name]), '', { req: true, ph: 'Select product' }), { span: 4, req: true })}
      ${fld('Reactor / column name', sel('reactor', REACTORS.Distillation.map(r => [r, `${r}${S.batches.some(b => b.reactor === r && b.status === 'Running') ? ' — running' : ' — idle'}`]), '', { req: true, ph: 'Select column' }), { span: 4, req: true })}
      ${fld('Start employee', sel('emp', S.employees.filter(x => ['Distillation', 'Production', 'Admin'].includes(x.dept) && x.status === 'Active').map(x => [x.code, `${x.name} (${x.code})`]), ['Distillation', 'Production'].includes(e.dept) ? e.code : 'EMP-062', { req: true }), { span: 4, req: true })}
      ${fld('Start date', inp('sd', isoD(n), { type: 'date', req: true }), { span: 3, req: true })}
      ${fld('Start time', inp('stt', fTime(nowDT()), { type: 'time', req: true }), { span: 3, req: true })}
      ${fld('Remarks', inp('rem', '', { ph: 'Charging notes' }), { span: 6 })}
    </form><div class="summary-bar mt" id="diSum"></div>`,
    foot: `<span class="note">${ic('shield-check')}Only QC + store approved stock is listed</span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="diOk">${ic('check')}OK / Submit</button>` });
  const f = $('#diForm', m);
  const avail = () => f.lot.value ? (S.lots.find(l => l.lot === f.lot.value)?.bal || 0) : matBalance(f.mat.value);
  const upd = () => {
    const a = f.mat.value ? matBalance(f.mat.value) : 0; const q = +f.qty.value || 0; const over = q > a;
    $('#qtyWrap', m).classList.toggle('has-err', over); f.qty.classList.toggle('err', over);
    $('#diSum', m).innerHTML = f.mat.value ? `<div><div class="l">Stock before issue</div><div class="v">${fN(a)} kg</div></div><div><div class="l">Issue</div><div class="v" style="color:var(--danger)">−${fN(q)} kg</div></div><div><div class="l">Balance after issue</div><div class="v" style="color:${over ? 'var(--danger)' : 'inherit'}">${over ? 'Insufficient' : fN(a - q) + ' kg'}</div></div>` : '';
  };
  f.mat.onchange = () => {
    const c = f.mat.value; const ls = availableLots(c); f.code.value = c;
    f.lot.innerHTML = `<option value="">Auto — FIFO across ${ls.length} lot${ls.length === 1 ? '' : 's'}</option>` + ls.map(l => `<option value="${l.lot}">${l.lot} · ${fN(l.bal)} kg</option>`).join('');
    f.avail.value = c ? fQ(matBalance(c)) : ''; f.qcs.value = c ? 'QC Approved · Store Approved' : '';
    const l0 = ls[0]; f.aq.value = l0 ? fQ(l0.qty) : ''; f.rd.value = l0 ? fDate(l0.recvAt) : '';
    if (!f.product.value) { const pr = PRODUCTS.find(p => p.dept === 'Distillation' && p.recipe.some(r => r[0] === c)); if (pr) f.product.value = pr.code; }
    upd();
  };
  f.lot.onchange = () => { const l = S.lots.find(x => x.lot === f.lot.value); if (l) { f.aq.value = fQ(l.qty); f.rd.value = fDate(l.recvAt); } };
  f.qty.oninput = upd;
  $('#diOk', m).onclick = () => {
    if (!validate(f)) { toast('Missing mandatory fields', 'Complete the highlighted fields', 'err'); return; }
    const d = formData(f); const q = +d.qty; const a = matBalance(d.mat);
    if (q > a) { toast('Blocked by business rule', `Production cannot issue more than available stock — ${mat(d.mat).name} has ${fN(a)} kg`, 'err'); $('#qtyWrap', m).classList.add('has-err'); return; }
    const at = `${d.sd}T${d.stt}`; const no = takeBatchNo(pd(at));
    try {
      const used = issueStock({ batch: no, dept: 'Distillation', code: d.mat, qty: q, lotPref: d.lot, reactor: d.reactor, empCode: d.emp, at });
      S.batches.push({ no, dept: 'Distillation', product: d.product, reactor: d.reactor, emp: d.emp, startAt: at, mats: used, status: 'Running', remarks: d.rem, output: null });
      logAudit('Distillation Material Issued', no, '—', 'Running', `${mat(d.mat).name} · ${fN(q)} kg → ${d.reactor}`, no);
      saveStore(); closeModal(); FLASH = no; DIST.tab = 'batches';
      toast(`Batch ${no} started`, `${fN(q)} kg ${mat(d.mat).name} issued · stock now ${fN(matBalance(d.mat))} kg`);
      if (CUR.route === 'distillation') rerender(); else go('distillation');
    } catch (err) { toast('Issue failed', err.message, 'err'); }
  };
};

/* ---------------- Resin ---------------- */
const RES = { tab: 'batches' };
PAGES.resin = {
  render(p) {
    if (p.tab) RES.tab = p.tab;
    const mon = periodRange('month').cur; const bs = S.batches.filter(b => b.dept === 'Resin');
    const iss = S.issues.filter(x => x.dept === 'Resin' && inR(x.at, mon)); const outs = S.outputs.filter(o => o.dept === 'Resin' && inR(o.at, mon));
    const avgMats = bs.length ? bs.reduce((s, b) => s + new Set(b.mats.map(x => x.mat)).size, 0) / bs.length : 0;
    const stats = `<div class="mini-stats mb stagger">
      <div class="mstat"><div class="l">${ic('activity')}Running batches</div><div class="v"><span data-count="${bs.filter(b => b.status === 'Running').length}">0</span><small>of ${REACTORS.Resin.length} reactors</small></div><div class="s">Next batch no. <span class="mono">${peekBatchNo()}</span></div></div>
      <div class="mstat"><div class="l">${ic('layers')}Materials per batch</div><div class="v"><span data-count="${avgMats}" data-dec="1">0</span><small>avg · max 15</small></div><div class="s">Multi-material consumption</div></div>
      <div class="mstat"><div class="l">${ic('arrow-up-right')}Consumed this month</div><div class="v"><span data-count="${iss.reduce((s, x) => s + x.qty, 0)}">0</span><small>kg</small></div><div class="s">${new Set(iss.map(x => x.batch)).size} batches</div></div>
      <div class="mstat"><div class="l">${ic('package-check')}Output this month</div><div class="v"><span data-count="${outs.reduce((s, o) => s + o.qty, 0)}">0</span><small>kg</small></div><div class="s">${outs.length} outputs to Final QC</div></div></div>`;
    let body;
    if (RES.tab === 'batches') body = batchTable('resBatches', 'Resin');
    else if (RES.tab === 'available') body = availMaterialsTable('resAvail');
    else body = usageTable('resUsage', S.issues.filter(x => x.dept === 'Resin'));
    return pageHead('Resin Production', 'One resin batch can consume up to <b>15 materials</b>. Every selected material is deducted from stock automatically, lot by lot (FIFO).',
      `<button class="btn" data-nav="batches">${ic('hash')}Batch numbering</button><button class="btn primary" data-act="newResinBatch">${ic('plus')}New resin batch</button>`) + stats + reactorCards('Resin') +
      tabs('resTabs', [['batches', `${ic('list')}Batches`, bs.length], ['available', `${ic('boxes')}Available materials`, S.lots.filter(l => l.bal > 0).length], ['usage', `${ic('calendar-range')}Date-wise usage`]], RES.tab) + `<div class="card">${body}</div>`;
  },
  mount(p) { SEG_HANDLERS.resTabs = v => { RES.tab = v; rerender(); }; if (p.batch) ACT.viewBatch(p.batch); if (p.new) ACT.newResinBatch(); setTimeout(() => FLASH = null, 1800); },
};
ACT.newResinBatch = () => {
  if (!guard('resin', 'start resin batches')) return;
  const n = new Date(); const e = me(); const bno = peekBatchNo(n); const MAX = 15;
  const matOpts = S.materials.map(x => ({ c: x.code, n: x.name, a: matBalance(x.code) }));
  const rowHtml = (i, code = '', qty = '') => `<tr class="row-in"><td class="idx">${i}</td><td style="min-width:220px"><select class="inp" data-r="mat"><option value="">Select material</option>${matOpts.map(o => `<option value="${o.c}" ${o.c === code ? 'selected' : ''} ${o.a <= 0 ? 'disabled' : ''}>${esc(o.n)}${o.a <= 0 ? ' — no stock' : ''}</option>`).join('')}</select></td><td class="mono" data-r="code" style="width:90px">—</td><td class="r" data-r="avail" style="width:110px">—</td><td style="width:130px"><input class="inp" type="number" min="0" data-r="qty" value="${qty}" placeholder="0"></td><td style="width:50px">kg</td><td data-r="qc" style="width:130px">—</td><td data-r="rd" style="width:100px;font-size:12px" class="muted">—</td><td style="width:40px"><button class="btn ghost sm icon" data-rm type="button" aria-label="Remove row">${ic('trash-2')}</button></td></tr>`;
  const m = openModal({ title: 'New Resin Batch — Multiple Material Usage', sub: 'Up to 15 materials can be consumed in one production batch', icon: 'beaker', size: 'xl',
    body: `<form class="form-grid" id="rbForm" autocomplete="off">
      ${fld('Material name (create material)', sel('product', PRODUCTS.filter(x => x.dept === 'Resin').map(x => [x.code, x.name]), '', { req: true, ph: 'Select product to create' }), { span: 4, req: true })}
      ${fld('Batch number', inp('bno', bno, { ro: true, cls: 'mono' }), { span: 2, auto: true })}
      ${fld('Reactor / column name', sel('reactor', REACTORS.Resin.map(r => [r, `${r}${S.batches.some(b => b.reactor === r && b.status === 'Running') ? ' — running' : ' — idle'}`]), '', { req: true, ph: 'Select reactor' }), { span: 3, req: true })}
      ${fld('From department', inp('from', 'Raw Material Store', { ro: true }), { span: 3, auto: true })}
      ${fld('Start employee', sel('emp', S.employees.filter(x => ['Resin', 'Production', 'Admin'].includes(x.dept) && x.status === 'Active').map(x => [x.code, `${x.name} (${x.code})`]), ['Resin', 'Production'].includes(e.dept) ? e.code : 'EMP-052', { req: true }), { span: 4, req: true })}
      ${fld('Start date', inp('sd', isoD(n), { type: 'date', req: true }), { span: 2, req: true })}
      ${fld('Start time', inp('stt', fTime(nowDT()), { type: 'time', req: true }), { span: 2, req: true })}
      ${fld('Remarks', inp('rem', '', { ph: 'BMR reference, charging sequence…' }), { span: 4 })}
    </form>
    <div class="row mt2" style="margin-bottom:10px"><div class="sec-t" style="margin:0">Material consumption</div><span class="tag" id="rowCount">0 / ${MAX} rows</span><div class="spacer"></div><button class="btn sm" type="button" id="loadRecipe">${ic('book-open')}Load standard recipe</button><button class="btn sm" type="button" id="addRow">${ic('plus')}Add material</button></div>
    <div class="tbl-wrap"><table class="ltbl"><thead><tr><th>#</th><th>Material name</th><th>Code</th><th class="r">Available stock</th><th>Used quantity</th><th>Unit</th><th>QC status</th><th>Received</th><th></th></tr></thead><tbody id="rbRows"></tbody></table></div>
    <div class="summary-bar mt" id="rbSum"></div><div id="rbErr"></div>`,
    foot: `<span class="note">${ic('info')}Stock is reduced for every material on submit</span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="rbOk">${ic('check')}OK / Submit batch</button>` });
  const tb = $('#rbRows', m); const f = $('#rbForm', m);
  const rows = () => $$('tr', tb);
  const sync = () => {
    rows().forEach((tr, k) => {
      tr.querySelector('.idx').textContent = k + 1; const c = tr.querySelector('[data-r=mat]').value; const q = +tr.querySelector('[data-r=qty]').value || 0;
      const a = c ? matBalance(c) : 0; const l0 = c ? availableLots(c)[0] : null;
      tr.querySelector('[data-r=code]').textContent = c || '—'; tr.querySelector('[data-r=avail]').innerHTML = c ? `<b>${fN(a)}</b> kg` : '—';
      tr.querySelector('[data-r=qc]').innerHTML = c ? badge('QC Approved') : '—'; tr.querySelector('[data-r=rd]').textContent = l0 ? fDateS(l0.recvAt) : '—';
      const dup = c && rows().filter(r => r.querySelector('[data-r=mat]').value === c).length > 1;
      tr.querySelector('[data-r=qty]').classList.toggle('err', q > a); tr.querySelector('[data-r=mat]').classList.toggle('err', dup);
    });
    const used = rows().map(tr => ({ c: tr.querySelector('[data-r=mat]').value, q: +tr.querySelector('[data-r=qty]').value || 0 })).filter(x => x.c && x.q > 0);
    const tot = used.reduce((s, x) => s + x.q, 0);
    $('#rowCount', m).textContent = `${rows().length} / ${MAX} rows`; $('#addRow', m).disabled = rows().length >= MAX;
    const p = PRODUCTS.find(x => x.code === f.product.value);
    $('#rbSum', m).innerHTML = `<div><div class="l">Batch number</div><div class="v mono" style="font-size:15px">${bno}</div></div><div><div class="l">Total materials selected</div><div class="v">${used.length}</div></div><div><div class="l">Total quantity consumed</div><div class="v">${fN(tot)} kg</div></div><div><div class="l">Expected output</div><div class="v">${p && tot ? `~${fN(tot * (p.yield[0] + p.yield[1]) / 2)} kg` : '—'}</div></div>`;
    const over = rows().filter(tr => tr.querySelector('[data-r=qty]').classList.contains('err')).length;
    const dups = rows().filter(tr => tr.querySelector('[data-r=mat]').classList.contains('err')).length;
    $('#rbErr', m).innerHTML = over || dups ? `<div class="callout err mt">${ic('triangle-alert')}<div>${over ? `<b>${over} row(s) exceed available stock.</b> Production cannot consume more than available stock. ` : ''}${dups ? '<b>Duplicate material rows.</b> Combine the quantity into one row.' : ''}</div></div>` : '';
    icons($('#rbErr', m)); icons(tb);
  };
  const addRow = (code = '', qty = '') => { if (rows().length >= MAX) { toast('Maximum 15 materials per batch', 'Remove a row before adding another', 'warn'); return; } tb.insertAdjacentHTML('beforeend', rowHtml(rows().length + 1, code, qty)); sync(); };
  tb.addEventListener('change', sync); tb.addEventListener('input', sync);
  tb.addEventListener('click', ev => { const b = ev.target.closest('[data-rm]'); if (b) { b.closest('tr').remove(); if (!rows().length) addRow(); sync(); } });
  $('#addRow', m).onclick = () => addRow();
  f.product.onchange = sync;
  $('#loadRecipe', m).onclick = () => {
    const p = PRODUCTS.find(x => x.code === f.product.value); if (!p) { toast('Select the material to create first', 'The standard recipe depends on the product', 'warn'); f.product.focus(); return; }
    tb.innerHTML = ''; p.recipe.forEach(([c, lo, hi]) => addRow(c, Math.min(Math.round((lo + hi) / 2 / 5) * 5, Math.floor(matBalance(c)))));
    toast('Standard recipe loaded', `${p.recipe.length} materials for ${p.name}`, 'info');
  };
  addRow(); addRow();
  $('#rbOk', m).onclick = () => {
    if (!validate(f)) { toast('Missing mandatory fields', 'Complete the batch header', 'err'); return; }
    const used = rows().map(tr => ({ c: tr.querySelector('[data-r=mat]').value, q: +tr.querySelector('[data-r=qty]').value || 0 })).filter(x => x.c);
    if (!used.length || used.some(x => x.q <= 0)) { toast('Enter used quantity for each material', 'Every selected material needs a quantity greater than zero', 'err'); return; }
    if (new Set(used.map(x => x.c)).size !== used.length) { toast('Duplicate materials', 'Each material can appear only once per batch', 'err'); return; }
    const short = used.filter(x => x.q > matBalance(x.c));
    if (short.length) { toast('Blocked by business rule', `Insufficient stock: ${short.map(x => mat(x.c).name).join(', ')}`, 'err'); return; }
    const d = formData(f); const at = `${d.sd}T${d.stt}`; const no = takeBatchNo(pd(at));
    const before = Object.fromEntries(used.map(x => [x.c, matBalance(x.c)]));
    let all = [];
    used.forEach(x => { all = all.concat(issueStock({ batch: no, dept: 'Resin', code: x.c, qty: x.q, reactor: d.reactor, empCode: d.emp, at })); });
    S.batches.push({ no, dept: 'Resin', product: d.product, reactor: d.reactor, emp: d.emp, startAt: at, mats: all, status: 'Running', remarks: d.rem, output: null });
    logAudit('Resin Batch Started', no, '—', 'Running', `${prod(d.product).name} · ${d.reactor} · ${used.length} materials · ${fN(used.reduce((s, x) => s + x.q, 0))} kg`, no);
    saveStore(); closeModal(); FLASH = no; RES.tab = 'batches';
    if (CUR.route === 'resin') rerender(); else go('resin');
    openModal({ title: `Batch ${no} started`, sub: `${prod(d.product).name} · ${d.reactor}`, icon: 'circle-check', size: 'md',
      body: `<div class="callout ok mb">${ic('check')}<div>Stock was reduced automatically for all <b>${used.length} materials</b> (FIFO by lot).</div></div><table class="ltbl"><thead><tr><th>Material</th><th class="r">Before</th><th class="r">Used</th><th class="r">After</th></tr></thead><tbody>${used.map(x => `<tr><td>${esc(mat(x.c).name)}</td><td class="r">${fN(before[x.c])}</td><td class="r" style="color:var(--danger)">−${fN(x.q)}</td><td class="r strong">${fN(matBalance(x.c))}</td></tr>`).join('')}</tbody></table>`,
      foot: `<button class="btn" data-act="closeModal">Close</button><button class="btn primary" data-act="viewBatchClose" data-id="${no}">${ic('eye')}View batch</button>` });
  };
};
ACT.viewBatchClose = no => { closeModal(); ACT.viewBatch(no); };

/* ---------------- Batch numbering ---------------- */
const SIM = { counters: null, list: [], date: '' };
PAGES.batches = {
  render() {
    const n = new Date(); const nextNo = peekBatchNo(n); const [seqN, mm, yy] = nextNo.split('/');
    const months = Object.entries(S.counters.batch).sort((a, b) => b[0].localeCompare(a[0]));
    if (!SIM.counters) { SIM.counters = { ...S.counters.batch }; SIM.date = isoD(n); }
    const simNo = d => batchNoFor(d, (SIM.counters[ym(d)] || 0) + 1);
    return pageHead('Automatic Batch Numbering', 'Production batch numbers are generated by the system in the format <span class="mono">NNN/MM/YYYY</span> and restart from 001 at the beginning of every month.') + `
    <div class="grid g-2-1">
      <div class="card"><div class="card-h"><div><h3>Next batch number</h3><div class="sub">Shared sequence across Resin and Distillation · ${MONTHS[n.getMonth()]} ${n.getFullYear()}</div></div>${badge('Active', 'Auto-generated')}</div>
        <div class="card-b"><div class="bn-big" style="margin:8px 0 18px"><span class="seg-n">${seqN}</span><span class="sl">/</span><span>${mm}</span><span class="sl">/</span><span>${yy}</span></div>
        <div class="grid g3" style="gap:10px"><div class="callout neutral">${ic('hash')}<div><b>${seqN}</b> — sequence<br><span class="faint">increments per batch</span></div></div><div class="callout neutral">${ic('calendar')}<div><b>${mm}</b> — month<br><span class="faint">resets sequence to 001</span></div></div><div class="callout neutral">${ic('calendar-days')}<div><b>${yy}</b> — year<br><span class="faint">keeps numbers unique</span></div></div></div></div></div>
      <div class="card"><div class="card-h"><div><h3>Monthly sequences</h3><div class="sub">Unique numbers per month</div></div></div><div class="list" style="margin-top:12px">${months.map(([k, c]) => { const [y, mo] = k.split('-'); return `<div class="li"><span class="ic">${ic('calendar')}</span><div><div class="tt">${MONTHS[+mo - 1]} ${y}</div><div class="ts mono">001/${mo}/${y} → ${pad(c, 3)}/${mo}/${y}</div></div><div class="end"><b>${c}</b><span class="faint" style="font-size:12px">batches</span></div></div>`; }).join('')}</div></div>
    </div>
    <div class="card mt"><div class="card-h"><div><h3>${ic('flask-round')}Batch number simulator</h3><div class="sub">Try the numbering rules without creating real batches — pick any date and generate</div></div><button class="btn sm ghost" id="simReset">${ic('rotate-ccw')}Reset simulator</button></div>
      <div class="card-b"><div class="row wrap" style="gap:10px"><input type="date" class="inp" id="simDate" style="width:180px" value="${SIM.date}"><button class="btn primary" id="simGen">${ic('plus')}Generate batch no.</button><button class="btn" id="simNextM">${ic('calendar-plus')}Jump to next month</button><span class="faint" style="font-size:12.5px">Next for selected date: <b class="mono" id="simPeek">${simNo(pd(SIM.date))}</b></span></div>
      <div class="row wrap mt" id="simList" style="gap:8px;min-height:30px">${SIM.list.length ? SIM.list.map((x, i) => `<span class="tag mono ${i === SIM.list.length - 1 ? 'bn-flip' : ''}" style="height:28px;font-size:12.5px;${x.reset ? 'border-color:var(--primary);background:var(--primary-50);color:var(--primary-600)' : ''}">${x.reset ? ic('rotate-ccw') : ''}${x.no}</span>`).join('') : '<span class="faint" style="font-size:12.5px">Generated numbers appear here. Jump to the next month to see the sequence reset to 001.</span>'}</div></div></div>
    <div class="card mt"><div class="card-h"><div><h3>Batch register</h3><div class="sub">All production batches with their auto-generated numbers</div></div></div><div style="margin-top:6px">${batchTable('allBatches')}</div></div>`;
  },
  mount() {
    const d = $('#simDate'); const peek = () => { const dt = pd(d.value); $('#simPeek').textContent = batchNoFor(dt, (SIM.counters[ym(dt)] || 0) + 1); };
    d.onchange = () => { SIM.date = d.value; peek(); };
    $('#simGen').onclick = () => { const dt = pd(d.value); const k = ym(dt); const isNew = !SIM.counters[k]; SIM.counters[k] = (SIM.counters[k] || 0) + 1; SIM.list.push({ no: batchNoFor(dt, SIM.counters[k]), reset: isNew }); SIM.list = SIM.list.slice(-24); rerender(); if (isNew) toast('New month — sequence reset', `${MONTHS[dt.getMonth()]} ${dt.getFullYear()} starts again at 001`, 'info'); };
    $('#simNextM').onclick = () => { const dt = pd(d.value); const nx = new Date(dt.getFullYear(), dt.getMonth() + 1, 1); SIM.date = isoD(nx); rerender(); };
    $('#simReset').onclick = () => { SIM.counters = null; SIM.list = []; rerender(); };
  },
};

/* ---------------- Date-wise usage report ---------------- */
function usageTable(id, rows) {
  return dataTable(id, { rows: rows.slice().sort((a, b) => pd(b.at) - pd(a.at)), ph: 'Search…', text: r => mat(r.mat).name + r.batch + r.reactor + emp(r.emp).name,
    columns: [{ key: 'at', label: 'Date', render: r => `<div class="cell-2"><span>${fDate(r.at)}</span><small>${fTime(r.at)}</small></div>` }, { key: 'mat', label: 'Material', render: r => esc(mat(r.mat).name), sortVal: r => mat(r.mat).name }, { key: 'batch', label: 'Batch no.', render: r => `<button class="link-btn mono" data-act="viewBatch" data-id="${r.batch}">${r.batch}</button>` }, { key: 'qty', label: 'Quantity used', align: 'r', render: r => `<span class="strong">${fQ(r.qty)}</span>` }, { key: 'dept', label: 'Department' }, { key: 'reactor', label: 'Reactor / column' }, { key: 'emp', label: 'Employee', render: r => esc(emp(r.emp).name), sortVal: r => emp(r.emp).name }, { key: 'bal', label: 'Balance', align: 'r', render: r => fQ(r.bal) }] });
}
const UR = { from: '', to: '', mat: '', batch: '', dept: '', reactor: '', emp: '', sup: '' };
function usageRows() {
  return S.issues.filter(x => {
    const d = dayKey(x.at); const lot = S.lots.find(l => l.lot === x.lot);
    return (!UR.from || d >= UR.from) && (!UR.to || d <= UR.to) && (!UR.mat || x.mat === UR.mat) && (!UR.batch || x.batch === UR.batch) && (!UR.dept || x.dept === UR.dept) && (!UR.reactor || x.reactor === UR.reactor) && (!UR.emp || x.emp === UR.emp) && (!UR.sup || (lot && lot.supplier === UR.sup));
  }).sort((a, b) => pd(b.at) - pd(a.at));
}
PAGES.usage = {
  render(p) {
    if (p.mat) UR.mat = p.mat; if (p.dept) UR.dept = p.dept;
    if (!UR.from) { UR.from = isoD(addDays(today(), -13)); UR.to = isoD(today()); }
    const rows = usageRows(); const tot = rows.reduce((s, x) => s + x.qty, 0);
    const F = (label, el) => `<div class="fg s3">${'<label>' + label + '</label>'}${el}</div>`;
    const fs = (k, opts, ph) => `<select class="inp" data-ur="${k}"><option value="">${ph}</option>${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${UR[k] === v ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
    return pageHead('Material Used — Date-wise Report', 'Store department report of every material issued to production, with running balance. Export to Excel or PDF, or print.',
      `<button class="btn" data-act="usageExport" data-id="csv">${ic('file-text')}CSV</button><button class="btn" data-act="usageExport" data-id="xls">${ic('sheet')}Export Excel</button><button class="btn" data-act="usageExport" data-id="pdf">${ic('file-down')}Export PDF</button><button class="btn primary" data-act="usageExport" data-id="print">${ic('printer')}Print report</button>`) + `
    <div class="card mb"><div class="card-b"><div class="form-grid" style="gap:12px 14px">
      ${F('From date', `<input type="date" class="inp" data-ur="from" value="${UR.from}">`)}${F('To date', `<input type="date" class="inp" data-ur="to" value="${UR.to}">`)}
      ${F('Material', fs('mat', S.materials.map(m => [m.code, m.name]), 'All materials'))}${F('Batch number', fs('batch', [...new Set(S.issues.map(x => x.batch))].reverse(), 'All batches'))}
      ${F('Department', fs('dept', ['Resin', 'Distillation'], 'All departments'))}${F('Reactor / column', fs('reactor', [...REACTORS.Resin, ...REACTORS.Distillation], 'All'))}
      ${F('Employee', fs('emp', [...new Set(S.issues.map(x => x.emp))].map(c => [c, emp(c).name]), 'All employees'))}${F('Supplier', fs('sup', SUPPLIERS.map(s => s.name), 'All suppliers'))}
    </div><div class="row mt"><span class="faint" style="font-size:12.5px">${ic('filter')} ${Object.values(UR).filter(Boolean).length} filters active</span><div class="spacer"></div><button class="btn sm ghost" data-act="usageClear">${ic('x')}Clear filters</button></div></div></div>
    <div class="mini-stats mb"><div class="mstat"><div class="l">${ic('weight')}Total quantity used</div><div class="v">${fN(tot)}<small>kg</small></div></div><div class="mstat"><div class="l">${ic('list')}Issue entries</div><div class="v">${rows.length}</div></div><div class="mstat"><div class="l">${ic('boxes')}Materials</div><div class="v">${new Set(rows.map(x => x.mat)).size}</div></div><div class="mstat"><div class="l">${ic('hash')}Batches</div><div class="v">${new Set(rows.map(x => x.batch)).size}</div></div></div>
    <div class="card mb"><div class="card-h"><div><h3>Daily usage</h3><div class="sub">Quantity issued per day by department (kg)</div></div><div class="legend"><span><i style="background:${SER[0]}"></i>Resin</span><span><i style="background:${SER[2]}"></i>Distillation</span></div></div><div class="card-b"><div class="chart-box sm"><canvas id="cUsage"></canvas></div></div></div>
    <div class="card">${usageTable('usageRep', rows)}</div>`;
  },
  mount() {
    $$('[data-ur]').forEach(el => el.onchange = () => { UR[el.dataset.ur] = el.value; if (TBL.usageRep) TBL.usageRep.st.page = 1; rerender(); });
    const rows = usageRows(); const days = []; const f = pd(UR.from || isoD(addDays(today(), -13))); const t = pd(UR.to || isoD(today()));
    for (let d = new Date(f); d <= t && days.length < 62; d = addDays(d, 1)) days.push(isoD(d));
    const ser = dept => days.map(k => rows.filter(x => x.dept === dept && dayKey(x.at) === k).reduce((s, x) => s + x.qty, 0));
    mkChart('cUsage', { type: 'bar', data: { labels: days.map(fDateS), datasets: [{ label: 'Resin', data: ser('Resin'), backgroundColor: SER[0], hoverBackgroundColor: '#0B7A61', borderRadius: stackRadius, borderSkipped: false, maxBarThickness: 18, stack: 's' }, { label: 'Distillation', data: ser('Distillation'), backgroundColor: SER[2], hoverBackgroundColor: '#2F63A6', borderRadius: stackRadius, borderSkipped: false, maxBarThickness: 18, stack: 's' }] },
      options: { interaction: { mode: 'index', intersect: false }, datasets: { bar: { borderColor: '#fff', borderWidth: { top: 2 } } }, scales: { x: { stacked: true, grid: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 12 } }, y: { stacked: true, beginAtZero: true, ticks: { maxTicksLimit: 5, callback: kfmt } } } } });
  },
};
ACT.usageClear = () => { Object.keys(UR).forEach(k => UR[k] = ''); rerender(); };
ACT.usageExport = type => {
  const rows = usageRows(); const H = ['Date', 'Material', 'Batch No.', 'Quantity Used (kg)', 'Department', 'Reactor/Column', 'Employee', 'Balance (kg)', 'Lot'];
  const R = rows.map(x => [fDate(x.at), mat(x.mat).name, x.batch, x.qty, x.dept, x.reactor, emp(x.emp).name, x.bal, x.lot]);
  const sub = `${UR.from ? fDate(UR.from) : 'Start'} to ${UR.to ? fDate(UR.to) : 'today'}`;
  if (type === 'csv') exportCSV('FactoryFlow_material_usage_datewise', H, R); else if (type === 'xls') exportExcel('FactoryFlow_material_usage_datewise', H, R, 'Material Used Date-wise Report · ' + sub);
  else if (type === 'pdf') exportPDF('FactoryFlow_material_usage_datewise', 'Material Used Date-wise Report', H, R, sub); else printTable('Material Used Date-wise Report', H, R, sub);
};
