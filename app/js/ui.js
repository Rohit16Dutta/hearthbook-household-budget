// Shared bits of interface: the toast message, page headers, and option lists for category selects.

import { getState } from './store.js';
import { esc } from './format.js';

let toastTimer;
export function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

export function pageHead(title, lead, actions = '') {
  return `<div class="page-head"><div><h1>${title}</h1><p class="lead">${lead}</p></div>${actions}</div>`;
}

export function categoryOptions(selected, { includeIncome = false } = {}) {
  const opts = getState().categories.map((c) =>
    `<option value="${c.id}" ${c.id === selected ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  return (includeIncome ? `<option value="income" ${selected === 'income' ? 'selected' : ''}>Income</option>` : '') + opts;
}

export function readForm(form) {
  return Object.fromEntries(new FormData(form).entries());
}
