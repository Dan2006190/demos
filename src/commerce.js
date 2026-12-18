import { t, languagePicker, contactEmail, salesPhone, tel } from './locale.ts';
import { cinematicHero } from './cinematic.js';
import { assortment, commercialStory, contactBlock, filmStory, packingStory } from './public-editorial.js';
import { localDate, productById, products, sites } from './data.ts';
import { priceFor, quote, stock } from './domain.ts';
import { badge, btn, demo, empty, heading, icon, label, link, money, number, option, safe, searchField } from './ui.js';

export const categories = [...new Set(products.map(product => product.category))];
const categoryLink = name => 'catalog?category=' + encodeURIComponent(name);
const categoryPictures = {
  [t('Cement', 'Цемент')]: 'cement',
  [t('Brick', 'Кирпич')]: 'brick',
  [t('AAC blocks', 'Газосиликатные блоки')]: 'aerated-concrete'
};

function publicLogo() {
  return `<a class="brand" href="#/">
    <img src="/assets/mark-ochre.svg" alt="" width="38" height="38">
    <span>${t("PROMRESERVE", "Промрезерв")}<small>${t("Construction materials · Alder Bay", "Стройматериалы · Тамбов")}</small></span>
  </a>`;
}

export function publicShell(view, state, page) {
  const count = state.carts.commerce.length;
  const nav = [['catalog',t("Catalog", "Каталог")], ['calculator',t("Calculator", "Калькулятор")], ['delivery',t("Delivery", "Доставка")], ['contacts',t("Contact", "Контакты")]];
  const links = nav.map(([path, text]) => `<a href="#/${path}" ${page === path ? 'aria-current="page"' : ''}>${text}</a>`).join('');
  return `<div class="public-shell">
    <header class="site-nav"><div class="wide nav-inner">
      ${publicLogo()}
      <nav id="public-menu" class="site-links" aria-label="${t("Main navigation", "Основная навигация")}">${links}<a class="mobile-cabinet" href="#/business">${t("B2B portal", "Кабинет B2B")}</a></nav>
      <div class="nav-actions">${languagePicker}
        <a class="cabinet" href="#/business">${t("B2B portal", "Кабинет B2B")}</a>
        <a class="cart-button" href="#/cart" aria-label="${t("Cart", "Корзина")}">${icon('cart', 20)}<span>${count}</span></a>
        <button class="public-burger" type="button" aria-label="${t("Menu", "Меню")}" aria-expanded="false" aria-controls="public-menu"><span aria-hidden="true"></span></button>
      </div>
    </div></header>
    <main id="content" tabindex="-1">${view}</main>
    ${footer()}
  </div>`;
}

function footer() {
  return `<footer class="footer"><div class="wide footer-inner"><div>${publicLogo()}<p>${t("Construction materials supply · Alder Bay, OR", "Поставка стройматериалов · Тамбов")}</p></div><div><a href="${tel(salesPhone)}">${salesPhone}</a><a href="mailto:${contactEmail}">${contactEmail}</a><span>${t("600 Sample Industrial Way", "бульвар Строителей, 6Б")}</span></div><div><a href="#/business">${t("B2B portal", "Кабинет для организаций")}</a><a href="#/control">${t("Operations console", "Система управления")}</a><span>${t("WEST DIGITAL portfolio demo", "Локальный прототип WEST DIGITAL")}</span></div></div></footer>`;
}

export function home() {
  return `${cinematicHero()}
    <div class="cinematic-bridge">${assortment()}</div>
    <div class="operations-story">
      ${filmStory('warehouse')}
      ${packingStory()}
      ${filmStory('logistics')}
    </div>
    ${commercialStory()}
    ${contactBlock()}`;
}

