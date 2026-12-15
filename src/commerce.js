import { cinematicHero } from './cinematic.js';
import { assortment, contactBlock, filmStory, masked } from './public-editorial.js';
import { localDate, productById, products, sites } from './data.ts';
import { priceFor, quote, stock } from './domain.ts';
import { badge, btn, demo, empty, heading, icon, label, link, money, number, option, safe, searchField } from './ui.js';

export const categories = [...new Set(products.map(product => product.category))];
const categoryLink = name => 'catalog?category=' + encodeURIComponent(name);
const categoryPictures = { Цемент: 'cement', Кирпич: 'brick', 'Газосиликатные блоки': 'aerated-concrete' };

function publicLogo() {
  return `<a class="brand" href="#/">
    <img src="/assets/mark-ochre.svg" alt="" width="38" height="38">
    <span>Промрезерв<small>Стройматериалы · Тамбов</small></span>
  </a>`;
}

export function publicShell(view, state, page) {
  const count = state.carts.commerce.length;
  const nav = [['catalog','Каталог'], ['calculator','Калькулятор'], ['delivery','Доставка'], ['contacts','Контакты']];
  const links = nav.map(([path, text]) => `<a href="#/${path}" ${page === path ? 'aria-current="page"' : ''}>${text}</a>`).join('');
  return `<div class="public-shell">
    <header class="site-nav"><div class="wide nav-inner">
      ${publicLogo()}
      <nav id="public-menu" class="site-links" aria-label="Основная навигация">${links}<a class="mobile-cabinet" href="#/business">Кабинет B2B</a></nav>
      <div class="nav-actions">
        <a class="cabinet" href="#/business">Кабинет B2B</a>
        <a class="cart-button" href="#/cart" aria-label="Корзина">${icon('cart', 20)}<span>${count}</span></a>
        <button class="public-burger" type="button" aria-label="Меню" aria-expanded="false" aria-controls="public-menu"><span aria-hidden="true"></span></button>
      </div>
    </div></header>
    <main id="content" tabindex="-1">${view}</main>
    ${footer()}
  </div>`;
}

function footer() {
  return `<footer class="footer"><div class="wide footer-inner"><div>${publicLogo()}<p>Поставка стройматериалов · Тамбов</p></div><div><a href="tel:+74752633116">+7 (4752) 63-31-16</a><a href="mailto:promrest@mail.ru">promrest@mail.ru</a><span>бульвар Строителей, 6Б</span></div><div><a href="#/business">Кабинет для организаций</a><a href="#/control">Система управления</a><span>Локальный прототип WEST DIGITAL</span></div></div></footer>`;
}

export function home() {
  return `${cinematicHero()}
    <div class="cinematic-bridge">${assortment()}</div>
    ${filmStory('warehouse')}
    <section class="site-figures" aria-label="Промрезерв в цифрах"><dl class="wide">
      <div><dt>Поставки по региону</dt><dd>${masked(['С 2008'])}</dd></div>
      <div><dt>Складские площади</dt><dd>${masked(['7 000+ м²'], true)}</dd></div>
      <div><dt>Доставка на стройплощадку</dt><dd>${masked(['Свой автопарк'])}</dd></div>
    </dl></section>
    <section class="wide estimate-invite home-estimate"><div><p class="eyebrow">Планирование закупки</p>
      <h2>${masked(['Сколько материала', 'нужно на объект?'])}</h2></div>
      <div><p>Введите размеры кладки и проёмов. Калькулятор покажет количество, массу и стоимость партии.</p>${link('calculator', 'Калькулятор кладки', 'primary', 'calc')}</div>
    </section>
    ${filmStory('logistics')}
    ${contactBlock()}`;
}

