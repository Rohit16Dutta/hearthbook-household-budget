// Builds the sample household Hearthbook opens with: the Ashgrove family (two adults, two kids),
// six months of income and spending ending today, their category plan, recurring bills and savings goals.
// Generated from a fixed seed so the same day always gives the same figures.

import { monthKey, addMonths, daysInMonth } from './format.js';

export const CATEGORIES = [
  { id: 'housing',   name: 'Rent & housing',     group: 'needs',   planned: 1870, color: '#234e3f' },
  { id: 'utilities', name: 'Utilities & phone',  group: 'needs',   planned: 340,  color: '#3f7d66' },
  { id: 'groceries', name: 'Groceries',          group: 'needs',   planned: 780,  color: '#6aa984' },
  { id: 'transport', name: 'Transport',          group: 'needs',   planned: 420,  color: '#9cc9a8' },
  { id: 'childcare', name: 'Kids & school',      group: 'needs',   planned: 360,  color: '#c6dfb9' },
  { id: 'health',    name: 'Health & insurance', group: 'needs',   planned: 290,  color: '#5c8f9e' },
  { id: 'dining',    name: 'Eating out',         group: 'wants',   planned: 260,  color: '#f2b544' },
  { id: 'fun',       name: 'Fun & hobbies',      group: 'wants',   planned: 180,  color: '#e8894a' },
  { id: 'shopping',  name: 'Clothes & home',     group: 'wants',   planned: 220,  color: '#d4683f' },
  { id: 'subs',      name: 'Subscriptions',      group: 'wants',   planned: 64,   color: '#b5523a' },
  { id: 'gifts',     name: 'Gifts & giving',     group: 'wants',   planned: 120,  color: '#a3446a' },
  { id: 'savings',   name: 'Savings transfers',  group: 'savings', planned: 900,  color: '#6b5ca5' },
];

export const MEMBERS = ['Maya', 'Theo', 'Shared'];

const BILLS = [
  { name: 'Rent, 14 Linden Row', short: 'Rent', amount: 1850, day: 1,  cat: 'housing',   autopay: true },
  { name: 'Electric & gas', short: 'Energy',      amount: 128,  day: 9,  cat: 'utilities', autopay: true },
  { name: 'Water & sewer', short: 'Water',       amount: 46,   day: 14, cat: 'utilities', autopay: false },
  { name: 'Home internet', short: 'Internet',       amount: 60,   day: 18, cat: 'utilities', autopay: true },
  { name: 'Two phone lines', short: 'Phones',     amount: 76,   day: 22, cat: 'utilities', autopay: true },
  { name: 'Car insurance', short: 'Car ins.',       amount: 112,  day: 5,  cat: 'transport', autopay: true },
  { name: 'Family health plan', short: 'Health',  amount: 236,  day: 3,  cat: 'health',    autopay: true },
  { name: 'After-school club', short: 'Club',   amount: 180,  day: 28, cat: 'childcare', autopay: false },
  { name: 'Music & video apps', short: 'Streaming',  amount: 34,   day: 12, cat: 'subs',      autopay: true },
  { name: 'Cloud photo storage', short: 'Cloud', amount: 3,    day: 16, cat: 'subs',      autopay: true },
  { name: 'Renters insurance', short: 'Renters',   amount: 19,   day: 25, cat: 'housing',   autopay: false },
];

