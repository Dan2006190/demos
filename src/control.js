import { cells, fleet, localDate, productById, products, sites, zoneCapacity, zones } from './data.ts';
import { metrics, positionStock, states, stock, truckBusy } from './domain.ts';
import { badge, btn, date, demo, empty, heading, icon, label, link, logo, money, number, option, row, safe, searchField, table } from './ui.js';

export const orderBadge = order => badge(states[order.status], {
  new: 'info', reserved: 'warn', picking: 'warn', ready: 'good', transit: 'info', complete: 'good', cancelled: 'bad'
}[order.status]);
const orderSite = order => sites.find(site => site.id === order.site)?.name ?? (order.channel === 'commerce' ? 'Публичный магазин' : 'Кабинет B2B');
export const controlPages = [
  ['','Обзор','layout'], ['orders','Заказы','list'], ['stock','Товары и остатки','box'],
  ['warehouse','Склад','layers'], ['purchases','Закупки','cart'], ['logistics','Логистика','truck'], ['analytics','Аналитика','chart']
];
const hrefControl = slug => 'control' + (slug ? '/' + slug : '');
export function controlShell(view, page) {
  return `<div class="workspace control">
    <aside class="workspace-sidebar"><div class="workspace-brand">${logo('ПРОМРЕЗЕРВ','СИСТЕМА УПРАВЛЕНИЯ')}</div>
    <p class="side-label">Рабочее пространство</p>
    <nav aria-label="Разделы управления">${controlPages.map(([slug, name, glyph]) => `<a href="#/${hrefControl(slug)}" ${page === slug ? 'aria-current="page"' : ''}>${icon(glyph, 18)}${name}</a>`).join('')}</nav>
    <div class="sidebar-bottom"><a href="#/business">Кабинет B2B</a><a href="#/">Публичный магазин</a>${btn('Сбросить демонстрацию','reset','','subtle')}</div></aside>
    <div class="workspace-main"><div class="workspace-top"><span><span class="top-breadcrumb">Промрезерв</span> <b>${controlPages.find(item => item[0] === page)?.[1] ?? ''}</b></span>${demo}</div>
    <main id="content" class="workspace-content" tabindex="-1">${view}</main></div>
  </div>`;
}
const kpi = (title, value, note, glyph) => `<article class="kpi"><div>${title}${icon(glyph,18)}</div><strong>${value}</strong><span>${note}</span></article>`;
function chart(m) {
  const values = Array.from({ length: 10 }, (_, index) => {
    const start = localDate(-29 + index * 3);
    const end = localDate(-26 + index * 3);
    return { day: start, sum: m.orders.filter(order => order.created.slice(0, 10) >= start && order.created.slice(0, 10) < end)
      .reduce((acc, order) => acc + order.cost, 0) };
  });
  const max = Math.max(1000, ...values.map(value => value.sum));
  const top = Math.ceil(max / 10000) * 10000;
  return `<div class="chart" role="img" aria-label="Стоимость заказов по трёхдневным интервалам за 30 дней. ${values.map(v => date(v.day) + ' — ' + money(v.sum)).join('; ')}">
    <div class="chart-y"><span>${number(top / 1000, 0)} тыс.</span><span>${number(top / 2000, 0)} тыс.</span><span>0</span></div>
    <div class="chart-data"><div class="bars">${values.map(v => `<div class="bar-item"><div class="bar" title="${date(v.day)} · ${money(v.sum)}" style="--level:${Math.max(v.sum ? 3 : 1, v.sum / top * 100)}%"></div></div>`).join('')}</div>
    <div class="chart-x">${[0, 3, 6, 9].map(index => `<span>${date(values[index].day)}</span>`).join('')}</div></div></div>`;
}
const openOrder = order => `<a class="table-link mono" href="#/control/orders?id=${encodeURIComponent(order.id)}">${safe(order.id)}</a>`;
function orderTable(orders) {
  return orders.length ? table(['Заказ','Объект / источник','Дата поставки','Статус','Сумма'], orders.map(order => row([
    openOrder(order), safe(orderSite(order)), date(order.date), orderBadge(order), `<span class="mono">${money(order.cost + order.freight)}</span>`
  ])), 'Список заказов') : empty('Заказы по заданным условиям не найдены.');
}
export function overview(state) {
  const m = metrics(state);
  const attention = [m.low.length, m.active.filter(order => order.status === 'new').length, m.active.filter(order => order.status === 'ready' && order.method === 'delivery' && !order.truck).length];
  return `${heading('Центр операций', 'Обзор предприятия', 'Заказы, запасы и отгрузки за последние 30 дней.', link('control/orders','Перейти к заказам','secondary'))}
    <div class="kpis">${kpi('Объём заказов', money(m.orderValue), number(m.orders.length, 0) + ' заказов за 30 дней', 'chart')}
    ${kpi('Выручка от отгрузок', money(m.revenue), number(m.shipped.length, 0) + ' отгруженных заказов', 'truck')}
    ${kpi('Активные заказы',number(m.active.length, 0),'В работе и ожидают решения','list')}
    ${kpi('Стоимость запасов',money(m.inventoryValue),'По демосебестоимости','box')}</div>
    <div class="dashboard-grid">
      <section class="panel"><div class="panel-title"><div><h2>Динамика заказов</h2><p>Стоимость материалов, ₽ · 3 дня на столбец</p></div><b class="chart-key"><i></i> Заказы</b></div>${chart(m)}</section>
      <section class="panel"><div class="panel-title"><div><h2>Требуют внимания</h2><p>По состоянию на сейчас</p></div></div>
      <div class="attention">${[['Ниже складского порога','Открыть остатки','stock'],['Ожидают подтверждения','Открыть заказы','orders?status=new'],['Готовы без транспорта','Открыть логистику','logistics']].map(([title, detail, path], index) => `<a href="#/control/${path}"><b class="attention-num">${attention[index]}</b><span><b>${title}</b><small>${detail}</small></span>${icon('arrow',17)}</a>`).join('')}</div></section>
    </div>
    <div class="micro-kpis"><span>Загрузка склада <b>${number(m.load * 100)}%</b></span><span>Оборачиваемость <b>${number(m.turnover, 2)}×</b></span><span>Без отгрузок <b>${m.stagnant.length}</b></span><span>Доставки в пути <b>${m.deliveries}</b></span></div>
    <section class="panel"><div class="panel-title"><h2>Последние заказы</h2>${link('control/orders','Все заказы','secondary')}</div>${orderTable(state.orders.slice(0, 5))}</section>`;
}

