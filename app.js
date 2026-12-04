const API_URL = 'api.php';
const LOCAL_STORAGE_KEY = 'zoya_expense_manager_v1';

const state = {
  budget: 25000,
  expenses: [],
  useLocalFallback: false
};

const SAMPLE_DATA = {
  budget: 25000,
  expenses: [
    {
      id: 'exp_101',
      title: 'Monthly Grocery & Fresh Produce',
      amount: 3450,
      date: '2026-12-03',
      category: 'Food & Dining',
      paymentMode: 'UPI',
      notes: 'Supermarket weekly essentials'
    },
    {
      id: 'exp_102',
      title: 'Fiber Broadband & Mobile Recharge',
      amount: 1199,
      date: '2026-12-02',
      category: 'Utilities & Bills',
      paymentMode: 'Net Banking',
      notes: 'Monthly internet plan'
    },
    {
      id: 'exp_103',
      title: 'Pune Placement Travel & Bus Pass',
      amount: 850,
      date: '2026-12-01',
      category: 'Transport',
      paymentMode: 'UPI',
      notes: 'Commute for campus placement drive'
    },
    {
      id: 'exp_104',
      title: 'System Design & SQL Reference Book',
      amount: 680,
      date: '2026-11-29',
      category: 'Education',
      paymentMode: 'Debit Card',
      notes: 'Technical interview preparation'
    }
  ]
};

// DOM References
const storageBadge = document.getElementById('storageBadge');
const kpiBudget = document.getElementById('kpiBudget');
const kpiSpent = document.getElementById('kpiSpent');
const kpiCount = document.getElementById('kpiCount');
const kpiRemaining = document.getElementById('kpiRemaining');
const budgetProgressBar = document.getElementById('budgetProgressBar');
const kpiTopCategory = document.getElementById('kpiTopCategory');
const kpiTopAmount = document.getElementById('kpiTopAmount');

const editBudgetBtn = document.getElementById('editBudgetBtn');
const budgetForm = document.getElementById('budgetForm');
const budgetInput = document.getElementById('budgetInput');

const expenseForm = document.getElementById('expenseForm');
const formTitle = document.getElementById('formTitle');
const expenseIdInput = document.getElementById('expenseId');
const titleInput = document.getElementById('title');
const amountInput = document.getElementById('amount');
const dateInput = document.getElementById('date');
const categoryInput = document.getElementById('category');
const paymentModeInput = document.getElementById('paymentMode');
const notesInput = document.getElementById('notes');
const submitBtn = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');

const searchInput = document.getElementById('searchInput');
const filterCategory = document.getElementById('filterCategory');
const sortOrder = document.getElementById('sortOrder');
const expenseTableBody = document.getElementById('expenseTableBody');
const categoryBreakdown = document.getElementById('categoryBreakdown');
const alertBanner = document.getElementById('alertBanner');

function formatINR(value) {
  return '₹' + Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
}

function showAlert(message) {
  alertBanner.textContent = message;
  alertBanner.classList.remove('hidden');
  clearTimeout(showAlert._timer);
  showAlert._timer = setTimeout(() => alertBanner.classList.add('hidden'), 3200);
}

function setStorageMode(isLocal) {
  state.useLocalFallback = isLocal;
  if (isLocal) {
    storageBadge.textContent = 'Storage: Browser LocalStorage';
    storageBadge.className = 'badge badge-local';
  } else {
    storageBadge.textContent = 'Backend: PHP JSON API';
    storageBadge.className = 'badge badge-php';
  }
}

function saveLocalStore() {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({
    budget: state.budget,
    expenses: state.expenses
  }));
}

function loadLocalStore() {
  const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!raw) {
    state.budget = SAMPLE_DATA.budget;
    state.expenses = [...SAMPLE_DATA.expenses];
    saveLocalStore();
    return;
  }
  try {
    const parsed = JSON.parse(raw);
    state.budget = Number(parsed.budget) || 25000;
    state.expenses = Array.isArray(parsed.expenses) ? parsed.expenses : [];
  } catch {
    state.budget = SAMPLE_DATA.budget;
    state.expenses = [...SAMPLE_DATA.expenses];
  }
}

