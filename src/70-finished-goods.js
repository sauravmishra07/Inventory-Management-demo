/* =========================================================
   Production Output · Final QC · Final Store · FG Inventory
   ========================================================= */
const issuedQty = no => S.batches.find(b => b.no === no)?.mats.reduce((s, x) => s + x.qty, 0) || 0;

/* ---------------- Production output ---------------- */
const PO_ = { tab: 'await' };
PAGES.output = {
  render(p) {
    if (p.tab) PO_.tab = p.tab;
    const running = S.batches.filter(b => b.status === 'Running'); const mon = periodRange('month').cur;
    const outs = S.outputs.filter(o => inR(o.at, mon));
    const yieldAvg = outs.length ? outs.reduce((s, o) => s + o.qty, 0) / outs.reduce((s, o) => s + issuedQty(o.batch), 0) * 100 : 0;
    const stats = `<div class="mini-stats mb stagger">
      <div class="mstat"><div class="l">${ic('loader')}Batches awaiting output</div><div class="v"><span data-count="${running.length}">0</span><small>running</small></div><div class="s">${fQ(running.reduce((s, b) => s + issuedQty(b.no), 0))} material in process</div></div>
      <div class="mstat"><div class="l">${ic('package-check')}Output this month</div><div class="v"><span data-count="${outs.reduce((s, o) => s + o.qty, 0)}">0</span><small>kg</small></div><div class="s">${outs.length} production outputs</div></div>
      <div class="mstat"><div class="l">${ic('cylinder')}Drums filled</div><div class="v"><span data-count="${outs.reduce((s, o) => s + o.drums, 0)}">0</span><small>drums</small></div><div class="s">Next drum no. ${S.counters.drum}</div></div>
      <div class="mstat"><div class="l">${ic('gauge')}Average yield</div><div class="v"><span data-count="${yieldAvg}" data-dec="1">0</span><small>%</small></div><div class="s">Output ÷ material consumed</div></div></div>`;
    let body;
    if (PO_.tab === 'await') body = dataTable('outAwait', { rows: running.slice().reverse(), ph: 'Search running batches…', rowAct: 'viewBatch', rowKey: r => r.no, emptyIcon: 'circle-check', emptyTitle: 'No running batches',
      columns: [{ key: 'no', label: 'Batch no.', render: r => `<span class="mono strong">${r.no}</span>` }, { key: 'dept', label: 'Department' }, { key: 'product', label: 'Product', render: r => esc(prod(r.product).name) }, { key: 'reactor', label: 'Reactor / column', render: r => `<span class="tag">${ic('cylinder')}${r.reactor}</span>` }, { key: 'iss', label: 'Material issued', align: 'r', render: r => fQ(issuedQty(r.no)) }, { key: 'emp', label: 'Start employee', render: r => esc(emp(r.emp).name) }, { key: 'startAt', label: 'Started', render: r => `<div class="cell-2"><span>${fDT(r.startAt)}</span><small>${ago(r.startAt)}</small></div>` }, { key: 'status', label: 'Status', render: r => badge(r.status) },
        { key: '', label: '', sortable: false, align: 'r', render: r => `<button class="btn xs primary" data-act="newOutput" data-id="${r.no}">${ic('package-check')}Submit output</button>` }] });
    else if (PO_.tab === 'hist') body = dataTable('outHist', { rows: S.outputs.slice().reverse(), ph: 'Search outputs…', rowAct: 'viewOutput', rowKey: r => r.id, flash: r => flashIf(r.id), text: r => r.id + r.batch + prod(r.product).name + emp(r.emp).name,
      filters: [{ key: 'st', label: 'Status', get: r => r.status }, { key: 'p', label: 'Product', get: r => prod(r.product).name }, { key: 'd', label: 'Department', get: r => r.dept }],
      tools: `<button class="btn sm" data-act="exportMenu" data-id="outHist">${ic('download')}Export</button>`,
      columns: [{ key: 'id', label: 'Output no.', render: r => `<span class="mono">${r.id}</span>` }, { key: 'batch', label: 'Batch no.', render: r => `<span class="mono strong">${r.batch}</span>` }, { key: 'product', label: 'Product', render: r => `<div class="cell-2"><span>${esc(prod(r.product).name)}</span><small class="mono">${r.product}</small></div>` }, { key: 'qty', label: 'Output qty', align: 'r', render: r => `<span class="strong">${fQ(r.qty)}</span>` }, { key: 'drums', label: 'Drums', render: r => `${r.drums} <span class="faint">(${r.drumFrom}–${r.drumTo})</span>` }, { key: 'shift', label: 'Shift', render: r => `<div class="cell-2"><span>${SHIFTS[r.shift].name}</span><small>${r.start}–${r.end}</small></div>` }, { key: 'emp', label: 'Employee', render: r => esc(emp(r.emp).name) }, { key: 'date', label: 'Production date', render: r => fDate(r.date) }, { key: 'status', label: 'Status', render: r => badge(r.status) }] });
    else body = `<div class="card-b"><div class="grid g2"><div><div class="row" style="justify-content:space-between;align-items:flex-start"><div class="sec-t">Output by product · this month (kg)</div><div class="legend"><span><i style="background:${SER[0]}"></i>Resin</span><span><i style="background:${SER[2]}"></i>Distillation</span></div></div><div class="chart-box sm"><canvas id="cOutProd"></canvas></div></div><div><div class="sec-t">Daily output · last 21 days (kg)</div><div class="chart-box sm"><canvas id="cOutDay"></canvas></div></div></div></div>`;
    return pageHead('Production Output', 'After production is completed, submit the output with drum numbers. Submitted output moves automatically to <b>Final QC</b>.',
      `<button class="btn primary" data-act="newOutput">${ic('plus')}Submit production output</button>`) + stats +
      tabs('outTabs', [['await', `${ic('loader')}Awaiting output`, running.length], ['hist', `${ic('history')}Production history`, S.outputs.length], ['analytics', `${ic('chart-column')}Output analytics`]], PO_.tab) + `<div class="card">${body}</div>`;
  },
  mount(p) {
    SEG_HANDLERS.outTabs = v => { PO_.tab = v; rerender(); };
    if (PO_.tab === 'analytics') {
      const mon = periodRange('month').cur; const byP = PRODUCTS.map(x => S.outputs.filter(o => o.product === x.code && inR(o.at, mon)).reduce((s, o) => s + o.qty, 0));
      mkChart('cOutProd', { type: 'bar', data: { labels: PRODUCTS.map(x => x.name.replace(/ [A-Z]{2}-\d+$/, '')), datasets: [{ label: 'Output', data: byP, backgroundColor: PRODUCTS.map(x => x.dept === 'Resin' ? SER[0] : SER[2]), maxBarThickness: 16, barPercentage: .72 }] }, options: { indexAxis: 'y', scales: { x: { display: false, beginAtZero: true, grace: '14%' }, y: { grid: { display: false }, ticks: { color: '#3B4754', font: { size: 11.5, weight: 500 } } } }, plugins: { barTrack: { on: true }, barLabels: { on: true, fmt: v => fN(v) + ' kg' } } } });
      const T = today(); const days = Array.from({ length: 21 }, (_, i) => addDays(T, i - 20));
      mkChart('cOutDay', { type: 'line', data: { labels: days.map(d => fDateS(isoD(d))), datasets: [{ label: 'Output', data: days.map(d => S.outputs.filter(o => o.date === isoD(d)).reduce((s, o) => s + o.qty, 0)), borderColor: SER[0], backgroundColor: 'rgba(14,138,110,.08)', fill: true, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, cubicInterpolationMode: 'monotone' }] }, options: { interaction: { mode: 'index', intersect: false }, scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 7, maxRotation: 0 } }, y: { beginAtZero: true, ticks: { maxTicksLimit: 5 } } } } });
    }
    if (p.batch) ACT.newOutput(p.batch);
    setTimeout(() => FLASH = null, 1800);
  },
};
EXPORTS.outHist = () => ({ name: 'FactoryFlow_production_output', title: 'Production Output Register', headers: ['Output No', 'Batch No', 'Running Material', 'Product', 'Product Code', 'Output Qty', 'Unit', 'Drum From', 'Drum To', 'Total Drums', 'Shift', 'Start', 'End', 'Employee', 'Production Date', 'Status', 'Remarks'],
  rows: tableRows('outHist').map(o => [o.id, o.batch, o.running, prod(o.product).name, o.product, o.qty, 'kg', o.drumFrom, o.drumTo, o.drums, SHIFTS[o.shift].name, o.start, o.end, emp(o.emp).name, fDate(o.date), o.status, o.remarks]) });

