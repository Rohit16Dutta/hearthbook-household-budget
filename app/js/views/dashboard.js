// Overview: the month at a glance. What came in, what went out, what is left per day, where the money
// went, how the last six months compare, the bills still to pay, categories running hot, and goals.

import { getState, getMonth, currentMonth, monthSummary, trend, monthTransactions, billStatus, category } from '../store.js';
import { fmt, fmt0, pct, daysInMonth, monthName, ordinal, dayLabel, esc } from '../format.js';
import { donut, columns, meter, ring } from '../charts.js';

export function renderDashboard(root) {
  const state = getState();
  const month = getMonth();
  const s = monthSummary(month);
  const isNow = month === currentMonth();
  const today = new Date().getDate();
  const daysLeft = isNow ? daysInMonth(month) - today + 1 : 0;
  const plannedSpend = state.categories.filter((c) => c.group !== 'savings').reduce((a, c) => a + c.planned, 0);
  const leftInPlan = plannedSpend - s.spent;
  const perDay = daysLeft > 0 ? Math.max(0, leftInPlan) / daysLeft : 0;
  const saveRate = s.income > 0 ? s.saved / s.income : 0;

  const slices = state.categories.filter((c) => c.group !== 'savings')
    .map((c) => ({ name: c.name, value: s.byCat[c.id], color: c.color }))
    .sort((a, b) => b.value - a.value);
  const top = slices.slice(0, 6);

  const dueBills = state.bills
    .map((b) => ({ ...b, status: billStatus(b, month) }))
    .filter((b) => b.status === 'due')
    .sort((a, b) => a.day - b.day);

  const hot = state.categories
    .filter((c) => c.group !== 'savings' && c.planned > 0)
    .map((c) => ({ c, used: s.byCat[c.id] / c.planned }))
    .sort((a, b) => b.used - a.used)
    .slice(0, 4);

  const recent = monthTransactions(month).slice(0, 5);

  root.innerHTML = `
    <section class="hero">
      <div>
        <p class="eyebrow">${esc(state.household)} · ${monthName(month)}</p>
        <h1>${isNow ? `You have <em>${fmt0(Math.max(0, leftInPlan))}</em> left to spend this month` : `${monthName(month)} closed with <em>${fmt0(s.left)}</em> unallocated`}</h1>
        <p class="lead">${isNow
          ? `That is about <strong>${fmt0(perDay)} a day</strong> for the ${daysLeft} days left, if every planned category stays on track.`
          : `Income ${fmt0(s.income)}, spending ${fmt0(s.spent)}, savings ${fmt0(s.saved)}.`}</p>
      </div>
      <div class="hero-actions">
        <a class="btn" href="#/transactions">+ Add an expense</a>
        <a class="btn ghost" href="#/budget">Adjust the plan</a>
      </div>
    </section>

    <section class="kpis">
      ${kpi('Money in', fmt(s.income), 'Salaries, benefits and side income', 'in')}
      ${kpi('Spent', fmt(s.spent), `${pct(plannedSpend ? s.spent / plannedSpend : 0)} of the ${fmt0(plannedSpend)} spending plan`, 'out')}
      ${kpi('Saved', fmt(s.saved), `${pct(saveRate)} of income · aim for 15–20%`, 'save')}
      ${kpi('Unallocated', fmt(s.left), s.left >= 0 ? 'Income not yet spent or saved' : 'Spending and saving exceed income', s.left >= 0 ? 'left' : 'warn')}
    </section>

    <section class="grid-2">
      <article class="card">
        <header class="card-head"><h2>Where the money went</h2><a href="#/transactions">All spending →</a></header>
        <div class="donut-wrap">
          ${donut(slices, { label: fmt0(s.spent), sub: 'spent so far' })}
          <ul class="legend">
            ${top.map((x) => `<li><i style="background:${x.color}"></i><span>${esc(x.name)}</span><b>${fmt0(x.value)}</b></li>`).join('')}
            <li class="muted"><i></i><span>Everything else</span><b>${fmt0(slices.slice(6).reduce((a, x) => a + x.value, 0))}</b></li>
          </ul>
        </div>
      </article>
      <article class="card">
        <header class="card-head"><h2>Six-month picture</h2><span class="key"><i class="k-in"></i>In <i class="k-out"></i>Spent <i class="k-save"></i>Saved</span></header>
        ${columns(trend(6))}
      </article>
    </section>

    <section class="grid-3">
      <article class="card">
        <header class="card-head"><h2>Bills still to pay</h2><a href="#/bills">Bill calendar →</a></header>
        ${dueBills.length ? `<ul class="rows">${dueBills.slice(0, 5).map((b) => `
          <li><span class="date-chip">${ordinal(b.day)}</span><span class="grow">${esc(b.name)}${b.autopay ? ' <small class="tag">autopay</small>' : ''}</span><b>${fmt(b.amount)}</b></li>`).join('')}</ul>
          <p class="foot-note">${fmt(dueBills.reduce((a, b) => a + b.amount, 0))} still to leave the account this month.</p>`
          : '<p class="empty-ok">Every bill for this month is paid. ✓</p>'}
      </article>
      <article class="card">
        <header class="card-head"><h2>Budget watch</h2><a href="#/budget">Full budget →</a></header>
        <ul class="watch">${hot.map(({ c, used }) => `
          <li><div class="watch-top"><span>${esc(c.name)}</span><span class="${used > 1 ? 'bad' : used > 0.9 ? 'warn' : ''}">${fmt0(s.byCat[c.id])} / ${fmt0(c.planned)}</span></div>${meter(s.byCat[c.id], c.planned, c.color)}</li>`).join('')}
        </ul>
      </article>
      <article class="card">
        <header class="card-head"><h2>Savings goals</h2><a href="#/goals">All goals →</a></header>
        <ul class="goal-mini">${state.goals.slice(0, 3).map((g) => `
          <li>${ring(g.saved / g.target, g.color, 56)}<div><b>${esc(g.name)}</b><small>${fmt0(g.saved)} of ${fmt0(g.target)}</small></div></li>`).join('')}
        </ul>
      </article>
    </section>

    <section class="card">
      <header class="card-head"><h2>Latest activity</h2><a href="#/transactions">See all ${s.count} →</a></header>
      <ul class="rows">${recent.map((t) => `
        <li><span class="dot" style="background:${t.type === 'income' ? 'var(--in)' : category(t.cat)?.color}"></span>
          <span class="grow">${esc(t.desc)}<small>${dayLabel(t.date)} · ${esc(t.who)}</small></span>
          <b class="${t.type === 'income' ? 'pos' : ''}">${t.type === 'income' ? '+' : '−'}${fmt(t.amount)}</b></li>`).join('')}
      </ul>
    </section>`;
}

function kpi(label, value, note, tone) {
  return `<div class="kpi kpi-${tone}"><span>${label}</span><strong>${value}</strong><small>${note}</small></div>`;
}
