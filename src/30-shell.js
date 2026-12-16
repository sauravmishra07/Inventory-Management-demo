/* =========================================================
   App shell — login, sidebar, topbar, search, notifications,
   role switching, quick actions, help
   ========================================================= */
const LOGO = `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V9l5 3V9l5 3V6l6 3.5V20z"/><path d="M8 16h1M12 16h1M16 16h1"/></svg>`;
const ROLE_EMP = { Admin: 'EMP-001', Inward: 'EMP-011', QC: 'EMP-021', Store: 'EMP-031', Production: 'EMP-041', Resin: 'EMP-051', Distillation: 'EMP-061', 'Final QC': 'EMP-071', 'Final Store': 'EMP-081', Sales: 'EMP-091', Accounts: 'EMP-101', HR: 'EMP-111' };
const ROLE_HOME = { Admin: 'dashboard', Inward: 'inward', QC: 'qc', Store: 'store', Production: 'resin', Resin: 'resin', Distillation: 'distillation', 'Final QC': 'finalqc', 'Final Store': 'finalstore', Sales: 'sales', Accounts: 'invoices', HR: 'attendance' };

function renderLogin() {
  const flow = [['truck', 'Material Inward'], ['flask-conical', 'Quality Control'], ['warehouse', 'Raw Material Store'], ['beaker', 'Resin & Distillation'], ['shield-check', 'Final QC'], ['package', 'Finished Goods'], ['receipt-text', 'Sales & GST Invoice']];
  $('#login').innerHTML = `
  <div class="login-art"><div class="grid-bg"></div>
    <div class="row" style="gap:12px"><div class="logo">${LOGO}</div><div><div style="font-family:var(--display);font-weight:800;font-size:17px;letter-spacing:.01em">FactoryFlow</div><div style="font-size:12px;color:#7D8A99">Manufacturing ERP</div></div></div>
    <div>
      <div style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#6FD3B8;font-weight:600">Plant operations platform</div>
      <h2 style="font-family:var(--display);font-size:34px;line-height:1.15;letter-spacing:-.025em;margin:12px 0 10px;max-width:460px">Every kilogram traced — from supplier gate to GST invoice.</h2>
      <p style="color:#9AA6B4;max-width:430px;margin:0;font-size:14px;line-height:1.6">Inward, QC, store, production, final QC, finished goods, sales and HR attendance in one connected system with complete batch traceability.</p>
      <div class="login-flow">${flow.map((f, i) => `${i ? '<div class="lf-line"></div>' : ''}<div class="lf-step ${i < 3 ? 'on' : ''}" style="animation:pageIn .5s ${i * 0.07}s both"><span class="dot">${ic(f[0])}</span>${f[1]}</div>`).join('')}</div>
    </div>
    <div style="font-size:12px;color:#5F6D7C">© ${new Date().getFullYear()} FactoryFlow ERP · Interactive prototype</div>
  </div>
  <div class="login-panel"><div class="login-card">
    <span class="demo-chip">${ic('sparkles')}Demo environment — sample data</span>
    <h1>Sign in to FactoryFlow ERP</h1>
    <p class="muted" style="margin:0 0 24px">Each employee signs in with an individual Login ID. For this demo, choose a department to preview its access.</p>
    <div class="form-grid" style="gap:14px">
      ${fld('Login ID', inp('lid', 'vikram.d', { ph: 'login id' }), { span: 12 })}
      ${fld('Password', inp('lpw', 'demo@123', { type: 'password' }), { span: 12, hint: 'Prototype only — any value is accepted' })}
      ${fld('Sign in as department', sel('lrole', Object.keys(ACCESS).map(k => [k, `${k} — ${ROLE_DESC[k]}`]), 'Admin'), { span: 12 })}
    </div>
    <button class="btn primary" style="width:100%;height:42px;margin-top:20px;font-size:14px" id="loginBtn">${ic('log-in')}Sign in</button>
    <div class="row" style="margin:18px 0;color:var(--text-3);font-size:12px"><span style="flex:1;height:1px;background:var(--border)"></span>or<span style="flex:1;height:1px;background:var(--border)"></span></div>
    <button class="btn" style="width:100%;height:42px;font-size:14px" id="enterDemo">${ic('arrow-right')}Enter demo as Administrator</button>
  </div></div>`;
  icons($('#login'));
  $('#f_lrole').onchange = e => { $('#f_lid').value = emp(ROLE_EMP[e.target.value]).login; };
  $('#loginBtn').onclick = () => enterApp($('#f_lrole').value);
  $('#enterDemo').onclick = () => enterApp('Admin');
}
function enterApp(r) {
  S.session.role = r; S.session.emp = ROLE_EMP[r]; S.session.in = true; saveStore();
  $('#login').classList.add('gone'); $('#app').classList.remove('hidden');
  setTimeout(() => { $('#login').style.display = 'none'; }, 460);
  sessionStorage.setItem('ff-in', '1');
  if (!location.hash || location.hash === '#/' || !access(parseHash().route)) go(ROLE_HOME[r]); else render();
}
ACT.logout = () => { sessionStorage.removeItem('ff-in'); location.hash = ''; location.reload(); };

