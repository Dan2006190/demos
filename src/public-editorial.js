import { t, contactEmail, salesPhone, dispatchPhone, tel } from './locale.ts';
import { icon, link } from './ui.js';

const materials = [
  { file: 'brick', name: t("Brick", "Кирпич"), text: t("Standard masonry for walls and partitions.", "Рядовая кладка стен и перегородок."), category: t("Brick", "Кирпич") },
  { file: 'cement', name: t("Cement", "Цемент"), text: t("Portland cement, bagged or in bulk.", "Портландцемент в мешках и навалом."), category: t("Cement", "Цемент") },
  { file: 'aerated-concrete', name: t("Aerated concrete", "Газобетон"), text: t("Autoclaved aerated concrete blocks for walls and partitions.", "Газосиликатные блоки для стен и перегородок."), category: t("AAC blocks", "Газосиликатные блоки") },
  { file: 'hollow-concrete-blocks', name: t("Concrete blocks", "Бетонные блоки"), text: t("Ask sales about available grades and sizes of hollow blocks.", "Уточните марки и размеры пустотелых блоков у отдела продаж.") },
  { file: 'gravel', name: t("Crushed stone", "Щебень"), text: t("Ask sales about available aggregate sizes.", "Уточните наличие и фракцию гранитного щебня у отдела продаж.") },
  { file: 'sand', name: t("Sand", "Песок"), text: t("Ask sales for batch specifications and delivery options.", "Уточните характеристики партии и условия поставки.") }
];

const stories = {
  warehouse: {
    label: t("Warehouse operations", "Складская инфраструктура"), title: [t("Construction materials", "Склад стройматериалов"), t("warehouse", "в Тамбове")],
    steps: [
      [t("Storage", "Хранение"), t("Covered storage for cement and palletized materials.", "Крытый склад для цемента и палетированных материалов.")],
      [t("Availability", "Наличие"), t("Check available quantities in the catalog.", "Проверьте доступное количество в каталоге.")],
      [t("Pickup", "Самовывоз"), t("Confirm pickup arrangements with the warehouse.", "Уточните условия получения заказа на базе.")]
    ],
    action: ['catalog', t("Check availability", "Проверить наличие")]
  },
  logistics: {
    label: t("Delivery and pickup", "Доставка и самовывоз"), title: [t("From the warehouse", "Со склада"), t("straight to your job site", "прямо на объект")],
    steps: [
      [t("Warehouse dispatch", "Выезд со склада"), t("Your order leaves the warehouse on the assigned vehicle.", "Машина выезжает с согласованной партией.")],
      [t("En route", "В пути"), t("Vehicle selection accounts for the cargo weight and material type.", "Транспорт подбирается с учётом массы и вида груза.")],
      [t("Job-site arrival", "Подъезд к объекту"), t("The delivery address and time window are confirmed at checkout.", "Адрес и окно доставки согласуются при заказе.")]
    ],
    action: ['delivery', t("Delivery options", "Условия доставки")]
  }
};

export const masked = lines => `<span class="reveal-title" data-reveal><span class="public-sr-only">${lines.join(' ')}</span>${lines.map((line, row) =>
  `<span class="reveal-line" aria-hidden="true">${line.split(' ').map((word, col) =>
    `<span class="reveal-word" style="--delay:${row * 85 + col * 46}ms">${word}</span>`).join(' ')}</span>`).join('')}</span>`;

const materialImage = item => `/assets/categories/${item.file}.webp`;
const materialLink = item => item.category
  ? link('catalog?category=' + encodeURIComponent(item.category), t("Browse catalog", "В каталог"), 'secondary', 'arrow')
  : link('contacts', t("Discuss delivery", "Уточнить поставку"), 'secondary', 'arrow');

export function assortment() {
  const first = materials[0];
  return `<section class="wide assortment" aria-label="${t("Construction materials range", "Ассортимент стройматериалов")}">
    <header class="editorial-head"><div><p class="eyebrow">${t("Materials from the warehouse", "Материалы со склада")}</p><h2>${masked([t("Product range", "Ассортимент")])}</h2></div>
      ${link('catalog', t("View catalog", "Весь каталог"), 'secondary', 'arrow')}</header>
    <div class="assortment-grid">
      <div class="material-index" role="group" aria-label="${t("Choose materials", "Выбор материала")}">
        ${materials.map((item, i) => `<button type="button" data-material="${i}" aria-pressed="${i === 0}">${item.name}${icon('arrow', 18)}</button>`).join('')}
      </div>
      <figure class="material-figure">
        <div class="material-stage">
          <img src="${materialImage(first)}" width="960" height="720" loading="lazy" alt="" class="is-current">
          <img width="960" height="720" alt="">
        </div>
        <figcaption class="material-caption"><div aria-live="polite"><h3>${first.name}</h3><p>${first.text}</p></div><div class="material-link">${materialLink(first)}</div></figcaption>
      </figure>
    </div>
  </section>`;
}

