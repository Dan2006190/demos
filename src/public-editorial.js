import { icon, link } from './ui.js';

const materials = [
  { file: 'brick', name: 'Кирпич', text: 'Рядовая кладка стен и перегородок.', category: 'Кирпич' },
  { file: 'cement', name: 'Цемент', text: 'Портландцемент в мешках и навалом.', category: 'Цемент' },
  { file: 'aerated-concrete', name: 'Газобетон', text: 'Газосиликатные блоки для стен и перегородок.', category: 'Газосиликатные блоки' },
  { file: 'hollow-concrete-blocks', name: 'Бетонные блоки', text: 'Уточните марки и размеры пустотелых блоков у отдела продаж.' },
  { file: 'gravel', name: 'Щебень', text: 'Уточните наличие и фракцию гранитного щебня у отдела продаж.' },
  { file: 'sand', name: 'Песок', text: 'Уточните характеристики партии и условия поставки.' }
];

const stories = {
  warehouse: {
    label: 'Складская инфраструктура', title: ['Склад стройматериалов', 'в Тамбове'],
    steps: [
      ['Хранение', 'Крытый склад для цемента и палетированных материалов.'],
      ['Наличие', 'Проверьте доступное количество в каталоге.'],
      ['Самовывоз', 'Уточните условия получения заказа на базе.']
    ],
    action: ['catalog', 'Проверить наличие']
  },
  logistics: {
    label: 'Доставка и самовывоз', title: ['Со склада', 'прямо на объект'],
    steps: [
      ['Выезд со склада', 'Машина выезжает с согласованной партией.'],
      ['В пути', 'Транспорт подбирается с учётом массы и вида груза.'],
      ['Подъезд к объекту', 'Адрес и окно доставки согласуются при заказе.']
    ],
    action: ['delivery', 'Условия доставки']
  }
};

export const masked = lines => `<span class="reveal-title" data-reveal><span class="public-sr-only">${lines.join(' ')}</span>${lines.map((line, row) =>
  `<span class="reveal-line" aria-hidden="true">${line.split(' ').map((word, col) =>
    `<span class="reveal-word" style="--delay:${row * 85 + col * 46}ms">${word}</span>`).join(' ')}</span>`).join('')}</span>`;

const materialImage = item => `/assets/categories/${item.file}.webp`;
const materialLink = item => item.category
  ? link('catalog?category=' + encodeURIComponent(item.category), 'В каталог', 'secondary', 'arrow')
  : link('contacts', 'Уточнить поставку', 'secondary', 'arrow');

export function assortment() {
  const first = materials[0];
  return `<section class="wide assortment" aria-label="Ассортимент стройматериалов">
    <header class="editorial-head"><div><p class="eyebrow">Материалы со склада</p><h2>${masked(['Ассортимент'])}</h2></div>
      ${link('catalog', 'Весь каталог', 'secondary', 'arrow')}</header>
    <div class="assortment-grid">
      <div class="material-index" role="group" aria-label="Выбор материала">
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
    <button class="film-toggle" type="button" aria-label="Воспроизвести видео" aria-controls="film-${name}-video" hidden>
      <span class="film-play-icon">${icon('play', 18)}</span><span class="film-pause-icon">${icon('pause', 18)}</span>
    </button>
  </section>`;
}

export function packingStory() {
  return `<section class="packing-story" aria-labelledby="packing-heading">
    <div class="wide packing-grid">
      <div>
        <p class="eyebrow">Комплектация</p>
        <h2 id="packing-heading">${masked(['От материала', 'к партии'])}</h2>
        <p>Состав заказа объединяет позиции, количество и способ получения. Для поставки по объекту используйте спецификацию в кабинете организации.</p>
      </div>
      <ol class="packing-steps" data-reveal>
        ${[
          ['Позиции', 'Выберите материалы и проверьте доступное количество.'],
          ['Партия', 'Укажите объём по каждой позиции в спецификации.'],
          ['Получение', 'Выберите доставку на объект или самовывоз.']
        ].map(([title,text], i) => `<li class="sequence-item" style="--delay:${i * 105}ms"><strong>${title}</strong><p>${text}</p></li>`).join('')}
      </ol>
    </div>
  </section>`;
}

export function commercialStory() {
  return `<section class="commercial-story" aria-label="Расчёт и закупка">
    <div class="wide commercial-grid">
      <article class="commercial-calc" data-arrive>
        <p class="eyebrow">Калькулятор кладки</p>
        <h2>Рассчитать партию</h2>
        <p>Укажите геометрию кладки и запас. Получите количество изделий, массу и стоимость материалов.</p>
        ${link('calculator', 'Открыть калькулятор', 'primary', 'calc')}
      </article>
      <article class="commercial-business" data-arrive>
        <p class="eyebrow">Поставка организациям</p>
        <h2>Закупка по объекту</h2>
        <p>Соберите спецификацию, назначьте дату получения и отслеживайте заказ в кабинете организации.</p>
        ${link('business', 'Открыть кабинет B2B', 'secondary', 'arrow')}
      </article>
    </div>
  </section>`;
}

export function contactBlock() {
  return `<section class="contact-band" aria-label="Связаться с отделом продаж"><div class="wide contact-grid">
    <div><p class="eyebrow">База стройматериалов</p><h2>${masked(['Связаться', 'с отделом продаж'])}</h2>
      <p>Подберём материалы и согласуем комплектацию, самовывоз или доставку на объект.</p></div>
    <address>
      <p>${icon('pin', 20)} Тамбов, бульвар Строителей, 6Б</p>
      <a href="tel:+74752633116">+7 (4752) 63-31-16</a>
      <a href="tel:+74752633128">+7 (4752) 63-31-28</a>
      <a class="contact-email" href="mailto:promrest@mail.ru">promrest@mail.ru</a>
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
      toggle.setAttribute('aria-label', playing ? 'Пауза видео' : 'Воспроизвести видео');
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
