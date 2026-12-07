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
    ['search', 'Google search (Google, 2009)', 0.3, null],
    ['text', 'AI text answer (OpenAI, 2025)', 0.34, 'text'],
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
  }).join('') + `</div><p class="note">A text answer and a Google search use about the same. A 5-second video uses as much as <b>2,800</b> text answers.</p>
    <p class="srcnote"><b>Where these numbers come from:</b> 0.34 Wh is OpenAI's own figure (Sam Altman's blog, 2025). 0.3 Wh is Google's own figure (Google blog, 2009). They are company numbers, 16 years apart. Independent checks agree: Epoch AI (2025) estimates about 0.3 Wh for a typical ChatGPT (GPT-4o) answer, and Google measured 0.24 Wh for its Gemini AI (2025).</p>`;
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
  return `<div class="srcRow one"><div><div class="mini">New US data centers since 2022</div><div class="picto small">${['#E4432E', '#E4432E', '#4C82D4'].map((c, i) => `<i style="--i:${i}"><svg viewBox="0 0 16 20" class="ic"><path d="M8 1S1.5 9 1.5 13a6.5 6.5 0 0 0 13 0C14.5 9 8 1 8 1z" fill="${c}"/></svg></i>`).join('')}</div>
    <div class="legend"><b style="color:#E4432E">2 of 3</b> are in places already short of water</div></div></div>`;
}

/* ---------- Q4: the town ---------- */
export function town() {
  return `<div class="why4">${[['electricity', 'Big power lines'], ['land', 'Cheap open land'], ['water', 'Water supply'], ['tax', 'Tax breaks']].map(([e, t]) => `<div><b>${ic(e)}</b>${t}</div>`).join('')}</div>
    <div class="mini" style="margin-top:14px">The Dalles, Oregon: how much of the town's water goes to Google</div>
    <div class="donuts">${donut(12, '2012', '12%')}${donut(33, '2024', 'about 33%')}</div>
    <div class="legend"><i class="sw g"></i>Google's data center &nbsp; <i class="sw t"></i>everyone else in town</div>`;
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

/* ---------- donut: one share of a whole ---------- */
function donut(pct, year, lab) {
  return `<figure class="donut"><svg viewBox="0 0 120 120" role="img" aria-label="${year}: ${lab} of the town's water">
    <circle cx="60" cy="60" r="46" class="dn-bg"/>
    <circle cx="60" cy="60" r="46" class="dn-fg" pathLength="100" style="stroke-dasharray:${pct} 100"/>
    <text x="60" y="58" class="dn-num">${pct}%</text><text x="60" y="76" class="dn-yr">${year}</text></svg></figure>`;
}

/* ---------- Sankey: where the cooling water goes (EESI: ~80% evaporates, rest to sewer; S&P/LBNL: <5% recycled) ---------- */
function band(x0, y0, x1, y1, h) { const m = (x0 + x1) / 2;
  return `M${x0} ${y0}C${m} ${y0},${m} ${y1},${x1} ${y1}L${x1} ${y1 + h}C${m} ${y1 + h},${m} ${y0 + h},${x0} ${y0 + h}Z`; }
export function flow() {
  return `<div class="mini">Where the cooling water goes</div>
  <svg class="sankey" viewBox="0 0 560 214" role="img" aria-label="Over 95% of cooling water is drinking-quality water. About 80% evaporates and is gone; about 20% goes to the sewer.">
    <defs><linearGradient id="skEv" x1="0" x2="1"><stop offset="0" stop-color="#4C82D4"/><stop offset="1" stop-color="#C9DDF2"/></linearGradient></defs>
    <g class="sk-flows">
      <path d="${band(158, 34, 290, 34, 142.5)}" fill="#4C82D4" opacity=".55"/>
      <path d="${band(158, 182.5, 290, 176.5, 7.5)}" fill="#2FA36B" opacity=".7"/>
      <path d="${band(300, 34, 432, 22, 120)}" fill="url(#skEv)" opacity=".85"/>
      <path d="${band(300, 154, 432, 166, 30)}" fill="#9AA9C8" opacity=".7"/>
    </g>
    <rect x="150" y="34" width="8" height="142.5" rx="2" fill="#4C82D4"/><rect x="150" y="182.5" width="8" height="7.5" rx="2" fill="#2FA36B"/>
    <rect x="290" y="34" width="10" height="150" rx="2" fill="#14275E"/>
    <rect x="432" y="22" width="8" height="120" rx="2" fill="#4C82D4"/><rect x="432" y="166" width="8" height="30" rx="2" fill="#9AA9C8"/>
    <text x="295" y="24" class="sk-mid">Cooling tower</text>
    <text x="142" y="100" class="sk-l"><tspan class="sk-b">Drinking-quality</tspan><tspan x="142" dy="16">water, over 95%</tspan></text>
    <text x="142" y="190" class="sk-l">Recycled, under 5%</text>
    <text x="448" y="76" class="sk-r"><tspan class="sk-b">Evaporates,</tspan><tspan x="448" dy="16">gone: about 80%</tspan></text>
    <text x="448" y="178" class="sk-r">To the sewer:</text><text x="448" y="194" class="sk-r">about 20%</text>
  </svg>`;
}

/* ---------- line graph: Google's water use per year, in Olympic pools (2026 Environmental Report; 1 pool = 2,500 m³) ---------- */
export function line() {
  const pts = [[2021, 6900], [2022, 8400], [2023, 9600], [2024, 12300], [2025, 16500]];
  const X = i => 48 + i * 78, Y = v => 22 + 140 * (1 - v / 18000);
  const d = pts.map(([, v], i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v).toFixed(1)}`).join('');
  const grid = [0, 6000, 12000, 18000].map(g => `<line x1="48" x2="372" y1="${Y(g)}" y2="${Y(g)}" class="ln-grid"/><text x="40" y="${Y(g) + 4}" class="ln-ax">${g ? fmt(g) : '0'}</text>`).join('');
  return `<svg class="linechart" viewBox="0 0 390 196" role="img" aria-label="Google's water use rose from about 6,900 Olympic pools in 2021 to about 16,500 in 2025.">
    ${grid}
    <path d="${d}L${X(4)} ${Y(0)}L${X(0)} ${Y(0)}Z" class="ln-area"/>
    <path d="${d}" class="ln" pathLength="1"/>
    ${pts.map(([yr, v], i) => `<circle cx="${X(i)}" cy="${Y(v).toFixed(1)}" r="${i === 4 ? 6 : 4.5}" class="ln-pt ${i === 4 ? 'last' : ''}" style="--i:${i}"/><text x="${X(i)}" y="188" class="ln-yr">${yr}</text>`).join('')}
    <text x="${X(0)}" y="${Y(6900) - 12}" class="ln-val">6,900</text>
    <text x="${X(4) - 4}" y="${Y(16500) - 12}" class="ln-val end">16,500</text>
    <text x="${X(2)}" y="${Y(16500) + 4}" class="ln-note">×2.4 in 4 years</text>
  </svg>
  <div class="legend">Water Google used each year, in Olympic swimming pools</div>`;
}
