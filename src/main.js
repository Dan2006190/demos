import { t, displayRef, displayAddress, displayCategory, exportMoney } from './locale.ts';
import { connectHero } from './cinematic.js';
import { connectPublic } from './public-editorial.js';
import { connectWorkspace } from './workspace.js';
import './styles.css';
import { cells, localDate, productById, sites } from './data.ts';
import { addCart, advance, assignTruck, checkout, estimate, inventory, priceFor, purchase, quote, receivePurchase, repeatOrder, setCart } from './domain.ts';
import { localRepository, mutate, storageKey } from './store.ts';
import { calculator, calculatorResult, cart, cartQuote, catalog, catalogResults, home, information, publicShell } from './commerce.js';
import { analytics, controlShell, inventoryResults, inventoryView, logistics, orderResults, ordersView, overview, purchases, warehouse, warehouseCell, warehouseMap } from './control.js';
import { businessCalendar, businessCatalog, businessOrderResults, businessOrders, businessOverview, businessShell, objectsView } from './business.js';
import { empty, heading, link, money, number, safe } from './ui.js';

const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const repository = localRepository(localStorage);
const freshCheckout = () => ({ method: 'delivery', address: '', date: localDate(1), distance: 18, site: '' });
const forms = { commerce: freshCheckout(), business: freshCheckout() };
const initialCatalogFilters = { category: '', query: '', available: '', sort: 'name' };
const catalogFilters = { ...initialCatalogFilters };
const orderFilters = { query: '', status: '', sort: 'recent' };
const businessFilters = { query: '', status: '', site: '', channel: 'business' };
const stockFilters = { query: '', mode: '' };
const selection = { cell: 'B-02', zone: '', query: '' };
let calc = { id: 'BLK-500', length: 10, height: 3, thickness: .3, openings: 3, margin: 5, dimensions: [600,300,200] };
let calculation = estimate(calc);
let calcError = '';
let cleanup = () => {};
let timer = 0;
let confirmAction = null;
let route;

