import { t, displayRef, displayAddress, displayLog, locale } from './locale.ts';
import { productById, products, sites } from './data.ts';
import { priceFor, states, stock } from './domain.ts';
import { orderBadge } from './control.js';
import { deliveryDate, orderProgress, scheduledDeliveries, workspace } from './workspace.js';
import { btn, date, empty, heading, icon, label, link, money, number, option, row, safe, searchField, table } from './ui.js';

const ordersPath = 'business/orders';
const detailPath = order => ordersPath + '?id=' + encodeURIComponent(order.id);
const organizationOrders = state => state.orders.filter(order => order.channel === 'business');
const inProgress = order => !['cancelled','complete'].includes(order.status);
const objectFor = order => sites.find(site => site.id === order.site);
const orderPlace = order => objectFor(order)?.name ?? (order.method === 'pickup' ? t("Pickup", "Самовывоз") : displayAddress(order.address));
const orderChannel = order => order.channel === 'business' ? t("B2B purchasing", "Закупка B2B") : t("Public catalog", "Публичный каталог");
const links = [
  ['',t("Overview", "Обзор"),'layout'], ['orders',t("Orders", "Заказы"),'list'], ['objects',t("Job sites", "Объекты"),'pin'],
  ['calendar',t("Deliveries", "Поставки"),'truck'], ['catalog',t("Materials and pricing", "Материалы и цены"),'layers'], ['cart',t("Purchase draft", "Черновик закупки"),'cart']
];

export function businessShell(view, page, state) {
  return workspace(view, {
    mode: 'business', title: t("B2B portal", "Кабинет B2B"), page,
    links: links.map(([slug, ...rest]) => [slug, ...rest, slug === 'cart' ? state.carts.business.length : 0]),
    primary: link('business/catalog', t("New purchase", "Новая закупка"), 'primary', 'plus'),
    secondary: t("<a href=\"#/\">Public site</a><a href=\"#/control\">Operations console</a>", "<a href=\"#/\">Публичный сайт</a><a href=\"#/control\">Система управления</a>")
  });
}

function businessList(orders, message = t("No orders match these filters.", "Заказы по заданным условиям не найдены.")) {
  if (!orders.length) return empty(message);
  return `<ul class="order-register">${orders.map(order => `
    <li><a class="order-record" href="#/${detailPath(order)}">
      <span class="record-key"><strong class="mono">${safe(displayRef(order.id))}</strong><small>${orderChannel(order)}</small></span>
      <span class="record-object"><strong>${safe(orderPlace(order))}</strong><small>${deliveryDate(order)} · ${order.method === 'pickup' ? t("Pickup", "Самовывоз") : t("Delivery", "Доставка")}</small></span>
      ${orderBadge(order)}
      <b class="record-total">${money(order.cost + order.freight)}</b>
      ${icon('arrow', 17)}
    </a></li>`).join('')}</ul>`;
}

function schedule(orders, limit = Infinity) {
  const planned = scheduledDeliveries(orders).slice(0, limit);
  return planned.length ? businessList(planned) : empty(t("No upcoming deliveries.", "Предстоящих поставок нет."));
}

function objectList(state) {
  const active = organizationOrders(state).filter(inProgress);
  return `<div class="work-object-grid">${sites.map(site => {
    const matches = active.filter(order => order.site === site.id);
    const next = scheduledDeliveries(matches)[0];
    return `<a class="panel work-object" href="#/business/objects?id=${encodeURIComponent(site.id)}">
      <span class="work-object-icon">${icon('pin', 19)}</span>
      <span><strong>${safe(site.name)}</strong><small>${safe(site.stage)}</small></span>
      <span class="work-object-meta">${matches.length}${t(" active", " в работе")}${next ? ' · ' + date(next.date) : ''}</span>${icon('arrow', 17)}
    </a>`;
  }).join('')}</div>`;
}

export function businessOverview(state) {
  const orders = organizationOrders(state);
  const active = orders.filter(inProgress);
  const next = scheduledDeliveries(active);
  const draft = state.carts.business;
  const draftTotal = draft.reduce((sum,line) => sum + line.qty * priceFor(line.id,'business'),0);
  return `${heading(t("Company purchases", "Закупки организации"),t("Purchasing overview", "Обзор закупок"),'')}
    <div class="business-summary">
      <a href="#/business/orders"><span>${t("Active orders", "Активные заказы")}</span><strong>${active.length}</strong>${icon('list', 20)}</a>
      <a href="#/business/objects"><span>${t("Job sites", "Объекты")}</span><strong>${sites.length}</strong>${icon('pin', 20)}</a>
      <a href="#/business/calendar"><span>${t("Next delivery", "Ближайшая поставка")}</span><strong>${next.length ? date(next[0].date) : t("Unscheduled", "Не запланирована")}</strong>${icon('truck', 20)}</a>
    </div>
    ${draft.length ? `<div class="panel work-draft"><div><h2>${t("Purchase draft", "Черновик закупки")}</h2><p>${draft.length}${t(" items · ", " поз. · ")}${money(draftTotal)}</p></div>${link('business/cart',t("Continue to checkout", "Продолжить оформление"),'primary','arrow')}</div>` : ''}
    <div class="business-overview-grid">
      <section class="panel"><div class="panel-title"><h2>${t("In progress", "В работе")}</h2><a class="table-link" href="#/business/orders">${t("All orders", "Все заказы")}</a></div>
        ${businessList(active.slice(0,4),t("No active purchases. Browse the catalog to start one.", "Активных закупок пока нет. Новую закупку можно начать с подбора материалов."))}</section>
      <section class="panel"><div class="panel-title"><h2>${t("Upcoming deliveries", "Ближайшие поставки")}</h2><a class="table-link" href="#/business/calendar">${t("Schedule", "График")}</a></div>${schedule(orders, 3)}</section>
    </div>
    <section class="work-section"><h2>${t("Construction job sites", "Строительные объекты")}</h2>${objectList(state)}</section>`;
}

