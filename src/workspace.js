import { t, languagePicker } from './locale.ts';
import { localDate } from './data.ts';
import { states } from './domain.ts';
import { date, demo, icon, safe } from './ui.js';

const deliveryStages = [
  ['new',t("Placed", "Оформлен")], ['reserved',t("Confirmed", "Подтверждён")], ['picking',t("Picking", "Комплектация")],
  ['ready',t("Ready to dispatch", "Готов к отгрузке")], ['transit',t("En route", "В пути")], ['complete',t("Delivered", "Доставлен")]
];

export function orderProgress(order) {
  const stages = order.method === 'pickup'
    ? [...deliveryStages.slice(0, 4), ['complete',t("Collected", "Выдан")]]
    : deliveryStages;
  const reached = order.status === 'cancelled'
    ? ['new', ...Object.keys(states).filter(status => order.history.some(event => event.label === states[status]))]
    : stages.slice(0, stages.findIndex(([status]) => status === order.status) + 1).map(([status]) => status);
  return `<ol class="order-progress" aria-label="${t("Order milestones", "Этапы заказа")}">
    ${stages.map(([status, label]) => {
      const current = order.status === status;
      const done = reached.includes(status);
      return `<li class="${current ? 'current' : done ? 'done' : ''}" ${current ? 'aria-current="step"' : ''}>
        <span class="stage-point" aria-hidden="true">${done && !current ? icon('check', 11) : ''}</span>
        <span>${label}${done && !current ? t("<span class=\"sr-work\"> — complete</span>", "<span class=\"sr-work\"> — пройден</span>") : ''}</span>
      </li>`;
    }).join('')}
  </ol>`;
}

export function workspace(view, { mode, title, page, links, primary = '', secondary = '' }) {
  const linkTo = slug => mode + (slug ? '/' + slug : '');
  const current = links.find(([slug]) => slug === page)?.[1] ?? title;
  const brand = `<a class="work-brand" href="#/${mode}">
    <img src="/assets/mark-ochre.svg" alt="" width="38" height="38"><span><strong>${t("PROMRESERVE", "Промрезерв")}</strong><small>${title}</small></span>
  </a>`;
  return `<div class="workspace work-suite ${mode}">
    <aside class="workspace-sidebar" id="workspace-menu">
      <div class="workspace-brand">${brand}</div>
      <nav aria-label="${title}">${links.map(([slug, label, glyph, count]) =>
        `<a href="#/${linkTo(slug)}" ${slug === page ? 'aria-current="page"' : ''}>${icon(glyph, 17)}<span>${label}</span>${count ? `<b class="work-count">${count}</b>` : ''}</a>`).join('')}</nav>
      <div class="sidebar-bottom">${secondary}</div>
    </aside>
    <div class="workspace-main">
      <header class="workspace-top">
        <div class="work-location"><button type="button" class="work-menu" aria-label="${t("Section menu", "Меню разделов")}" aria-controls="workspace-menu" aria-expanded="false">${icon('list', 20)}</button><span><small>${title}</small><b>${current}</b></span></div>
        <div class="work-top-actions">${languagePicker}${demo}${primary}</div>
      </header>
      <main id="content" class="workspace-content" tabindex="-1">${view}</main>
    </div>
  </div>`;
}

export function connectWorkspace() {
  const root = document.querySelector('.work-suite');
  if (!root) return () => {};
  const events = new AbortController();
  const { signal } = events;
  const button = root.querySelector('.work-menu');
  const menu = root.querySelector('#workspace-menu');
  const setOpen = value => {
    root.classList.toggle('work-menu-open', value);
    button.setAttribute('aria-expanded', String(value));
  };
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    setOpen(open);
    if (open) (menu.querySelector('[aria-current="page"]') ?? menu.querySelector('nav a')).focus();
  }, { signal });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && !button.contains(event.target)) setOpen(false);
  }, { signal });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && root.classList.contains('work-menu-open')) {
      setOpen(false);
      button.focus();
    }
  }, { signal });
  menu.addEventListener('click', event => {
    if (event.target.closest('a') && root.classList.contains('work-menu-open')) {
      setOpen(false);
      button.focus();
    }
  }, { signal });
  return () => events.abort();
}

export function deliveryDate(order) {
  return `<time datetime="${safe(order.date)}">${date(order.date)}</time>`;
}

export function scheduledDeliveries(orders) {
  const today = localDate();
  const delivery = order => order.method === 'delivery' && !['complete','cancelled'].includes(order.status);
  return orders.filter(order => delivery(order) && order.date >= today).sort((a,b) => a.date.localeCompare(b.date));
}