function readRoute() {
  const [path = '', search = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [mode = '', page = ''] = path.split('/');
  return { mode, page, params: new URLSearchParams(search), path };
}
function go(path) { location.hash = '#/' + path; }
const channel = () => route.mode === 'business' ? 'business' : 'commerce';
function tell(message, danger = false) {
  notice.className = danger ? 'is-error active' : 'active';
  notice.textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => { notice.className = ''; notice.textContent = ''; }, 4600);
}
function command(update) {
  return navigator.locks
    ? navigator.locks.request(storageKey, () => mutate(repository, update))
    : Promise.resolve().then(() => mutate(repository, update));
}
function selectedOrder(state) { return state.orders.find(order => order.id === route.params.get('id')); }
function applyRouteFilters() {
  if (route.mode === 'catalog') catalogFilters.category = displayCategory(route.params.get('category') ?? '');
  if (route.mode === 'control') {
    if (route.page === 'orders') orderFilters.status = route.params.get('status') ?? '';
    if (route.page === 'warehouse') {
      const cell = route.params.get('cell');
      if (cells.includes(cell)) selection.cell = cell;
      if (route.params.has('q')) selection.query = route.params.get('q');
    }
  }
  if (route.mode === 'business' && route.params.has('site')) {
    const site = sites.find(item => item.id === route.params.get('site'));
    if (site) Object.assign(forms.business, { site: site.id, address: site.address });
  }
}
function missing() { return `<section class="wide section">${heading(t("PROMRESERVE", "Промрезерв"),t("Page not found", "Страница не найдена"))}${link('',t("Go to homepage", "На главную"))}</section>`; }
function render(navigate = false) {
  cleanup();
  route = readRoute();
  if (navigate) applyRouteFilters();
  if (route.mode === 'content') return;
  let state;
  try { state = repository.read(); }
  catch (error) {
    app.innerHTML = `<section class="wide section">${heading(t("Local data", "Локальные данные"),t("The demo could not load", "Не удалось открыть демо"),safe(error.message))}<button class="btn primary" data-action="reset">${t("Reset demo", "Сбросить демонстрацию")}</button></section>`;
    return;
  }
  const order = selectedOrder(state);
  if (route.mode === 'control') {
    const views = { '': () => overview(state), orders: () => ordersView(state, orderFilters, order), stock: () => inventoryView(state, stockFilters),
      warehouse: () => warehouse(state, selection), purchases: () => purchases(state), logistics: () => logistics(state, order, route.params.get('status') ?? ''),
      analytics: () => analytics(state) };
    app.innerHTML = controlShell(Object.hasOwn(views, route.page) ? views[route.page]() : missing(), route.page);
  } else if (route.mode === 'business') {
    const site = sites.find(item => item.id === route.params.get('id'));
    const views = { '': () => businessOverview(state), objects: () => objectsView(state, site), orders: () => businessOrders(state, order, businessFilters, route.params.get('created') === '1'),
      catalog: () => businessCatalog(state, forms.business.site), calendar: () => businessCalendar(state), cart: () => cart(state,'business',forms.business,true) };
    app.innerHTML = businessShell(Object.hasOwn(views, route.page) ? views[route.page]() : missing(),route.page,state);
  } else {
    const views = { '': home, catalog: () => catalog(state,catalogFilters), calculator: () => calculator(calc,calculation,calcError),
      cart: () => cart(state,'commerce',forms.commerce), delivery: () => information('delivery'), contacts: () => information('contacts'),
      success: () => order ? `<section class="wide section"><div class="panel success">${heading(t("Demo order saved", "Демозаказ сохранён"),`${t("Order ", "Заказ ")}${safe(displayRef(order.id))}${t(" placed", " оформлен")}`,t("Open the order in the operations console to confirm it and reserve stock.", "Откройте карточку в системе управления, чтобы подтвердить заказ и зарезервировать материалы."))}<div class="actions">${link('control/orders?id='+encodeURIComponent(order.id),t("Open in operations console", "Открыть в системе управления"))}${link('business/orders?id='+encodeURIComponent(order.id),t("View status in the B2B portal", "Статус в кабинете B2B"),'secondary')}</div></div></section>` : missing() };
    app.innerHTML = publicShell(Object.hasOwn(views, route.mode) ? views[route.mode]() : missing(), state, route.mode);
  }
  app.insertAdjacentHTML('beforeend', `<dialog id="confirm-dialog" aria-labelledby="confirm-title"><form method="dialog"><h2 id="confirm-title"></h2><p id="confirm-summary"></p><div class="actions"><button class="btn secondary" value="no" autofocus>${t("Back", "Назад")}</button><button class="btn primary" value="yes">${t("Confirm", "Подтвердить")}</button></div></form></dialog>`);
  app.querySelector('dialog').addEventListener('close', event => {
    const execute = confirmAction;
    confirmAction = null;
    if (event.target.returnValue === 'yes' && execute) execute().catch(error => tell(error.message,true));
  });
  const disposeHero = connectHero();
  const disposePublic = connectPublic();
  const disposeWorkspace = connectWorkspace();
  cleanup = () => { disposeHero(); disposePublic(); disposeWorkspace(); };
  const headingText = app.querySelector('h1')?.innerText?.trim().replace(/\s+/g,' ');
  document.title = (headingText ? headingText + ' — ' : '') + t("PROMRESERVE", "Промрезерв");
  if (navigate) {
    window.scrollTo(0,0);
    if (location.hash) document.querySelector('#content')?.focus({ preventScroll: true });
  }
}
function ask(title, text, callback) {
  const dialog = app.querySelector('dialog');
  if (!dialog) { callback().catch(error => tell(error.message,true)); return; }
  dialog.querySelector('h2').textContent = title;
  dialog.querySelector('p').textContent = text;
  confirmAction = callback;
  dialog.returnValue = '';
  dialog.showModal();
}
const formData = form => Object.fromEntries(new FormData(form));
function filter(form) {
  const values = formData(form);
  const state = repository.read();
  switch (form.dataset.form) {
    case 'catalog': Object.assign(catalogFilters, values); document.querySelector('#catalog-results').innerHTML = catalogResults(state,catalogFilters); return true;
    case 'business-orders': Object.assign(businessFilters, values); document.querySelector('#business-order-results').innerHTML = businessOrderResults(state,businessFilters); return true;
    case 'orders': Object.assign(orderFilters, values); document.querySelector('#order-results').innerHTML = orderResults(state,orderFilters); return true;
    case 'stock': Object.assign(stockFilters, values); document.querySelector('#stock-results').innerHTML = inventoryResults(state,stockFilters); return true;
    case 'warehouse': Object.assign(selection, values); document.querySelector('#map-results').innerHTML = warehouseMap(state,selection); return true;
    case 'logistics': go('control/logistics?status='+encodeURIComponent(values.status)); return true;
    default: return false;
  }
}
function readCalc(form) {
  const data = formData(form);
  return { id: data.id, length: Number(data.length), height: Number(data.height), thickness: Number(data.thickness),
    openings: Number(data.openings), margin: Number(data.margin), dimensions: [Number(data.d0),Number(data.d1),Number(data.d2)] };
}
function refreshCalc(form) {
  calc = readCalc(form);
  if (!form.matches(':valid')) {
    calculation = null;
    calcError = '';
    return;
  }
  try { calculation = estimate(calc); calcError = ''; }
  catch (error) { calculation = null; calcError = error.message; }
}
function announceCalcResult() {
  const status = app.querySelector('[data-calc-status]');
  const summary = calculation
    ? number(calculation.qty, 0) + t(" units", " шт.") + (calculation.cost === null ? '' : ' · ' + money(calculation.cost))
    : calcError || t("Check the masonry dimensions.", "Проверьте параметры кладки.");
  if (status.textContent !== summary) status.textContent = summary;
}

