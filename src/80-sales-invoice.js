/* =========================================================
   Sales & Purchase Orders · GST Invoices
   ========================================================= */
const STATE_CODES = { Maharashtra: '27', Gujarat: '24', 'Tamil Nadu': '33', Karnataka: '29', Telangana: '36', 'Madhya Pradesh': '23', Delhi: '07', Rajasthan: '08' };
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const termsDays = t => parseInt(t) || 0;
function calcTotals(items, gstRate, inter) {
  let sub = 0, disc = 0;
  items.forEach(it => { const g = (+it.qty || 0) * (+it.rate || 0); const d = g * (+it.disc || 0) / 100; sub += g; disc += d; it.taxable = round2(g - d); });
  const taxable = round2(sub - disc); const tax = round2(taxable * gstRate / 100);
  const cgst = inter ? 0 : round2(tax / 2), sgst = inter ? 0 : round2(tax - round2(tax / 2)), igst = inter ? tax : 0;
  const raw = taxable + tax; const grand = Math.round(raw);
  return { sub: round2(sub), disc: round2(disc), taxable, tax, cgst, sgst, igst, roundOff: round2(grand - raw), grand };
}
const soTotals = so => calcTotals(so.items.map(x => ({ ...x })), so.gst || 18, cust(so.customer).state !== COMPANY.state);
const invTotals = inv => calcTotals(inv.items.map(x => ({ ...x })), inv.gst || 18, cust(inv.customer).state !== COMPANY.state);
function invStatus(inv) { if (inv.paid) return 'Paid'; const due = addDays(pd(inv.date), termsDays(inv.payTerms)); return today() > due ? 'Overdue' : 'Unpaid'; }
function totalsHtml(t, inter) {
  return `<div class="summary-bar"><div><div class="l">Subtotal</div><div class="v">${fINR(t.sub)}</div></div><div><div class="l">Discount</div><div class="v" style="${t.disc ? 'color:var(--danger)' : ''}">${t.disc ? '−' : ''}${fINR(t.disc)}</div></div><div><div class="l">Taxable value</div><div class="v">${fINR(t.taxable)}</div></div>${inter ? `<div><div class="l">IGST</div><div class="v">${fINR(t.igst)}</div></div>` : `<div><div class="l">CGST</div><div class="v">${fINR(t.cgst)}</div></div><div><div class="l">SGST</div><div class="v">${fINR(t.sgst)}</div></div>`}<div style="background:var(--primary-50)"><div class="l">Grand total</div><div class="v" style="color:var(--primary-600)">${fINR(t.grand)}</div></div></div>`;
}