/* ---------- sidebar ---------- */
const sbState = JSON.parse(localStorage.getItem('ff-sb') || '{"c":false,"closed":[]}');
function navCounts() {
  return {
    qc: S.inwards.filter(i => ['Pending QC', 'Under QC Inspection'].includes(i.status)).length,
    store: S.inwards.filter(i => i.status === 'QC Approved').length,
    finalqc: S.outputs.filter(o => o.status === 'Pending Final QC').length,
    finalstore: S.outputs.filter(o => o.status === 'FQC Approved').length,
    output: S.batches.filter(b => b.status === 'Running').length,
    inventory: S.materials.filter(m => matBalance(m.code) < m.min).length,
  };
}
function renderSidebar() {
  const counts = navCounts(); const groups = [...new Set(ROUTES.map(r => r.group))]; const e = me();
  const sb = $('#sidebar'); sb.classList.toggle('collapsed', sbState.c); document.body.classList.toggle('sb-c', sbState.c);
  const scrollTop = sb.querySelector('.sb-scroll')?.scrollTop || 0;
  sb.innerHTML = `
  <div class="sb-brand"><div class="logo">${LOGO}</div><div class="txt"><div class="t1">FactoryFlow</div><div class="t2">Manufacturing ERP</div></div><button class="collapse-btn" data-act="toggleSb" title="Collapse sidebar">${ic(sbState.c ? 'panel-left-open' : 'panel-left-close')}</button></div>
  <nav class="sb-scroll">${groups.map(g => `<div class="sb-group ${sbState.closed.includes(g) ? 'closed' : ''}"><button class="sb-group-h" data-act="toggleGroup" data-id="${g}"><span>${g}</span>${ic('chevron-down')}</button><div class="sb-items"><div>${ROUTES.filter(r => r.group === g).map(r => {
    const a = access(r.id); const c = counts[r.id];
    return `<a class="nav-item ${CUR.route === r.id ? 'active' : ''}" href="#/${r.id}" title="${r.label}" style="${a ? '' : 'opacity:.45'}">${ic(r.icon)}<span>${r.label}</span>${!a ? ic('lock', 'lock') : (c ? `<span class="count ${['qc', 'finalqc', 'inventory'].includes(r.id) ? 'hot' : ''}">${c}</span>` : '')}</a>`;
  }).join('')}</div></div></div>`).join('')}</nav>
  <div class="sb-user" data-act="userMenu">${avatar(e.code)}<div class="meta" style="min-width:0"><div class="n">${esc(e.name)}</div><div class="r">${esc(role())} · ${esc(e.desig)}</div></div><span class="meta" style="margin-left:auto;color:#6F7C8B">${ic('chevrons-up-down')}</span></div>`;
  icons(sb); const sc = sb.querySelector('.sb-scroll'); sc.scrollTop = scrollTop;
}
ACT.toggleSb = () => { if (innerWidth <= 900) { document.body.classList.remove('sb-open'); return; } sbState.c = !sbState.c; localStorage.setItem('ff-sb', JSON.stringify(sbState)); renderSidebar(); setTimeout(() => { CHARTS.forEach(c => c.resize()); placeIndicators(); }, 300); };
ACT.toggleGroup = g => { if (sbState.c) return; const i = sbState.closed.indexOf(g); i >= 0 ? sbState.closed.splice(i, 1) : sbState.closed.push(g); localStorage.setItem('ff-sb', JSON.stringify(sbState)); $$('.sb-group').forEach(el => { if (el.querySelector('.sb-group-h').dataset.id === g) el.classList.toggle('closed'); }); };
ACT.openSb = () => { if (innerWidth > 900) ACT.toggleSb(); else document.body.classList.add('sb-open'); };