ACT.newOutput = batchNo => {
  closeDrawer(true);
  if (!guard('output', 'submit production output')) return;
  const running = S.batches.filter(b => b.status === 'Running');
  if (!running.length) { toast('No running batches', 'Start a Resin or Distillation batch first', 'warn'); return; }
  const e = me(); const n = new Date();
  const m = openModal({ title: 'Production Output Entry', sub: 'Output moves to Final QC on submission', icon: 'package-check', size: 'lg',
    body: `<form class="form-grid" id="poForm" autocomplete="off">
      ${fld('Production batch number', sel('batch', running.map(b => [b.no, `${b.no} · ${b.dept} · ${b.reactor}`]), batchNo || '', { req: true, ph: 'Select running batch' }), { span: 6, req: true })}
      ${fld('Running material', inp('running', '', { ro: true }), { span: 6, auto: true })}
      ${fld('Product name', sel('product', PRODUCTS.map(x => [x.code, x.name]), '', { req: true, ph: 'Select product' }), { span: 6, req: true })}
      ${fld('Product code', inp('pcode', '', { ro: true, cls: 'mono' }), { span: 3, auto: true })}
      ${fld('Unit', sel('unit', ['kg'], 'kg'), { span: 3 })}
      ${fld('Output quantity', inp('qty', '', { type: 'number', req: true, min: 1 }), { span: 4, req: true, id: 'oqWrap', err: 'Output cannot exceed material issued' })}
      ${fld('Drum number from', inp('df', S.counters.drum, { type: 'number', req: true, min: 1 }), { span: 3, req: true })}
      ${fld('Drum number to', inp('dt', '', { type: 'number', req: true, min: 1 }), { span: 3, req: true })}
      ${fld('Total drums', inp('drums', '', { ro: true }), { span: 2, auto: true })}
      ${fld('Shift timing', sel('shift', Object.entries(SHIFTS).map(([k, s]) => [k, `${s.name} (${s.start}–${s.end})`]), (h => h >= 6 && h < 14 ? 'A' : h >= 14 && h < 22 ? 'B' : 'C')(n.getHours()), { req: true }), { span: 4, req: true })}
      ${fld('Start time', inp('st', '', { type: 'time', req: true }), { span: 2, req: true })}
      ${fld('End time', inp('et', fTime(nowDT()), { type: 'time', req: true }), { span: 2, req: true })}
      ${fld('Employee name', sel('emp', S.employees.filter(x => ['Resin', 'Distillation', 'Production'].includes(x.dept) && x.status === 'Active').map(x => [x.code, `${x.name} (${x.dept})`]), ['Resin', 'Distillation', 'Production'].includes(e.dept) ? e.code : '', { req: true, ph: 'Select employee' }), { span: 4, req: true })}
      ${fld('Production date', inp('date', isoD(n), { type: 'date', req: true }), { span: 4, req: true })}
      ${fld('Remarks', inp('rem', '', { ph: 'Filtration, observations…' }), { span: 8 })}
    </form><div class="summary-bar mt" id="poSum"></div>`,
    foot: `<span class="note">${ic('arrow-right')}Status after submit: <b>&nbsp;Pending Final QC</b></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="poOk">${ic('send')}Submit to Final QC</button>` });
  const f = $('#poForm', m);
  const drumSize = () => (PRODUCTS.find(x => x.code === f.product.value) || { drum: 200 }).drum;
  const upd = () => {
    const b = S.batches.find(x => x.no === f.batch.value); const iss = b ? issuedQty(b.no) : 0; const q = +f.qty.value || 0;
    const df = +f.df.value || 0, dt = +f.dt.value || 0; f.drums.value = dt >= df && df ? dt - df + 1 : '';
    const over = b && q > iss; $('#oqWrap', m).classList.toggle('has-err', !!over); f.qty.classList.toggle('err', !!over);
    $('#poSum', m).innerHTML = b ? `<div><div class="l">Material issued</div><div class="v">${fN(iss)} kg</div></div><div><div class="l">Output</div><div class="v">${fN(q)} kg</div></div><div><div class="l">Yield</div><div class="v" style="color:${over ? 'var(--danger)' : 'inherit'}">${iss && q ? (q / iss * 100).toFixed(1) + '%' : '—'}</div></div><div><div class="l">Drum size</div><div class="v">${drumSize()} kg</div></div>` : '';
  };
  f.batch.onchange = () => { const b = S.batches.find(x => x.no === f.batch.value); if (!b) return; f.running.value = [...new Set(b.mats.map(x => mat(x.mat).name))].join(', '); f.product.value = b.product; f.pcode.value = b.product; f.st.value = fTime(b.startAt); if (!f.emp.value) f.emp.value = b.emp; upd(); };
  f.product.onchange = () => { f.pcode.value = f.product.value; upd(); };
  f.qty.oninput = () => { const q = +f.qty.value || 0; if (q) f.dt.value = (+f.df.value) + Math.ceil(q / drumSize()) - 1; upd(); };
  f.df.oninput = upd; f.dt.oninput = upd;
  if (batchNo) f.batch.onchange();
  $('#poOk', m).onclick = () => {
    if (!validate(f)) { toast('Missing mandatory fields', 'Complete the highlighted fields', 'err'); return; }
    const d = formData(f); const b = S.batches.find(x => x.no === d.batch); const q = +d.qty;
    if (q > issuedQty(b.no)) { toast('Output exceeds material consumed', `Batch ${b.no} consumed ${fN(issuedQty(b.no))} kg`, 'err'); return; }
    if (+d.dt < +d.df) { toast('Invalid drum range', 'Drum number to must be ≥ drum number from', 'err'); return; }
    const at = nowDT(); const id = nextId('out', 'OUT');
    const o = { id, batch: b.no, dept: b.dept, running: d.running, product: d.product, qty: q, unit: 'kg', drumFrom: +d.df, drumTo: +d.dt, drums: +d.dt - +d.df + 1, shift: d.shift, start: d.st, end: d.et, emp: d.emp, date: d.date, at, remarks: d.rem, status: 'Pending Final QC', fqc: null, fs: null };
    S.outputs.push(o); S.counters.drum = Math.max(S.counters.drum, +d.dt + 1);
    b.status = 'Output Submitted'; b.output = id; b.endAt = `${d.date}T${d.et}`;
    b.mats.forEach(x => S.stockTx.push({ id: 'TX' + Date.now() + Math.random(), at, mat: x.mat, lot: x.lot, type: 'Production Consumption', qty: 0, ref: b.no, emp: d.emp, affects: false }));
    logAudit('Production Output Submitted', id, 'Running', 'Pending Final QC', `${fN(q)} kg ${prod(d.product).name} · ${o.drums} drums (${o.drumFrom}–${o.drumTo})`, b.no);
    pushNotif('shield-check', 'blue', 'Output awaiting Final QC', `Batch ${b.no} · ${fN(q)} kg · ${o.drums} drums`, 'finalqc');
    saveStore(); closeModal(); FLASH = id; PO_.tab = 'hist';
    toast('Output submitted to Final QC', `${id} · batch ${b.no} · ${fN(q)} kg`);
    if (CUR.route === 'output') rerender(); else go('output');
  };
};
ACT.viewOutput = id => { const o = S.outputs.find(x => x.id === id); if (o) ACT.viewBatch(o.batch); };

