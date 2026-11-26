// The household's data: loaded from this browser's storage (or the sample household), changed through
// the actions below, saved after every change, and summarised for the views.

import { buildSampleHousehold } from './seed.js';
import { monthKey, addMonths } from './format.js';

const KEY = 'hearthbook.v1';
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && data.version === 1) return data;
    }
  } catch { /* storage blocked: fall through to the sample */ }
  return buildSampleHousehold();
}

let state = load();
let viewMonth = monthKey(new Date());

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep it in memory */ }
  listeners.forEach((fn) => fn());
}

export const onChange = (fn) => listeners.add(fn);
export const getState = () => state;
export const getMonth = () => viewMonth;
export const currentMonth = () => monthKey(new Date());
export function setMonth(key) {
  if (key > currentMonth()) return;
  viewMonth = key;
  listeners.forEach((fn) => fn());
}

export const category = (id) => state.categories.find((c) => c.id === id);

export const monthTransactions = (key = viewMonth) => state.transactions.filter((t) => t.date.startsWith(key));

export function monthSummary(key = viewMonth) {
  const tx = monthTransactions(key);
  const income = sum(tx.filter((t) => t.type === 'income'));
  const byCat = Object.fromEntries(state.categories.map((c) => [c.id, 0]));
  for (const t of tx) if (t.type === 'expense' && t.cat in byCat) byCat[t.cat] += t.amount;
  const saved = byCat.savings || 0;
  const spent = Object.entries(byCat).reduce((a, [id, v]) => (id === 'savings' ? a : a + v), 0);
  const planned = state.categories.reduce((a, c) => a + c.planned, 0);
  const groups = { needs: 0, wants: 0, savings: 0 };
  for (const c of state.categories) groups[c.group] += byCat[c.id];
  return { income, spent, saved, left: income - spent - saved, planned, byCat, groups, count: tx.length };
}

export function trend(months = 6) {
  const out = [];
  for (let i = months - 1; i >= 0; i--) {
    const key = addMonths(viewMonth, -i);
    const s = monthSummary(key);
    out.push({ key, income: s.income, spent: s.spent, saved: s.saved });
  }
  return out;
}

export function billStatus(bill, key = viewMonth) {
  const paidTx = monthTransactions(key).find((t) => t.desc === bill.name && t.type === 'expense');
  return paidTx ? 'paid' : 'due';
}

const sum = (list) => list.reduce((a, t) => a + t.amount, 0);
const nextId = (prefix, list) => `${prefix}${list.reduce((m, x) => Math.max(m, Number(x.id.slice(1)) || 0), 0) + 1}`;

export function addTransaction({ date, desc, cat, amount, who, type }) {
  state.transactions.unshift({ id: nextId('t', state.transactions), date, desc, cat, amount: Math.round(amount * 100) / 100, who, type });
  state.transactions.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  save();
}

export function deleteTransaction(id) {
  state.transactions = state.transactions.filter((t) => t.id !== id);
  save();
}

export function setPlanned(catId, amount) {
  const c = category(catId);
  if (c) { c.planned = Math.max(0, Math.round(amount)); save(); }
}

export function payBill(billId, date) {
  const b = state.bills.find((x) => x.id === billId);
  if (!b || billStatus(b, date.slice(0, 7)) === 'paid') return;
  addTransaction({ date, desc: b.name, cat: b.cat, amount: b.amount, who: 'Shared', type: 'expense' });
}

export function addBill({ name, amount, day, cat, autopay }) {
  state.bills.push({ id: nextId('b', state.bills), name, amount, day, cat, autopay, paid: [] });
  save();
}

export function removeBill(id) {
  state.bills = state.bills.filter((b) => b.id !== id);
  save();
}

export function contribute(goalId, amount, date) {
  const g = state.goals.find((x) => x.id === goalId);
  if (!g) return;
  g.saved = Math.round((g.saved + amount) * 100) / 100;
  addTransaction({ date, desc: `Transfer · ${g.name}`, cat: 'savings', amount, who: 'Shared', type: 'expense' });
}

export function addGoal({ name, target, saved, monthly, due }) {
  const palette = ['#6b5ca5', '#f2b544', '#3f7d66', '#d4683f', '#5c8f9e', '#a3446a'];
  state.goals.push({ id: nextId('g', state.goals), name, target, saved, monthly, due, color: palette[state.goals.length % palette.length] });
  save();
}

export function removeGoal(id) {
  state.goals = state.goals.filter((g) => g.id !== id);
  save();
}

export function resetToSample() {
  state = buildSampleHousehold();
  viewMonth = monthKey(new Date());
  save();
}
