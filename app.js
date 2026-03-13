// ═══════════════════════════════════════
// STATE & CONSTANTS
// ═══════════════════════════════════════
const CATS = {
  Food:          { icon: '🍔', color: '#ff6b6b' },
  Transport:     { icon: '🚗', color: '#4ecdc4' },
  Business:      { icon: '💼', color: '#45b7d1' },
  Health:        { icon: '❤️',  color: '#f7dc6f' },
  Entertainment: { icon: '🎮', color: '#b39ddb' },
  Other:         { icon: '📦', color: '#80deea' }
};
let state = {
  expenses: [], invoices: [], settings: null, income: 0,
  currentFilter: 'today', editingExpId: null, editingInvId: null,
  barChart: null, donutChart: null
};

// ═══════════════════════════════════════
// LOCAL STORAGE
// ═══════════════════════════════════════
const ls  = (k, d=null) => { try { const v=localStorage.getItem(k); return v?JSON.parse(v):d; } catch { return d; } };
const sv  = (k, v)      => localStorage.setItem(k, JSON.stringify(v));
function loadState() {
  state.expenses = ls('ff_expenses', []);
  state.invoices = ls('ff_invoices', []);
  state.settings = ls('ff_settings', null);
  state.income   = ls('ff_income', 0);
}
const saveExpenses = () => sv('ff_expenses', state.expenses);
const saveInvoices = () => sv('ff_invoices', state.invoices);

// ═══════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2); }
function today() { return new Date().toISOString().split('T')[0]; }
function fmtDate(d) { return new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}); }
function fmt(n) {
  const s = state.settings;
  const syms = { PKR: '₨', USD: '$', EUR: '€' };
  const sym = s ? (syms[s.currency] || '$') : '$';
  return sym + Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
}
function isSameDay(a, b) {
  const da = new Date(a), db = new Date(b);
  return da.getFullYear()===db.getFullYear() && da.getMonth()===db.getMonth() && da.getDate()===db.getDate();
}
function dateInRange(dateStr, filter) {
  const d = new Date(dateStr + 'T12:00:00'), now = new Date();
  if (filter==='today')  { const t=new Date(); t.setHours(0,0,0,0); return d>=t; }
  if (filter==='week')   { const w=new Date(); w.setDate(w.getDate()-7); return d>=w; }
  if (filter==='month')  { return d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear(); }
  if (filter==='all')    return true;
  if (filter==='custom') {
    const from = document.getElementById('filter-from').value;
    const to   = document.getElementById('filter-to').value;
    if (from && d < new Date(from+'T00:00:00')) return false;
    if (to   && d > new Date(to+'T23:59:59'))   return false;
    return true;
  }
  return true;
}
function monthExpenses() {
  const now = new Date();
  return state.expenses.filter(e => {
    const d = new Date(e.date+'T12:00:00');
    return d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear();
  });
}
function todayTotal()  { return state.expenses.filter(e=>isSameDay(e.date,today())).reduce((s,e)=>s+Number(e.amount),0); }
function monthTotal()  { return monthExpenses().reduce((s,e)=>s+Number(e.amount),0); }

// ═══════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════
function navigate(sec) {
  ['dashboard','expenses','invoices'].forEach(s => {
    document.getElementById('nav-'+s).classList.toggle('active', s===sec);
    document.getElementById('sec-'+s).classList.toggle('active', s===sec);
  });
  if (sec==='dashboard') renderDashboard();
  if (sec==='expenses')  renderExpenses();
  if (sec==='invoices')  renderInvoices();
  if (window.innerWidth < 768) toggleSidebar(false);
}
function toggleSidebar(force) {
  const s = document.getElementById('sidebar'), oc = document.getElementById('overlayClose');
  const open = (force !== undefined) ? force : !s.classList.contains('open');
  s.classList.toggle('open', open);
  oc.classList.toggle('open', open);
}

