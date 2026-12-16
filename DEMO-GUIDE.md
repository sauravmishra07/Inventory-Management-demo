# FactoryFlow ERP — Demo Guide

FactoryFlow ERP is a clickable prototype of a manufacturing ERP for a chemical plant. It covers everything from the supplier gate to the GST invoice: material inward, QC, raw material store, resin and distillation production, final QC, finished goods, sales orders, GST invoices, HR attendance, reports and audit trail.

The sample company is **Demo Chemicals Pvt. Ltd.** All suppliers, customers, employees and transactions are made up. A yellow ribbon at the top of every page says so.

---

## 1. Opening the demo

1. Open the project folder and double-click **`index.html`**. It opens in your browser. Nothing needs to be installed.
2. Use **Chrome or Edge**, at 100% zoom. For a presentation, press **F11** for full screen.
3. **The computer needs internet.** Fonts, icons, charts and the PDF export load from the web. Without internet, icons and charts will be blank.

> Tip: When presenting from another laptop, copy only `index.html`. The `src` folder is only needed if you want to edit the app.

---

## 2. Signing in

The login screen has two ways in:

| Option | What happens |
|---|---|
| **Enter demo as Administrator** | One click. Opens as Admin with access to every page. Use this for most demos. |
| **Sign in** with a department | Pick a department in the *Sign in as department* list. Login ID and password can be anything. The app opens with only that department's pages unlocked. |

You can change the role at any time without logging out. Click the **name in the top-right corner** and pick a department under *Preview as department*.

---

## 3. Before every demo

- Click **Reset demo data** in the yellow ribbon (or in the top-right name menu). This restores a clean sample data set, so the queues have the right items for the walkthrough.
- Data is saved **in this browser only**. Records you create stay after a refresh, but they don't move to another computer or browser.
- Dates in the sample data always follow **today's date**, so the demo always looks current.

---

## 4. Suggested demo script (15–20 minutes)

This script follows **one material from supplier to invoice**, which is the story clients care about most. The talking points in *italics* are what to say on each screen.

### Step 1 — Dashboard (2 min)
Page: **Dashboard**
- Show the 8 KPI cards (inward, QC pending, approved, stock, consumption, output, Final QC pending, finished goods). Click **Today / This week / This month** and watch the numbers update.
- Scroll to the **Production pipeline**. It shows how many records are waiting at each stage.
- Point out the charts, **Pending approvals**, **Low stock alerts** and **Recent transactions**.
- *"Management sees the whole plant on one screen and can drill into any number."*

### Step 2 — Process Flow (1 min)
Page: **Process Flow**
- Click any stage box. The right panel shows its department, live count, pending approvals and related records.
- Scroll down to the **14 business rules** the system enforces.
- *"This is the full lifecycle. Every box is a screen in the ERP."*

### Step 3 — Material Inward (2 min)
Page: **Material Inward** → **Create Material Inward**
- First click **Submit to QC** with the form empty. Mandatory fields turn red and the entry is blocked.
- Fill in the PO number, invoice number, material, supplier, quantity, price and department. Material code and total amount fill in automatically.
- Submit. The entry is saved as **Pending QC** and appears at the top of the list.
- *"The gate team can't skip fields. Every entry goes straight to the QC queue."*

### Step 4 — Quality Control (2 min)
Page: **Quality Control** → *Pending inspection* tab → **Inspect** on your new entry
- Type actual values for each test. Put one value outside the spec (for example, Purity 98.2 when the spec is ≥ 99.0). The result turns **Fail**.
- Click **Approve**. It is **blocked** because a test failed.
- Correct the value (for example, 99.4) and approve. A **lot number** is created automatically.
- Also mention **Hold** and **Reject**. Both need remarks, and held or rejected material can never be used in production.