/* ---------- topbar ---------- */
function renderTopbar() {
  const r = ROUTES.find(x => x.id === CUR.route); const e = me(); const unread = S.notifs.filter(n => !n.read).length;
  const d = new Date();
  $('#demoRibbon').innerHTML = `${ic('info')}<span><b>Demo environment.</b> All suppliers, employees, materials and transactions are fictional demonstration data stored in this browser.</span><button data-act="resetDemo">Reset demo data</button>`;
  $('#topbar').innerHTML = `
    <button class="icon-btn menu-btn" data-act="openSb" aria-label="Open menu">${ic('menu')}</button>
    <div class="crumbs">${ic('house')}<span>Home</span>${ic('chevron-right')}<span class="cg">${esc(r.group)}</span><span class="cg">${ic('chevron-right')}</span><b>${esc(r.label)}</b></div>
    <div class="search">${ic('search')}<input id="gsearch" placeholder="Search inward no., batch, material, invoice…" autocomplete="off"><span class="kbd">Ctrl K</span></div>
    <div class="top-right">
      <div class="top-date">${ic('calendar')}<span class="dl">${DAYS_LONG[d.getDay()]}, </span>${fDate(isoD(d))}</div>
      <button class="btn primary sm hide-sm" data-act="quickMenu">${ic('plus')}Quick action</button>
      <button class="icon-btn" data-act="openNotifs" aria-label="Notifications">${ic('bell')}${unread ? `<span class="pip">${unread}</span>` : ''}</button>
      <button class="icon-btn hide-sm" data-act="help" aria-label="Help">${ic('circle-help')}</button>
      <div class="role-pill" data-act="roleMenu">${avatar(e.code, 'sm')}<div class="meta"><div class="rn">${esc(e.name.split(' ')[0])}</div><div class="rd">${esc(role())}</div></div>${ic('chevron-down')}</div>
    </div>`;
  icons($('#topbar')); icons($('#demoRibbon')); bindSearch();
}

/* ---------- global search ---------- */
function searchIndex(q) {
  q = q.toLowerCase(); const out = [];
  const add = (grp, icon, title, sub, nav, qs) => out.push({ grp, icon, title, sub, nav, qs });
  S.inwards.filter(i => (i.id + i.poNo + i.invNo + mat(i.mat).name + i.supplier).toLowerCase().includes(q)).slice(-5).reverse().forEach(i => add('Material inward', 'truck', i.id, `${mat(i.mat).name} · ${i.supplier} · ${i.status}`, 'inward', `open=${i.id}`));
  S.batches.filter(b => (b.no + prod(b.product).name + b.reactor).toLowerCase().includes(q)).slice(-5).reverse().forEach(b => add('Production batches', 'beaker', b.no, `${prod(b.product).name} · ${b.dept} · ${b.status}`, b.dept === 'Resin' ? 'resin' : 'distillation', `batch=${b.no}`));
  S.materials.filter(m => (m.code + m.name).toLowerCase().includes(q)).slice(0, 5).forEach(m => add('Materials', 'boxes', m.name, `${m.code} · ${fQ(matBalance(m.code))} available`, 'inventory', `mat=${m.code}`));
  S.invoices.filter(v => (v.id + cust(v.customer).name).toLowerCase().includes(q)).slice(-4).forEach(v => add('Invoices', 'receipt-text', v.id, cust(v.customer).name, 'invoices', `open=${v.id}`));
  S.employees.filter(e => (e.code + e.name + e.dept).toLowerCase().includes(q)).slice(0, 4).forEach(e => add('Employees', 'user', e.name, `${e.code} · ${e.dept} · ${e.desig}`, 'employees', `open=${e.code}`));
  ROUTES.filter(r => r.label.toLowerCase().includes(q)).forEach(r => add('Pages', r.icon, r.label, r.group, r.id));
  return out;
}
function bindSearch() {
  const i = $('#gsearch'); if (!i) return; let pop = null; let sel = 0; let res = [];
  const close = () => { pop && pop.remove(); pop = null; };
  const draw = () => {
    const q = i.value.trim(); if (!q) { close(); return; } res = searchIndex(q);
    if (!pop) { pop = document.createElement('div'); pop.className = 'search-pop'; i.parentElement.appendChild(pop); }
    let g = ''; pop.innerHTML = res.length ? res.slice(0, 14).map((r, k) => { const h = r.grp !== g ? `<div class="sp-h">${r.grp}</div>` : ''; g = r.grp; return `${h}<div class="sp-i ${k === sel ? 'sel' : ''}" data-k="${k}"><span class="ic">${ic(r.icon)}</span><div><div>${esc(r.title)}</div><div class="s">${esc(r.sub)}</div></div></div>`; }).join('') : `<div class="empty-mini">No matches for “${esc(q)}”</div>`;
    icons(pop);
    pop.querySelectorAll('.sp-i').forEach(el => el.onmousedown = ev => { ev.preventDefault(); pickRes(+el.dataset.k); });
  };
  const pickRes = k => { const r = res[k]; if (!r) return; close(); i.value = ''; i.blur(); go(r.nav, r.qs ? Object.fromEntries(new URLSearchParams(r.qs)) : undefined); };
  i.oninput = () => { sel = 0; draw(); };
  i.onkeydown = e => { if (!pop) return; if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, Math.min(res.length, 14) - 1); draw(); e.preventDefault(); } if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(); e.preventDefault(); } if (e.key === 'Enter') pickRes(sel); if (e.key === 'Escape') { close(); i.blur(); } };
  i.onblur = () => setTimeout(close, 120);
}

