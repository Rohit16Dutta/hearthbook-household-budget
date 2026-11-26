// Small SVG charts drawn from plain numbers: a spending donut, a six-month income/spend column chart,
// a progress ring and a horizontal meter. Each returns an SVG or HTML string.

import { fmt0, shortMonth, esc } from './format.js';

export function donut(slices, { size = 200, thickness = 30, label = '', sub = '' } = {}) {
  const total = slices.reduce((a, s) => a + s.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const arcs = slices.filter((s) => s.value > 0).map((s) => {
    const len = (s.value / total) * c;
    const arc = `<circle r="${r}" cx="${size / 2}" cy="${size / 2}" fill="none" stroke="${s.color}" stroke-width="${thickness}"
      stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"><title>${esc(s.name)}: ${fmt0(s.value)}</title></circle>`;
    offset += len;
    return arc;
  }).join('');
  return `<svg class="donut" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(label)} ${esc(sub)}">
    <g transform="rotate(-90 ${size / 2} ${size / 2})"><circle r="${r}" cx="${size / 2}" cy="${size / 2}" fill="none" stroke="var(--track)" stroke-width="${thickness}"/>${arcs}</g>
    <text x="50%" y="48%" text-anchor="middle" class="donut-big">${esc(label)}</text>
    <text x="50%" y="62%" text-anchor="middle" class="donut-sub">${esc(sub)}</text>
  </svg>`;
}

export function columns(rows, { height = 200 } = {}) {
  const w = 560, padL = 44, padB = 26, padT = 10;
  const max = Math.max(1, ...rows.flatMap((r) => [r.income, r.spent + r.saved]));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / step) * step;
  const plotH = height - padB - padT;
  const y = (v) => padT + plotH - (v / top) * plotH;
  const slot = (w - padL) / rows.length;
  const bw = Math.min(26, slot / 3);
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const v = top * f;
    return `<line x1="${padL}" x2="${w}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${padL - 6}" y="${y(v) + 4}" text-anchor="end" class="axis">${v >= 1000 ? `${v / 1000}k` : v}</text>`;
  }).join('');
  const bars = rows.map((r, i) => {
    const x = padL + slot * i + slot / 2;
    return `<g>
      <rect x="${x - bw - 2}" y="${y(r.income)}" width="${bw}" height="${y(0) - y(r.income)}" rx="4" class="bar-in"><title>Income ${fmt0(r.income)}</title></rect>
      <rect x="${x + 2}" y="${y(r.spent)}" width="${bw}" height="${y(0) - y(r.spent)}" rx="4" class="bar-out"><title>Spent ${fmt0(r.spent)}</title></rect>
      <rect x="${x + 2}" y="${y(r.spent + r.saved)}" width="${bw}" height="${y(r.spent) - y(r.spent + r.saved)}" rx="4" class="bar-save"><title>Saved ${fmt0(r.saved)}</title></rect>
      <text x="${x}" y="${height - 6}" text-anchor="middle" class="axis">${shortMonth(r.key)}</text>
    </g>`;
  }).join('');
  return `<svg class="columns" viewBox="0 0 ${w} ${height}" role="img" aria-label="Income, spending and saving over ${rows.length} months">${grid}${bars}</svg>`;
}

export function ring(fraction, color, size = 64) {
  const r = size / 2 - 6, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, fraction));
  return `<svg class="ring" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle r="${r}" cx="${size / 2}" cy="${size / 2}" fill="none" stroke="var(--track)" stroke-width="7"/>
    <circle r="${r}" cx="${size / 2}" cy="${size / 2}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"
      stroke-dasharray="${(f * c).toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="55%" text-anchor="middle" class="ring-text">${Math.round(f * 100)}%</text>
  </svg>`;
}

export function meter(value, max, color) {
  const f = max > 0 ? value / max : 0;
  const state = f > 1 ? 'over' : f > 0.9 ? 'near' : 'ok';
  return `<div class="meter meter-${state}" role="meter" aria-valuemin="0" aria-valuemax="${Math.round(max)}" aria-valuenow="${Math.round(value)}">
    <span style="width:${Math.min(100, f * 100).toFixed(1)}%;background:${state === 'over' ? 'var(--danger)' : color}"></span>
  </div>`;
}