### Step 5 — Raw Material Store (1 min)
Page: **Raw Material Store** → **Verify & stock**
- Clicking Confirm without ticking **Physical verification completed** is blocked.
- Tick the box and confirm. The *Stock before → Receipt → Stock after* summary shows the stock going up.
- Show the **Blocked by QC** tab. Material that isn't approved can't be stored.

### Step 6 — RM Inventory (1 min)
Page: **RM Inventory**
- The stock register shows opening, inward, QC, store, issue, consumption and balance for every material.
- Click a material row to open its history and balance chart.
- Point out **Stock adjustment**. Only Admin can change stock by hand (you can show this later with a role switch).

### Step 7 — Resin Production (3 min) ⭐ key screen
Page: **Resin Production** → **New resin batch**
- The **batch number is generated automatically** (format `NNN/MM/YYYY`).
- Choose a product and pick reactor **R-04 — idle**.
- Click **Load standard recipe** to add 5 materials at once. You can also add rows yourself, **up to 15**.
- Optional: type a quantity larger than the available stock. It is blocked.
- Click **OK / Submit batch**. A popup shows each material's stock **before → used → after**. Stock is reduced automatically, oldest lot first (FIFO).
- *"One batch can consume up to 15 materials, and stock is never allowed to go negative."*

### Step 8 — Batch Numbering (1 min)
Page: **Batch Numbering**
- Explain the format **001/12/2026**: running number / month / year.
- In the simulator, click **Generate batch no.** a few times, then **Jump to next month**. The counter **restarts at 001**.

### Step 9 — Production Output (1 min)
Page: **Production Output** → *Awaiting output* → **Submit output** on your batch
- Enter the output quantity. The drum numbers and drum count fill in automatically, and yield is shown.
- Submit. The output moves to **Final QC**.

### Step 10 — Final QC and Final Store (2 min)
Page: **Final QC** → **Inspect**
- Click **Mark all within spec**, then **Approve**.

Page: **Final Store** → **Store entry**
- Choose a storage location, type a rack number and confirm. A message shows finished goods stock going up (for example, 3,530 → 4,450 kg).
- Show the **Not approved** tab. Rejected or held output can't enter the Final Store.

### Step 11 — FG Inventory (30 sec)
Page: **FG Inventory**
- One card per product shows live stock, drums and lots. The *Stock by batch* and *Stock movements* tabs give the detail.

### Step 12 — Sales Order (2 min)
Page: **Sales & Orders** → **New purchase order**
- Choose a customer. GSTIN and address fill in automatically.
- Add a product row with quantity, rate and discount %. Subtotal, discount, CGST/SGST and grand total update as you type.
- Leave the PO number empty and click **Submit order**. Submission is blocked and the missing fields are listed. Fill them in and submit.
- Mention **Save as draft** for incomplete orders.

### Step 13 — GST Invoice (2 min)
Page: **GST Invoices** → **Create invoice**
- Pick the order you just created. Customer, GST and items fill in automatically. Enter a vehicle number.
- **Save & preview**. The invoice shows the tax split, round-off and **amount in words**.
- Click **Print invoice**.
- To show **IGST**, open an invoice for an out-of-state customer such as *Meridian Industrial Finishes* (Karnataka). Maharashtra customers get CGST + SGST; out-of-state customers get IGST.

### Step 14 — Access control (1 min)
- Click your name (top-right) → choose **QC**. Most sidebar items now show a lock.
- Open **Sales & Orders**. A *not available for the QC role* page explains which roles can open it.
- Switch back to **Admin**.

### Step 15 — Audit Trail (1 min)
Page: **Audit Trail**
- Everything you just did appears here, with employee, department, date, time and old → new status.
- Switch to **Timeline** view for the story view.
- *"Every approval and rejection is traceable."*

### Optional extras
- **Material Usage Report**: filter by date, material, batch, department and more, then export to Excel or PDF.
- **Reports & Analytics**: 13 ready reports with charts and export.
- **HR Attendance**: daily attendance, monthly calendar, leave approvals.
- **Employees & Access**: add an employee, and see the access matrix by department.

