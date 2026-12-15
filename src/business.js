import { productById, products, sites } from './data.ts';
import { priceFor, stock } from './domain.ts';
import { orderBadge } from './control.js';
import { btn, date, demo, empty, heading, icon, link, logo, money, number, row, safe, table } from './ui.js';

const links = [['','Обзор'],['objects','Объекты'],['orders','Заказы'],['catalog','Цены и спецификация'],['calendar','График поставок'],['cart','Новая закупка']];
export function businessShell(view, page, state) {
  return `<div class="business"><header class="business-nav"><div class="wide">${logo('ПРОМРЕЗЕРВ','КАБИНЕТ ОРГАНИЗАЦИИ')}<nav aria-label="Переключение интерфейсов"><a href="#/">Магазин</a><a href="#/control">Система управления</a></nav></div></header>
  <div class="wide business-body"><nav class="tabs" aria-label="Кабинет B2B">${links.map(([slug,name]) => `<a href="#/business${slug ? '/'+slug : ''}" ${page === slug ? 'aria-current="page"' : ''}>${name}${slug === 'cart' && state.carts.business.length ? `<span>${state.carts.business.length}</span>` : ''}</a>`).join('')}</nav><main id="content" class="section" tabindex="-1">${view}</main></div></div>`;
}
function businessTable(orders) {
  return orders.length ? table(['Заказ','Объект / получение','Дата','Статус','Сумма','Действие'],orders.map(order => row([
    `<a class="table-link mono" href="#/business/orders?id=${encodeURIComponent(order.id)}">${safe(order.id)}</a>`,
    safe(sites.find(site => site.id === order.site)?.name ?? (order.method === 'pickup' ? 'Самовывоз' : order.address)),
    date(order.date), orderBadge(order), money(order.cost + order.freight),
    btn('Повторить','repeat',`data-id="${safe(order.id)}"`,'secondary')
  ])),'История заказов') : empty('Заказов пока нет.');
}
export function businessOverview(state) {
  const active = state.orders.filter(order => !['cancelled','complete'].includes(order.status));
  const nearest = active.filter(order => order.method === 'delivery').sort((a,b) => a.date.localeCompare(b.date))[0];
  return `${heading('Кабинет B2B','Закупки организации','Объекты, сметы и заказы в одном рабочем пространстве.',demo)}
    <div class="business-kpis"><div class="panel"><span>Объекты строительства</span><strong>${sites.length}</strong>${link('business/objects','Все объекты','secondary')}</div>
    <div class="panel"><span>Активные заказы</span><strong>${active.length}</strong>${link('business/orders','История заказов','secondary')}</div>
    <div class="panel"><span>Ближайшая поставка</span><strong>${nearest ? date(nearest.date) : '—'}</strong>${link('business/calendar','График поставок','secondary')}</div></div>
    <div class="panel section-gap"><div class="panel-title"><h2>Последние заказы</h2>${link('business/catalog','Собрать закупку')}</div>${businessTable(state.orders.slice(0,5))}</div>`;
}
export function businessOrders(state, order) {
  return `${heading('История операций','Заказы организации','Статус обновляется при действиях склада и диспетчера.',demo)}
    <div class="${order ? 'context-grid' : ''}"><section class="panel">${businessTable(state.orders)}</section>
    ${order ? `<aside class="panel detail"><div class="panel-title"><div><p class="eyebrow">Заказ</p><h2>${safe(order.id)}</h2></div><a href="#/business/orders" aria-label="Закрыть карточку">${icon('close')}</a></div>
      ${orderBadge(order)}<p>${safe(order.address)} · ${date(order.date)}</p><h3>Спецификация</h3>${order.lines.map(line => `<div class="detail-line"><span>${productById(line.id).name}</span><b>${number(line.qty)} ${productById(line.id).unit}</b></div>`).join('')}
      <p class="total">Итого ${money(order.cost + order.freight)}</p>${btn(icon('export',17)+' Экспорт CSV','csv-order',`data-id="${safe(order.id)}"`)}
      <h3>История статусов</h3><ol class="history">${[...order.history].reverse().map(event => `<li>${safe(event.label)}<small>${date(event.at)}</small></li>`).join('')}</ol></aside>` : ''}</div>`;
}
export function objectsView(state, site) {
  const list = `<div class="feature-grid">${sites.map(item => `<a class="panel object-card" href="#/business/objects?id=${item.id}">${icon('pin',22)}<h2>${item.name}</h2><p>${item.stage}</p><small>${item.address}</small></a>`).join('')}</div>`;
  return `${heading('Снабжение по объектам',site ? site.name : 'Строительные объекты',site ? site.stage + ' · ' + site.address : 'Выберите объект и подготовьте новую спецификацию.',demo)}
    ${site ? `<div class="panel"><div class="panel-title"><h2>Заказы объекта</h2>${link('business/catalog?site='+site.id,'Подобрать материалы')}</div>${businessTable(state.orders.filter(order => order.site === site.id))}</div>` : list}`;
}
export function businessCatalog(state, siteId) {
  const cart = state.carts.business;
  const site = sites.find(item => item.id === siteId);
  return `${heading('Материалы для организации','Цены и спецификация',site ? site.name + ' · Предварительная смета с условной скидкой 6%.' : 'Условная скидка 6%. Добавьте позиции в предварительную смету.',demo)}
    <section class="panel">${table(['Товар','Базовая цена','Цена B2B','Доступно','В спецификацию'],products.map(product => {
      const available = stock(state,product.id).available;
      return row([
        `<b>${product.name}</b><br><span class="muted mono">${product.id}</span>`,money(product.price) + ' / ' + product.unit,
        `<strong>${money(priceFor(product.id,'business'))}</strong> / ${product.unit}`,`${number(available)} ${product.unit}`,
        `<form class="product-add" data-form="add" data-id="${product.id}"><input type="number" aria-label="Количество ${product.name}" min="1" value="1" max="${Math.max(1,available - (cart.find(line => line.id === product.id)?.qty ?? 0))}" required><button class="btn secondary">Добавить</button></form>`
      ]);
    }), 'Индивидуальные цены')}</section>
    <section class="panel section-gap"><div class="panel-title"><div><h2>Предварительная смета</h2><p>${cart.length} поз. · ${money(cart.reduce((sum,line) => sum + line.qty * priceFor(line.id,'business'),0))}</p></div><div class="actions">${cart.length ? btn(icon('export',17)+' Экспорт CSV','csv-cart') : ''}${link('business/cart','К оформлению',cart.length ? 'primary' : 'secondary')}</div></div>
    ${cart.length ? table(['Материал','Количество','Стоимость'],cart.map(line => row([productById(line.id).name,`${number(line.qty)} ${productById(line.id).unit}`,money(line.qty * priceFor(line.id,'business'))])),'Смета') : empty('Добавьте материалы для расчёта сметы.')}</section>`;
}
export function businessCalendar(state) {
  const active = state.orders.filter(order => order.method === 'delivery' && !['cancelled','complete'].includes(order.status));
  const dates = [...new Set(active.map(order => order.date))].sort();
  return `${heading('Даты доставки','График поставок','План по действующим демонстрационным заказам.',demo)}
    ${dates.length ? dates.map(day => `<section class="panel section-gap"><div class="panel-title"><h2>${date(day)}</h2></div>${businessTable(active.filter(order => order.date === day))}</section>`).join('') : `<section class="panel">${empty('Предстоящих поставок нет.')}</section>`}`;
}