/* ---------- menus ---------- */
ACT.roleMenu = (_, el) => {
  const e = me();
  openMenu(el, `<div style="padding:10px 10px 8px;display:flex;gap:10px;align-items:center">${avatar(e.code)}<div><div style="font-weight:600">${esc(e.name)}</div><div class="faint" style="font-size:12px">${esc(e.code)} · ${esc(e.desig)}</div></div></div><div class="sep"></div>
  <div class="mh">Preview as department</div>
  <div style="max-height:300px;overflow:auto">${Object.keys(ACCESS).map(k => `<div class="mi ${k === role() ? 'on' : ''}" data-act="switchRole" data-id="${k}">${ic(k === role() ? 'circle-check' : 'circle')}${k}<span class="sub">${Object.keys(ACCESS[k]).length} modules</span></div>`).join('')}</div>
  <div class="sep"></div><div class="mi" data-nav="employees" data-q="tab=access">${ic('shield')}Access permissions</div><div class="mi" data-act="resetDemo">${ic('rotate-ccw')}Reset demo data</div><div class="mi danger" data-act="logout">${ic('log-out')}Sign out</div>`);
};
ACT.userMenu = (_, el) => ACT.roleMenu(_, el);
ACT.switchRole = r => {
  S.session.role = r; S.session.emp = ROLE_EMP[r]; saveStore();
  toast(`Now viewing as ${r}`, `${emp(ROLE_EMP[r]).name} · ${ROLE_DESC[r]}`, 'info');
  if (!access(CUR.route)) go(ROLE_HOME[r]); else render();
};
ACT.quickMenu = (_, el) => openMenu(el, `<div class="mh">Create</div>
  <div class="mi" data-act="newInward">${ic('truck')}Material inward entry</div>
  <div class="mi" data-act="newDistIssue">${ic('test-tubes')}Distillation material issue</div>
  <div class="mi" data-act="newResinBatch">${ic('beaker')}Resin batch (multi-material)</div>
  <div class="mi" data-act="newOutput">${ic('package-check')}Production output</div>
  <div class="mi" data-act="newSO">${ic('shopping-cart')}Customer purchase order</div>
  <div class="mi" data-act="newInvoice">${ic('receipt-text')}GST invoice</div>
  <div class="mi" data-act="markAttendance">${ic('calendar-check')}Mark attendance</div>`);