---

## 5. Page-by-page reference

### Overview
| Page | What's on it | Things to try |
|---|---|---|
| **Dashboard** | 8 KPI cards with trend, production pipeline, production vs consumption chart, stock distribution, department performance, material flow, recent inward, pending approvals, production activity, low stock, recent transactions | Change date range and department filter, click KPI cards, Export |
| **Process Flow** | 15-stage interactive flowchart with live counts, plus the 14 business rules | Click stages, *Demo walkthrough* button |

### Procurement & Quality
| Page | What's on it | Things to try |
|---|---|---|
| **Material Inward** | Inward register (PO, invoice, material, supplier, qty, amount, department, status) and summary cards | Create inward, search and filter, click a row for details and print slip |
| **Quality Control** | Tabs: *Pending inspection*, *On hold*, *Inspection history*. Rejection rate | Start / Inspect, Approve / Reject / Hold, Release a held lot |
| **Raw Material Store** | Tabs: *Awaiting verification*, *Verified receipts*, *Blocked by QC* | Verify & stock |
| **RM Inventory** | Tabs: *Stock register*, *Lots / batches*, *Stock movements*. Low-stock highlights | Click a material, Stock adjustment (Admin only) |
| **Material Status** | 9 status cards (Pending QC, Under QC Inspection, QC Approved, Store Approved, Available, Partially Used, Fully Used, Rejected, Hold) | Click a card to filter the list |

### Production
| Page | What's on it | Things to try |
|---|---|---|
| **Distillation** | Column cards (DC-01, DC-02), tabs: *Available materials*, *Batches*, *Date-wise usage* | New material issue |
| **Resin Production** | Reactor cards (R-01 to R-04), tabs: *Batches*, *Available materials*, *Date-wise usage* | New resin batch (up to 15 materials), Load standard recipe |
| **Batch Numbering** | Next batch number, monthly counters, simulator, batch register | Generate, Jump to next month, Reset simulator |
| **Production Output** | Tabs: *Awaiting output*, *Production history*, *Output analytics* | Submit production output |
| **Material Usage Report** | 8 filters, daily usage chart, detailed usage table | CSV / Excel / PDF / Print, Clear filters |

### Finished Goods
| Page | What's on it | Things to try |
|---|---|---|
| **Final QC** | Tabs: *Awaiting inspection*, *Hold / rejected*, *History* | Inspect, Mark all within spec, Approve / Hold / Reject |
| **Final Store** | Tabs: *Awaiting entry*, *Received*, *Not approved* | Store entry |
| **FG Inventory** | Product stock cards, tabs: *Stock by batch*, *Stock movements* | Filters, Export |

### Sales & Billing
| Page | What's on it | Things to try |
|---|---|---|
| **Sales & Orders** | Tabs: *Sales dashboard*, *Purchase orders*, *Customer directory*, *Order history* | New purchase order, Save as draft, add a customer |
| **GST Invoices** | Invoice register with payment status, outstanding and overdue | Create invoice, Print, Mark as paid |

### People
| Page | What's on it | Things to try |
|---|---|---|
| **Employees & Access** | Tabs: *Employee directory*, *Access permissions* (matrix), *Departments* | Add / edit / delete an employee |
| **HR Attendance** | Tabs: *Daily attendance*, *Attendance register*, *Monthly calendar*, *Leave management*, *Attendance reports* | Mark attendance, Verify all, approve leave |

### Insights
| Page | What's on it | Things to try |
|---|---|---|
| **Reports & Analytics** | 13 reports: Department, Material, Batch, Employee, Date, Supplier, Production, QC, RM stock, Finished goods, Attendance, Sales, Invoice | Date range, CSV / Excel / PDF / Print |
| **Audit Trail** | Every action with employee, department, record, batch and old → new status. Table or Timeline view | Date range, filters, Export |

---

## 6. Business rules the demo enforces