/* ---------------- Final QC ---------------- */
const FQ = { tab: 'pending' };
PAGES.finalqc = {
  render(p) {
    if (p.tab) FQ.tab = p.tab;
    const pend = S.outputs.filter(o => o.status === 'Pending Final QC'); const hold = S.outputs.filter(o => o.status === 'Hold');
    const done = S.outputs.filter(o => o.fqc); const mon = done.filter(o => inR(o.fqc.at, periodRange('month').cur));
    const appr = mon.filter(o => o.fqc.decision === 'Approved');
    const stats = `<div class="mini-stats mb stagger">
      <div class="mstat"><div class="l">${ic('inbox')}Awaiting inspection</div><div class="v"><span data-count="${pend.length}">0</span><small>batches</small></div><div class="s">${fQ(pend.reduce((s, o) => s + o.qty, 0))} finished product</div></div>
      <div class="mstat"><div class="l">${ic('badge-check')}Approved this month</div><div class="v"><span data-count="${appr.reduce((s, o) => s + o.qty, 0)}">0</span><small>kg</small></div><div class="s">${appr.length} batches released</div></div>
      <div class="mstat"><div class="l">${ic('circle-pause')}Hold / rejected</div><div class="v"><span data-count="${S.outputs.filter(o => ['Hold', 'Rejected'].includes(o.status)).length}">0</span><small>batches</small></div><div class="s">Blocked from Final Store</div></div>
      <div class="mstat"><div class="l">${ic('target')}First-pass approval</div><div class="v"><span data-count="${mon.length ? appr.length / mon.length * 100 : 0}" data-dec="1">0</span><small>%</small></div><div class="s">${mon.length} inspections this month</div></div></div>`;
    const base = [{ key: 'batch', label: 'Production batch no.', render: r => `<span class="mono strong">${r.batch}</span>` }, { key: 'product', label: 'Product name', render: r => `<div class="cell-2"><span>${esc(prod(r.product).name)}</span><small class="mono">${r.product}</small></div>` }, { key: 'qty', label: 'Output qty', align: 'r', render: r => fQ(r.qty) }, { key: 'drums', label: 'Drum number', render: r => `<span class="mono">${r.drumFrom}–${r.drumTo}</span> <span class="faint">(${r.drums})</span>` }, { key: 'date', label: 'Production date', render: r => fDate(r.date) }];
    let body;
    if (FQ.tab === 'pending') body = dataTable('fqPend', { rows: pend.slice().reverse(), ph: 'Search…', flash: r => flashIf(r.id), emptyIcon: 'circle-check', emptyTitle: 'No output awaiting Final QC',
      columns: [...base, { key: 'dept', label: 'Department' }, { key: 'status', label: 'Inspection status', render: r => badge('Pending Final QC', 'Pending') }, { key: '', label: '', sortable: false, align: 'r', render: r => `<button class="btn xs primary" data-act="inspectFQC" data-id="${r.id}">${ic('clipboard-check')}Inspect</button>` }] });
    else if (FQ.tab === 'hold') body = dataTable('fqHold', { rows: S.outputs.filter(o => ['Hold', 'Rejected'].includes(o.status)).reverse(), ph: 'Search…', emptyTitle: 'Nothing on hold',
      columns: [...base, { key: 'rem', label: 'QC remarks', render: r => `<span class="muted" style="white-space:normal;display:block;max-width:240px">${esc(r.fqc.remarks)}</span>` }, { key: 'status', label: 'Status', render: r => badge(r.status) }, { key: '', label: '', sortable: false, align: 'r', render: r => r.status === 'Hold' ? `<button class="btn xs" data-act="fqcRelease" data-id="${r.id}">${ic('play')}Re-inspect</button>` : '<span class="faint" style="font-size:12px">Sent for rework</span>' }] });
    else body = dataTable('fqHist', { rows: done.slice().sort((a, b) => pd(b.fqc.at) - pd(a.fqc.at)), rowAct: 'viewOutput', rowKey: r => r.id, ph: 'Search…', filters: [{ key: 'dec', label: 'Decision', get: r => r.fqc.decision }],
      columns: [{ key: 'fqc', label: 'Final QC no.', render: r => `<span class="mono">${r.fqc.no}</span>` }, ...base, { key: 'qe', label: 'QC employee', render: r => esc(emp(r.fqc.emp).name) }, { key: 'qa', label: 'Approval date / time', render: r => `<div class="cell-2"><span>${fDate(r.fqc.at)}</span><small>${fTime(r.fqc.at)}</small></div>`, sortVal: r => r.fqc.at }, { key: 'dec', label: 'Decision', render: r => badge(r.fqc.decision) }] });
    return pageHead('Final Quality Control', 'Inspect finished product from production. <b>Only approved</b> finished material can move to the Final Store.', '') + stats +
      tabs('fqTabs', [['pending', `${ic('inbox')}Awaiting inspection`, pend.length], ['hold', `${ic('circle-pause')}Hold / rejected`, S.outputs.filter(o => ['Hold', 'Rejected'].includes(o.status)).length], ['history', `${ic('history')}History`, done.length]], FQ.tab) + `<div class="card">${body}</div>`;
  },
  mount(p) { SEG_HANDLERS.fqTabs = v => { FQ.tab = v; rerender(); }; if (p.open) { const o = S.outputs.find(x => x.id === p.open); if (o && o.status === 'Pending Final QC') ACT.inspectFQC(p.open); } setTimeout(() => FLASH = null, 1800); },
};
ACT.inspectFQC = id => {
  if (!guard('finalqc', 'record Final QC decisions')) return;
  const o = S.outputs.find(x => x.id === id); const e = me(); const n = new Date(); const p = prod(o.product);
  const tests = FQC_TESTS.map(([name, spec]) => ({ name, spec, act: '', result: '' }));
  const m = openModal({ title: `Final QC — batch <span class="mono">${o.batch}</span>`, sub: `${esc(p.name)} · ${fQ(o.qty)} · ${o.drums} drums`, icon: 'shield-check', size: 'xl',
    body: `${kv([['Production batch', `<span class="mono">${o.batch}</span>`], ['Product', `${esc(p.name)} <span class="mono faint">${p.code}</span>`], ['Output quantity', fQ(o.qty)], ['Drum numbers', `${o.drumFrom} – ${o.drumTo} (${o.drums})`], ['Production date', fDate(o.date)], ['Submitted by', esc(emp(o.emp).name)]], 'c3')}
    <div class="sec-t" style="margin-top:20px">QC test results</div>
    <table class="ltbl"><thead><tr><th>#</th><th>Test</th><th>Specification</th><th>Actual result</th><th>Result</th><th></th></tr></thead><tbody id="tTests">${tests.map((t, k) => testRow(t, k, false)).join('')}</tbody></table>
    <div class="row mt"><button class="btn sm" id="addTest" type="button">${ic('plus')}Add test</button><button class="btn sm ghost" id="allPass" type="button">${ic('check-check')}Mark all within spec</button></div>
    <form class="form-grid mt2" id="fqForm">
      ${fld('QC employee name', inp('qe', `${e.name} (${e.code})`, { ro: true }), { span: 4, auto: true })}
      ${fld('Approval date', inp('qd', isoD(n), { type: 'date' }), { span: 4 })}
      ${fld('Approval time', inp('qt', fTime(nowDT()), { type: 'time' }), { span: 4 })}
      ${fld('QC remarks', txa('qr', '', { rows: 2, ph: 'Conformance to TDS, observations…' }), { span: 12, id: 'fqrWrap', err: 'Remarks are required to reject or hold' })}
    </form>`,
    foot: `<span class="note">${ic('git-branch')}Approved → Final Store · Rejected → Rework · Hold → retest</span><button class="btn warn" id="fqHold">${ic('circle-pause')}Hold</button><button class="btn danger" id="fqRej">${ic('x')}Reject</button><button class="btn success" id="fqApp">${ic('check')}Approve</button>` });
  const getTests = bindTestTable(m, false);
  $('#allPass', m).onclick = () => $$('#tTests tr', m).forEach(tr => { tr.querySelector('[data-t=act]').value = tr.querySelector('[data-t=act]').value || 'Within spec'; tr.querySelector('[data-t=result]').value = 'Pass'; });
  const decide = dec => {
    const t = getTests(); const f = $('#fqForm', m); const rem = f.qr.value.trim();
    if (t.some(x => !x.act || !x.result)) { toast('Incomplete test results', 'Enter the result for every test', 'err'); return; }
    if (dec === 'Approved' && t.some(x => x.result === 'Fail')) { toast('Cannot approve', 'One or more tests failed — Reject or Hold the batch', 'err'); return; }
    if (dec !== 'Approved' && !rem) { $('#fqrWrap', m).classList.add('has-err'); f.qr.classList.add('err'); f.qr.focus(); return; }
    const at = `${f.qd.value}T${f.qt.value}`; const no = nextId('fqc', 'FQC', 3, pd(at)); const prev = o.status;
    o.fqc = { no, tests: t, remarks: rem || 'Product conforms to TDS.', emp: me().code, at, decision: dec };
    o.status = dec === 'Approved' ? 'FQC Approved' : dec;
    logAudit('Final QC ' + dec, o.id, prev, o.status, o.fqc.remarks, o.batch);
    if (dec === 'Approved') pushNotif('archive', 'green', 'Approved — ready for Final Store', `${no} · batch ${o.batch} · ${fN(o.qty)} kg`, 'finalstore');
    saveStore(); closeModal(); FLASH = id;
    toast(dec === 'Approved' ? 'Final QC approved' : dec === 'Rejected' ? 'Batch rejected' : 'Batch on hold', dec === 'Approved' ? `${no} · moved to Final Store queue` : 'Blocked from Final Store', dec === 'Approved' ? 'ok' : 'warn');
    rerender();
  };
  $('#fqApp', m).onclick = () => decide('Approved'); $('#fqRej', m).onclick = () => decide('Rejected'); $('#fqHold', m).onclick = () => decide('Hold');
};
ACT.fqcRelease = id => { if (!guard('finalqc', 'release held batches')) return; const o = S.outputs.find(x => x.id === id); o.status = 'Pending Final QC'; logAudit('Final QC Hold Released', o.id, 'Hold', 'Pending Final QC', 'Released for re-inspection', o.batch); saveStore(); FQ.tab = 'pending'; FLASH = id; toast('Released for re-inspection', `Batch ${o.batch}`, 'info'); rerender(); };