ACT.resetDemo = () => confirmBox({ title: 'Reset demo data?', icon: 'rotate-ccw', text: 'All demo records you created or changed in this browser will be replaced with the original sample data set.', ok: 'Reset data', tone: 'danger-solid', onOk: () => { const r = role(); resetStore(); S.session.role = r; S.session.emp = ROLE_EMP[r]; S.session.in = true; saveStore(); toast('Demo data reset', 'Original sample data restored'); render(); } });

/* ---------- notifications ---------- */
ACT.openNotifs = () => {
  closeNotifs();
  const ov = document.createElement('div'); ov.className = 'drawer-ov'; ov.id = 'npOv'; ov.onclick = closeNotifs;
  const p = document.createElement('aside'); p.className = 'np'; p.id = 'np';
  const draw = () => {
    const unread = S.notifs.filter(n => !n.read).length;
    p.innerHTML = `<div class="d-h"><div><h2>Notifications</h2><p>${unread} unread · approvals, alerts and workflow updates</p></div><button class="btn ghost sm icon" style="margin-left:auto" data-act="closeNotifs">${ic('x')}</button></div>
    <div style="padding:10px 20px;border-bottom:1px solid var(--hairline);display:flex;gap:8px"><button class="btn xs" data-act="readAll">${ic('check-check')}Mark all read</button></div>
    <div style="flex:1;overflow:auto">${S.notifs.length ? S.notifs.slice(0, 40).map(n => `<div class="np-item ${n.read ? '' : 'unread'}" data-act="openNotif" data-id="${esc(n.id)}"><div class="li" style="padding:0;border:0;background:none"><span class="ic ${n.tone}">${ic(n.icon)}</span></div><div><div class="tt">${esc(n.title)}</div><div class="ts">${esc(n.text)}</div><div class="tm">${ago(n.at)}</div></div></div>`).join('') : '<div class="empty-mini">You are all caught up.</div>'}</div>`;
    icons(p);
  };
  draw(); p._draw = draw;
  document.body.append(ov, p); requestAnimationFrame(() => { ov.classList.add('show'); p.classList.add('show'); });
};
function closeNotifs() { const p = $('#np'), ov = $('#npOv'); if (!p) return; p.classList.remove('show'); ov.classList.remove('show'); setTimeout(() => { p.remove(); ov.remove(); }, 320); }
ACT.closeNotifs = closeNotifs;
ACT.readAll = () => { S.notifs.forEach(n => n.read = true); saveStore(); $('#np')._draw(); renderTopbar(); };
ACT.openNotif = id => { const n = S.notifs.find(x => x.id === id); if (n) { n.read = true; saveStore(); closeNotifs(); go(n.route); } };

/* ---------- help ---------- */
ACT.help = () => openModal({
  title: 'Demo walkthrough', sub: 'Follow one material through the complete plant workflow', icon: 'map', size: 'md',
  body: `<div class="timeline">${[
    ['Material Inward', 'Create an inward entry. It is saved as <b>Pending QC</b> and appears in the QC queue.', 'inward'],
    ['Quality Control', 'Inspect it, enter test results and Approve, Reject or Hold. Only approved material moves on.', 'qc'],
    ['Raw Material Store', 'Physically verify and confirm. Stock increases automatically and a lot is created.', 'store'],
    ['Resin / Distillation', 'Issue materials to a batch (Resin supports up to 15 materials). Stock decreases; batch numbers reset monthly.', 'resin'],
    ['Production Output', 'Submit the output with drum numbers. It moves to Final QC.', 'output'],
    ['Final QC → Final Store', 'Approve the finished product and confirm the store entry. Finished stock increases.', 'finalqc'],
    ['Sales & Invoice', 'Capture the customer PO and raise a GST invoice with automatic tax and amount in words.', 'sales'],
  ].map(([t, d, r], i) => `<div class="tl green"><span class="tdot"></span><div class="t1">${i + 1}. ${t}</div><div class="t3">${d}</div><button class="link-btn" style="margin-top:4px" data-nav="${r}">Open ${t.split(' /')[0].split(' →')[0]} ${ic('arrow-right')}</button></div>`).join('')}</div>
  <div class="callout neutral mt">${ic('keyboard')}<div><b>Shortcuts</b> — Ctrl K global search · Esc closes dialogs. Use the role switcher (top right) to preview department-wise access.</div></div>`,
  foot: `<button class="btn primary" data-act="closeModal">Got it</button>`,
});