/* ---------------- Sales ---------------- */
const SL = { tab: 'dash' };
PAGES.sales = {
  render(p) {
    if (p.tab) SL.tab = p.tab;
    const mon = periodRange('month').cur; const so = S.salesOrders;
    const monSO = so.filter(x => inR(x.at, mon)); const open = so.filter(x => ['Open', 'Draft'].includes(x.status));
    const monInv = S.invoices.filter(v => inR(v.at, mon));
    const stats = `<div class="mini-stats mb stagger">
      <div class="mstat"><div class="l">${ic('shopping-cart')}Orders this month</div><div class="v"><span data-count="${monSO.length}">0</span><small>POs</small></div><div class="s">${fINR0(monSO.reduce((s, x) => s + soTotals(x).grand, 0))} order value</div></div>
      <div class="mstat"><div class="l">${ic('clock-3')}Open orders</div><div class="v"><span data-count="${open.length}">0</span><small>pending</small></div><div class="s">${fINR0(open.reduce((s, x) => s + soTotals(x).grand, 0))} to invoice</div></div>
      <div class="mstat"><div class="l">${ic('receipt-text')}Invoiced this month</div><div class="v">${compact(monInv.reduce((s, v) => s + invTotals(v).grand, 0))}<small>₹</small></div><div class="s">${monInv.length} GST invoices</div></div>
      <div class="mstat"><div class="l">${ic('users')}Active customers</div><div class="v"><span data-count="${new Set(so.map(x => x.customer)).size}">0</span><small>of ${S.customers.length}</small></div><div class="s">Ordered in last 40 days</div></div></div>`;
    const soCols = [{ key: 'id', label: 'Order no.', render: r => `<span class="mono strong">${r.id}</span>` }, { key: 'poNo', label: 'Customer PO', render: r => `<div class="cell-2"><span class="mono">${r.poNo}</span><small>${fDate(r.poDate)}</small></div>` }, { key: 'customer', label: 'Customer', render: r => `<div class="cell-2"><span>${esc(cust(r.customer).name)}</span><small>${esc(cust(r.customer).state)}</small></div>`, sortVal: r => cust(r.customer).name },
      { key: 'items', label: 'Products', render: r => `<span class="muted">${r.items.map(i => prod(i.product).name.replace(/ [A-Z]{2}-\d+$/, '')).join(', ')}</span>` }, { key: 'qty', label: 'Qty', align: 'r', render: r => fQ(r.items.reduce((s, i) => s + +i.qty, 0)) }, { key: 'val', label: 'Order value', align: 'r', render: r => `<span class="strong">${fINR0(soTotals(r).grand)}</span>`, sortVal: r => soTotals(r).grand }, { key: 'deliveryDate', label: 'Delivery', render: r => fDate(r.deliveryDate) }, { key: 'status', label: 'Status', render: r => badge(r.status) }];
    let body;
    if (SL.tab === 'dash') body = `<div class="grid g-2-1"><div class="card"><div class="card-h"><div><h3>Sales by product</h3><div class="sub">Invoiced quantity · last 40 days (kg)</div></div><div class="legend"><span><i style="background:${SER[0]}"></i>Resin</span><span><i style="background:${SER[2]}"></i>Distillation</span></div></div><div class="card-b"><div class="chart-box"><canvas id="cSalesP"></canvas></div></div></div>
      <div class="card"><div class="card-h"><div><h3>Top customers</h3><div class="sub">By invoiced value</div></div></div><div class="list" style="margin-top:12px">${topCustomers()}</div></div></div>
      <div class="card mt"><div class="card-h"><div><h3>Open purchase orders</h3><div class="sub">Awaiting invoice and dispatch</div></div><button class="link-btn" data-act="slTab" data-id="po">All orders ${ic('arrow-right')}</button></div><div class="card-b" style="padding:12px 0 0">${miniTable(open.slice().reverse().slice(0, 6), [['Order no.', r => `<span class="mono strong">${r.id}</span>`], ['Customer', r => esc(cust(r.customer).name)], ['Customer PO', r => `<span class="mono">${r.poNo}</span>`], ['Value', r => fINR0(soTotals(r).grand), 'r'], ['Delivery', r => fDate(r.deliveryDate)], ['Status', r => badge(r.status)]], 'viewSO', r => r.id)}</div></div>`;
    else if (SL.tab === 'po') body = `<div class="card">${dataTable('soOpen', { rows: open.slice().reverse(), rowAct: 'viewSO', rowKey: r => r.id, ph: 'Search orders…', flash: r => flashIf(r.id), text: r => r.id + r.poNo + cust(r.customer).name, emptyTitle: 'No open purchase orders', columns: [...soCols, { key: '', label: '', sortable: false, align: 'r', render: r => r.status === 'Open' ? `<button class="btn xs primary" data-act="newInvoice" data-id="${r.id}">${ic('receipt-text')}Invoice</button>` : `<button class="btn xs" data-act="editSO" data-id="${r.id}">${ic('pencil')}Complete</button>` }] })}</div>`;
    else if (SL.tab === 'cust') body = `<div class="card">${dataTable('cust', { rows: S.customers, ph: 'Search customers…', rowAct: 'viewCustomer', rowKey: r => r.code, text: r => r.name + r.gstin + r.state + r.contact, filters: [{ key: 'st', label: 'State', get: r => r.state }],
      tools: `<button class="btn sm" data-act="newCustomer">${ic('plus')}Add customer</button>`,
      columns: [{ key: 'name', label: 'Customer', render: r => `<div class="cell-2"><span class="strong">${esc(r.name)}</span><small class="mono">${r.code}</small></div>` }, { key: 'gstin', label: 'GSTIN', render: r => `<span class="mono">${r.gstin}</span>` }, { key: 'state', label: 'State', render: r => `${esc(r.state)} <span class="faint">(${STATE_CODES[r.state] || '—'})</span>` }, { key: 'contact', label: 'Contact' }, { key: 'terms', label: 'Payment terms' },
        { key: 'orders', label: 'Orders', align: 'r', render: r => S.salesOrders.filter(x => x.customer === r.code).length, sortVal: r => S.salesOrders.filter(x => x.customer === r.code).length }, { key: 'val', label: 'Invoiced value', align: 'r', render: r => fINR0(S.invoices.filter(v => v.customer === r.code).reduce((s, v) => s + invTotals(v).grand, 0)), sortVal: r => S.invoices.filter(v => v.customer === r.code).reduce((s, v) => s + invTotals(v).grand, 0) }] })}</div>`;
    else body = `<div class="card">${dataTable('soAll', { rows: so.slice().reverse(), rowAct: 'viewSO', rowKey: r => r.id, ph: 'Search order history…', text: r => r.id + r.poNo + cust(r.customer).name + (r.invoice || ''), filters: [{ key: 'st', label: 'Status', get: r => r.status }, { key: 'c', label: 'Customer', get: r => cust(r.customer).name }], tools: `<button class="btn sm" data-act="exportMenu" data-id="soAll">${ic('download')}Export</button>`, columns: [...soCols, { key: 'invoice', label: 'Invoice', render: r => r.invoice ? `<span class="mono">${r.invoice}</span>` : '<span class="faint">—</span>' }] })}</div>`;
    return pageHead('Sales & Purchase Orders', 'Capture customer purchase orders with complete commercial and GST details. Orders cannot be submitted until every mandatory field is filled.',
      `<button class="btn" data-nav="invoices">${ic('receipt-text')}GST invoices</button><button class="btn primary" data-act="newSO">${ic('plus')}New purchase order</button>`) + stats +
      tabs('slTabs', [['dash', `${ic('layout-dashboard')}Sales dashboard`], ['po', `${ic('file-text')}Purchase orders`, open.length], ['cust', `${ic('building-2')}Customer directory`, S.customers.length], ['hist', `${ic('history')}Order history`, so.length]], SL.tab) + body;
  },
  mount(p) {
    SEG_HANDLERS.slTabs = v => { SL.tab = v; rerender(); };
    if (SL.tab === 'dash') {
      const data = PRODUCTS.map(x => -S.fgTx.filter(t => t.product === x.code && t.qty < 0).reduce((s, t) => s + t.qty, 0));
      mkChart('cSalesP', { type: 'bar', data: { labels: PRODUCTS.map(x => wrapLbl(x.name.replace(/ [A-Z]{2}-\d+$/, ''))), datasets: [{ label: 'Invoiced qty', data, backgroundColor: PRODUCTS.map(x => x.dept === 'Resin' ? SER[0] : SER[2]), hoverBackgroundColor: PRODUCTS.map(x => x.dept === 'Resin' ? '#0B7A61' : '#2F63A6'), maxBarThickness: 40 }] }, options: { layout: { padding: { top: 18 } }, scales: { x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: false, color: '#5C6876', font: { size: 11 } } }, y: { beginAtZero: true, grace: '8%', ticks: { maxTicksLimit: 5, callback: kfmt } } }, plugins: { barLabels: { on: true, fmt: v => v ? kfmt(v) : '' } } } });
    }
    if (p.new) ACT.newSO();
    setTimeout(() => FLASH = null, 1800);
  },
};
ACT.slTab = t => { SL.tab = t; rerender(); };
function topCustomers() {
  const rows = S.customers.map(c => ({ c, v: S.invoices.filter(x => x.customer === c.code).reduce((s, x) => s + invTotals(x).grand, 0) })).sort((a, b) => b.v - a.v).slice(0, 5); const mx = rows[0]?.v || 1;
  return rows.map(r => `<div class="li" data-act="viewCustomer" data-id="${r.c.code}" style="cursor:pointer"><span class="ic">${ic('building-2')}</span><div style="min-width:0;flex:1"><div class="tt">${esc(r.c.name)}</div><div class="progress" style="margin-top:6px;height:4px"><i data-w="${r.v / mx * 100}" style="background:${SER[2]}"></i></div></div><div class="end"><b class="num" style="font-size:12.5px">${compact(r.v)}</b></div></div>`).join('');
}
EXPORTS.soAll = () => ({ name: 'FactoryFlow_sales_orders', title: 'Sales Order History', headers: ['Order No', 'Customer', 'GSTIN', 'Customer PO', 'PO Date', 'Products', 'Qty', 'Taxable', 'GST', 'Grand Total', 'Delivery Date', 'Payment Terms', 'Status', 'Invoice'],
  rows: tableRows('soAll').map(r => { const t = soTotals(r); return [r.id, cust(r.customer).name, cust(r.customer).gstin, r.poNo, fDate(r.poDate), r.items.map(i => prod(i.product).name).join('; '), r.items.reduce((s, i) => s + +i.qty, 0), t.taxable, t.tax, t.grand, fDate(r.deliveryDate), r.payTerms, r.status, r.invoice || '']; }) });