async function fetchInitialData() {
  try {
    const response = await fetch(API_URL, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('PHP backend unavailable');
    const data = await response.json();
    if (data.status !== 'success') throw new Error('Invalid API payload');

    state.budget = Number(data.budget) || 25000;
    state.expenses = Array.isArray(data.expenses) ? data.expenses : [];
    setStorageMode(false);
  } catch {
    setStorageMode(true);
    loadLocalStore();
  }
  renderAll();
}

function validateForm() {
  let valid = true;
  document.querySelectorAll('.error-msg').forEach((el) => (el.textContent = ''));

  if (!titleInput.value.trim()) {
    document.getElementById('titleError').textContent = 'Please enter an expense title.';
    valid = false;
  }

  const amount = Number(amountInput.value);
  if (!amount || amount <= 0) {
    document.getElementById('amountError').textContent = 'Enter a valid amount greater than ₹0.';
    valid = false;
  }

  if (!dateInput.value) {
    document.getElementById('dateError').textContent = 'Select a valid date.';
    valid = false;
  }

  if (!categoryInput.value) {
    document.getElementById('categoryError').textContent = 'Choose a spending category.';
    valid = false;
  }

  return valid;
}

function resetForm() {
  expenseForm.reset();
  expenseIdInput.value = '';
  dateInput.value = new Date().toISOString().split('T')[0];
  formTitle.textContent = 'Add New Expense';
  submitBtn.textContent = 'Add Expense';
  cancelEditBtn.classList.add('hidden');
  document.querySelectorAll('.error-msg').forEach((el) => (el.textContent = ''));
}

function populateEditForm(expense) {
  expenseIdInput.value = expense.id;
  titleInput.value = expense.title;
  amountInput.value = expense.amount;
  dateInput.value = expense.date;
  categoryInput.value = expense.category;
  paymentModeInput.value = expense.paymentMode || 'UPI';
  notesInput.value = expense.notes || '';

  formTitle.textContent = 'Edit Expense';
  submitBtn.textContent = 'Update Expense';
  cancelEditBtn.classList.remove('hidden');
  titleInput.focus();
}

async function handleExpenseSubmit(event) {
  event.preventDefault();
  if (!validateForm()) return;

  const existingId = expenseIdInput.value.trim();
  const payload = {
    id: existingId,
    title: titleInput.value.trim(),
    amount: Number(amountInput.value),
    date: dateInput.value,
    category: categoryInput.value,
    paymentMode: paymentModeInput.value,
    notes: notesInput.value.trim()
  };

  if (state.useLocalFallback) {
    if (existingId) {
      state.expenses = state.expenses.map((item) => (item.id === existingId ? { ...payload } : item));
      showAlert('Expense updated.');
    } else {
      state.expenses.unshift({ ...payload, id: 'exp_' + Date.now() });
      showAlert('Expense added.');
    }
    saveLocalStore();
    resetForm();
    renderAll();
    return;
  }

  try {
    const method = existingId ? 'PUT' : 'POST';
    const response = await fetch(API_URL, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok || result.status !== 'success') {
      throw new Error(result.message || 'Server error');
    }
    await fetchInitialData();
    resetForm();
    showAlert(existingId ? 'Expense updated via PHP API.' : 'Expense saved via PHP API.');
  } catch (err) {
    showAlert(err.message || 'Failed to save expense.');
  }
}

async function deleteExpense(id) {
  if (!confirm('Delete this expense record?')) return;

  if (state.useLocalFallback) {
    state.expenses = state.expenses.filter((item) => item.id !== id);
    saveLocalStore();
    if (expenseIdInput.value === id) resetForm();
    renderAll();
    showAlert('Expense deleted.');
    return;
  }

  try {
    const response = await fetch(`${API_URL}?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    const result = await response.json();
    if (!response.ok || result.status !== 'success') {
      throw new Error(result.message || 'Delete failed');
    }
    if (expenseIdInput.value === id) resetForm();
    await fetchInitialData();
    showAlert('Expense removed.');
  } catch (err) {
    showAlert(err.message || 'Could not delete expense.');
  }
}

async function handleBudgetSubmit(event) {
  event.preventDefault();
  const newBudget = Number(budgetInput.value);
  if (!newBudget || newBudget < 100) return;

  if (state.useLocalFallback) {
    state.budget = newBudget;
    saveLocalStore();
    budgetForm.classList.add('hidden');
    renderAll();
    showAlert('Monthly budget updated.');
    return;
  }

  try {
    const response = await fetch(`${API_URL}?action=budget`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ budget: newBudget })
    });
    const result = await response.json();
    if (!response.ok || result.status !== 'success') {
      throw new Error(result.message || 'Budget update failed');
    }
    state.budget = Number(result.budget);
    budgetForm.classList.add('hidden');
    renderAll();
    showAlert('Monthly budget updated.');
  } catch (err) {
    showAlert(err.message || 'Could not update budget.');
  }
}

function getFilteredExpenses() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedCategory = filterCategory.value;
  const sort = sortOrder.value;

  const filtered = state.expenses.filter((item) => {
    const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    const matchesQuery =
      !query ||
      item.title.toLowerCase().includes(query) ||
      (item.notes && item.notes.toLowerCase().includes(query));
    return matchesCategory && matchesQuery;
  });

  filtered.sort((a, b) => {
    if (sort === 'date-desc') return b.date.localeCompare(a.date);
    if (sort === 'date-asc') return a.date.localeCompare(b.date);
    if (sort === 'amount-desc') return Number(b.amount) - Number(a.amount);
    if (sort === 'amount-asc') return Number(a.amount) - Number(b.amount);
    return 0;
  });

  return filtered;
}

function renderKPIs() {
  const totalSpent = state.expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const remaining = state.budget - totalSpent;
  const ratio = state.budget > 0 ? Math.min(100, Math.round((totalSpent / state.budget) * 100)) : 0;

  kpiBudget.textContent = formatINR(state.budget);
  kpiSpent.textContent = formatINR(totalSpent);
  kpiCount.textContent = `${state.expenses.length} transaction${state.expenses.length === 1 ? '' : 's'}`;

  kpiRemaining.textContent = formatINR(remaining);
  kpiRemaining.className = `kpi-value ${remaining < 0 ? 'text-danger' : 'text-success'}`;

  budgetProgressBar.style.width = `${ratio}%`;
  budgetProgressBar.style.backgroundColor =
    ratio >= 90 ? 'var(--danger)' : ratio >= 70 ? 'var(--warning)' : 'var(--success)';

  const categoryTotals = {};
  state.expenses.forEach((item) => {
    categoryTotals[item.category] = (categoryTotals[item.category] || 0) + Number(item.amount || 0);
  });

  const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
  if (sortedCategories.length > 0) {
    kpiTopCategory.textContent = sortedCategories[0][0];
    kpiTopAmount.textContent = `${formatINR(sortedCategories[0][1])} spent`;
  } else {
    kpiTopCategory.textContent = '—';
    kpiTopAmount.textContent = '₹0 spent';
  }

  renderCategoryBreakdown(sortedCategories, totalSpent);
}

function renderCategoryBreakdown(sortedCategories, totalSpent) {
  if (sortedCategories.length === 0) {
    categoryBreakdown.innerHTML = '<p class="empty-state">No expenses recorded yet.</p>';
    return;
  }

  categoryBreakdown.innerHTML = sortedCategories
    .map(([category, amount]) => {
      const pct = totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0;
      return `
        <div class="breakdown-item">
          <div class="breakdown-item-header">
            <span>${escapeHTML(category)}</span>
            <span>${formatINR(amount)} (${pct}%)</span>
          </div>
          <div class="breakdown-bar">
            <div class="breakdown-bar-fill" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join('');
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function renderTable() {
  const rows = getFilteredExpenses();
  if (rows.length === 0) {
    expenseTableBody.innerHTML =
      '<tr><td colspan="6" class="empty-state">No matching expenses found.</td></tr>';
    return;
  }

  expenseTableBody.innerHTML = rows
    .map(
      (item) => `
      <tr>
        <td>${escapeHTML(item.date)}</td>
        <td>
          <span class="expense-title">${escapeHTML(item.title)}</span>
          ${item.notes ? `<span class="expense-note">${escapeHTML(item.notes)}</span>` : ''}
        </td>
        <td><span class="cat-pill">${escapeHTML(item.category)}</span></td>
        <td>${escapeHTML(item.paymentMode || 'UPI')}</td>
        <td class="text-right"><strong>${formatINR(item.amount)}</strong></td>
        <td class="text-center">
          <div class="action-btns">
            <button type="button" class="icon-btn edit" data-action="edit" data-id="${escapeHTML(item.id)}">Edit</button>
            <button type="button" class="icon-btn delete" data-action="delete" data-id="${escapeHTML(item.id)}">Delete</button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');
}

function renderAll() {
  renderKPIs();
  renderTable();
}

// Event Listeners
editBudgetBtn.addEventListener('click', () => {
  budgetInput.value = state.budget;
  budgetForm.classList.toggle('hidden');
});

budgetForm.addEventListener('submit', handleBudgetSubmit);
expenseForm.addEventListener('submit', handleExpenseSubmit);
cancelEditBtn.addEventListener('click', resetForm);

searchInput.addEventListener('input', renderTable);
filterCategory.addEventListener('change', renderTable);
sortOrder.addEventListener('change', renderTable);

expenseTableBody.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  if (action === 'edit') {
    const target = state.expenses.find((item) => item.id === id);
    if (target) populateEditForm(target);
  } else if (action === 'delete') {
    deleteExpense(id);
  }
});

// Initialize
dateInput.value = new Date().toISOString().split('T')[0];
fetchInitialData();
