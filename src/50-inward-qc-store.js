/* =========================================================
   Material Inward · Quality Control · Raw Material Store · Material Status
   ========================================================= */
let FLASH = null; // id of a record to highlight after an action
const flashIf = id => FLASH && FLASH === id;
function stepper(steps, idx, bad = -1) {
  return `<div style="display:flex;gap:0;margin:4px 0 18px">${steps.map((s, i) => {
    const done = i < idx || (i === idx && bad < 0 && idx === steps.length - 1); const cur = i === idx; const isBad = i === bad;
    const col = isBad ? 'var(--danger)' : done ? 'var(--success)' : cur ? 'var(--primary)' : 'var(--border-strong)';
    return `<div style="flex:1;min-width:0"><div style="display:flex;align-items:center"><span style="width:22px;height:22px;border-radius:50%;display:grid;place-items:center;flex-shrink:0;border:2px solid ${col};background:${done || isBad ? col : '#fff'};color:#fff">${isBad ? ic('x') : done ? ic('check') : `<span style="width:6px;height:6px;border-radius:50%;background:${cur ? col : 'transparent'}"></span>`}</span>${i < steps.length - 1 ? `<span style="flex:1;height:2px;background:${i < idx ? 'var(--success)' : 'var(--border)'};margin:0 6px"></span>` : ''}</div><div style="font-size:11.5px;margin-top:6px;color:${cur ? 'var(--text)' : 'var(--text-3)'};font-weight:${cur ? 600 : 500};padding-right:6px">${s}</div></div>`;
  }).join('')}</div>`;
}
const inwardStepIdx = s => ({ 'Pending QC': 1, 'Under QC Inspection': 1, 'Hold': 1, 'Rejected': 1, 'QC Approved': 2, 'Store Approved': 3 }[s] ?? 0);

/* ---------------- Material Inward ---------------- */
PAGES.inward = {
  render(p) {
    const T = isoD(today()); const all = S.inwards;
    const todayQ = all.filter(i => dayKey(i.at) === T).reduce((s, i) => s + i.qty, 0);
    const month = all.filter(i => inR(i.at, periodRange('month').cur));
    const stats = `<div class="mini-stats mb stagger">
      <div class="mstat"><div class="l">${ic('truck')}Received today</div><div class="v"><span data-count="${todayQ}">0</span><small>kg</small></div><div class="s">${all.filter(i => dayKey(i.at) === T).length} inward entries</div></div>
      <div class="mstat"><div class="l">${ic('clock-3')}Pending QC approval</div><div class="v"><span data-count="${all.filter(i => i.status === 'Pending QC').length}">0</span><small>entries</small></div><div class="s">${all.filter(i => i.status === 'Under QC Inspection').length} under inspection</div></div>
      <div class="mstat"><div class="l">${ic('calendar')}This month</div><div class="v"><span data-count="${month.reduce((s, i) => s + i.qty, 0)}">0</span><small>kg</small></div><div class="s">${fINR0(month.reduce((s, i) => s + i.total, 0))} purchase value</div></div>
      <div class="mstat"><div class="l">${ic('octagon-x')}Rejected / on hold</div><div class="v"><span data-count="${all.filter(i => ['Rejected', 'Hold'].includes(i.status)).length}">0</span><small>entries</small></div><div class="s">Not available for production</div></div></div>`;
    const tbl = dataTable('inward', {
      rows: all.slice().reverse(), rowAct: 'viewInward', rowKey: r => r.id, ph: 'Search inward, PO, invoice, material…', sort: 'at', flash: r => flashIf(r.id),
      text: r => r.id + r.poNo + r.invNo + mat(r.mat).name + r.mat + r.supplier + emp(r.emp).name,
      filters: [{ key: 'status', label: 'Status', get: r => r.status, options: ['Pending QC', 'Under QC Inspection', 'QC Approved', 'Store Approved', 'Rejected', 'Hold'] }, { key: 'dept', label: 'Department', get: r => r.dept, options: INWARD_DEPTS }, { key: 'sup', label: 'Supplier', get: r => r.supplier }],
      tools: `<button class="btn sm" data-act="exportMenu" data-id="inward">${ic('download')}Export</button>`,
      columns: [
        { key: 'id', label: 'Inward no.', render: r => `<span class="mono strong">${r.id}</span>` },
        { key: 'poNo', label: 'PO no. / date', render: r => `<div class="cell-2"><span class="mono">${r.poNo}</span><small>${fDate(r.poDate)}</small></div>` },
        { key: 'invNo', label: 'Invoice no.', render: r => `<div class="cell-2"><span class="mono">${r.invNo}</span><small>${fDate(r.invDate)}</small></div>` },
        { key: 'mat', label: 'Material', render: r => `<div class="cell-2"><span>${esc(mat(r.mat).name)}</span><small class="mono">${r.mat}</small></div>`, sortVal: r => mat(r.mat).name },
        { key: 'supplier', label: 'Supplier' },
        { key: 'qty', label: 'Quantity', align: 'r', render: r => `<span class="num">${fQ(r.qty)}</span>` },
        { key: 'total', label: 'Amount', align: 'r', render: r => `<span class="num">${fINR0(r.total)}</span>` },
        { key: 'dept', label: 'Department' },
        { key: 'at', label: 'Received', render: r => `<div class="cell-2"><span>${fDate(r.recvDate)}</span><small>${fTime(r.at)} · ${esc(emp(r.emp).name)}</small></div>` },
        { key: 'status', label: 'Status', render: r => badge(r.status) },
      ],
    });
    return pageHead('Material Inward', 'Record every receipt from suppliers. New entries are saved as <b>Pending QC Approval</b> and routed to the QC department automatically.',
      `<button class="btn primary" data-act="newInward">${ic('plus')}Create Material Inward</button>`) + stats + `<div class="card">${tbl}</div>`;
  },
  mount(p) { if (p.open) ACT.viewInward(p.open); if (p.new) ACT.newInward(); setTimeout(() => FLASH = null, 1800); },
};
EXPORTS.inward = () => ({ name: 'FactoryFlow_material_inward', title: 'Material Inward Register', headers: ['Inward No', 'PO No', 'PO Date', 'Invoice No', 'Invoice Date', 'Material Code', 'Material', 'Supplier', 'Qty (kg)', 'Price', 'Total', 'Receiving Date', 'Department', 'Employee', 'Entry Date & Time', 'Status', 'Remarks'],
  rows: tableRows('inward').map(i => [i.id, i.poNo, fDate(i.poDate), i.invNo, fDate(i.invDate), i.mat, mat(i.mat).name, i.supplier, i.qty, i.price, i.total, fDate(i.recvDate), i.dept, emp(i.emp).name, fDT(i.at), i.status, i.remarks]) });

