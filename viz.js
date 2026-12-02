/* Pictogram comparisons: numbers turned into bottles, homes, people and bulbs.
   Every figure here comes from ../调研报告.md; derived values are computed below and labelled as estimates on the page. */

import { ic } from './icons.js?v=1';
export const ICON = {
  bottle: (fill = 1, c = '#4FA3E3') => `<svg viewBox="0 0 14 30" class="ic bottle"><defs><clipPath id="bc${Math.round(fill * 1000)}"><rect x="0" y="${30 - 22 * fill}" width="14" height="30"/></clipPath></defs>
    <path d="M5 0h4v3.4c0 .8.6 1.4 1.3 1.9C12 6.6 13 8.4 13 10.4V27a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3V10.4c0-2 1-3.8 2.7-5.1C4.4 4.8 5 4.2 5 3.4z" fill="#E6F1FA" stroke="#9CC3E4" stroke-width=".8"/>
    <path clip-path="url(#bc${Math.round(fill * 1000)})" d="M1 10.4C1 8.4 2 6.6 3.7 5.3 4.4 4.8 5 4.2 5 3.4V0h4v3.4c0 .8.6 1.4 1.3 1.9C12 6.6 13 8.4 13 10.4V27a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3z" fill="${c}"/>
    <rect x="1.2" y="13" width="11.6" height="5" fill="#fff" opacity=".55"/></svg>`,
  house: (c = '#14275E') => `<svg viewBox="0 0 20 18" class="ic"><path d="M10 1 1 8.5h2.6V17h12.8V8.5H19z" fill="${c}"/><rect x="8.4" y="11" width="3.2" height="6" fill="#fff" opacity=".7"/></svg>`,
  person: (c = '#14275E') => `<svg viewBox="0 0 12 22" class="ic"><circle cx="6" cy="4" r="3.4" fill="${c}"/><path d="M1.5 21V12a4.5 4.5 0 0 1 9 0v9z" fill="${c}"/></svg>`,
  chat: (c = '#14275E') => `<svg viewBox="0 0 16 14" class="ic"><path d="M2 1h12a1.5 1.5 0 0 1 1.5 1.5v6.5A1.5 1.5 0 0 1 14 10.5H7L3.5 13.5v-3H2A1.5 1.5 0 0 1 .5 9V2.5A1.5 1.5 0 0 1 2 1z" fill="${c}"/></svg>`,
  bulb: (c = '#F2C14E') => `<svg viewBox="0 0 14 20" class="ic"><path d="M7 1a6 6 0 0 0-3.5 10.9V14h7v-2.1A6 6 0 0 0 7 1z" fill="${c}"/><rect x="4" y="15" width="6" height="2" rx="1" fill="#8C98B4"/><rect x="5" y="18" width="4" height="1.6" rx=".8" fill="#8C98B4"/></svg>`,
  tap: (c = '#4C82D4') => `<svg viewBox="0 0 18 18" class="ic"><path d="M2 5h8a4 4 0 0 1 4 4v1h-3V9a1 1 0 0 0-1-1H2z" fill="${c}"/><rect x="5" y="2" width="2" height="3" fill="${c}"/><path d="M12.5 12.5s-1.5 2-1.5 3a1.5 1.5 0 0 0 3 0c0-1-1.5-3-1.5-3z" fill="#6DB7EC"/></svg>`,
  recycle: (c = '#2E8B6A') => `<svg viewBox="0 0 18 18" class="ic"><circle cx="9" cy="9" r="8" fill="${c}"/><path d="M9 4.5l2.2 3.6H6.8zM5 12.6l1.6-3.4 2.3 3.4zM13 12.6H9.6l2-3.4z" fill="#fff"/></svg>`,
};

const fmt = (n, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits:d, minimumFractionDigits:d });
const grid = (n, html, cls = '', faded = 0) => `<div class="picto ${cls}">` + Array.from({ length:n }, (_, i) => `<i style="--i:${Math.min(i, 160)}" class="${i >= n - faded ? 'faded' : ''}">${typeof html === 'function' ? html(i) : html}</i>`).join('') + `</div>`;

/* ---------- Q2: one question vs one Google search (LED minutes) ---------- */
export function search(qKey) {
  const rows = [
    ['search', 'Google search', 0.3, null],
    ['text', 'AI text answer', 0.34, 'text'],
    ['image', 'AI image', 1.22, 'image'],
    ['reasoning', 'Long "thinking" answer', 3.9, null],
    ['video', '5-second AI video', 944, 'video'],
  ];
  const min = wh => wh / 9 * 60, max = min(3.9) / 0.62;
  return `<div class="hbars">` + rows.map(([e, l, wh, k]) => {
    const m = min(wh), over = m > max, w = over ? 100 : Math.max(1.5, m / max * 100);
    const lab = m >= 120 ? `${fmt(m / 60)} hours` : `${m < 10 ? m.toFixed(1) : fmt(m)} min`;
    return `<div class="hb ${k === qKey ? 'me' : ''} ${over ? 'over' : ''}"><span class="hl">${ic(e)} ${l}${k === qKey ? ' <em>yours</em>' : ''}</span>
      <span class="track"><span class="fill" style="--w:${w}%">${ICON.bulb()}</span></span><b>${lab}</b></div>`;
  }).join('') + `</div><p class="note">A text answer and a Google search use about the same. A 5-second video uses as much as <b>2,800</b> text answers.</p>`;
}

