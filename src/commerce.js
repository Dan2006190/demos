import { localDate, productById, products, sites } from './data.ts';
import { priceFor, quote, stock } from './domain.ts';
import { badge, btn, demo, empty, heading, icon, label, link, logo, money, number, option, safe, searchField } from './ui.js';

export const categories = [...new Set(products.map(product => product.category))];
const featured = [
  ['Цемент', 'Сухой склад и поставка навалом', 'cement'],
  ['Кирпич', 'Рядовой кирпич для кладки', 'brick'],
  ['Газосиликатные блоки', 'Материалы для стен и перегородок', 'block']
];
const heroMedia = { poster: '/assets/yard.webp', video: '/assets/yard.mp4' };
const categoryLink = name => 'catalog?category=' + encodeURIComponent(name);
const categoryPicture = name => featured.find(([category]) => category === name)?.[2];

export function publicShell(view, state, page) {
  const count = state.carts.commerce.length;
  const nav = [['catalog','Каталог'], ['calculator','Калькулятор'], ['delivery','Доставка'], ['contacts','Контакты']];
  const links = nav.map(([path, text]) => `<a href="#/${path}" ${page === path ? 'aria-current="page"' : ''}>${text}</a>`).join('');
  return `<div class="public-shell">
    <div class="utility"><div class="wide"><span>${icon('pin', 14)} Тамбов и Тамбовская область</span><a href="#/control">${icon('layout', 14)} Система управления</a></div></div>
    <header class="site-nav"><div class="wide nav-inner">
      ${logo('ПРОМРЕЗЕРВ', 'БАЗА СТРОЙМАТЕРИАЛОВ')}
      <nav class="site-links" aria-label="Основная навигация">${links}</nav>
      <div class="nav-actions"><a class="cabinet" href="#/business">Кабинет B2B</a><a class="cart-button" href="#/cart" aria-label="Корзина">${icon('cart', 20)}<span>${count}</span></a>
      <details class="mobile-menu"><summary aria-label="Меню">${icon('list')}</summary><nav aria-label="Мобильная навигация">${links}<a href="#/business">Кабинет B2B</a></nav></details></div>
    </div></header>
    <main id="content" tabindex="-1">${view}</main>
    ${footer()}
  </div>`;
}
function footer() {
  return `<footer class="footer"><div class="wide footer-inner"><div>${logo()}<p>Поставка стройматериалов · Тамбов</p></div><div><a href="tel:+74752633116">+7 (4752) 63-31-16</a><a href="mailto:promrest@mail.ru">promrest@mail.ru</a><span>бульвар Строителей, 6Б</span></div><div><a href="#/business">Кабинет для организаций</a><a href="#/control">Система управления</a><span>Локальный прототип WEST DIGITAL</span></div></div></footer>`;
}

export function home() {
  return `<section class="hero-track"><div class="hero">
    <div class="hero-media" style="--poster:url('${heroMedia.poster}')"><video muted playsinline preload="none" poster="${heroMedia.poster}" data-src="${heroMedia.video}" aria-hidden="true"></video></div>
    <div class="hero-tone"></div>
    <div class="wide hero-inner">
      <div class="hero-main"><p class="eyebrow"><span class="rule"></span> Снабжение строительных объектов</p>
        <h1>Стройматериалы<br>для вашего<br><em>объекта.</em></h1>
        <p>Цемент, кирпич, блоки и сухие смеси. Комплектуем на складе в Тамбове и доставляем на стройплощадку.</p>
        <div class="actions">${link('catalog', 'Смотреть каталог')}${link('calculator', 'Рассчитать материалы', 'ghost', 'calc')}</div>
      </div>
      <div class="hero-caption"><span class="hero-cross">+</span><span>СКЛАД И ДОСТАВКА<br><b>ТАМБОВСКАЯ ОБЛАСТЬ</b></span></div>
      <div class="hero-progress"><a href="#/delivery" title="Открыть информацию о доставке">${icon('truck', 16)} Как проходит поставка</a><div class="progress-track"><span></span></div><span class="mono">ПРОМРЕЗЕРВ / ТАМБОВ</span></div>
    </div>
    </div></section>
    <section class="facts"><div class="wide facts-inner"><div><strong>С 2008</strong><span>Поставки по региону</span></div><div><strong>7 000+ м²</strong><span>Складские площади</span></div><div><strong>Свой автопарк</strong><span>Доставка на стройплощадку</span></div><a href="#/delivery" class="fact-link">${icon('truck', 25)} Доставка и самовывоз</a></div></section>
    <section class="wide section"><div class="section-head"><div><p class="eyebrow">Материалы со склада</p><h2>Основные категории</h2></div>${link('catalog', 'Весь каталог', 'secondary')}</div>
      <div class="feature-grid">${featured.map(([name, text, photo]) => `<a href="#/${categoryLink(name)}" class="feature"><img src="/assets/${photo}.webp" loading="lazy" alt=""><div><h3>${name}</h3><span>${text}</span></div>${icon('arrow', 23)}</a>`).join('')}</div>
    </section>
    <section class="supply" id="supply"><div class="wide section"><div class="section-head"><div><p class="eyebrow">Снабжение по графику</p><h2>От завода до объекта</h2></div>${link('business', 'Открыть кабинет B2B', 'primary')}</div>
      <p class="section-lead">«Промрезерв» закупает материалы напрямую у производителей и согласовывает поставки с графиком строительной организации.</p>
      <ol class="supply-steps">${[['Производитель','Прямые закупки'],['Склад','Запас на базе'],['Комплектация','Подбор по спецификации'],['Транспорт','Машина под тип груза'],['Объект','Поставка в нужную дату']].map(([title, detail], i) => `<li><span class="mono">0${i + 1}</span><b>${title}</b><span>${detail}</span></li>`).join('')}</ol>
    </div></section>`;
}