ACT.newInward = () => {
  if (!guard('inward', 'create inward entries')) return;
  const n = new Date(); const peek = `INW/${yymm(n)}/${pad((S.counters.inward[ym(n)] || 0) + 1, 3)}`; const e = me();
  const m = openModal({
    title: 'Create Material Inward', sub: 'Material received from supplier at the plant gate', icon: 'truck', size: 'lg',
    body: `<form class="form-grid" id="inwForm" autocomplete="off">
      <div class="f-section">Document details</div>
      ${fld('Inward number', inp('id', peek, { ro: true, cls: 'mono' }), { span: 3, auto: true })}
      ${fld('PO number', inp('poNo', '', { req: true, ph: 'FF/PO/26-1234', cls: 'mono' }), { span: 3, req: true })}
      ${fld('PO date', inp('poDate', isoD(addDays(n, -7)), { type: 'date', req: true }), { span: 3, req: true })}
      ${fld('Invoice number', inp('invNo', '', { req: true, ph: 'Supplier invoice no.', cls: 'mono' }), { span: 3, req: true })}
      ${fld('Invoice date', inp('invDate', isoD(n), { type: 'date', req: true }), { span: 3, req: true })}
      <div class="f-section">Material & supplier</div>
      ${fld('Material name', sel('mat', S.materials.map(x => [x.code, x.name]), '', { req: true, ph: 'Select material' }), { span: 5, req: true })}
      ${fld('Material code', inp('matCode', '', { ro: true, cls: 'mono', ph: 'auto' }), { span: 3, auto: true })}
      ${fld('Supplier / from', sel('supplier', SUPPLIERS.map(s => s.name), '', { req: true, ph: 'Select supplier' }), { span: 4, req: true })}
      ${fld('Quantity', inp('qty', '', { type: 'number', req: true, min: 1, ph: '0' }), { span: 3, req: true })}
      ${fld('Unit', sel('unit', ['kg'], 'kg'), { span: 2 })}
      ${fld('Price per unit (₹)', inp('price', '', { type: 'number', req: true, min: 0, step: '0.01', ph: '0.00' }), { span: 3, req: true })}
      ${fld('Total amount', inp('total', '', { ro: true, ph: '₹0.00' }), { span: 4, auto: true })}
      <div class="f-section">Receiving</div>
      ${fld('Date of receiving', inp('recvDate', isoD(n), { type: 'date', req: true }), { span: 3, req: true })}
      ${fld('Department', sel('dept', INWARD_DEPTS, '', { req: true, ph: 'Select' }), { span: 3, req: true })}
      ${fld('Employee name', inp('emp', `${e.name} (${e.code})`, { ro: true }), { span: 3, auto: true })}
      ${fld('Entry date & time', inp('at', fDT(nowDT()), { ro: true }), { span: 3, auto: true })}
      ${fld('Remarks', txa('remarks', '', { ph: 'Vehicle no., seal condition, COA received…', rows: 2 }), { span: 12 })}
    </form>`,
    foot: `<span class="note">${ic('info')}On submit the status becomes <b>&nbsp;Pending QC Approval</b></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="inwSave">${ic('send')}Submit to QC</button>`,
  });
  const f = $('#inwForm', m);
  const calc = () => { const q = +f.qty.value || 0, p = +f.price.value || 0; f.total.value = q && p ? fINR(q * p) : ''; };
  f.mat.onchange = () => { const x = mat(f.mat.value); f.matCode.value = f.mat.value || ''; if (f.mat.value) { const s = SUPPLIERS.find(s => s.mats.includes(f.mat.value)); if (s && !f.supplier.value) f.supplier.value = s.name; if (!f.price.value) f.price.value = x.price; if (!f.dept.value) f.dept.value = x.dept; } calc(); };
  f.qty.oninput = calc; f.price.oninput = calc;
  $('#inwSave', m).onclick = () => {
    if (!validate(f)) { toast('Missing mandatory fields', 'Please complete the highlighted fields', 'err'); return; }
    const d = formData(f); if (+d.qty <= 0) { toast('Invalid quantity', 'Quantity must be greater than zero', 'err'); return; }
    const id = nextId('inward', 'INW'); const at = nowDT();
    const rec = { id, poNo: d.poNo, poDate: d.poDate, invNo: d.invNo, invDate: d.invDate, mat: d.mat, supplier: d.supplier, qty: +d.qty, unit: 'kg', price: +d.price, total: +d.qty * +d.price, recvDate: d.recvDate, dept: d.dept, emp: me().code, at, remarks: d.remarks, status: 'Pending QC', qc: null, store: null, history: [{ at, emp: me().code, status: 'Pending QC', note: 'Inward entry created' }] };
    S.inwards.push(rec);
    logAudit('Material Inward Created', id, '—', 'Pending QC', `${mat(d.mat).name} · ${fN(d.qty)} kg from ${d.supplier}`);
    pushNotif('flask-conical', 'amber', 'New material awaiting QC', `${id} · ${mat(d.mat).name} · ${fN(d.qty)} kg`, 'qc');
    saveStore(); closeModal(); FLASH = id;
    toast('Inward entry created', `${id} sent to QC as Pending QC Approval`);
    if (CUR.route === 'inward') rerender(); else go('inward');
  };
};