// Everyday spending: [description, category, who, low, high, times a month]
const EVERYDAY = [
  ['Greenway Market',        'groceries', 'Shared', 95, 168, 4],
  ['Corner bakery',          'groceries', 'Maya',   8,  19,  3],
  ['Farmers market',         'groceries', 'Theo',   22, 48,  2],
  ['Fuel, Route 9 station',  'transport', 'Theo',   38, 61,  3],
  ['Bus passes',             'transport', 'Maya',   40, 40,  1],
  ['Pharmacy',               'health',    'Shared', 12, 36,  1],
  ['School lunches top-up',  'childcare', 'Shared', 45, 60,  1],
  ['Swim lessons',           'childcare', 'Maya',   72, 72,  1],
  ['Pizza night, Lupo’s',    'dining',    'Shared', 38, 56,  2],
  ['Coffee & lunches',       'dining',    'Theo',   9,  24,  5],
  ['Cinema',                 'fun',       'Shared', 34, 52,  1],
  ['Climbing gym',           'fun',       'Theo',   25, 25,  2],
  ['Craft supplies',         'fun',       'Maya',   14, 38,  1],
  ['Kids’ shoes & clothes',  'shopping',  'Maya',   30, 95,  1],
  ['Hardware store',         'shopping',  'Theo',   12, 64,  1],
  ['Birthday presents',      'gifts',     'Shared', 20, 55,  1],
  ['Food bank donation',     'gifts',     'Shared', 25, 25,  1],
];

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (n) => String(n).padStart(2, '0');

export function buildSampleHousehold(today = new Date()) {
  const rand = rng(20261126);
  const thisMonth = monthKey(today);
  const tx = [];
  let id = 1;
  const add = (date, desc, cat, amount, who, type = 'expense') =>
    tx.push({ id: `t${id++}`, date, desc, cat, amount: Math.round(amount * 100) / 100, who, type });

  for (let back = 5; back >= 0; back--) {
    const month = addMonths(thisMonth, -back);
    const days = daysInMonth(month);
    const lastDay = back === 0 ? today.getDate() : days;
    const on = (d) => `${month}-${pad(Math.min(d, days))}`;
    const happened = (d) => d <= lastDay;

    if (happened(1))  add(on(1),  'Salary · Maya (clinic payroll)', 'income', 3920, 'Maya', 'income');
    if (happened(15)) add(on(15), 'Salary · Theo (design studio)',  'income', 2140, 'Theo', 'income');
    if (happened(15)) add(on(15), 'Child benefit',                  'income', 175,  'Shared', 'income');
    if (back % 2 === 0 && happened(20)) add(on(20), 'Freelance illustration', 'income', 260 + Math.round(rand() * 240), 'Theo', 'income');

    for (const b of BILLS) {
      if (!happened(b.day)) continue;
      const wobble = b.cat === 'utilities' && b.name.startsWith('Electric') ? (back < 2 ? 1.22 : 0.9 + rand() * 0.2) : 1;
      add(on(b.day), b.name, b.cat, b.amount * wobble, 'Shared');
    }
    for (const [desc, cat, who, lo, hi, times] of EVERYDAY) {
      for (let i = 0; i < times; i++) {
        const day = 1 + Math.floor(((i + rand()) / times) * days);
        if (!happened(day)) continue;
        add(on(day), desc, cat, lo + rand() * (hi - lo), who);
      }
    }
    if (happened(2))  add(on(2), 'Transfer · Emergency fund', 'savings', 400, 'Shared');
    if (happened(16)) add(on(16), 'Transfer · Summer trip pot', 'savings', 250, 'Shared');
    if (happened(16)) add(on(16), 'Transfer · Car replacement', 'savings', 150, 'Shared');
  }

  tx.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  return {
    version: 1,
    household: 'The Ashgrove household',
    categories: CATEGORIES.map((c) => ({ ...c })),
    transactions: tx,
    bills: BILLS.map((b, i) => ({ id: `b${i + 1}`, ...b, paid: [] })),
    goals: [
      { id: 'g1', name: 'Emergency fund (3 months)', target: 15000, saved: 9600, monthly: 400, due: addMonths(thisMonth, 13), color: '#6b5ca5' },
      { id: 'g2', name: 'Summer trip to the coast',  target: 3200,  saved: 1850, monthly: 250, due: addMonths(thisMonth, 7),  color: '#f2b544' },
      { id: 'g3', name: 'Replace the 2012 hatchback', target: 9000, saved: 2400, monthly: 150, due: addMonths(thisMonth, 30), color: '#3f7d66' },
      { id: 'g4', name: 'Pay off store card',         target: 1100, saved: 640,  monthly: 120, due: addMonths(thisMonth, 4),  color: '#d4683f' },
    ],
  };
}
