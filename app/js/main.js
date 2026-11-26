// Hearthbook's entry point: a hash router that draws one view at a time, the month picker in the header,
// the toast, and redraws whenever the household's data changes.

import { onChange, getMonth, setMonth, currentMonth, resetToSample } from './store.js';
import { addMonths, monthName } from './format.js';
import { toast } from './ui.js';
import { renderDashboard } from './views/dashboard.js';
import { renderBudget } from './views/budget.js';
import { renderTransactions } from './views/transactions.js';
import { renderBills } from './views/bills.js';
import { renderGoals } from './views/goals.js';
import { renderGuide } from './views/guide.js';

const ROUTES = {
  '': ['dashboard', renderDashboard, 'Overview'],
  budget: ['budget', renderBudget, 'Budget'],
  transactions: ['transactions', renderTransactions, 'Spending'],
  bills: ['bills', renderBills, 'Bills'],
  goals: ['goals', renderGoals, 'Goals'],
  guide: ['guide', renderGuide, 'Guide'],
};

const view = document.getElementById('view');
const picker = document.getElementById('month-picker');

function currentRoute() {
  const [, path = '', arg] = location.hash.replace(/^#/, '').split('/');
  return { key: path in ROUTES ? path : '', arg };
}

function draw({ focus = false } = {}) {
  const { key, arg } = currentRoute();
  const [name, render, title] = ROUTES[key];
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === name));
  document.title = `${title} · Hearthbook`;
  view.dataset.view = name;
  render(view, arg);
  drawPicker(name !== 'guide');
  if (focus) { view.focus({ preventScroll: true }); window.scrollTo(0, 0); }
}

function drawPicker(show) {
  picker.hidden = !show;
  const m = getMonth();
  const atLatest = m >= currentMonth();
  picker.innerHTML = `
    <button type="button" data-step="-1" aria-label="Previous month">‹</button>
    <strong>${monthName(m)}</strong>
    <button type="button" data-step="1" aria-label="Next month" ${atLatest ? 'disabled' : ''}>›</button>`;
}

picker.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-step]');
  if (btn) setMonth(addMonths(getMonth(), Number(btn.dataset.step)));
});

document.getElementById('reset-data').addEventListener('click', () => {
  if (confirm('Replace your entries with the sample Ashgrove household?')) {
    resetToSample();
    toast('Sample household restored');
  }
});

window.addEventListener('hashchange', () => draw({ focus: true }));
onChange(() => draw());
draw();