// ═══════════════════════════════════════
// SETUP
// ═══════════════════════════════════════
function checkSetup() {
  document.getElementById('setupOverlay').style.display = state.settings ? 'none' : 'flex';
  if (state.settings) applySettings();
}
function saveSetup() {
  const name = document.getElementById('su-name').value.trim() || 'User';
  const biz  = document.getElementById('su-biz').value.trim() || 'My Business';
  const currency = document.getElementById('su-currency').value;
  const budget   = parseFloat(document.getElementById('su-budget').value) || 5000;
  state.settings = { userName:name, businessName:biz, currency, dailyBudget:budget };
  sv('ff_settings', state.settings);
  document.getElementById('setupOverlay').style.display = 'none';
  applySettings();
  renderDashboard();
}
function applySettings() {
  const s = state.settings; if (!s) return;
  document.getElementById('sb-biz').textContent = s.businessName;
  document.getElementById('sb-currency').textContent = s.currency;
  const ii = document.getElementById('income-input');
  if (ii && state.income) ii.value = state.income;
}
function resetApp() {
  if (!confirm('Reset all data? This cannot be undone.')) return;
  localStorage.clear(); location.reload();
}
function saveIncome() {
  const v = parseFloat(document.getElementById('income-input').value) || 0;
  state.income = v; sv('ff_income', v); renderDashboard();
}
// ═══════════════════════════════════════
// DASHBOARD RENDERING
// ═══════════════════════════════════════
function renderDashboard() {
  const s = state.settings; if (!s) return;
  const todayAmt = todayTotal(), monthAmt = monthTotal();
  const balance  = state.income - monthAmt;
  document.getElementById('c-income').textContent   = fmt(state.income);
  document.getElementById('c-expenses').textContent = fmt(monthAmt);
  const balEl = document.getElementById('c-balance');
  balEl.textContent = fmt(balance);
  balEl.className = 'card-value ' + (balance >= 0 ? 'green' : 'red');
  document.getElementById('c-today').textContent  = fmt(todayAmt);
  document.getElementById('c-today-sub').textContent = 'of '+fmt(s.dailyBudget)+' budget';
  const alertEl = document.getElementById('budget-alert');
  if (todayAmt > s.dailyBudget) {
    alertEl.innerHTML = `<div class="alert alert-danger">⚠️ Daily budget exceeded! Spent ${fmt(todayAmt)} of ${fmt(s.dailyBudget)} today.</div>`;
  } else if (todayAmt > s.dailyBudget * 0.8) {
    alertEl.innerHTML = `<div class="alert alert-warning">⚡ Approaching budget limit — ${fmt(todayAmt)} spent of ${fmt(s.dailyBudget)}.</div>`;
  } else { alertEl.innerHTML = ''; }
  // Monthly ring
  const monthBudget = s.dailyBudget * 30;
  const pct = Math.min(Math.round((monthAmt / monthBudget) * 100), 100);
  document.getElementById('ring-pct').textContent = pct + '%';
  const circum = 2 * Math.PI * 56;
  document.getElementById('ringFill').setAttribute('stroke-dasharray', `${(pct/100)*circum} ${circum}`);
  document.getElementById('ringFill').style.stroke = pct > 100 ? 'var(--red)' : pct > 80 ? 'var(--yellow)' : 'var(--accent)';
  // Date
  document.getElementById('dash-date').textContent = new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
  renderCatProgress();
  renderBarChart();
  renderDonutChart();
}

function renderCatProgress() {
  const totals = {};
  monthExpenses().forEach(e => { totals[e.category] = (totals[e.category]||0) + Number(e.amount); });
  const max = Math.max(...Object.values(totals), 1);
  const html = Object.entries(totals).sort((a,b)=>b[1]-a[1]).map(([cat,amt]) => {
    const c = CATS[cat] || { icon:'📦', color:'#80deea' };
    const pct = Math.round((amt/max)*100);
    return `<div class="progress-row">
      <div class="progress-info"><span>${c.icon} ${cat}</span><span style="font-family:var(--font-mono)">${fmt(amt)}</span></div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${c.color}"></div></div>
    </div>`;
  }).join('');
  document.getElementById('cat-progress').innerHTML = html || '<div style="color:var(--text3);font-size:13px;text-align:center;padding:20px">No expenses this month yet.</div>';
}