/* ---------------- Final Store ---------------- */
const FS_ = { tab: 'await' };
PAGES.finalstore = {
  render(p) {
    if (p.tab) FS_.tab = p.tab;
    const aw = S.outputs.filter(o => o.status === 'FQC Approved'); const done = S.outputs.filter(o => o.fs); const blocked = S.outputs.filter(o => ['Pending Final QC', 'Hold', 'Rejected'].includes(o.status));
    const T = isoD(today());
    const stats = `<div class="mini-stats mb stagger">
      <div class="mstat"><div class="l">${ic('clipboard-list')}Awaiting store entry</div><div class="v"><span data-count="${aw.length}">0</span><small>batches</small></div><div class="s">${fQ(aw.reduce((s, o) => s + o.qty, 0))} approved</div></div>
      <div class="mstat"><div class="l">${ic('archive')}Received today</div><div class="v"><span data-count="${done.filter(o => dayKey(o.fs.at) === T).reduce((s, o) => s + o.qty, 0)}">0</span><small>kg</small></div><div class="s">${done.filter(o => dayKey(o.fs.at) === T).length} entries</div></div>
      <div class="mstat"><div class="l">${ic('package')}Finished stock</div><div class="v"><span data-count="${S.fgStock.reduce((s, f) => s + f.avail, 0)}">0</span><small>kg</small></div><div class="s">${S.fgStock.filter(f => f.avail > 0).length} batches available</div></div>
      <div class="mstat"><div class="l">${ic('lock')}Not yet approved</div><div class="v"><span data-count="${blocked.length}">0</span><small>batches</small></div><div class="s">Cannot enter Final Store</div></div></div>`;
    const base = [{ key: 'fqc', label: 'Final QC no.', render: r => r.fqc ? `<span class="mono">${r.fqc.no}</span>` : '<span class="faint">—</span>' }, { key: 'batch', label: 'Production batch no.', render: r => `<span class="mono strong">${r.batch}</span>` }, { key: 'product', label: 'Product name', render: r => esc(prod(r.product).name) }, { key: 'qty', label: 'Approved qty', align: 'r', render: r => fQ(r.qty) }, { key: 'drums', label: 'Drums', render: r => `${r.drums} <span class="faint mono">(${r.drumFrom}–${r.drumTo})</span>` }];
    let body;
    if (FS_.tab === 'await') body = dataTable('fsAwait', { rows: aw.slice().reverse(), ph: 'Search…', flash: r => flashIf(r.id), emptyIcon: 'circle-check', emptyTitle: 'Nothing awaiting store entry', emptyText: 'Final QC-approved output appears here automatically.',
      columns: [...base, { key: 'qa', label: 'QC approved', render: r => `<div class="cell-2"><span>${fDate(r.fqc.at)}</span><small>${esc(emp(r.fqc.emp).name)}</small></div>` }, { key: 'st', label: 'Status', render: r => badge('FQC Approved') }, { key: '', label: '', sortable: false, align: 'r', render: r => `<button class="btn xs primary" data-act="finalStoreEntry" data-id="${r.id}">${ic('archive')}Store entry</button>` }] });
    else if (FS_.tab === 'done') body = dataTable('fsDone', { rows: done.slice().sort((a, b) => pd(b.fs.at) - pd(a.fs.at)), rowAct: 'viewOutput', rowKey: r => r.id, ph: 'Search…', flash: r => flashIf(r.id),
      columns: [{ key: 'fsno', label: 'Entry no.', render: r => `<span class="mono">${r.fs.no}</span>` }, ...base, { key: 'loc', label: 'Location / rack', render: r => `<div class="cell-2"><span>${r.fs.loc}</span><small>Rack ${r.fs.rack}</small></div>` }, { key: 'se', label: 'Store employee', render: r => esc(emp(r.fs.emp).name) }, { key: 'at', label: 'Confirmed', render: r => `<div class="cell-2"><span>${fDate(r.fs.at)}</span><small>${fTime(r.fs.at)}</small></div>`, sortVal: r => r.fs.at }, { key: 'st', label: 'Status', render: r => badge('In Final Store') }] });
    else body = `<div class="callout warn" style="margin:14px 14px 0">${ic('lock')}<div><b>Rule — Final QC approval required.</b> Production output cannot enter Final Store until Final QC approves it.</div></div>` + dataTable('fsBlocked', { rows: blocked.slice().reverse(), ph: 'Search…',
      columns: [...base, { key: 'st', label: 'Status', render: r => badge(r.status) }, { key: '', label: '', sortable: false, align: 'r', render: r => `<button class="btn xs" data-act="finalStoreEntry" data-id="${r.id}">${ic('lock')}Store entry</button>` }] });
    return pageHead('Final Store', 'Receives only Final QC-approved production output. On confirmation the approved quantity is <b>automatically added</b> to finished stock.',
      `<button class="btn" data-nav="fginventory">${ic('package')}Finished goods stock</button>`) + stats +
      tabs('fsTabs', [['await', `${ic('clipboard-list')}Awaiting entry`, aw.length], ['done', `${ic('circle-check')}Received`, done.length], ['blocked', `${ic('lock')}Not approved`, blocked.length]], FS_.tab) + `<div class="card">${body}</div>`;
  },
  mount(p) { SEG_HANDLERS.fsTabs = v => { FS_.tab = v; rerender(); }; if (p.open) ACT.finalStoreEntry(p.open); setTimeout(() => FLASH = null, 1800); },
};
ACT.finalStoreEntry = id => {
  const o = S.outputs.find(x => x.id === id);
  if (o.status !== 'FQC Approved') { toast('Blocked by business rule', `Only Final QC-approved output can enter Final Store. Batch ${o.batch} is "${o.status}".`, 'err'); return; }
  if (!guard('finalstore', 'confirm Final Store entries')) return;
  const p = prod(o.product); const e = me(); const before = fgAvail(o.product); const n = new Date();
  const m = openModal({ title: 'Final Store Entry', sub: `${esc(p.name)} · batch ${o.batch}`, icon: 'archive', size: 'lg',
    body: `<form class="form-grid" id="fsForm">
      ${fld('Final QC number', inp('fqc', o.fqc.no, { ro: true, cls: 'mono' }), { span: 4, auto: true })}
      ${fld('Production batch number', inp('batch', o.batch, { ro: true, cls: 'mono' }), { span: 4, auto: true })}
      ${fld('Product name', inp('pn', p.name, { ro: true }), { span: 4, auto: true })}
      ${fld('Approved quantity (kg)', inp('qty', o.qty, { ro: true }), { span: 3, auto: true })}
      ${fld('Drum quantity', inp('drums', o.drums, { ro: true }), { span: 3, auto: true })}
      ${fld('Drum number from', inp('df', o.drumFrom, { ro: true }), { span: 3, auto: true })}
      ${fld('Drum number to', inp('dt', o.drumTo, { ro: true }), { span: 3, auto: true })}
      ${fld('Storage location', sel('loc', FG_LOCS, '', { req: true, ph: 'Select location' }), { span: 4, req: true })}
      ${fld('Rack number', inp('rack', '', { req: true, ph: 'e.g. W-12' }), { span: 4, req: true })}
      ${fld('Store employee', inp('se', `${e.name} (${e.code})`, { ro: true }), { span: 4, auto: true })}
      ${fld('Date', inp('d', isoD(n), { type: 'date', req: true }), { span: 3, req: true })}
      ${fld('Time', inp('t', fTime(nowDT()), { type: 'time', req: true }), { span: 3, req: true })}
      ${fld('Remarks', inp('rem', 'Received in good condition'), { span: 6 })}
    </form><div class="summary-bar mt"><div><div class="l">${esc(p.name)} stock before</div><div class="v">${fN(before)} kg</div></div><div><div class="l">Receipt</div><div class="v" style="color:var(--success)">+${fN(o.qty)} kg</div></div><div><div class="l">Stock after confirmation</div><div class="v">${fN(before + o.qty)} kg</div></div></div>`,
    foot: `<button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="fsOk">${ic('check')}Confirm / OK — add to final stock</button>` });
  const f = $('#fsForm', m);
  $('#fsOk', m).onclick = () => {
    if (!validate(f)) { toast('Missing mandatory fields', 'Storage location and rack are required', 'err'); return; }
    const d = formData(f); const at = `${d.d}T${d.t}`; const no = nextId('fs', 'FS', 3, pd(at));
    o.fs = { no, qty: o.qty, drums: o.drums, loc: d.loc, rack: d.rack, emp: me().code, at, remarks: d.rem }; o.status = 'In Final Store';
    const b = S.batches.find(x => x.no === o.batch); if (b) b.status = 'Completed';
    S.fgStock.push({ id: no, product: o.product, batch: o.batch, out: o.id, fqc: o.fqc.no, prodDate: o.date, qty: o.qty, avail: o.qty, drums: o.drums, drumFrom: o.drumFrom, drumTo: o.drumTo, loc: d.loc, rack: d.rack, emp: me().code, at });
    S.fgTx.push({ at, product: o.product, batch: o.batch, type: 'Final Store Receipt', qty: o.qty, ref: no, emp: me().code });
    logAudit('Final Store Entry Confirmed', no, 'FQC Approved', 'In Final Store', `${fN(o.qty)} kg added to finished stock · ${d.loc}/${d.rack}`, o.batch);
    saveStore(); closeModal(); FLASH = id; FS_.tab = 'done';
    toast('Finished stock updated', `${p.name}: ${fN(before)} → ${fN(before + o.qty)} kg`); rerender();
  };
};