ACT.viewInward = id => {
  const i = S.inwards.find(x => x.id === id); if (!i) return; const m = mat(i.mat);
  const bad = ['Rejected', 'Hold'].includes(i.status) ? 1 : -1;
  const steps = stepper(['Inward', i.status === 'Rejected' ? 'QC rejected' : i.status === 'Hold' ? 'QC on hold' : 'QC inspection', 'Store verification', 'In stock'], inwardStepIdx(i.status), bad);
  const lot = i.store ? S.lots.find(l => l.lot === i.store.lot) : null;
  let actions = '';
  if (['Pending QC', 'Under QC Inspection'].includes(i.status)) actions = `<button class="btn primary" data-act="inspectQC" data-id="${i.id}">${ic('flask-conical')}Open QC inspection</button>`;
  if (i.status === 'Hold') actions = `<button class="btn" data-act="releaseHold" data-id="${i.id}">${ic('play')}Release for re-inspection</button>`;
  if (i.status === 'QC Approved') actions = `<button class="btn primary" data-act="storeVerify" data-id="${i.id}">${ic('warehouse')}Store verification</button>`;
  openDrawer({
    title: `<span class="mono">${i.id}</span>`, sub: `${esc(m.name)} · ${esc(i.supplier)}`, wide: true,
    head: `<span class="m-ic" style="width:40px;height:40px;border-radius:10px;background:var(--primary-50);color:var(--primary);display:grid;place-items:center;flex-shrink:0">${ic('truck')}</span>`,
    body: `<div class="row" style="margin-bottom:14px">${badge(i.status)}<span class="faint" style="font-size:12px">Created ${fDT(i.at)} by ${esc(emp(i.emp).name)}</span></div>${steps}
      <div class="sec-t">Inward details</div>${kv([['PO number', `<span class="mono">${i.poNo}</span>`], ['PO date', fDate(i.poDate)], ['Invoice number', `<span class="mono">${i.invNo}</span>`], ['Invoice date', fDate(i.invDate)], ['Material', esc(m.name)], ['Material code', `<span class="mono">${i.mat}</span>`], ['Quantity', fQ(i.qty)], ['Price / total', `${fINR(i.price)} · ${fINR(i.total)}`], ['Date of receiving', fDate(i.recvDate)], ['Department', i.dept], ['Employee', esc(emp(i.emp).name)], ['Remarks', esc(i.remarks || '—')]])}
      ${i.qc ? `<div class="sec-t">QC inspection · ${badge(i.qc.decision)}</div><table class="ltbl"><thead><tr><th>Test</th><th>Specification</th><th>Required</th><th>Actual</th><th>Result</th></tr></thead><tbody>${i.qc.tests.map(t => `<tr><td>${esc(t.name)}</td><td class="muted">${esc(t.spec)}</td><td>${esc(t.req)}</td><td class="strong">${esc(t.act)}</td><td>${badge(t.result)}</td></tr>`).join('')}</tbody></table>
      <div class="mt">${kv([['QC employee', esc(emp(i.qc.emp).name)], ['Inspected on', fDT(i.qc.at)], ['Approved quantity', i.qc.approvedQty ? fQ(i.qc.approvedQty) : '—'], ['Batch / lot no.', i.qc.lot ? `<span class="mono">${i.qc.lot}</span>` : '—'], ['QC remarks', esc(i.qc.remarks)]])}</div>` : ''}
      ${i.store ? `<div class="sec-t">Store verification</div>${kv([['Received quantity', fQ(i.store.recvQty)], ['Lot number', `<span class="mono">${i.store.lot}</span>`], ['Storage location', i.store.loc], ['Rack', i.store.rack], ['Physical verification', i.store.verified ? badge('Verified') : badge('Not verified')], ['Store employee', esc(emp(i.store.emp).name)], ['Confirmed on', fDT(i.store.at)], ['Current lot balance', lot ? `${fQ(lot.bal)} · ${badge(lotStatus(lot))}` : '—']])}` : ''}
      <div class="sec-t">Activity history</div><div class="timeline">${i.history.slice().reverse().map(h => `<div class="tl ${/Reject/.test(h.status) ? 'red' : /Hold|Pending/.test(h.status) ? 'amber' : /Under/.test(h.status) ? 'blue' : 'green'}"><span class="tdot"></span><div class="t1">${esc(h.status)}</div><div class="t2">${fDT(h.at)} · ${esc(emp(h.emp).name)} (${esc(emp(h.emp).dept)})</div>${h.note ? `<div class="t3">${esc(h.note)}</div>` : ''}</div>`).join('')}</div>`,
    foot: `<button class="btn" data-act="printInward" data-id="${i.id}">${ic('printer')}Print</button>${actions}`,
  });
};
ACT.printInward = id => { const i = S.inwards.find(x => x.id === id); printHTML(`<div class="pr-h"><div><h1>Material Inward Slip — ${i.id}</h1><p>${esc(mat(i.mat).name)} · ${esc(i.supplier)}</p></div><p>${badge(i.status)}</p></div>${kv([['PO number', i.poNo], ['PO date', fDate(i.poDate)], ['Invoice number', i.invNo], ['Invoice date', fDate(i.invDate)], ['Material', mat(i.mat).name + ' (' + i.mat + ')'], ['Quantity', fQ(i.qty)], ['Price', fINR(i.price)], ['Total amount', fINR(i.total)], ['Date of receiving', fDate(i.recvDate)], ['Department', i.dept], ['Employee', emp(i.emp).name], ['Entry date & time', fDT(i.at)]])}<p style="margin-top:40px;font-size:11px;color:#888">FactoryFlow ERP · demonstration data</p>`, i.id); };