function renderBarChart() {
  const ctx = document.getElementById('barChart');
  const labels = [], data = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    labels.push(d.toLocaleDateString('en-US',{weekday:'short'}));
    data.push(state.expenses.filter(e=>e.date===ds).reduce((s,e)=>s+Number(e.amount),0));
  }
  if (state.barChart) state.barChart.destroy();
  state.barChart = new Chart(ctx, {
    type: 'bar',
    data: { labels, datasets: [{ data, backgroundColor: 'rgba(0,212,170,0.7)', borderRadius: 6, borderSkipped: false, hoverBackgroundColor: '#00d4aa' }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' '+fmt(c.parsed.y) } } },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#8892b0', font: { size: 11 } } },
        y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8892b0', font: { size: 11 }, callback: v=>fmt(v) }, beginAtZero: true }
      }
    }
  });
}

function renderDonutChart() {
  const ctx = document.getElementById('donutChart');
  const totals = {};
  state.expenses.forEach(e => { totals[e.category] = (totals[e.category]||0) + Number(e.amount); });
  const labels = Object.keys(totals), data = Object.values(totals);
  const colors = labels.map(l => (CATS[l]||{color:'#80deea'}).color);
  if (state.donutChart) state.donutChart.destroy();
  if (!data.length) { state.donutChart = null; return; }
  state.donutChart = new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 0, hoverOffset: 6 }] },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '72%',
      plugins: {
        legend: { position: 'right', labels: { color: '#8892b0', font: { size: 11 }, boxWidth: 10, padding: 12 } },
        tooltip: { callbacks: { label: c => ' '+c.label+': '+fmt(c.parsed) } }
      }
    }
  });
}
// ═══════════════════════════════════════
// EXPENSES
// ═══════════════════════════════════════
function openExpModal(id) {
  state.editingExpId = id || null;
  const modal = document.getElementById('expModal');
  const title = document.getElementById('expModalTitle');
  if (id) {
    const exp = state.expenses.find(e=>e.id===id);
    if (!exp) return;
    title.textContent = 'Edit Expense';
    document.getElementById('exp-amount').value = exp.amount;
    document.getElementById('exp-cat').value    = exp.category;
    document.getElementById('exp-desc').value   = exp.description;
    document.getElementById('exp-date').value   = exp.date;
    document.getElementById('exp-edit-id').value = id;
  } else {
    title.textContent = 'Add Expense';
    document.getElementById('exp-amount').value = '';
    document.getElementById('exp-cat').value    = 'Food';
    document.getElementById('exp-desc').value   = '';
    document.getElementById('exp-date').value   = today();
    document.getElementById('exp-edit-id').value = '';
  }
  modal.classList.add('open');
}
function closeExpModal() { document.getElementById('expModal').classList.remove('open'); }
function saveExpense() {
  const amount = parseFloat(document.getElementById('exp-amount').value);
  if (!amount || amount <= 0) { alert('Please enter a valid amount.'); return; }
  const cat  = document.getElementById('exp-cat').value;
  const desc = document.getElementById('exp-desc').value.trim() || cat;
  const date = document.getElementById('exp-date').value || today();
  const editId = document.getElementById('exp-edit-id').value;
  if (editId) {
    const idx = state.expenses.findIndex(e=>e.id===editId);
    if (idx>-1) state.expenses[idx] = { ...state.expenses[idx], amount, category:cat, description:desc, date };
  } else {
    state.expenses.unshift({ id:uid(), amount, category:cat, description:desc, date, createdAt:new Date().toISOString() });
  }
  saveExpenses();
  closeExpModal();
  renderExpenses();
}
function deleteExpense(id) {
  if (!confirm('Delete this expense?')) return;
  state.expenses = state.expenses.filter(e=>e.id!==id);
  saveExpenses();
  renderExpenses();
}
function setFilter(filter, btn) {
  state.currentFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(b=>b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderExpenses();
}
function renderExpenses() {
  const filtered = state.expenses
    .filter(e => dateInRange(e.date, state.currentFilter))
    .sort((a,b) => new Date(b.date)-new Date(a.date));
  const total = filtered.reduce((s,e)=>s+Number(e.amount),0);
  const sumEl = document.getElementById('exp-summary');
  if (filtered.length) {
    sumEl.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;background:var(--glass);border:1px solid var(--glass-border);border-radius:var(--radius-sm);padding:12px 18px;margin-bottom:4px">
      <span style="color:var(--text2);font-size:13px">${filtered.length} expense${filtered.length!==1?'s':''}</span>
      <span style="font-family:var(--font-mono);color:var(--red);font-size:16px;font-weight:500">${fmt(total)}</span>
    </div>`;
  } else { sumEl.innerHTML=''; }
  const listEl = document.getElementById('exp-list');
  if (!filtered.length) {
    listEl.innerHTML = `<div class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <p>No expenses found for this period.</p>
    </div>`;
    return;
  }
  listEl.innerHTML = filtered.map(e => {
    const c = CATS[e.category] || { icon:'📦', color:'#80deea' };
    return `<div class="expense-item">
      <div class="expense-cat-icon" style="background:${c.color}22;color:${c.color}">${c.icon}</div>
      <div class="expense-details">
        <div class="expense-desc">${e.description}</div>
        <div class="expense-meta">${e.category} &middot; ${fmtDate(e.date)}</div>
      </div>
      <div class="expense-amount">${fmt(e.amount)}</div>
      <div class="expense-actions">
        <button class="btn-icon" onclick="openExpModal('${e.id}')" title="Edit">✏️</button>
        <button class="btn-icon btn-danger" onclick="deleteExpense('${e.id}')" title="Delete">🗑</button>
      </div>
    </div>`;
  }).join('');
}
// ═══════════════════════════════════════
// INVOICES
// ═══════════════════════════════════════
function nextInvoiceNum() {
  const year = new Date().getFullYear();
  const existing = state.invoices
    .map(i => parseInt((i.invoiceNumber||'').split('-')[2]||0))
    .filter(n=>!isNaN(n));
  const next = existing.length ? Math.max(...existing)+1 : 1;
  return `INV-${year}-${String(next).padStart(3,'0')}`;
}
function addLineItem(desc='', qty=1, price=0) {
  const container = document.getElementById('line-items');
  const row = document.createElement('div');
  row.className = 'invoice-line-item';
  row.innerHTML = `
    <input class="form-input" placeholder="Description" value="${desc}" oninput="calcTotal()" style="padding:8px 12px">
    <input class="form-input" type="number" min="1" value="${qty}" oninput="calcTotal()" style="padding:8px;text-align:center">
    <input class="form-input" type="number" min="0" step="0.01" value="${price||''}" placeholder="0.00" oninput="calcTotal()" style="padding:8px 12px">
    <button class="btn-icon btn-danger" onclick="this.parentElement.remove();calcTotal()" style="padding:7px" title="Remove">✕</button>`;
  container.appendChild(row);
  calcTotal();
}
function calcTotal() {
  const rows = document.querySelectorAll('#line-items .invoice-line-item');
  let subtotal = 0;
  rows.forEach(row => {
    const inputs = row.querySelectorAll('input');
    const qty = parseFloat(inputs[1].value)||0;
    const price = parseFloat(inputs[2].value)||0;
    subtotal += qty * price;
  });
  const tax = parseFloat(document.getElementById('inv-tax').value)||0;
  const total = subtotal + (subtotal * tax / 100);
  document.getElementById('inv-total-disp').textContent = fmt(total);
  return { subtotal, tax, total };
}
function getLineItems() {
  return Array.from(document.querySelectorAll('#line-items .invoice-line-item')).map(row => {
    const inputs = row.querySelectorAll('input');
    return { desc: inputs[0].value, qty: parseFloat(inputs[1].value)||1, price: parseFloat(inputs[2].value)||0 };
  }).filter(item => item.desc.trim());
}
function resetInvoiceForm() {
  document.getElementById('inv-client').value = '';
  document.getElementById('inv-email').value  = '';
  document.getElementById('inv-num').value    = nextInvoiceNum();
  document.getElementById('inv-date').value   = today();
  const due = new Date(); due.setDate(due.getDate()+30);
  document.getElementById('inv-due').value    = due.toISOString().split('T')[0];
  document.getElementById('inv-tax').value    = '0';
  document.getElementById('inv-notes').value  = '';
  document.getElementById('inv-edit-id').value = '';
  document.getElementById('inv-form-title').textContent = 'New Invoice';
  document.getElementById('line-items').innerHTML = '';
  addLineItem('', 1, 0);
  calcTotal();
}
function saveInvoice() {
  const client = document.getElementById('inv-client').value.trim();
  if (!client) { alert('Please enter a client name.'); return; }
  const lineItems = getLineItems();
  if (!lineItems.length) { alert('Please add at least one line item.'); return; }
  const { subtotal, tax, total } = calcTotal();
  const editId = document.getElementById('inv-edit-id').value;
  const inv = {
    id: editId || uid(),
    invoiceNumber: document.getElementById('inv-num').value,
    clientName:    client,
    clientEmail:   document.getElementById('inv-email').value.trim(),
    date:          document.getElementById('inv-date').value,
    dueDate:       document.getElementById('inv-due').value,
    lineItems,
    taxPercent:    parseFloat(document.getElementById('inv-tax').value)||0,
    subtotal, total,
    notes:         document.getElementById('inv-notes').value.trim(),
    status:        editId ? (state.invoices.find(i=>i.id===editId)||{}).status||'pending' : 'pending'
  };
  if (editId) {
    const idx = state.invoices.findIndex(i=>i.id===editId);
    if (idx>-1) state.invoices[idx] = inv;
  } else {
    state.invoices.unshift(inv);
  }
  saveInvoices();
  resetInvoiceForm();
  renderInvoices();
}
function markPaid(id) {
  const inv = state.invoices.find(i=>i.id===id);
  if (inv) { inv.status = inv.status==='paid'?'pending':'paid'; saveInvoices(); renderInvoices(); }
}
function deleteInvoice(id) {
  if (!confirm('Delete this invoice?')) return;
  state.invoices = state.invoices.filter(i=>i.id!==id);
  saveInvoices();
  renderInvoices();
}
function editInvoice(id) {
  const inv = state.invoices.find(i=>i.id===id); if (!inv) return;
  document.getElementById('inv-client').value  = inv.clientName;
  document.getElementById('inv-email').value   = inv.clientEmail;
  document.getElementById('inv-num').value     = inv.invoiceNumber;
  document.getElementById('inv-date').value    = inv.date;
  document.getElementById('inv-due').value     = inv.dueDate;
  document.getElementById('inv-tax').value     = inv.taxPercent;
  document.getElementById('inv-notes').value   = inv.notes;
  document.getElementById('inv-edit-id').value = inv.id;
  document.getElementById('inv-form-title').textContent = 'Edit Invoice';
  document.getElementById('line-items').innerHTML = '';
  inv.lineItems.forEach(item => addLineItem(item.desc, item.qty, item.price));
  calcTotal();
  document.querySelector('#sec-invoices .card').scrollIntoView({behavior:'smooth'});
}
function renderInvoices() {
  const listEl = document.getElementById('inv-list');
  if (!state.invoices.length) {
    listEl.innerHTML = `<div class="empty-state"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg><p>No invoices yet. Create your first one.</p></div>`;
    return;
  }
  // Auto-overdue check
  const now = today();
  state.invoices.forEach(inv => { if (inv.status==='pending' && inv.dueDate && inv.dueDate < now) inv.status='overdue'; });
  listEl.innerHTML = state.invoices.map(inv => {
    const badgeCls = `badge badge-${inv.status}`;
    const paidBtn = inv.status==='paid'
      ? `<button class="btn btn-outline btn-sm" onclick="markPaid('${inv.id}')">↩ Unpaid</button>`
      : `<button class="btn btn-primary btn-sm" onclick="markPaid('${inv.id}')">✓ Mark Paid</button>`;
    return `<div class="invoice-list-item">
      <div class="invoice-client">
        <div class="invoice-client-name">${inv.clientName} <span class="${badgeCls}">${inv.status}</span></div>
        <div class="invoice-client-meta">${inv.invoiceNumber} &middot; Due ${fmtDate(inv.dueDate)}</div>
      </div>
      <div class="invoice-total-disp">${fmt(inv.total)}</div>
      <div class="inv-actions">
        ${paidBtn}
        <button class="btn-icon" onclick="previewInvoice('${inv.id}')" title="Preview">👁</button>
        <button class="btn-icon" onclick="editInvoice('${inv.id}')" title="Edit">✏️</button>
        <button class="btn-icon btn-danger" onclick="deleteInvoice('${inv.id}')" title="Delete">🗑</button>
      </div>
    </div>`;
  }).join('');
}
// ═══════════════════════════════════════
// INVOICE PREVIEW & PRINT
// ═══════════════════════════════════════
function previewInvoice(id) {
  let inv;
  if (id) {
    inv = state.invoices.find(i=>i.id===id);
    if (!inv) return;
  } else {
    // Build from current form
    const client = document.getElementById('inv-client').value.trim();
    const lineItems = getLineItems();
    if (!client || !lineItems.length) { alert('Please fill in client name and at least one line item.'); return; }
    const { subtotal, tax, total } = calcTotal();
    inv = {
      invoiceNumber: document.getElementById('inv-num').value,
      clientName:    client,
      clientEmail:   document.getElementById('inv-email').value.trim(),
      date:          document.getElementById('inv-date').value,
      dueDate:       document.getElementById('inv-due').value,
      lineItems, subtotal, taxPercent: parseFloat(document.getElementById('inv-tax').value)||0,
      total, notes: document.getElementById('inv-notes').value.trim(), status: 'pending'
    };
  }
  const s = state.settings || { businessName:'My Business', userName:'', currency:'USD' };
  const syms = { PKR:'₨', USD:'$', EUR:'€' };
  const sym = syms[s.currency]||'$';
  const fmtP = n => sym + Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const rows = inv.lineItems.map(item => `<tr>
    <td>${item.desc}</td><td style="text-align:center">${item.qty}</td>
    <td style="text-align:right">${fmtP(item.price)}</td>
    <td style="text-align:right">${fmtP(item.qty*item.price)}</td>
  </tr>`).join('');
  const statusColor = inv.status==='paid'?'#06d6a0':inv.status==='overdue'?'#ff4d6d':'#ffd166';
  document.getElementById('inv-preview-content').innerHTML = `
    <div class="inv-preview-head">
      <div>
        <div class="inv-preview-biz">${s.businessName}</div>
        <div style="font-size:13px;color:#666">${s.userName}</div>
      </div>
      <div style="text-align:right">
        <div class="inv-preview-title">INVOICE</div>
        <div class="inv-preview-num">${inv.invoiceNumber}</div>
        <div style="margin-top:6px;font-size:12px;background:${statusColor}22;color:${statusColor};padding:3px 10px;border-radius:20px;display:inline-block;font-weight:600;text-transform:uppercase">${inv.status}</div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-bottom:24px">
      <div><div style="font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#999;margin-bottom:4px">Bill To</div>
        <div style="font-weight:600;color:#1a1a2e">${inv.clientName}</div>
        <div style="font-size:13px;color:#666">${inv.clientEmail||''}</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:12px;color:#666">Invoice Date: <strong>${fmtDate(inv.date)}</strong></div>
        <div style="font-size:12px;color:#666;margin-top:4px">Due Date: <strong>${fmtDate(inv.dueDate)}</strong></div>
      </div>
    </div>
    <table class="inv-preview-table">
      <thead><tr><th>Description</th><th style="text-align:center">Qty</th><th style="text-align:right">Unit Price</th><th style="text-align:right">Amount</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="inv-totals">
      <div class="inv-total-row"><span>Subtotal</span><span>${fmtP(inv.subtotal)}</span></div>
      <div class="inv-total-row"><span>Tax (${inv.taxPercent}%)</span><span>${fmtP(inv.subtotal*inv.taxPercent/100)}</span></div>
      <div class="inv-total-row grand"><span>Total</span><span>${fmtP(inv.total)}</span></div>
    </div>
    ${inv.notes ? `<div class="inv-preview-notes"><strong>Notes:</strong> ${inv.notes}</div>` : ''}`;
  document.getElementById('invPreviewModal').classList.add('open');
}
function closeInvPreview() { document.getElementById('invPreviewModal').classList.remove('open'); }

// Close modals on overlay click
document.getElementById('expModal').addEventListener('click', e => { if(e.target===e.currentTarget) closeExpModal(); });
document.getElementById('invPreviewModal').addEventListener('click', e => { if(e.target===e.currentTarget) closeInvPreview(); });

// ═══════════════════════════════════════
// SEED DATA
// ═══════════════════════════════════════
function seedData() {
  if (state.expenses.length || state.invoices.length) return;
  const t = today();
  const d = (offset) => { const dt=new Date(); dt.setDate(dt.getDate()-offset); return dt.toISOString().split('T')[0]; };
  state.expenses = [
    { id:uid(), amount:1800,  category:'Food',          description:'Team lunch at cafe',      date:t,    createdAt:new Date().toISOString() },
    { id:uid(), amount:4500,  category:'Transport',     description:'Uber rides this week',    date:d(1), createdAt:new Date().toISOString() },
    { id:uid(), amount:12000, category:'Business',      description:'Software subscription',   date:d(2), createdAt:new Date().toISOString() },
    { id:uid(), amount:3200,  category:'Entertainment', description:'Movie and dinner',         date:d(3), createdAt:new Date().toISOString() },
    { id:uid(), amount:800,   category:'Health',        description:'Pharmacy',                date:d(5), createdAt:new Date().toISOString() },
    { id:uid(), amount:2200,  category:'Food',          description:'Grocery shopping',        date:d(6), createdAt:new Date().toISOString() },
  ];
  const due = new Date(); due.setDate(due.getDate()+15);
  state.invoices = [{
    id:uid(), invoiceNumber:'INV-2026-001', clientName:'Acme Corp', clientEmail:'billing@acme.com',
    date:t, dueDate:due.toISOString().split('T')[0],
    lineItems:[{desc:'Web Development',qty:40,price:2500},{desc:'UI/UX Design',qty:8,price:3000},{desc:'Maintenance',qty:1,price:5000}],
    taxPercent:10, subtotal:129000, total:141900, notes:'Payment via bank transfer. Thank you!', status:'pending'
  }];
  saveExpenses();
  saveInvoices();
}

// ═══════════════════════════════════════
// INIT
// ═══════════════════════════════════════
function init() {
  loadState();
  seedData();
  checkSetup();
  resetInvoiceForm();
  if (state.settings) renderDashboard();
}
init();
