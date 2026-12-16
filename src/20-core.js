/* =========================================================
   Core UI toolkit — icons, badges, toasts, modals, drawers,
   menus, data tables, tabs, charts, exports, router
   ========================================================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ic = (n, cls = '') => `<i data-lucide="${n}"${cls ? ` class="${cls}"` : ''}></i>`;
function icons(root) { if (window.lucide) { try { lucide.createIcons({ attrs: {}, nameAttr: 'data-lucide', root }); } catch (e) { lucide.createIcons(); } } }
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const initials = n => String(n).replace(/^(Dr\.?\s)/, '').split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
const AV_COLORS = ['#3B5B73', '#2F6B5E', '#6B4F3B', '#5A4C7A', '#3D6680', '#7A4E55', '#4E6B3B', '#56606B'];
function avatar(code, size = '') { const e = emp(code); const h = [...e.code].reduce((s, c) => s + c.charCodeAt(0), 0); return `<span class="avatar ${size}" style="background:${AV_COLORS[h % AV_COLORS.length]}">${initials(e.name)}</span>`; }
function empCell(code, sub = true) { const e = emp(code); return `<div class="row" style="gap:9px">${avatar(code, 'sm')}<div class="cell-2"><span>${esc(e.name)}</span>${sub ? `<small>${esc(e.code)} · ${esc(e.dept)}</small>` : ''}</div></div>`; }

/* ---------- status badges ---------- */
const TONES = {
  'Pending QC': 'amber', 'Under QC Inspection': 'blue', 'QC Approved': 'teal', 'Store Approved': 'green', 'Available': 'green',
  'Partially Used': 'orange', 'Fully Used': 'dark', 'Rejected': 'red', 'Hold': 'gray',
  'Running': 'blue', 'Output Submitted': 'violet', 'Completed': 'green', 'Pending Final QC': 'amber', 'FQC Approved': 'teal', 'In Final Store': 'green',
  'Open': 'blue', 'Invoiced': 'green', 'Draft': 'gray', 'Cancelled': 'red', 'Paid': 'green', 'Unpaid': 'amber', 'Overdue': 'red',
  'Active': 'green', 'Inactive': 'gray', 'Pending': 'amber', 'Approved': 'green',
  'Present': 'green', 'Absent': 'red', 'Half Day': 'amber', 'Leave': 'blue', 'Holiday': 'violet', 'Weekly Off': 'gray',
  'Pass': 'green', 'Fail': 'red', 'Critical': 'red', 'Low': 'amber', 'Healthy': 'green', 'Reorder': 'orange',
  'Full': 'green', 'View': 'blue', 'Verified': 'green', 'Not verified': 'gray',
};
const PULSE = new Set(['Pending QC', 'Under QC Inspection', 'Running', 'Pending Final QC', 'Pending']);
function badge(s, label) { const t = TONES[s] || 'gray'; return `<span class="badge b-${t}${PULSE.has(s) && !REDUCED ? ' pulse' : ''}"><span class="d"></span>${esc(label || s)}</span>`; }

/* ---------- toasts ---------- */
function toast(title, text = '', type = 'ok') {
  const icn = { ok: 'check', err: 'x', warn: 'triangle-alert', info: 'info' }[type];
  const el = document.createElement('div'); el.className = `toast ${type}`;
  el.innerHTML = `<div class="ti">${ic(icn)}</div><div><b>${esc(title)}</b>${text ? `<span>${esc(text)}</span>` : ''}</div>`;
  $('#toasts').appendChild(el); icons(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, type === 'err' ? 5200 : 3800);
}