/* ---------------- Quality Control ---------------- */
const QC = { tab: 'pending' };
PAGES.qc = {
  render(p) {
    if (p.tab) QC.tab = p.tab;
    const pend = S.inwards.filter(i => ['Pending QC', 'Under QC Inspection'].includes(i.status));
    const hold = S.inwards.filter(i => i.status === 'Hold');
    const hist = S.inwards.filter(i => i.qc && ['QC Approved', 'Store Approved', 'Rejected'].includes(i.status));
    const mon = hist.filter(i => inR(i.qc.at, periodRange('month').cur)); const rej = mon.filter(i => i.qc.decision === 'Rejected').length;
    const stats = `<div class="mini-stats mb stagger">
      <div class="mstat"><div class="l">${ic('inbox')}Awaiting inspection</div><div class="v"><span data-count="${pend.filter(i => i.status === 'Pending QC').length}">0</span><small>entries</small></div><div class="s">${fQ(pend.reduce((s, i) => s + i.qty, 0))} in queue</div></div>
      <div class="mstat"><div class="l">${ic('microscope')}Under inspection</div><div class="v"><span data-count="${pend.filter(i => i.status === 'Under QC Inspection').length}">0</span><small>entries</small></div><div class="s">Samples in lab</div></div>
      <div class="mstat"><div class="l">${ic('circle-pause')}On hold</div><div class="v"><span data-count="${hold.length}">0</span><small>entries</small></div><div class="s">Unavailable until released</div></div>
      <div class="mstat"><div class="l">${ic('percent')}Rejection rate (month)</div><div class="v"><span data-count="${mon.length ? (rej / mon.length * 100) : 0}" data-dec="1">0</span><small>%</small></div><div class="s">${rej} of ${mon.length} inspections</div></div></div>`;
    const common = [
      { key: 'id', label: 'Inward no.', render: r => `<span class="mono strong">${r.id}</span>` },
      { key: 'poNo', label: 'PO no.', render: r => `<span class="mono">${r.poNo}</span>` },
      { key: 'invNo', label: 'Invoice no.', render: r => `<span class="mono">${r.invNo}</span>` },
      { key: 'supplier', label: 'Supplier' },
      { key: 'mat', label: 'Material', render: r => `<div class="cell-2"><span>${esc(mat(r.mat).name)}</span><small class="mono">${r.mat}</small></div>` },
      { key: 'qty', label: 'Quantity', align: 'r', render: r => fQ(r.qty) },
    ];
    let body = '';
    if (QC.tab === 'pending') body = dataTable('qcPend', { rows: pend.slice().reverse(), ph: 'Search pending inspections…', flash: r => flashIf(r.id), text: r => r.id + r.poNo + r.invNo + r.supplier + mat(r.mat).name, filters: [{ key: 'st', label: 'QC status', get: r => r.status }, { key: 'dept', label: 'Department', get: r => r.dept }], emptyIcon: 'circle-check', emptyTitle: 'Inspection queue is clear', emptyText: 'New inward entries appear here automatically.',
      columns: [...common, { key: 'recvDate', label: 'Receiving date', render: r => fDate(r.recvDate) }, { key: 'dept', label: 'Department' }, { key: 'emp', label: 'Inward employee', render: r => esc(emp(r.emp).name) }, { key: 'status', label: 'QC status', render: r => badge(r.status) },
        { key: '', label: '', sortable: false, align: 'r', render: r => `<div class="row-actions">${r.status === 'Pending QC' ? `<button class="btn xs" data-act="startQC" data-id="${r.id}">${ic('play')}Start</button>` : ''}<button class="btn xs ${r.status === 'Under QC Inspection' ? 'primary' : ''}" data-act="inspectQC" data-id="${r.id}">${ic('clipboard-check')}Inspect</button></div>` }] });
    else if (QC.tab === 'hold') body = dataTable('qcHold', { rows: hold.slice().reverse(), ph: 'Search held materials…', emptyIcon: 'circle-check', emptyTitle: 'No material on hold',
      columns: [...common, { key: 'qcEmp', label: 'Held by', render: r => esc(emp(r.qc.emp).name) }, { key: 'qcAt', label: 'Held on', render: r => fDT(r.qc.at) }, { key: 'rem', label: 'Reason', render: r => `<span class="muted" style="white-space:normal;display:block;max-width:260px">${esc(r.qc.remarks)}</span>` }, { key: 'status', label: 'Status', render: r => badge(r.status) },
        { key: '', label: '', sortable: false, align: 'r', render: r => `<div class="row-actions"><button class="btn xs" data-act="releaseHold" data-id="${r.id}">${ic('play')}Release</button><button class="btn xs danger" data-act="rejectHold" data-id="${r.id}">${ic('x')}Reject</button></div>` }] });
    else body = dataTable('qcHist', { rows: hist.slice().sort((a, b) => pd(b.qc.at) - pd(a.qc.at)), rowAct: 'viewInward', rowKey: r => r.id, ph: 'Search inspection history…', filters: [{ key: 'dec', label: 'Decision', get: r => r.qc.decision }, { key: 'qe', label: 'QC employee', get: r => emp(r.qc.emp).name }],
      columns: [...common, { key: 'qcAt', label: 'Inspected', render: r => `<div class="cell-2"><span>${fDate(r.qc.at)}</span><small>${fTime(r.qc.at)}</small></div>`, sortVal: r => r.qc.at }, { key: 'qcEmp', label: 'QC employee', render: r => esc(emp(r.qc.emp).name) }, { key: 'lot', label: 'Lot no.', render: r => r.qc.lot ? `<span class="mono">${r.qc.lot}</span>` : '<span class="faint">—</span>' }, { key: 'tests', label: 'Tests', render: r => `${r.qc.tests.filter(t => t.result === 'Pass').length}/${r.qc.tests.length} pass` }, { key: 'dec', label: 'Decision', render: r => badge(r.qc.decision) }] });
    return pageHead('Quality Control', 'Inspect incoming material against specification. Only <b>approved</b> material moves to the Store; rejected or held material can never be used in production.',
      `<button class="btn" data-act="exportMenu" data-id="qc">${ic('download')}Export</button>`) + stats +
      tabs('qcTabs', [['pending', `${ic('inbox')}Pending inspection`, pend.length], ['hold', `${ic('circle-pause')}On hold`, hold.length], ['history', `${ic('history')}Inspection history`, hist.length]], QC.tab) + `<div class="card">${body}</div>`;
  },
  mount(p) { SEG_HANDLERS.qcTabs = v => { QC.tab = v; rerender(); }; if (p.open) { const i = S.inwards.find(x => x.id === p.open); if (i && ['Pending QC', 'Under QC Inspection'].includes(i.status)) ACT.inspectQC(p.open); else if (i) ACT.viewInward(p.open); } setTimeout(() => FLASH = null, 1800); },
};
EXPORTS.qc = () => { const rows = S.inwards.filter(i => i.qc); return { name: 'FactoryFlow_QC_inspections', title: 'QC Inspection Register', headers: ['Inward No', 'Material', 'Supplier', 'Qty', 'QC Employee', 'Inspection Date', 'Time', 'Decision', 'Approved Qty', 'Lot', 'Remarks'], rows: rows.map(i => [i.id, mat(i.mat).name, i.supplier, i.qty, emp(i.qc.emp).name, fDate(i.qc.at), fTime(i.qc.at), i.qc.decision, i.qc.approvedQty, i.qc.lot || '', i.qc.remarks]) }; };