export function catalog(state, filters) {
  return `<section class="wide section catalog-page">
    ${heading(t("Prices and availability", "Прайс и наличие"), t("Construction materials catalog", "Каталог стройматериалов"), t("Browse by category or search by product name or SKU.", "Выберите категорию или найдите товар по названию и артикулу."), link('calculator',t("Estimate masonry", "Рассчитать кладку"),'secondary','calc'))}
    <div class="category-strip">${['', ...categories].map(name => `<a class="${name === filters.category ? 'selected' : ''}" href="#/${name ? categoryLink(name) : 'catalog'}">${name || t("All", "Всё")}</a>`).join('')}</div>
    <form class="filters" data-form="catalog">${searchField('query', filters.query, t("Product name or SKU", "Название или артикул"))}
      ${label(t("Availability", "Наличие"), `<select name="available">${option('', t("All", "Всё"), filters.available)}${option('yes', t("In stock", "В наличии"), filters.available)}${option('low', t("Low stock", "Низкий остаток"), filters.available)}</select>`)}
      ${label(t("Sort by", "Сортировка"), `<select name="sort">${option('name',t("Product name", "По названию"),filters.sort)}${option('cheap',t("Price: low to high", "Сначала дешевле"),filters.sort)}${option('expensive',t("Price: high to low", "Сначала дороже"),filters.sort)}${option('stock',t("Available stock", "По остатку"),filters.sort)}</select>`)}
    </form>
    <div class="catalog-result-bar"><span class="demo"><i></i>${t(" Sample prices and inventory", " Демонстрационные цены и остатки")}</span>${btn(t("Clear filters", "Сбросить фильтры"),'clear-catalog','','subtle')}</div>
    <div id="catalog-results">${catalogResults(state, filters)}</div>
  </section>`;
}
export function catalogResults(state, filters) {
  const query = filters.query.trim().toLowerCase();
  const items = products.filter(product => {
    const { available } = stock(state, product.id);
    return (!filters.category || product.category === filters.category) &&
      (!query || `${product.name} ${product.id} ${product.detail}`.toLowerCase().includes(query)) &&
      (!filters.available || (filters.available === 'yes' ? available > 0 : available < product.min));
  });
  const sorters = {
    name: (a, b) => a.name.localeCompare(b.name, 'ru'),
    cheap: (a, b) => a.price - b.price, expensive: (a, b) => b.price - a.price,
    stock: (a, b) => stock(state, b.id).available - stock(state, a.id).available
  };
  items.sort(sorters[filters.sort] ?? sorters.name);
  return `<p class="muted result-count">${t("Matching items: ", "Позиций в выборке: ")}${items.length}</p>${items.length ? `<div class="products">${items.map(product => {
    const photo = categoryPictures[product.category];
    const available = stock(state, product.id).available;
    const cartQty = state.carts.commerce.find(item => item.id === product.id)?.qty ?? 0;
    return `<article class="product">
      <div class="product-media">${photo ? `<img loading="lazy" src="/assets/categories/${photo}.webp" alt="">` : icon('layers', 46)}</div>
      <div class="product-body"><span class="product-reference">${product.id} / ${product.category}</span><h2>${product.name}</h2><p>${product.detail}</p>
      ${badge(available ? t("Available ", "Доступно ") + number(available) + ' ' + product.unit : t("Out of stock", "Нет в наличии"), available ? 'good' : 'warn')}
      <div class="price"><strong>${money(product.price)}</strong><span> / ${product.unit}</span></div>
      <form class="product-add" data-form="add" data-id="${product.id}"><input type="number" min="1" max="${Math.max(1, available - cartQty)}${t("\" value=\"1\" aria-label=\"Quantity: ", "\" value=\"1\" aria-label=\"Количество: ")}${product.name}" ${available <= cartQty ? 'disabled' : ''}><button class="btn primary" ${available <= cartQty ? 'disabled' : ''}>${icon('cart', 17)}${t("Add to cart", "В корзину")}</button></form>
      ${cartQty ? `<a class="inline-link" href="#/cart">${t("In cart ", "В корзине ")}${number(cartQty)} ${product.unit}</a>` : ''}
      </div></article>`;
  }).join('')}</div>` : empty(t("No products match these filters.", "Товары по заданным условиям не найдены."))}`;
}

function calcField(name, title, unit, value, step, min = step, max = '') {
  return `<label class="field calc-field"><span>${title}</span>
    <span class="qty-box"><input name="${name}" type="number" inputmode="decimal" step="${step}" min="${min}" ${max ? `max="${max}"` : ''} value="${safe(value)}" aria-label="${title}, ${unit}" required><span aria-hidden="true">${unit}</span></span>
  </label>`;
}