/* ---------- modal stack ---------- */
const modals = [];
function openModal({ title, sub = '', icon = 'file-text', body = '', foot = '', size = '', onMount, iconTone = '' }) {
  const ov = document.createElement('div'); ov.className = 'overlay';
  ov.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true">
    <div class="m-h"><div class="m-ic" ${iconTone}>${ic(icon)}</div><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button class="btn ghost sm icon x" data-act="closeModal" aria-label="Close">${ic('x')}</button></div>
    <div class="m-b">${body}</div>${foot ? `<div class="m-f">${foot}</div>` : ''}</div>`;
  document.body.appendChild(ov); modals.push(ov); icons(ov);
  requestAnimationFrame(() => ov.classList.add('show'));
  ov.addEventListener('mousedown', e => { if (e.target === ov) closeModal(); });
  if (onMount) onMount(ov.querySelector('.modal'));
  const first = ov.querySelector('.m-b input:not([readonly]):not([type=checkbox]), .m-b select, .m-b textarea'); if (first && window.innerWidth > 900) setTimeout(() => first.focus(), 60);
  return ov.querySelector('.modal');
}
function closeModal() { const ov = modals.pop(); if (!ov) return; ov.classList.remove('show'); setTimeout(() => ov.remove(), 240); }
function confirmBox({ title, text, ok = 'Confirm', tone = 'primary', icon = 'circle-help', onOk }) {
  openModal({
    title, icon, size: 'sm', body: `<p style="margin:0;color:var(--text-2);line-height:1.6">${text}</p>`,
    foot: `<button class="btn" data-act="closeModal">Cancel</button><button class="btn ${tone}" id="cfOk">${ok}</button>`,
    onMount: m => { m.querySelector('#cfOk').onclick = () => { closeModal(); onOk && onOk(); }; },
  });
}

/* ---------- drawer ---------- */
let drawerEl = null;
function openDrawer({ title, sub = '', body = '', foot = '', wide = false, head = '' }) {
  closeDrawer(true);
  const ov = document.createElement('div'); ov.className = 'drawer-ov'; ov.onclick = () => closeDrawer();
  const d = document.createElement('aside'); d.className = 'drawer' + (wide ? ' wide' : '');
  d.innerHTML = `<div class="d-h">${head}<div style="min-width:0"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button class="btn ghost sm icon" style="margin-left:auto" data-act="closeDrawer" aria-label="Close">${ic('x')}</button></div><div class="d-b">${body}</div>${foot ? `<div class="d-f">${foot}</div>` : ''}`;
  document.body.append(ov, d); icons(d);
  requestAnimationFrame(() => { ov.classList.add('show'); d.classList.add('show'); });
  drawerEl = { ov, d }; return d;
}
function closeDrawer(instant) {
  if (!drawerEl) return; const { ov, d } = drawerEl; drawerEl = null;
  if (instant) { ov.remove(); d.remove(); return; }
  ov.classList.remove('show'); d.classList.remove('show'); setTimeout(() => { ov.remove(); d.remove(); }, 320);
}

/* ---------- dropdown menu ---------- */
let menuEl = null;
function openMenu(anchor, html, align = 'right') {
  closeMenu(); const r = anchor.getBoundingClientRect();
  const m = document.createElement('div'); m.className = 'menu'; m.innerHTML = html; document.body.appendChild(m); icons(m);
  const w = m.offsetWidth; let left = align === 'right' ? r.right - w : r.left; left = Math.max(8, Math.min(left, innerWidth - w - 8));
  let top = r.bottom + 6; if (top + m.offsetHeight > innerHeight - 8) top = Math.max(8, r.top - m.offsetHeight - 6);
  m.style.left = left + 'px'; m.style.top = top + 'px'; if (align !== 'right') m.style.transformOrigin = 'top left';
  menuEl = m; setTimeout(() => document.addEventListener('mousedown', menuOutside), 0); return m;
}
function menuOutside(e) { if (menuEl && !menuEl.contains(e.target)) closeMenu(); }
function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } document.removeEventListener('mousedown', menuOutside); }

/* ---------- segmented controls & tabs (animated indicator) ---------- */
function seg(id, options, value) {
  return `<div class="seg" data-seg="${id}">${options.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<button data-v="${esc(v)}" class="${v === value ? 'on' : ''}">${esc(l)}</button>`; }).join('')}<span class="seg-ind"></span></div>`;
}
function tabs(id, options, value) {
  return `<div class="tabs" data-tabs="${id}">${options.map(o => { const [v, l, c] = o; return `<button data-v="${esc(v)}" class="${v === value ? 'on' : ''}">${l}${c !== undefined ? ` <span class="count">${c}</span>` : ''}</button>`; }).join('')}<span class="tab-ind"></span></div>`;
}
function placeIndicators(root = document) {
  $$('.seg', root).forEach(s => { const on = s.querySelector('button.on'); const ind = s.querySelector('.seg-ind'); if (on && ind) { ind.style.left = on.offsetLeft + 'px'; ind.style.width = on.offsetWidth + 'px'; } });
  $$('.tabs', root).forEach(s => { const on = s.querySelector('button.on'); const ind = s.querySelector('.tab-ind'); if (on && ind) { ind.style.left = on.offsetLeft + 'px'; ind.style.width = on.offsetWidth + 'px'; } });
}
const SEG_HANDLERS = {};
document.addEventListener('click', e => {
  const b = e.target.closest('.seg button, .tabs button'); if (!b) return;
  const wrap = b.parentElement; const id = wrap.dataset.seg || wrap.dataset.tabs;
  wrap.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); placeIndicators(wrap.parentElement);
  if (SEG_HANDLERS[id]) SEG_HANDLERS[id](b.dataset.v);
});