/* ---------------- FG Inventory ---------------- */
const FG = { tab: 'batch' };
PAGES.fginventory = {
  render(p) {
    if (p.tab) FG.tab = p.tab;
    const tot = S.fgStock.reduce((s, f) => s + f.avail, 0); const val = S.fgStock.reduce((s, f) => s + f.avail * prod(f.product).rate, 0);
    const mon = periodRange('month').cur; const disp = -S.fgTx.filter(t => t.qty < 0 && inR(t.at, mon)).reduce((s, t) => s + t.qty, 0);
    const stats = `<div class="mini-stats mb stagger">
      <div class="mstat"><div class="l">${ic('package')}Finished goods stock</div><div class="v"><span data-count="${tot}">0</span><small>kg</small></div><div class="s">${S.fgStock.filter(f => f.avail > 0).length} batches in stock</div></div>
      <div class="mstat"><div class="l">${ic('indian-rupee')}Stock value</div><div class="v">${compact(val)}<small>₹</small></div><div class="s">At list price</div></div>
      <div class="mstat"><div class="l">${ic('cylinder')}Drums in store</div><div class="v"><span data-count="${S.fgStock.reduce((s, f) => s + Math.ceil(f.avail / prod(f.product).drum), 0)}">0</span><small>drums</small></div><div class="s">Across ${FG_LOCS.length} locations</div></div>
      <div class="mstat"><div class="l">${ic('truck')}Dispatched this month</div><div class="v"><span data-count="${disp}">0</span><small>kg</small></div><div class="s">Against GST invoices</div></div></div>`;
    const prodCards = `<div class="grid g3 mb">${PRODUCTS.map(x => { const a = fgAvail(x.code); const bs = S.fgStock.filter(f => f.product === x.code && f.avail > 0).length; const mx = Math.max(...PRODUCTS.map(y => fgAvail(y.code)), 1);
      return `<div class="card" style="padding:14px 16px;cursor:pointer" data-act="fgFilter" data-id="${x.name}"><div class="row"><div style="min-width:0"><div style="font-weight:600;font-size:13px">${esc(x.name)}</div><div class="faint mono" style="font-size:11.5px">${x.code} · ${x.dept}</div></div><span style="margin-left:auto;font-family:var(--display);font-weight:700;font-size:18px">${fN(a)}<small style="font-family:var(--font);font-size:11.5px;color:var(--text-3);font-weight:500"> kg</small></span></div><div class="progress" style="margin-top:12px"><i data-w="${a / mx * 100}" style="background:${x.dept === 'Resin' ? SER[0] : SER[2]}"></i></div><div class="faint" style="font-size:11.5px;margin-top:6px">${bs} batch${bs === 1 ? '' : 'es'} · ${Math.ceil(a / x.drum)} drums · HSN ${x.hsn}</div></div>`; }).join('')}</div>`;
    let body;
    if (FG.tab === 'batch') body = dataTable('fgStock', { rows: S.fgStock.slice().reverse(), ph: 'Search product or batch…', rowAct: 'viewOutput', rowKey: r => r.out, text: r => prod(r.product).name + r.product + r.batch + r.loc,
      filters: [{ key: 'p', label: 'Product', get: r => prod(r.product).name }, { key: 'loc', label: 'Location', get: r => r.loc }, { key: 'av', label: 'Availability', get: r => r.avail > 0 ? (r.avail < r.qty ? 'Partially Used' : 'Available') : 'Fully Used', options: ['Available', 'Partially Used', 'Fully Used'] }],
      tools: `<button class="btn sm" data-act="exportMenu" data-id="fgStock">${ic('download')}Export</button>`,
      columns: [{ key: 'product', label: 'Product name', render: r => esc(prod(r.product).name), sortVal: r => prod(r.product).name }, { key: 'code', label: 'Product code', render: r => `<span class="mono">${r.product}</span>` }, { key: 'batch', label: 'Batch no.', render: r => `<span class="mono strong">${r.batch}</span>` }, { key: 'prodDate', label: 'Production date', render: r => fDate(r.prodDate) }, { key: 'qc', label: 'QC status', render: r => badge('FQC Approved', 'QC Approved') }, { key: 'qty', label: 'Approved qty', align: 'r', render: r => fN(r.qty) }, { key: 'avail', label: 'Available qty', align: 'r', render: r => `<span class="strong">${fN(r.avail)}</span>` }, { key: 'drums', label: 'Drum qty', align: 'r', render: r => `${Math.ceil(r.avail / prod(r.product).drum)} / ${r.drums}` }, { key: 'loc', label: 'Storage location' }, { key: 'rack', label: 'Rack no.' }, { key: 'emp', label: 'Final store employee', render: r => esc(emp(r.emp).name) }] });
    else body = dataTable('fgTx', { rows: S.fgTx.slice().reverse(), ph: 'Search movements…', text: r => prod(r.product).name + r.batch + r.ref, filters: [{ key: 't', label: 'Type', get: r => r.type }, { key: 'p', label: 'Product', get: r => prod(r.product).name }],
      columns: [{ key: 'at', label: 'Date & time', render: r => `<div class="cell-2"><span>${fDate(r.at)}</span><small>${fTime(r.at)}</small></div>` }, { key: 'type', label: 'Transaction', render: r => `<span class="tag">${ic(r.qty > 0 ? 'archive' : 'truck')}${r.type}</span>` }, { key: 'product', label: 'Product', render: r => esc(prod(r.product).name) }, { key: 'batch', label: 'Batch', render: r => `<span class="mono">${r.batch}</span>` }, { key: 'qty', label: 'Quantity', align: 'r', render: r => `<span class="strong" style="color:${r.qty < 0 ? 'var(--danger)' : 'var(--success)'}">${r.qty > 0 ? '+' : '−'}${fN(Math.abs(r.qty))}</span>` }, { key: 'ref', label: 'Reference', render: r => `<span class="mono">${r.ref}</span>` }, { key: 'emp', label: 'Employee', render: r => esc(emp(r.emp).name) }] });
    return pageHead('Finished Goods Inventory', 'Product-wise finished stock maintained automatically from Final Store receipts and invoice dispatches.', `<button class="btn primary" data-nav="finalstore">${ic('archive')}Final Store entries</button>`) + stats + prodCards +
      tabs('fgTabs', [['batch', `${ic('layers')}Stock by batch`, S.fgStock.length], ['moves', `${ic('arrow-left-right')}Stock movements`, S.fgTx.length]], FG.tab) + `<div class="card">${body}</div>`;
  },
  mount() { SEG_HANDLERS.fgTabs = v => { FG.tab = v; rerender(); }; },
};
ACT.fgFilter = name => { FG.tab = 'batch'; if (TBL.fgStock) { TBL.fgStock.st.f.p = TBL.fgStock.st.f.p === name ? '' : name; TBL.fgStock.st.page = 1; } rerender(); };
EXPORTS.fgStock = () => ({ name: 'FactoryFlow_finished_goods_stock', title: 'Finished Goods Stock', headers: ['Product', 'Code', 'Batch', 'Production Date', 'QC Status', 'Approved Qty', 'Available Qty', 'Drums', 'Location', 'Rack', 'Store Employee'], rows: tableRows('fgStock').map(f => [prod(f.product).name, f.product, f.batch, fDate(f.prodDate), 'QC Approved', f.qty, f.avail, f.drums, f.loc, f.rack, emp(f.emp).name]) });