| # | Rule | Where to show it |
|---|---|---|
| 1 | Material can't go to Store without QC approval | Raw Material Store → *Blocked by QC* |
| 2 | Rejected or held material can't be used in production | Resin / Distillation → *Available materials* lists only approved lots |
| 3 | Material can't go to Production without Store confirmation | New resin batch shows only stocked lots |
| 4 | Stock goes up after Store confirmation | Verify & stock |
| 5 | Stock goes down after production consumption | New resin batch result popup |
| 6 | Production can't use more than the available stock | Type an oversized quantity in a batch |
| 7 | A resin batch takes up to 15 materials | Keep clicking *Add material* |
| 8 | Batch numbers restart every month | Batch Numbering simulator |
| 9 | Production output moves to Final QC | Submit output |
| 10 | Only approved finished goods enter the Final Store | Final Store → *Not approved* |
| 11 | Final Store confirmation raises finished goods stock | Store entry |
| 12 | Only Admin can change stock by hand | RM Inventory → Stock adjustment (try as Store role) |
| 13 | Every transaction records employee, department, date and time | Audit Trail |
| 14 | Every approval and rejection is visible in history | Audit Trail → Timeline |

---

## 7. Roles and sample users

Pick these in the role menu (top-right) or on the login screen. Passwords can be anything.

| Role | Sample user | Can work in |
|---|---|---|
| Admin | Vikram Deshpande (`vikram.d`) | Everything |
| Inward | Sandeep Patil (`sandeep.p`) | Material Inward |
| QC | Meera Iyer (`meera.i`) | Quality Control |
| Store | Ganesh Pawar (`ganesh.p`) | Raw Material Store, RM Inventory, Usage Report |
| Production | Suresh Mane (`suresh.m`) | Distillation, Resin, Batch Numbering, Output |
| Resin | Prakash More (`prakash.m`) | Resin Production, Output |
| Distillation | Rahul Bhosale (`rahul.b`) | Distillation, Output |
| Final QC | Snehal Joshi (`snehal.j`) | Final QC |
| Final Store | Mahesh Chavan (`mahesh.c`) | Final Store, FG Inventory |
| Sales | Neha Kapoor (`neha.k`) | Sales & Orders |
| Accounts | Priya Deshmukh (`priya.d`) | GST Invoices |
| HR | Kavita Shah (`kavita.s`) | Employees, HR Attendance |

Every role can also view the Dashboard and Process Flow. Some roles can view (not edit) related pages; the full matrix is in **Employees & Access → Access permissions**.

---

## 8. Handy shortcuts

- **Ctrl + K**: global search for inward numbers, PO numbers, batches, materials, invoices (by number or customer), employees and pages.
- **Quick action** (green button, top bar): jump straight to any new-entry form.
- **Bell icon**: notifications. Click one to open the related page.
- **? icon**: built-in demo walkthrough with links to each step.
- **Esc**: closes any popup.
- **☰ button**: collapse or expand the sidebar.
- **Export** buttons: CSV, Excel, PDF or Print on most lists.

---

## 9. Troubleshooting

| Problem | Fix |
|---|---|
| Icons or charts are blank | Check the internet connection, then refresh |
| Queues are empty or the data looks odd | Click **Reset demo data** |
| Login screen appears again | Click **Enter demo as Administrator**. Your data is still there |
| A page says "not available for this role" | Switch back to **Admin** from the top-right menu |
| A PDF export prints instead of downloading | The PDF library didn't load (offline). Use Print → *Save as PDF* |
| Changes are gone | Clearing browser data or using a private window wipes the demo data. Reset and continue |

---

## 10. Changing the app

The app is built from the files in `src/`. To change something:

1. Edit the file in `src/` (for example, the company name and address are in `src/10-data.js` under `COMPANY`).
2. In the `src` folder, run `python build.py`. This rebuilds `index.html`.
3. Refresh the browser. If old data still shows, click **Reset demo data**.
