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
const orderPlace = order => objectFor(order)?.name ?? (order.method === 'pickup' ? 'Самовывоз' : order.address);
const orderChannel = order => order.channel === 'business' ? 'Закупка B2B' : 'Публичный каталог';
const links = [
  ['','Обзор','layout'], ['orders','Заказы','list'], ['objects','Объекты','pin'],
  ['calendar','Поставки','truck'], ['catalog','Материалы и цены','layers'], ['cart','Черновик закупки','cart']
];

export function businessShell(view, page, state) {
  return workspace(view, {
    mode: 'business', title: 'Кабинет B2B', page,
    links: links.map(([slug, ...rest]) => [slug, ...rest, slug === 'cart' ? state.carts.business.length : 0]),
    primary: link('business/catalog', 'Новая закупка', 'primary', 'plus'),
    secondary: '<a href="#/">Публичный сайт</a><a href="#/control">Система управления</a>'
  });
}

function businessList(orders, message = 'Заказы по заданным условиям не найдены.') {
  if (!orders.length) return empty(message);
  return `<ul class="order-register">${orders.map(order => `
    <li><a class="order-record" href="#/${detailPath(order)}">
      <span class="record-key"><strong class="mono">${safe(order.id)}</strong><small>${orderChannel(order)}</small></span>
      <span class="record-object"><strong>${safe(orderPlace(order))}</strong><small>${deliveryDate(order)} · ${order.method === 'pickup' ? 'Самовывоз' : 'Доставка'}</small></span>
      ${orderBadge(order)}
      <b class="record-total">${money(order.cost + order.freight)}</b>
      ${icon('arrow', 17)}
    </a></li>`).join('')}</ul>`;
}

function schedule(orders, limit = Infinity) {
  const planned = scheduledDeliveries(orders).slice(0, limit);
  return planned.length ? businessList(planned) : empty('Предстоящих поставок нет.');
}

function objectList(state) {
  const active = organizationOrders(state).filter(inProgress);
  return `<div class="work-object-grid">${sites.map(site => {
    const matches = active.filter(order => order.site === site.id);
    const next = scheduledDeliveries(matches)[0];
    return `<a class="panel work-object" href="#/business/objects?id=${encodeURIComponent(site.id)}">
      <span class="work-object-icon">${icon('pin', 19)}</span>
      <span><strong>${safe(site.name)}</strong><small>${safe(site.stage)}</small></span>
      <span class="work-object-meta">${matches.length} в работе${next ? ' · ' + date(next.date) : ''}</span>${icon('arrow', 17)}
    </a>`;
  }).join('')}</div>`;
}

export function businessOverview(state) {
  const orders = organizationOrders(state);
  const active = orders.filter(inProgress);
  const next = scheduledDeliveries(active);
  const draft = state.carts.business;
  const draftTotal = draft.reduce((sum,line) => sum + line.qty * priceFor(line.id,'business'),0);
  return `${heading('Закупки организации','Обзор закупок','')}
    <div class="business-summary">
      <a href="#/business/orders"><span>Активные заказы</span><strong>${active.length}</strong>${icon('list', 20)}</a>
      <a href="#/business/objects"><span>Объекты</span><strong>${sites.length}</strong>${icon('pin', 20)}</a>
      <a href="#/business/calendar"><span>Ближайшая поставка</span><strong>${next.length ? date(next[0].date) : 'Не запланирована'}</strong>${icon('truck', 20)}</a>
    </div>
    ${draft.length ? `<div class="panel work-draft"><div><h2>Черновик закупки</h2><p>${draft.length} поз. · ${money(draftTotal)}</p></div>${link('business/cart','Продолжить оформление','primary','arrow')}</div>` : ''}
    <div class="business-overview-grid">
      <section class="panel"><div class="panel-title"><h2>В работе</h2><a class="table-link" href="#/business/orders">Все заказы</a></div>
        ${businessList(active.slice(0,4),'Активных закупок пока нет. Новую закупку можно начать с подбора материалов.')}</section>
      <section class="panel"><div class="panel-title"><h2>Ближайшие поставки</h2><a class="table-link" href="#/business/calendar">График</a></div>${schedule(orders, 3)}</section>
    </div>
    <section class="work-section"><h2>Строительные объекты</h2>${objectList(state)}</section>`;
}

