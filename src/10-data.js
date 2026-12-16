/* =========================================================
   FactoryFlow ERP — utilities, master data, seed generator, store
   All data in this file is fictional demonstration data.
   ========================================================= */
'use strict';
const STORE_KEY = 'factoryflow-demo-v3';
const pad = (n, l = 2) => String(n).padStart(l, '0');
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const DAYS_LONG = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

/* ---------- dates (local time, no TZ surprises) ---------- */
function today() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function isoD(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function isoDT(d) { return `${isoD(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; }
function pd(s) { // parse 'YYYY-MM-DD' or 'YYYY-MM-DDTHH:MM' as local time
  if (!s) return null; if (s instanceof Date) return s;
  const [a, b] = String(s).split('T'); const [y, m, d] = a.split('-').map(Number);
  const [hh, mm] = (b || '00:00').split(':').map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0);
}
function fDate(s) { const d = pd(s); return d ? `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : '—'; }
function fDateS(s) { const d = pd(s); return d ? `${pad(d.getDate())} ${MONTHS[d.getMonth()]}` : '—'; }
function fTime(s) { const d = pd(s); return d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '—'; }
function fDT(s) { return s ? `${fDate(s)}, ${fTime(s)}` : '—'; }
function nowDT() { return isoDT(new Date()); }
function dayKey(s) { return String(s).slice(0, 10); }
function ago(s) {
  const diff = (Date.now() - pd(s).getTime()) / 60000;
  if (diff < 1) return 'just now'; if (diff < 60) return `${Math.round(diff)} min ago`;
  if (diff < 1440) return `${Math.round(diff / 60)} h ago`;
  const d = Math.round(diff / 1440); return d === 1 ? 'yesterday' : `${d} days ago`;
}
function batchNoFor(date, seq) { const d = pd(date); return `${pad(seq, 3)}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; }
function ym(date) { const d = pd(date); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; }
function yymm(date) { const d = pd(date); return `${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}`; }

/* ---------- numbers ---------- */
const nf = new Intl.NumberFormat('en-IN');
const nf2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function fN(n) { return nf.format(Math.round(n || 0)); }
function fQ(n, u = 'kg') { return `${fN(n)} ${u}`; }
function fINR(n) { return '₹' + nf2.format(n || 0); }
function fINR0(n) { return '₹' + nf.format(Math.round(n || 0)); }
function compact(n) {
  const a = Math.abs(n);
  if (a >= 1e7) return (n / 1e7).toFixed(2) + ' Cr';
  if (a >= 1e5) return (n / 1e5).toFixed(2) + ' L';
  return fN(n);
}
function round2(n) { return Math.round(n * 100) / 100; }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* Indian-system amount in words */
function inWords(amount) {
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = n => n < 20 ? a[n] : b[Math.floor(n / 10)] + (n % 10 ? ' ' + a[n % 10] : '');
  const three = n => (n >= 100 ? a[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' : '') : '') + (n % 100 ? two(n % 100) : '');
  const conv = n => {
    if (n === 0) return 'Zero';
    let out = ''; const cr = Math.floor(n / 1e7); n %= 1e7; const lk = Math.floor(n / 1e5); n %= 1e5; const th = Math.floor(n / 1000); n %= 1000;
    if (cr) out += conv(cr) + ' Crore '; if (lk) out += two(lk) + ' Lakh '; if (th) out += two(th) + ' Thousand '; if (n) out += three(n);
    return out.trim();
  };
  const rupees = Math.floor(amount); const paise = Math.round((amount - rupees) * 100);
  return 'Rupees ' + conv(rupees) + (paise ? ' and ' + two(paise) + ' Paise' : '') + ' Only';
}

/* =========================================================
   Master data (fictional)
   ========================================================= */
const COMPANY = {
  name: 'Demo Chemicals', legal: 'Demo Chemicals Pvt. Ltd.',
  addr: 'Plot 14, Chemical Zone, Industrial Estate Phase II, Maharashtra 410208',
  gstin: '27AAACD0000D1Z0', state: 'Maharashtra', stateCode: '27',
  bank: { name: 'Demo Bank of India', branch: 'Industrial Estate Branch', ac: 'XXXX XXXX 4521 (Demo)', ifsc: 'DEMO0001234' },
};
const DEPARTMENTS = ['Admin', 'Inward', 'QC', 'Store', 'Production', 'Resin', 'Distillation', 'Final QC', 'Final Store', 'Sales', 'Accounts', 'HR'];
const INWARD_DEPTS = ['Resin', 'Distillation', 'Office', 'Maintenance'];
const REACTORS = { Resin: ['R-01', 'R-02', 'R-03', 'R-04'], Distillation: ['DC-01', 'DC-02'] };
const STORE_LOCS = ['RM Store A', 'RM Store B', 'Solvent Yard', 'Cold Room'];
const FG_LOCS = ['FG Warehouse 1', 'FG Warehouse 2', 'Drum Yard'];
const SHIFTS = {
  G: { name: 'General', start: '09:00', end: '17:30' },
  A: { name: 'Shift A', start: '06:00', end: '14:00' },
  B: { name: 'Shift B', start: '14:00', end: '22:00' },
  C: { name: 'Shift C', start: '22:00', end: '06:00' },
};

const SEED_EMPLOYEES = [
  ['EMP-001', 'Vikram Deshpande', 'vikram.d', 'Admin', 'Plant Head'],
  ['EMP-002', 'Anita Rao', 'anita.r', 'Admin', 'ERP Administrator'],
  ['EMP-011', 'Sandeep Patil', 'sandeep.p', 'Inward', 'Inward Supervisor'],
  ['EMP-012', 'Kiran Jadhav', 'kiran.j', 'Inward', 'Inward Executive'],
  ['EMP-021', 'Meera Iyer', 'meera.i', 'QC', 'QC Manager'],
  ['EMP-022', 'Rohit Shinde', 'rohit.s', 'QC', 'QC Chemist'],
  ['EMP-023', 'Pooja Nair', 'pooja.n', 'QC', 'QC Analyst'],
  ['EMP-031', 'Ganesh Pawar', 'ganesh.p', 'Store', 'Store In-charge'],
  ['EMP-032', 'Amit Gaikwad', 'amit.g', 'Store', 'Store Keeper'],
  ['EMP-041', 'Suresh Mane', 'suresh.m', 'Production', 'Production Manager'],
  ['EMP-051', 'Prakash More', 'prakash.m', 'Resin', 'Resin Plant Supervisor'],
  ['EMP-052', 'Nitin Salunkhe', 'nitin.s', 'Resin', 'Reactor Operator'],
  ['EMP-053', 'Yogesh Kadam', 'yogesh.k', 'Resin', 'Reactor Operator'],
  ['EMP-054', 'Tushar Waghmare', 'tushar.w', 'Resin', 'Plant Helper'],
  ['EMP-061', 'Rahul Bhosale', 'rahul.b', 'Distillation', 'Distillation Supervisor'],
  ['EMP-062', 'Sachin Thorat', 'sachin.t', 'Distillation', 'Column Operator'],
  ['EMP-063', 'Ravi Kamble', 'ravi.k', 'Distillation', 'Column Operator'],
  ['EMP-071', 'Snehal Joshi', 'snehal.j', 'Final QC', 'Final QC Chemist'],
  ['EMP-072', 'Ajay Kale', 'ajay.k', 'Final QC', 'QC Analyst'],
  ['EMP-081', 'Mahesh Chavan', 'mahesh.c', 'Final Store', 'FG Store In-charge'],
  ['EMP-082', 'Deepak Sawant', 'deepak.s', 'Final Store', 'Store Assistant'],
  ['EMP-091', 'Neha Kapoor', 'neha.k', 'Sales', 'Sales Manager'],
  ['EMP-092', 'Arjun Mehta', 'arjun.m', 'Sales', 'Sales Executive'],
  ['EMP-101', 'Priya Deshmukh', 'priya.d', 'Accounts', 'Accounts Manager'],
  ['EMP-102', 'Vaibhav Joshi', 'vaibhav.j', 'Accounts', 'Billing Executive'],
  ['EMP-111', 'Kavita Shah', 'kavita.s', 'HR', 'HR Manager'],
  ['EMP-112', 'Manoj Yadav', 'manoj.y', 'HR', 'HR Executive'],
];

const SEED_MATERIALS = [
  // code, name, category, opening, price/kg, preferred dept, location, rack, inward lot size
  ['RM-1001', 'Epoxy Resin (Base)', 'Resin', 900, 285, 'Resin', 'RM Store A', 'A-01', [800, 1400]],
  ['RM-1002', 'Bisphenol-A', 'Monomer', 1600, 168, 'Resin', 'RM Store A', 'A-02', [1500, 2500]],
  ['RM-1003', 'Epichlorohydrin', 'Monomer', 1200, 142, 'Resin', 'RM Store A', 'A-03', [1200, 2000]],
  ['RM-1004', 'Polyamide Hardener', 'Hardener', 900, 236, 'Resin', 'RM Store A', 'A-04', [800, 1500]],
  ['RM-1005', 'Xylene Solvent', 'Solvent', 1400, 96, 'Resin', 'Solvent Yard', 'S-01', [1200, 2200]],
  ['RM-1006', 'Toluene', 'Solvent', 700, 88, 'Resin', 'Solvent Yard', 'S-02', [600, 1000]],
  ['RM-1007', 'Crude Methanol', 'Solvent', 2600, 34, 'Distillation', 'Solvent Yard', 'S-03', [3000, 5000]],
  ['RM-1008', 'Crude Feed Stock', 'Feedstock', 3500, 42, 'Distillation', 'RM Store B', 'B-01', [4000, 6000]],
  ['RM-1009', 'Silica Additive', 'Additive', 240, 410, 'Resin', 'RM Store B', 'B-04', [150, 300]],
  ['RM-1010', 'Defoamer Additive', 'Additive', 120, 520, 'Resin', 'RM Store B', 'B-05', [60, 120]],
  ['RM-1011', 'Chemical Raw Material A', 'Intermediate', 800, 128, 'Resin', 'RM Store B', 'B-02', [700, 1200]],
  ['RM-1012', 'Chemical Raw Material B', 'Intermediate', 700, 152, 'Resin', 'RM Store B', 'B-03', [600, 1000]],
  ['RM-1013', 'Catalyst C-12', 'Catalyst', 80, 1240, 'Resin', 'Cold Room', 'C-01', [40, 80]],
  ['RM-1014', 'Phthalic Anhydride', 'Monomer', 1000, 118, 'Resin', 'RM Store A', 'A-05', [1000, 1800]],
  ['RM-1015', 'Glycerine', 'Polyol', 800, 96, 'Resin', 'RM Store A', 'A-06', [700, 1200]],
  ['RM-1016', 'Spent Solvent Mixture', 'Feedstock', 2200, 22, 'Distillation', 'Solvent Yard', 'S-04', [2500, 4000]],
];

const PRODUCTS = [
  { code: 'FG-2001', name: 'Liquid Epoxy Resin LR-128', dept: 'Resin', hsn: '39073010', rate: 245, drum: 220, recipe: [['RM-1002', 420, 600], ['RM-1003', 300, 450], ['RM-1013', 8, 14], ['RM-1005', 60, 120], ['RM-1010', 2, 5]], yield: [.9, .95] },
  { code: 'FG-2002', name: 'Alkyd Resin AR-45', dept: 'Resin', hsn: '39075000', rate: 168, drum: 200, recipe: [['RM-1014', 260, 400], ['RM-1015', 150, 250], ['RM-1011', 110, 200], ['RM-1005', 90, 180], ['RM-1009', 10, 22], ['RM-1012', 40, 90]], yield: [.88, .93] },
  { code: 'FG-2003', name: 'Polyamide Hardener PA-140', dept: 'Resin', hsn: '39089000', rate: 310, drum: 200, recipe: [['RM-1004', 300, 480], ['RM-1001', 60, 120], ['RM-1012', 90, 180], ['RM-1006', 70, 140], ['RM-1010', 2, 6]], yield: [.89, .94] },
  { code: 'FG-2004', name: 'Distilled Solvent DS-90', dept: 'Distillation', hsn: '38140010', rate: 78, drum: 180, recipe: [['RM-1008', 1400, 2400]], yield: [.86, .92] },
  { code: 'FG-2005', name: 'Recovered Xylene RX-99', dept: 'Distillation', hsn: '29024400', rate: 92, drum: 180, recipe: [['RM-1016', 1100, 1900]], yield: [.8, .88] },
  { code: 'FG-2006', name: 'Refined Methanol RM-995', dept: 'Distillation', hsn: '29051100', rate: 54, drum: 165, recipe: [['RM-1007', 1000, 1700]], yield: [.9, .95] },
];

const SUPPLIERS = [
  { code: 'SUP-01', name: 'Sahyadri Petrochem Pvt Ltd', city: 'Pune', mats: ['RM-1005', 'RM-1006', 'RM-1007', 'RM-1016'] },
  { code: 'SUP-02', name: 'Kaveri Chemicals & Allied', city: 'Vadodara', mats: ['RM-1002', 'RM-1003', 'RM-1014'] },
  { code: 'SUP-03', name: 'Narmada Polymers LLP', city: 'Ankleshwar', mats: ['RM-1001', 'RM-1004', 'RM-1015'] },
  { code: 'SUP-04', name: 'Westcoast Solvents Co.', city: 'Navi Mumbai', mats: ['RM-1005', 'RM-1007', 'RM-1008', 'RM-1016'] },
  { code: 'SUP-05', name: 'Deccan Specialty Additives', city: 'Hyderabad', mats: ['RM-1009', 'RM-1010', 'RM-1013'] },
  { code: 'SUP-06', name: 'Arihant Industrial Chemicals', city: 'Surat', mats: ['RM-1011', 'RM-1012', 'RM-1002', 'RM-1008'] },
];

const CUSTOMERS = [
  { code: 'CUS-01', name: 'Vardhman Coatings Pvt Ltd', addr: 'Gat No. 112, Chakan MIDC, Pune, Maharashtra 410501', gstin: '27AADCV4412K1Z3', state: 'Maharashtra', contact: 'Rakesh Jain', terms: '30 days' },
  { code: 'CUS-02', name: 'Prism Paints & Polymers', addr: 'Plot 7, GIDC Estate, Vapi, Gujarat 396195', gstin: '24AAGFP8831L1Z9', state: 'Gujarat', contact: 'Hetal Shah', terms: '45 days' },
  { code: 'CUS-03', name: 'Orion Composites LLP', addr: 'Sector 5, Bhosari Industrial Area, Pune, Maharashtra 411026', gstin: '27AAFFO2190M1Z1', state: 'Maharashtra', contact: 'Anand Kulkarni', terms: '30 days' },
  { code: 'CUS-04', name: 'Bluestar Adhesives Ltd', addr: '21 Industrial Layout, Hosur, Tamil Nadu 635126', gstin: '33AABCB7781Q1Z6', state: 'Tamil Nadu', contact: 'K. Ramesh', terms: '60 days' },
  { code: 'CUS-05', name: 'Sunrise Laminates', addr: 'Survey 88, Waluj MIDC, Aurangabad, Maharashtra 431136', gstin: '27AAHFS5520R1Z4', state: 'Maharashtra', contact: 'Sunil Gore', terms: '30 days' },
  { code: 'CUS-06', name: 'Meridian Industrial Finishes', addr: 'Unit 3, Peenya Phase II, Bengaluru, Karnataka 560058', gstin: '29AACCM6604H1Z2', state: 'Karnataka', contact: 'Divya Rao', terms: '45 days' },
];

const QC_TESTS = {
  Monomer: [['Appearance', 'Clear, free of particles', 'Conforms'], ['Purity (GC)', '≥ 99.0 %', '99.0'], ['Moisture (KF)', '≤ 0.10 %', '0.10'], ['Colour (APHA)', '≤ 20', '20']],
  Solvent: [['Appearance', 'Clear, colourless', 'Conforms'], ['Purity (GC)', '≥ 98.5 %', '98.5'], ['Specific gravity @25°C', '0.860 – 0.875', '0.868'], ['Water content', '≤ 0.05 %', '0.05']],
  Feedstock: [['Appearance', 'Homogeneous liquid', 'Conforms'], ['Density @25°C', '0.78 – 0.84', '0.81'], ['Water content', '≤ 0.5 %', '0.5'], ['Distillation range', '120 – 160 °C', '140']],
  default: [['Appearance', 'As per specification', 'Conforms'], ['Assay', '≥ 98.0 %', '98.0'], ['Moisture', '≤ 0.5 %', '0.5'], ['Viscosity @25°C', '1200 – 1500 cP', '1350']],
};
const FQC_TESTS = [['Viscosity @25°C', 'As per TDS', 'cP'], ['Epoxy / Acid value', 'As per TDS', ''], ['Colour (Gardner)', '≤ 2', ''], ['Solid content', '≥ 99 %', '%'], ['Moisture (KF)', '≤ 0.1 %', '%']];

const ROUTES = [
  { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard', group: 'Overview' },
  { id: 'flow', label: 'Process Flow', icon: 'workflow', group: 'Overview' },
  { id: 'inward', label: 'Material Inward', icon: 'truck', group: 'Procurement & Quality' },
  { id: 'qc', label: 'Quality Control', icon: 'flask-conical', group: 'Procurement & Quality' },
  { id: 'store', label: 'Raw Material Store', icon: 'warehouse', group: 'Procurement & Quality' },
  { id: 'inventory', label: 'RM Inventory', icon: 'boxes', group: 'Procurement & Quality' },
  { id: 'status', label: 'Material Status', icon: 'tags', group: 'Procurement & Quality' },
  { id: 'distillation', label: 'Distillation', icon: 'test-tubes', group: 'Production' },
  { id: 'resin', label: 'Resin Production', icon: 'beaker', group: 'Production' },
  { id: 'batches', label: 'Batch Numbering', icon: 'hash', group: 'Production' },
  { id: 'output', label: 'Production Output', icon: 'package-check', group: 'Production' },
  { id: 'usage', label: 'Material Usage Report', icon: 'calendar-range', group: 'Production' },
  { id: 'finalqc', label: 'Final QC', icon: 'shield-check', group: 'Finished Goods' },
  { id: 'finalstore', label: 'Final Store', icon: 'archive', group: 'Finished Goods' },
  { id: 'fginventory', label: 'FG Inventory', icon: 'package', group: 'Finished Goods' },
  { id: 'sales', label: 'Sales & Orders', icon: 'shopping-cart', group: 'Sales & Billing' },
  { id: 'invoices', label: 'GST Invoices', icon: 'receipt-text', group: 'Sales & Billing' },
  { id: 'employees', label: 'Employees & Access', icon: 'users', group: 'People' },
  { id: 'attendance', label: 'HR Attendance', icon: 'calendar-check', group: 'People' },
  { id: 'reports', label: 'Reports & Analytics', icon: 'chart-column', group: 'Insights' },
  { id: 'audit', label: 'Audit Trail', icon: 'history', group: 'Insights' },
];

/* Role → route access. 'F' = full, 'V' = view only */
const ACCESS = {
  Admin: Object.fromEntries(ROUTES.map(r => [r.id, 'F'])),
  Inward: { dashboard: 'V', flow: 'V', inward: 'F', status: 'V', qc: 'V' },
  QC: { dashboard: 'V', flow: 'V', qc: 'F', inward: 'V', status: 'V', store: 'V' },
  Store: { dashboard: 'V', flow: 'V', store: 'F', inventory: 'F', status: 'V', usage: 'F', inward: 'V' },
  Production: { dashboard: 'V', flow: 'V', distillation: 'F', resin: 'F', batches: 'F', output: 'F', usage: 'V', inventory: 'V', status: 'V' },
  Resin: { dashboard: 'V', flow: 'V', resin: 'F', batches: 'V', output: 'F', usage: 'V', inventory: 'V' },
  Distillation: { dashboard: 'V', flow: 'V', distillation: 'F', batches: 'V', output: 'F', usage: 'V', inventory: 'V' },
  'Final QC': { dashboard: 'V', flow: 'V', finalqc: 'F', output: 'V' },
  'Final Store': { dashboard: 'V', flow: 'V', finalstore: 'F', fginventory: 'F', finalqc: 'V' },
  Sales: { dashboard: 'V', flow: 'V', sales: 'F', fginventory: 'V', invoices: 'V' },
  Accounts: { dashboard: 'V', flow: 'V', invoices: 'F', sales: 'V', reports: 'V', fginventory: 'V' },
  HR: { dashboard: 'V', flow: 'V', employees: 'F', attendance: 'F', reports: 'V' },
};
const ROLE_DESC = {
  Admin: 'Complete system access', Inward: 'Material receiving & inward entry', QC: 'Incoming material QC',
  Store: 'Material stock & issue', Production: 'Production planning across plants', Resin: 'Resin consumption & production',
  Distillation: 'Distillation consumption & production', 'Final QC': 'Finished product QC', 'Final Store': 'Finished goods stock',
  Sales: 'Purchase orders & sales', Accounts: 'Invoice & billing', HR: 'Employees & attendance',
};

/* =========================================================
   Seed generator — deterministic, relative to today
   ========================================================= */
function seedData() {
  const R = rng(1216);
  const ri = (a, b) => Math.floor(a + R() * (b - a + 1));
  const pick = arr => arr[Math.floor(R() * arr.length)];
  const r25 = n => Math.round(n / 25) * 25;
  const T = today();
  const NOW = new Date();
  const at = (dayOff, h, m) => { const d = addDays(T, dayOff); d.setHours(h, m, 0, 0); return d; };
  const cap = d => (d > NOW ? new Date(NOW.getTime() - 60000 * ri(5, 40)) : d);

  const S = {
    v: 1, createdAt: nowDT(),
    employees: SEED_EMPLOYEES.map(([code, name, login, dept, desig], i) => ({
      code, name, login, dept, desig, status: (code === 'EMP-112') ? 'Inactive' : 'Active',
      phone: `+91 98${pad(ri(10, 99))} ${pad(ri(100, 999), 3)} ${pad(ri(100, 999), 3)}`,
      email: `${login}@factoryflow.example`, joined: isoD(addDays(T, -ri(200, 2600))),
      shift: ['Resin', 'Distillation'].includes(dept) ? (i % 2 ? 'A' : 'B') : 'G', pwd: 'demo@123',
    })),
    materials: SEED_MATERIALS.map(([code, name, cat, opening, price, dept, loc, rack, lot]) => ({ code, name, cat, opening, price, dept, loc, rack, unit: 'kg', min: 0, lotSize: lot })),
    inwards: [], lots: [], stockTx: [], batches: [], issues: [], outputs: [], fgStock: [], fgTx: [],
    salesOrders: [], invoices: [], att: {}, leaves: [], audit: [], notifs: [],
    counters: { inward: {}, batch: {}, lot: {}, fqc: {}, fs: {}, so: {}, inv: {}, drum: 1001, out: {} },
    session: { role: 'Admin', emp: 'EMP-001' },
    customers: CUSTOMERS.map(c => ({ ...c })),
  };
  const E = code => S.employees.find(e => e.code === code);
  const byDept = dept => S.employees.filter(e => e.dept === dept && e.status === 'Active');
  const M = code => S.materials.find(m => m.code === code);
  const next = (bucket, date) => { const k = ym(date); S.counters[bucket][k] = (S.counters[bucket][k] || 0) + 1; return S.counters[bucket][k]; };
  const audit = (t, emp, action, record, prev, nxt, remarks = '', batch = '') => {
    const e = E(emp); S.audit.push({ id: 'AU' + (S.audit.length + 1), at: isoDT(t), emp: e.code, empName: e.name, dept: e.dept, action, record, batch, prev, next: nxt, remarks });
  };
  const tx = (t, mat, lot, type, qty, ref, emp, affects = true) => S.stockTx.push({ id: 'TX' + (S.stockTx.length + 1), at: isoDT(t), mat, lot, type, qty, ref, emp, affects });

  // opening stock lots (45 days ago)
  const openDay = at(-45, 8, 0);
  S.materials.forEach(m => {
    const lot = { lot: `OPN-${m.code.slice(3)}`, mat: m.code, inward: null, qty: m.opening, bal: m.opening, loc: m.loc, rack: m.rack, recvAt: isoDT(openDay), qcEmp: 'EMP-021', qcAt: isoDT(openDay), storeEmp: 'EMP-031', opening: true };
    S.lots.push(lot); tx(openDay, m.code, lot.lot, 'Opening Stock', m.opening, 'Opening balance', 'EMP-031');
  });

  // ---- inwards
  const usageWeight = { 'RM-1002': 4, 'RM-1003': 3, 'RM-1005': 4, 'RM-1007': 3, 'RM-1008': 4, 'RM-1016': 3, 'RM-1014': 2, 'RM-1015': 2, 'RM-1004': 2, 'RM-1011': 2, 'RM-1012': 2, 'RM-1001': 1, 'RM-1006': 2, 'RM-1009': 1, 'RM-1010': 1, 'RM-1013': 1 };
  const wList = Object.entries(usageWeight).flatMap(([k, w]) => Array(w).fill(k));
  const events = [];
  for (let d = -40; d <= 0; d++) {
    const date = addDays(T, d); if (date.getDay() === 0 && d !== 0) continue;
    const n = d === 0 ? 4 : (R() < .3 ? 3 : 2);
    for (let i = 0; i < n; i++) {
      const mat = M(pick(wList)); const sup = pick(SUPPLIERS.filter(s => s.mats.includes(mat.code)));
      const qty = r25(ri(mat.lotSize[0], mat.lotSize[1]));
      const t = cap(at(d, 8 + i * 2 + ri(0, 1), ri(0, 59)));
      const seq = next('inward', t);
      const emp = pick(['EMP-011', 'EMP-012']);
      const price = Math.round(mat.price * (0.95 + R() * 0.1));
      const poD = addDays(t, -ri(6, 20));
      const inw = {
        id: `INW/${yymm(t)}/${pad(seq, 3)}`, poNo: `FF/PO/${String(poD.getFullYear()).slice(2)}-${pad(ri(1100, 1899), 4)}`, poDate: isoD(poD),
        invNo: `${sup.code.replace('SUP-0', 'S')}/${String(t.getFullYear()).slice(2)}/${ri(2100, 8900)}`, invDate: isoD(addDays(t, -ri(1, 3))),
        mat: mat.code, supplier: sup.name, qty, unit: 'kg', price, total: qty * price, recvDate: isoD(t),
        dept: mat.dept === 'Distillation' ? 'Distillation' : (R() < .08 ? 'Maintenance' : 'Resin'), emp, at: isoDT(t),
        remarks: pick(['', '', 'Received in sealed drums', 'Tanker unloaded at bay 2', 'Seal intact, COA attached', '']), status: 'Pending QC', qc: null, store: null, history: [],
      };
      inw.history.push({ at: isoDT(t), emp, status: 'Pending QC', note: 'Inward entry created' });
      audit(t, emp, 'Material Inward Created', inw.id, '—', 'Pending QC', `${mat.name} · ${fN(qty)} kg from ${sup.name}`);
      const age = -d;
      // QC outcome
      let outcome;
      if (age >= 3) outcome = R() < .06 ? 'Rejected' : 'Store';
      else if (age === 2) outcome = i === 0 ? 'QCApproved' : 'Store';
      else if (age === 1) outcome = i % 2 === 0 ? 'QCApproved' : 'Under';
      else outcome = i < 2 ? 'Pending' : 'Under';
      if (age === 5 && i === 0) outcome = 'Hold';
      if (age === 12 && i === 1) outcome = 'Rejected';
      if (outcome === 'Under') {
        const qt = cap(new Date(t.getTime() + 3600000 * ri(1, 3)));
        inw.status = 'Under QC Inspection'; inw.history.push({ at: isoDT(qt), emp: 'EMP-022', status: 'Under QC Inspection', note: 'Sample drawn for testing' });
        audit(qt, 'EMP-022', 'QC Inspection Started', inw.id, 'Pending QC', 'Under QC Inspection', 'Sample drawn');
      }
      if (['Store', 'QCApproved', 'Rejected', 'Hold'].includes(outcome)) {
        const qt = cap(new Date(t.getTime() + 3600000 * ri(3, 20)));
        const qcEmp = pick(['EMP-021', 'EMP-022', 'EMP-023']);
        const tests = (QC_TESTS[mat.cat] || QC_TESTS.default).map(([name, spec, req]) => {
          let act = req === 'Conforms' ? 'Conforms' : String(round2(parseFloat(req) * (outcome === 'Rejected' ? 0.93 : (0.995 + R() * 0.01))));
          if (name.startsWith('Moisture') || name.startsWith('Water') || name.startsWith('Colour')) act = String(round2(parseFloat(req) * (outcome === 'Rejected' ? 1.6 : (0.5 + R() * 0.4))));
          return { name, spec, req, act, result: outcome === 'Rejected' && /Purity|Assay|Moisture|Water/.test(name) ? 'Fail' : 'Pass' };
        });
        const decision = outcome === 'Rejected' ? 'Rejected' : outcome === 'Hold' ? 'Hold' : 'QC Approved';
        const approvedQty = decision === 'QC Approved' ? qty : 0;
        const lotNo = decision === 'QC Approved' ? `LOT-${yymm(qt)}${pad(qt.getDate())}-${pad(next('lot', qt))}` : null;
        inw.qc = { tests, remarks: decision === 'Rejected' ? 'Purity below specification; moisture out of limit. Return to supplier.' : decision === 'Hold' ? 'COA mismatch — awaiting clarification from supplier.' : 'All parameters within specification.', emp: qcEmp, at: isoDT(qt), decision, approvedQty, lot: lotNo };
        inw.status = decision; inw.history.push({ at: isoDT(qt), emp: qcEmp, status: decision, note: inw.qc.remarks });
        audit(qt, qcEmp, decision === 'QC Approved' ? 'QC Approved' : decision === 'Rejected' ? 'QC Rejected' : 'QC Hold', inw.id, 'Pending QC', decision, inw.qc.remarks, lotNo || '');
        if (decision === 'QC Approved') {
          tx(qt, mat.code, lotNo, 'Inward', qty, inw.id, emp, false);
          tx(qt, mat.code, lotNo, 'QC Approval', approvedQty, inw.id, qcEmp, false);
        }
        if (outcome === 'Store') {
          const st = cap(new Date(qt.getTime() + 3600000 * ri(1, 16)));
          events.push({ t: st, kind: 'store', inw, mat, lotNo, qcEmp, qt });
        }
      }
      S.inwards.push(inw);
    }
  }

  // ---- production batches
  for (let d = -32; d <= 0; d++) {
    const date = addDays(T, d); if (date.getDay() === 0) continue;
    const n = d === 0 ? 2 : (R() < .4 ? 2 : 1);
    for (let i = 0; i < n; i++) {
      const dept = (i === 0) ? (R() < .62 ? 'Resin' : 'Distillation') : (R() < .5 ? 'Resin' : 'Distillation');
      const product = pick(PRODUCTS.filter(p => p.dept === dept));
      const t = cap(at(d, 7 + i * 5 + ri(0, 2), ri(0, 59)));
      events.push({ t, kind: 'batch', dept, product, d, i });
    }
  }
  events.sort((a, b) => a.t - b.t);

  const availLots = (mat, t) => S.lots.filter(l => l.mat === mat && l.bal > 0 && pd(l.recvAt) <= t).sort((a, b) => pd(a.recvAt) - pd(b.recvAt));
  const matBal = mat => S.lots.filter(l => l.mat === mat).reduce((s, l) => s + l.bal, 0);

  for (const ev of events) {
    if (ev.kind === 'store') {
      const { inw, mat, lotNo, qt, t = ev.t } = ev;
      const storeEmp = pick(['EMP-031', 'EMP-032']);
      const lot = { lot: lotNo, mat: mat.code, inward: inw.id, qty: inw.qty, bal: inw.qty, loc: mat.loc, rack: mat.rack + '-' + ri(1, 6), recvAt: isoDT(t), qcEmp: ev.qcEmp, qcAt: isoDT(qt), storeEmp, supplier: inw.supplier };
      S.lots.push(lot);
      inw.store = { recvQty: inw.qty, lot: lotNo, loc: lot.loc, rack: lot.rack, verified: true, remarks: pick(['Physically verified, OK', 'Drums counted and labelled', 'Weighbridge slip matched', 'Stored on pallets']), emp: storeEmp, at: isoDT(t) };
      inw.status = 'Store Approved'; inw.history.push({ at: isoDT(t), emp: storeEmp, status: 'Store Approved', note: `Verified & stocked at ${lot.loc} / ${lot.rack}` });
      tx(t, mat.code, lotNo, 'Store Receipt', inw.qty, inw.id, storeEmp);
      audit(t, storeEmp, 'Store Verification Confirmed', inw.id, 'QC Approved', 'Store Approved', `${fN(inw.qty)} kg added to stock · ${lot.loc}/${lot.rack}`, lotNo);
    } else {
      const { dept, product, t } = ev;
      const seq = next('batch', t); const bno = batchNoFor(t, seq);
      const sup = dept === 'Resin' ? 'EMP-051' : 'EMP-061';
      const emp = pick(byDept(dept)).code;
      const reactor = pick(REACTORS[dept]);
      const mats = [];
      for (const [mc, lo, hi] of product.recipe) {
        let need = dept === 'Resin' ? Math.round(ri(lo, hi) / 5) * 5 : r25(ri(lo, hi));
        const total = availLots(mc, t).reduce((s, l) => s + l.bal, 0);
        need = Math.min(need, Math.floor(total * 0.6));
        if (need <= 0) continue;
        let rem = need;
        for (const l of availLots(mc, t)) {
          if (rem <= 0) break; const take = Math.min(rem, l.bal); l.bal -= take; rem -= take;
          const iss = { id: 'ISS' + (S.issues.length + 1), batch: bno, dept, mat: mc, lot: l.lot, qty: take, at: isoDT(t), emp, reactor, bal: 0 };
          iss.bal = matBal(mc); S.issues.push(iss);
          tx(t, mc, l.lot, 'Production Issue', -take, bno, emp);
          mats.push({ mat: mc, lot: l.lot, qty: take });
        }
      }
      const batch = { no: bno, dept, product: product.code, reactor, emp, startAt: isoDT(t), mats, status: 'Running', remarks: pick(['', 'Standard recipe', 'Charged as per BMR', '']), output: null };
      S.batches.push(batch);
      audit(t, emp, dept === 'Resin' ? 'Resin Batch Started' : 'Distillation Batch Started', bno, '—', 'Running', `${product.name} · ${reactor} · ${mats.length} material(s) issued`, bno);
    }
  }

  // ---- outputs, final QC, final store
  const ageOf = b => Math.round((T - addDays(pd(b.startAt), 0).setHours(0, 0, 0, 0)) / 864e5);
  const runningIdx = new Set(S.batches.map((b, i) => [b, i]).filter(([b]) => ageOf(b) === 0).map(([, i]) => i));
  const lastPrev = S.batches.map((b, i) => [b, i]).filter(([b]) => ageOf(b) > 0).pop(); if (lastPrev) runningIdx.add(lastPrev[1]);
  const doneIdx = S.batches.map((b, i) => i).filter(i => !runningIdx.has(i));
  const rankOf = i => doneIdx.length - 1 - doneIdx.indexOf(i); // 0 = newest finished batch
  S.batches.forEach((b, idx) => {
    const st = pd(b.startAt); const age = ageOf(b);
    if (runningIdx.has(idx)) return; // still running
    const rank = rankOf(idx);
    const p = PRODUCTS.find(x => x.code === b.product);
    const used = b.mats.reduce((s, m) => s + m.qty, 0);
    const qty = Math.round(used * (p.yield[0] + R() * (p.yield[1] - p.yield[0])) / 5) * 5;
    const drums = Math.max(1, Math.ceil(qty / p.drum));
    const end = cap(new Date(st.getTime() + 3600000 * ri(7, 12)));
    const shiftK = st.getHours() < 14 ? 'A' : 'B';
    const oseq = next('out', end);
    const out = {
      id: `OUT/${yymm(end)}/${pad(oseq, 3)}`, batch: b.no, dept: b.dept, running: b.mats.map(m => M(m.mat).name).filter((v, i, a) => a.indexOf(v) === i).join(', '),
      product: p.code, qty, unit: 'kg', drumFrom: S.counters.drum, drumTo: S.counters.drum + drums - 1, drums, shift: shiftK,
      start: fTime(isoDT(st)), end: fTime(isoDT(end)), emp: b.emp, date: isoD(end), at: isoDT(end), remarks: pick(['', 'Normal run', 'Filtered and drummed', '']), status: 'Pending Final QC', fqc: null, fs: null,
    };
    S.counters.drum += drums;
    b.status = 'Output Submitted'; b.output = out.id; b.endAt = isoDT(end);
    b.mats.forEach(m => tx(end, m.mat, m.lot, 'Production Consumption', 0, b.no, b.emp, false));
    audit(end, b.emp, 'Production Output Submitted', out.id, 'Running', 'Pending Final QC', `${fN(qty)} kg ${p.name} · ${drums} drums`, b.no);
    if (rank >= 3) {
      const qt = cap(new Date(end.getTime() + 3600000 * ri(2, 10)));
      const qcEmp = pick(['EMP-071', 'EMP-072']);
      let decision = 'Approved';
      if (rank === 9) decision = 'Rejected'; if (rank === 6) decision = 'Hold';
      const fno = `FQC/${yymm(qt)}/${pad(next('fqc', qt), 3)}`;
      out.fqc = { no: fno, tests: FQC_TESTS.map(([n, s]) => ({ name: n, spec: s, act: decision === 'Rejected' && n.startsWith('Visc') ? 'Out of range' : 'Within spec', result: decision === 'Rejected' && n.startsWith('Visc') ? 'Fail' : 'Pass' })), remarks: decision === 'Approved' ? 'Product conforms to TDS.' : decision === 'Rejected' ? 'Viscosity out of range — send for rework.' : 'Colour borderline; retest after 24 h.', emp: qcEmp, at: isoDT(qt), decision };
      out.status = decision === 'Approved' ? 'FQC Approved' : decision;
      audit(qt, qcEmp, 'Final QC ' + decision, out.id, 'Pending Final QC', out.status, out.fqc.remarks, b.no);
      if (decision === 'Approved' && rank >= 5) {
        const ft = cap(new Date(qt.getTime() + 3600000 * ri(1, 6)));
        const femp = 'EMP-081';
        const fsno = `FS/${yymm(ft)}/${pad(next('fs', ft), 3)}`;
        const loc = pick(FG_LOCS); const rack = `${loc.includes('Yard') ? 'Y' : 'W'}-${pad(ri(1, 24))}`;
        out.fs = { no: fsno, qty, drums, loc, rack, emp: femp, at: isoDT(ft), remarks: 'Received in good condition' };
        out.status = 'In Final Store'; b.status = 'Completed';
        S.fgStock.push({ id: fsno, product: p.code, batch: b.no, out: out.id, fqc: fno, prodDate: out.date, qty, avail: qty, drums, drumFrom: out.drumFrom, drumTo: out.drumTo, loc, rack, emp: femp, at: isoDT(ft) });
        S.fgTx.push({ at: isoDT(ft), product: p.code, batch: b.no, type: 'Final Store Receipt', qty, ref: fsno, emp: femp });
        audit(ft, femp, 'Final Store Entry Confirmed', fsno, 'FQC Approved', 'In Final Store', `${fN(qty)} kg added to finished stock · ${loc}/${rack}`, b.no);
      }
    }
    S.outputs.push(out);
  });

  // ---- sales orders & invoices
  const prodCodes = PRODUCTS.map(p => p.code);
  for (let d = -34; d <= -1; d += ri(2, 4)) {
    const t = at(d, ri(10, 16), ri(0, 59));
    const c = pick(CUSTOMERS);
    const nItems = R() < .4 ? 2 : 1;
    const items = [];
    for (let k = 0; k < nItems; k++) {
      const pc = pick(prodCodes); const p = PRODUCTS.find(x => x.code === pc); if (items.find(it => it.product === p.code)) continue;
      items.push({ product: p.code, hsn: p.hsn, qty: r25(ri(400, 2200)), unit: 'kg', rate: p.rate + ri(-6, 8), disc: pick([0, 0, 2, 2.5, 5]) });
    }
    const seq = next('so', t);
    const so = {
      id: `SO/${yymm(t)}/${pad(seq, 3)}`, customer: c.code, poNo: `${c.name.split(' ')[0].slice(0, 3).toUpperCase()}/PO/${ri(2200, 9800)}`, poDate: isoD(addDays(t, -ri(0, 2))),
      items, gst: 18, deliveryDate: isoD(addDays(t, ri(5, 14))), deliveryLoc: c.addr.split(',').slice(-2).join(',').trim(), payTerms: c.terms,
      transport: pick(['By road — customer vehicle', 'Freight paid — VRL Logistics (demo)', 'Ex-works', 'By road — company tie-up transporter']), req: pick(['COA with every batch', 'Drums to be palletised', 'Max 2 batches per lot', 'TDS & MSDS required']), remarks: '',
      status: 'Open', emp: pick(['EMP-091', 'EMP-092']), at: isoDT(t),
    };
    audit(t, so.emp, 'Sales Order Created', so.id, '—', 'Open', `${c.name} · PO ${so.poNo}`);
    S.salesOrders.push(so);
  }
  S.salesOrders.forEach((so, i) => {
    const t0 = pd(so.at); const age = Math.round((T - t0) / 864e5);
    if (age < 5 || i % 5 === 4) return;
    // dispatch from FG stock
    const it = so.items.map(x => ({ ...x }));
    let ok = true;
    it.forEach(x => { const av = S.fgStock.filter(f => f.product === x.product && pd(f.at) <= addDays(t0, 3)).reduce((s, f) => s + f.avail, 0); if (av <= 0) ok = false; else x.qty = Math.min(x.qty, r25(av * .6)) || 25; });
    if (!ok) return;
    const t = cap(addDays(t0, ri(2, 4)));
    t.setHours(ri(11, 17), ri(0, 59));
    it.forEach(x => {
      let rem = x.qty;
      S.fgStock.filter(f => f.product === x.product && f.avail > 0).sort((a, b) => pd(a.at) - pd(b.at)).forEach(f => { if (rem <= 0) return; const take = Math.min(rem, f.avail); f.avail -= take; rem -= take; S.fgTx.push({ at: isoDT(t), product: x.product, batch: f.batch, type: 'Dispatch', qty: -take, ref: '', emp: 'EMP-081' }); });
    });
    next('inv', t); const id = `FF/${String(t.getFullYear()).slice(2)}-${pad(S.invoices.length + 1, 4)}`;
    S.fgTx.filter(f => f.type === 'Dispatch' && f.ref === '').forEach(f => f.ref = id);
    const inv = { id, date: isoD(t), so: so.id, customer: so.customer, items: it, vehicle: `MH-${pad(ri(4, 46))}-${String.fromCharCode(65 + ri(0, 25))}${String.fromCharCode(65 + ri(0, 25))}-${ri(1000, 9999)}`, payTerms: so.payTerms, preparedBy: 'EMP-102', checkedBy: 'EMP-101', at: isoDT(t), paid: age > 22 ? true : (R() < .3) };
    S.invoices.push(inv); so.status = 'Invoiced'; so.invoice = id;
    audit(t, 'EMP-102', 'Invoice Generated', id, 'Open', 'Invoiced', `${CUSTOMERS.find(c => c.code === so.customer).name} · against ${so.id}`);
  });

  // ---- minimum stock levels tuned so a few materials sit below minimum
  const lowSet = ['RM-1013', 'RM-1010', 'RM-1006', 'RM-1009'];
  S.materials.forEach(m => {
    const bal = matBal(m.code);
    m.min = lowSet.includes(m.code) ? Math.max(25, Math.round(bal * (m.code === 'RM-1013' ? 2.4 : 1.35) / 25) * 25 || 50) : Math.max(25, Math.round(bal * .32 / 25) * 25);
  });

  // ---- attendance (previous month + current month to date)
  const holidays = { [isoD(new Date(T.getFullYear(), T.getMonth() - 1, 9))]: 'Festival Holiday', [isoD(new Date(T.getFullYear(), T.getMonth(), 25))]: 'Christmas' };
  S.holidays = holidays;
  const start = new Date(T.getFullYear(), T.getMonth() - 1, 1);
  S.employees.forEach((e, ei) => {
    S.att[e.code] = {};
    for (let d = new Date(start); d <= T; d = addDays(d, 1)) {
      const k = isoD(d); const isToday = k === isoD(T);
      let rec;
      if (holidays[k]) rec = { st: 'HO', remarks: holidays[k] };
      else if (d.getDay() === 0) rec = { st: 'WO' };
      else {
        const r = R();
        const sh = SHIFTS[e.shift];
        if (e.status === 'Inactive' && d > addDays(T, -20)) rec = { st: 'A', remarks: 'Separated / inactive' };
        else if (r < .035) rec = { st: 'A', remarks: 'Absent without intimation' };
        else if (r < .07) rec = { st: 'L', leave: pick(['CL', 'SL', 'PL']), remarks: 'Leave approved' };
        else if (r < .09) rec = { st: 'HD', in: sh.start, out: addMin(sh.start, 270), remarks: 'Half day — personal work' };
        else {
          const late = R() < .1 ? ri(12, 35) : ri(-12, 8);
          const ot = R() < .18 ? ri(45, 150) : ri(-10, 25);
          const inT = addMin(sh.start, late); const outT = addMin(sh.end, ot);
          rec = { st: 'P', in: inT, out: isToday && new Date().getHours() < 18 && e.shift === 'G' ? '' : outT, remarks: late > 10 ? 'Late — traffic' : '' };
        }
      }
      rec.shift = e.shift; rec.verified = !isToday; rec.sign = rec.st === 'P' || rec.st === 'HD';
      S.att[e.code][k] = rec;
    }
  });
  S.leaves = [
    { id: 'LV-041', emp: 'EMP-052', type: 'CL', from: isoD(addDays(T, 2)), to: isoD(addDays(T, 2)), days: 1, reason: 'Family function', status: 'Pending', at: isoDT(addDays(T, -1)) },
    { id: 'LV-040', emp: 'EMP-023', type: 'SL', from: isoD(addDays(T, -3)), to: isoD(addDays(T, -2)), days: 2, reason: 'Fever', status: 'Approved', at: isoDT(addDays(T, -4)) },
    { id: 'LV-039', emp: 'EMP-092', type: 'PL', from: isoD(addDays(T, 6)), to: isoD(addDays(T, 10)), days: 5, reason: 'Annual vacation', status: 'Pending', at: isoDT(addDays(T, -2)) },
    { id: 'LV-038', emp: 'EMP-062', type: 'CL', from: isoD(addDays(T, -8)), to: isoD(addDays(T, -8)), days: 1, reason: 'Bank work', status: 'Approved', at: isoDT(addDays(T, -10)) },
    { id: 'LV-037', emp: 'EMP-012', type: 'Other', from: isoD(addDays(T, -6)), to: isoD(addDays(T, -6)), days: 1, reason: 'Exam', status: 'Rejected', at: isoDT(addDays(T, -9)) },
    { id: 'LV-036', emp: 'EMP-081', type: 'SL', from: isoD(addDays(T, 1)), to: isoD(addDays(T, 1)), days: 1, reason: 'Medical check-up', status: 'Pending', at: isoDT(addDays(T, 0)) },
  ];
  S.leaveQuota = { CL: 8, SL: 7, PL: 15 };

  S.audit.sort((a, b) => pd(a.at) - pd(b.at));
  S.stockTx.sort((a, b) => pd(a.at) - pd(b.at));
  S.fgTx.sort((a, b) => pd(a.at) - pd(b.at));

  // one running batch per reactor / column
  Object.keys(REACTORS).forEach(dept => {
    const free = REACTORS[dept].slice();
    S.batches.filter(b => b.dept === dept && b.status === 'Running').forEach(b => {
      const r = free.includes(b.reactor) ? b.reactor : free[0]; if (!r) return;
      free.splice(free.indexOf(r), 1);
      if (r !== b.reactor) { S.issues.filter(x => x.batch === b.no).forEach(x => { x.reactor = r; }); S.audit.filter(a => a.record === b.no || a.batch === b.no).forEach(a => { if (a.remarks) a.remarks = a.remarks.replace(b.reactor, r); }); b.reactor = r; }
    });
  });
  // notifications
  const pend = S.inwards.filter(i => i.status === 'Pending QC');
  S.notifs = [
    ...pend.slice(-2).map(i => ({ id: 'N' + i.id, at: i.at, icon: 'flask-conical', tone: 'amber', title: 'New material awaiting QC', text: `${i.id} · ${M(i.mat).name} · ${fN(i.qty)} kg`, route: 'qc', read: false })),
    { id: 'N-low', at: isoDT(addDays(NOW, 0)), icon: 'triangle-alert', tone: 'red', title: 'Low stock alert', text: `${lowSet.length} raw materials are below minimum stock level`, route: 'inventory', read: false },
    ...S.outputs.filter(o => o.status === 'Pending Final QC').slice(-2).map(o => ({ id: 'N' + o.id, at: o.at, icon: 'shield-check', tone: 'blue', title: 'Output awaiting Final QC', text: `Batch ${o.batch} · ${fN(o.qty)} kg`, route: 'finalqc', read: false })),
    { id: 'N-leave', at: S.leaves[0].at, icon: 'calendar-check', tone: 'gray', title: 'Leave request pending', text: `${E('EMP-052').name} requested 1 day CL`, route: 'attendance', read: true },
  ];
  return S;
}
function addMin(hhmm, m) { const [h, mi] = hhmm.split(':').map(Number); let t = h * 60 + mi + m; t = ((t % 1440) + 1440) % 1440; return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`; }

/* =========================================================
   Store
   ========================================================= */
let S;
function loadStore() {
  try { const raw = localStorage.getItem(STORE_KEY); if (raw) { S = JSON.parse(raw); if (S && S.v === 1) return; } } catch (e) { /* ignore */ }
  S = seedData(); saveStore();
}
function saveStore() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }
function resetStore() { localStorage.removeItem(STORE_KEY); S = seedData(); saveStore(); }