ACT.startQC = id => {
  if (!guard('qc', 'start QC inspection')) return; const i = S.inwards.find(x => x.id === id);
  i.status = 'Under QC Inspection'; i.history.push({ at: nowDT(), emp: me().code, status: 'Under QC Inspection', note: 'Sample drawn for testing' });
  logAudit('QC Inspection Started', id, 'Pending QC', 'Under QC Inspection', 'Sample drawn'); saveStore(); FLASH = id; toast('Inspection started', `${id} is now Under QC Inspection`, 'info'); rerender();
};
function evalSpec(spec, act) {
  const a = parseFloat(String(act).replace(/[^\d.\-]/g, '')); const s = String(spec);
  if (!String(act).trim()) return '';
  if (/conform|clear|homogeneous|as per/i.test(s) && isNaN(a)) return /conform|ok|pass|yes|clear/i.test(act) ? 'Pass' : 'Fail';
  const nums = (s.match(/[\d.]+/g) || []).map(Number);
  if (isNaN(a)) return '';
  if (/≥|>=|min/i.test(s)) return a >= nums[0] ? 'Pass' : 'Fail';
  if (/≤|<=|max/i.test(s)) return a <= nums[0] ? 'Pass' : 'Fail';
  if (nums.length >= 2) return a >= nums[0] && a <= nums[1] ? 'Pass' : 'Fail';
  return 'Pass';
}
function testRow(t = {}, i = 0, hasReq = true) {
  return `<tr class="row-in"><td class="idx">${i + 1}</td><td><input class="inp" data-t="name" value="${esc(t.name || '')}" placeholder="Test name"></td><td><input class="inp" data-t="spec" value="${esc(t.spec || '')}" placeholder="Specification"></td>${hasReq ? `<td style="width:110px"><input class="inp" data-t="req" value="${esc(t.req || '')}" placeholder="Required"></td>` : ''}<td style="width:120px"><input class="inp" data-t="act" value="${esc(t.act || '')}" placeholder="Actual"></td><td style="width:110px"><select class="inp" data-t="result"><option value="">—</option><option ${t.result === 'Pass' ? 'selected' : ''}>Pass</option><option ${t.result === 'Fail' ? 'selected' : ''}>Fail</option></select></td><td style="width:40px"><button class="btn ghost sm icon" data-rm aria-label="Remove">${ic('trash-2')}</button></td></tr>`;
}
function bindTestTable(m, hasReq = true) {
  const tb = $('#tTests', m);
  const renum = () => $$('tr', tb).forEach((tr, k) => tr.querySelector('.idx').textContent = k + 1);
  tb.addEventListener('input', e => { const tr = e.target.closest('tr'); if (e.target.dataset.t === 'act') { const r = evalSpec(tr.querySelector('[data-t=spec]').value, e.target.value); if (r) tr.querySelector('[data-t=result]').value = r; } });
  tb.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { if ($$('tr', tb).length <= 1) { toast('At least one test is required', '', 'warn'); return; } b.closest('tr').remove(); renum(); } });
  $('#addTest', m).onclick = () => { tb.insertAdjacentHTML('beforeend', testRow({}, $$('tr', tb).length, hasReq)); icons(tb); };
  return () => $$('tr', tb).map(tr => Object.fromEntries($$('[data-t]', tr).map(x => [x.dataset.t, x.value.trim()]))).filter(t => t.name);
}
ACT.inspectQC = id => {
  if (!guard('qc', 'record QC inspections')) return;
  const i = S.inwards.find(x => x.id === id); const mm = mat(i.mat); const tests = (QC_TESTS[mm.cat] || QC_TESTS.default).map(([name, spec, req]) => ({ name, spec, req, act: '', result: '' }));
  const e = me(); const n = new Date();
  const m = openModal({
    title: `QC Inspection — <span class="mono">${i.id}</span>`, sub: `${esc(mm.name)} · ${fQ(i.qty)} from ${esc(i.supplier)}`, icon: 'flask-conical', size: 'xl',
    body: `${kv([['PO / invoice', `<span class="mono">${i.poNo}</span> · <span class="mono">${i.invNo}</span>`], ['Material', `${esc(mm.name)} <span class="mono faint">${i.mat}</span>`], ['Receiving date', fDate(i.recvDate)], ['Department', i.dept], ['Inward employee', esc(emp(i.emp).name)], ['Current status', badge(i.status)]], 'c3')}
      <div class="sec-t" style="margin-top:20px">Inspection / test results <span class="faint" style="text-transform:none;letter-spacing:0;font-weight:400">— result is evaluated automatically from the specification</span></div>
      <table class="ltbl"><thead><tr><th>#</th><th>Inspection / test name</th><th>Specification</th><th>Required value</th><th>Actual value</th><th>Test result</th><th></th></tr></thead><tbody id="tTests">${tests.map((t, k) => testRow(t, k)).join('')}</tbody></table>
      <button class="btn sm mt" id="addTest" type="button">${ic('plus')}Add test</button>
      <form class="form-grid mt2" id="qcForm">
        ${fld('Approved quantity (kg)', inp('aq', i.qty, { type: 'number', min: 0, max: i.qty }), { span: 3, hint: `Received ${fQ(i.qty)}` })}
        ${fld('QC employee', inp('qe', `${e.name} (${e.code})`, { ro: true }), { span: 3, auto: true })}
        ${fld('Inspection date', inp('qd', isoD(n), { type: 'date' }), { span: 3 })}
        ${fld('Inspection time', inp('qt', fTime(nowDT()), { type: 'time' }), { span: 3 })}
        ${fld('QC remarks', txa('qr', '', { ph: 'Observations, deviations, COA comparison…', rows: 2 }), { span: 12, id: 'qrWrap', err: 'Remarks are required to reject or hold material' })}
      </form>
      <div class="callout info mt">${ic('git-branch')}<div><b>Approve</b> → material moves to Store verification &nbsp;·&nbsp; <b>Reject</b> → Rejected / Return, never available to production &nbsp;·&nbsp; <b>Hold</b> → unavailable until QC releases it</div></div>`,
    foot: `<span class="note">${ic('user-check')}Recorded as ${esc(e.name)} · ${esc(role())}</span><button class="btn warn" id="qcHold">${ic('circle-pause')}Hold</button><button class="btn danger" id="qcRej">${ic('x')}Reject</button><button class="btn success" id="qcApp">${ic('check')}Approve</button>`,
  });
  const getTests = bindTestTable(m);
  const decide = decision => {
    const t = getTests(); const f = $('#qcForm', m); const rem = f.qr.value.trim();
    if (!t.length) { toast('Add at least one test result', '', 'err'); return; }
    if (t.some(x => !x.act || !x.result)) { toast('Incomplete test results', 'Enter the actual value and result for every test', 'err'); return; }
    if (decision === 'QC Approved' && t.some(x => x.result === 'Fail')) { toast('Cannot approve', `${t.filter(x => x.result === 'Fail').length} test(s) failed specification — Reject or Hold the material`, 'err'); return; }
    if (decision !== 'QC Approved' && !rem) { $('#qrWrap', m).classList.add('has-err'); f.qr.classList.add('err'); f.qr.focus(); return; }
    const aq = decision === 'QC Approved' ? Math.min(+f.aq.value || 0, i.qty) : 0;
    if (decision === 'QC Approved' && aq <= 0) { toast('Approved quantity must be greater than zero', '', 'err'); return; }
    const at = `${f.qd.value}T${f.qt.value || fTime(nowDT())}`;
    const lot = decision === 'QC Approved' ? `LOT-${yymm(at)}${pad(pd(at).getDate())}-${pad(((S.counters.lot[ym(at)] = (S.counters.lot[ym(at)] || 0) + 1)))}` : null;
    const prev = i.status;
    i.qc = { tests: t, remarks: rem || 'All parameters within specification.', emp: me().code, at, decision, approvedQty: aq, lot };
    i.status = decision; i.history.push({ at: nowDT(), emp: me().code, status: decision, note: i.qc.remarks });
    if (decision === 'QC Approved') {
      S.stockTx.push({ id: 'TX' + Date.now(), at: nowDT(), mat: i.mat, lot, type: 'Inward', qty: i.qty, ref: i.id, emp: i.emp, affects: false });
      S.stockTx.push({ id: 'TX' + Date.now() + 1, at: nowDT(), mat: i.mat, lot, type: 'QC Approval', qty: aq, ref: i.id, emp: me().code, affects: false });
      pushNotif('warehouse', 'blue', 'QC approved — store verification due', `${i.id} · ${mat(i.mat).name} · lot ${lot}`, 'store');
    } else pushNotif(decision === 'Rejected' ? 'octagon-x' : 'circle-pause', decision === 'Rejected' ? 'red' : 'gray', `Material ${decision === 'Rejected' ? 'rejected' : 'put on hold'} by QC`, `${i.id} · ${mat(i.mat).name}`, 'qc');
    logAudit(decision === 'QC Approved' ? 'QC Approved' : decision === 'Rejected' ? 'QC Rejected' : 'QC Hold', i.id, prev, decision, i.qc.remarks, lot || '');
    saveStore(); closeModal(); FLASH = id;
    toast(decision === 'QC Approved' ? 'Material approved' : decision === 'Rejected' ? 'Material rejected' : 'Material on hold', decision === 'QC Approved' ? `Lot ${lot} · ${fN(aq)} kg moved to Store verification` : decision === 'Rejected' ? 'Marked Rejected / Return — blocked from production' : 'Unavailable until QC releases it', decision === 'QC Approved' ? 'ok' : 'warn');
    rerender();
  };
  $('#qcApp', m).onclick = () => decide('QC Approved'); $('#qcRej', m).onclick = () => decide('Rejected'); $('#qcHold', m).onclick = () => decide('Hold');
};
ACT.releaseHold = id => {
  if (!guard('qc', 'release held material')) return; const i = S.inwards.find(x => x.id === id);
  confirmBox({ title: 'Release material from hold?', icon: 'play', text: `<b>${i.id}</b> · ${esc(mat(i.mat).name)} will return to the inspection queue as <b>Under QC Inspection</b>. It stays unavailable to the store until approved.`, ok: 'Release for re-inspection', onOk: () => {
    i.status = 'Under QC Inspection'; i.history.push({ at: nowDT(), emp: me().code, status: 'Under QC Inspection', note: 'Released from hold for re-inspection' });
    logAudit('QC Hold Released', id, 'Hold', 'Under QC Inspection', 'Released for re-inspection'); saveStore(); closeDrawer(); QC.tab = 'pending'; FLASH = id; toast('Released from hold', `${id} returned to the inspection queue`, 'info'); if (CUR.route === 'qc') rerender(); else go('qc');
  } });
};
ACT.rejectHold = id => {
  if (!guard('qc', 'reject material')) return; const i = S.inwards.find(x => x.id === id);
  confirmBox({ title: 'Reject held material?', icon: 'octagon-x', tone: 'danger-solid', text: `<b>${i.id}</b> will be marked <b>Rejected / Return</b> and can never be issued to production.`, ok: 'Reject material', onOk: () => {
    i.status = 'Rejected'; i.qc.decision = 'Rejected'; i.history.push({ at: nowDT(), emp: me().code, status: 'Rejected', note: 'Rejected after hold — return to supplier' });
    logAudit('QC Rejected', id, 'Hold', 'Rejected', 'Rejected after hold'); saveStore(); toast('Material rejected', `${id} marked for return`, 'warn'); rerender();
  } });
};