export function businessOrderResults(state, filters) {
  const query = filters.query.trim().toLowerCase();
  return businessList(state.orders.filter(order =>
    (!filters.channel || order.channel === filters.channel) && (!filters.status || order.status === filters.status) &&
    (!filters.site || order.site === filters.site) &&
    (!query || [order.id, orderPlace(order), order.address, ...order.lines.map(line => productById(line.id).name)]
      .join(' ').toLowerCase().includes(query))
  ));
}

export function businessOrders(state, order, filters, justCreated) {
  if (order) return businessOrderDetail(order, justCreated);
  return `${heading('Закупки организации','Заказы','')}
    <form class="filters work-filters" data-form="business-orders">
      ${searchField('query',filters.query,'Заказ, объект или материал')}
      ${label('Статус', `<select name="status" aria-label="Статус">${option('','Все статусы',filters.status)}${Object.entries(states).map(([key,name]) => option(key,name,filters.status)).join('')}</select>`)}
      ${label('Объект', `<select name="site" aria-label="Объект">${option('','Все объекты',filters.site)}${sites.map(site => option(site.id,site.name,filters.site)).join('')}</select>`)}
      ${label('Канал', `<select name="channel" aria-label="Канал">${option('','Все каналы',filters.channel)}${option('business','Кабинет B2B',filters.channel)}${option('commerce','Публичный каталог',filters.channel)}</select>`)}
    </form>
    <section class="panel" id="business-order-results" aria-live="polite">${businessOrderResults(state,filters)}</section>`;
}

