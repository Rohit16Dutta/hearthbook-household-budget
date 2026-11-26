// Bills: the household's recurring payments on a month calendar and in a list, each marked paid or
// due. "Mark paid" records the payment as a transaction; new bills can be added and old ones removed.

import { getState, getMonth, currentMonth, monthSummary, billStatus, payBill, addBill, removeBill, category } from '../store.js';
import { fmt, fmt0, pct, ordinal, daysInMonth, esc } from '../format.js';
import { pageHead, categoryOptions, readForm, toast } from '../ui.js';

export function renderBills(root) {
  const state = getState();
  const month = getMonth();
  const isNow = month === currentMonth();
  const today = isNow ? new Date().getDate() : 99;
  const bills = state.bills.map((b) => ({ ...b, status: billStatus(b, month) })).sort((a, b) => a.day - b.day);
  const total = bills.reduce((a, b) => a + b.amount, 0);
  const paid = bills.filter((b) => b.status === 'paid').reduce((a, b) => a + b.amount, 0);
  const income = monthSummary(month).income;
  const [y, m] = month.split('-').map(Number);
  const firstWeekday = (new Date(y, m - 1, 1).getDay() + 6) % 7; // Monday first
  const days = daysInMonth(month);

  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push('<div class="cal-cell blank"></div>');
  for (let d = 1; d <= days; d++) {
    const on = bills.filter((b) => Math.min(b.day, days) === d);
    cells.push(`<div class="cal-cell ${d === today ? 'today' : ''}"><span class="cal-day">${d}</span>${on.map((b) =>
      `<span class="chip ${b.status}" title="${esc(b.name)} ${fmt(b.amount)}">${esc(b.short || b.name.slice(0, 10))} ${fmt0(b.amount)}</span>`).join('')}</div>`);
  }

  root.innerHTML = `
    ${pageHead('Bills & recurring costs', 'Fixed costs land on the same day each month. See them coming and tick them off as they go out.')}

    <section class="kpis">
      <div class="kpi kpi-out"><span>Fixed costs a month</span><strong>${fmt(total)}</strong><small>${pct(income ? total / income : 0)} of this month’s income</small></div>
      <div class="kpi kpi-in"><span>Paid so far</span><strong>${fmt(paid)}</strong><small>${bills.filter((b) => b.status === 'paid').length} of ${bills.length} bills</small></div>
      <div class="kpi kpi-warn"><span>Still to go out</span><strong>${fmt(total - paid)}</strong><small>Keep this in the account until it clears</small></div>
    </section>

    <section class="grid-2 bills-grid">
      <article class="card">
        <header class="card-head"><h2>Calendar</h2><span class="key"><i class="k-paid"></i>Paid <i class="k-due"></i>Due</span></header>
        <div class="cal" role="grid" aria-label="Bill calendar">
          ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="cal-head">${d}</div>`).join('')}
          ${cells.join('')}
        </div>
      </article>

      <article class="card">
        <header class="card-head"><h2>All bills</h2></header>
        <ul class="rows bill-rows">${bills.map((b) => `
          <li class="${b.status}">
            <span class="date-chip">${ordinal(b.day)}</span>
            <span class="grow">${esc(b.name)}<small>${esc(category(b.cat)?.name ?? '')}${b.autopay ? ' · autopay' : ' · pay by hand'}</small></span>
            <b>${fmt(b.amount)}</b>
            ${b.status === 'paid'
              ? '<span class="tag ok">Paid</span>'
              : `<button type="button" class="btn small" data-pay="${b.id}" ${!isNow && month > currentMonth() ? 'disabled' : ''}>Mark paid</button>`}
            <button type="button" class="icon-btn" data-remove="${b.id}" aria-label="Remove ${esc(b.name)}">×</button>
          </li>`).join('')}
        </ul>
        ${bills.some((b) => b.status === 'due' && b.day < today) ? '<p class="foot-note warn">A bill is past its usual day. Check it went out, or mark it paid.</p>' : ''}
      </article>
    </section>

    <form class="card add-form inline" id="add-bill" autocomplete="off">
      <h2>Add a recurring bill</h2>
      <label>Name<input name="name" required maxlength="40" placeholder="e.g. Gym membership"></label>
      <label>Amount<input name="amount" type="number" min="1" step="0.01" required placeholder="0.00"></label>
      <label>Day of month<input name="day" type="number" min="1" max="31" required value="1"></label>
      <label>Category<select name="cat">${categoryOptions('utilities')}</select></label>
      <label class="check"><input type="checkbox" name="autopay" checked> Autopay</label>
      <button class="btn" type="submit">Add bill</button>
    </form>`;

  root.querySelectorAll('[data-pay]').forEach((btn) => btn.addEventListener('click', () => {
    const bill = state.bills.find((b) => b.id === btn.dataset.pay);
    const day = Math.min(bill.day, days);
    const date = `${month}-${String(isNow ? Math.min(day, new Date().getDate()) : day).padStart(2, '0')}`;
    payBill(bill.id, date);
    toast(`${bill.name} marked paid`);
  }));
  root.querySelectorAll('[data-remove]').forEach((btn) => btn.addEventListener('click', () => {
    const bill = state.bills.find((b) => b.id === btn.dataset.remove);
    if (confirm(`Stop tracking “${bill.name}”?`)) { removeBill(bill.id); toast('Bill removed'); }
  }));
  root.querySelector('#add-bill').addEventListener('submit', (e) => {
    e.preventDefault();
    const d = readForm(e.target);
    addBill({ name: d.name.trim(), amount: Number(d.amount), day: Number(d.day), cat: d.cat, autopay: d.autopay === 'on' });
    toast(`${d.name} added to bills`);
  });
}