function showCalcResult(form, announce = false) {
  refreshCalc(form);
  const result = app.querySelector('.calc-result');
  const body = result.querySelector('.calc-result-body');
  const next = calculatorResult(calc.id, calculation, calcError);
  const key = JSON.stringify([calc.id, calculation, calcError]);
  if (body.dataset.result !== key) {
    const previous = new Map([...body.querySelectorAll('[data-metric]')].map(el => [el.dataset.metric, el.textContent]));
    body.innerHTML = next;
    body.dataset.result = key;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const value of body.querySelectorAll('[data-metric]')) {
        if (previous.get(value.dataset.metric) === value.textContent) continue;
        value.animate([
          { clipPath: 'inset(78% 0 0)', transform: 'translateY(.24em)' },
          { clipPath: 'inset(-12% 0 -15%)', transform: 'translateY(0)' }
        ], { duration: 340, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    }
  }
  if (announce) announceCalcResult();
  return result;
}
function updateQuote(form) {
  const values = formData(form);
  const info = forms[channel()];
  if (values.site && values.site !== info.site) {
    const site = sites.find(item => item.id === values.site);
    form.elements.address.value = site?.address ?? '';
    values.address = form.elements.address.value;
  }
  Object.assign(info, values, { distance: Number(values.distance) });
  const delivery = info.method === 'delivery';
  form.querySelector('#delivery-fields').hidden = !delivery;
  form.elements.address.required = delivery;
  form.querySelector('#cart-quote').innerHTML = cartQuote(quote(repository.read().carts[channel()],channel(),info.method,info.distance));
}
function refreshAfter(message) { render(); tell(message); }

app.addEventListener('input', event => {
  const input = event.target;
  const form = input.closest('form[data-form]');
  if (!form) return;
  if (input.name === 'query' && input.tagName === 'INPUT') filter(form);
  if (form.dataset.form === 'checkout' && input.tagName === 'INPUT') updateQuote(form);
  if (form.dataset.form === 'calc' && input.tagName === 'INPUT' && input.type !== 'radio') {
    const margin = form.elements.margin;
    const range = form.querySelector('[data-margin-range]');
    const hint = form.querySelector('#reserve-hint');
    if (input === range) margin.value = range.value;
    if (input === margin && margin.validity.valid) range.value = margin.value;
    const invalidMargin = !margin.validity.valid;
    hint.classList.toggle('warn', invalidMargin);
    hint.textContent = invalidMargin ? t("Enter an allowance from 0% to 50%.", "Введите запас от 0 до 50%.") : t("Move the slider or enter a value from 0% to 50%.", "Передвиньте ползунок или введите точное значение от 0 до 50%.");
    showCalcResult(form);
  }
});
app.addEventListener('change', event => {
  const input = event.target;
  const form = input.closest('form[data-form]');
  if (form?.dataset.form === 'calc' && input.name === 'id') {
    const material = productById(input.value);
    material.dimensions.forEach((value,i) => { form.elements['d'+i].value = String(value); });
    form.elements.thickness.value = String(material.dimensions[1] / 1000);
    showCalcResult(form, true);
    return;
  }
  if (form?.dataset.form === 'calc') {
    announceCalcResult();
    return;
  }
  if (!form || input.tagName !== 'SELECT') return;
  if (filter(form)) return;
  if (form.dataset.form === 'checkout') updateQuote(form);
  if (form.dataset.form === 'inventory' && input.name === 'command') {
    form.querySelector('#move-to').hidden = input.value !== 'move';
    form.querySelector('#op-qty').textContent = ['adjust','count'].includes(input.value) ? t("Counted quantity", "Фактическое количество") : t("Quantity", "Количество");
  }
});
app.addEventListener('invalid', event => {
  if (event.target.form?.dataset.form !== 'calc') return;
  const group = event.target.closest('details');
  if (group) group.open = true;
}, true);
app.addEventListener('submit', async event => {
  const form = event.target;
  const kind = form.dataset.form;
  if (!kind) return;
  event.preventDefault();
  try {
    if (filter(form)) return;
    if (kind === 'calc') {
      const result = showCalcResult(form, true);
      result.focus({ preventScroll: true });
      result.scrollIntoView({ block: 'nearest' });
    }
    if (kind === 'add') {
      await command(state => addCart(state,channel(),form.dataset.id,Number(form.querySelector('input').value)));
      refreshAfter(t("Material added.", "Материал добавлен."));
    }
    if (kind === 'qty') {
      await command(state => setCart(state,channel(),form.dataset.id,Number(form.querySelector('input').value)));
      refreshAfter(t("Quantity updated.", "Количество сохранено."));
    }
    if (kind === 'checkout') {
      updateQuote(form);
      form.querySelector('button').disabled = true;
      const order = await command(state => checkout(state, { channel: channel(), ...forms[channel()] }));
      const receipt = order.channel === 'business' ? 'business/orders?created=1&id=' : 'success?id=';
      go(receipt+encodeURIComponent(order.id));
      tell(t("Demo order placed.", "Демонстрационный заказ оформлен."));
    }
    if (kind === 'truck') {
      await command(state => assignTruck(state,form.dataset.id,formData(form).truck));
      refreshAfter(t("Vehicle assigned.", "Транспорт назначен."));
    }
    if (kind === 'inventory') {
      const values = formData(form);
      await command(state => inventory(state,values.command,values.product,values.from,values.to,Number(values.qty)));
      refreshAfter(t("Warehouse transaction posted.", "Складская операция проведена."));
    }
  } catch (error) {
    const submit = form.querySelector('button');
    if (submit) submit.disabled = false;
    tell(error.message,true);
  }
});
function exportCsv(lines, file) {
  const values = [[t("Demo data", "Демонстрационные данные")],['SKU',t("Product", "Товар"),t("Unit", "Единица"),t("Quantity", "Количество"),t("Unit price, USD", "Цена, руб."),t("Amount, USD", "Сумма, руб.")],
    ...lines.map(line => [line.id,productById(line.id).name,productById(line.id).unit,line.qty,exportMoney(line.price),exportMoney(line.qty * line.price)])];
  const csv = '\ufeff' + values.map(row => row.map(value => '"' + String(value).replaceAll('"','""') + '"').join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const anchor = Object.assign(document.createElement('a'), { href: url, download: file });
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const actions = {
  'clear-catalog'() {
    Object.assign(catalogFilters, initialCatalogFilters);
    if (route.params.has('category')) go('catalog');
    else render();
    if (!route.params.has('category')) app.querySelector('[data-action="clear-catalog"]').focus({ preventScroll: true });
  },
  async remove(target) { await command(state => setCart(state,channel(),target.dataset.id,0)); refreshAfter(t("Item removed.", "Позиция удалена.")); },
  async 'calc-add'() {
    if (!calculation || calculation.cost === null) return;
    await command(state => addCart(state,'commerce',calc.id,calculation.qty));
    go('cart'); tell(t("Estimate added to the cart.", "Расчёт добавлен в корзину."));
  },
  async advance(target) {
    await command(state => advance(state,target.dataset.id,target.dataset.step)); refreshAfter(t("Order status updated.", "Статус заказа обновлён."));
  },
  cancel(target) {
    ask(t("Cancel this order?", "Отменить заказ?"), t("Reserved stock will be released. On-hand quantities will stay the same.", "Резерв будет освобождён. Физические остатки сохранятся."), async () => {
      await command(state => advance(state,target.dataset.id,'cancel')); refreshAfter(t("Order canceled. Stock reservation released.", "Заказ отменён. Резерв освобождён."));
    });
  },
  reset() {
    ask(t("Reset this demo?", "Сбросить демонстрацию?"), t("Local orders, carts, and inventory transactions will be reset to the original sample data.", "Локальные заказы, корзины и складские операции будут заменены исходными демонстрационными данными."), async () => {
      if (navigator.locks) await navigator.locks.request(storageKey, () => repository.reset());
      else repository.reset();
      Object.assign(forms.commerce,freshCheckout());
      Object.assign(forms.business,freshCheckout());
      go('control'); refreshAfter(t("Original demo data restored.", "Исходные данные восстановлены."));
    });
  },
  cell(target) {
    selection.cell = target.dataset.id;
    const state = repository.read();
    document.querySelector('#map-results').innerHTML = warehouseMap(state,selection);
    document.querySelector('#cell-detail').innerHTML = warehouseCell(state,selection);
    document.querySelector(`.iso-cell[data-id="${selection.cell}"]`).focus();
  },
  async purchase(target) {
    await command(state => purchase(state,target.dataset.id,Number(target.dataset.qty)));
    refreshAfter(t("Demo purchase created.", "Демо-закупка создана."));
  },
  async 'receive-purchase'(target) {
    await command(state => receivePurchase(state,target.dataset.id));
    refreshAfter(t("Purchase received. Stock updated.", "Закупка принята, остатки обновлены."));
  },
  async repeat(target) {
    await command(state => {
      const order = state.orders.find(item => item.id === target.dataset.id);
      if (!order) throw new Error(t("Order not found.", "Заказ не найден."));
      repeatOrder(state,'business',order);
      Object.assign(forms.business,{site:order.site,address:displayAddress(order.address)});
    });
    go('business/cart'); tell(t("Order copied to the purchase draft.", "Заказ добавлен в закупку."));
  },
  'csv-order'(target) {
    const order = repository.read().orders.find(item => item.id === target.dataset.id);
    if (order) exportCsv(order.lines,t("Specification ", "Спецификация ")+displayRef(order.id)+'.csv');
  },
  'csv-cart'() {
    const lines = repository.read().carts.business.map(line => ({...line,price:priceFor(line.id,'business')}));
    if (lines.length) exportCsv(lines,t("Demo specification.csv", "Демонстрационная спецификация.csv"));
  }
};
app.addEventListener('click', async event => {
  const target = event.target.closest('button[data-action]');
  if (!target) return;
  try { await actions[target.dataset.action]?.(target); }
  catch (error) { tell(error.message,true); }
});
document.querySelector('.skip').addEventListener('click', event => { event.preventDefault(); document.querySelector('#content')?.focus(); });
addEventListener('hashchange', () => render(true));
addEventListener('storage', event => { if (event.key === storageKey || event.key === null) render(); });
if (!location.hash) history.replaceState(null,'','#/');
render(true);