export function connectHero() {
  const host = document.querySelector('.hero-track');
  if (!host) return () => {};
  const video = host.querySelector('video');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let loaded = false;
  function paint() {
    frame = 0;
    const rect = host.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, host.offsetHeight * .42)));
    host.style.setProperty('--shift', String(progress));
    if (media.matches || progress === 0 || rect.bottom < 0) return;
    if (!loaded && !navigator.connection?.saveData) {
      loaded = true;
      video.src = video.dataset.src;
      video.load();
    }
    if (Number.isFinite(video.duration) && video.readyState >= 2 && !video.seeking && Math.abs(video.currentTime - progress * (video.duration - .06)) > .08) {
      video.currentTime = progress * (video.duration - .06);
    }
  }
  const queue = () => { if (!frame) frame = requestAnimationFrame(paint); };
  const showVideo = () => { host.classList.add('video-ready'); queue(); };
  video.addEventListener('loadeddata', showVideo);
  video.addEventListener('seeked', queue);
  video.addEventListener('error', () => host.classList.remove('video-ready'));
  addEventListener('scroll', queue, { passive: true });
  media.addEventListener('change', queue);
  queue();
  return () => { cancelAnimationFrame(frame); removeEventListener('scroll', queue); media.removeEventListener('change', queue); };
}

