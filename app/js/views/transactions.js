// Spending: every transaction of the month, with a form to add income or an expense, filters by
// category, person and text, and a delete button on each row. Totals follow the filters.

import { getState, getMonth, currentMonth, monthTransactions, addTransaction, deleteTransaction, category } from '../store.js';
import { fmt, dayLabel, todayISO, daysInMonth, esc } from '../format.js';
import { pageHead, categoryOptions, readForm, toast } from '../ui.js';

const filters = { cat: 'all', who: 'all', q: '' };

export function renderTransactions(root) {
  const month = getMonth();
  const all = monthTransactions(month);
  const shown = all.filter((t) =>
    (filters.cat === 'all' || (filters.cat === 'income' ? t.type === 'income' : t.cat === filters.cat && t.type === 'expense')) &&
    (filters.who === 'all' || t.who === filters.who) &&
    (!filters.q || t.desc.toLowerCase().includes(filters.q.toLowerCase())));
  const out = shown.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
  const inn = shown.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0);
  const defaultDate = month === currentMonth() ? todayISO() : `${month}-${String(daysInMonth(month)).padStart(2, '0')}`;
  const members = [...new Set(getState().transactions.map((t) => t.who))];

  const byDay = new Map();
  for (const t of shown) (byDay.get(t.date) ?? byDay.set(t.date, []).get(t.date)).push(t);

  root.innerHTML = `
    ${pageHead('Spending & income', 'Log what comes in and goes out. Search and filter to see where the money really goes.')}

    <section class="tx-layout">
      <form class="card add-form" id="add-tx" autocomplete="off">
        <h2>Add a transaction</h2>
        <div class="seg" role="radiogroup" aria-label="Type">
          <label><input type="radio" name="type" value="expense" checked><span>Expense</span></label>
          <label><input type="radio" name="type" value="income"><span>Income</span></label>
        </div>
        <label>What was it?<input name="desc" required maxlength="60" placeholder="e.g. Greenway Market"></label>
        <div class="two">
          <label>Amount<input name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00" inputmode="decimal"></label>
          <label>Date<input name="date" type="date" required value="${defaultDate}" min="${month}-01" max="${defaultDate}"></label>
        </div>
        <div class="two">
          <label>Category<select name="cat">${categoryOptions('groceries')}</select></label>
          <label>Who<select name="who">${members.map((m) => `<option>${esc(m)}</option>`).join('')}</select></label>
        </div>
        <button class="btn" type="submit">Add to ${month === currentMonth() ? 'this month' : 'the month'}</button>
      </form>

      <div class="card tx-list">
        <div class="filters">
          <input type="search" id="f-q" placeholder="Search transactions" value="${esc(filters.q)}" aria-label="Search transactions">
          <select id="f-cat" aria-label="Filter by category"><option value="all">All categories</option>${categoryOptions(filters.cat, { includeIncome: true })}</select>
          <select id="f-who" aria-label="Filter by person"><option value="all">Everyone</option>${members.map((m) => `<option ${m === filters.who ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>
        </div>
        <p class="tx-totals"><span>${shown.length} of ${all.length} transactions</span><span class="pos">+${fmt(inn)}</span><span>−${fmt(out)}</span></p>
        ${shown.length ? [...byDay].map(([day, list]) => `
          <h3 class="day">${dayLabel(day)}</h3>
          <ul class="rows">${list.map((t) => `
            <li><span class="dot" style="background:${t.type === 'income' ? 'var(--in)' : category(t.cat)?.color}"></span>
              <span class="grow">${esc(t.desc)}<small>${t.type === 'income' ? 'Income' : esc(category(t.cat)?.name ?? t.cat)} · ${esc(t.who)}</small></span>
              <b class="${t.type === 'income' ? 'pos' : ''}">${t.type === 'income' ? '+' : '−'}${fmt(t.amount)}</b>
              <button type="button" class="icon-btn" data-del="${t.id}" aria-label="Delete ${esc(t.desc)}">×</button></li>`).join('')}
          </ul>`).join('') : '<p class="empty-ok">No transactions match these filters.</p>'}
      </div>
    </section>`;

  const form = root.querySelector('#add-tx');
  const catSelect = form.querySelector('select[name=cat]');
  form.querySelectorAll('input[name=type]').forEach((r) => r.addEventListener('change', () => {
    catSelect.disabled = form.type.value === 'income';
  }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = readForm(form);
    const type = d.type;
    addTransaction({ date: d.date, desc: d.desc.trim(), cat: type === 'income' ? 'income' : d.cat, amount: Number(d.amount), who: d.who, type });
    toast(`${type === 'income' ? 'Income' : 'Expense'} of ${fmt(Number(d.amount))} added`);
  });

  root.querySelector('#f-q').addEventListener('input', (e) => {
    filters.q = e.target.value;
    renderTransactions(root);
    const q = root.querySelector('#f-q');
    q.focus();
    q.setSelectionRange(q.value.length, q.value.length);
  });
  root.querySelector('#f-cat').addEventListener('change', (e) => { filters.cat = e.target.value; renderTransactions(root); });
  root.querySelector('#f-who').addEventListener('change', (e) => { filters.who = e.target.value; renderTransactions(root); });
  root.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
    deleteTransaction(b.dataset.del);
    toast('Transaction deleted');
  }));
}