/* ---------------- Raw Material Store ---------------- */
const ST = { tab: 'await' };
PAGES.store = {
  render(p) {
    if (p.tab) ST.tab = p.tab;
    const awaiting = S.inwards.filter(i => i.status === 'QC Approved');
    const verified = S.inwards.filter(i => i.status === 'Store Approved');
    const blocked = S.inwards.filter(i => ['Pending QC', 'Under QC Inspection', 'Hold', 'Rejected'].includes(i.status));
    const T = isoD(today());
    const stats = `<div class="mini-stats mb stagger">
      <div class="mstat"><div class="l">${ic('clipboard-list')}Awaiting verification</div><div class="v"><span data-count="${awaiting.length}">0</span><small>lots</small></div><div class="s">${fQ(awaiting.reduce((s, i) => s + i.qc.approvedQty, 0))} QC approved</div></div>
      <div class="mstat"><div class="l">${ic('circle-check')}Verified today</div><div class="v"><span data-count="${verified.filter(i => dayKey(i.store.at) === T).reduce((s, i) => s + i.store.recvQty, 0)}">0</span><small>kg</small></div><div class="s">${verified.filter(i => dayKey(i.store.at) === T).length} receipts</div></div>
      <div class="mstat"><div class="l">${ic('boxes')}Lots in store</div><div class="v"><span data-count="${S.lots.filter(l => l.bal > 0).length}">0</span><small>lots</small></div><div class="s">${fQ(S.lots.reduce((s, l) => s + l.bal, 0))} on hand</div></div>
      <div class="mstat"><div class="l">${ic('lock')}Blocked by QC</div><div class="v"><span data-count="${blocked.length}">0</span><small>entries</small></div><div class="s">Not visible for verification</div></div></div>`;
    let body;
    const base = [
      { key: 'id', label: 'Inward no.', render: r => `<span class="mono strong">${r.id}</span>` },
      { key: 'poNo', label: 'PO no.', render: r => `<span class="mono">${r.poNo}</span>` },
      { key: 'invNo', label: 'Invoice no.', render: r => `<span class="mono">${r.invNo}</span>` },
      { key: 'mat', label: 'Material', render: r => `<div class="cell-2"><span>${esc(mat(r.mat).name)}</span><small class="mono">${r.mat}</small></div>` },
      { key: 'supplier', label: 'Supplier' },
    ];
    if (ST.tab === 'await') body = dataTable('stAwait', { rows: awaiting.slice().reverse(), ph: 'Search approved materials…', flash: r => flashIf(r.id), emptyIcon: 'circle-check', emptyTitle: 'Nothing awaiting verification', emptyText: 'QC-approved material appears here automatically.',
      columns: [...base, { key: 'qs', label: 'QC status', render: r => badge('QC Approved') }, { key: 'aq', label: 'QC approved qty', align: 'r', render: r => fQ(r.qc.approvedQty) }, { key: 'lot', label: 'Batch / lot no.', render: r => `<span class="mono">${r.qc.lot}</span>` }, { key: 'qe', label: 'QC employee', render: r => esc(emp(r.qc.emp).name) }, { key: 'qa', label: 'QC approval date', render: r => `<div class="cell-2"><span>${fDate(r.qc.at)}</span><small>${fTime(r.qc.at)}</small></div>` },
        { key: '', label: '', sortable: false, align: 'r', render: r => `<button class="btn xs primary" data-act="storeVerify" data-id="${r.id}">${ic('clipboard-check')}Verify & stock</button>` }] });
    else if (ST.tab === 'done') body = dataTable('stDone', { rows: verified.slice().sort((a, b) => pd(b.store.at) - pd(a.store.at)), rowAct: 'viewInward', rowKey: r => r.id, ph: 'Search receipts…', flash: r => flashIf(r.id), filters: [{ key: 'loc', label: 'Location', get: r => r.store.loc }],
      columns: [...base, { key: 'rq', label: 'Received qty', align: 'r', render: r => fQ(r.store.recvQty) }, { key: 'lot', label: 'Lot no.', render: r => `<span class="mono">${r.store.lot}</span>` }, { key: 'loc', label: 'Location / rack', render: r => `<div class="cell-2"><span>${r.store.loc}</span><small>Rack ${r.store.rack}</small></div>` }, { key: 'se', label: 'Store employee', render: r => esc(emp(r.store.emp).name) }, { key: 'sa', label: 'Confirmed', render: r => `<div class="cell-2"><span>${fDate(r.store.at)}</span><small>${fTime(r.store.at)}</small></div>`, sortVal: r => r.store.at }, { key: 'st', label: 'Status', render: r => badge('Store Approved') }] });
    else body = `<div class="callout warn" style="margin:14px 14px 0">${ic('lock')}<div><b>Rule — QC approval required.</b> These entries are not yet approved by QC, so the Store cannot verify or stock them. Try the Verify button to see the rule enforced.</div></div>` + dataTable('stBlocked', { rows: blocked.slice().reverse(), ph: 'Search…',
      columns: [...base, { key: 'qty', label: 'Quantity', align: 'r', render: r => fQ(r.qty) }, { key: 'status', label: 'QC status', render: r => badge(r.status) }, { key: '', label: '', sortable: false, align: 'r', render: r => `<button class="btn xs" data-act="storeVerify" data-id="${r.id}">${ic('lock')}Verify</button>` }] });
    return pageHead('Raw Material Store', 'Only QC-approved material is visible for store verification. On confirmation the quantity is <b>automatically added</b> to available stock.',
      `<button class="btn" data-nav="inventory">${ic('boxes')}Stock register</button><button class="btn" data-nav="usage">${ic('calendar-range')}Date-wise usage</button>`) + stats +
      tabs('stTabs', [['await', `${ic('clipboard-list')}Awaiting verification`, awaiting.length], ['done', `${ic('circle-check')}Verified receipts`, verified.length], ['blocked', `${ic('lock')}Blocked by QC`, blocked.length]], ST.tab) + `<div class="card">${body}</div>`;
  },
  mount(p) { SEG_HANDLERS.stTabs = v => { ST.tab = v; rerender(); }; if (p.open) { const i = S.inwards.find(x => x.id === p.open); if (i && i.status === 'QC Approved') ACT.storeVerify(p.open); } setTimeout(() => FLASH = null, 1800); },
};
ACT.storeVerify = id => {
  const i = S.inwards.find(x => x.id === id);
  if (i.status !== 'QC Approved') { toast('Blocked by business rule', `Material cannot be transferred to Store without QC approval. ${i.id} is "${i.status}".`, 'err'); return; }
  if (!guard('store', 'confirm store receipts')) return;
  const mm = mat(i.mat); const e = me(); const before = matBalance(i.mat);
  const m = openModal({
    title: `Store Verification — <span class="mono">${i.id}</span>`, sub: `${esc(mm.name)} · QC approved ${fQ(i.qc.approvedQty)}`, icon: 'warehouse', size: 'lg',
    body: `${kv([['Supplier', esc(i.supplier)], ['PO / invoice', `<span class="mono">${i.poNo}</span> · <span class="mono">${i.invNo}</span>`], ['QC status', badge('QC Approved')], ['QC employee', esc(emp(i.qc.emp).name)], ['QC approval date', fDT(i.qc.at)], ['Current stock', fQ(before)]], 'c3')}
    <form class="form-grid mt2" id="svForm">
      ${fld('Received quantity (kg)', inp('rq', i.qc.approvedQty, { type: 'number', req: true, min: 1, max: i.qc.approvedQty }), { span: 4, req: true, hint: `Max ${fQ(i.qc.approvedQty)} (QC approved)` })}
      ${fld('Batch / lot number', inp('lot', i.qc.lot, { req: true, cls: 'mono' }), { span: 4, req: true })}
      ${fld('Storage location', sel('loc', STORE_LOCS, mm.loc, { req: true }), { span: 4, req: true })}
      ${fld('Rack number', inp('rack', mm.rack + '-' + (1 + (S.lots.length % 6)), { req: true }), { span: 4, req: true })}
      ${fld('Store employee', inp('se', `${e.name} (${e.code})`, { ro: true }), { span: 4, auto: true })}
      ${fld('Date & time', inp('dt', fDT(nowDT()), { ro: true }), { span: 4, auto: true })}
      ${fld('Store remarks', txa('sr', '', { ph: 'Drum count, condition, labelling…', rows: 2 }), { span: 12 })}
      <div class="fg s12"><label class="check"><input type="checkbox" name="pv" data-req="1"> Physical verification completed — quantity, seal and labels checked against the inward slip</label><span class="f-err">Physical verification must be confirmed</span></div>
    </form>
    <div class="summary-bar mt" id="svSum"></div>`,
    foot: `<button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="svOk">${ic('check')}Confirm / OK — add to stock</button>`,
  });
  const f = $('#svForm', m);
  const upd = () => { const q = Math.min(+f.rq.value || 0, i.qc.approvedQty); $('#svSum', m).innerHTML = `<div><div class="l">Stock before</div><div class="v">${fN(before)} kg</div></div><div><div class="l">Receipt</div><div class="v" style="color:var(--success)">+${fN(q)} kg</div></div><div><div class="l">Stock after confirmation</div><div class="v">${fN(before + q)} kg</div></div>`; };
  f.rq.oninput = upd; upd();
  $('#svOk', m).onclick = () => {
    if (!validate(f)) { toast('Complete store verification', 'All mandatory fields and physical verification are required', 'err'); return; }
    const d = formData(f); const q = +d.rq;
    if (q <= 0 || q > i.qc.approvedQty) { toast('Invalid received quantity', `Must be between 1 and ${fN(i.qc.approvedQty)} kg`, 'err'); return; }
    const at = nowDT();
    S.lots.push({ lot: d.lot, mat: i.mat, inward: i.id, qty: q, bal: q, loc: d.loc, rack: d.rack, recvAt: at, qcEmp: i.qc.emp, qcAt: i.qc.at, storeEmp: me().code, supplier: i.supplier });
    S.stockTx.push({ id: 'TX' + Date.now(), at, mat: i.mat, lot: d.lot, type: 'Store Receipt', qty: q, ref: i.id, emp: me().code, affects: true });
    i.store = { recvQty: q, lot: d.lot, loc: d.loc, rack: d.rack, verified: true, remarks: d.sr, emp: me().code, at };
    i.status = 'Store Approved'; i.history.push({ at, emp: me().code, status: 'Store Approved', note: `Verified & stocked at ${d.loc} / ${d.rack}${q < i.qc.approvedQty ? ` · short by ${fN(i.qc.approvedQty - q)} kg` : ''}` });
    logAudit('Store Verification Confirmed', i.id, 'QC Approved', 'Store Approved', `${fN(q)} kg added to stock · ${d.loc}/${d.rack}`, d.lot);
    saveStore(); closeModal(); FLASH = i.id; ST.tab = 'done';
    toast('Stock updated automatically', `${mm.name}: ${fN(before)} → ${fN(before + q)} kg`);
    rerender();
  };
};

