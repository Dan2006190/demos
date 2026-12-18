import { t, displayRef, displayAddress, displayLog, locale, language, moneyUnits } from './locale.ts';
import { cells, fleet, localDate, productById, products, sites, zoneCapacity, zones } from './data.ts';
import { metrics, positionStock, states, truckBusy } from './domain.ts';
import { deliveryDate, orderProgress, workspace } from './workspace.js';
import { badge, btn, date, empty, heading, icon, label, link, money, number, option, row, safe, searchField, table } from './ui.js';

export const orderBadge = order => badge(states[order.status], {
  new: 'info', reserved: 'warn', picking: 'warn', ready: 'good', transit: 'info', complete: 'good', cancelled: 'bad'
}[order.status]);
const orderSite = order => sites.find(site => site.id === order.site)?.name ?? (order.channel === 'commerce' ? t("Public store", "Публичный магазин") : t("B2B portal", "Кабинет B2B"));
export const controlPages = [
  ['',t("Overview", "Обзор"),'layout'], ['orders',t("Orders", "Заказы"),'list'], ['stock',t("Products and stock", "Товары и остатки"),'box'],
  ['warehouse',t("Warehouse", "Склад"),'layers'], ['purchases',t("Purchasing", "Закупки"),'cart'], ['logistics',t("Dispatch", "Логистика"),'truck'], ['analytics',t("Analytics", "Аналитика"),'chart']
];
const hrefControl = slug => 'control' + (slug ? '/' + slug : '');
export function controlShell(view, page) {
  return workspace(view, {
    mode: 'control', title: t("Operations console", "Система управления"), page, links: controlPages,
    secondary: `<a href="#/business">${t("B2B portal", "Кабинет B2B")}</a><a href="#/">${t("Public site", "Публичный сайт")}</a>${btn(t("Reset demo", "Сбросить демонстрацию"),'reset','','subtle')}`
  });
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
  return `<${t("div class=\"chart\" role=\"img\" aria-label=\"Order value in three-day intervals over the last 30 days. ", "div class=\"chart\" role=\"img\" aria-label=\"Стоимость заказов по трёхдневным интервалам за 30 дней. ")}${values.map(v => date(v.day) + ' — ' + money(v.sum)).join('; ')}">
    <div class="chart-y"><span>${number(language === "en" ? moneyUnits(top) / 1000 : top / 1000, language === "en" ? 1 : 0)}${t(" k", " тыс.")}</span><span>${number(language === "en" ? moneyUnits(top) / 2000 : top / 2000, language === "en" ? 1 : 0)}${t(" k", " тыс.")}</span><span>0</span></div>
    <div class="chart-data"><div class="bars">${values.map(v => `<div class="bar-item"><div class="bar" title="${date(v.day)} · ${money(v.sum)}" style="--level:${Math.max(v.sum ? 3 : 1, v.sum / top * 100)}%"></div></div>`).join('')}</div>
    <div class="chart-x">${[0, 3, 6, 9].map(index => `<span>${date(values[index].day)}</span>`).join('')}</div></div></div>`;
}
const openOrder = order => `<a class="table-link mono" href="#/control/orders?id=${encodeURIComponent(order.id)}">${safe(displayRef(order.id))}</a>`;
function orderTable(orders) {
  return orders.length ? table([t("Order", "Заказ"),t("Site / source", "Объект / источник"),t("Delivery date", "Дата поставки"),t("Status", "Статус"),t("Amount", "Сумма")], orders.map(order => row([
    openOrder(order), safe(orderSite(order)), date(order.date), orderBadge(order), `<span class="mono">${money(order.cost + order.freight)}</span>`
  ])), t("Order list", "Список заказов")) : empty(t("No orders match these filters.", "Заказы по заданным условиям не найдены."));
}
export function overview(state) {
  const m = metrics(state);
  const attention = [m.low.length, m.active.filter(order => order.status === 'new').length, m.active.filter(order => order.status === 'ready' && order.method === 'delivery' && !order.truck).length];
  return `${heading(t("Operations center", "Центр операций"), t("Business overview", "Обзор предприятия"), t("Orders, stock, and shipments from the last 30 days.", "Заказы, запасы и отгрузки за последние 30 дней."), link('control/orders',t("Go to orders", "Перейти к заказам"),'secondary'))}
    <div class="kpis">${kpi(t("Order value", "Объём заказов"), money(m.orderValue), number(m.orders.length, 0) + t(" orders in 30 days", " заказов за 30 дней"), 'chart')}
    ${kpi(t("Shipped order revenue", "Выручка от отгрузок"), money(m.revenue), number(m.shipped.length, 0) + t(" orders shipped", " отгруженных заказов"), 'truck')}
    ${kpi(t("Active orders", "Активные заказы"),number(m.active.length, 0),t("In progress or awaiting action", "В работе и ожидают решения"),'list')}
    ${kpi(t("Inventory value", "Стоимость запасов"),money(m.inventoryValue),t("At sample cost", "По демосебестоимости"),'box')}</div>
    <div class="dashboard-grid control-overview-grid">
      <section class="panel"><div class="panel-title"><div><h2>${t("Order trends", "Динамика заказов")}</h2><p>${t("Material value, USD · 3 days per bar", "Стоимость материалов, ₽ · 3 дня на столбец")}</p></div><b class="chart-key"><i></i>${t(" Orders", " Заказы")}</b></div>${chart(m)}</section>
      <section class="panel attention-panel"><div class="panel-title"><div><h2>${t("Needs attention", "Требуют внимания")}</h2><p>${t("Current status", "По состоянию на сейчас")}</p></div></div>
      <div class="attention">${[[t("Below reorder point", "Ниже складского порога"),t("View stock", "Открыть остатки"),'stock'],[t("Awaiting confirmation", "Ожидают подтверждения"),t("View orders", "Открыть заказы"),'orders?status=new'],[t("Ready without a vehicle", "Готовы без транспорта"),t("View dispatch", "Открыть логистику"),'logistics?status=ready']].map(([title, detail, path], index) => `<a href="#/control/${path}"><b class="attention-num">${attention[index]}</b><span><b>${title}</b><small>${detail}</small></span>${icon('arrow',17)}</a>`).join('')}</div></section>
    </div>
    <div class="micro-kpis"><span>${t("Warehouse utilization ", "Загрузка склада ")}<b>${number(m.load * 100)}%</b></span><span>${t("Inventory turnover ", "Оборачиваемость ")}<b>${number(m.turnover, 2)}×</b></span><span>${t("No shipments ", "Без отгрузок ")}<b>${m.stagnant.length}</b></span><span>${t("Deliveries en route ", "Доставки в пути ")}<b>${m.deliveries}</b></span></div>
    <section class="panel"><div class="panel-title"><h2>${t("Recent orders", "Последние заказы")}</h2>${link('control/orders',t("All orders", "Все заказы"),'secondary')}</div>${orderTable(state.orders.slice(0, 5))}</section>`;
}

