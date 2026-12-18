import { t, locale, language, moneyUnits } from './locale.ts';
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
const rubles = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
export const money = value => language === 'en' ? dollars.format(moneyUnits(value)) : rubles.format(value) + ' ₽';
export const number = (value, max = 1) => new Intl.NumberFormat(locale, { maximumFractionDigits: max }).format(value);
export const date = value => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(new Date(value.slice(0, 10) + 'T12:00:00'));
export const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const icons = {
  play: '<path fill="currentColor" stroke="none" d="M8 5.5v13l10-6.5z"/>',
  pause: '<path fill="currentColor" stroke="none" d="M7 5h3v14H7zm7 0h3v14h-3z"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4V7zm0 0l9 4 9-4m-9 4v10m-5-16l10 4"/>',
  cart: '<path d="M3 4h3l2 11h11l2-8H7"/><circle cx="9" cy="19" r="1"/><circle cx="18" cy="19" r="1"/>',
  truck: '<path d="M2 5h13v13H2zm13 5h4l3 4v4h-7"/><circle cx="6" cy="18" r="2" fill="currentColor"/><circle cx="18" cy="18" r="2" fill="currentColor"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M10 3v18m0-10h11"/>',
  calc: '<rect x="5" y="2" width="14" height="20" rx="1"/><path d="M8 6h8m-8 5h2m4 0h2m-8 4h2m4 0h2m-8 4h2m4 0h2"/>',
  pin: '<path d="M19 9c0 5-7 11-7 11S5 14 5 9a7 7 0 1114 0Z"/><circle cx="12" cy="9" r="2"/>',
  layers: '<path d="M2 9l10-6 10 6-10 6-10-6zm0 5l10 6 10-6"/>',
  chart: '<path d="M3 3v18h18M8 16v-4m5 4V8m5 8V5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h1m-1 6h1m-1 6h1"/>',
  arrow: '<path d="M5 12h14m-6-6l6 6-6 6"/>',
  down: '<path d="M12 4v15m-5-5l5 5 5-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  export: '<path d="M12 3v12m-5-5l5 5 5-5M4 16v5h16v-5"/>'
};
export const icon = (id, size = 20) => `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[id] ?? ''}</svg>`;
export const logo = (text = t("PROMRESERVE", "ПРОМРЕЗЕРВ"), subtitle = '') => `<a class="brand" href="#/"><img src="/assets/mark.svg" alt="" width="37" height="37"><span>${text}${subtitle ? `<small>${subtitle}</small>` : ''}</span></a>`;
export const link = (href, label, style = 'primary', glyph = '') => `<a class="btn ${style}" href="#/${href}">${glyph ? icon(glyph, 18) : ''}${label}</a>`;
export const btn = (label, action, attrs = '', style = 'secondary') => `<button type="button" class="btn ${style}" data-action="${action}" ${attrs}>${label}</button>`;
export const option = (val, label, selected) => `<option value="${safe(val)}"${val === selected ? ' selected' : ''}>${safe(label)}</option>`;
export const label = (title, control) => `<label class="field"><span>${title}</span>${control}</label>`;
export const demo = `<span class="demo"><i></i>${t(" Demo data", " Демонстрационные данные")}</span>`;
export const empty = text => `<div class="empty">${icon('box', 28)}<p>${text}</p></div>`;
export const heading = (eyebrow, title, lead = '', extra = '') => `<header class="pagehead"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1>${lead ? `<p>${lead}</p>` : ''}</div>${extra}</header>`;
export const badge = (text, tone = '') => `<span class="badge ${tone}"><i></i>${safe(text)}</span>`;
export const table = (heads, rows, caption) => `<div class="table-wrap" role="region" aria-label="${caption}" tabindex="0"><table><thead><tr>${heads.map(head => `<th scope="col">${head}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
export const row = cells => `<tr>${cells.map(cell => `<td>${cell}</td>`).join('')}</tr>`;
export const searchField = (id, value, placeholder) => `<label class="search">${icon('search', 17)}<input name="${id}" aria-label="${placeholder}" placeholder="${placeholder}" value="${safe(value)}"></label>`;