ACT.viewCustomer = code => {
  const c = cust(code); const sos = S.salesOrders.filter(x => x.customer === code); const invs = S.invoices.filter(x => x.customer === code);
  openDrawer({ title: esc(c.name), sub: `<span class="mono">${c.gstin}</span> · ${esc(c.state)}`, body: `${kv([['Address', esc(c.addr)], ['GSTIN', `<span class="mono">${c.gstin}</span>`], ['State / code', `${esc(c.state)} (${STATE_CODES[c.state] || '—'})`], ['Contact person', esc(c.contact)], ['Payment terms', c.terms], ['Tax type', c.state === COMPANY.state ? 'CGST + SGST (intra-state)' : 'IGST (inter-state)']])}
    <div class="sec-t">Orders</div>${sos.length ? `<table class="ltbl"><thead><tr><th>Order</th><th>PO</th><th>Date</th><th class="r">Value</th><th>Status</th></tr></thead><tbody>${sos.slice().reverse().map(s => `<tr><td class="mono">${s.id}</td><td class="mono">${s.poNo}</td><td>${fDate(s.at)}</td><td class="r">${fINR0(soTotals(s).grand)}</td><td>${badge(s.status)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty-mini">No orders yet</div>'}
    <div class="sec-t">Invoices</div>${invs.length ? `<table class="ltbl"><thead><tr><th>Invoice</th><th>Date</th><th class="r">Amount</th><th>Status</th></tr></thead><tbody>${invs.slice().reverse().map(v => `<tr><td class="mono"><button class="link-btn mono" data-act="viewInvoice" data-id="${v.id}">${v.id}</button></td><td>${fDate(v.date)}</td><td class="r">${fINR0(invTotals(v).grand)}</td><td>${badge(invStatus(v))}</td></tr>`).join('')}</tbody></table>` : '<div class="empty-mini">No invoices yet</div>'}`,
    foot: `<button class="btn primary" data-act="newSOFor" data-id="${code}">${ic('plus')}New purchase order</button>` });
};
ACT.newSOFor = code => { closeDrawer(true); ACT.newSO(null, code); };
ACT.newCustomer = () => {
  if (!guard('sales', 'add customers')) return;
  const m = openModal({ title: 'Add customer', icon: 'building-2', size: 'md', body: `<form class="form-grid" id="cuForm">${fld('Customer name', inp('name', '', { req: true }), { span: 12, req: true })}${fld('Address', txa('addr', '', { req: true, rows: 2 }), { span: 12, req: true })}${fld('GSTIN', inp('gstin', '', { req: true, cls: 'mono', ph: '27ABCDE1234F1Z5', attrs: 'maxlength="15" style="text-transform:uppercase"' }), { span: 6, req: true, id: 'gWrap', err: 'Enter a valid 15-character GSTIN' })}${fld('State', sel('state', Object.keys(STATE_CODES), 'Maharashtra'), { span: 6 })}${fld('Contact person', inp('contact', ''), { span: 6 })}${fld('Payment terms', sel('terms', ['Advance', '15 days', '30 days', '45 days', '60 days'], '30 days'), { span: 6 })}</form>`,
    foot: `<button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="cuOk">${ic('check')}Save customer</button>` });
  const f = $('#cuForm', m);
  f.gstin.oninput = () => { const g = f.gstin.value.toUpperCase(); const st = Object.entries(STATE_CODES).find(([, c]) => c === g.slice(0, 2)); if (st) f.state.value = st[0]; };
  $('#cuOk', m).onclick = () => {
    if (!validate(f)) return; const d = formData(f); d.gstin = d.gstin.toUpperCase();
    if (!GSTIN_RE.test(d.gstin)) { $('#gWrap', m).classList.add('has-err'); f.gstin.classList.add('err'); return; }
    const code = 'CUS-' + pad(S.customers.length + 1); S.customers.push({ code, ...d });
    logAudit('Customer Added', code, '—', 'Active', d.name); saveStore(); closeModal(); SL.tab = 'cust'; toast('Customer added', d.name); rerender();
  };
};

/* --- Purchase order form --- */
function itemRowHtml(it = {}, i = 0, showStock = true) {
  return `<tr class="row-in"><td class="idx">${i + 1}</td><td style="min-width:210px"><select class="inp" data-i="product"><option value="">Select product</option>${PRODUCTS.map(p => `<option value="${p.code}" ${p.code === it.product ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></td><td class="mono" data-i="code" style="width:80px">${it.product || '—'}</td><td style="width:100px"><input class="inp mono" data-i="hsn" value="${esc(it.hsn || '')}" placeholder="HSN"></td><td style="width:110px"><input class="inp" type="number" min="0" data-i="qty" value="${it.qty || ''}" placeholder="0"></td><td style="width:60px">kg</td><td style="width:110px"><input class="inp" type="number" min="0" step="0.01" data-i="rate" value="${it.rate || ''}" placeholder="0.00"></td><td style="width:84px"><input class="inp" type="number" min="0" max="100" step="0.5" data-i="disc" value="${it.disc ?? 0}"></td><td class="r strong" data-i="tv" style="width:120px">—</td>${showStock ? `<td class="r faint" data-i="stk" style="width:100px;font-size:12px">—</td>` : ''}<td style="width:40px"><button class="btn ghost sm icon" type="button" data-rm aria-label="Remove">${ic('trash-2')}</button></td></tr>`;
}
function bindItems(m, onChange) {
  const tb = $('#itRows', m);
  const read = () => $$('tr', tb).map(tr => Object.fromEntries($$('[data-i]', tr).filter(x => x.tagName !== 'TD').map(x => [x.dataset.i, x.value]))).filter(x => x.product);
  const sync = () => {
    $$('tr', tb).forEach((tr, k) => {
      tr.querySelector('.idx').textContent = k + 1; const p = tr.querySelector('[data-i=product]').value; const q = +tr.querySelector('[data-i=qty]').value || 0, r = +tr.querySelector('[data-i=rate]').value || 0, d = +tr.querySelector('[data-i=disc]').value || 0;
      tr.querySelector('td[data-i=code]').textContent = p || '—'; tr.querySelector('td[data-i=tv]').textContent = q && r ? fINR(q * r * (1 - d / 100)) : '—';
      const stk = tr.querySelector('td[data-i=stk]'); if (stk) { stk.innerHTML = p ? `${fN(fgAvail(p))} kg` : '—'; stk.style.color = p && q > fgAvail(p) ? 'var(--danger)' : ''; }
    });
    onChange(read());
  };
  tb.addEventListener('input', sync);
  tb.addEventListener('change', e => { if (e.target.dataset.i === 'product') { const tr = e.target.closest('tr'); const p = PRODUCTS.find(x => x.code === e.target.value); if (p) { tr.querySelector('[data-i=hsn]').value = p.hsn; if (!tr.querySelector('[data-i=rate]').value) tr.querySelector('[data-i=rate]').value = p.rate; } } sync(); });
  tb.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { if ($$('tr', tb).length <= 1) { toast('At least one product row is required', '', 'warn'); return; } b.closest('tr').remove(); sync(); } });
  $('#addIt', m).onclick = () => { tb.insertAdjacentHTML('beforeend', itemRowHtml({}, $$('tr', tb).length, !!$('#itRows td[data-i=stk]', m) || true)); icons(tb); sync(); };
  sync(); return { read, sync };
}
ACT.editSO = id => ACT.newSO(id);
ACT.newSO = (editId, custCode) => {
  if (!guard('sales', 'create purchase orders')) return;
  const ex = editId ? S.salesOrders.find(x => x.id === editId) : null; const n = new Date();
  const c0 = ex ? cust(ex.customer) : custCode ? cust(custCode) : null;
  const m = openModal({ title: ex ? `Complete purchase order ${ex.id}` : 'New customer purchase order', sub: 'All fields marked * are mandatory for final submission', icon: 'shopping-cart', size: 'xl',
    body: `<form class="form-grid" id="soForm" autocomplete="off">
      <div class="f-section">Customer</div>
      ${fld('Customer name', sel('customer', S.customers.map(c => [c.code, c.name]), c0?.code || '', { req: true, ph: 'Select customer' }), { span: 4, req: true })}
      ${fld('Customer GSTIN', inp('gstin', c0?.gstin || '', { req: true, cls: 'mono', attrs: 'maxlength="15"' }), { span: 3, req: true, id: 'sgWrap', err: 'Valid 15-character GSTIN required' })}
      ${fld('PO number', inp('poNo', ex?.poNo || '', { req: true, cls: 'mono', ph: 'Customer PO no.' }), { span: 3, req: true })}
      ${fld('PO date', inp('poDate', ex?.poDate || isoD(n), { type: 'date', req: true }), { span: 2, req: true })}
      ${fld('Customer address', txa('addr', c0?.addr || '', { req: true, rows: 2 }), { span: 12, req: true })}
      <div class="f-section">Products</div>
      <div class="fg s12"><div class="tbl-wrap"><table class="ltbl"><thead><tr><th>#</th><th>Product / material name</th><th>Code</th><th>HSN code</th><th>Quantity</th><th>Unit</th><th>Rate (₹)</th><th>Disc. %</th><th class="r">Taxable value</th><th class="r">FG stock</th><th></th></tr></thead><tbody id="itRows">${(ex ? ex.items : [{}]).map((it, k) => itemRowHtml(it, k)).join('')}</tbody></table></div>
      <div class="row" style="margin-top:8px"><button class="btn sm" type="button" id="addIt">${ic('plus')}Add product</button><div class="spacer"></div><label class="faint" style="font-size:12.5px">GST rate</label><select class="fsel" name="gst">${[18, 12, 5].map(r => `<option ${((ex?.gst) || 18) === r ? 'selected' : ''} value="${r}">${r}%</option>`).join('')}</select><span class="tag" id="taxType">—</span></div></div>
      <div class="fg s12" id="soTot"></div>
      <div class="f-section">Delivery & commercial terms</div>
      ${fld('Delivery date', inp('deliveryDate', ex?.deliveryDate || '', { type: 'date', req: true }), { span: 3, req: true })}
      ${fld('Delivery location', inp('deliveryLoc', ex?.deliveryLoc || '', { req: true }), { span: 3, req: true })}
      ${fld('Payment terms', sel('payTerms', ['Advance', '15 days', '30 days', '45 days', '60 days'], ex?.payTerms || c0?.terms || '', { req: true, ph: 'Select' }), { span: 3, req: true })}
      ${fld('Transport details', inp('transport', ex?.transport || '', { req: true, ph: 'Transporter / ex-works' }), { span: 3, req: true })}
      ${fld('Customer requirements', txa('req', ex?.req || '', { rows: 2, ph: 'COA, packing, labelling…' }), { span: 6 })}
      ${fld('Remarks', txa('remarks', ex?.remarks || '', { rows: 2 }), { span: 6 })}
    </form><div id="soErr"></div>`,
    foot: `<button class="btn" data-act="closeModal">Cancel</button><button class="btn" id="soDraft">${ic('save')}Save as draft</button><button class="btn primary" id="soOk">${ic('send')}Submit order</button>` });
  const f = $('#soForm', m);
  const inter = () => { const c = cust(f.customer.value); return c && c.state && c.state !== COMPANY.state; };
  let items = [];
  const upd = it => { if (it) items = it; const t = calcTotals(items.map(x => ({ ...x })), +f.gst.value, inter()); $('#soTot', m).innerHTML = totalsHtml(t, inter()); $('#taxType', m).textContent = f.customer.value ? (inter() ? `IGST ${f.gst.value}% · inter-state` : `CGST ${f.gst.value / 2}% + SGST ${f.gst.value / 2}% · intra-state`) : 'Select customer'; };
  const it = bindItems(m, upd);
  f.customer.onchange = () => { const c = cust(f.customer.value); f.gstin.value = c.gstin || ''; f.addr.value = c.addr || ''; f.payTerms.value = c.terms || ''; f.deliveryLoc.value = (c.addr || '').split(',').slice(-2).join(',').trim(); upd(); };
  f.gst.onchange = () => upd();
  const save = status => {
    const d = formData(f); const its = it.read().map(x => ({ product: x.product, hsn: x.hsn, qty: +x.qty, unit: 'kg', rate: +x.rate, disc: +x.disc || 0 }));
    if (status === 'Open') {
      const ok = validate(f); const missing = $$('[data-req]', f).filter(x => !String(x.value).trim()).map(x => x.closest('.fg').querySelector('label').childNodes[0].textContent.trim());
      const itemErr = !its.length ? 'At least one product' : its.some(x => !x.qty || !x.rate || !x.hsn) ? 'Quantity, rate and HSN for every product' : '';
      const gOk = GSTIN_RE.test((d.gstin || '').toUpperCase()); if (!gOk && d.gstin) { $('#sgWrap', m).classList.add('has-err'); f.gstin.classList.add('err'); }
      if (!ok || itemErr || !gOk) { $('#soErr', m).innerHTML = `<div class="callout err mt">${ic('octagon-x')}<div><b>Order cannot be submitted — mandatory details are incomplete.</b><br>${[...missing, itemErr, !gOk && d.gstin ? 'Valid GSTIN' : ''].filter(Boolean).join(' · ')}</div></div>`; icons($('#soErr', m)); toast('Submission blocked', 'Complete all mandatory fields', 'err'); return; }
    } else if (!d.customer) { toast('Select a customer to save a draft', '', 'warn'); return; }
    const at = nowDT(); const id = ex ? ex.id : nextId('so', 'SO');
    const rec = { id, customer: d.customer, poNo: d.poNo, poDate: d.poDate, items: its, gst: +d.gst, deliveryDate: d.deliveryDate, deliveryLoc: d.deliveryLoc, payTerms: d.payTerms, transport: d.transport, req: d.req, remarks: d.remarks, status, emp: me().code, at: ex ? ex.at : at };
    if (ex) Object.assign(ex, rec); else S.salesOrders.push(rec);
    logAudit(status === 'Open' ? 'Purchase Order Submitted' : 'Purchase Order Draft Saved', id, ex ? ex.status : '—', status, `${cust(d.customer).name} · ${d.poNo || 'no PO yet'} · ${fINR0(calcTotals(its.map(x => ({ ...x })), +d.gst, inter()).grand)}`);
    saveStore(); closeModal(); FLASH = id; SL.tab = 'po';
    toast(status === 'Open' ? 'Purchase order submitted' : 'Draft saved', `${id} · ${cust(d.customer).name}`); if (CUR.route === 'sales') rerender(); else go('sales');
  };
  $('#soOk', m).onclick = () => save('Open'); $('#soDraft', m).onclick = () => save('Draft');
};
ACT.viewSO = id => {
  const so = S.salesOrders.find(x => x.id === id); const c = cust(so.customer); const t = soTotals(so); const inter = c.state !== COMPANY.state;
  openDrawer({ title: `Order <span class="mono">${so.id}</span>`, sub: `${esc(c.name)} · PO ${so.poNo}`, wide: true,
    body: `<div class="row" style="margin-bottom:14px">${badge(so.status)}<span class="faint" style="font-size:12px">Created ${fDT(so.at)} by ${esc(emp(so.emp).name)}</span></div>
    ${kv([['Customer', esc(c.name)], ['GSTIN', `<span class="mono">${c.gstin}</span>`], ['Customer address', esc(c.addr)], ['PO number / date', `<span class="mono">${so.poNo}</span> · ${fDate(so.poDate)}`], ['Delivery date', fDate(so.deliveryDate)], ['Delivery location', esc(so.deliveryLoc)], ['Payment terms', so.payTerms], ['Transport', esc(so.transport)], ['Customer requirements', esc(so.req || '—')], ['Remarks', esc(so.remarks || '—')]])}
    <div class="sec-t">Products</div><table class="ltbl"><thead><tr><th>Product</th><th>HSN</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Disc.</th><th class="r">Taxable</th></tr></thead><tbody>${so.items.map(i => `<tr><td>${esc(prod(i.product).name)}</td><td class="mono">${i.hsn}</td><td class="r">${fN(i.qty)} kg</td><td class="r">${fINR(i.rate)}</td><td class="r">${i.disc}%</td><td class="r strong">${fINR(i.qty * i.rate * (1 - i.disc / 100))}</td></tr>`).join('')}</tbody></table>
    <div class="mt">${totalsHtml(t, inter)}</div>`,
    foot: so.status === 'Open' ? `<button class="btn primary" data-act="newInvoice" data-id="${so.id}">${ic('receipt-text')}Create GST invoice</button>` : so.status === 'Draft' ? `<button class="btn primary" data-act="editSO" data-id="${so.id}">${ic('pencil')}Complete & submit</button>` : so.invoice ? `<button class="btn" data-act="viewInvoice" data-id="${so.invoice}">${ic('receipt-text')}View invoice ${so.invoice}</button>` : '' });
};

/* ---------------- GST Invoices ---------------- */
PAGES.invoices = {
  render(p) {
    const mon = periodRange('month').cur; const inv = S.invoices; const monInv = inv.filter(v => inR(v.at, mon));
    const unpaid = inv.filter(v => invStatus(v) !== 'Paid'); const overdue = inv.filter(v => invStatus(v) === 'Overdue');
    const stats = `<div class="mini-stats mb stagger">
      <div class="mstat"><div class="l">${ic('receipt-text')}Invoiced this month</div><div class="v">${compact(monInv.reduce((s, v) => s + invTotals(v).grand, 0))}<small>₹</small></div><div class="s">${monInv.length} invoices</div></div>
      <div class="mstat"><div class="l">${ic('landmark')}GST collected (month)</div><div class="v">${compact(monInv.reduce((s, v) => s + invTotals(v).tax, 0))}<small>₹</small></div><div class="s">CGST + SGST + IGST</div></div>
      <div class="mstat"><div class="l">${ic('hourglass')}Outstanding</div><div class="v">${compact(unpaid.reduce((s, v) => s + invTotals(v).grand, 0))}<small>₹</small></div><div class="s">${unpaid.length} unpaid invoices</div></div>
      <div class="mstat"><div class="l">${ic('alarm-clock')}Overdue</div><div class="v"><span data-count="${overdue.length}">0</span><small>invoices</small></div><div class="s">${fINR0(overdue.reduce((s, v) => s + invTotals(v).grand, 0))}</div></div></div>`;
    const tbl = dataTable('inv', { rows: inv.slice().reverse(), rowAct: 'viewInvoice', rowKey: r => r.id, ph: 'Search invoice or customer…', flash: r => flashIf(r.id), text: r => r.id + cust(r.customer).name + r.so + r.vehicle,
      filters: [{ key: 'st', label: 'Payment', get: r => invStatus(r), options: ['Paid', 'Unpaid', 'Overdue'] }, { key: 'c', label: 'Customer', get: r => cust(r.customer).name }],
      tools: `<button class="btn sm" data-act="exportMenu" data-id="inv">${ic('download')}Export</button>`,
      columns: [{ key: 'id', label: 'Invoice no.', render: r => `<span class="mono strong">${r.id}</span>` }, { key: 'date', label: 'Invoice date', render: r => fDate(r.date) }, { key: 'customer', label: 'Customer', render: r => `<div class="cell-2"><span>${esc(cust(r.customer).name)}</span><small class="mono">${cust(r.customer).gstin}</small></div>`, sortVal: r => cust(r.customer).name }, { key: 'so', label: 'Order / PO', render: r => { const so = S.salesOrders.find(x => x.id === r.so); return `<div class="cell-2"><span class="mono">${r.so}</span><small class="mono">${so ? so.poNo : ''}</small></div>`; } },
        { key: 'tx', label: 'Taxable', align: 'r', render: r => fINR0(invTotals(r).taxable), sortVal: r => invTotals(r).taxable }, { key: 'tax', label: 'GST', align: 'r', render: r => fINR0(invTotals(r).tax), sortVal: r => invTotals(r).tax }, { key: 'gt', label: 'Grand total', align: 'r', render: r => `<span class="strong">${fINR0(invTotals(r).grand)}</span>`, sortVal: r => invTotals(r).grand },
        { key: 'due', label: 'Due date', render: r => fDate(isoD(addDays(pd(r.date), termsDays(r.payTerms)))) }, { key: 'st', label: 'Payment', render: r => badge(invStatus(r)) }, { key: '', label: '', sortable: false, align: 'r', render: r => `<button class="btn xs" data-act="printInvoice" data-id="${r.id}">${ic('printer')}Print</button>` }] });
    return pageHead('GST Invoice Management', 'Raise tax invoices against customer orders. Taxable value, CGST/SGST or IGST, totals and amount in words are calculated automatically.',
      `<button class="btn primary" data-act="newInvoice">${ic('plus')}Create invoice</button>`) + stats + `<div class="card">${tbl}</div>`;
  },
  mount(p) { if (p.open) ACT.viewInvoice(p.open); setTimeout(() => FLASH = null, 1800); },
};
EXPORTS.inv = () => ({ name: 'FactoryFlow_GST_invoices', title: 'GST Invoice Register', headers: ['Invoice No', 'Date', 'Customer', 'GSTIN', 'Place of Supply', 'Order', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total Tax', 'Grand Total', 'Payment Status'],
  rows: tableRows('inv').map(v => { const t = invTotals(v); const c = cust(v.customer); return [v.id, fDate(v.date), c.name, c.gstin, `${c.state} (${STATE_CODES[c.state]})`, v.so, t.taxable, t.cgst, t.sgst, t.igst, t.tax, t.grand, invStatus(v)]; }) });

ACT.newInvoice = soId => {
  closeDrawer(true);
  if (!guard('invoices', 'create invoices')) return;
  const open = S.salesOrders.filter(x => x.status === 'Open');
  const n = new Date(); const peek = `FF/${String(n.getFullYear()).slice(2)}-${pad(S.invoices.length + 1, 4)}`;
  const m = openModal({ title: 'Create GST invoice', sub: 'Select a customer order to pre-fill details', icon: 'receipt-text', size: 'xl',
    body: `<form class="form-grid" id="ivForm" autocomplete="off">
      <div class="f-section">Invoice</div>
      ${fld('Against order', sel('so', open.map(s => [s.id, `${s.id} · ${cust(s.customer).name} · PO ${s.poNo}`]), soId || '', { req: true, ph: 'Select open order' }), { span: 6, req: true })}
      ${fld('Invoice number', inp('id', peek, { ro: true, cls: 'mono' }), { span: 3, auto: true })}
      ${fld('Invoice date', inp('date', isoD(n), { type: 'date', req: true }), { span: 3, req: true })}
      ${fld('Customer name', inp('cname', '', { ro: true }), { span: 4, auto: true })}
      ${fld('GSTIN', inp('gstin', '', { ro: true, cls: 'mono' }), { span: 3, auto: true })}
      ${fld('Place of supply', inp('pos', '', { ro: true }), { span: 3, auto: true })}
      ${fld('Payment terms', inp('terms', '', { ro: true }), { span: 2, auto: true })}
      ${fld('Customer address', inp('addr', '', { ro: true }), { span: 6, auto: true })}
      ${fld('PO / order number', inp('po', '', { ro: true, cls: 'mono' }), { span: 3, auto: true })}
      ${fld('PO date', inp('poDate', '', { ro: true }), { span: 3, auto: true })}
      <div class="f-section">Material / products</div>
      <div class="fg s12"><div class="tbl-wrap"><table class="ltbl"><thead><tr><th>#</th><th>Material / product name</th><th>Code</th><th>HSN/SAC</th><th>Quantity</th><th>Unit</th><th>Rate (₹)</th><th>Disc. %</th><th class="r">Taxable value</th><th class="r">FG stock</th><th></th></tr></thead><tbody id="itRows">${itemRowHtml({}, 0)}</tbody></table></div><div class="row" style="margin-top:8px"><button class="btn sm" type="button" id="addIt">${ic('plus')}Add line</button><div class="spacer"></div><span class="tag" id="taxType">—</span></div></div>
      <div class="fg s12" id="ivTot"></div>
      <div class="fg s12"><div class="callout neutral" id="ivWords">${ic('type')}<div>Amount in words</div></div></div>
      <div class="f-section">Dispatch & sign-off</div>
      ${fld('Transport / vehicle number', inp('vehicle', '', { req: true, cls: 'mono', ph: 'MH-12-AB-1234' }), { span: 4, req: true })}
      ${fld('Prepared by', inp('prep', me().name, { ro: true }), { span: 4, auto: true })}
      ${fld('Checked by', sel('chk', S.employees.filter(e => ['Accounts', 'Admin'].includes(e.dept)).map(e => [e.code, e.name]), 'EMP-101'), { span: 4 })}
      ${fld('Authorised signatory', sel('auth', S.employees.filter(e => e.dept === 'Admin').map(e => [e.code, `${e.name} — ${e.desig}`]), 'EMP-001'), { span: 4 })}
      ${fld('Bank details', inp('bank', `${COMPANY.bank.name} · A/c ${COMPANY.bank.ac} · IFSC ${COMPANY.bank.ifsc}`, { ro: true }), { span: 8, auto: true })}
      ${fld('Terms & conditions', txa('tnc', INV_TNC, { rows: 3 }), { span: 12 })}
    </form>`,
    foot: `<span class="note">${ic('package-minus')}Finished goods stock is reduced on save</span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="ivOk">${ic('check')}Save & preview invoice</button>` });
  const f = $('#ivForm', m); let items = [];
  const inter = () => { const so = S.salesOrders.find(x => x.id === f.so.value); return so && cust(so.customer).state !== COMPANY.state; };
  const upd = it => { if (it) items = it; const so = S.salesOrders.find(x => x.id === f.so.value); const g = so?.gst || 18; const t = calcTotals(items.map(x => ({ ...x })), g, inter()); $('#ivTot', m).innerHTML = totalsHtml(t, inter()); $('#ivWords', m).innerHTML = `${ic('type')}<div><span class="faint">Amount in words:</span> <b>${t.grand ? inWords(t.grand) : '—'}</b></div>`; icons($('#ivWords', m)); $('#taxType', m).textContent = so ? (inter() ? `IGST ${g}%` : `CGST ${g / 2}% + SGST ${g / 2}%`) : '—'; };
  const it = bindItems(m, upd);
  f.so.onchange = () => {
    const so = S.salesOrders.find(x => x.id === f.so.value); if (!so) return; const c = cust(so.customer);
    f.cname.value = c.name; f.gstin.value = c.gstin; f.pos.value = `${c.state} (${STATE_CODES[c.state] || '—'})`; f.terms.value = so.payTerms; f.addr.value = c.addr; f.po.value = so.poNo; f.poDate.value = fDate(so.poDate);
    $('#itRows', m).innerHTML = so.items.map((x, k) => itemRowHtml(x, k)).join(''); icons($('#itRows', m)); it.sync();
  };
  if (soId) f.so.onchange();
  $('#ivOk', m).onclick = () => {
    if (!validate(f)) { toast('Missing mandatory fields', 'Select an order and enter the vehicle number', 'err'); return; }
    const d = formData(f); const so = S.salesOrders.find(x => x.id === d.so);
    const its = it.read().map(x => ({ product: x.product, hsn: x.hsn, qty: +x.qty, unit: 'kg', rate: +x.rate, disc: +x.disc || 0 }));
    if (!its.length || its.some(x => !x.qty || !x.rate)) { toast('Invalid line items', 'Every line needs quantity and rate', 'err'); return; }
    const short = its.filter(x => x.qty > fgAvail(x.product));
    if (short.length) { toast('Insufficient finished goods stock', short.map(x => `${prod(x.product).name}: ${fN(fgAvail(x.product))} kg available`).join(' · '), 'err'); return; }
    const at = nowDT(); const idx = (S.counters.inv[ym(at)] = (S.counters.inv[ym(at)] || 0) + 1); const id = `FF/${String(n.getFullYear()).slice(2)}-${pad(S.invoices.length + 1, 4)}`;
    its.forEach(x => { let rem = x.qty; S.fgStock.filter(fs => fs.product === x.product && fs.avail > 0).sort((a, b) => pd(a.at) - pd(b.at)).forEach(fs => { if (rem <= 0) return; const take = Math.min(rem, fs.avail); fs.avail -= take; rem -= take; S.fgTx.push({ at, product: x.product, batch: fs.batch, type: 'Dispatch', qty: -take, ref: id, emp: me().code }); }); });
    const inv = { id, date: d.date, so: so.id, customer: so.customer, items: its, gst: so.gst || 18, vehicle: d.vehicle.toUpperCase(), payTerms: so.payTerms, preparedBy: me().code, checkedBy: d.chk, auth: d.auth, tnc: d.tnc, at, paid: false };
    S.invoices.push(inv); so.status = 'Invoiced'; so.invoice = id;
    logAudit('Invoice Generated', id, 'Open', 'Invoiced', `${cust(so.customer).name} · ${fINR0(invTotals(inv).grand)} · vehicle ${inv.vehicle}`);
    saveStore(); closeModal(); FLASH = id; toast('GST invoice created', `${id} · ${fINR0(invTotals(inv).grand)} · stock dispatched`);
    if (CUR.route !== 'invoices') go('invoices', { open: id }); else { rerender(); ACT.viewInvoice(id); }
  };
};
const INV_TNC = '1. Goods once sold will not be taken back. 2. Interest @18% p.a. will be charged on payments delayed beyond the due date. 3. Subject to local jurisdiction. 4. E. & O.E.';
function invoiceDoc(inv) {
  const c = cust(inv.customer); const so = S.salesOrders.find(x => x.id === inv.so) || {}; const inter = c.state !== COMPANY.state;
  const items = inv.items.map(x => ({ ...x })); const t = calcTotals(items, inv.gst || 18, inter);
  return `<div class="inv-doc">
    <div class="ih"><div style="display:flex;gap:12px"><div class="logo" style="width:42px;height:42px">${LOGO}</div><div><h2>${esc(COMPANY.legal)}</h2><div style="color:#56616D;max-width:340px;margin-top:2px">${esc(COMPANY.addr)}</div><div style="margin-top:4px"><b>GSTIN:</b> <span class="mono">${COMPANY.gstin}</span> · State: ${COMPANY.state} (${COMPANY.stateCode})</div></div></div>
      <div><div class="ttl">TAX INVOICE</div><div style="text-align:right;margin-top:6px;color:#56616D">Original for recipient</div><table style="margin-top:8px;width:auto;margin-left:auto"><tr><th>Invoice no.</th><td class="mono">${inv.id}</td></tr><tr><th>Invoice date</th><td>${fDate(inv.date)}</td></tr></table></div></div>
    <div class="blk"><div><div class="lbl">Bill to / ship to</div><b>${esc(c.name)}</b><div style="color:#56616D;margin-top:2px">${esc(c.addr)}</div><div style="margin-top:4px"><b>GSTIN:</b> <span class="mono">${c.gstin}</span></div></div>
      <div><table style="margin:0"><tr><th>Place of supply</th><td>${esc(c.state)} (${STATE_CODES[c.state] || '—'})</td></tr><tr><th>PO / order no.</th><td class="mono">${esc(so.poNo || '')} / ${inv.so}</td></tr><tr><th>PO date</th><td>${fDate(so.poDate)}</td></tr><tr><th>Payment terms</th><td>${esc(inv.payTerms)}</td></tr><tr><th>Transport / vehicle</th><td class="mono">${esc(inv.vehicle)}</td></tr></table></div></div>
    <table><thead><tr><th>#</th><th>Material / product</th><th>HSN/SAC</th><th class="r">Qty</th><th>Unit</th><th class="r">Rate</th><th class="r">Disc.</th><th class="r">Taxable value</th></tr></thead><tbody>${items.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(prod(x.product).name)}<div style="color:#8A939D;font-size:10.5px">${x.product}</div></td><td class="mono">${x.hsn}</td><td class="r">${fN(x.qty)}</td><td>${x.unit || 'kg'}</td><td class="r">${nf2.format(x.rate)}</td><td class="r">${x.disc}%</td><td class="r">${nf2.format(x.taxable)}</td></tr>`).join('')}</tbody></table>
    <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:14px;margin-top:14px">
      <div><div class="lbl">Amount in words</div><b>${inWords(t.grand)}</b><div class="lbl" style="margin-top:12px">Bank details</div><div>${COMPANY.bank.name}, ${COMPANY.bank.branch}<br>A/c no. ${COMPANY.bank.ac} · IFSC ${COMPANY.bank.ifsc}</div><div class="lbl" style="margin-top:12px">Terms & conditions</div><div style="color:#56616D;font-size:11px">${esc(inv.tnc || INV_TNC)}</div></div>
      <table style="margin:0"><tr><td>Subtotal</td><td class="r">${nf2.format(t.sub)}</td></tr><tr><td>Discount</td><td class="r">${t.disc ? '−' : ''}${nf2.format(t.disc)}</td></tr><tr><td><b>Taxable value</b></td><td class="r"><b>${nf2.format(t.taxable)}</b></td></tr>${inter ? `<tr><td>IGST @ ${inv.gst || 18}%</td><td class="r">${nf2.format(t.igst)}</td></tr>` : `<tr><td>CGST @ ${(inv.gst || 18) / 2}%</td><td class="r">${nf2.format(t.cgst)}</td></tr><tr><td>SGST @ ${(inv.gst || 18) / 2}%</td><td class="r">${nf2.format(t.sgst)}</td></tr>`}<tr><td>Total tax</td><td class="r">${nf2.format(t.tax)}</td></tr><tr><td>Round off</td><td class="r">${nf2.format(t.roundOff)}</td></tr><tr class="tot"><td style="background:#F2F4F6">Grand total</td><td class="r" style="background:#F2F4F6;font-size:13px">₹ ${nf2.format(t.grand)}</td></tr></table></div>
    <div class="sign"><div>Prepared by<br><b style="color:#1B2530">${esc(emp(inv.preparedBy).name)}</b></div><div>Checked by<br><b style="color:#1B2530">${esc(emp(inv.checkedBy).name)}</b></div><div>For ${esc(COMPANY.legal)}<br><b style="color:#1B2530">${esc(emp(inv.auth || 'EMP-001').name)}</b><br>Authorised signatory</div></div>
    <div class="wm">Demonstration invoice generated by FactoryFlow ERP prototype · fictional data · not a valid tax document</div></div>`;
}
ACT.viewInvoice = id => {
  const inv = S.invoices.find(x => x.id === id); if (!inv) return; closeDrawer(true);
  openModal({ title: `Invoice <span class="mono">${inv.id}</span>`, sub: `${esc(cust(inv.customer).name)} · ${fINR(invTotals(inv).grand)} · ${invStatus(inv)}`, icon: 'receipt-text', size: 'xl', body: `<div style="background:var(--surface-3);padding:18px;border-radius:8px">${invoiceDoc(inv)}</div>`,
    foot: `<span class="note">${badge(invStatus(inv))}</span>${!inv.paid ? `<button class="btn" data-act="markPaid" data-id="${inv.id}">${ic('circle-check')}Mark as paid</button>` : ''}<button class="btn" data-act="closeModal">Close</button><button class="btn primary" data-act="printInvoice" data-id="${inv.id}">${ic('printer')}Print invoice</button>` });
};
ACT.printInvoice = id => { const inv = S.invoices.find(x => x.id === id); printHTML(invoiceDoc(inv), `Invoice ${inv.id}`); };
ACT.markPaid = id => { if (!guard('invoices', 'record payments')) return; const inv = S.invoices.find(x => x.id === id); inv.paid = true; logAudit('Payment Received', id, invStatus({ ...inv, paid: false }), 'Paid', fINR0(invTotals(inv).grand)); saveStore(); closeModal(); toast('Invoice marked as paid', id); rerender(); };