export function filmStory(name, showAction = true) {
  const story = stories[name];
  const asset = '/assets/production/' + name;
  return `<section class="film-story film-${name}" aria-label="${story.label}" data-film>
    <div class="film-scene" aria-hidden="true" style="--film-still:url('${asset}.webp')">
      <video id="film-${name}-video" muted playsinline loop preload="none" data-src="${asset}.mp4" aria-hidden="true"></video>
    </div>
    <div class="wide film-content">
      <div class="film-heading"><p class="eyebrow">${story.label}</p><h2>${masked(story.title)}</h2></div>
      <ol class="film-steps" data-reveal>${story.steps.map(([title, text], i) => `
        <li class="sequence-item" style="--delay:${i * 105}ms"><span class="film-step-number">0${i + 1}</span><div><h3>${title}</h3><p>${text}</p></div></li>`).join('')}</ol>
      ${showAction ? `<div class="film-actions">${link(...story.action, 'primary', 'arrow')}</div>` : ''}
    </div>
    <${t("button class=\"film-toggle\" type=\"button\" aria-label=\"Play video\" aria-controls=\"film-", "button class=\"film-toggle\" type=\"button\" aria-label=\"Воспроизвести видео\" aria-controls=\"film-")}${name}-video" hidden>
      <span class="film-play-icon">${icon('play', 18)}</span><span class="film-pause-icon">${icon('pause', 18)}</span>
    </button>
  </section>`;
}

export function packingStory() {
  return `<section class="packing-story" aria-labelledby="packing-heading">
    <div class="wide packing-grid">
      <div>
        <p class="eyebrow">${t("Picking", "Комплектация")}</p>
        <h2 id="packing-heading">${masked([t("From materials", "От материала"), t("to a shipment", "к партии")])}</h2>
        <p>${t("Every order includes items, quantities, and a fulfillment method. Use the B2B portal to build a specification for a job site.", "Состав заказа объединяет позиции, количество и способ получения. Для поставки по объекту используйте спецификацию в кабинете организации.")}</p>
      </div>
      <ol class="packing-steps" data-reveal>
        ${[
          [t("Items", "Позиции"), t("Choose materials and check available stock.", "Выберите материалы и проверьте доступное количество.")],
          [t("Shipment", "Партия"), t("Set quantities for each line in the specification.", "Укажите объём по каждой позиции в спецификации.")],
          [t("Fulfillment", "Получение"), t("Choose job-site delivery or warehouse pickup.", "Выберите доставку на объект или самовывоз.")]
        ].map(([title,text], i) => `<li class="sequence-item" style="--delay:${i * 105}ms"><strong>${title}</strong><p>${text}</p></li>`).join('')}
      </ol>
    </div>
  </section>`;
}

export function commercialStory() {
  return `<section class="commercial-story" aria-label="${t("Estimating and purchasing", "Расчёт и закупка")}">
    <div class="wide commercial-grid">
      <article class="commercial-calc" data-arrive>
        <p class="eyebrow">${t("Masonry calculator", "Калькулятор кладки")}</p>
        <h2>${t("Estimate material quantities", "Рассчитать партию")}</h2>
        <p>${t("Enter masonry dimensions and allowance to estimate quantity, weight, and material cost.", "Укажите геометрию кладки и запас. Получите количество изделий, массу и стоимость материалов.")}</p>
        ${link('calculator', t("Open calculator", "Открыть калькулятор"), 'primary', 'calc')}
      </article>
      <article class="commercial-business" data-arrive>
        <p class="eyebrow">${t("Contractor supply", "Поставка организациям")}</p>
        <h2>${t("Purchase for a job site", "Закупка по объекту")}</h2>
        <p>${t("Build a specification, choose a date, and track the order in the B2B portal.", "Соберите спецификацию, назначьте дату получения и отслеживайте заказ в кабинете организации.")}</p>
        ${link('business', t("Open B2B portal", "Открыть кабинет B2B"), 'secondary', 'arrow')}
      </article>
    </div>
  </section>`;
}

export function contactBlock() {
  return `<section class="contact-band" aria-label="${t("Contact sales", "Связаться с отделом продаж")}"><div class="wide contact-grid">
    <div><p class="eyebrow">${t("Materials depot", "База стройматериалов")}</p><h2>${masked([t("Contact", "Связаться"), t("the sales team", "с отделом продаж")])}</h2>
      <p>${t("Sales can help select materials and arrange pickup or delivery in a live setup.", "Подберём материалы и согласуем комплектацию, самовывоз или доставку на объект.")}</p></div>
    <address>
      <p>${icon('pin', 20)}${t(" 600 Sample Industrial Way, Alder Bay, OR", " Тамбов, бульвар Строителей, 6Б")}</p>
      <a href="${tel(salesPhone)}">${salesPhone}</a>
      <a href="${tel(dispatchPhone)}">${dispatchPhone}</a>
      <a class="contact-email" href="mailto:${contactEmail}">${contactEmail}</a>
    </address>
  </div></section>`;
}