export function catalog(state, filters) {
  return `<section class="wide section catalog-page">
    ${heading('Прайс и наличие', 'Каталог стройматериалов', 'Выберите категорию или найдите товар по названию и артикулу.', demo)}
    <div class="category-strip">${['', ...categories].map(name => `<a class="${name === filters.category ? 'selected' : ''}" href="#/${name ? categoryLink(name) : 'catalog'}">${name || 'Всё'}</a>`).join('')}</div>
    <form class="filters" data-form="catalog">${searchField('query', filters.query, 'Название или артикул')}
      ${label('Наличие', `<select name="available">${option('', 'Всё', filters.available)}${option('yes', 'В наличии', filters.available)}${option('low', 'Низкий остаток', filters.available)}</select>`)}
      ${label('Сортировка', `<select name="sort">${option('name','По названию',filters.sort)}${option('cheap','Сначала дешевле',filters.sort)}${option('expensive','Сначала дороже',filters.sort)}${option('stock','По остатку',filters.sort)}</select>`)}
    </form>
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
  return `<p class="muted result-count">Позиций в выборке: ${items.length}</p>${items.length ? `<div class="products">${items.map(product => {
    const photo = categoryPictures[product.category];
    const available = stock(state, product.id).available;
    const cartQty = state.carts.commerce.find(item => item.id === product.id)?.qty ?? 0;
    return `<article class="product">
      <div class="product-media">${photo ? `<img loading="lazy" src="/assets/categories/${photo}.webp" alt="">` : icon('layers', 46)}</div>
      <div class="product-body"><span class="product-reference">${product.id} / ${product.category}</span><h2>${product.name}</h2><p>${product.detail}</p>
      ${badge(available ? 'Доступно ' + number(available) + ' ' + product.unit : 'Нет в наличии', available ? 'good' : 'warn')}
      <div class="price"><strong>${money(product.price)}</strong><span> / ${product.unit}</span></div>
      <form class="product-add" data-form="add" data-id="${product.id}"><input type="number" min="1" max="${Math.max(1, available - cartQty)}" value="1" aria-label="Количество: ${product.name}" ${available <= cartQty ? 'disabled' : ''}><button class="btn primary" ${available <= cartQty ? 'disabled' : ''}>${icon('cart', 17)}В корзину</button></form>
      ${cartQty ? `<a class="inline-link" href="#/cart">В корзине ${number(cartQty)} ${product.unit}</a>` : ''}
      </div></article>`;
  }).join('')}</div>` : empty('Товары по заданным условиям не найдены.')}`;
}

function calcField(name, title, unit, value, step, min = step, max = '') {
  return `<label class="field calc-field"><span>${title}</span>
    <span class="qty-box"><input name="${name}" type="number" inputmode="decimal" step="${step}" min="${min}" ${max ? `max="${max}"` : ''} value="${safe(value)}" aria-label="${title}, ${unit}" required><span aria-hidden="true">${unit}</span></span>
  </label>`;
}

export function calculator(calc, result, error = '') {
  const materials = products.filter(product => product.dimensions);
  return `<div class="calculator-surface"><section class="wide section calculator-page">
    ${heading('Планирование закупки', 'Калькулятор кладки', 'Рассчитайте объём кирпича или блоков по размерам стен и проёмов.', demo)}
    <div class="calc-workspace"><form class="calc-form" data-form="calc">
      <div class="calc-step"><fieldset>
        <legend class="step-title"><span aria-hidden="true">01</span> Материал</legend>
        <div class="choices">
          ${materials.map(product => `<label class="choice">
            <input type="radio" name="id" value="${product.id}" ${product.id === calc.id ? 'checked' : ''}>
            <span class="choice-body"><b>${product.name}</b><small>${product.dimensions.join(' × ')} мм · ${money(product.price)} / ${product.unit}</small></span>
          </label>`).join('')}
        </div>
      </fieldset></div>
      <div class="calc-step"><fieldset>
        <legend class="step-title"><span aria-hidden="true">02</span> Геометрия кладки</legend>
        <div class="calc-fields">
          ${calcField('length', 'Суммарная длина', 'м', calc.length, '.01')}
          ${calcField('height', 'Высота', 'м', calc.height, '.01')}
          ${calcField('thickness', 'Толщина', 'м', calc.thickness, '.001')}
          ${calcField('openings', 'Площадь проёмов', 'м²', calc.openings, '.01', 0)}
        </div>
      </fieldset></div>
      <div class="calc-step"><fieldset>
        <legend class="step-title"><span aria-hidden="true">03</span> Запас материала</legend>
        <div class="qty-row">
          <input type="range" min="0" max="50" step=".1" value="${safe(calc.margin)}" aria-label="Запас материала, проценты" aria-describedby="reserve-hint" data-margin-range>
          ${calcField('margin', 'Запас', '%', calc.margin, '.1', 0, 50)}
        </div>
        <p class="calc-hint" id="reserve-hint">Передвиньте ползунок или введите точное значение от 0 до 50%.</p>
      </fieldset></div>
      <div class="calc-step"><details ${materials.find(product => product.id === calc.id)?.dimensions.some((value, index) => value !== calc.dimensions[index]) ? 'open' : ''}>
        <summary class="step-title"><span aria-hidden="true">04</span> Размеры изделия ${icon('plus', 18)}</summary>
        <div class="calc-fields calc-dimensions">${['Длина', 'Ширина', 'Высота'].map((title, index) => calcField('d' + index, title + ' изделия', 'мм', calc.dimensions[index], '1', 1, 2000)).join('')}</div>
        <p class="calc-hint">Для переноса расчёта в корзину используйте размеры выбранного товара.</p>
      </details></div>
      <button class="btn secondary">${icon('calc', 18)}Рассчитать</button>
    </form><aside class="calc-result" tabindex="-1" aria-label="Результат расчёта">
      <div class="calc-result-body">${calculatorResult(calc.id, result, error)}</div>
      <p class="public-sr-only" role="status" data-calc-status></p>
    </aside></div>
  </section></div>`;
}

export function calculatorResult(id, result, error = '') {
  const material = productById(id);
  return `<p class="eyebrow">Предварительный расчёт</p>
    ${error ? `<p class="calc-material">${material.name}</p><p class="calc-error">${safe(error)}</p>` : result ? `
      <h2><span class="calc-value" data-metric="quantity">${number(result.qty, 0)}</span> <span class="calc-unit">шт.</span></h2>
      <p class="calc-material">${material.name}</p>
      <dl class="facts-list">
        <div><dt>Объём стен без проёмов</dt><dd>${number(result.volume, 3)} м³</dd></div>
        <div><dt>Объём изделий с запасом</dt><dd>${number(result.materialVolume, 3)} м³</dd></div>
        <div><dt>Масса</dt><dd>${result.kg === null ? 'Нет данных' : number(result.kg) + ' кг'}</dd></div>
      </dl>
      <div class="calc-cost"><span>Стоимость материалов</span><strong class="calc-value" data-metric="cost">${result.cost === null ? 'Нет данных' : money(result.cost)}</strong></div>
      <p class="calc-note">Расчёт без швов и перевязки. Количество округляется вверх до целого изделия.</p>
      ${result.cost !== null ? btn('Добавить расчёт в корзину', 'calc-add', '', 'primary') : '<p>Для заказа верните размеры из каталога.</p>'}`
      : `<p class="calc-material">${material.name}</p><p class="calc-error">Проверьте параметры кладки для предварительного расчёта.</p>`}`;
}

export function cart(state, channel, form, business = false) {
  const lines = state.carts[channel];
  const rates = quote(lines, channel, form.method, form.distance);
  return `<section class="${business ? '' : 'wide section'}">${heading(business ? 'Закупки организации' : 'Оформление', business ? 'Новая закупка' : 'Корзина и доставка', 'Соберите заказ и назначьте дату получения.', demo)}
    ${lines.length ? `<div class="split cart-grid"><div class="panel cart-panel">
      <div class="panel-title"><h2>Состав заказа</h2>${link('catalog','В каталог','secondary')}</div>
      ${lines.map(line => {
        const product = productById(line.id);
        const available = stock(state, line.id).available;
        return `<div class="cart-row"><div><b>${product.name}</b><span class="muted">${product.id} · ${money(priceFor(line.id, channel))} / ${product.unit} · доступно ${available}</span></div>
          <form data-form="qty" data-id="${line.id}"><input type="number" value="${line.qty}" min="1" max="${available}" aria-label="Количество ${product.name}" required><button class="btn secondary">Сохранить</button></form>
          <div class="cart-line-end"><strong>${money(priceFor(line.id, channel) * line.qty)}</strong>${btn(icon('close',17), 'remove', `data-id="${product.id}" aria-label="Удалить ${product.name}"`, 'icon-btn')}</div></div>`;
      }).join('')}
    </div><form class="panel form-panel" data-form="checkout"><h2>Получение заказа</h2>
      ${label('Способ', `<select name="method">${option('delivery','Доставка на объект',form.method)}${option('pickup','Самовывоз',form.method)}</select>`)}
      ${business ? label('Объект', `<select name="site" required>${option('', 'Выберите объект',form.site)}${sites.map(site => option(site.id, site.name, form.site)).join('')}</select>`) : ''}
      <div id="delivery-fields" ${form.method === 'pickup' ? 'hidden' : ''}>${label('Адрес объекта', `<input name="address" placeholder="Город, улица, номер" value="${safe(form.address)}" minlength="5" maxlength="160" ${form.method === 'delivery' ? 'required' : ''}>`)}
      ${label('Расстояние от склада, км', `<input type="number" name="distance" min="0" max="500" step="1" value="${safe(form.distance)}">`)}</div>
      ${label('Дата получения', `<input type="date" name="date" min="${localDate()}" value="${safe(form.date)}" required>`)}
      <div id="cart-quote">${cartQuote(rates)}</div>
      <button class="btn primary">Оформить демозаказ</button><small class="muted">Заказ сохранится только в этом браузере.</small>
    </form></div>` : `<div class="panel">${empty('Корзина пока пуста.')}${link(business ? 'business/catalog' : 'catalog', 'Выбрать материалы')}</div>`}
  </section>`;
}
export const cartQuote = rates => `<dl class="facts-list"><div><dt>Материалы</dt><dd>${money(rates.cost)}</dd></div><div><dt>Масса</dt><dd>${number(rates.kg)} кг</dd></div><div><dt>Доставка, предварительно</dt><dd>${money(rates.freight)}</dd></div><div class="total"><dt>Итого</dt><dd>${money(rates.total)}</dd></div></dl>`;

export function information(page) {
  if (page === 'contacts') return `<div class="contact-page"><div class="wide section">
    ${heading('Промрезерв · Тамбов', 'Контакты', 'Склад, самовывоз и поставки для строительных организаций.')}
  </div>${contactBlock()}<div class="wide estimate-invite">
    <div><h2>Поставки организациям</h2></div><div><p>Собирайте спецификации и отслеживайте поставки по своим объектам.</p>${link('business', 'Кабинет B2B', 'secondary', 'arrow')}</div>
  </div></div>`;
  return `<div class="delivery-page"><div class="wide section">${heading('Тамбов и Тамбовская область', 'Доставка и самовывоз', 'Выберите поставку на объект или заберите партию со склада.')}</div>
    ${filmStory('logistics', false)}
    <section class="wide delivery-details">
      <article><h2>Доставка на объект</h2><p>Предварительная стоимость зависит от массы, расстояния и вида груза. Транспорт и условия разгрузки согласуются перед отгрузкой.</p>${link('catalog', 'Подобрать материалы', 'primary', 'arrow')}</article>
      <article><h2>Самовывоз</h2><p>Тамбов, бульвар Строителей, 6Б. Согласуйте дату и время получения с отделом продаж.</p>${link('contacts', 'Контакты базы', 'secondary', 'arrow')}</article>
    </section></div>`;
}
