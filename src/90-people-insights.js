/* =========================================================
   Employees & Access · HR Attendance · Reports · Audit Trail · Process Flow
   ========================================================= */

/* ---------------- Employees & access ---------------- */
const EM = { tab: 'dir' };
PAGES.employees = {
  render(p) {
    if (p.tab) EM.tab = p.tab;
    const es = S.employees; const act = es.filter(e => e.status === 'Active').length;
    const stats = `<div class="mini-stats mb stagger">
      <div class="mstat"><div class="l">${ic('users')}Employees</div><div class="v"><span data-count="${es.length}">0</span></div><div class="s">${act} active · ${es.length - act} inactive</div></div>
      <div class="mstat"><div class="l">${ic('building')}Departments</div><div class="v"><span data-count="${new Set(es.map(e => e.dept)).size}">0</span></div><div class="s">Department-wise access</div></div>
      <div class="mstat"><div class="l">${ic('key-round')}Individual logins</div><div class="v"><span data-count="${es.filter(e => e.login).length}">0</span></div><div class="s">One login ID per employee</div></div>
      <div class="mstat"><div class="l">${ic('shield')}Previewing as</div><div class="v" style="font-size:18px">${esc(role())}</div><div class="s">${Object.keys(ACCESS[role()]).length} modules accessible</div></div></div>`;
    let body;
    if (EM.tab === 'dir') body = `<div class="card">${dataTable('emp', { rows: es, rowAct: 'viewEmployee', rowKey: r => r.code, ph: 'Search name, code, login…', flash: r => flashIf(r.code), text: r => r.code + r.name + r.login + r.dept + r.desig, sort: 'code', dir: 'asc',
      filters: [{ key: 'dept', label: 'Department', get: r => r.dept, options: DEPARTMENTS }, { key: 'st', label: 'Status', get: r => r.status, options: ['Active', 'Inactive'] }],
      tools: `<button class="btn sm" data-act="exportMenu" data-id="emp">${ic('download')}Export</button>`,
      columns: [{ key: 'name', label: 'Employee', render: r => `<div class="row" style="gap:10px">${avatar(r.code, 'sm')}<div class="cell-2"><span class="strong">${esc(r.name)}</span><small>${esc(r.email)}</small></div></div>` }, { key: 'code', label: 'Employee code', render: r => `<span class="mono">${r.code}</span>` }, { key: 'login', label: 'Login ID', render: r => `<span class="mono">${r.login}</span>` }, { key: 'dept', label: 'Department' }, { key: 'desig', label: 'Designation' }, { key: 'shift', label: 'Shift', render: r => SHIFTS[r.shift].name },
        { key: 'status', label: 'Status', render: r => badge(r.status) }, { key: '', label: '', sortable: false, align: 'r', render: r => `<div class="row-actions"><button class="btn xs ghost icon" data-act="editEmployee" data-id="${r.code}" title="Edit">${ic('pencil')}</button><button class="btn xs ghost icon" data-act="deleteEmployee" data-id="${r.code}" title="Delete">${ic('trash-2')}</button></div>` }] })}</div>`;
    else if (EM.tab === 'access') {
      const roles = Object.keys(ACCESS);
      body = `<div class="callout info mb">${ic('shield-check')}<div>Each employee only sees the modules permitted for their department. <b>Full</b> = create & approve, <b>View</b> = read-only. Click a department to preview the application as that role.</div></div><div class="card"><div class="tbl-wrap"><table class="tbl perm tight"><thead><tr><th style="min-width:200px">Module</th>${roles.map(r => `<th class="c" style="cursor:pointer" data-act="switchRole" data-id="${r}" title="Preview as ${r}">${r === role() ? `<span class="badge b-teal">${r}</span>` : r}</th>`).join('')}</tr></thead><tbody>${ROUTES.map(rt => `<tr><td><div class="row" style="gap:9px">${ic(rt.icon)}<span>${rt.label}</span></div></td>${roles.map(r => { const a = ACCESS[r][rt.id]; return `<td class="c">${a === 'F' ? `<span class="yes" title="Full access">${ic('circle-check')}</span>` : a === 'V' ? `<span class="view" title="View only">${ic('eye')}</span>` : `<span class="no">${ic('minus')}</span>`}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
        <div class="card-f"><div class="legend"><span><span class="yes">${ic('circle-check')}</span>Full access</span><span><span class="view" style="color:var(--info)">${ic('eye')}</span>View only</span><span>${ic('minus')}No access</span></div><span>Special rule: manual stock adjustment — Admin only</span></div></div>`;
    } else body = `<div class="grid g3">${DEPARTMENTS.map(d => { const list = es.filter(e => e.dept === d); return `<div class="card" style="padding:16px 18px"><div class="row"><div><div style="font-weight:650">${d}</div><div class="faint" style="font-size:12px">${esc(ROLE_DESC[d] || '')}</div></div><span class="tag" style="margin-left:auto">${list.length} staff</span></div><div class="row mt" style="gap:-6px">${list.slice(0, 6).map(e => `<span title="${esc(e.name)}" style="margin-right:-6px;border:2px solid #fff;border-radius:9px">${avatar(e.code, 'sm')}</span>`).join('') || '<span class="faint" style="font-size:12px">No employees</span>'}</div><div class="row mt"><button class="link-btn" data-act="switchRole" data-id="${d}">Preview as ${d} ${ic('arrow-right')}</button></div></div>`; }).join('')}</div>`;
    return pageHead('Employees & Access', 'Employee master with individual login IDs, departments and department-wise module access.', `<button class="btn primary" data-act="editEmployee">${ic('user-plus')}Add employee</button>`) + stats +
      tabs('emTabs', [['dir', `${ic('contact')}Employee directory`, es.length], ['access', `${ic('shield')}Access permissions`], ['dept', `${ic('building')}Departments`, DEPARTMENTS.length]], EM.tab) + body;
  },
  mount(p) { SEG_HANDLERS.emTabs = v => { EM.tab = v; rerender(); }; if (p.open) ACT.viewEmployee(p.open); setTimeout(() => FLASH = null, 1800); },
};
EXPORTS.emp = () => ({ name: 'FactoryFlow_employees', title: 'Employee Master', headers: ['Employee Code', 'Name', 'Login ID', 'Department', 'Designation', 'Shift', 'Phone', 'Email', 'Joined', 'Status'], rows: tableRows('emp').map(e => [e.code, e.name, e.login, e.dept, e.desig, SHIFTS[e.shift].name, e.phone, e.email, fDate(e.joined), e.status]) });
ACT.viewEmployee = code => {
  const e = emp(code); const mk = ym(today()); const sm = attSummary(code, mk); const acts = S.audit.filter(a => a.emp === code).slice(-8).reverse();
  openDrawer({ title: esc(e.name), sub: `${e.code} · ${esc(e.desig)}`, head: avatar(code, 'lg'),
    body: `<div class="row" style="margin-bottom:14px">${badge(e.status)}<span class="tag">${ic('building')}${e.dept}</span><span class="tag">${ic('clock-3')}${SHIFTS[e.shift].name}</span></div>
    ${kv([['Employee code', `<span class="mono">${e.code}</span>`], ['Login ID', `<span class="mono">${e.login}</span>`], ['Department', e.dept], ['Designation', esc(e.desig)], ['Phone', e.phone], ['Email', e.email], ['Joined', fDate(e.joined)], ['Password', '•••••••• <span class="faint">(set)</span>']])}
    <div class="sec-t">Attendance · ${MONTHS[today().getMonth()]}</div><div class="summary-bar"><div><div class="l">Present</div><div class="v">${sm.present}</div></div><div><div class="l">Absent</div><div class="v">${sm.absent}</div></div><div><div class="l">Leave</div><div class="v">${sm.leave}</div></div><div><div class="l">OT hours</div><div class="v">${sm.ot.toFixed(1)}</div></div><div><div class="l">Payable</div><div class="v">${sm.payable}</div></div></div>
    <div class="sec-t">Module access (${e.dept})</div><div class="chip-row">${Object.entries(ACCESS[e.dept] || {}).map(([r, a]) => `<span class="tag">${ic(a === 'F' ? 'circle-check' : 'eye')}${ROUTES.find(x => x.id === r).label}</span>`).join('')}</div>
    <div class="sec-t">Recent activity</div>${acts.length ? `<div class="timeline">${acts.map(a => `<div class="tl green"><span class="tdot"></span><div class="t1">${esc(a.action)}</div><div class="t2">${fDT(a.at)} · <span class="mono">${esc(a.record)}</span></div></div>`).join('')}</div>` : '<div class="empty-mini">No recorded activity</div>'}`,
    foot: `<button class="btn" data-nav="attendance" data-q="emp=${code}">${ic('calendar-check')}Attendance</button><button class="btn primary" data-act="editEmployee" data-id="${code}">${ic('pencil')}Edit</button>` });
};
ACT.editEmployee = code => {
  if (!guard('employees', 'manage employees')) return; closeDrawer(true);
  const e = code ? S.employees.find(x => x.code === code) : null;
  const nextCode = 'EMP-' + pad(Math.max(...S.employees.map(x => +x.code.slice(4))) + 1, 3);
  const m = openModal({ title: e ? `Edit employee — ${esc(e.name)}` : 'Add employee', sub: 'Every employee gets an individual login ID and password', icon: e ? 'user-pen' : 'user-plus', size: 'lg',
    body: `<form class="form-grid" id="emForm" autocomplete="off">
      ${fld('Employee code', inp('code', e ? e.code : nextCode, { ro: true, cls: 'mono' }), { span: 3, auto: true })}
      ${fld('Employee name', inp('name', e?.name || '', { req: true }), { span: 5, req: true })}
      ${fld('Employee status', `<div class="row" style="height:36px"><label class="toggle"><input type="checkbox" name="active" ${!e || e.status === 'Active' ? 'checked' : ''}><span></span></label><span id="stLbl">${!e || e.status === 'Active' ? 'Active' : 'Inactive'}</span></div>`, { span: 4 })}
      ${fld('Login ID', inp('login', e?.login || '', { req: true, cls: 'mono' }), { span: 4, req: true, id: 'lgWrap', err: 'Login ID already in use' })}
      ${fld('Password', `<div style="position:relative">${inp('pwd', e?.pwd || '', { type: 'password', req: true, ph: 'Min 6 characters' })}<button type="button" class="btn ghost sm icon" style="position:absolute;right:3px;top:3px" id="pwEye">${ic('eye')}</button></div>`, { span: 4, req: true })}
      ${fld('Department', sel('dept', DEPARTMENTS, e?.dept || '', { req: true, ph: 'Select department' }), { span: 4, req: true })}
      ${fld('Designation', inp('desig', e?.desig || '', { req: true }), { span: 4, req: true })}
      ${fld('Shift', sel('shift', Object.entries(SHIFTS).map(([k, s]) => [k, `${s.name} (${s.start}–${s.end})`]), e?.shift || 'G'), { span: 4 })}
      ${fld('Date of joining', inp('joined', e?.joined || isoD(today()), { type: 'date' }), { span: 4 })}
      ${fld('Phone', inp('phone', e?.phone || ''), { span: 6 })}
      ${fld('Email', inp('email', e?.email || ''), { span: 6 })}
    </form><div class="callout neutral mt" id="emAccess"></div>`,
    foot: `<button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="emOk">${ic('check')}${e ? 'Save changes' : 'Create employee'}</button>` });
  const f = $('#emForm', m);
  const acc = () => { const a = ACCESS[f.dept.value]; $('#emAccess', m).innerHTML = a ? `${ic('shield')}<div><b>${f.dept.value}</b> department access: ${Object.entries(a).map(([r, v]) => `${ROUTES.find(x => x.id === r).label}${v === 'V' ? ' (view)' : ''}`).join(', ')}</div>` : `${ic('shield')}<div>Select a department to see module access.</div>`; icons($('#emAccess', m)); };
  f.dept.onchange = acc; acc();
  f.active.onchange = () => $('#stLbl', m).textContent = f.active.checked ? 'Active' : 'Inactive';
  $('#pwEye', m).onclick = () => { f.pwd.type = f.pwd.type === 'password' ? 'text' : 'password'; };
  f.name.oninput = () => { if (!e) f.login.value = f.name.value.toLowerCase().trim().split(/\s+/).map((x, i) => i ? x[0] : x).join('.').replace(/[^a-z.]/g, ''); };
  $('#emOk', m).onclick = () => {
    if (!validate(f)) return; const d = formData(f);
    if (S.employees.some(x => x.login === d.login && x.code !== d.code)) { $('#lgWrap', m).classList.add('has-err'); f.login.classList.add('err'); return; }
    if (d.pwd.length < 6) { toast('Password too short', 'Use at least 6 characters', 'err'); return; }
    const rec = { code: d.code, name: d.name, login: d.login, pwd: d.pwd, dept: d.dept, desig: d.desig, shift: d.shift, joined: d.joined, phone: d.phone, email: d.email || `${d.login}@factoryflow.example`, status: d.active ? 'Active' : 'Inactive' };
    if (e) { const prev = e.status; Object.assign(e, rec); logAudit('Employee Updated', e.code, prev, rec.status, `${rec.name} · ${rec.dept}`); }
    else { S.employees.push(rec); S.att[rec.code] = {}; logAudit('Employee Created', rec.code, '—', rec.status, `${rec.name} · ${rec.dept} · login ${rec.login}`); }
    saveStore(); closeModal(); FLASH = rec.code; EM.tab = 'dir'; toast(e ? 'Employee updated' : 'Employee created', `${rec.name} (${rec.code})`); rerender();
  };
};
ACT.deleteEmployee = code => {
  if (!guard('employees', 'delete employees')) return; const e = emp(code);
  if (code === S.session.emp) { toast('Cannot delete the signed-in user', '', 'err'); return; }
  confirmBox({ title: 'Delete employee?', icon: 'trash-2', tone: 'danger-solid', text: `<b>${esc(e.name)}</b> (${code}) will be removed from the employee master. Historical transactions keep the employee code for traceability. Consider marking the employee <b>Inactive</b> instead.`, ok: 'Delete employee', onOk: () => { S.employees = S.employees.filter(x => x.code !== code); logAudit('Employee Deleted', code, 'Active', 'Deleted', e.name); saveStore(); toast('Employee deleted', e.name, 'warn'); rerender(); } });
};

/* ---------------- HR attendance ---------------- */
const ST_NAME = { P: 'Present', A: 'Absent', HD: 'Half Day', L: 'Leave', HO: 'Holiday', WO: 'Weekly Off' };
const STD_HRS = { G: 8.5, A: 8, B: 8, C: 8 };
function attCalc(rec) {
  if (!rec) return { hrs: 0, ot: 0, late: false, early: false };
  const sh = SHIFTS[rec.shift || 'G']; let hrs = 0;
  if (rec.in && rec.out) { const [a, b] = [rec.in, rec.out].map(t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; }); let d = b - a; if (d < 0) d += 1440; hrs = d / 60; }
  const toM = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const late = !!rec.in && rec.st === 'P' && ((toM(rec.in) - toM(sh.start) + 1440) % 1440) > 10 && ((toM(rec.in) - toM(sh.start) + 1440) % 1440) < 600;
  const early = !!rec.out && rec.st === 'P' && ((toM(sh.end) - toM(rec.out) + 1440) % 1440) > 10 && ((toM(sh.end) - toM(rec.out) + 1440) % 1440) < 600;
  const ot = rec.st === 'P' ? Math.max(0, hrs - STD_HRS[rec.shift || 'G']) : 0;
  return { hrs, ot: Math.round(ot * 4) / 4, late, early };
}
function monthDays(mk) { const [y, m] = mk.split('-').map(Number); const n = new Date(y, m, 0).getDate(); const T = today(); return Array.from({ length: n }, (_, i) => new Date(y, m - 1, i + 1)).filter(d => d <= T); }
function attSummary(code, mk) {
  const days = monthDays(mk); const a = S.att[code] || {}; const s = { working: 0, present: 0, absent: 0, leave: 0, half: 0, wo: 0, ho: 0, ot: 0, late: 0, payable: 0 };
  days.forEach(d => { const r = a[isoD(d)]; if (!r) return; if (r.st === 'WO') s.wo++; else if (r.st === 'HO') s.ho++; else { s.working++; if (r.st === 'P') s.present++; if (r.st === 'A') s.absent++; if (r.st === 'L') s.leave++; if (r.st === 'HD') s.half++; } const c = attCalc(r); s.ot += c.ot; if (c.late) s.late++; });
  s.payable = s.present + s.leave + s.wo + s.ho + s.half * 0.5; return s;
}
const AT = { tab: 'daily', date: '', dept: '', month: '', emp: '' };
PAGES.attendance = {
  render(p) {
    if (p.emp) { AT.emp = p.emp; AT.tab = 'cal'; }
    if (!AT.date) AT.date = isoD(today()); if (!AT.month) AT.month = ym(today()); if (!AT.emp) AT.emp = 'EMP-052';
    const prevM = ym(new Date(today().getFullYear(), today().getMonth() - 1, 1));
    const monthSel = `<select class="fsel" id="atMonth">${[ym(today()), prevM].map(k => { const [y, m] = k.split('-'); return `<option value="${k}" ${AT.month === k ? 'selected' : ''}>${MONTHS[+m - 1]} ${y}</option>`; }).join('')}</select>`;
    const deptSel = `<select class="fsel" id="atDept"><option value="">All departments</option>${DEPARTMENTS.map(d => `<option ${AT.dept === d ? 'selected' : ''}>${d}</option>`).join('')}</select>`;
    const staff = S.employees.filter(e => !AT.dept || e.dept === AT.dept);
    let body = '';
    if (AT.tab === 'daily') {
      const recs = staff.map(e => ({ e, r: (S.att[e.code] || {})[AT.date] })).filter(x => x.r);
      const c = k => recs.filter(x => x.r.st === k).length; const late = recs.filter(x => attCalc(x.r).late).length; const ot = recs.reduce((s, x) => s + attCalc(x.r).ot, 0);
      const d = pd(AT.date);
      body = `<div class="card mb" style="padding:12px 16px"><div class="row wrap"><input type="date" class="inp" id="atDate" value="${AT.date}" max="${isoD(today())}" style="width:170px"><span class="muted">${DAYS_LONG[d.getDay()]}</span>${S.holidays[AT.date] ? `<span class="badge b-violet">${ic('party-popper')}${esc(S.holidays[AT.date])}</span>` : ''}${deptSel}<div class="spacer"></div><button class="btn sm" data-act="verifyAll">${ic('check-check')}HR verify all</button><button class="btn sm" data-act="exportMenu" data-id="attDaily">${ic('download')}Export</button><button class="btn sm primary" data-act="markAttendance">${ic('plus')}Mark attendance</button></div></div>
      <div class="mini-stats mb" style="grid-template-columns:repeat(6,minmax(0,1fr))">${[['Present', c('P'), 'user-check'], ['Absent', c('A'), 'user-x'], ['Half day', c('HD'), 'contrast'], ['Leave', c('L'), 'plane'], ['Late coming', late, 'alarm-clock'], ['Overtime', ot.toFixed(1) + ' h', 'timer']].map(([l, v, i]) => `<div class="mstat"><div class="l">${ic(i)}${l}</div><div class="v">${v}</div></div>`).join('')}</div>
      <div class="card">${dataTable('attDaily', { rows: recs, ph: 'Search employee…', rowAct: 'editAtt', rowKey: x => x.e.code, text: x => x.e.code + x.e.name + x.e.dept, pageSize: 15, cls: 'tight', filters: [{ key: 'st', label: 'Status', get: x => ST_NAME[x.r.st] }],
        columns: [{ key: 'id', label: 'Emp. ID', render: x => `<span class="mono">${x.e.code}</span>`, sortVal: x => x.e.code }, { key: 'n', label: 'Employee name', render: x => `<div class="row" style="gap:8px">${avatar(x.e.code, 'sm')}<span>${esc(x.e.name)}</span></div>`, sortVal: x => x.e.name }, { key: 'd', label: 'Department', render: x => x.e.dept, sortVal: x => x.e.dept }, { key: 'dg', label: 'Designation', render: x => `<span class="muted">${esc(x.e.desig)}</span>`, sortable: false },
          { key: 'date', label: 'Date / day', render: x => `${fDateS(AT.date)} · ${DAYS[d.getDay()]}`, sortable: false }, { key: 'sh', label: 'Shift', render: x => x.r.shift, sortable: false }, { key: 'in', label: 'In', render: x => x.r.in || '—', sortVal: x => x.r.in || '' }, { key: 'out', label: 'Out', render: x => x.r.out || (x.r.st === 'P' ? '<span class="badge b-blue">On duty</span>' : '—'), sortable: false },
          { key: 'h', label: 'Total hrs', align: 'r', render: x => { const h = attCalc(x.r).hrs; return h ? h.toFixed(2) : '—'; }, sortVal: x => attCalc(x.r).hrs }, { key: 'ot', label: 'OT hrs', align: 'r', render: x => { const o = attCalc(x.r).ot; return o ? `<b>${o.toFixed(2)}</b>` : '—'; }, sortVal: x => attCalc(x.r).ot },
          { key: 'st', label: 'Status', render: x => badge(ST_NAME[x.r.st]), sortVal: x => x.r.st }, { key: 'lv', label: 'Leave', render: x => x.r.leave || '—', sortable: false }, { key: 'lt', label: 'Late / early', render: x => { const c = attCalc(x.r); return [c.late ? '<span class="badge b-amber">Late</span>' : '', c.early ? '<span class="badge b-orange">Early</span>' : ''].join(' ') || '—'; }, sortable: false },
          { key: 'sg', label: 'Sign', align: 'c', render: x => x.r.sign ? `<span style="color:var(--success)">${ic('pen-line')}</span>` : '—', sortable: false }, { key: 'vf', label: 'HR verification', render: x => x.r.verified ? badge('Verified') : `<button class="btn xs" data-act="verifyAtt" data-id="${x.e.code}">${ic('check')}Verify</button>`, sortable: false }] })}</div>`;
    } else if (AT.tab === 'reg') {
      const days = monthDays(AT.month);
      body = `<div class="card mb" style="padding:12px 16px"><div class="row wrap">${monthSel}${deptSel}<div class="legend" style="margin-left:8px">${Object.entries({ P: 'Present', A: 'Absent', HD: 'Half day', L: 'Leave', HO: 'Holiday', WO: 'Weekly off' }).map(([k, l]) => `<span><span class="att-chip ${k}">${k}</span>${l}</span>`).join('')}</div><div class="spacer"></div><button class="btn sm" data-act="exportAttReg">${ic('download')}Export CSV</button></div></div>
      <div class="card"><div class="tbl-wrap"><table class="tbl tight compact" style="font-size:12px"><thead><tr><th style="position:sticky;left:0;z-index:2;background:var(--surface-2);min-width:170px">Employee</th>${days.map(d => `<th class="c" style="padding:0 2px;${d.getDay() === 0 ? 'color:var(--text-3)' : ''}">${d.getDate()}<div style="font-size:9.5px;font-weight:500">${DAYS[d.getDay()][0]}</div></th>`).join('')}<th class="r">Work</th><th class="r">P</th><th class="r">A</th><th class="r">L</th><th class="r">HD</th><th class="r">OT h</th><th class="r">Payable</th></tr></thead>
      <tbody>${staff.map(e => { const s = attSummary(e.code, AT.month); return `<tr><td style="position:sticky;left:0;background:#fff;z-index:1"><div class="cell-2"><span>${esc(e.name)}</span><small class="mono">${e.code} · ${e.dept}</small></div></td>${days.map(d => { const r = (S.att[e.code] || {})[isoD(d)]; const k = r ? (r.st === 'HD' ? 'HD' : r.st) : 'F'; return `<td class="c" style="padding:0 2px"><span class="att-chip ${k}" title="${r ? ST_NAME[r.st] + (r.in ? ' · ' + r.in + '–' + (r.out || '') : '') : ''}">${r ? (r.st === 'L' ? (r.leave || 'L') : r.st) : '·'}</span></td>`; }).join('')}<td class="r">${s.working}</td><td class="r">${s.present}</td><td class="r">${s.absent}</td><td class="r">${s.leave}</td><td class="r">${s.half}</td><td class="r">${s.ot.toFixed(1)}</td><td class="r strong">${s.payable}</td></tr>`; }).join('')}</tbody></table></div></div>`;
    } else if (AT.tab === 'cal') {
      const days = monthDays(AT.month); const [y, mo] = AT.month.split('-').map(Number); const first = new Date(y, mo - 1, 1); const nDays = new Date(y, mo, 0).getDate();
      const s = attSummary(AT.emp, AT.month); const a = S.att[AT.emp] || {}; const T = isoD(today());
      const cells = []; const lead = (first.getDay() + 6) % 7; for (let i = 0; i < lead; i++) cells.push('<div class="day out"></div>');
      for (let dd = 1; dd <= nDays; dd++) { const k = `${y}-${pad(mo)}-${pad(dd)}`; const r = a[k]; const c = attCalc(r);
        cells.push(`<div class="day ${k === T ? 'today' : ''}" ${r ? `data-act="editAttDay" data-id="${k}" style="cursor:pointer"` : 'style="opacity:.5"'}><div class="dn"><span>${dd}</span>${r ? `<span class="att-chip ${r.st}">${r.st === 'L' ? r.leave || 'L' : r.st}</span>` : ''}</div>${r && r.in ? `<span class="faint" style="font-size:11px">${r.in}–${r.out || '…'}</span>` : r && r.remarks ? `<span class="faint" style="font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.remarks)}</span>` : ''}${c.hrs ? `<span class="hrs">${c.hrs.toFixed(1)} h${c.ot ? ` · <b style="color:var(--primary)">+${c.ot} OT</b>` : ''}${c.late ? ' · <span style="color:var(--warning)">late</span>' : ''}</span>` : ''}</div>`); }
      body = `<div class="card mb" style="padding:12px 16px"><div class="row wrap"><select class="fsel" id="atEmp">${S.employees.map(e => `<option value="${e.code}" ${AT.emp === e.code ? 'selected' : ''}>${esc(e.name)} (${e.code})</option>`).join('')}</select>${monthSel}</div></div>
      <div class="grid" style="grid-template-columns:minmax(0,1fr) 280px;gap:16px"><div class="card"><div class="card-b"><div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="dow">${d}</div>`).join('')}${cells.join('')}</div></div></div>
      <div class="card"><div class="card-h"><h3>Monthly summary</h3></div><div class="card-b">${[['Total working days', s.working], ['Present days', s.present], ['Absent days', s.absent], ['Leave days', s.leave], ['Half days', s.half], ['Weekly offs', s.wo], ['Holidays', s.ho], ['Late coming', s.late], ['Overtime hours', s.ot.toFixed(1)]].map(([l, v]) => `<div class="dl-row"><span>${l}</span><span class="v">${v}</span></div>`).join('')}<div class="dl-row" style="border-top:2px solid var(--border);margin-top:4px"><b>Payable days</b><span class="v" style="font-size:16px;color:var(--primary)">${s.payable}</span></div><div class="faint" style="font-size:11.5px;margin-top:8px">Payable = Present + Leave + Weekly off + Holiday + ½ × Half days</div></div></div></div>`;
    } else if (AT.tab === 'leave') {
      const used = t => S.leaves.filter(l => l.status === 'Approved' && l.type === t).reduce((s, l) => s + l.days, 0) + Object.values(S.att).reduce((s, a) => s + Object.values(a).filter(r => r.st === 'L' && r.leave === t).length, 0);
      body = `<div class="mini-stats mb">${['CL', 'SL', 'PL'].map(t => `<div class="mstat"><div class="l">${ic('plane')}${{ CL: 'Casual leave (CL)', SL: 'Sick leave (SL)', PL: 'Privilege leave (PL)' }[t]}</div><div class="v">${used(t)}<small>days taken · all staff</small></div><div class="s">Annual quota ${S.leaveQuota[t]} days per employee</div></div>`).join('')}<div class="mstat"><div class="l">${ic('inbox')}Pending requests</div><div class="v">${S.leaves.filter(l => l.status === 'Pending').length}</div><div class="s">Awaiting HR approval</div></div></div>
      <div class="card">${dataTable('leaves', { rows: S.leaves.slice(), ph: 'Search leave requests…', flash: r => flashIf(r.id), text: r => r.id + emp(r.emp).name + r.type + r.reason, filters: [{ key: 'st', label: 'Status', get: r => r.status }, { key: 't', label: 'Type', get: r => r.type, options: ['CL', 'SL', 'PL', 'Other'] }],
        tools: `<button class="btn sm primary" data-act="applyLeave">${ic('plus')}Apply leave</button>`,
        columns: [{ key: 'id', label: 'Request', render: r => `<span class="mono">${r.id}</span>` }, { key: 'emp', label: 'Employee', render: r => empCell(r.emp) }, { key: 'type', label: 'Leave type', render: r => `<span class="tag">${r.type}</span>` }, { key: 'from', label: 'From – to', render: r => `${fDateS(r.from)} – ${fDateS(r.to)}` }, { key: 'days', label: 'Days', align: 'r' }, { key: 'reason', label: 'Reason' }, { key: 'at', label: 'Applied', render: r => ago(r.at) }, { key: 'status', label: 'Status', render: r => badge(r.status) },
          { key: '', label: '', sortable: false, align: 'r', render: r => r.status === 'Pending' ? `<div class="row-actions"><button class="btn xs" data-act="leaveDecide" data-id="${r.id}|Approved">${ic('check')}Approve</button><button class="btn xs danger" data-act="leaveDecide" data-id="${r.id}|Rejected">${ic('x')}</button></div>` : '' }] })}</div>`;
    } else {
      const rows = DEPARTMENTS.map(d => { const es = S.employees.filter(e => e.dept === d); const sums = es.map(e => attSummary(e.code, AT.month)); const t = k => sums.reduce((s, x) => s + x[k], 0); const w = t('working'); return { d, n: es.length, w, p: t('present'), a: t('absent'), l: t('leave'), h: t('half'), ot: t('ot'), late: t('late'), pct: w ? (t('present') + t('half') * .5) / w * 100 : 0 }; });
      window._attRep = rows;
      body = `<div class="card mb" style="padding:12px 16px"><div class="row">${monthSel}<div class="spacer"></div><button class="btn sm" data-act="exportAttRep">${ic('download')}Export CSV</button><button class="btn sm" data-act="printAttRep">${ic('printer')}Print</button></div></div>
      <div class="card mb"><div class="card-h"><div><h3>Attendance rate by department</h3><div class="sub">(Present + ½ half days) ÷ working days</div></div></div><div class="card-b"><div class="chart-box sm"><canvas id="cAtt"></canvas></div></div></div>
      <div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Department</th><th class="r">Employees</th><th class="r">Working days</th><th class="r">Present</th><th class="r">Absent</th><th class="r">Leave</th><th class="r">Half days</th><th class="r">Late</th><th class="r">OT hours</th><th class="r">Attendance %</th></tr></thead><tbody>${rows.map(r => `<tr><td class="strong">${r.d}</td><td class="r">${r.n}</td><td class="r">${r.w}</td><td class="r">${r.p}</td><td class="r">${r.a}</td><td class="r">${r.l}</td><td class="r">${r.h}</td><td class="r">${r.late}</td><td class="r">${r.ot.toFixed(1)}</td><td class="r"><div class="alert-level" style="justify-content:flex-end"><div class="meter" style="width:60px"><i data-w="${r.pct}"></i></div><b>${r.pct.toFixed(1)}%</b></div></td></tr>`).join('')}</tbody></table></div></div>`;
    }
    return pageHead('HR Attendance', 'Daily attendance, monthly register and calendar, leave management and automatic monthly calculations.', '') +
      tabs('atTabs', [['daily', `${ic('calendar-check')}Daily attendance`], ['reg', `${ic('table-2')}Attendance register`], ['cal', `${ic('calendar-days')}Monthly calendar`], ['leave', `${ic('plane')}Leave management`, S.leaves.filter(l => l.status === 'Pending').length], ['rep', `${ic('chart-column')}Attendance reports`]], AT.tab) + body;
  },
  mount() {
    SEG_HANDLERS.atTabs = v => { AT.tab = v; rerender(); };
    const on = (id, k) => { const el = $(id); if (el) el.onchange = () => { AT[k] = el.value; rerender(); }; };
    on('#atDate', 'date'); on('#atDept', 'dept'); on('#atMonth', 'month'); on('#atEmp', 'emp');
    if (AT.tab === 'rep' && window._attRep) mkChart('cAtt', { type: 'bar', data: { labels: window._attRep.map(r => r.d), datasets: [{ label: 'Attendance %', data: window._attRep.map(r => +r.pct.toFixed(1)), backgroundColor: SER[0], hoverBackgroundColor: '#0B7A61', maxBarThickness: 30 }] }, options: { layout: { padding: { top: 18 } }, scales: { x: { grid: { display: false }, ticks: { autoSkip: false, maxRotation: 0, color: '#5C6876', font: { size: 11 } } }, y: { beginAtZero: true, max: 112, ticks: { stepSize: 25, callback: v => v <= 100 ? v + '%' : '' } } }, plugins: { barTrack: { on: false }, barLabels: { on: true, fmt: v => Math.round(v) + '%' }, tooltip: { fmt: v => v + '%' } } } });
    setTimeout(() => FLASH = null, 1800);
  },
};
EXPORTS.attDaily = () => ({ name: `FactoryFlow_attendance_${AT.date}`, title: `Daily Attendance — ${fDate(AT.date)}`, headers: ['Employee ID', 'Name', 'Department', 'Designation', 'Date', 'Day', 'Shift', 'In', 'Out', 'Total Hours', 'OT Hours', 'Status', 'Leave Type', 'Late', 'Early Going', 'Weekly Off', 'Holiday', 'Remarks', 'Signature', 'HR Verified'],
  rows: tableRows('attDaily').map(({ e, r }) => { const c = attCalc(r); return [e.code, e.name, e.dept, e.desig, fDate(AT.date), DAYS_LONG[pd(AT.date).getDay()], r.shift, r.in || '', r.out || '', c.hrs.toFixed(2), c.ot.toFixed(2), ST_NAME[r.st], r.leave || '', c.late ? 'Yes' : 'No', c.early ? 'Yes' : 'No', r.st === 'WO' ? 'Yes' : 'No', r.st === 'HO' ? 'Yes' : 'No', r.remarks || '', r.sign ? 'Yes' : 'No', r.verified ? 'Yes' : 'No']; }) });
ACT.exportAttReg = () => { const days = monthDays(AT.month); exportCSV(`FactoryFlow_attendance_register_${AT.month}`, ['Employee ID', 'Name', 'Department', ...days.map(d => String(d.getDate())), 'Working Days', 'Present', 'Absent', 'Leave', 'Half Days', 'OT Hours', 'Payable Days'], S.employees.filter(e => !AT.dept || e.dept === AT.dept).map(e => { const s = attSummary(e.code, AT.month); return [e.code, e.name, e.dept, ...days.map(d => (S.att[e.code] || {})[isoD(d)]?.st || ''), s.working, s.present, s.absent, s.leave, s.half, s.ot.toFixed(1), s.payable]; })); };
const attRepRows = () => window._attRep.map(r => [r.d, r.n, r.w, r.p, r.a, r.l, r.h, r.late, r.ot.toFixed(1), r.pct.toFixed(1) + '%']);
const ATT_REP_H = ['Department', 'Employees', 'Working Days', 'Present', 'Absent', 'Leave', 'Half Days', 'Late', 'OT Hours', 'Attendance %'];
ACT.exportAttRep = () => exportCSV(`FactoryFlow_attendance_report_${AT.month}`, ATT_REP_H, attRepRows());
ACT.printAttRep = () => printTable('Attendance Report', ATT_REP_H, attRepRows(), AT.month);
ACT.verifyAtt = code => { if (!guard('attendance', 'verify attendance')) return; const r = S.att[code][AT.date]; r.verified = true; saveStore(); toast('Attendance verified', `${emp(code).name} · ${fDate(AT.date)}`); rerender(); };
ACT.verifyAll = () => { if (!guard('attendance', 'verify attendance')) return; let n = 0; S.employees.forEach(e => { const r = (S.att[e.code] || {})[AT.date]; if (r && !r.verified) { r.verified = true; n++; } }); logAudit('Attendance Verified', fDate(AT.date), 'Unverified', 'Verified', `${n} records verified by HR`); saveStore(); toast('HR verification complete', `${n} records verified for ${fDate(AT.date)}`); rerender(); };
ACT.editAtt = code => ACT.markAttendance(code, AT.date);
ACT.editAttDay = k => ACT.markAttendance(AT.emp, k);
ACT.markAttendance = (code, date) => {
  if (!access('attendance')) { go('attendance'); return; }
  if (!guard('attendance', 'mark attendance')) return;
  const d0 = date || isoD(today()); const e0 = code || ''; const r0 = e0 ? (S.att[e0] || {})[d0] : null;
  const m = openModal({ title: r0 ? 'Edit attendance' : 'Mark attendance', sub: 'Working hours, overtime, late coming and early going are calculated automatically', icon: 'calendar-check', size: 'lg',
    body: `<form class="form-grid" id="atForm">
      ${fld('Employee', sel('emp', S.employees.map(e => [e.code, `${e.name} (${e.code}) · ${e.dept}`]), e0, { req: true, ph: 'Select employee' }), { span: 6, req: true })}
      ${fld('Date', inp('date', d0, { type: 'date', req: true, max: isoD(today()) }), { span: 3, req: true })}
      ${fld('Day', inp('day', DAYS_LONG[pd(d0).getDay()], { ro: true }), { span: 3, auto: true })}
      ${fld('Shift', sel('shift', Object.entries(SHIFTS).map(([k, s]) => [k, `${s.name} (${s.start}–${s.end})`]), r0?.shift || emp(e0).shift || 'G'), { span: 4 })}
      ${fld('Attendance status', sel('st', Object.entries(ST_NAME), r0?.st || 'P', { req: true }), { span: 4, req: true })}
      ${fld('Leave type', sel('leave', ['CL', 'SL', 'PL', 'Other'], r0?.leave || '', { ph: '—' }), { span: 4 })}
      ${fld('In time', inp('in', r0?.in || SHIFTS[r0?.shift || emp(e0).shift || 'G'].start, { type: 'time' }), { span: 3 })}
      ${fld('Out time', inp('out', r0?.out || '', { type: 'time' }), { span: 3 })}
      ${fld('Total working hours', inp('hrs', '', { ro: true }), { span: 3, auto: true })}
      ${fld('Overtime hours', inp('ot', '', { ro: true }), { span: 3, auto: true })}
      <div class="fg s12"><div class="row wrap" id="atFlags" style="gap:8px"></div></div>
      ${fld('Remarks', inp('remarks', r0?.remarks || ''), { span: 12 })}
      <div class="fg s6"><label class="check"><input type="checkbox" name="sign" ${r0?.sign ? 'checked' : ''}> Employee signature (manual register)</label></div>
      <div class="fg s6"><label class="check"><input type="checkbox" name="verified" ${r0?.verified ? 'checked' : ''}> HR / reporting person verification</label></div>
    </form>`,
    foot: `<button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="atOk">${ic('check')}Save attendance</button>` });
  const f = $('#atForm', m);
  const upd = () => {
    f.day.value = f.date.value ? DAYS_LONG[pd(f.date.value).getDay()] : '';
    const r = { st: f.st.value, shift: f.shift.value, in: f.in.value, out: f.out.value }; const c = attCalc(r);
    f.hrs.value = c.hrs ? c.hrs.toFixed(2) + ' h' : ''; f.ot.value = c.ot ? c.ot.toFixed(2) + ' h' : '0';
    const off = ['A', 'L', 'HO', 'WO'].includes(f.st.value); f.in.disabled = off; f.out.disabled = off; f.leave.disabled = f.st.value !== 'L';
    $('#atFlags', m).innerHTML = [c.late ? badge('Low', 'Late coming') : '', c.early ? badge('Reorder', 'Early going') : '', f.st.value === 'WO' ? badge('Weekly Off') : '', f.st.value === 'HO' ? badge('Holiday') : '', c.ot ? badge('Approved', `Overtime ${c.ot} h`) : ''].join('') || '<span class="faint" style="font-size:12px">No exceptions</span>';
  };
  ['st', 'shift', 'in', 'out', 'date'].forEach(k => f[k].addEventListener('input', upd)); ['st', 'shift'].forEach(k => f[k].addEventListener('change', upd));
  f.emp.onchange = () => { f.shift.value = emp(f.emp.value).shift || 'G'; const r = (S.att[f.emp.value] || {})[f.date.value]; if (r) { f.st.value = r.st; f.in.value = r.in || ''; f.out.value = r.out || ''; } upd(); };
  upd();
  $('#atOk', m).onclick = () => {
    if (!validate(f)) return; const d = formData(f);
    if (d.st === 'L' && !d.leave) { toast('Select leave type', 'CL, SL, PL or Other', 'err'); return; }
    if (['P', 'HD'].includes(d.st) && !d.in) { toast('In time required', 'Enter in time for present / half day', 'err'); return; }
    S.att[d.emp] = S.att[d.emp] || {}; const prev = S.att[d.emp][d.date];
    S.att[d.emp][d.date] = { st: d.st, shift: d.shift, in: ['P', 'HD'].includes(d.st) ? d.in : '', out: ['P', 'HD'].includes(d.st) ? d.out : '', leave: d.st === 'L' ? d.leave : null, remarks: d.remarks, sign: d.sign, verified: d.verified };
    logAudit('Attendance Marked', `${d.emp} · ${fDate(d.date)}`, prev ? ST_NAME[prev.st] : '—', ST_NAME[d.st], d.remarks);
    saveStore(); closeModal(); AT.date = d.date; toast('Attendance saved', `${emp(d.emp).name} · ${ST_NAME[d.st]} · ${fDate(d.date)}`); if (CUR.route === 'attendance') rerender(); else go('attendance');
  };
};
ACT.applyLeave = () => {
  const m = openModal({ title: 'Apply leave', icon: 'plane', size: 'md', body: `<form class="form-grid" id="lvForm">${fld('Employee', sel('emp', S.employees.filter(e => e.status === 'Active').map(e => [e.code, `${e.name} (${e.code})`]), me().code, { req: true }), { span: 12, req: true })}${fld('Leave type', sel('type', ['CL', 'SL', 'PL', 'Other'], 'CL'), { span: 4 })}${fld('From', inp('from', isoD(addDays(today(), 1)), { type: 'date', req: true }), { span: 4, req: true })}${fld('To', inp('to', isoD(addDays(today(), 1)), { type: 'date', req: true }), { span: 4, req: true })}${fld('Reason', inp('reason', '', { req: true }), { span: 12, req: true })}</form>`,
    foot: `<button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="lvOk">${ic('send')}Submit request</button>` });
  const f = $('#lvForm', m);
  $('#lvOk', m).onclick = () => { if (!validate(f)) return; const d = formData(f); const days = Math.round((pd(d.to) - pd(d.from)) / 864e5) + 1; if (days < 1) { toast('Invalid dates', 'To date must be on or after From date', 'err'); return; }
    const id = 'LV-' + pad(42 + S.leaves.length - 6, 3); S.leaves.unshift({ id, emp: d.emp, type: d.type, from: d.from, to: d.to, days, reason: d.reason, status: 'Pending', at: nowDT() });
    logAudit('Leave Applied', id, '—', 'Pending', `${emp(d.emp).name} · ${d.type} · ${days} day(s)`); pushNotif('calendar-check', 'gray', 'Leave request pending', `${emp(d.emp).name} requested ${days} day ${d.type}`, 'attendance'); saveStore(); closeModal(); FLASH = id; AT.tab = 'leave'; toast('Leave request submitted', `${id} · awaiting HR approval`); if (CUR.route === 'attendance') rerender(); else go('attendance'); };
};
ACT.leaveDecide = id => {
  const [lid, dec] = id.split('|'); if (!guard('attendance', 'approve leave')) return; const l = S.leaves.find(x => x.id === lid); l.status = dec;
  if (dec === 'Approved') for (let d = pd(l.from); d <= pd(l.to); d = addDays(d, 1)) { if (d <= today()) { S.att[l.emp] = S.att[l.emp] || {}; S.att[l.emp][isoD(d)] = { st: 'L', leave: l.type, shift: emp(l.emp).shift, remarks: 'Leave approved', verified: true }; } }
  logAudit('Leave ' + dec, lid, 'Pending', dec, `${emp(l.emp).name} · ${l.type} · ${l.days} day(s)`); saveStore(); toast(`Leave ${dec.toLowerCase()}`, `${emp(l.emp).name} · ${l.type}`, dec === 'Approved' ? 'ok' : 'warn'); rerender();
};

/* ---------------- Reports ---------------- */
const RP = { id: 'dept', from: '', to: '' };
const rIn = s => { const k = dayKey(s); return (!RP.from || k >= RP.from) && (!RP.to || k <= RP.to); };
const REPORTS = [
  { id: 'dept', g: 'Operations', n: 'Department-wise', i: 'building', build() { const rows = DEPARTMENTS.map(d => { const a = S.audit.filter(x => x.dept === d && rIn(x.at)); return [d, a.length, a.filter(x => /Approved|Confirmed|Verified/.test(x.action)).length, a.filter(x => /Reject/.test(x.action)).length, S.employees.filter(e => e.dept === d).length]; }).filter(r => r[1] || r[4]); return { h: ['Department', 'Transactions', 'Approvals / confirmations', 'Rejections', 'Employees'], rows, chart: [rows.map(r => r[0]), rows.map(r => r[1]), 'Transactions'] }; } },
  { id: 'mat', g: 'Operations', n: 'Material-wise', i: 'boxes', build() { const rows = S.materials.map(m => [m.name, m.code, S.inwards.filter(i => i.mat === m.code && rIn(i.at)).reduce((s, i) => s + i.qty, 0), S.issues.filter(x => x.mat === m.code && rIn(x.at)).reduce((s, x) => s + x.qty, 0), matBalance(m.code)]); return { h: ['Material', 'Code', 'Inward (kg)', 'Consumed (kg)', 'Balance (kg)'], rows, chart: [rows.map(r => r[0]), rows.map(r => r[3]), 'Consumed'] }; } },
  { id: 'batch', g: 'Operations', n: 'Batch-wise', i: 'hash', build() { const rows = S.batches.filter(b => rIn(b.startAt)).slice().reverse().map(b => { const o = S.outputs.find(x => x.batch === b.no); const inp = issuedQty(b.no); return [b.no, b.dept, prod(b.product).name, b.reactor, inp, o ? o.qty : 0, o && inp ? (o.qty / inp * 100).toFixed(1) + '%' : '—', b.status]; }); return { h: ['Batch No', 'Department', 'Product', 'Reactor', 'Input (kg)', 'Output (kg)', 'Yield', 'Status'], rows, chart: [rows.slice(0, 14).reverse().map(r => r[0]), rows.slice(0, 14).reverse().map(r => r[5]), 'Output'] }; } },
  { id: 'empr', g: 'Operations', n: 'Employee-wise', i: 'user', build() { const rows = S.employees.map(e => { const a = S.audit.filter(x => x.emp === e.code && rIn(x.at)); return [e.name, e.code, e.dept, a.length, a.length ? fDT(a[a.length - 1].at) : '—']; }).filter(r => r[3]).sort((a, b) => b[3] - a[3]); return { h: ['Employee', 'Code', 'Department', 'Transactions', 'Last activity'], rows, chart: [rows.slice(0, 12).map(r => r[0]), rows.slice(0, 12).map(r => r[3]), 'Transactions'] }; } },
  { id: 'date', g: 'Operations', n: 'Date-wise', i: 'calendar', build() { const days = [...new Set([...S.inwards.map(i => dayKey(i.at)), ...S.issues.map(x => dayKey(x.at)), ...S.outputs.map(o => dayKey(o.at))])].filter(k => (!RP.from || k >= RP.from) && (!RP.to || k <= RP.to)).sort(); const rows = days.map(k => [fDate(k), S.inwards.filter(i => dayKey(i.at) === k).reduce((s, i) => s + i.qty, 0), S.issues.filter(x => dayKey(x.at) === k).reduce((s, x) => s + x.qty, 0), S.outputs.filter(o => dayKey(o.at) === k).reduce((s, o) => s + o.qty, 0), -S.fgTx.filter(t => t.qty < 0 && dayKey(t.at) === k).reduce((s, t) => s + t.qty, 0)]); return { h: ['Date', 'Inward (kg)', 'Consumed (kg)', 'Output (kg)', 'Dispatched (kg)'], rows: rows.reverse(), chart: [rows.slice(0, 21).reverse().map(r => r[0].slice(0, 6)), rows.slice(0, 21).reverse().map(r => r[3]), 'Output'] }; } },
  { id: 'sup', g: 'Operations', n: 'Supplier-wise', i: 'truck', build() { const rows = SUPPLIERS.map(s => { const a = S.inwards.filter(i => i.supplier === s.name && rIn(i.at)); const rej = a.filter(i => i.status === 'Rejected').length; return [s.name, s.city, a.length, a.reduce((t, i) => t + i.qty, 0), fINR0(a.reduce((t, i) => t + i.total, 0)), rej, a.length ? (rej / a.length * 100).toFixed(1) + '%' : '0%']; }); return { h: ['Supplier', 'City', 'Deliveries', 'Quantity (kg)', 'Value', 'Rejections', 'Rejection %'], rows, chart: [rows.map(r => r[0].split(' ')[0]), rows.map(r => r[3]), 'Quantity'] }; } },
  { id: 'prod', g: 'Production & quality', n: 'Production', i: 'factory', build() { const rows = PRODUCTS.map(p => { const bs = S.batches.filter(b => b.product === p.code && rIn(b.startAt)); const outs = S.outputs.filter(o => o.product === p.code && rIn(o.at)); const inp = outs.reduce((s, o) => s + issuedQty(o.batch), 0); const out = outs.reduce((s, o) => s + o.qty, 0); return [p.name, p.dept, bs.length, inp, out, inp ? (out / inp * 100).toFixed(1) + '%' : '—']; }); return { h: ['Product', 'Department', 'Batches', 'Input (kg)', 'Output (kg)', 'Yield'], rows, chart: [rows.map(r => r[0].replace(/ [A-Z]{2}-\d+$/, '')), rows.map(r => r[4]), 'Output'] }; } },
  { id: 'qc', g: 'Production & quality', n: 'QC', i: 'flask-conical', build() { const a = S.inwards.filter(i => i.qc && rIn(i.qc.at)); const emps = [...new Set(a.map(i => i.qc.emp))]; const rows = emps.map(c => { const x = a.filter(i => i.qc.emp === c); const tat = x.reduce((s, i) => s + (pd(i.qc.at) - pd(i.at)) / 36e5, 0) / x.length; return [emp(c).name, x.length, x.filter(i => i.qc.decision === 'QC Approved').length, x.filter(i => i.qc.decision === 'Rejected').length, x.filter(i => i.qc.decision === 'Hold').length, tat.toFixed(1) + ' h']; }); return { h: ['QC employee', 'Inspections', 'Approved', 'Rejected', 'Hold', 'Avg turnaround'], rows, chart: [rows.map(r => r[0]), rows.map(r => r[1]), 'Inspections'] }; } },
  { id: 'rm', g: 'Stock', n: 'Raw material stock', i: 'warehouse', build() { const rows = S.materials.map(m => { const b = matBalance(m.code); return [m.name, m.code, m.loc, b, m.min, stockLevel(b, m.min), fINR0(b * m.price)]; }); return { h: ['Material', 'Code', 'Location', 'Balance (kg)', 'Min stock', 'Level', 'Value'], rows, chart: [rows.map(r => r[0]), rows.map(r => r[3]), 'Balance'] }; } },
  { id: 'fg', g: 'Stock', n: 'Finished goods', i: 'package', build() { const rows = PRODUCTS.map(p => [p.name, p.code, S.fgTx.filter(t => t.product === p.code && t.qty > 0 && rIn(t.at)).reduce((s, t) => s + t.qty, 0), -S.fgTx.filter(t => t.product === p.code && t.qty < 0 && rIn(t.at)).reduce((s, t) => s + t.qty, 0), fgAvail(p.code), Math.ceil(fgAvail(p.code) / p.drum)]); return { h: ['Product', 'Code', 'Received (kg)', 'Dispatched (kg)', 'Available (kg)', 'Drums'], rows, chart: [rows.map(r => r[0].replace(/ [A-Z]{2}-\d+$/, '')), rows.map(r => r[4]), 'Available'] }; } },
  { id: 'att', g: 'People & commercial', n: 'Attendance', i: 'calendar-check', build() { const mk = ym(today()); const rows = DEPARTMENTS.map(d => { const s = S.employees.filter(e => e.dept === d).map(e => attSummary(e.code, mk)); const w = s.reduce((a, x) => a + x.working, 0); const p = s.reduce((a, x) => a + x.present + x.half * .5, 0); return [d, s.length, w, s.reduce((a, x) => a + x.present, 0), s.reduce((a, x) => a + x.absent, 0), s.reduce((a, x) => a + x.leave, 0), s.reduce((a, x) => a + x.ot, 0).toFixed(1), w ? (p / w * 100).toFixed(1) : '0']; }); return { h: ['Department', 'Employees', 'Working days', 'Present', 'Absent', 'Leave', 'OT hours', 'Attendance %'], rows, chart: [rows.map(r => r[0]), rows.map(r => +r[7]), 'Attendance %'], note: 'Current month to date' }; } },
  { id: 'sales', g: 'People & commercial', n: 'Sales', i: 'shopping-cart', build() { const rows = S.customers.map(c => { const so = S.salesOrders.filter(x => x.customer === c.code && rIn(x.at)); return [c.name, c.state, so.length, so.reduce((s, x) => s + x.items.reduce((a, i) => a + +i.qty, 0), 0), so.reduce((s, x) => s + soTotals(x).grand, 0)]; }).filter(r => r[2]); return { h: ['Customer', 'State', 'Orders', 'Quantity (kg)', 'Order value (₹)'], rows, chart: [rows.map(r => r[0].split(' ')[0]), rows.map(r => r[4]), 'Order value'], money: true }; } },
  { id: 'inv', g: 'People & commercial', n: 'Invoice', i: 'receipt-text', build() { const rows = S.invoices.filter(v => rIn(v.at)).slice().reverse().map(v => { const t = invTotals(v); return [v.id, fDate(v.date), cust(v.customer).name, t.taxable, t.cgst + t.sgst, t.igst, t.grand, invStatus(v)]; }); return { h: ['Invoice', 'Date', 'Customer', 'Taxable (₹)', 'CGST+SGST (₹)', 'IGST (₹)', 'Grand total (₹)', 'Status'], rows, chart: [rows.slice(0, 14).reverse().map(r => r[0].slice(-4)), rows.slice(0, 14).reverse().map(r => r[6]), 'Grand total'], money: true }; } },
];
PAGES.reports = {
  render(p) {
    if (p.r) RP.id = p.r; if (!RP.from) { RP.from = isoD(new Date(today().getFullYear(), today().getMonth() - 1, 1)); RP.to = isoD(today()); }
    const r = REPORTS.find(x => x.id === RP.id); const d = r.build(); window._rep = d;
    const groups = [...new Set(REPORTS.map(x => x.g))];
    return pageHead('Reports & Analytics', 'Department, material, batch, employee, date, supplier, production, QC, stock, attendance, sales and invoice reports — with filters, charts and export.', '') + `
    <div class="rep-layout"><div class="card rep-nav">${groups.map(g => `<div class="rh">${g}</div>${REPORTS.filter(x => x.g === g).map(x => `<div class="ri ${x.id === RP.id ? 'on' : ''}" data-act="repSel" data-id="${x.id}">${ic(x.i)}${x.n} report</div>`).join('')}`).join('')}</div>
    <div><div class="card mb"><div class="card-b"><div class="row wrap" style="gap:10px"><h3 style="margin:0;font-size:16px;font-family:var(--display)">${r.n} report</h3><span class="tag">${d.rows.length} rows</span>${d.note ? `<span class="faint" style="font-size:12px">${d.note}</span>` : ''}<div class="spacer"></div><span class="faint" style="font-size:12.5px">From</span><input type="date" class="inp" id="rFrom" value="${RP.from}" style="width:150px"><span class="faint" style="font-size:12.5px">to</span><input type="date" class="inp" id="rTo" value="${RP.to}" style="width:150px">
      <button class="btn sm" data-act="repExport" data-id="csv">${ic('file-text')}CSV</button><button class="btn sm" data-act="repExport" data-id="xls">${ic('sheet')}Excel</button><button class="btn sm" data-act="repExport" data-id="pdf">${ic('file-down')}PDF</button><button class="btn sm primary" data-act="repExport" data-id="print">${ic('printer')}Print</button></div></div></div>
      <div class="card mb"><div class="card-h"><div><h3>${esc(d.chart[2])}</h3><div class="sub">${r.n} · ${fDate(RP.from)} – ${fDate(RP.to)}</div></div></div><div class="card-b"><div class="chart-box sm"><canvas id="cRep"></canvas></div></div></div>
      <div class="card">${dataTable('rep_' + r.id, { rows: d.rows, ph: 'Search report…', text: x => x.join(' '), pageSize: 12, columns: d.h.map((h, i) => ({ key: String(i), label: h, align: typeof d.rows[0]?.[i] === 'number' ? 'r' : '', render: x => typeof x[i] === 'number' ? (d.money && i >= 3 ? fINR0(x[i]) : fN(x[i])) : TONES[x[i]] ? badge(x[i]) : esc(x[i]), sortVal: x => x[i] })) })}</div></div></div>`;
  },
  mount() {
    $('#rFrom').onchange = e => { RP.from = e.target.value; rerender(); }; $('#rTo').onchange = e => { RP.to = e.target.value; rerender(); };
    const [l, v, n] = window._rep.chart; const hz = l.length > 8; if (hz) $('#cRep').parentElement.style.height = Math.max(240, l.length * 28 + 16) + 'px';
    mkChart('cRep', { type: 'bar', data: { labels: hz ? l : l.map(x => wrapLbl(String(x))), datasets: [{ label: n, data: v, backgroundColor: SER[0], hoverBackgroundColor: '#0B7A61', maxBarThickness: hz ? 14 : 36, barPercentage: hz ? .72 : .86 }] },
      options: { indexAxis: hz ? 'y' : 'x', layout: { padding: { top: hz ? 0 : 18 } }, scales: { x: hz ? { display: false, beginAtZero: true, grace: '16%' } : { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: false, color: '#5C6876', font: { size: 11 } } }, y: hz ? { grid: { display: false }, ticks: { color: '#3B4754', font: { size: 11 }, autoSkip: false } } : { beginAtZero: true, grace: '8%', ticks: { maxTicksLimit: 5, callback: x => window._rep.money ? '₹' + kfmt(x) : kfmt(x) } } },
        plugins: { barTrack: { on: hz }, barLabels: { on: true, fmt: x => window._rep.money ? '₹' + kfmt(x) : fN(x) }, tooltip: { fmt: x => window._rep.money ? fINR0(x) : fN(x) } } } });
  },
};
ACT.repSel = id => { RP.id = id; rerender(); };
ACT.repExport = t => { const r = REPORTS.find(x => x.id === RP.id); const d = window._rep; const rows = d.rows.map(x => x.map(c => typeof c === 'number' ? Math.round(c * 100) / 100 : c)); const name = `FactoryFlow_${r.n.replace(/\W+/g, '_')}_report`; const sub = `${fDate(RP.from)} – ${fDate(RP.to)}`;
  if (t === 'csv') exportCSV(name, d.h, rows); else if (t === 'xls') exportExcel(name, d.h, rows, `${r.n} report · ${sub}`); else if (t === 'pdf') exportPDF(name, `${r.n} Report`, d.h, rows, sub); else printTable(`${r.n} Report`, d.h, rows, sub); };

/* ---------------- Audit trail ---------------- */
const AU = { view: 'table', from: '', to: '' };
PAGES.audit = {
  render() {
    const rows = S.audit.filter(a => (!AU.from || dayKey(a.at) >= AU.from) && (!AU.to || dayKey(a.at) <= AU.to)).slice().reverse();
    const T = isoD(today());
    const stats = `<div class="mini-stats mb stagger"><div class="mstat"><div class="l">${ic('history')}Recorded events</div><div class="v"><span data-count="${S.audit.length}">0</span></div><div class="s">Since system start</div></div><div class="mstat"><div class="l">${ic('calendar')}Today</div><div class="v"><span data-count="${S.audit.filter(a => dayKey(a.at) === T).length}">0</span></div><div class="s">Events logged today</div></div><div class="mstat"><div class="l">${ic('badge-check')}Approvals</div><div class="v"><span data-count="${S.audit.filter(a => /Approved|Confirmed/.test(a.action)).length}">0</span></div><div class="s">QC, store & final store</div></div><div class="mstat"><div class="l">${ic('octagon-x')}Rejections & holds</div><div class="v"><span data-count="${S.audit.filter(a => /Reject|Hold/.test(a.action)).length}">0</span></div><div class="s">Fully traceable</div></div></div>`;
    const filters = [{ key: 'd', label: 'Department', get: a => a.dept }, { key: 'a', label: 'Action', get: a => a.action }, { key: 'e', label: 'Employee', get: a => a.empName }];
    const bar = `<div class="card mb" style="padding:12px 16px"><div class="row wrap">${seg('auView', [['table', 'Table'], ['timeline', 'Timeline']], AU.view)}<span class="faint" style="font-size:12.5px;margin-left:8px">From</span><input type="date" class="inp" id="auFrom" value="${AU.from}" style="width:150px"><span class="faint" style="font-size:12.5px">to</span><input type="date" class="inp" id="auTo" value="${AU.to}" style="width:150px"><div class="spacer"></div><span class="callout ok" style="padding:6px 10px">${ic('lock')}<span>Append-only log — entries cannot be edited</span></span></div></div>`;
    let body;
    if (AU.view === 'table') body = `<div class="card">${dataTable('audit', { rows, ph: 'Search employee, record, batch, remarks…', text: a => a.empName + a.emp + a.dept + a.action + a.record + a.batch + a.remarks + a.prev + a.next, filters, pageSize: 15, tools: `<button class="btn sm" data-act="exportMenu" data-id="audit">${ic('download')}Export</button>`,
      columns: [{ key: 'at', label: 'Date', render: a => fDate(a.at) }, { key: 't', label: 'Time', render: a => `<span class="mono">${fTime(a.at)}</span>`, sortVal: a => a.at }, { key: 'empName', label: 'Employee', render: a => `<div class="cell-2"><span>${esc(a.empName)}</span><small class="mono">${a.emp}</small></div>` }, { key: 'dept', label: 'Department' }, { key: 'action', label: 'Action', render: a => `<span class="strong">${esc(a.action)}</span>` }, { key: 'record', label: 'Related record', render: a => `<span class="mono">${esc(a.record)}</span>` }, { key: 'batch', label: 'Batch no.', render: a => a.batch ? `<span class="mono">${esc(a.batch)}</span>` : '<span class="faint">—</span>' },
        { key: 'chg', label: 'Previous → new status', render: a => `<div class="row" style="gap:6px">${a.prev && a.prev !== '—' ? (TONES[a.prev] ? badge(a.prev) : `<span class="tag">${esc(a.prev)}</span>`) : '<span class="faint">—</span>'}${ic('arrow-right', 'faint')}${TONES[a.next] ? badge(a.next) : `<span class="tag">${esc(a.next)}</span>`}</div>`, sortable: false }, { key: 'remarks', label: 'Remarks', render: a => `<span class="muted" style="display:block;max-width:280px;overflow:hidden;text-overflow:ellipsis" title="${esc(a.remarks)}">${esc(a.remarks || '—')}</span>` }] })}</div>`;
    else {
      const byDay = {}; rows.slice(0, 120).forEach(a => { (byDay[dayKey(a.at)] = byDay[dayKey(a.at)] || []).push(a); });
      body = `<div class="card"><div class="card-b">${Object.entries(byDay).map(([k, list]) => `<div class="sec-t" style="margin-top:${k === Object.keys(byDay)[0] ? 0 : 22}px">${ic('calendar')}${fDate(k)} · ${DAYS_LONG[pd(k).getDay()]} <span class="tag" style="text-transform:none;letter-spacing:0">${list.length} events</span></div><div class="timeline">${list.map(a => `<div class="tl ${/Reject/.test(a.action) ? 'red' : /Hold|Adjust|Deleted/.test(a.action) ? 'amber' : /Started|Created|Submitted|Applied|Marked/.test(a.action) ? 'blue' : 'green'}"><span class="tdot"></span><div class="row wrap" style="gap:8px"><span class="t1">${esc(a.action)}</span><span class="mono faint" style="font-size:12px">${esc(a.record)}</span>${a.next && a.next !== '—' && TONES[a.next] ? badge(a.next) : ''}</div><div class="t2">${fTime(a.at)} · ${esc(a.empName)} (${a.emp}) · ${esc(a.dept)}${a.batch ? ` · batch <span class="mono">${esc(a.batch)}</span>` : ''}</div>${a.remarks ? `<div class="t3">${esc(a.remarks)}</div>` : ''}</div>`).join('')}</div>`).join('') || '<div class="empty-mini">No events in this range</div>'}${rows.length > 120 ? `<div class="faint mt" style="font-size:12px">Showing the latest 120 of ${rows.length} events — switch to Table view to search all.</div>` : ''}</div></div>`;
    }
    return pageHead('Audit Trail', 'Every approval, rejection, modification and transaction is recorded with employee, employee code, department, date and time.', '') + stats + bar + body;
  },
  mount() { SEG_HANDLERS.auView = v => { AU.view = v; rerender(); }; $('#auFrom').onchange = e => { AU.from = e.target.value; rerender(); }; $('#auTo').onchange = e => { AU.to = e.target.value; rerender(); }; },
};
EXPORTS.audit = () => ({ name: 'FactoryFlow_audit_trail', title: 'Audit Trail', headers: ['Date', 'Time', 'Employee', 'Employee Code', 'Department', 'Action', 'Related Record', 'Batch No', 'Previous Status', 'New Status', 'Remarks'], rows: tableRows('audit').map(a => [fDate(a.at), fTime(a.at), a.empName, a.emp, a.dept, a.action, a.record, a.batch, a.prev, a.next, a.remarks]) });

/* ---------------- Process flow ---------------- */
const FLOW_NODES = [
  { t: 'Supplier', i: 'factory', dept: 'Purchase / Inward', route: 'inward', d: 'Raw material is dispatched by approved suppliers against a company purchase order with invoice and COA.', cnt: () => [SUPPLIERS.length, 'suppliers'], rec: () => SUPPLIERS.map(s => [s.name, `${S.inwards.filter(i => i.supplier === s.name).length} deliveries`]) },
  { t: 'Material inward', i: 'truck', dept: 'Inward', route: 'inward', d: 'Inward entry with PO, invoice, quantity and price. Saved as Pending QC Approval.', cnt: () => [S.inwards.filter(i => i.status === 'Pending QC').length, 'pending QC'], pend: () => S.inwards.filter(i => i.status === 'Pending QC').length, rec: () => S.inwards.slice(-5).reverse().map(i => [i.id, `${mat(i.mat).name} · ${i.status}`]) },
  { t: 'QC inspection', i: 'microscope', dept: 'QC', route: 'qc', d: 'Sample drawn and tested against specification; actual values recorded per test.', cnt: () => [S.inwards.filter(i => i.status === 'Under QC Inspection').length, 'in lab'], pend: () => S.inwards.filter(i => ['Pending QC', 'Under QC Inspection'].includes(i.status)).length, rec: () => S.inwards.filter(i => i.status === 'Under QC Inspection').slice(-5).map(i => [i.id, mat(i.mat).name]) },
  { t: 'QC approval / rejection', i: 'git-branch', dept: 'QC', route: 'qc', d: 'Approve → store · Reject → return, never usable · Hold → unavailable until released.', cnt: () => [S.inwards.filter(i => ['Rejected', 'Hold'].includes(i.status)).length, 'rejected / hold'], rec: () => S.inwards.filter(i => i.qc).slice(-5).reverse().map(i => [i.id, i.qc.decision]) },
  { t: 'Store verification', i: 'clipboard-check', dept: 'Store', route: 'store', d: 'Physical verification, lot, location and rack recorded. Only QC-approved material is visible.', cnt: () => [S.inwards.filter(i => i.status === 'QC Approved').length, 'to verify'], pend: () => S.inwards.filter(i => i.status === 'QC Approved').length, rec: () => S.inwards.filter(i => i.status === 'QC Approved').map(i => [i.id, `${fQ(i.qc.approvedQty)} · ${i.qc.lot}`]) },
  { t: 'Raw material stock', i: 'boxes', dept: 'Store', route: 'inventory', d: 'Stock increases automatically on store confirmation and is tracked lot-wise.', cnt: () => [fN(S.lots.reduce((s, l) => s + l.bal, 0)), 'kg on hand'], rec: () => S.materials.slice(0, 6).map(m => [m.name, fQ(matBalance(m.code))]) },
  { t: 'Distillation / Resin', i: 'factory', dept: 'Production', route: 'resin', d: 'Production departments see only QC + store approved material with available stock.', cnt: () => [S.batches.filter(b => b.status === 'Running').length, 'running'], rec: () => S.batches.filter(b => b.status === 'Running').map(b => [b.no, `${b.dept} · ${b.reactor}`]) },
  { t: 'Production material issue', i: 'arrow-up-right', dept: 'Production / Store', route: 'distillation', d: 'Material issued against an auto-generated batch number (NNN/MM/YYYY, resets monthly).', cnt: () => [S.issues.filter(x => dayKey(x.at) === isoD(today())).length, 'issues today'], rec: () => S.issues.slice(-5).reverse().map(x => [x.batch, `${mat(x.mat).name} · ${fQ(x.qty)}`]) },
  { t: 'Material consumption', i: 'flame', dept: 'Production', route: 'usage', d: 'Stock decreases automatically; resin batches consume up to 15 materials. Never more than available.', cnt: () => [fN(S.issues.filter(x => inR(x.at, periodRange('month').cur)).reduce((s, x) => s + x.qty, 0)), 'kg this month'], rec: () => S.materials.map(m => [m.name, fQ(S.issues.filter(x => x.mat === m.code && inR(x.at, periodRange('month').cur)).reduce((s, x) => s + x.qty, 0))]).slice(0, 6) },
  { t: 'Production output', i: 'package-check', dept: 'Production', route: 'output', d: 'Output with drum numbers, shift and timings. Moves automatically to Final QC.', cnt: () => [S.outputs.filter(o => inR(o.at, periodRange('month').cur)).length, 'this month'], rec: () => S.outputs.slice(-5).reverse().map(o => [o.batch, `${fQ(o.qty)} · ${o.status}`]) },
  { t: 'Final QC', i: 'shield-check', dept: 'Final QC', route: 'finalqc', d: 'Finished product inspection. Only approved material can move to Final Store.', cnt: () => [S.outputs.filter(o => o.status === 'Pending Final QC').length, 'pending'], pend: () => S.outputs.filter(o => o.status === 'Pending Final QC').length, rec: () => S.outputs.filter(o => o.status === 'Pending Final QC').map(o => [o.batch, prod(o.product).name]) },
  { t: 'Final store', i: 'archive', dept: 'Final Store', route: 'finalstore', d: 'Store entry with location and rack; approved quantity added to finished stock.', cnt: () => [S.outputs.filter(o => o.status === 'FQC Approved').length, 'to receive'], pend: () => S.outputs.filter(o => o.status === 'FQC Approved').length, rec: () => S.outputs.filter(o => o.status === 'FQC Approved').map(o => [o.fqc.no, `${o.batch} · ${fQ(o.qty)}`]) },
  { t: 'Finished goods stock', i: 'package', dept: 'Final Store', route: 'fginventory', d: 'Product-wise, batch-wise finished stock with drum and rack traceability.', cnt: () => [fN(S.fgStock.reduce((s, f) => s + f.avail, 0)), 'kg available'], rec: () => PRODUCTS.map(p => [p.name, fQ(fgAvail(p.code))]) },
  { t: 'Sales / dispatch', i: 'shopping-cart', dept: 'Sales', route: 'sales', d: 'Customer purchase orders with mandatory commercial and GST details.', cnt: () => [S.salesOrders.filter(s => s.status === 'Open').length, 'open orders'], pend: () => S.salesOrders.filter(s => s.status === 'Open').length, rec: () => S.salesOrders.filter(s => s.status === 'Open').map(s => [s.id, cust(s.customer).name]) },
  { t: 'Invoice', i: 'receipt-text', dept: 'Accounts', route: 'invoices', d: 'GST invoice with CGST/SGST or IGST, amount in words and printable layout.', cnt: () => [S.invoices.filter(v => invStatus(v) !== 'Paid').length, 'unpaid'], rec: () => S.invoices.slice(-5).reverse().map(v => [v.id, `${cust(v.customer).name} · ${invStatus(v)}`]) },
];
const RULES = [
  ['Material cannot move to Store without QC approval', 'store', 'Store › Blocked by QC tab'], ['Rejected or held material cannot be used in production', 'distillation', 'Production lists only approved lots'],
  ['Material cannot move to Production without Store confirmation', 'resin', 'Only stocked lots can be issued'], ['Stock increases after Store confirmation', 'store', 'Verify & stock'],
  ['Stock decreases after production consumption', 'resin', 'Batch issue'], ['Production cannot consume more than available stock', 'resin', 'Try an oversized quantity'],
  ['Resin supports up to 15 materials per batch', 'resin', 'Add material limit'], ['Batch numbering resets monthly', 'batches', 'Batch simulator'],
  ['Production output moves to Final QC', 'output', 'Submit output'], ['Only approved finished goods enter Final Store', 'finalstore', 'Not approved tab'],
  ['Final Store confirmation increases finished stock', 'finalstore', 'Store entry'], ['Only Admin can manually modify stock', 'inventory', 'Stock adjustment'],
  ['Every transaction records employee, department, date and time', 'audit', 'Audit trail'], ['Every approval and rejection is visible in activity history', 'audit', 'Timeline view'],
];
const FL = { sel: 1 };
PAGES.flow = {
  render() {
    const order = [0, 1, 2, 3, 4, 9, 8, 7, 6, 5, 10, 11, 12, 13, 14]; // snake layout across 5 columns
    return pageHead('Process Flow', 'The complete manufacturing lifecycle — click any stage to see live status, responsible department, pending approvals and related records.', `<button class="btn" data-act="help">${ic('map')}Demo walkthrough</button>`) + `
    <div class="flow-wrap"><div class="card"><div class="card-h" style="padding-bottom:14px"><div><h3>Supplier → Invoice</h3><div class="sub">15 stages · amber dot = items waiting for action</div></div><div class="legend"><span><i style="background:var(--primary)"></i>Material flow</span><span><i style="background:var(--warning-strong);border-radius:50%"></i>Pending</span></div></div>
      <div class="flow-canvas"><div class="flow-grid" id="flowGrid"><svg class="flow-svg" id="flowSvg"></svg>${order.map(k => { const n = FLOW_NODES[k]; const [c, l] = n.cnt(); return `<div class="fnode ${FL.sel === k ? 'sel' : ''}" data-act="flowSel" data-id="${k}" data-k="${k}">${n.pend && n.pend() ? '<span class="live"></span>' : ''}<div class="fn-top"><span class="fn-i">${ic(n.i)}</span><span class="fn-n">${pad(k + 1)}</span></div><div class="fn-t">${n.t}</div><div class="fn-d">${n.dept}</div><div class="fn-c"><b>${c}</b><span>${l}</span></div></div>`; }).join('')}</div></div></div>
      <div class="card" id="flowDetail">${flowDetail()}</div></div>
    <div class="card mt"><div class="card-h"><div><h3>${ic('scale')}Business rules enforced by the system</h3><div class="sub">Each rule is demonstrated live in the prototype</div></div></div><div class="card-b"><div class="grid g2" style="gap:0 24px">${RULES.map((r, i) => `<div class="li" style="padding:11px 0"><span class="ic green">${ic('check')}</span><div style="min-width:0"><div class="tt">${i + 1}. ${r[0]}</div><div class="ts">${r[2]}</div></div><div class="end"><button class="btn xs" data-nav="${r[1]}">Try it ${ic('arrow-right')}</button></div></div>`).join('')}</div></div></div>`;
  },
  mount() { drawFlowLines(); window.addEventListener('resize', drawFlowLines); },
};
function flowDetail() {
  const n = FLOW_NODES[FL.sel]; const [c, l] = n.cnt(); const rec = n.rec().slice(0, 6); const pend = n.pend ? n.pend() : 0;
  return `<div class="card-h"><div class="row" style="gap:10px"><span class="k-ic" style="width:36px;height:36px;border-radius:9px;display:grid;place-items:center;background:var(--primary);color:#fff">${ic(n.i)}</span><div><h3>${n.t}</h3><div class="sub">Stage ${FL.sel + 1} of 15</div></div></div></div>
  <div class="card-b"><p style="margin:0 0 14px;color:var(--text-2);line-height:1.55">${n.d}</p>
  ${kv([['Responsible department', n.dept], ['Current status', `<b>${c}</b> ${l}`], ['Pending approvals', pend ? `<span class="badge b-amber pulse"><span class="d"></span>${pend} waiting</span>` : '<span class="faint">None</span>'], ['Next stage', FLOW_NODES[FL.sel + 1] ? FLOW_NODES[FL.sel + 1].t : '— end of flow']])}
  <div class="sec-t">Related records</div>${rec.length ? `<div class="list" style="border:1px solid var(--border);border-radius:9px;overflow:hidden">${rec.map(r => `<div class="li" style="padding:9px 12px;border-top:0;border-bottom:1px solid var(--hairline)"><div style="min-width:0"><div class="tt mono" style="font-size:12.5px">${esc(r[0])}</div><div class="ts">${esc(r[1])}</div></div></div>`).join('')}</div>` : '<div class="empty-mini">No records at this stage right now</div>'}
  <button class="btn primary mt" style="width:100%" data-nav="${n.route}">${ic('arrow-right')}Open ${n.t}</button></div>`;
}
ACT.flowSel = k => { FL.sel = +k; $$('.fnode').forEach(el => el.classList.toggle('sel', +el.dataset.k === FL.sel)); const d = $('#flowDetail'); d.innerHTML = flowDetail(); icons(d); d.classList.remove('page-enter'); void d.offsetWidth; d.classList.add('page-enter'); if (innerWidth < 1280) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
function drawFlowLines() {
  const g = $('#flowGrid'), svg = $('#flowSvg'); if (!g || !svg) return; const gr = g.getBoundingClientRect(); let paths = '';
  for (let k = 0; k < FLOW_NODES.length - 1; k++) {
    const a = g.querySelector(`[data-k="${k}"]`).getBoundingClientRect(), b = g.querySelector(`[data-k="${k + 1}"]`).getBoundingClientRect();
    const ax = a.left - gr.left, ay = a.top - gr.top, bx = b.left - gr.left, by = b.top - gr.top; let d;
    if (Math.abs(ay - by) < 4) { const y = ay + a.height / 2; d = bx > ax ? `M${ax + a.width} ${y} L${bx} ${y}` : `M${ax} ${y} L${bx + b.width} ${y}`; }
    else { const x1 = ax + a.width / 2, x2 = bx + b.width / 2, y1 = ay + a.height, y2 = by; const my = (y1 + y2) / 2; d = `M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}`; }
    paths += `<path d="${d}"/><path class="dash" d="${d}"/>`;
  }
  svg.setAttribute('width', gr.width); svg.setAttribute('height', gr.height); svg.innerHTML = paths;
}

/* =========================================================
   Boot
   ========================================================= */
function boot() {
  loadStore(); chartDefaults();
  window.addEventListener('hashchange', () => { if (!$('#app').classList.contains('hidden')) render(); });
  window.addEventListener('resize', () => placeIndicators());
  $('#sbScrim').onclick = () => document.body.classList.remove('sb-open');
  if (sessionStorage.getItem('ff-in') && S.session.in) { $('#login').style.display = 'none'; $('#app').classList.remove('hidden'); render(); }
  else renderLogin();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