/* ---------- Q1: training a model (US homes for a year, 1 icon = 10 homes) ---------- */
export function training() {
  const rows = [
    ['GPT-3 (2020)', 1287, 5, 0, '≈ 120 homes'],
    ['Llama 3.1 405B (2024)', 21600, 80, 0, 'up to ≈ 2,000 homes'],
    ['GPT-4 (2023, estimate)', 56000, 232, 48, '≈ 4,600–5,800 homes (faded = uncertain range)'],
  ];
  return rows.map(([n, , icons, faded, lab]) => `<div class="prow stack"><div class="plab"><b>${n}</b><span>${lab}</span></div>${grid(icons, ICON.house(), 'tiny', faded)}</div>`).join('') +
    `<div class="legend">${ICON.house()} = 25 US homes, a whole year of electricity</div>
     <div class="facts"><div>${ic('water')} Training GPT-3 also used about <b>5.4 million litres</b> of water: <b>10.9 million bottles</b>.</div>
     <div>${ic('flight')} Its CO₂ ≈ <b>1,100</b> one-way flights from London to New York.</div></div>`;
}

/* ---------- Q2/Q3: water for your question, in bottles ---------- */
export function bottle(q, mode) {
  const ml = mode === 'site' ? q.ml : q.plantMl;
  if (ml < 250) {
    const per = 500 / ml, icons = Math.max(1, Math.round(per / 10));
    return `<div class="bottleWrap"><div class="bigBottle">${ICON.bottle(1)}<span>1 bottle<br>500 mL</span></div>
      <div><div class="bigNum">${fmt(per)}</div><div class="bigLab">of your ${q.short}s fill one bottle</div>${grid(Math.min(icons, 160), ICON.chat('#4C82D4'), 'tiny')}<div class="legend">${ICON.chat('#4C82D4')} = 10 questions</div></div></div>`;
  }
  const b = ml / 500, n = Math.ceil(b);
  return `<div class="bottleWrap"><div><div class="bigNum">${b.toFixed(1)}</div><div class="bigLab">bottles of water for one ${q.short}</div>
    ${grid(n, i => ICON.bottle(i === n - 1 ? (b - Math.floor(b)) || 1 : 1), 'big')}</div></div>`;
}

/* ---------- Q3: one data center, one day ---------- */
export function day() {
  return `<div class="bigNum">21,000,000</div><div class="bigLab">bottles of water a day, for one data center</div>
    ${grid(210, ICON.bottle(1), 'tiny bottles')}<div class="legend">${ICON.bottle(1)} = 100,000 bottles</div>
    <div class="eq">= the home water use of <b>33,800 people</b></div>${grid(34, ICON.person('#4C82D4'), 'small')}<div class="legend">${ICON.person('#4C82D4')} = 1,000 people</div>`;
}
export function source() {
  return `<div class="srcRow"><div><div class="mini">Where the cooling water comes from</div>${grid(20, i => i < 19 ? ICON.tap() : ICON.recycle(), 'small')}
    <div class="legend">${ICON.tap()} drinking-quality water &nbsp; ${ICON.recycle()} recycled (under 5%)</div></div>
    <div><div class="mini">New US data centers since 2022</div><div class="picto small">${['#E4432E', '#E4432E', '#4C82D4'].map((c, i) => `<i style="--i:${i}"><svg viewBox="0 0 16 20" class="ic"><path d="M8 1S1.5 9 1.5 13a6.5 6.5 0 0 0 13 0C14.5 9 8 1 8 1z" fill="${c}"/></svg></i>`).join('')}</div>
    <div class="legend"><b style="color:#E4432E">2 of 3</b> are in places already short of water</div></div></div>`;
}

/* ---------- Q4: the town ---------- */
export function town() {
  return `<div class="why4">${[['electricity', 'Big power lines'], ['land', 'Cheap open land'], ['water', 'Water supply'], ['tax', 'Tax breaks']].map(([e, t]) => `<div><b>${ic(e)}</b>${t}</div>`).join('')}</div>
    <div class="mini" style="margin-top:14px">The Dalles, Oregon: 16,000 people + one Google data center</div>
    ${grid(28, i => ICON.person(i < 16 ? '#14275E' : '#E4432E'), 'small')}
    <div class="legend">${ICON.person('#14275E')} 1,000 residents &nbsp; ${ICON.person('#E4432E')} the data center's water, counted as 1,000 more people</div>`;
}

/* ---------- Q4: biggest AI data centers (1 icon = 50,000 homes) ---------- */
export function rank() {
  const rows = [['xAI Colossus 2', 'Memphis, TN', 1246], ['Amazon Rainier', 'New Carlisle, IN', 1037], ['OpenAI Stargate', 'Abilene, TX', 824], ['Microsoft Fairwater', 'Atlanta, GA', 636], ['Microsoft Fairwater', 'Wisconsin, planned 2028', 2263]];
  return rows.map(([n, w, mw]) => { const homes = mw * 812;
    return `<div class="prow"><div class="plab"><b>${n}</b><span>${w}</span></div><div class="rk">${grid(Math.round(homes / 50000), ICON.house(w.includes('planned') ? '#9AA9C8' : '#14275E'), 'tiny')}<b>${homes >= 1e6 ? (homes / 1e6).toFixed(1) + 'M' : fmt(homes / 1000) + 'k'} homes</b></div></div>`; }).join('') +
    `<div class="legend">${ICON.house()} = 50,000 US homes</div>`;
}

/* ---------- bottle rain for the world chapter ---------- */
export function startRain(el, every = 520) {
  let last = 0;
  return (t, on) => {
    if (!on || t - last < every) return; last = t;          // 1 falling bottle ≈ 10 real bottles at ~18 bottles/s
    const b = document.createElement('i'); b.innerHTML = ICON.bottle(1);
    b.style.left = (8 + Math.random() * 84) + '%'; b.style.setProperty('--r', (Math.random() * 60 - 30) + 'deg');
    el.appendChild(b); setTimeout(() => b.remove(), 3200);
  };
}
