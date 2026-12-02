/* Jessi Sun's icon set (from just-one-question-icons.svg). Navy outline, pale-blue fill, red accent. */
const P = {
  lunch:       '<path d="M3 12h13c-.5 4-2.7 6-6.5 6S3.5 16 3 12Z M16 12l5-4" fill="#DFF4FF"/><path d="M7 11c0-4 6-4 6 0" stroke="#C83B2D"/>',
  text:        '<path d="M3 4h18v13H9l-5 4v-4H3z" fill="#DFF4FF"/><path d="M7 9h10m-10 4h6" stroke="#C83B2D"/>',
  image:       '<path d="M3 4h18v16H3z M5 17l5-6 4 4 2-2 3 4" fill="#DFF4FF"/><path d="M16 8h1" stroke="#C83B2D"/>',
  video:       '<path d="M3 9h18v11H3z M3 9l-.8-4 17.6-3.2.8 4Z M8 4l3 3 M14 3l3 3" fill="#DFF4FF"/><path d="M10 12l4 2-4 2z" stroke="#C83B2D"/>',
  search:      '<path d="M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z M15 15l6 6" fill="#DFF4FF"/><path d="M7 10q0-3 3-3" stroke="#C83B2D"/>',
  reasoning:   '<path d="M5 4h14v15H9l-4 3z" fill="#DFF4FF"/><path d="M8 14l3-6 4 5 2-4" stroke="#C83B2D"/>',
  electricity: '<path d="M4 3h16v17H4z M7 20v2m10-2v2" fill="#DFF4FF"/><path d="M13 6l-4 6h5l-3 5" stroke="#C83B2D"/>',
  water:       '<path d="M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13Z" fill="#DFF4FF"/><path d="M8 15q0 3 3 3" stroke="#C83B2D"/>',
  evaporation: '<path d="M3 20q3-2 6 0t6 0t6 0" fill="#DFF4FF"/><path d="M7 15c3-3-2-4 1-8m4 7c4-4-2-6 1-11m4 12c3-3-2-4 1-8" stroke="#C83B2D"/>',
  flight:      '<path d="M2 12l7-2 6-7 2 1-3 7 6 1 2 2-9 1-4 6-2-1 2-6-6 1z" fill="#DFF4FF"/><path d="M14 12h3" stroke="#C83B2D"/>',
  household:   '<path d="M2 11l10-8 10 8 M5 10v11h14V10" fill="#DFF4FF"/><path d="M10 20v-6h4v6" stroke="#C83B2D"/>',
  turbine:     '<path d="M2 20h20 M3 17V9h11q6 0 7 4-1 4-7 4Z M7 17v3m10-3v3" fill="#DFF4FF"/><path d="M6 12h4m-4 2h3m7-2 2 1-2 1" stroke="#C83B2D"/>',
  drought:     '<path d="M2 16h20 M3 20h5l3-4m0 4 3 2m4-6-2 3 3 2" fill="#DFF4FF"/><path d="M7 13a5 5 0 0 1 10 0 M12 3v2m7 1-2 2M5 6l2 2" stroke="#C83B2D"/>',
  land:        '<path d="M2 16l8-10 5 6 3-3 4 7z M2 20h20" fill="#DFF4FF"/><path d="M7 10l3 1 2-2" stroke="#C83B2D"/>',
  tax:         '<path d="M5 3h14v18l-3-2-4 2-4-2-3 2z" fill="#DFF4FF"/><path d="M9 15l6-7m-6 1h.1m5.9 5h.1" stroke="#C83B2D"/>',
};
export const ic = name => `<svg class="ji" viewBox="0 0 24 24" fill="none" stroke="#14275E" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`;
/* fill every <i data-ic="name"> placeholder in the page */
export function fillIcons(root = document) { root.querySelectorAll('[data-ic]').forEach(el => { el.innerHTML = ic(el.dataset.ic); }); }