export function ordersView(state, filters, selected) {
  return `${heading('Продажи и отгрузка','Заказы','От подтверждения и резервирования до доставки.')}
   <form class="filters" data-form="orders">${searchField('query',filters.query,'Номер, объект или адрес')}
   ${label('Статус', `<select name="status">${option('','Все статусы',filters.status)}${Object.entries(states).map(([id,name]) => option(id,name,filters.status)).join('')}</select>`)}
   ${label('Сортировка', `<select name="sort">${option('recent','Сначала новые',filters.sort)}${option('old','Сначала старые',filters.sort)}${option('sum','По сумме',filters.sort)}${option('date','По дате поставки',filters.sort)}</select>`)}</form>
   <div class="${selected ? 'context-grid' : ''}"><section class="panel" id="order-results">${orderResults(state, filters)}</section>${selected ? orderDetail(state, selected) : ''}</div>`;
}
export function orderResults(state, filters) {
  const query = filters.query.trim().toLowerCase();
  const orders = state.orders.filter(order => (!filters.status || filters.status === order.status) &&
    (!query || `${order.id} ${orderSite(order)} ${order.address}`.toLowerCase().includes(query)));
  if (filters.sort === 'old') orders.reverse();
  if (filters.sort === 'sum') orders.sort((a,b) => b.cost + b.freight - a.cost - a.freight);
  if (filters.sort === 'date') orders.sort((a,b) => a.date.localeCompare(b.date));
  return orderTable(orders);
}
export function orderDetail(state, order) {
  const actions = {
    new: ['reserve','Подтвердить и зарезервировать'],
    reserved: ['picking','Создать задание на комплектацию'],
    picking: ['ready','Подтвердить комплектацию'],
    ready: ['ship', order.method === 'pickup' ? 'Выдать самовывоз' : 'Отгрузить заказ'],
    transit: ['complete','Подтвердить доставку']
  };
  const action = actions[order.status];
  const canCancel = ['new','reserved','picking','ready'].includes(order.status);
  const truck = fleet.find(item => item.id === order.truck);
  return `<aside class="panel detail"><div class="panel-title"><div><p class="eyebrow">${safe(orderSite(order))}</p><h2>${safe(order.id)}</h2></div><a href="#/control/orders" aria-label="Закрыть карточку">${icon('close')}</a></div>
    ${orderBadge(order)}<dl class="facts-list"><div><dt>Получение</dt><dd>${order.method === 'pickup' ? 'Самовывоз' : 'Доставка'}</dd></div><div><dt>Дата</dt><dd>${date(order.date)}</dd></div>
    <div><dt>Адрес</dt><dd>${safe(order.address)}</dd></div><div><dt>Груз</dt><dd>${number(order.kg)} кг</dd></div><div><dt>Итого</dt><dd>${money(order.cost + order.freight)}</dd></div></dl>
    <h3>Материалы</h3>${order.lines.map(line => `<div class="detail-line"><span>${productById(line.id).name}</span><b>${number(line.qty)} ${productById(line.id).unit}</b></div>`).join('')}
    ${order.allocations.length ? `<h3>Задание склада</h3>${order.allocations.map(item => `<div class="detail-line"><a class="inline-link mono" href="#/control/warehouse?cell=${item.cell}&q=${item.id}">${item.cell} · ${item.id}</a><b>${number(item.qty)} ${productById(item.id).unit}</b></div>`).join('')}` : ''}
    ${order.status === 'ready' && order.method === 'delivery' ? truckForm(state, order) : truck ? `<p class="muted">Автомобиль: ${safe(truck.name)}</p>` : ''}
    <div class="actions">${action ? btn(action[1], 'advance', `data-id="${safe(order.id)}" data-step="${action[0]}" ${order.status === 'ready' && order.method === 'delivery' && !truck ? 'disabled' : ''}`, 'primary') : ''}
    ${canCancel ? btn('Отменить заказ','cancel',`data-id="${safe(order.id)}"`,'danger') : ''}</div>
    <h3>История статусов</h3><ol class="history">${[...order.history].reverse().map(event => `<li>${safe(event.label)}<small>${date(event.at)} · ${new Date(event.at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}</small></li>`).join('')}</ol>
    </aside>`;
}
function truckForm(state, order) {
  return `<form class="assignment" data-form="truck" data-id="${safe(order.id)}">${label('Транспорт', `<select name="truck" required>${option('','Выберите автомобиль',order.truck)}${fleet.map(truck => {
    const blocked = truckBusy(state, truck.id, order.date, order.id);
    return option(truck.id, `${truck.name} · ${number(truck.capacity / 1000)} т${blocked ? ' · занят' : ''}`, order.truck);
  }).join('')}</select>`)}<button class="btn secondary">Назначить</button></form>`;
}

export function inventoryView(state, filters) {
  return `${heading('Контроль запасов','Товары и остатки','Физический остаток, резерв и доступное количество по каждой позиции.')}
    <form class="filters" data-form="stock">${searchField('query',filters.query,'Название или артикул')}
    ${label('Отбор', `<select name="mode">${option('','Все товары',filters.mode)}${option('low','Ниже порога',filters.mode)}${option('stagnant','Без отгрузок 30 дней',filters.mode)}</select>`)}</form>
    <section class="panel" id="stock-results">${inventoryResults(state, filters)}</section>
    <section class="panel section-gap"><div class="panel-title"><h2>Журнал движения</h2></div>${movementTable(state.movements.slice(0, 14))}</section>`;
}
export function inventoryResults(state, filters) {
  const m = metrics(state);
  const q = filters.query.trim().toLowerCase();
  const balances = m.balances.filter(item => (!q || `${item.product.name} ${item.product.id} ${item.product.category}`.toLowerCase().includes(q)) &&
    (filters.mode === 'low' ? item.available < item.product.min : filters.mode === 'stagnant' ? m.stagnant.some(candidate => candidate.product.id === item.product.id) : true));
  return balances.length ? table(['SKU / товар','Категория','Ячейки','Физически','Резерв','Доступно','Порог'], balances.map(item => {
    const p = item.product;
    return row([`<b>${p.name}</b><br><span class="mono muted">${p.id}</span>`,p.category,
      cells.filter(cell => positionStock(state,p.id,cell).physical).map(cell => `<a href="#/control/warehouse?cell=${cell}&q=${p.id}" class="inline-link mono">${cell}</a>`).join(' · ') || '—',
      `${number(item.physical)} ${p.unit}`,`${number(item.reserved)} ${p.unit}`,
      badge(number(item.available) + ' ' + p.unit,item.available < p.min ? 'warn' : 'good'),`${number(p.min)} ${p.unit}`]);
  }), 'Товарные остатки') : empty('В выборке нет товаров.');
}
function movementTable(movements) {
  return movements.length ? table(['Дата','Операция','SKU','Ячейка','Кол-во','Заказ'],movements.map(item => row([
    date(item.at),safe(item.reason),`<span class="mono">${item.id}</span>`,item.cell,
    `<span class="mono">${item.qty > 0 ? '+' : ''}${number(item.qty)} ${productById(item.id).unit}</span>`,safe(item.order || '—')
  ])), 'Журнал склада') : empty('В журнале ещё нет движений.');
}

export function warehouse(state, selection) {
  return `${heading('Управление складом','Карта склада','Условная схема. Выберите зону, ячейку или введите артикул.')}
    <div class="warehouse-grid"><section class="panel map-panel"><div class="panel-title"><div><h2>Демонстрационная база</h2><p>9 ячеек · 3 зоны</p></div></div>
      <form class="map-filters filters" data-form="warehouse">${searchField('query',selection.query,'Поиск по товару или SKU')}
      ${label('Зона',`<select name="zone">${option('','Все зоны',selection.zone)}${zones.map(zone => option(zone.id,zone.id + ' · ' + zone.name,selection.zone)).join('')}</select>`)}</form>
      <div id="map-results">${warehouseMap(state,selection)}</div></section>
      <section class="panel detail" id="cell-detail">${warehouseCell(state,selection)}</section></div>
    <section class="panel section-gap"><div class="panel-title"><div><h2>Складские операции</h2><p>Резервирование, комплектация и отгрузка выполняются в карточке заказа.</p></div></div>
    <form class="filters operation" data-form="inventory">
      ${label('Операция','<select name="command"><option value="receive">Поступление</option><option value="move">Перемещение</option><option value="adjust">Корректировка</option><option value="count">Инвентаризация</option></select>')}
      ${label('Товар',`<select name="product">${products.map(p => option(p.id,p.id + ' · ' + p.name,selection.query.toUpperCase())).join('')}</select>`)}
      ${label('Ячейка',`<select name="from">${cells.map(cell => option(cell,cell,selection.cell)).join('')}</select>`)}
      <div id="move-to" hidden>${label('Куда',`<select name="to">${cells.map(cell => option(cell,cell,'C-03')).join('')}</select>`)}</div>
      ${label('<span id="op-qty">Количество</span>','<input name="qty" type="number" min="0" max="1000000" value="10" required>')}
      <button class="btn primary">Провести операцию</button>
    </form></section>
    <section class="panel section-gap"><div class="panel-title"><h2>Последние операции</h2></div>${movementTable(state.movements.slice(0,8))}</section>`;
}
export function warehouseMap(state, selection) {
  const q = selection.query.trim().toLowerCase();
  return `<div class="iso-map"><div class="iso-grid">${cells.map((cell, index) => {
    const zone = zones[Math.floor(index / 3)];
    const items = state.positions.filter(pos => pos.cell === cell && pos.qty > 0);
    const match = !q || items.some(pos => `${pos.id} ${productById(pos.id).name}`.toLowerCase().includes(q)) || cell.toLowerCase().includes(q);
    const visible = (!selection.zone || selection.zone === zone.id) && match;
    const kg = items.reduce((sum,pos) => sum + pos.qty * productById(pos.id).kg,0);
    const fill = Math.round(kg / zone.capacitiesKg[index % 3] * 100);
    return `<button type="button" class="iso-cell ${visible ? '' : 'dimmed'} ${cell === selection.cell ? 'selected' : ''} ${fill > 100 ? 'overload' : ''}" data-action="cell" data-id="${cell}" aria-pressed="${cell === selection.cell}" aria-label="Ячейка ${cell}, загрузка ${fill}%${fill > 100 ? ', превышение вместимости' : ''}">
      <svg viewBox="0 0 124 86" aria-hidden="true"><path class="iso-face" d="M3 32 62 4l59 28-59 31z"/><path class="iso-left" d="M3 32v19l59 31V63z"/><path class="iso-right" d="m62 63 59-31v19L62 82z"/><path class="iso-lines" d="M32 18l60 29M32 47l60-29"/><text x="62" y="40" text-anchor="middle">${cell}</text></svg><span>${fill}%</span></button>`;
  }).join('')}</div><div class="iso-legend"><span><i></i> Выбранная ячейка</span><span>Загрузка по массе</span></div></div>`;
}
export function warehouseCell(state, selection) {
  const cell = selection.cell;
  const zone = zones.find(item => item.cells.includes(cell));
  const items = state.positions.filter(pos => pos.cell === cell && pos.qty > 0);
  return `<div class="panel-title"><div><p class="eyebrow">Ячейка</p><h2 class="mono">${cell}</h2><p>${zone?.name ?? ''}</p></div>${icon('box', 26)}</div>
  ${items.length ? items.map(pos => {
    const p = productById(pos.id);
    const balance = positionStock(state,p.id,cell);
    return `<div class="cell-product"><h3>${p.name}</h3><span class="muted mono">${p.id}</span><dl class="facts-list"><div><dt>Физически</dt><dd>${number(balance.physical)} ${p.unit}</dd></div><div><dt>В резерве</dt><dd>${number(balance.reserved)} ${p.unit}</dd></div><div><dt>Доступно</dt><dd>${number(balance.available)} ${p.unit}</dd></div></dl></div>`;
  }).join('') : empty('Ячейка свободна.')}
  <h3>Заказы с резервом</h3>
  ${state.orders.filter(order => ['reserved','picking','ready'].includes(order.status) && order.allocations.some(pos => pos.cell === cell)).map(order => `<div class="detail-line">${openOrder(order)}${orderBadge(order)}</div>`).join('') || '<p class="muted">Резервов нет.</p>'}`;
}

export function purchases(state) {
  const m = metrics(state);
  return `${heading('Пополнение запасов','Закупки','Предложения по пополнению и поступления на склад.')}
    <section class="panel"><div class="panel-title"><div><h2>Рекомендации к закупке</h2><p>Если доступный остаток ниже порога, цель пополнения — два порога.</p></div></div>
    ${m.low.length ? table(['Товар','Доступно','Порог','Рекомендуется','Действие'],m.low.map(item => {
      const p = item.product;
      const pending = state.purchases.filter(entry => entry.item === p.id && !entry.received).reduce((sum,entry) => sum + entry.qty,0);
      const quantity = Math.max(0,p.min * 2 - item.available - pending);
      return row([p.name,`${number(item.available)} ${p.unit}`,`${number(p.min)} ${p.unit}`,`${number(quantity)} ${p.unit}`,quantity ? btn('Создать закупку','purchase',`data-id="${p.id}" data-qty="${quantity}"`,'secondary') : 'В закупке']);
    }), 'Рекомендации') : empty('Все товары выше минимального порога.')}</section>
    <section class="panel section-gap"><div class="panel-title"><h2>Закупки в работе</h2></div>
    ${state.purchases.length ? table(['Номер','Товар','Количество','Статус','Приёмка'],state.purchases.map(entry => row([
      `<span class="mono">${entry.id}</span>`,productById(entry.item).name,`${number(entry.qty)} ${productById(entry.item).unit}`,
      badge(entry.received ? 'Принято' : 'Ожидается', entry.received ? 'good' : 'warn'),
      entry.received ? '—' : btn('Принять на склад','receive-purchase',`data-id="${entry.id}"`,'secondary')
    ])), 'Журнал закупок') : empty('Демонстрационные закупки ещё не созданы.')}</section>`;
}
export function analytics(state) {
  const m = metrics(state);
  return `${heading('Операционные показатели','Аналитика','Стоимость запасов и движение материалов по локальному набору данных.')}
    <div class="kpis">${kpi('Стоимость запасов',money(m.inventoryValue),'По демосебестоимости','box')}
    ${kpi('Движение за 30 дней',number(m.turnover,2)+'×','Себестоимость отгрузок / текущий запас','chart')}
    ${kpi('Дефицит',number(m.low.length,0),'Позиций ниже порога','layers')}
    ${kpi('Без отгрузок',number(m.stagnant.length,0),'Позиций за 30 дней','list')}</div>
    <div class="dashboard-grid"><section class="panel"><div class="panel-title"><h2>Объём заказов · 30 дней</h2></div>${chart(m)}</section>
    <section class="panel"><div class="panel-title"><h2>Загрузка по зонам</h2></div><div class="zone-meters">${zones.map(zone => {
      const kg = state.positions.filter(pos => zone.cells.includes(pos.cell)).reduce((sum,pos) => sum+pos.qty*productById(pos.id).kg,0);
      const pct = Math.round(kg / zoneCapacity(zone) * 100);
      return `<div><span>${zone.id} · ${zone.name}</span><b>${pct}%</b><meter min="0" max="100" value="${pct}" aria-label="Загрузка ${zone.name}">${pct}%</meter></div>`;
    }).join('')}</div></section></div>
    <section class="panel"><div class="panel-title"><div><h2>Без отгрузок 30 дней</h2><p>Кандидаты на пересмотр запаса.</p></div>${link('control/stock','Остатки','secondary')}</div>
    ${m.stagnant.length ? table(['Товар','Физический запас','Себестоимость запаса'],m.stagnant.map(item => row([item.product.name,`${number(item.physical)} ${item.product.unit}`,money(item.physical * item.product.cost)])),'Товары без движения') : empty('Все позиции отгружались.')}</section>`;
}

function routeMap(order) {
  return `<div class="route-map"><svg viewBox="0 0 400 205" role="img" aria-label="Условная схема маршрута от склада до объекта">
  <path class="map-road" d="M-15 80 165 80 215 28 440 28 M10 180 145 180 220 130 415 130 M60 15v55l70 70v72m202-207v62l-52 57v85m-75-205v175m-235-28h500"/>
  <path class="map-trail" d="M75 151h82l55-61h61l44-45"/><circle cx="75" cy="151" r="6"/><circle cx="317" cy="45" r="6"/>
  <text x="72" y="174">БАЗА</text><text x="309" y="69">ОБЪЕКТ</text></svg>
  <div class="map-caption"><span>${order ? date(order.date) + ' · ' + number(order.distance) + ' км' : 'Склад → объект'}</span><span>Схема без GPS</span></div></div>`;
}
export function logistics(state, selected, status) {
  const delivery = state.orders.filter(order => order.method === 'delivery' && !['cancelled','complete'].includes(order.status));
  const queue = delivery.filter(order => !status || order.status === status).sort((a,b) => a.date.localeCompare(b.date));
  const current = selected ?? queue[0];
  return `${heading('Диспетчерская','Логистика','Очередь доставок, вместимость автомобилей и график поставок.')}
    <div class="fleet-grid">${fleet.map(truck => {
      const busy = truckBusy(state,truck.id,current?.date ?? localDate());
      return `<article class="kpi"><div>${truck.id}${icon('truck',22)}</div><strong>${number(truck.capacity / 1000)} т</strong><span>${truck.name} · ${busy ? 'занят' : 'свободен'}</span></article>`;
    }).join('')}</div>
    <div class="logistics-grid"><section class="panel"><div class="panel-title"><h2>Очередь доставок</h2></div><form class="filters" data-form="logistics">
    ${label('Статус',`<select name="status">${option('','Все активные',status)}${Object.entries(states).filter(([id]) => !['cancelled','complete'].includes(id)).map(([id,name]) => option(id,name,status)).join('')}</select>`)}</form>
    ${queue.length ? table(['Заказ','Дата','Груз','Статус'],queue.map(order => row([
      `<a class="table-link mono" href="#/control/logistics?id=${encodeURIComponent(order.id)}&status=${encodeURIComponent(status)}">${safe(order.id)}</a><br><span class="muted">${safe(orderSite(order))}</span>`,date(order.date),number(order.kg)+' кг',orderBadge(order)
    ])),'Очередь доставок') : empty('Нет доставок в выбранном статусе.')}
    </section><section class="panel detail"><div class="panel-title"><div><p class="eyebrow">Карточка доставки</p><h2>${current ? safe(current.id) : 'Рейс не выбран'}</h2></div></div>
    ${routeMap(current)}${current ? `<p class="route-address">${icon('pin',17)}${safe(current.address)}</p>${orderBadge(current)}
    ${current.status === 'ready' ? truckForm(state,current) : '<p class="muted">Транспорт назначается после комплектации.</p>'}
    ${link('control/orders?id='+encodeURIComponent(current.id),'Открыть заказ','secondary')}` : ''}</section></div>
    <section class="panel section-gap"><div class="panel-title"><h2>График поставок</h2></div>
    ${delivery.length ? `<div class="timeline">${[...new Set(delivery.map(order => order.date))].sort().map(day => `<div><strong>${date(day)}</strong>${delivery.filter(order => order.date === day).map(order => `<a href="#/control/logistics?id=${encodeURIComponent(order.id)}"><span class="mono">${safe(order.id)}</span> ${safe(orderSite(order))}</a>`).join('')}</div>`).join('')}</div>` : empty('Запланированных доставок нет.')}</section>`;
}