function businessOrderDetail(order, justCreated) {
  return `<div class="work-back"><a href="#/business/orders">← К списку заказов</a></div>
    ${heading(orderChannel(order), justCreated && order.status === 'new' ? `Заказ ${safe(order.id)} оформлен` : `Заказ ${safe(order.id)}`, safe(orderPlace(order)))}
    <section class="panel detail order-state-panel"><div class="panel-title"><h2>Состояние заказа</h2>${orderBadge(order)}</div>
      ${orderProgress(order)}
      ${order.status === 'cancelled' ? '<p class="muted">Заказ отменён. Дальнейшие этапы не запланированы.</p>' : ''}</section>
    <div class="business-order-grid">
      <section class="panel"><div class="panel-title"><h2>Спецификация</h2>${btn(icon('export',17)+' Экспорт CSV','csv-order',`data-id="${safe(order.id)}"`)}</div>
        ${table(['Материал','Количество','Цена','Сумма'], order.lines.map(line => {
          const product = productById(line.id);
          return row([safe(product.name),number(line.qty) + ' ' + product.unit,money(line.price),money(line.price * line.qty)]);
        }), 'Спецификация заказа')}
        <div class="order-document-total"><span>Материалы ${money(order.cost)} · Доставка ${money(order.freight)}</span><strong>${money(order.cost + order.freight)}</strong></div>
      </section>
      <aside class="panel detail"><div class="panel-title"><h2>Получение</h2></div>
        <dl class="facts-list"><div><dt>Способ</dt><dd>${order.method === 'pickup' ? 'Самовывоз' : 'Доставка'}</dd></div>
        <div><dt>Дата</dt><dd>${deliveryDate(order)}</dd></div><div><dt>Масса</dt><dd>${number(order.kg)} кг</dd></div></dl>
        <p class="order-address">${safe(order.address)}</p>
        <h3>История статусов</h3><ol class="history">${[...order.history].reverse().map(event => `<li>${safe(event.label)}<small>${date(event.at)} · ${new Date(event.at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}</small></li>`).join('')}</ol>
        <div class="actions">${btn('Повторить закупку','repeat',`data-id="${safe(order.id)}"`,inProgress(order) ? 'secondary' : 'primary')}</div>
      </aside>
    </div>`;
}

export function objectsView(state, site) {
  if (!site) return `${heading('Снабжение','Строительные объекты','')}${objectList(state)}`;
  const orders = organizationOrders(state).filter(order => order.site === site.id);
  return `<div class="work-back"><a href="#/business/objects">← К списку объектов</a></div>
    ${heading('Строительный объект',safe(site.name),safe(site.stage + ' · ' + site.address))}
    <div class="business-overview-grid"><section class="panel"><div class="panel-title"><h2>Заказы объекта</h2>${link('business/catalog?site='+site.id,'Подобрать материалы','secondary')}</div>
      ${businessList(orders,'Заказов по объекту пока нет.')}</section>
      <section class="panel"><div class="panel-title"><h2>Ближайшие поставки</h2></div>${schedule(orders)}</section></div>`;
}

export function businessCatalog(state, siteId) {
  const cart = state.carts.business;
  const site = sites.find(item => item.id === siteId);
  return `${heading('Закупки организации','Материалы и цены',site ? safe(site.name) + ' · Демонстрационные цены B2B.' : 'Добавьте материалы в спецификацию по демонстрационным ценам B2B.')}
    <div class="business-catalog-grid">
      <section class="panel"><div class="panel-title"><h2>Номенклатура</h2></div>${table(['Товар','Цена B2B','Доступно','В спецификацию'],products.map(product => {
        const available = stock(state,product.id).available;
        const remaining = available - (cart.find(line => line.id === product.id)?.qty ?? 0);
        return row([
          `<b>${product.name}</b><br><span class="muted mono">${product.id}</span>`, `<strong>${money(priceFor(product.id,'business'))}</strong> / ${product.unit}`,
          `${number(available)} ${product.unit}`,
          `<form class="product-add" data-form="add" data-id="${product.id}"><input type="number" inputmode="numeric" aria-label="Количество ${product.name}" min="1" value="1" max="${Math.max(1,remaining)}" ${remaining <= 0 ? 'disabled' : ''} required><button class="btn secondary" ${remaining <= 0 ? 'disabled' : ''}>Добавить</button></form>`
        ]);
      }), 'Индивидуальные цены')}</section>
      <aside class="panel detail work-spec"><div class="panel-title"><h2>Черновик спецификации</h2></div>
        ${cart.length ? `<ul class="spec-lines">${cart.map(line => {
          const product = productById(line.id);
          return `<li><span>${product.name}<small>${number(line.qty)} ${product.unit}</small></span><b>${money(line.qty * priceFor(line.id,'business'))}</b></li>`;
        }).join('')}</ul><div class="spec-total">Материалы <strong>${money(cart.reduce((sum,line) => sum + line.qty * priceFor(line.id,'business'),0))}</strong></div>
        <div class="actions">${link('business/cart','К оформлению')}${btn(icon('export',17)+' Экспорт CSV','csv-cart')}</div>`
        : empty('Добавьте позиции из номенклатуры. Здесь появятся количество и сумма.')}</aside>
    </div>`;
}

export function businessCalendar(state) {
  const active = organizationOrders(state).filter(order => order.method === 'delivery' && inProgress(order))
    .sort((a,b) => a.date.localeCompare(b.date));
  const dates = [...new Set(active.map(order => order.date))];
  return `${heading('Закупки организации','График поставок','Активные заказы с доставкой, сгруппированные по согласованной дате.')}
    ${dates.length ? dates.map(day => `<section class="panel calendar-group"><div class="panel-title"><h2>${date(day)}</h2></div>${businessList(active.filter(order => order.date === day))}</section>`).join('') : `<section class="panel">${empty('Действующих поставок нет.')}</section>`}`;
}
