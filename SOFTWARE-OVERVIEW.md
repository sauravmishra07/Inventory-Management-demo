# FactoryFlow ERP — Software Overview

FactoryFlow ERP manages a chemical plant from the **supplier gate to the GST invoice**. Every kilogram of material can be traced through inward, quality check, store, production, final check, finished stock and sale.

The demo company is **Demo Chemicals Pvt. Ltd.** It makes resins (in reactors R-01 to R-04) and distilled solvents (in columns DC-01 and DC-02). All data is fictional.

**Live demo:** https://sauravmishra07.github.io/Inventory-Management-demo/

---

## 1. The complete flow

```mermaid
flowchart LR
    A[Supplier] --> B[Material Inward]
    B --> C{QC Inspection}
    C -- Approved --> D[RM Store]
    C -- Rejected / Hold --> X[Blocked]
    D --> E[RM Stock]
    E --> F[Resin / Distillation Batch]
    F --> G[Production Output]
    G --> H{Final QC}
    H -- Approved --> I[Final Store]
    H -- Rejected / Hold --> Y[Rework]
    I --> J[Finished Goods Stock]
    J --> K[Sales Order]
    K --> L[GST Invoice]
```

**In one line each:**

1. **Inward:** material arrives from a supplier with a PO and invoice. It is saved as *Pending QC*.
2. **QC:** the QC team tests it. Only *Approved* material can move on; rejected or held material is blocked.
3. **Store:** the store team physically checks it and confirms. **Stock goes up** at this point.
4. **Production:** a resin or distillation batch takes materials from stock. **Stock goes down** automatically.
5. **Output:** when the batch finishes, the output quantity and drum numbers are entered. It goes to *Final QC*.
6. **Final QC:** the finished product is tested. Only approved output moves on.
7. **Final Store:** approved output is stored. **Finished goods stock goes up.**
8. **Sales:** the customer's purchase order is recorded.
9. **Invoice:** a GST invoice is made from the order. **Finished goods stock goes down.**

Every step records **who did it, their department, and the date and time** in the Audit Trail.

---

## 2. Material status journey

A raw material lot always shows one of these 9 statuses:

`Pending QC` → `Under QC Inspection` → `QC Approved` → `Store Approved` → `Available` → `Partially Used` → `Fully Used`

Side exits: `Rejected` (never usable) and `Hold` (unusable until QC releases it).

---

## 3. What each page does

### Overview
| Page | What happens here |
|---|---|
| **Dashboard** | Plant summary for management: 8 KPIs, stage-wise pipeline, production and stock charts, department performance, pending approvals, low stock alerts. Filter by date range and department. |
| **Process Flow** | Clickable diagram of the 15 stages above. Each stage shows its live count, department and related records, plus the 14 business rules. |

### Procurement & Quality
| Page | What happens here | What it changes |
|---|---|---|
| **Material Inward** | Gate entry: PO, invoice, material, supplier, quantity, price, department | Creates an entry with status *Pending QC* |
| **Quality Control** | Enter test results against the spec, then Approve, Reject or Hold | Approved material gets a **lot number** and goes to the Store queue |
| **Raw Material Store** | Physical verification of approved material, with storage location and rack | **Adds to raw material stock** |
| **RM Inventory** | Stock register per material: opening, inward, issue, consumption, balance. Lot list and stock movements | Admin-only manual stock adjustment |
| **Material Status** | All lots grouped by the 9 statuses | View only |

### Production
| Page | What happens here | What it changes |
|---|---|---|
| **Distillation** | Issue approved material to a distillation column | **Reduces stock**, starts a batch |
| **Resin Production** | Start a resin batch using **up to 15 materials** (or load a standard recipe) | **Reduces stock** for every material, oldest lot first |
| **Batch Numbering** | Shows the automatic batch number format and a simulator | View only |
| **Production Output** | Enter output quantity, drum numbers and shift for a finished batch | Batch closes, output goes to *Final QC* |
| **Material Usage Report** | Date-wise list of every material issued, with 8 filters | Export only |

### Finished Goods
| Page | What happens here | What it changes |
|---|---|---|
| **Final QC** | Test the finished product, then Approve, Reject or Hold | Approved output goes to the Final Store queue |
| **Final Store** | Store approved output with location and rack | **Adds to finished goods stock** |
| **FG Inventory** | Live finished stock per product, by batch, with movements | View and export |

### Sales & Billing
| Page | What happens here | What it changes |
|---|---|---|
| **Sales & Orders** | Record a customer purchase order with items, discount and GST. Customer list and order history | Order becomes *Open* (or *Draft* if incomplete) |
| **GST Invoices** | Create an invoice from an open order: CGST + SGST within Maharashtra, IGST outside it, amount in words, print | **Reduces finished goods stock**, order becomes *Invoiced* |

### People
| Page | What happens here |
|---|---|
| **Employees & Access** | Employee master (add, edit, delete), login IDs, and the department-wise access matrix |
| **HR Attendance** | Daily attendance, monthly register and calendar, leave requests and approvals, attendance reports |

### Insights
| Page | What happens here |
|---|---|
| **Reports & Analytics** | 13 reports (department, material, batch, employee, date, supplier, production, QC, RM stock, FG stock, attendance, sales, invoice), each with a chart and export |
| **Audit Trail** | Every action with employee, department, time and old → new status. Table or timeline view |

---

## 4. Rules the system enforces

- Material **can't reach the Store** without QC approval.
- **Rejected or held** material can never be used in production.
- Production can only use material the **Store has confirmed**.
- Production **can't use more** than the available stock.
- A resin batch uses **at most 15 materials**.
- Batch numbers **restart at 001 every month**.
- Only Final QC-approved output **enters the Final Store**.
- Only **Admin** can change stock by hand.
- Every transaction is **logged** with employee, department, date and time.

---

## 5. Numbering formats

| Record | Format | Example |
|---|---|---|
| Inward entry | `INW/YYMM/NNN` | INW/2612/035 |
| Raw material lot | `LOT-YYMMDD-NN` | LOT-261216-27 |
| Production batch | `NNN/MM/YYYY` (resets monthly) | 021/12/2026 |
| Production output | `OUT/YYMM/NNN` | OUT/2612/018 |
| Final QC record | `FQC/YYMM/NNN` | FQC/2612/017 |
| Sales order | `SO/YYMM/NNN` | SO/2612/005 |
| GST invoice | `FF/YY-NNNN` | FF/26-0006 |

---

## 6. Roles

There are 12 departments: **Admin, Inward, QC, Store, Production, Resin, Distillation, Final QC, Final Store, Sales, Accounts, HR.**

- **Admin** can open and edit everything.
- Every other department can **edit only its own pages**, and **view** a few related ones (for example, QC can view Inward and Store).
- Locked pages show a lock icon in the sidebar.
- The full matrix is in *Employees & Access → Access permissions*.

In the demo, you can switch departments from the name menu in the top-right corner.

---

## 7. How it's built

- A **single HTML file** (`index.html`) with no server or database. It runs in any modern browser.
- Data is stored in the browser (**localStorage**). *Reset demo data* restores the sample set.
- Libraries used: Chart.js for charts, Lucide for icons, jsPDF for PDF export, all loaded from a CDN.
- Source code is in `src/`. Run `python build.py` there to rebuild `index.html`.

For a step-by-step client demo script, see **[DEMO-GUIDE.md](DEMO-GUIDE.md)**.
