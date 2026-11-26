// Guide: plain-language help for running a household budget, plus two calculators that use the
// household's own figures: how big an emergency fund should be, and how long a debt takes to clear.

import { getState, monthSummary, currentMonth } from '../store.js';
import { fmt, fmt0, monthName, addMonths } from '../format.js';
import { pageHead } from '../ui.js';

const STEPS = [
  ['Start from take-home pay', 'Budget with the money that actually lands in your account after tax and deductions. Count irregular income (freelance, bonuses) only once it arrives.'],
  ['List the fixed bills first', 'Rent or mortgage, utilities, insurance, phones, childcare. They come out whether you think about them or not, so they get money first.'],
  ['Pay yourself next', 'Set an automatic transfer to savings on payday. Even $50 a month builds the habit; 15–20% of income is a strong target.'],
  ['Give the rest a job', 'Split what is left between groceries, transport, fun and so on until “Left to assign” reaches $0.'],
  ['Check in weekly', 'Ten minutes on a Sunday: log receipts, look at Budget watch, and move money between categories before a small overspend grows.'],
  ['Review at month end', 'Compare planned with spent. Adjust next month’s plan to match how you really live, not how you wish you did.'],
];

export function renderGuide(root) {
  const s = monthSummary(currentMonth());
  const { categories } = getState();
  const essentials = categories.filter((c) => c.group === 'needs').reduce((a, c) => a + c.planned, 0);

  root.innerHTML = `
    ${pageHead('Household money guide', 'How to set up a budget that the whole household can stick to, and two calculators to plan the big things.')}

    <section class="card steps">
      <h2>Six steps to a budget that lasts</h2>
      <ol>${STEPS.map(([t, d]) => `<li><b>${t}</b><p>${d}</p></li>`).join('')}</ol>
    </section>

    <section class="grid-2">
      <form class="card calc" id="calc-emergency">
        <h2>Emergency fund size</h2>
        <p class="muted">Enough to cover essentials if income stops. Pre-filled with your planned needs.</p>
        <label>Essential costs a month<input name="need" type="number" min="0" value="${Math.round(essentials)}"></label>
        <label>Months to cover
          <select name="months"><option value="3">3 months: two steady incomes</option><option value="6" selected>6 months: one income or self-employed</option><option value="9">9 months: irregular income</option></select>
        </label>
        <label>Saved so far<input name="have" type="number" min="0" value="${Math.round(getState().goals.find((g) => /emergency/i.test(g.name))?.saved ?? 0)}"></label>
        <label>Can add each month<input name="add" type="number" min="0" value="400"></label>
        <output class="calc-out" aria-live="polite"></output>
      </form>

      <form class="card calc" id="calc-debt">
        <h2>Debt payoff estimate</h2>
        <p class="muted">See how a bigger monthly payment cuts the time and the interest.</p>
        <label>Balance owed<input name="balance" type="number" min="0" value="4800"></label>
        <label>Interest rate (APR %)<input name="apr" type="number" min="0" max="80" step="0.1" value="22.9"></label>
        <label>Monthly payment<input name="pay" type="number" min="1" value="180"></label>
        <output class="calc-out" aria-live="polite"></output>
      </form>
    </section>

    <section class="grid-3 advice">
      <article class="card"><h2>When money is tight</h2><ul>
        <li>Call providers before a bill is late: many offer payment plans or hardship rates.</li>
        <li>Cancel or pause subscriptions you have not used in 30 days.</li>
        <li>Pay minimums on every debt, then the highest interest rate first.</li>
      </ul></article>
      <article class="card"><h2>Budgeting as a couple</h2><ul>
        <li>Agree a “no-ask” amount each person can spend without discussing it.</li>
        <li>Keep shared bills in one joint account, fed by both pays in proportion to income.</li>
        <li>Name the goals together. A shared reason makes the cutbacks easier.</li>
      </ul></article>
      <article class="card"><h2>Costs people forget</h2><ul>
        <li>Annual renewals: car tax, insurance, software, memberships.</li>
        <li>Seasonal spikes: heating in winter, school uniforms in August, holidays in December.</li>
        <li>Wear and tear: set aside 1% of a car’s value a month for repairs.</li>
      </ul></article>
    </section>

    <p class="foot-note">This month the Ashgrove sample household brings in ${fmt0(s.income)}. Hearthbook offers general guidance, not financial advice.</p>`;

  const emergency = root.querySelector('#calc-emergency');
  const debt = root.querySelector('#calc-debt');
  emergency.addEventListener('input', () => updateEmergency(emergency));
  debt.addEventListener('input', () => updateDebt(debt));
  emergency.addEventListener('submit', (e) => e.preventDefault());
  debt.addEventListener('submit', (e) => e.preventDefault());
  updateEmergency(emergency);
  updateDebt(debt);
}

function updateEmergency(form) {
  const v = (n) => Number(form.elements[n].value) || 0;
  const target = v('need') * v('months');
  const gap = Math.max(0, target - v('have'));
  const months = v('add') > 0 ? Math.ceil(gap / v('add')) : Infinity;
  form.querySelector('output').innerHTML = `<strong>${fmt0(target)}</strong> is your target.
    ${gap === 0 ? 'You are already there.' : `${fmt0(gap)} to go: ${Number.isFinite(months) ? `about <b>${months} months</b>, reached by ${monthName(addMonths(currentMonth(), months))}.` : 'set a monthly amount to see when.'}`}`;
}

export function payoff(balance, aprPercent, payment) {
  const r = aprPercent / 100 / 12;
  let b = balance, months = 0, interest = 0;
  while (b > 0.005 && months < 600) {
    const i = b * r;
    if (payment <= i) return null;
    interest += i;
    b = b + i - payment;
    months++;
  }
  return { months, interest };
}

function updateDebt(form) {
  const v = (n) => Number(form.elements[n].value) || 0;
  const base = payoff(v('balance'), v('apr'), v('pay'));
  const faster = payoff(v('balance'), v('apr'), v('pay') + 50);
  const out = form.querySelector('output');
  if (!base) { out.innerHTML = '<strong>Payment too low.</strong> It does not cover the monthly interest, so the balance never falls.'; return; }
  out.innerHTML = `Paid off in <strong>${base.months} months</strong> (${monthName(addMonths(currentMonth(), base.months), 'short')}), costing ${fmt(base.interest)} in interest.
    ${faster ? `Paying ${fmt0(v('pay') + 50)} instead saves <b>${base.months - faster.months} months</b> and ${fmt0(base.interest - faster.interest)}.` : ''}`;
}