/* lookups */
const emp = code => S.employees.find(e => e.code === code) || { name: code || '—', code: code || '—', dept: '—', desig: '' };
const mat = code => S.materials.find(m => m.code === code) || { name: code, code, unit: 'kg' };
const prod = code => PRODUCTS.find(p => p.code === code) || { name: code, code };
const cust = code => ((S && S.customers) || CUSTOMERS).find(c => c.code === code) || { name: code, addr: '', gstin: '', state: '' };
const me = () => emp(S.session.emp);
const role = () => S.session.role;
function matBalance(code) { return S.lots.filter(l => l.mat === code).reduce((s, l) => s + l.bal, 0); }
function lotStatus(l) { if (l.bal <= 0) return 'Fully Used'; if (l.bal < l.qty) return 'Partially Used'; return 'Available'; }
function fgAvail(code) { return S.fgStock.filter(f => f.product === code).reduce((s, f) => s + f.avail, 0); }
function nextId(bucket, prefix, digits = 3, date = new Date()) {
  const k = ym(date); S.counters[bucket][k] = (S.counters[bucket][k] || 0) + 1;
  return `${prefix}/${yymm(date)}/${pad(S.counters[bucket][k], digits)}`;
}
function peekBatchNo(date = new Date()) { return batchNoFor(date, (S.counters.batch[ym(date)] || 0) + 1); }
function takeBatchNo(date = new Date()) { const k = ym(date); S.counters.batch[k] = (S.counters.batch[k] || 0) + 1; return batchNoFor(date, S.counters.batch[k]); }

/* Every demo transaction is recorded with employee, department, date & time */
function logAudit(action, record, prev, next, remarks = '', batch = '') {
  const e = me();
  S.audit.push({ id: 'AU' + (S.audit.length + 1) + '-' + Date.now(), at: nowDT(), emp: e.code, empName: e.name, dept: role() === 'Admin' ? e.dept : role(), action, record, batch, prev, next, remarks });
}
function pushNotif(icon, tone, title, text, route) {
  S.notifs.unshift({ id: 'N' + Date.now() + Math.random(), at: nowDT(), icon, tone, title, text, route, read: false });
}
