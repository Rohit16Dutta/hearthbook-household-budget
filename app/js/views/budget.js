// Budget: the monthly plan, category by category. Planned amounts are editable; each row shows what was
// spent and what remains. Above it, how much income is still unassigned and how the plan splits
// between needs, wants and savings against the 50/30/20 rule of thumb.

import { getState, getMonth, monthSummary, setPlanned } from '../store.js';
import { fmt, fmt0, pct, esc } from '../format.js';
import { meter } from '../charts.js';
import { pageHead, toast } from '../ui.js';

const GROUPS = [
  ['needs', 'Needs', 'Housing, food, getting around, health, the kids: what keeps the household running.', 0.5],
  ['wants', 'Wants', 'Eating out, hobbies, treats and gifts: the money that makes life enjoyable.', 0.3],
  ['savings', 'Savings & debt', 'Paying your future self first: emergency fund, goals, extra debt payments.', 0.2],
];

export function renderBudget(root) {
  const state = getState();
  const s = monthSummary(getMonth());
  const plannedBy = { needs: 0, wants: 0, savings: 0 };
  for (const c of state.categories) plannedBy[c.group] += c.planned;
  const plannedTotal = plannedBy.needs + plannedBy.wants + plannedBy.savings;
  const unassigned = s.income - plannedTotal;

  root.innerHTML = `
    ${pageHead('Monthly budget', 'Give every dollar a job. Change any planned amount and the totals update at once.')}

    <section class="budget-summary">
      <div class="card assign ${unassigned < 0 ? 'neg' : ''}">
        <span>${unassigned >= 0 ? 'Left to assign' : 'Over-assigned'}</span>
        <strong>${fmt(Math.abs(unassigned))}</strong>
        <small>${fmt0(s.income)} income − ${fmt0(plannedTotal)} planned</small>
      </div>
      <div class="card split">
        <h2>Your split vs. 50/30/20</h2>
        <div class="split-bar" aria-hidden="true">
          ${GROUPS.map(([g]) => `<span class="sb-${g}" style="width:${plannedTotal ? (plannedBy[g] / plannedTotal) * 100 : 0}%"></span>`).join('')}
        </div>
        <ul class="split-list">
          ${GROUPS.map(([g, name, , target]) => {
            const share = s.income ? plannedBy[g] / s.income : 0;
            return `<li><i class="sb-${g}"></i><span>${name}</span><b>${pct(share)}</b><small>guide ${pct(target)}</small></li>`;
          }).join('')}
        </ul>
      </div>
    </section>

    ${GROUPS.map(([g, name, blurb]) => {
      const cats = state.categories.filter((c) => c.group === g);
      const planned = cats.reduce((a, c) => a + c.planned, 0);
      const spent = cats.reduce((a, c) => a + s.byCat[c.id], 0);
      return `<section class="card budget-group">
        <header class="card-head"><div><h2>${name}</h2><p class="muted">${blurb}</p></div><b class="group-total">${fmt0(spent)} <small>of ${fmt0(planned)}</small></b></header>
        <div class="btable" role="table" aria-label="${name} categories">
          <div class="brow bhead" role="row"><span role="columnheader">Category</span><span role="columnheader">Planned</span><span role="columnheader">Spent</span><span role="columnheader">Remaining</span></div>
          ${cats.map((c) => {
            const left = c.planned - s.byCat[c.id];
            return `<div class="brow" role="row">
              <span class="bcat" role="cell"><i style="background:${c.color}"></i>${esc(c.name)}</span>
              <span role="cell"><label class="money-in"><span>$</span><input type="number" min="0" step="10" inputmode="numeric" value="${c.planned}" data-cat="${c.id}" aria-label="Planned for ${esc(c.name)}"></label></span>
              <span role="cell">${fmt(s.byCat[c.id])}</span>
              <span role="cell" class="${left < 0 ? 'bad' : 'pos'}">${left < 0 ? '−' : ''}${fmt(Math.abs(left))}</span>
              <span class="bmeter">${meter(s.byCat[c.id], c.planned, c.color)}</span>
            </div>`;
          }).join('')}
        </div>
      </section>`;
    }).join('')}

    <section class="card tips">
      <h2>Reading this page</h2>
      <ul>
        <li><b>Left to assign</b> should end the month at $0: anything left over can go to a goal.</li>
        <li>A red <b>Remaining</b> figure means a category is overspent. Move money from another category rather than from savings.</li>
        <li>Irregular costs such as car repairs and birthdays are easier when you plan a little for them every month.</li>
      </ul>
    </section>`;

  root.querySelectorAll('input[data-cat]').forEach((input) => {
    input.addEventListener('change', () => {
      const v = Number(input.value);
      if (!Number.isFinite(v) || v < 0) { input.value = 0; return; }
      setPlanned(input.dataset.cat, v);
      toast('Plan updated');
    });
  });
}