export function calculator(calc, result, error = '') {
  const materials = products.filter(product => product.dimensions);
  return `<div class="calculator-surface"><section class="wide section calculator-page">
    ${heading(t("Purchase planning", "Планирование закупки"), t("Masonry calculator", "Калькулятор кладки"), t("Estimate brick or block quantities from the dimensions of walls and openings.", "Рассчитайте объём кирпича или блоков по размерам стен и проёмов."), demo)}
    <div class="calc-workspace"><form class="calc-form" data-form="calc">
      <div class="calc-step"><fieldset>
        <legend class="step-title"><span aria-hidden="true">01</span>${t(" Material", " Материал")}</legend>
        <div class="choices">
          ${materials.map(product => `<label class="choice">
            <input type="radio" name="id" value="${product.id}" ${product.id === calc.id ? 'checked' : ''}>
            <span class="choice-body"><b>${product.name}</b><small>${product.dimensions.join(' × ')}${t(" mm · ", " мм · ")}${money(product.price)} / ${product.unit}</small></span>
          </label>`).join('')}
        </div>
      </fieldset></div>
      <div class="calc-step"><fieldset>
        <legend class="step-title"><span aria-hidden="true">02</span>${t(" Wall dimensions", " Геометрия кладки")}</legend>
        <div class="calc-fields">
          ${calcField('length', t("Total length", "Суммарная длина"), t("m", "м"), calc.length, '.01')}
          ${calcField('height', t("Height", "Высота"), t("m", "м"), calc.height, '.01')}
          ${calcField('thickness', t("Thickness", "Толщина"), t("m", "м"), calc.thickness, '.001')}
          ${calcField('openings', t("Openings area", "Площадь проёмов"), t("m²", "м²"), calc.openings, '.01', 0)}
        </div>
      </fieldset></div>
      <div class="calc-step"><fieldset>
        <legend class="step-title"><span aria-hidden="true">03</span>${t(" Material allowance", " Запас материала")}</legend>
        <div class="qty-row">
          <input type="range" min="0" max="50" step=".1" value="${safe(calc.margin)}${t("\" aria-label=\"Material allowance, percent\" aria-describedby=\"reserve-hint\" data-margin-range>\n          ", "\" aria-label=\"Запас материала, проценты\" aria-describedby=\"reserve-hint\" data-margin-range>\n          ")}${calcField('margin', t("Allowance", "Запас"), '%', calc.margin, '.1', 0, 50)}
        </div>
        <p class="calc-hint" id="reserve-hint">${t("Move the slider or enter a value from 0% to 50%.", "Передвиньте ползунок или введите точное значение от 0 до 50%.")}</p>
      </fieldset></div>
      <div class="calc-step"><details ${materials.find(product => product.id === calc.id)?.dimensions.some((value, index) => value !== calc.dimensions[index]) ? 'open' : ''}>
        <summary class="step-title"><span aria-hidden="true">04</span>${t(" Unit dimensions ", " Размеры изделия ")}${icon('plus', 18)}</summary>
        <div class="calc-fields calc-dimensions">${[t("Length", "Длина"), t("Width", "Ширина"), t("Height", "Высота")].map((title, index) => calcField('d' + index, title + t(" per unit", " изделия"), t("mm", "мм"), calc.dimensions[index], '1', 1, 2000)).join('')}</div>
        <p class="calc-hint">${t("Use the selected product’s dimensions to add this estimate to the cart.", "Для переноса расчёта в корзину используйте размеры выбранного товара.")}</p>
      </details></div>
      <button class="btn secondary">${icon('calc', 18)}${t("Calculate", "Рассчитать")}</button>
    </form><aside class="calc-result" tabindex="-1" aria-label="${t("Estimate result", "Результат расчёта")}">
      <div class="calc-result-body">${calculatorResult(calc.id, result, error)}</div>
      <p class="public-sr-only" role="status" data-calc-status></p>
    </aside></div>
  </section></div>`;
}