export function businessOrderResults(state, filters) {
  const query = filters.query.trim().toLowerCase();
  return businessList(state.orders.filter(order =>
    (!filters.channel || order.channel === filters.channel) && (!filters.status || order.status === filters.status) &&
    (!filters.site || order.site === filters.site) &&
    (!query || [order.id, displayRef(order.id), orderPlace(order), displayAddress(order.address), ...order.lines.map(line => productById(line.id).name)]
      .join(' ').toLowerCase().includes(query))
  ));
}

export function businessOrders(state, order, filters, justCreated) {
  if (order) return businessOrderDetail(order, justCreated);
  return `${heading(t("Company purchases", "Закупки организации"),t("Orders", "Заказы"),'')}
    <form class="filters work-filters" data-form="business-orders">
      ${searchField('query',filters.query,t("Order, site, or material", "Заказ, объект или материал"))}
      ${label(t("Status", "Статус"), `<select name="status" aria-label="${t("Status", "Статус")}">${option('',t("All statuses", "Все статусы"),filters.status)}${Object.entries(states).map(([key,name]) => option(key,name,filters.status)).join('')}</select>`)}
      ${label(t("Job site", "Объект"), `<select name="site" aria-label="${t("Job site", "Объект")}">${option('',t("All sites", "Все объекты"),filters.site)}${sites.map(site => option(site.id,site.name,filters.site)).join('')}</select>`)}
      ${label(t("Channel", "Канал"), `<select name="channel" aria-label="${t("Channel", "Канал")}">${option('',t("All channels", "Все каналы"),filters.channel)}${option('business',t("B2B portal", "Кабинет B2B"),filters.channel)}${option('commerce',t("Public catalog", "Публичный каталог"),filters.channel)}</select>`)}
    </form>
    <section class="panel" id="business-order-results" aria-live="polite">${businessOrderResults(state,filters)}</section>`;
}