function connectMaterials(root, signal) {
  const index = root.querySelector('.material-index');
  if (!index) return;
  const gallery = index.closest('.assortment');
  const images = [...gallery.querySelectorAll('.material-stage img')];
  let selected = 0;
  let active = 0;
  let revision = 0;

  index.addEventListener('click', async event => {
    const button = event.target.closest('[data-material]');
    if (!button) return;
    const next = Number(button.dataset.material);
    const requested = ++revision;
    if (selected === next) return;
    const item = materials[next];
    const layer = 1 - active;
    const image = images[layer];
    image.src = materialImage(item);
    try { await image.decode(); } catch { return; }
    if (signal.aborted || requested !== revision) return;
    if (image.naturalWidth) {
      images[active].classList.remove('is-current');
      image.classList.add('is-current');
      active = layer;
    }
    index.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    gallery.querySelector('.material-caption h3').textContent = item.name;
    gallery.querySelector('.material-caption p').textContent = item.text;
    gallery.querySelector('.material-link').innerHTML = materialLink(item);
    selected = next;
  }, { signal });
}

export function connectPublic() {
  const root = document.querySelector('.public-shell');
  if (!root) return () => {};
  const events = new AbortController();
  const { signal } = events;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const films = new Map();
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-revealed');
      reveal.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });

  for (const target of root.querySelectorAll('[data-reveal], [data-arrive]')) {
    target.classList.add('motion-target');
    reveal.observe(target);
  }

  const nav = root.querySelector('.site-nav');
  const updateHeader = () => nav.classList.toggle('is-scrolled', scrollY > 40);
  addEventListener('scroll', updateHeader, { passive: true, signal });
  updateHeader();

  const menu = root.querySelector('#public-menu');
  const burger = root.querySelector('.public-burger');
  const setMenu = open => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')), { signal });
  document.addEventListener('click', event => {
    if (!nav.contains(event.target)) setMenu(false);
  }, { signal });
  nav.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('open')) {
      setMenu(false);
      burger.focus();
    }
  }, { signal });

  connectMaterials(root, signal);
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const film = films.get(entry.target);
      film.visible = entry.isIntersecting && entry.intersectionRatio >= .15;
      film.sync();
    }
  }, { threshold: .15 });

  for (const section of root.querySelectorAll('[data-film]')) {
    const video = section.querySelector('video');
    const toggle = section.querySelector('.film-toggle');
    video.controls = false;
    const steps = [...section.querySelectorAll('.film-steps li')];
    const film = { visible: false, paused: false, sync };
    films.set(section, film);

    function updatePlayback() {
      const playing = !video.paused && !video.ended;
      toggle.classList.toggle('is-active', playing);
      toggle.setAttribute('aria-label', playing ? t("Pause video", "Пауза видео") : t("Play video", "Воспроизвести видео"));
    }

    function sync() {
      toggle.hidden = motion.matches || Boolean(navigator.connection?.saveData) || Boolean(video.error);
      if (!film.visible || document.hidden || toggle.hidden || film.paused) {
        video.pause();
        return;
      }
      if (!video.hasAttribute('src')) video.src = video.dataset.src;
      video.play().catch(updatePlayback);
    }

    toggle.addEventListener('click', () => {
      film.paused = !video.paused;
      sync();
    }, { signal });
    video.addEventListener('playing', () => {
      section.classList.add('is-playing');
      updatePlayback();
    }, { signal });
    video.addEventListener('pause', updatePlayback, { signal });
    video.addEventListener('error', () => {
      section.classList.remove('is-playing');
      toggle.hidden = true;
    }, { signal });
    video.addEventListener('timeupdate', () => {
      if (!Number.isFinite(video.duration)) return;
      const current = Math.min(steps.length - 1, Math.floor(video.currentTime / video.duration * steps.length));
      if (section.classList.contains('film-logistics')) {
        steps.forEach((step, i) => step.classList.toggle('is-current', i === current));
      }
    }, { signal });
    visibility.observe(section);
  }
  const updateFilms = () => films.forEach(film => film.sync());
  motion.addEventListener('change', updateFilms, { signal });
  document.addEventListener('visibilitychange', updateFilms, { signal });

  return () => {
    events.abort();
    reveal.disconnect();
    visibility.disconnect();
    for (const section of films.keys()) section.querySelector('video').pause();
  };
}