/* ---------------- Material Status ---------------- */
const STATUS_DEF = [
  ['Pending QC', 'Inward entry created; waiting for QC to draw a sample.', 'inward'],
  ['Under QC Inspection', 'Sample in the lab; tests being recorded.', 'inward'],
  ['QC Approved', 'Passed QC; waiting for physical store verification.', 'inward'],
  ['Store Approved', 'Verified by store and added to stock.', 'inward'],
  ['Available', 'Store lot with its full quantity available to production.', 'lot'],
  ['Partially Used', 'Part of the lot has been issued to production batches.', 'lot'],
  ['Fully Used', 'Entire lot consumed; balance is zero.', 'lot'],
  ['Rejected', 'Failed QC; marked for return. Never available to production.', 'inward'],
  ['Hold', 'Held by QC; unavailable until released.', 'inward'],
];
const MS = { f: '' };
PAGES.status = {
  render() {
    const cnt = s => { const d = STATUS_DEF.find(x => x[0] === s); return d[2] === 'lot' ? S.lots.filter(l => lotStatus(l) === s).length : S.inwards.filter(i => i.status === s).length; };
    const rows = [
      ...S.inwards.filter(i => i.status !== 'Store Approved').map(i => ({ ref: i.id, kind: 'Inward', mat: i.mat, sup: i.supplier, qty: i.qty, bal: null, st: i.status, st2: '', at: i.history[i.history.length - 1].at })),
      ...S.lots.map(l => ({ ref: l.lot, kind: l.opening ? 'Opening lot' : 'Store lot', inward: l.inward, mat: l.mat, sup: l.supplier || '—', qty: l.qty, bal: l.bal, st: 'Store Approved', st2: lotStatus(l), at: l.recvAt })),
    ];
    const filtered = MS.f ? rows.filter(r => r.st === MS.f || r.st2 === MS.f) : rows;
    const cards = `<div class="status-cards stagger">${STATUS_DEF.map(([s, d]) => `<div class="st-card ${MS.f === s ? 'on' : ''}" data-act="msFilter" data-id="${s}"><div style="min-width:0">${badge(s)}<p>${d}</p></div><div class="n">${cnt(s)}</div></div>`).join('')}</div>`;
    const tbl = dataTable('mstatus', { rows: filtered.sort((a, b) => pd(b.at) - pd(a.at)), ph: 'Search lot, inward or material…', text: r => r.ref + mat(r.mat).name + r.sup, rowAct: 'msOpen', rowKey: r => r.inward || r.ref,
      filters: [{ key: 'mat', label: 'Material', get: r => mat(r.mat).name }],
      columns: [{ key: 'ref', label: 'Inward / lot', render: r => `<div class="cell-2"><span class="mono strong">${r.ref}</span><small>${r.kind}</small></div>` }, { key: 'mat', label: 'Material', render: r => esc(mat(r.mat).name) }, { key: 'sup', label: 'Supplier' }, { key: 'qty', label: 'Quantity', align: 'r', render: r => fQ(r.qty) }, { key: 'bal', label: 'Balance', align: 'r', render: r => r.bal === null ? '<span class="faint">—</span>' : `<span class="strong">${fQ(r.bal)}</span>` },
        { key: 'st', label: 'Workflow status', render: r => badge(r.st) }, { key: 'st2', label: 'Stock status', render: r => r.st2 ? badge(r.st2) : '<span class="faint">Not in stock</span>' }, { key: 'at', label: 'Last updated', render: r => `<div class="cell-2"><span>${fDate(r.at)}</span><small>${ago(r.at)}</small></div>` }] });
    return pageHead('Material Status', 'Status colours change automatically as material moves through QC, store and production. Click a status to filter.', MS.f ? `<button class="btn" data-act="msFilter" data-id="">${ic('x')}Clear filter: ${esc(MS.f)}</button>` : '') + cards + `<div class="card mt">${tbl}</div>`;
  },
};
ACT.msFilter = s => { MS.f = MS.f === s ? '' : s; if (TBL.mstatus) TBL.mstatus.st.page = 1; rerender(); };
ACT.msOpen = id => { if (S.inwards.find(i => i.id === id)) ACT.viewInward(id); else ACT.viewLot(id); };