export function catalog(state, filters) {
  return `<section class="wide section">
    ${heading('Интернет-магазин', 'Каталог стройматериалов', 'Выберите категорию или найдите товар по названию и артикулу.', demo)}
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
    const photo = categoryPicture(product.category);
    const available = stock(state, product.id).available;
    const cartQty = state.carts.commerce.find(item => item.id === product.id)?.qty ?? 0;
    return `<article class="product">
      <div class="product-media">${photo ? `<img loading="lazy" src="/assets/${photo}.webp" alt="">` : icon('layers', 46)}<span class="mono">${product.id}</span></div>
      <div class="product-body"><span class="muted">${product.category}</span><h2>${product.name}</h2><p>${product.detail}</p>
      ${badge(available ? 'Доступно ' + number(available) + ' ' + product.unit : 'Нет в наличии', available ? 'good' : 'warn')}
      <div class="price"><strong>${money(product.price)}</strong><span> / ${product.unit}</span></div>
      <form class="product-add" data-form="add" data-id="${product.id}"><input type="number" min="1" max="${Math.max(1, available - cartQty)}" value="1" aria-label="Количество: ${product.name}" ${available <= cartQty ? 'disabled' : ''}><button class="btn primary" ${available <= cartQty ? 'disabled' : ''}>${icon('cart', 17)}В корзину</button></form>
      ${cartQty ? `<a class="inline-link" href="#/cart">В корзине ${number(cartQty)} ${product.unit}</a>` : ''}
      </div></article>`;
  }).join('')}</div>` : empty('Товары по заданным условиям не найдены.')}`;
}

export function calculator(calc, result, error = '') {
  const material = productById(calc.id);
  const field = (name, title, value, step) => label(title, `<input name="${name}" type="number" step="${step}" min="0" value="${safe(value)}" required>`);
  return `<section class="wide section">${heading('Планирование закупки', 'Калькулятор кладки', 'Посчитайте количество кирпича или блоков по объёму стен с учётом проёмов.', demo)}
    <div class="split"><form class="panel form-panel" data-form="calc">
      <h2>Параметры стен</h2>
      ${label('Материал', `<select name="id">${products.filter(product => product.dimensions).map(product => option(product.id, product.name, calc.id)).join('')}</select>`)}
      <div class="fields">
        ${field('length', 'Суммарная длина, м', calc.length, '.01')}${field('height', 'Высота, м', calc.height, '.01')}
        ${field('thickness', 'Толщина, м', calc.thickness, '.001')}${field('openings', 'Площадь проёмов, м²', calc.openings, '.01')}
        ${field('margin', 'Запас, %', calc.margin, '.1')}
      </div>
      <h3>Размеры изделия, мм</h3><div class="fields three">${['Длина','Ширина','Высота'].map((title, index) => field('d' + index, title, calc.dimensions[index], '1')).join('')}</div>
      <button class="btn primary">${icon('calc', 18)}Рассчитать</button>
    </form><div class="panel calc-result" aria-live="polite">
      <p class="eyebrow">Предварительный расчёт</p>
      ${error ? `<p class="warning">${safe(error)}</p>` : result ? `<h2><strong>${number(result.qty, 0)}</strong> шт.</h2><p>${material.name}</p>
        <dl class="facts-list"><div><dt>Объём стен без проёмов</dt><dd>${number(result.volume, 3)} м³</dd></div><div><dt>Объём изделий с запасом</dt><dd>${number(result.materialVolume, 3)} м³</dd></div><div><dt>Масса</dt><dd>${result.kg === null ? 'Нет данных' : number(result.kg) + ' кг'}</dd></div><div><dt>Стоимость материалов</dt><dd>${result.cost === null ? 'Нет данных' : money(result.cost)}</dd></div></dl>
        ${result.cost !== null ? btn('Добавить расчёт в корзину', 'calc-add', '', 'primary') : '<p>Для добавления к заказу используйте размеры товара из каталога.</p>'}
        <p class="muted">Расчёт объёмный, без швов и перевязки. В заказе целые изделия с округлением вверх. Проверьте проектную спецификацию.</p>` : '<p>Укажите размеры и выполните расчёт.</p>'}
    </div></div>
  </section>`;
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
  if (page === 'contacts') return `<section class="wide section">${heading('Прямой контакт', 'Контакты', 'База стройматериалов «Промрезерв» в Тамбове.')}
    <div class="split"><article class="panel info-panel"><h2>База стройматериалов</h2><p>${icon('pin')} Тамбов, бульвар Строителей, 6Б</p><a href="tel:+74752633116">+7 (4752) 63-31-16</a><a href="tel:+74752633128">+7 (4752) 63-31-28</a><a href="mailto:promrest@mail.ru">promrest@mail.ru</a></article>
    <article class="panel info-panel"><h2>Строительным организациям</h2><p>Плановые поставки по согласованному графику, прямые поставки с заводов и хранение на региональном складе.</p>${link('business', 'Кабинет B2B')}</article></div></section>`;
  return `<section class="wide section">${heading('Тамбов и Тамбовская область', 'Доставка и самовывоз', '«Промрезерв» доставляет стройматериалы на объекты и торговые точки.')}
    <div class="split"><article class="panel info-panel">${icon('truck', 32)}<h2>Доставка на объект</h2><p>Грузовой транспорт, манипулятор и цементовоз. Стоимость зависит от объёма, расстояния и типа груза. На действующем сайте условия подтверждает менеджер.</p>${link('catalog', 'Подобрать материалы')}</article><article class="panel info-panel">${icon('pin', 32)}<h2>Самовывоз со склада</h2><p>Тамбов, бульвар Строителей, 6Б. Комплектацию и время получения можно согласовать с отделом продаж.</p>${link('contacts','Контакты базы','secondary')}</article></div>
  </section>`;
}