export function ordersView(state, filters, selected) {
  return `${heading(t("Sales and dispatch", "Продажи и отгрузка"),t("Orders", "Заказы"),t("Confirm orders, allocate stock, and manage fulfillment.", "От подтверждения и резервирования до доставки."))}
   <form class="filters" data-form="orders">${searchField('query',filters.query,t("Order number, site, or address", "Номер, объект или адрес"))}
   ${label(t("Status", "Статус"), `<select name="status">${option('',t("All statuses", "Все статусы"),filters.status)}${Object.entries(states).map(([id,name]) => option(id,name,filters.status)).join('')}</select>`)}
   ${label(t("Sort by", "Сортировка"), `<select name="sort">${option('recent',t("Newest first", "Сначала новые"),filters.sort)}${option('old',t("Oldest first", "Сначала старые"),filters.sort)}${option('sum',t("Order value", "По сумме"),filters.sort)}${option('date',t("Delivery date", "По дате поставки"),filters.sort)}</select>`)}</form>
   <div class="${selected ? 'context-grid control-selected' : ''}"><section class="panel" id="order-results">${orderResults(state, filters)}</section>${selected ? orderDetail(state, selected) : ''}</div>`;
}
export function orderResults(state, filters) {
  const query = filters.query.trim().toLowerCase();
  const orders = state.orders.filter(order => (!filters.status || filters.status === order.status) &&
    (!query || `${order.id} ${displayRef(order.id)} ${orderSite(order)} ${displayAddress(order.address)}`.toLowerCase().includes(query)));
  if (filters.sort === 'old') orders.reverse();
  if (filters.sort === 'sum') orders.sort((a,b) => b.cost + b.freight - a.cost - a.freight);
  if (filters.sort === 'date') orders.sort((a,b) => a.date.localeCompare(b.date));
  return orderTable(orders);
}
export function orderDetail(state, order) {
  const actions = {
    new: ['reserve',t("Confirm and reserve stock", "Подтвердить и зарезервировать")],
    reserved: ['picking',t("Create pick task", "Создать задание на комплектацию")],
    picking: ['ready',t("Confirm picking", "Подтвердить комплектацию")],
    ready: ['ship', order.method === 'pickup' ? t("Complete pickup", "Выдать самовывоз") : t("Dispatch order", "Отгрузить заказ")],
    transit: ['complete',t("Confirm delivery", "Подтвердить доставку")]
  };
  const action = actions[order.status];
  const canCancel = ['new','reserved','picking','ready'].includes(order.status);
  const truck = fleet.find(item => item.id === order.truck);
  return `<aside class="panel detail"><div class="panel-title"><div><p class="eyebrow">${safe(orderSite(order))}</p><h2>${safe(displayRef(order.id))}</h2></div><a href="#/control/orders" aria-label="${t("Close details", "Закрыть карточку")}">${icon('close')}</a></div>
    ${orderBadge(order)}${orderProgress(order)}<dl class="facts-list"><div><dt>${t("Fulfillment", "Получение")}</dt><dd>${order.method === 'pickup' ? t("Pickup", "Самовывоз") : t("Delivery", "Доставка")}</dd></div><div><dt>${t("Date", "Дата")}</dt><dd>${date(order.date)}</dd></div>
    <div><dt>${t("Address", "Адрес")}</dt><dd>${safe(displayAddress(order.address))}</dd></div><div><dt>${t("Cargo", "Груз")}</dt><dd>${number(order.kg)}${t(" kg", " кг")}</dd></div><div><dt>${t("Total", "Итого")}</dt><dd>${money(order.cost + order.freight)}</dd></div></dl>
    <h3>${t("Materials", "Материалы")}</h3>${order.lines.map(line => `<div class="detail-line"><span>${productById(line.id).name}</span><b>${number(line.qty)} ${productById(line.id).unit}</b></div>`).join('')}
    ${order.allocations.length ? `<h3>${t("Warehouse task", "Задание склада")}</h3>${order.allocations.map(item => `<div class="detail-line"><a class="inline-link mono" href="#/control/warehouse?cell=${item.cell}&q=${item.id}">${item.cell} · ${item.id}</a><b>${number(item.qty)} ${productById(item.id).unit}</b></div>`).join('')}` : ''}
    ${order.status === 'ready' && order.method === 'delivery' ? truckForm(state, order) : truck ? `<p class="muted">${t("Vehicle: ", "Автомобиль: ")}${safe(truck.name)}</p>` : ''}
    <div class="actions">${action ? btn(action[1], 'advance', `data-id="${safe(order.id)}" data-step="${action[0]}" ${order.status === 'ready' && order.method === 'delivery' && !truck ? 'disabled' : ''}`, 'primary') : ''}
    ${canCancel ? btn(t("Cancel order", "Отменить заказ"),'cancel',`data-id="${safe(order.id)}"`,'danger') : ''}</div>
    <h3>${t("Status history", "История статусов")}</h3><ol class="history">${[...order.history].reverse().map(event => `<li>${safe(displayLog(event.label))}<small>${date(event.at)} · ${new Date(event.at).toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit'})}</small></li>`).join('')}</ol>
    </aside>`;
}
function truckForm(state, order) {
  return `<form class="assignment" data-form="truck" data-id="${safe(order.id)}">${label(t("Vehicle", "Транспорт"), `<select name="truck" required>${option('',t("Select a vehicle", "Выберите автомобиль"),order.truck)}${fleet.map(truck => {
    const blocked = truckBusy(state, truck.id, order.date, order.id);
    return option(truck.id, `${truck.name} · ${number(truck.capacity / 1000)}${t(" t", " т")}${blocked ? t(" · assigned", " · занят") : ''}`, order.truck);
  }).join('')}</select>`)}<button class="btn secondary">${t("Assign", "Назначить")}</button></form>`;
}

export function inventoryView(state, filters) {
  return `${heading(t("Inventory control", "Контроль запасов"),t("Products and stock", "Товары и остатки"),t("View on-hand, reserved, and available quantities for each product.", "Физический остаток, резерв и доступное количество по каждой позиции."))}
    <form class="filters" data-form="stock">${searchField('query',filters.query,t("Product name or SKU", "Название или артикул"))}
    ${label(t("Filter", "Отбор"), `<select name="mode">${option('',t("All products", "Все товары"),filters.mode)}${option('low',t("Below reorder point", "Ниже порога"),filters.mode)}${option('stagnant',t("No shipments in 30 days", "Без отгрузок 30 дней"),filters.mode)}</select>`)}</form>
    <section class="panel" id="stock-results">${inventoryResults(state, filters)}</section>
    <section class="panel section-gap"><div class="panel-title"><h2>${t("Stock activity", "Журнал движения")}</h2></div>${movementTable(state.movements.slice(0, 14))}</section>`;
}
export function inventoryResults(state, filters) {
  const m = metrics(state);
  const q = filters.query.trim().toLowerCase();
  const balances = m.balances.filter(item => (!q || `${item.product.name} ${item.product.id} ${item.product.category}`.toLowerCase().includes(q)) &&
    (filters.mode === 'low' ? item.available < item.product.min : filters.mode === 'stagnant' ? m.stagnant.some(candidate => candidate.product.id === item.product.id) : true));
  return balances.length ? table([t("SKU / Product", "SKU / товар"),t("Category", "Категория"),t("Storage bins", "Ячейки"),t("On hand", "Физически"),t("Reserved", "Резерв"),t("Available", "Доступно"),t("Reorder point", "Порог")], balances.map(item => {
    const p = item.product;
    return row([`<b>${p.name}</b><br><span class="mono muted">${p.id}</span>`,p.category,
      cells.filter(cell => positionStock(state,p.id,cell).physical).map(cell => `<a href="#/control/warehouse?cell=${cell}&q=${p.id}" class="inline-link mono">${cell}</a>`).join(' · ') || '—',
      `${number(item.physical)} ${p.unit}`,`${number(item.reserved)} ${p.unit}`,
      badge(number(item.available) + ' ' + p.unit,item.available < p.min ? 'warn' : 'good'),`${number(p.min)} ${p.unit}`]);
  }), t("Stock levels", "Товарные остатки")) : empty(t("No matching products.", "В выборке нет товаров."));
}
function movementTable(movements) {
  return movements.length ? table([t("Date", "Дата"),t("Transaction", "Операция"),'SKU',t("Bin", "Ячейка"),t("Qty", "Кол-во"),t("Order", "Заказ")],movements.map(item => row([
    date(item.at),safe(displayLog(item.reason)),`<span class="mono">${item.id}</span>`,item.cell,
    `<span class="mono">${item.qty > 0 ? '+' : ''}${number(item.qty)} ${productById(item.id).unit}</span>`,safe(item.order ? displayRef(item.order) : '—')
  ])), t("Warehouse activity", "Журнал склада")) : empty(t("No warehouse transactions yet.", "В журнале ещё нет движений."));
}

export function warehouse(state, selection) {
  return `${heading(t("Warehouse management", "Управление складом"),t("Warehouse map", "Карта склада"),t("Sample layout. Select a zone or bin, or search by SKU.", "Условная схема. Выберите зону, ячейку или введите артикул."))}
    <div class="warehouse-grid"><section class="panel map-panel"><div class="panel-title"><div><h2>${t("Sample depot", "Демонстрационная база")}</h2><p>${cells.length}${t(" bins · ", " ячеек · ")}${zones.length}${t(" zones", " зоны")}</p></div></div>
      <form class="map-filters filters" data-form="warehouse">${searchField('query',selection.query,t("Product name or SKU", "Поиск по товару или SKU"))}
      ${label(t("Zone", "Зона"),`<select name="zone">${option('',t("All zones", "Все зоны"),selection.zone)}${zones.map(zone => option(zone.id,zone.id + ' · ' + zone.name,selection.zone)).join('')}</select>`)}</form>
      <div id="map-results">${warehouseMap(state,selection)}</div></section>
      <section class="panel detail" id="cell-detail">${warehouseCell(state,selection)}</section></div>
    <section class="panel section-gap"><div class="panel-title"><div><h2>${t("Warehouse transactions", "Складские операции")}</h2><p>${t("Reserve, pick, and dispatch stock from the order details.", "Резервирование, комплектация и отгрузка выполняются в карточке заказа.")}</p></div></div>
    <form class="filters operation" data-form="inventory">
      ${label(t("Transaction", "Операция"),t("<select name=\"command\"><option value=\"receive\">Receipt</option><option value=\"move\">Transfer</option><option value=\"adjust\">Adjustment</option><option value=\"count\">Cycle count</option></select>", "<select name=\"command\"><option value=\"receive\">Поступление</option><option value=\"move\">Перемещение</option><option value=\"adjust\">Корректировка</option><option value=\"count\">Инвентаризация</option></select>"))}
      ${label(t("Product", "Товар"),`<select name="product">${products.map(p => option(p.id,p.id + ' · ' + p.name,selection.query.toUpperCase())).join('')}</select>`)}
      ${label(t("Bin", "Ячейка"),`<select name="from">${cells.map(cell => option(cell,cell,selection.cell)).join('')}</select>`)}
      <div id="move-to" hidden>${label(t("Destination bin", "Куда"),`<select name="to">${cells.map(cell => option(cell,cell,'C-03')).join('')}</select>`)}</div>
      ${label(t("<span id=\"op-qty\">Quantity</span>", "<span id=\"op-qty\">Количество</span>"),'<input name="qty" type="number" min="0" max="1000000" value="10" required>')}
      <button class="btn primary">${t("Post transaction", "Провести операцию")}</button>
    </form></section>
    <section class="panel section-gap"><div class="panel-title"><h2>${t("Recent transactions", "Последние операции")}</h2></div>${movementTable(state.movements.slice(0,8))}</section>`;
}
export function warehouseMap(state, selection) {
  const query = selection.query.trim().toLowerCase();
  return `<div class="stock-map">${zones.map(zone => `<section class="stock-zone" aria-label="${zone.name}">
    <h3><span class="mono">${zone.id}</span> ${zone.name}</h3>
    <div class="stock-cells">${zone.cells.map((cell, index) => {
      const items = state.positions.filter(pos => pos.cell === cell && pos.qty > 0);
      const visible = (!selection.zone || selection.zone === zone.id) &&
        (!query || cell.toLowerCase().includes(query) || items.some(pos => `${pos.id} ${productById(pos.id).name}`.toLowerCase().includes(query)));
      const kg = items.reduce((sum,pos) => sum + pos.qty * productById(pos.id).kg,0);
      const fill = Math.round(kg / zone.capacitiesKg[index] * 100);
      return `<button type="button" class="iso-cell ${visible ? '' : 'dimmed'} ${cell === selection.cell ? 'selected' : ''} ${fill > 100 ? 'overload' : ''}"
        data-action="cell" data-id="${cell}" aria-pressed="${cell === selection.cell}${t("\" aria-label=\"Bin ", "\" aria-label=\"Ячейка ")}${cell}${t(", utilization ", ", загрузка ")}${fill}%${fill > 100 ? t(", over capacity", ", превышение вместимости") : ''}">
        <span class="stock-cell-head"><b class="mono">${cell}</b><span>${fill}%</span></span>
        <span class="stock-fill" aria-hidden="true"><i style="--fill:${Math.min(fill,100)}%"></i></span>
        <span class="stock-cell-meta">${items.length ? number(kg / 1000, 2) + t(" t", " т") : t("Empty", "Свободна")}</span>
      </button>`;
    }).join('')}</div></section>`).join('')}
    <p class="muted">${t("Weight as a share of bin capacity", "Загрузка по массе от вместимости ячейки")}</p></div>`;
}
export function warehouseCell(state, selection) {
  const cell = selection.cell;
  const zone = zones.find(item => item.cells.includes(cell));
  const items = state.positions.filter(pos => pos.cell === cell && pos.qty > 0);
  return `<div class="panel-title"><div><p class="eyebrow">${t("Bin", "Ячейка")}</p><h2 class="mono">${cell}</h2><p>${zone?.name ?? ''}</p></div>${icon('box', 26)}</div>
  ${items.length ? items.map(pos => {
    const p = productById(pos.id);
    const balance = positionStock(state,p.id,cell);
    return `<div class="cell-product"><h3>${p.name}</h3><span class="muted mono">${p.id}</span><dl class="facts-list"><div><dt>${t("On hand", "Физически")}</dt><dd>${number(balance.physical)} ${p.unit}</dd></div><div><dt>${t("Reserved", "В резерве")}</dt><dd>${number(balance.reserved)} ${p.unit}</dd></div><div><dt>${t("Available", "Доступно")}</dt><dd>${number(balance.available)} ${p.unit}</dd></div></dl></div>`;
  }).join('') : empty(t("This bin is empty.", "Ячейка свободна."))}
  <h3>${t("Orders with reserved stock", "Заказы с резервом")}</h3>
  ${state.orders.filter(order => ['reserved','picking','ready'].includes(order.status) && order.allocations.some(pos => pos.cell === cell)).map(order => `<div class="detail-line">${openOrder(order)}${orderBadge(order)}</div>`).join('') || t("<p class=\"muted\">No reservations.</p>", "<p class=\"muted\">Резервов нет.</p>")}`;
}

export function purchases(state) {
  const m = metrics(state);
  return `${heading(t("Stock replenishment", "Пополнение запасов"),t("Purchasing", "Закупки"),t("Reorder suggestions and inbound stock receipts.", "Предложения по пополнению и поступления на склад."))}
    <section class="panel"><div class="panel-title"><div><h2>${t("Reorder recommendations", "Рекомендации к закупке")}</h2><p>${t("When available stock falls below the reorder point, the target is twice that level.", "Если доступный остаток ниже порога, цель пополнения — два порога.")}</p></div></div>
    ${m.low.length ? table([t("Product", "Товар"),t("Available", "Доступно"),t("Reorder point", "Порог"),t("Suggested quantity", "Рекомендуется"),t("Action", "Действие")],m.low.map(item => {
      const p = item.product;
      const pending = state.purchases.filter(entry => entry.item === p.id && !entry.received).reduce((sum,entry) => sum + entry.qty,0);
      const quantity = Math.max(0,p.min * 2 - item.available - pending);
      return row([p.name,`${number(item.available)} ${p.unit}`,`${number(p.min)} ${p.unit}`,`${number(quantity)} ${p.unit}`,quantity ? btn(t("Create purchase", "Создать закупку"),'purchase',`data-id="${p.id}" data-qty="${quantity}"`,'secondary') : t("On order", "В закупке")]);
    }), t("Reorder suggestions", "Рекомендации")) : empty(t("All products are above their reorder points.", "Все товары выше минимального порога."))}</section>
    <section class="panel section-gap"><div class="panel-title"><h2>${t("Open purchases", "Закупки в работе")}</h2></div>
    ${state.purchases.length ? table([t("Reference", "Номер"),t("Product", "Товар"),t("Quantity", "Количество"),t("Status", "Статус"),t("Receiving", "Приёмка")],state.purchases.map(entry => row([
      `<span class="mono">${displayRef(entry.id)}</span>`,productById(entry.item).name,`${number(entry.qty)} ${productById(entry.item).unit}`,
      badge(entry.received ? t("Received", "Принято") : t("Pending", "Ожидается"), entry.received ? 'good' : 'warn'),
      entry.received ? '—' : btn(t("Receive into stock", "Принять на склад"),'receive-purchase',`data-id="${entry.id}"`,'secondary')
    ])), t("Purchase register", "Журнал закупок")) : empty(t("No demo purchases yet.", "Демонстрационные закупки ещё не созданы."))}</section>`;
}
export function analytics(state) {
  const m = metrics(state);
  return `${heading(t("Operational metrics", "Операционные показатели"),t("Analytics", "Аналитика"),t("Inventory value and material movements in the local demo data.", "Стоимость запасов и движение материалов по локальному набору данных."))}
    <div class="kpis">${kpi(t("Inventory value", "Стоимость запасов"),money(m.inventoryValue),t("At sample cost", "По демосебестоимости"),'box')}
    ${kpi(t("30-day activity", "Движение за 30 дней"),number(m.turnover,2)+'×',t("Cost of shipped goods / current inventory", "Себестоимость отгрузок / текущий запас"),'chart')}
    ${kpi(t("Stock shortages", "Дефицит"),number(m.low.length,0),t("Products below reorder point", "Позиций ниже порога"),'layers')}
    ${kpi(t("No shipments", "Без отгрузок"),number(m.stagnant.length,0),t("Products in the past 30 days", "Позиций за 30 дней"),'list')}</div>
    <div class="dashboard-grid"><section class="panel"><div class="panel-title"><h2>${t("Order value · 30 days", "Объём заказов · 30 дней")}</h2></div>${chart(m)}</section>
    <section class="panel"><div class="panel-title"><h2>${t("Utilization by zone", "Загрузка по зонам")}</h2></div><div class="zone-meters">${zones.map(zone => {
      const kg = state.positions.filter(pos => zone.cells.includes(pos.cell)).reduce((sum,pos) => sum+pos.qty*productById(pos.id).kg,0);
      const pct = Math.round(kg / zoneCapacity(zone) * 100);
      return `<div><span>${zone.id} · ${zone.name}</span><b>${pct}%</b><meter min="0" max="100" value="${pct}${t("\" aria-label=\"Utilization ", "\" aria-label=\"Загрузка ")}${zone.name}">${pct}%</meter></div>`;
    }).join('')}</div></section></div>
    <section class="panel"><div class="panel-title"><div><h2>${t("No shipments in 30 days", "Без отгрузок 30 дней")}</h2><p>${t("Review stock levels for these products.", "Кандидаты на пересмотр запаса.")}</p></div>${link('control/stock',t("Inventory", "Остатки"),'secondary')}</div>
    ${m.stagnant.length ? table([t("Product", "Товар"),t("On-hand stock", "Физический запас"),t("Inventory at cost", "Себестоимость запаса")],m.stagnant.map(item => row([item.product.name,`${number(item.physical)} ${item.product.unit}`,money(item.physical * item.product.cost)])),t("Non-moving stock", "Товары без движения")) : empty(t("Every product had shipment activity.", "Все позиции отгружались."))}</section>`;
}

function routeMap(order) {
  if (!order) return empty(t("Select a delivery from the queue.", "Выберите доставку из очереди."));
  const truck = fleet.find(item => item.id === order.truck);
  return `<dl class="dispatch-route">
    <div><dt>${t("Origin", "Отправление")}</dt><dd>${t("Sample depot", "Демонстрационная база")}</dd></div>
    <div><dt>${t("Vehicle", "Транспорт")}</dt><dd>${truck ? safe(truck.name) : t("Unassigned", "Не назначен")} · ${number(order.kg)}${t(" kg", " кг")}</dd></div>
    <div><dt>${t("Destination", "Место получения")}</dt><dd>${safe(displayAddress(order.address))}</dd></div>
  </dl><p class="muted dispatch-distance">${deliveryDate(order)} · ${number(order.distance)}${t(" km scheduled", " км по заказу")}</p>`;
}
export function logistics(state, selected, status) {
  const delivery = state.orders.filter(order => order.method === 'delivery' && !['cancelled','complete'].includes(order.status));
  const queue = delivery.filter(order => !status || order.status === status).sort((a,b) => a.date.localeCompare(b.date));
  const current = selected ?? queue[0];
  return `${heading(t("Dispatch desk", "Диспетчерская"),t("Dispatch", "Логистика"),t("Manage the delivery queue, vehicle capacity, and delivery schedule.", "Очередь доставок, вместимость автомобилей и график поставок."))}
    <div class="fleet-grid">${fleet.map(truck => {
      const busy = truckBusy(state,truck.id,current?.date ?? localDate());
      return `<article class="kpi"><div>${displayRef(truck.id)}${icon('truck',22)}</div><strong>${number(truck.capacity / 1000)}${t(" t", " т")}</strong><span>${truck.name} · ${busy ? t("assigned", "занят") : t("available", "свободен")}</span></article>`;
    }).join('')}</div>
    <div class="logistics-grid"><section class="panel"><div class="panel-title"><h2>${t("Delivery queue", "Очередь доставок")}</h2></div><form class="filters" data-form="logistics">
    ${label(t("Status", "Статус"),`<select name="status">${option('',t("All active", "Все активные"),status)}${Object.entries(states).filter(([id]) => !['cancelled','complete'].includes(id)).map(([id,name]) => option(id,name,status)).join('')}</select>`)}</form>
    ${queue.length ? table([t("Order", "Заказ"),t("Date", "Дата"),t("Cargo", "Груз"),t("Status", "Статус")],queue.map(order => row([
      `<a class="table-link mono" href="#/control/logistics?id=${encodeURIComponent(order.id)}&status=${encodeURIComponent(status)}">${safe(displayRef(order.id))}</a><br><span class="muted">${safe(orderSite(order))}</span>`,date(order.date),number(order.kg)+t(" kg", " кг"),orderBadge(order)
    ])),t("Delivery queue", "Очередь доставок")) : empty(t("No deliveries with this status.", "Нет доставок в выбранном статусе."))}
    </section><section class="panel detail"><div class="panel-title"><div><p class="eyebrow">${t("Delivery details", "Карточка доставки")}</p><h2>${current ? safe(displayRef(current.id)) : t("No delivery selected", "Рейс не выбран")}</h2></div></div>
    ${routeMap(current)}${current ? `${orderBadge(current)}
    ${current.status === 'ready' ? truckForm(state,current) : t("<p class=\"muted\">Assign a vehicle once the order is picked.</p>", "<p class=\"muted\">Транспорт назначается после комплектации.</p>")}
    ${link('control/orders?id='+encodeURIComponent(current.id),t("View order", "Открыть заказ"),'secondary')}` : ''}</section></div>
    <section class="panel section-gap"><div class="panel-title"><h2>${t("Delivery schedule", "График поставок")}</h2></div>
    ${delivery.length ? `<div class="timeline">${[...new Set(delivery.map(order => order.date))].sort().map(day => `<div><strong>${date(day)}</strong>${delivery.filter(order => order.date === day).map(order => `<a href="#/control/logistics?id=${encodeURIComponent(order.id)}"><span class="mono">${safe(displayRef(order.id))}</span> ${safe(orderSite(order))}</a>`).join('')}</div>`).join('')}</div>` : empty(t("No scheduled deliveries.", "Запланированных доставок нет."))}</section>`;
}