export function calculatorResult(id, result, error = '') {
  const material = productById(id);
  return `<p class="eyebrow">${t("Preliminary estimate", "Предварительный расчёт")}</p>
    ${error ? `<p class="calc-material">${material.name}</p><p class="calc-error">${safe(error)}</p>` : result ? `
      <h2><span class="calc-value" data-metric="quantity">${number(result.qty, 0)}</span> <span class="calc-unit">${t("units", "шт.")}</span></h2>
      <p class="calc-material">${material.name}</p>
      <dl class="facts-list">
        <div><dt>${t("Wall volume excluding openings", "Объём стен без проёмов")}</dt><dd>${number(result.volume, 3)}${t(" m³", " м³")}</dd></div>
        <div><dt>${t("Material volume including allowance", "Объём изделий с запасом")}</dt><dd>${number(result.materialVolume, 3)}${t(" m³", " м³")}</dd></div>
        <div><dt>${t("Weight", "Масса")}</dt><dd>${result.kg === null ? t("No results", "Нет данных") : number(result.kg) + t(" kg", " кг")}</dd></div>
      </dl>
      <div class="calc-cost"><span>${t("Material cost", "Стоимость материалов")}</span><strong class="calc-value" data-metric="cost">${result.cost === null ? t("No results", "Нет данных") : money(result.cost)}</strong></div>
      <p class="calc-note">${t("Excludes mortar joints and bond patterns. Quantities round up to whole units. Delivery is estimated at checkout.", "Без швов и перевязки. Количество округлено вверх. Доставка рассчитывается при оформлении.")}</p>
      ${result.cost !== null ? btn(t("Add estimate to cart", "Добавить расчёт в корзину"), 'calc-add', '', 'primary') : t("<p>Restore the catalog dimensions to order this product.</p>", "<p>Для заказа верните размеры из каталога.</p>")}`
      : `<p class="calc-material">${material.name}</p><p class="calc-error">${t("Check the masonry dimensions to generate a preliminary estimate.", "Проверьте параметры кладки для предварительного расчёта.")}</p>`}`;
}