/* ---------- count-up & progress ---------- */
function animateNumbers(root = document) {
  $$('[data-count]', root).forEach(el => {
    const target = parseFloat(el.dataset.count); const dec = +(el.dataset.dec || 0); const fmt = v => dec ? nf2.format(v) : fN(v);
    if (REDUCED) { el.textContent = (el.dataset.pre || '') + fmt(target); return; }
    const dur = 900; const t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / dur); const ease = 1 - Math.pow(1 - p, 3); el.textContent = (el.dataset.pre || '') + fmt(target * ease); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  requestAnimationFrame(() => setTimeout(() => $$('[data-w]', root).forEach(el => { el.style.width = el.dataset.w + '%'; }), 60));
}
function sparkline(vals, color = 'var(--s1)') {
  const w = 84, h = 28; const mx = Math.max(...vals, 1), mn = Math.min(...vals, 0); const rg = mx - mn || 1;
  const pts = vals.map((v, i) => [i * (w / (vals.length - 1 || 1)), h - 3 - ((v - mn) / rg) * (h - 6)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = d + ` L ${w} ${h} L 0 ${h} Z`;
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${area}" fill="${color}" opacity=".08"></path><path class="l draw" d="${d}" stroke="${color}"></path><circle cx="${pts[pts.length - 1][0]}" cy="${pts[pts.length - 1][1]}" r="2.4" fill="${color}"></circle></svg>`;
}
function deltaHtml(cur, prev, upGood = true, note = 'vs prev.') {
  if (!prev && !cur) return `<span class="delta flat">— <span class="delta-note">${note}</span></span>`;
  if (!prev) return `<span class="delta up">${ic('arrow-up-right')}New<span class="delta-note">${note}</span></span>`;
  const p = ((cur - prev) / prev) * 100; const up = p >= 0; const good = up === upGood;
  if (Math.abs(p) < 0.5) return `<span class="delta flat">${ic('minus')}0%<span class="delta-note">${note}</span></span>`;
  return `<span class="delta ${good ? 'up' : 'down'}">${ic(up ? 'arrow-up-right' : 'arrow-down-right')}${Math.abs(p).toFixed(1)}%<span class="delta-note">${note}</span></span>`;
}

/* ---------- forms ---------- */
function fld(label, input, o = {}) {
  return `<div class="fg ${o.span ? 's' + o.span : ''}" ${o.id ? `id="${o.id}"` : ''}><label>${label}${o.req ? '<span class="req">*</span>' : ''}${o.auto ? '<span class="auto">AUTO</span>' : ''}</label>${input}${o.hint ? `<span class="hint">${o.hint}</span>` : ''}<span class="f-err">${o.err || 'This field is required'}</span></div>`;
}
const inp = (name, val = '', o = {}) => `<input class="inp ${o.cls || ''}" name="${name}" id="f_${name}" value="${esc(val)}" type="${o.type || 'text'}" ${o.ro ? 'readonly' : ''} ${o.req ? 'data-req="1"' : ''} ${o.min !== undefined ? `min="${o.min}"` : ''} ${o.max !== undefined ? `max="${o.max}"` : ''} ${o.step ? `step="${o.step}"` : ''} placeholder="${esc(o.ph || '')}" ${o.attrs || ''}>`;
const sel = (name, opts, val = '', o = {}) => `<select class="inp ${o.cls || ''}" name="${name}" id="f_${name}" ${o.req ? 'data-req="1"' : ''} ${o.attrs || ''}>${o.ph !== undefined ? `<option value="">${esc(o.ph)}</option>` : ''}${opts.map(x => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
const txa = (name, val = '', o = {}) => `<textarea class="inp" name="${name}" id="f_${name}" ${o.req ? 'data-req="1"' : ''} placeholder="${esc(o.ph || '')}" rows="${o.rows || 3}">${esc(val)}</textarea>`;
function formData(root) { const o = {}; $$('[name]', root).forEach(el => { o[el.name] = el.type === 'checkbox' ? el.checked : el.value; }); return o; }
function validate(root) {
  let ok = true; let first = null;
  $$('[data-req]', root).forEach(el => {
    const bad = el.type === 'checkbox' ? !el.checked : !String(el.value).trim();
    el.classList.toggle('err', bad); const fg = el.closest('.fg'); if (fg) fg.classList.toggle('has-err', bad);
    if (bad) { ok = false; first = first || el; }
  });
  if (first) { first.focus(); first.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  return ok;
}
document.addEventListener('input', e => { if (e.target.classList && e.target.classList.contains('err') && String(e.target.value).trim()) { e.target.classList.remove('err'); const fg = e.target.closest('.fg'); fg && fg.classList.remove('has-err'); } });

/* ---------- data table ---------- */
const TBL = {};
function dataTable(id, cfg) {
  const st = TBL[id]?.st || { q: '', f: {}, page: 1, sort: cfg.sort || null, dir: cfg.dir || 'desc' };
  TBL[id] = { cfg, st };
  const filters = (cfg.filters || []).map(f => {
    const vals = f.options || [...new Set(cfg.rows.map(f.get))].filter(Boolean).sort();
    return `<select class="fsel" data-tf="${id}" data-k="${f.key}"><option value="">${esc(f.label)}: All</option>${vals.map(v => { const [val, l] = Array.isArray(v) ? v : [v, v]; return `<option value="${esc(val)}" ${st.f[f.key] === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
  }).join('');
  const bar = cfg.bar === false ? '' : `<div class="tbl-bar">${cfg.search !== false ? `<div class="tsearch">${ic('search')}<input data-ts="${id}" placeholder="${esc(cfg.ph || 'Search…')}" value="${esc(st.q)}"></div>` : ''}${filters}<div class="spacer"></div>${cfg.tools || ''}</div>`;
  return `<div class="tblc" id="tbl-${id}">${bar}<div class="tbl-body">${tableBody(id)}</div></div>`;
}
function tableRows(id) {
  const { cfg, st } = TBL[id]; let rows = cfg.rows.slice();
  if (st.q) { const q = st.q.toLowerCase(); rows = rows.filter(r => (cfg.text ? cfg.text(r) : JSON.stringify(r)).toLowerCase().includes(q)); }
  (cfg.filters || []).forEach(f => { const v = st.f[f.key]; if (v) rows = rows.filter(r => String(f.get(r)) === v); });
  if (st.sort) { const col = cfg.columns.find(c => c.key === st.sort); if (col) { const g = col.sortVal || (r => r[col.key]); rows.sort((a, b) => { const x = g(a), y = g(b); const c = (typeof x === 'number' && typeof y === 'number') ? x - y : String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true }); return st.dir === 'asc' ? c : -c; }); } }
  return rows;
}
function tableBody(id) {
  const { cfg, st } = TBL[id]; const rows = tableRows(id);
  const ps = cfg.pageSize || 10; const pages = Math.max(1, Math.ceil(rows.length / ps)); st.page = Math.min(st.page, pages);
  const slice = cfg.pageSize === 0 ? rows : rows.slice((st.page - 1) * ps, st.page * ps);
  const stk = c => (!c.key && !c.label) ? ' stick' : '';
  const head = cfg.columns.map(c => `<th class="${c.align || ''}${stk(c)} ${c.sortable !== false && c.key ? 'sortable' : ''}" ${c.key && c.sortable !== false ? `data-sort="${id}" data-k="${c.key}"` : ''} style="${c.w ? `width:${c.w}` : ''}">${c.label}${st.sort === c.key ? `<span class="si">${ic(st.dir === 'asc' ? 'arrow-up' : 'arrow-down')}</span>` : ''}</th>`).join('');
  const body = slice.length ? slice.map(r => `<tr class="${cfg.rowAct ? 'click' : ''} ${cfg.flash && cfg.flash(r) ? 'flash' : ''}" ${cfg.rowAct ? `data-act="${cfg.rowAct}" data-id="${esc(cfg.rowKey(r))}"` : ''}>${cfg.columns.map(c => `<td class="${c.align || ''}${stk(c)} ${c.cls || ''}">${c.render ? c.render(r) : esc(r[c.key] ?? '—')}</td>`).join('')}</tr>`).join('')
    : `<tr><td colspan="${cfg.columns.length}" style="height:auto"><div class="tbl-empty"><div class="ei">${ic(cfg.emptyIcon || 'inbox')}</div><b>${cfg.emptyTitle || 'No records found'}</b>${cfg.emptyText || 'Try changing the search or filters.'}</div></td></tr>`;
  let pager = '';
  if (cfg.pageSize !== 0 && rows.length > ps) {
    const btns = []; for (let p = 1; p <= pages; p++) { if (p === 1 || p === pages || Math.abs(p - st.page) <= 1) btns.push(p); else if (btns[btns.length - 1] !== '…') btns.push('…'); }
    pager = `<div class="pager"><span>Showing <b>${(st.page - 1) * ps + 1}–${Math.min(st.page * ps, rows.length)}</b> of <b>${rows.length}</b></span><div class="pg"><button data-pg="${id}" data-p="${st.page - 1}" ${st.page === 1 ? 'disabled' : ''} aria-label="Previous">${ic('chevron-left')}</button>${btns.map(b => b === '…' ? '<span class="faint" style="padding:0 4px">…</span>' : `<button data-pg="${id}" data-p="${b}" class="${b === st.page ? 'on' : ''}">${b}</button>`).join('')}<button data-pg="${id}" data-p="${st.page + 1}" ${st.page === pages ? 'disabled' : ''} aria-label="Next">${ic('chevron-right')}</button></div></div>`;
  } else if (cfg.footer !== false && cfg.pageSize !== 0) pager = `<div class="pager"><span>${rows.length} record${rows.length === 1 ? '' : 's'}</span></div>`;
  return `<div class="tbl-wrap"><table class="tbl ${cfg.cls || ''}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>${pager}`;
}
function refreshTable(id) { const el = $(`#tbl-${id} .tbl-body`); if (el && TBL[id]) { el.innerHTML = tableBody(id); icons(el); } }
document.addEventListener('input', e => { const t = e.target.dataset?.ts; if (t && TBL[t]) { TBL[t].st.q = e.target.value; TBL[t].st.page = 1; refreshTable(t); } });
document.addEventListener('change', e => { const t = e.target.dataset?.tf; if (t && TBL[t]) { TBL[t].st.f[e.target.dataset.k] = e.target.value; TBL[t].st.page = 1; refreshTable(t); } });
document.addEventListener('click', e => {
  const s = e.target.closest('[data-sort]'); if (s) { const t = TBL[s.dataset.sort]; if (t) { t.st.dir = t.st.sort === s.dataset.k && t.st.dir === 'desc' ? 'asc' : 'desc'; t.st.sort = s.dataset.k; refreshTable(s.dataset.sort); } return; }
  const p = e.target.closest('[data-pg]'); if (p) { const t = TBL[p.dataset.pg]; t.st.page = +p.dataset.p; refreshTable(p.dataset.pg); $(`#tbl-${p.dataset.pg}`).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
});

/* ---------- charts ---------- */
const CHARTS = [];
function destroyCharts() { while (CHARTS.length) { try { CHARTS.pop().destroy(); } catch (e) { } } }
const SER = ['#0E8A6E', '#E86A2C', '#3F77C0', '#B08A12'];
function chartDefaults() {
  if (!window.Chart) return;
  Chart.defaults.font.family = "'Inter', system-ui, sans-serif"; Chart.defaults.font.size = 11.5; Chart.defaults.color = '#8B95A1';
  Chart.defaults.plugins.legend.display = false; Chart.defaults.animation.duration = REDUCED ? 0 : 900; Chart.defaults.animation.easing = 'easeOutCubic';
  Chart.defaults.maintainAspectRatio = false; Chart.defaults.plugins.tooltip.enabled = false;
  Chart.defaults.plugins.tooltip.external = extTooltip;
  Chart.defaults.scale.grid.color = '#E9ECF0'; Chart.defaults.scale.border.display = false; Chart.defaults.scale.border.dash = [3, 4];
  Chart.defaults.scale.grid.drawTicks = false; Chart.defaults.scale.ticks.padding = 8;
  Object.assign(Chart.defaults.elements.bar, { borderRadius: 5, borderSkipped: 'start' });
  Chart.defaults.datasets.bar.categoryPercentage = .74; Chart.defaults.datasets.bar.barPercentage = .86;
  Chart.register(BAR_HOVER, BAR_TRACK, BAR_LABELS);
}
/* --- bar chart polish: hover band, background tracks, direct value labels --- */
const isBarChart = ch => ch.config.type === 'bar' || ch.data.datasets.some(d => d.type === 'bar');
const rrect = (ctx, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
const BAR_HOVER = { id: 'barHover', beforeDatasetsDraw(ch) {
  if (!isBarChart(ch)) return; const a = ch.getActiveElements(); if (!a.length) return;
  const hz = ch.options.indexAxis === 'y', ca = ch.chartArea, n = ch.data.labels.length || 1, el = a[0].element, ctx = ch.ctx;
  ctx.save(); ctx.fillStyle = 'rgba(16,24,40,.05)';
  if (hz) { const h = ca.height / n; rrect(ctx, ca.left - 4, el.y - h / 2, ca.width + 8, h, 6); } else { const w = ca.width / n; rrect(ctx, el.x - w / 2, ca.top - 4, w, ca.height + 8, 6); }
  ctx.fill(); ctx.restore();
} };
const BAR_TRACK = { id: 'barTrack', beforeDatasetsDraw(ch, _, o) {
  if (!o || !o.on) return; const meta = ch.getDatasetMeta(0), ca = ch.chartArea, hz = ch.options.indexAxis === 'y', ctx = ch.ctx;
  ctx.save(); ctx.fillStyle = '#F1F3F5';
  meta.data.forEach(el => { const p = el.getProps(['x', 'y', 'width', 'height'], true); if (hz) rrect(ctx, ca.left, p.y - p.height / 2, ca.width, p.height, 5); else rrect(ctx, p.x - p.width / 2, ca.top, p.width, ca.bottom - ca.top, 5); ctx.fill(); });
  ctx.restore();
} };
const BAR_LABELS = { id: 'barLabels', afterDatasetsDraw(ch, _, o) {
  if (!o || !o.on) return; const fmt = o.fmt || fN, hz = ch.options.indexAxis === 'y', ca = ch.chartArea, ctx = ch.ctx;
  const di = ch.data.datasets.length - 1, meta = ch.getDatasetMeta(di); if (meta.hidden) return;
  ctx.save(); ctx.font = "600 11.5px Inter, system-ui, sans-serif";
  meta.data.forEach((el, i) => {
    const v = ch.data.datasets[di].data[i]; if (v == null) return; const t = fmt(v), tw = ctx.measureText(t).width, p = el.getProps(['x', 'y', 'base', 'width', 'height'], true);
    if (hz) { let x = p.x + 8; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#3B4754'; if (x + tw > ca.right) { x = p.x - 8 - tw; ctx.fillStyle = '#fff'; } ctx.fillText(t, x, p.y); }
    else { ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillStyle = '#3B4754'; ctx.fillText(t, p.x, Math.max(p.y - 6, ca.top + 10)); }
  });
  ctx.restore();
} };
/* rounded top only on the highest non-zero segment of a stacked bar */
const stackTop = c => { const ds = c.chart.data.datasets; for (let i = ds.length - 1; i > c.datasetIndex; i--) if (c.chart.isDatasetVisible(i) && ds[i].data[c.dataIndex] > 0) return 0; return 5; };
const stackRadius = c => { const r = stackTop(c); return { topLeft: r, topRight: r, bottomLeft: 0, bottomRight: 0 }; };
/* split long axis labels onto two lines */
const wrapLbl = (s, n = 13) => { if (s.length <= n) return s; const w = s.split(' '); const a = []; let cur = ''; w.forEach(x => { if ((cur + ' ' + x).trim().length > n && cur) { a.push(cur); cur = x; } else cur = (cur + ' ' + x).trim(); }); a.push(cur); return a.slice(0, 2); };
const kfmt = v => v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0).replace(/\.0$/, '') + 'K' : fN(v);
function extTooltip(ctx) {
  const tip = $('#ctip'); const t = ctx.tooltip;
  if (t.opacity === 0) { tip.style.opacity = 0; return; }
  const raw = (ctx.chart.config.options.plugins || {}).tooltip || {}; // raw config: Chart.js would treat these functions as scriptable options
  const fmt = raw.fmt || (v => fN(v) + ' kg');
  const title = (t.title || []).join(' ');
  const rows = (t.dataPoints || []).map(dp => { const c = dp.dataset.tipColor ? dp.dataset.tipColor(dp) : (Array.isArray(dp.dataset.backgroundColor) ? dp.dataset.backgroundColor[dp.dataIndex] : (dp.dataset.borderColor && dp.dataset.type === 'line' ? dp.dataset.borderColor : dp.dataset.backgroundColor)); return `<div class="r"><i style="background:${c}"></i>${esc(dp.dataset.label || dp.label)}<b>${fmt(dp.raw, dp)}</b></div>`; }).join('');
  const extra = raw.extra ? raw.extra(t.dataPoints) : '';
  tip.innerHTML = `<div class="h">${esc(title)}</div>${rows}${extra}`;
  const r = ctx.chart.canvas.getBoundingClientRect(); let x = r.left + t.caretX + 14; let y = r.top + t.caretY - 10;
  if (x + tip.offsetWidth > innerWidth - 10) x = r.left + t.caretX - tip.offsetWidth - 14;
  if (y + tip.offsetHeight > innerHeight - 10) y = innerHeight - tip.offsetHeight - 10;
  tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.style.opacity = 1;
}
function mkChart(canvasId, config) { const c = document.getElementById(canvasId); if (!c || !window.Chart) return null; const ch = new Chart(c, config); CHARTS.push(ch); return ch; }

/* ---------- exports & print ---------- */
function download(name, content, type) { const b = new Blob([content], { type }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400); }
function exportCSV(name, headers, rows) {
  const q = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  download(name + '.csv', '﻿' + [headers.map(q).join(','), ...rows.map(r => r.map(q).join(','))].join('\r\n'), 'text/csv;charset=utf-8');
  toast('CSV exported', `${rows.length} rows · ${name}.csv`);
}
function exportExcel(name, headers, rows, title = '') {
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>${title ? `<h3>${esc(title)}</h3>` : ''}<table border="1"><thead><tr>${headers.map(h => `<th style="background:#E8F3EF">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table><p>FactoryFlow ERP — demonstration data</p></body></html>`;
  download(name + '.xls', html, 'application/vnd.ms-excel'); toast('Excel exported', `${rows.length} rows · ${name}.xls`);
}
function exportPDF(name, title, headers, rows, subtitle = '') {
  const J = window.jspdf && window.jspdf.jsPDF;
  if (!J) { printTable(title, headers, rows, subtitle); return; }
  const doc = new J({ orientation: headers.length > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
  doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('Demo Chemicals', 40, 40);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.text(title, 40, 58);
  doc.setFontSize(8.5); doc.setTextColor(110); doc.text(`${subtitle ? subtitle + '  ·  ' : ''}Generated ${fDT(nowDT())}  ·  Demonstration data`, 40, 72);
  if (doc.autoTable) doc.autoTable({ head: [headers], body: rows.map(r => r.map(String)), startY: 84, styles: { fontSize: 8, cellPadding: 4 }, headStyles: { fillColor: [23, 107, 91] }, alternateRowStyles: { fillColor: [247, 248, 250] } });
  doc.save(name + '.pdf'); toast('PDF exported', `${rows.length} rows · ${name}.pdf`);
}
function printHTML(html, title = 'FactoryFlow ERP') {
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n');
  f.contentDocument.open(); f.contentDocument.write(`<!DOCTYPE html><html><head><title>${esc(title)}</title><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@600;700;800&family=JetBrains+Mono&display=swap" rel="stylesheet"><style>${css} body{background:#fff;padding:24px} .pr-h{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #16202A;padding-bottom:10px;margin-bottom:14px}.pr-h h1{font-family:Manrope;font-size:18px;margin:0}.pr-h p{margin:2px 0 0;color:#5C6876;font-size:12px} table.tbl td{height:30px;font-size:11.5px} table.tbl th{position:static}</style></head><body>${html}</body></html>`); f.contentDocument.close();
  setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 1500); }, 600);
}
function printTable(title, headers, rows, subtitle = '') {
  printHTML(`<div class="pr-h"><div><h1>Demo Chemicals — ${esc(title)}</h1><p>${esc(subtitle)}</p></div><p>Printed ${fDT(nowDT())} · Demonstration data</p></div><table class="tbl compact"><thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`, title);
}
function exportMenu(anchor, key) {
  openMenu(anchor, `<div class="mh">Export</div><div class="mi" data-act="doExport" data-id="${key}|csv">${ic('file-text')}CSV<span class="sub">.csv</span></div><div class="mi" data-act="doExport" data-id="${key}|xls">${ic('sheet')}Excel<span class="sub">.xls</span></div><div class="mi" data-act="doExport" data-id="${key}|pdf">${ic('file-down')}PDF<span class="sub">.pdf</span></div><div class="sep"></div><div class="mi" data-act="doExport" data-id="${key}|print">${ic('printer')}Print</div>`);
}
const EXPORTS = {}; // key -> () => ({name,title,headers,rows,subtitle})

/* ---------- access control ---------- */
function access(route) { return (ACCESS[role()] || {})[route]; }
function canEdit(route) { return access(route) === 'F'; }
function guard(route, what = 'perform this action') {
  if (canEdit(route)) return true;
  toast('Access restricted', `${role()} role cannot ${what}. Switch role to ${route === 'inventory' ? 'Admin' : 'the owning department or Admin'}.`, 'err'); return false;
}

/* ---------- action dispatch ---------- */
const ACT = {};
document.addEventListener('click', e => {
  const n = e.target.closest('[data-nav]'); if (n) { e.preventDefault(); closeMenu(); go(n.dataset.nav, n.dataset.q ? Object.fromEntries(new URLSearchParams(n.dataset.q)) : undefined); return; }
  const a = e.target.closest('[data-act]'); if (!a) return;
  const fn = ACT[a.dataset.act]; if (fn) { e.preventDefault(); if (a.closest('.menu')) closeMenu(); fn(a.dataset.id, a, e); }
});
ACT.closeModal = () => closeModal();
ACT.closeDrawer = () => closeDrawer();
ACT.exportMenu = (k, el) => exportMenu(el, k);
ACT.doExport = id => { const [k, type] = id.split('|'); const d = EXPORTS[k](); if (type === 'csv') exportCSV(d.name, d.headers, d.rows); else if (type === 'xls') exportExcel(d.name, d.headers, d.rows, d.title); else if (type === 'pdf') exportPDF(d.name, d.title, d.headers, d.rows, d.subtitle); else printTable(d.title, d.headers, d.rows, d.subtitle); };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (menuEl) closeMenu(); else if (modals.length) closeModal(); else if (drawerEl) closeDrawer(); else if ($('.np.show')) closeNotifs(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#gsearch')?.focus(); }
});

/* ---------- router ---------- */
const PAGES = {};
let CUR = { route: 'dashboard', params: {} };
function go(route, params) { const q = params ? '?' + new URLSearchParams(params).toString() : ''; const h = `#/${route}${q}`; if (location.hash === h) render(); else location.hash = h; }
function parseHash() { const h = location.hash.replace(/^#\/?/, ''); const [r, q] = h.split('?'); return { route: PAGES[r] ? r : 'dashboard', params: Object.fromEntries(new URLSearchParams(q || '')) }; }
function render() {
  CUR = parseHash(); destroyCharts(); closeMenu(); closeDrawer(true); if (typeof closeNotifs === 'function') closeNotifs(); $('#ctip').style.opacity = 0;
  while (modals.length) { const m = modals.pop(); m.remove(); }
  document.body.classList.remove('sb-open');
  const page = PAGES[CUR.route]; const c = $('#content');
  renderSidebar(); renderTopbar();
  if (!access(CUR.route)) { c.innerHTML = restrictedPage(CUR.route); }
  else c.innerHTML = page.render(CUR.params);
  c.classList.remove('page-enter'); void c.offsetWidth; c.classList.add('page-enter');
  icons(c); placeIndicators(c);
  if (access(CUR.route) && page.mount) page.mount(CUR.params);
  animateNumbers(c);
  window.scrollTo({ top: 0 });
}
function rerender() { const y = scrollY; render(); window.scrollTo({ top: y }); }
function restrictedPage(route) {
  const r = ROUTES.find(x => x.id === route);
  const who = Object.entries(ACCESS).filter(([, a]) => a[route]).map(([k, a]) => `<span class="tag">${esc(k)} · ${a[route] === 'F' ? 'Full' : 'View'}</span>`).join(' ');
  return `<div class="card" style="max-width:620px;margin:8vh auto;text-align:center;padding:42px 36px"><div class="tbl-empty" style="padding:0"><div class="ei" style="width:52px;height:52px">${ic('lock')}</div></div><h2 style="font-family:var(--display);margin:6px 0 6px;font-size:20px">${esc(r.label)} is not available for the ${esc(role())} role</h2><p class="muted" style="margin:0 0 18px">Department-wise access control keeps each employee inside the modules permitted for their department. These roles can open this module:</p><div class="chip-row" style="justify-content:center;margin-bottom:22px">${who}</div><div class="row" style="justify-content:center"><button class="btn" data-nav="dashboard">${ic('arrow-left')}Back to dashboard</button><button class="btn primary" data-act="switchRole" data-id="Admin">${ic('shield')}Switch to Admin</button></div></div>`;
}

/* ---------- page header helper ---------- */
function pageHead(title, sub, actions = '', eyebrow = '') {
  const r = ROUTES.find(x => x.id === CUR.route);
  const view = access(CUR.route) === 'V' ? `<span class="badge b-blue" style="margin-left:4px">${ic('eye')}View only</span>` : '';
  return `<div class="ph"><div><div class="eyebrow">${ic(r ? r.icon : 'circle')}${esc(eyebrow || (r ? r.group : ''))}${view}</div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="ph-actions">${actions}</div></div>`;
}
const kv = (pairs, cls = '') => `<div class="kv ${cls}">${pairs.map(([k, v]) => `<div><div class="k">${k}</div><div class="v">${v ?? '—'}</div></div>`).join('')}</div>`;