function businessOrderDetail(order, justCreated) {
  return `<div class="work-back"><a href="#/business/orders">${t("← Back to orders", "← К списку заказов")}</a></div>
    ${heading(orderChannel(order), justCreated && order.status === 'new' ? `${t("Order ", "Заказ ")}${safe(displayRef(order.id))}${t(" placed", " оформлен")}` : `${t("Order ", "Заказ ")}${safe(displayRef(order.id))}`, safe(orderPlace(order)))}
    <section class="panel detail order-state-panel"><div class="panel-title"><h2>${t("Order status", "Состояние заказа")}</h2>${orderBadge(order)}</div>
      ${orderProgress(order)}
      ${order.status === 'cancelled' ? t("<p class=\"muted\">This order was canceled. No further steps are scheduled.</p>", "<p class=\"muted\">Заказ отменён. Дальнейшие этапы не запланированы.</p>") : ''}</section>
    <div class="business-order-grid">
      <section class="panel"><div class="panel-title"><h2>${t("Specification", "Спецификация")}</h2>${btn(icon('export',17)+t(" Export CSV", " Экспорт CSV"),'csv-order',`data-id="${safe(order.id)}"`)}</div>
        ${table([t("Material", "Материал"),t("Quantity", "Количество"),t("Unit price", "Цена"),t("Amount", "Сумма")], order.lines.map(line => {
          const product = productById(line.id);
          return row([safe(product.name),number(line.qty) + ' ' + product.unit,money(line.price),money(line.price * line.qty)]);
        }), t("Order specification", "Спецификация заказа"))}
        <div class="order-document-total"><span>${t("Materials ", "Материалы ")}${money(order.cost)}${t(" · Delivery ", " · Доставка ")}${money(order.freight)}</span><strong>${money(order.cost + order.freight)}</strong></div>
      </section>
      <aside class="panel detail"><div class="panel-title"><h2>${t("Fulfillment", "Получение")}</h2></div>
        <dl class="facts-list"><div><dt>${t("Method", "Способ")}</dt><dd>${order.method === 'pickup' ? t("Pickup", "Самовывоз") : t("Delivery", "Доставка")}</dd></div>
        <div><dt>${t("Date", "Дата")}</dt><dd>${deliveryDate(order)}</dd></div><div><dt>${t("Weight", "Масса")}</dt><dd>${number(order.kg)}${t(" kg", " кг")}</dd></div></dl>
        <p class="order-address">${safe(displayAddress(order.address))}</p>
        <h3>${t("Status history", "История статусов")}</h3><ol class="history">${[...order.history].reverse().map(event => `<li>${safe(displayLog(event.label))}<small>${date(event.at)} · ${new Date(event.at).toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit'})}</small></li>`).join('')}</ol>
        <div class="actions">${btn(t("Reorder", "Повторить закупку"),'repeat',`data-id="${safe(order.id)}"`,inProgress(order) ? 'secondary' : 'primary')}</div>
      </aside>
    </div>`;
}

export function objectsView(state, site) {
  if (!site) return `${heading(t("Procurement", "Снабжение"),t("Construction job sites", "Строительные объекты"),'')}${objectList(state)}`;
  const orders = organizationOrders(state).filter(order => order.site === site.id);
  return `<div class="work-back"><a href="#/business/objects">${t("← Back to job sites", "← К списку объектов")}</a></div>
    ${heading(t("Construction site", "Строительный объект"),safe(site.name),safe(site.stage + ' · ' + site.address))}
    <div class="business-overview-grid"><section class="panel"><div class="panel-title"><h2>${t("Site orders", "Заказы объекта")}</h2>${link('business/catalog?site='+site.id,t("Browse materials", "Подобрать материалы"),'secondary')}</div>
      ${businessList(orders,t("No orders for this site yet.", "Заказов по объекту пока нет."))}</section>
      <section class="panel"><div class="panel-title"><h2>${t("Upcoming deliveries", "Ближайшие поставки")}</h2></div>${schedule(orders)}</section></div>`;
}

export function businessCatalog(state, siteId) {
  const cart = state.carts.business;
  const site = sites.find(item => item.id === siteId);
  return `${heading(t("Company purchases", "Закупки организации"),t("Materials and pricing", "Материалы и цены"),site ? safe(site.name) + t(" · Sample B2B pricing.", " · Демонстрационные цены B2B.") : t("Build a material specification using sample B2B prices.", "Добавьте материалы в спецификацию по демонстрационным ценам B2B."))}
    <div class="business-catalog-grid">
      <section class="panel"><div class="panel-title"><h2>${t("Product catalog", "Номенклатура")}</h2></div>${table([t("Product", "Товар"),t("B2B price", "Цена B2B"),t("Available", "Доступно"),t("Add to specification", "В спецификацию")],products.map(product => {
        const available = stock(state,product.id).available;
        const remaining = available - (cart.find(line => line.id === product.id)?.qty ?? 0);
        return row([
          `<b>${product.name}</b><br><span class="muted mono">${product.id}</span>`, `<strong>${money(priceFor(product.id,'business'))}</strong> / ${product.unit}`,
          `${number(available)} ${product.unit}`,
          `<form class="product-add" data-form="add" data-id="${product.id}"><${t("input type=\"number\" inputmode=\"numeric\" aria-label=\"Quantity ", "input type=\"number\" inputmode=\"numeric\" aria-label=\"Количество ")}${product.name}" min="1" value="1" max="${Math.max(1,remaining)}" ${remaining <= 0 ? 'disabled' : ''} required><button class="btn secondary" ${remaining <= 0 ? 'disabled' : ''}${t(">Add", ">Добавить")}</button></form>`
        ]);
      }), t("Account pricing", "Индивидуальные цены"))}</section>
      <aside class="panel detail work-spec"><div class="panel-title"><h2>${t("Draft specification", "Черновик спецификации")}</h2></div>
        ${cart.length ? `<ul class="spec-lines">${cart.map(line => {
          const product = productById(line.id);
          return `<li><span>${product.name}<small>${number(line.qty)} ${product.unit}</small></span><b>${money(line.qty * priceFor(line.id,'business'))}</b></li>`;
        }).join('')}</ul><div class="spec-total">${t("Materials ", "Материалы ")}<strong>${money(cart.reduce((sum,line) => sum + line.qty * priceFor(line.id,'business'),0))}</strong></div>
        <div class="actions">${link('business/cart',t("Checkout", "К оформлению"))}${btn(icon('export',17)+t(" Export CSV", " Экспорт CSV"),'csv-cart')}</div>`
        : empty(t("Add catalog items to see quantities and totals here.", "Добавьте позиции из номенклатуры. Здесь появятся количество и сумма."))}</aside>
    </div>`;
}

export function businessCalendar(state) {
  const active = organizationOrders(state).filter(order => order.method === 'delivery' && inProgress(order))
    .sort((a,b) => a.date.localeCompare(b.date));
  const dates = [...new Set(active.map(order => order.date))];
  return `${heading(t("Company purchases", "Закупки организации"),t("Delivery schedule", "График поставок"),t("Active delivery orders grouped by scheduled date.", "Активные заказы с доставкой, сгруппированные по согласованной дате."))}
    ${dates.length ? dates.map(day => `<section class="panel calendar-group"><div class="panel-title"><h2>${date(day)}</h2></div>${businessList(active.filter(order => order.date === day))}</section>`).join('') : `<section class="panel">${empty(t("No active deliveries.", "Действующих поставок нет."))}</section>`}`;
}