export function cart(state, channel, form, business = false) {
  const lines = state.carts[channel];
  const rates = quote(lines, channel, form.method, form.distance);
  return `<section class="${business ? '' : 'wide section'}">${heading(business ? t("Company purchases", "Закупки организации") : t("Checkout", "Оформление"), business ? t("New purchase", "Новая закупка") : t("Cart and fulfillment", "Корзина и доставка"), t("Review your order and choose a fulfillment date.", "Соберите заказ и назначьте дату получения."), demo)}
    ${lines.length ? `<div class="split cart-grid"><div class="panel cart-panel">
      <div class="panel-title"><h2>${t("Order items", "Состав заказа")}</h2>${link('catalog',t("Browse catalog", "В каталог"),'secondary')}</div>
      ${lines.map(line => {
        const product = productById(line.id);
        const available = stock(state, line.id).available;
        return `<div class="cart-row"><div><b>${product.name}</b><span class="muted">${product.id} · ${money(priceFor(line.id, channel))} / ${product.unit}${t(" · available ", " · доступно ")}${available}</span></div>
          <form data-form="qty" data-id="${line.id}"><input type="number" value="${line.qty}" min="1" max="${available}${t("\" aria-label=\"Quantity ", "\" aria-label=\"Количество ")}${product.name}" required><button class="btn secondary">${t("Save", "Сохранить")}</button></form>
          <div class="cart-line-end"><strong>${money(priceFor(line.id, channel) * line.qty)}</strong>${btn(icon('close',17), 'remove', `data-id="${product.id}${t("\" aria-label=\"Remove ", "\" aria-label=\"Удалить ")}${product.name}"`, 'icon-btn')}</div></div>`;
      }).join('')}
    </div><form class="panel form-panel" data-form="checkout"><h2>${t("Order fulfillment", "Получение заказа")}</h2>
      ${label(t("Method", "Способ"), `<select name="method">${option('delivery',t("Job-site delivery", "Доставка на объект"),form.method)}${option('pickup',t("Pickup", "Самовывоз"),form.method)}</select>`)}
      ${business ? label(t("Job site", "Объект"), `<select name="site" required>${option('', t("Select a job site", "Выберите объект"),form.site)}${sites.map(site => option(site.id, site.name, form.site)).join('')}</select>`) : ''}
      <div id="delivery-fields" ${form.method === 'pickup' ? 'hidden' : ''}>${label(t("Job-site address", "Адрес объекта"), `<${t("input name=\"address\" placeholder=\"Street address and city\" value=\"", "input name=\"address\" placeholder=\"Город, улица, номер\" value=\"")}${safe(form.address)}" minlength="5" maxlength="160" ${form.method === 'delivery' ? 'required' : ''}>`)}
      ${label(t("Distance from warehouse, km", "Расстояние от склада, км"), `<input type="number" name="distance" min="0" max="500" step="1" value="${safe(form.distance)}">`)}</div>
      ${label(t("Fulfillment date", "Дата получения"), `<input type="date" name="date" min="${localDate()}" value="${safe(form.date)}" required>`)}
      <div id="cart-quote">${cartQuote(rates)}</div>
      <button class="btn primary">${t("Place demo order", "Оформить демозаказ")}</button><small class="muted">${t("This order is saved only in this browser.", "Заказ сохранится только в этом браузере.")}</small>
    </form></div>` : `<div class="panel">${empty(t("Your cart is empty.", "Корзина пока пуста."))}${link(business ? 'business/catalog' : 'catalog', t("Browse materials", "Выбрать материалы"))}</div>`}
  </section>`;
}
export const cartQuote = rates => `<dl class="facts-list"><div><dt>${t("Materials", "Материалы")}</dt><dd>${money(rates.cost)}</dd></div><div><dt>${t("Weight", "Масса")}</dt><dd>${number(rates.kg)}${t(" kg", " кг")}</dd></div><div><dt>${t("Estimated delivery", "Доставка, предварительно")}</dt><dd>${money(rates.freight)}</dd></div><div class="total"><dt>${t("Total", "Итого")}</dt><dd>${money(rates.total)}</dd></div></dl>`;

export function information(page) {
  if (page === 'contacts') return `<div class="contact-page"><div class="wide section">
    ${heading(t("PROMRESERVE · Alder Bay", "Промрезерв · Тамбов"), t("Contact", "Контакты"), t("Warehouse pickup and job-site delivery for construction teams.", "Склад, самовывоз и поставки для строительных организаций."))}
  </div>${contactBlock()}<div class="wide estimate-invite">
    <div><h2>${t("Contractor supply", "Поставки организациям")}</h2></div><div><p>${t("Build material specifications and track deliveries by job site.", "Собирайте спецификации и отслеживайте поставки по своим объектам.")}</p>${link('business', t("B2B portal", "Кабинет B2B"), 'secondary', 'arrow')}</div>
  </div></div>`;
  return `<div class="delivery-page"><div class="wide section">${heading(t("Alder Bay and the surrounding area", "Тамбов и Тамбовская область"), t("Delivery and pickup", "Доставка и самовывоз"), t("Choose delivery to your job site or pick up from the depot.", "Выберите поставку на объект или заберите партию со склада."))}</div>
    ${filmStory('logistics', false)}
    <section class="wide delivery-details">
      <article><h2>${t("Job-site delivery", "Доставка на объект")}</h2><p>${t("The estimate depends on cargo weight, distance, and material type. Transport and unloading are arranged before dispatch.", "Предварительная стоимость зависит от массы, расстояния и вида груза. Транспорт и условия разгрузки согласуются перед отгрузкой.")}</p>${link('catalog', t("Browse materials", "Подобрать материалы"), 'primary', 'arrow')}</article>
      <article><h2>${t("Pickup", "Самовывоз")}</h2><p>${t("600 Sample Industrial Way, Alder Bay, OR. In a live setup, sales would confirm your pickup window.", "Тамбов, бульвар Строителей, 6Б. Согласуйте дату и время получения с отделом продаж.")}</p>${link('contacts', t("Depot contacts", "Контакты базы"), 'secondary', 'arrow')}</article>
    </section></div>`;
}
