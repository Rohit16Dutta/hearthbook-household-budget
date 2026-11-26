// Goals: savings targets and debts to clear. Each shows progress, the monthly amount going in, and
// whether that pace reaches the target by its date (and what monthly amount would). Money can be
// added to a goal, which also records the transfer; goals can be created and removed.

import { getState, currentMonth, contribute, addGoal, removeGoal } from '../store.js';
import { fmt, fmt0, monthName, addMonths, todayISO, esc } from '../format.js';
import { ring } from '../charts.js';
import { pageHead, readForm, toast } from '../ui.js';

function monthsBetween(a, b) {
  const [ay, am] = a.split('-').map(Number);
  const [by, bm] = b.split('-').map(Number);
  return (by - ay) * 12 + (bm - am);
}

export function renderGoals(root) {
  const { goals } = getState();
  const now = currentMonth();
  const totalSaved = goals.reduce((a, g) => a + g.saved, 0);
  const totalTarget = goals.reduce((a, g) => a + g.target, 0);
  const monthly = goals.reduce((a, g) => a + g.monthly, 0);

  root.innerHTML = `
    ${pageHead('Savings goals', 'Name what you are saving for, set a date, and see whether this month’s pace gets you there.')}

    <section class="kpis">
      <div class="kpi kpi-save"><span>Saved across goals</span><strong>${fmt(totalSaved)}</strong><small>of ${fmt0(totalTarget)} in targets</small></div>
      <div class="kpi kpi-in"><span>Going in each month</span><strong>${fmt(monthly)}</strong><small>Set as automatic transfers on payday</small></div>
      <div class="kpi kpi-left"><span>Still to save</span><strong>${fmt(totalTarget - totalSaved)}</strong><small>${goals.length} active goals</small></div>
    </section>

    <section class="goal-grid">
      ${goals.map((g) => {
        const left = Math.max(0, g.target - g.saved);
        const monthsLeft = Math.max(1, monthsBetween(now, g.due));
        const need = left / monthsLeft;
        const finish = g.monthly > 0 ? addMonths(now, Math.ceil(left / g.monthly)) : null;
        const onTrack = left === 0 || (finish && finish <= g.due);
        return `<article class="card goal">
          <header class="goal-head">${ring(g.saved / g.target, g.color, 76)}
            <div><h2>${esc(g.name)}</h2><p class="muted">${fmt0(g.saved)} of ${fmt0(g.target)} · by ${monthName(g.due, 'short')}</p></div>
            <button type="button" class="icon-btn" data-remove="${g.id}" aria-label="Remove ${esc(g.name)}">×</button>
          </header>
          <dl class="goal-facts">
            <div><dt>Monthly now</dt><dd>${fmt0(g.monthly)}</dd></div>
            <div><dt>Needed to hit date</dt><dd>${fmt0(need)}</dd></div>
            <div><dt>Finishes</dt><dd>${left === 0 ? 'Done 🎉' : finish ? monthName(finish, 'short') : 'Never at $0'}</dd></div>
          </dl>
          <p class="status ${onTrack ? 'ok' : 'behind'}">${left === 0 ? 'Target reached. Time to pick the next one.'
            : onTrack ? 'On track at the current pace.' : `Behind: add ${fmt0(need - g.monthly)} a month to finish on time.`}</p>
          <form class="contrib" data-goal="${g.id}">
            <label class="money-in"><span>$</span><input name="amount" type="number" min="1" step="1" value="${Math.round(g.monthly)}" aria-label="Amount to add to ${esc(g.name)}"></label>
            <button class="btn small" type="submit">Add money</button>
          </form>
        </article>`;
      }).join('')}

      <form class="card add-form goal-new" id="add-goal" autocomplete="off">
        <h2>Start a new goal</h2>
        <label>What for?<input name="name" required maxlength="40" placeholder="e.g. New washing machine"></label>
        <div class="two">
          <label>Target<input name="target" type="number" min="1" required placeholder="1200"></label>
          <label>Saved already<input name="saved" type="number" min="0" value="0"></label>
        </div>
        <div class="two">
          <label>Each month<input name="monthly" type="number" min="0" required placeholder="100"></label>
          <label>By<input name="due" type="month" required value="${addMonths(now, 12)}" min="${addMonths(now, 1)}"></label>
        </div>
        <button class="btn" type="submit">Create goal</button>
      </form>
    </section>`;

  root.querySelectorAll('form.contrib').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = Number(new FormData(f).get('amount'));
    if (!(amount > 0)) return;
    const g = goals.find((x) => x.id === f.dataset.goal);
    contribute(g.id, amount, todayISO());
    toast(`${fmt(amount)} added to ${g.name}`);
  }));
  root.querySelectorAll('[data-remove]').forEach((b) => b.addEventListener('click', () => {
    const g = goals.find((x) => x.id === b.dataset.remove);
    if (confirm(`Remove the goal “${g.name}”? Money already saved stays in your records.`)) { removeGoal(g.id); toast('Goal removed'); }
  }));
  root.querySelector('#add-goal').addEventListener('submit', (e) => {
    e.preventDefault();
    const d = readForm(e.target);
    addGoal({ name: d.name.trim(), target: Number(d.target), saved: Number(d.saved) || 0, monthly: Number(d.monthly), due: d.due });
    toast(`Goal “${d.name}” created`);
  });
}
