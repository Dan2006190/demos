import { t } from './locale.ts';
import { icon, link } from './ui.js';

const title = [t("BUILDING", "МАТЕРИАЛЫ"), t("MATERIALS", "СО СКЛАДА"), t("TO YOUR", "НА ВАШ"), t("JOB SITE", "ОБЪЕКТ")];
const steps = [
  ['layers', t("Choose materials", "Выбор материала"), t("Cement, brick, and blocks for your project specification.", "Цемент, кирпич и блоки для вашей спецификации.")],
  ['layout', t("Stock availability", "Наличие на складе"), t("Check available quantities in the catalog.", "Проверьте доступное количество в каталоге.")],
  ['list', t("Order preparation", "Комплектация партии"), t("Warehouse staff pick and assemble your order at the Alder Bay depot.", "Собираем позиции заказа на складе в Тамбове.")],
  ['truck', t("Job-site delivery", "Доставка на объект"), t("Choose a delivery window or arrange warehouse pickup.", "Согласуйте окно доставки или выберите самовывоз.")],
  ['calc', t("Estimate quantities", "Рассчитать объём"), t("Estimate how many bricks or blocks you need before ordering.", "Уточните количество кирпича или блоков перед заказом.")]
];

// Match the end of the text sequence to the first roof frames in each master.
const masters = {
  desktop: { name: 'hero-desktop', roofTime: 5.083333 },
  mobile: { name: 'hero-mobile', roofTime: 6.25 }
};

export function cinematicHero() {
  return `<section class="cinematic" aria-labelledby="cinematic-title">
    <div class="cinematic-scene" aria-hidden="true">
      <picture class="cinematic-poster">
        <source media="(max-width: 820px) and (orientation: portrait), (max-width: 600px)" srcset="/assets/hero/hero-mobile.webp">
        <img src="/assets/hero/hero-desktop.webp" width="1280" height="720" alt="" fetchpriority="high">
      </picture>
      <video muted playsinline preload="none"></video>
      <div class="cinematic-tone"></div>
      <div class="cinematic-roof"></div>
    </div>
    <div class="cinematic-script">
      <div class="cinematic-intro">
        <p class="cinematic-eyebrow">${t("Construction materials · Alder Bay", "Стройматериалы · Тамбов")}</p>
        <h1 id="cinematic-title" aria-label="${title.join(' ')}">${title.map((line, i) =>
          `<span class="cinematic-mask" aria-hidden="true" style="--line:${i}"><span>${line}</span></span>`).join('')}</h1>
        ${link('catalog', t("Browse catalog", "Смотреть каталог"))}
      </div>
      <ol class="cinematic-steps">${steps.map(([symbol, heading, detail], i) => `
        <li class="cinematic-step">
          ${icon(symbol, 25)}
          <h2>${heading}</h2><p>${detail}</p>
          ${i === 4 ? link('calculator', t("Open calculator", "Открыть калькулятор"), 'primary', 'calc') : ''}
        </li>`).join('')}
      </ol>
    </div>
  </section>`;
}

const clamp = value => Math.max(0, Math.min(1, value));
const frameDuration = 1 / 24;

export function connectHero() {
  const track = document.querySelector('.cinematic');
  if (!track) return () => {};

  const video = track.querySelector('video');
  const scene = track.querySelector('.cinematic-scene');
  const script = track.querySelector('.cinematic-script');
  const heading = track.querySelector('h1');
  const lastStep = track.querySelector('.cinematic-step:last-child');
  const smallScreen = matchMedia('(max-width: 820px) and (orientation: portrait), (max-width: 600px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const { signal } = events;
  const sizes = new ResizeObserver(measure);
  const proximity = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) loadNearby();
  }, { rootMargin: '240px 0px' });

  let master;
  let source = '';
  let near = false;
  let frame = 0;
  let start = 0;
  let distance = 1;
  let knee = 0.8;
  let height = 1;
  let headingTop = 0;
  let headingHeight = 1;
  let smoothTime = 0;
  let lastSeek = NaN;

  function queue() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function measure() {
    const top = track.getBoundingClientRect().top;
    height = scene.offsetHeight;
    start = top + scrollY;
    headingTop = heading.getBoundingClientRect().top - top;
    headingHeight = heading.offsetHeight;
    distance = Math.max(1, track.offsetHeight - height);
    knee = clamp((lastStep.getBoundingClientRect().bottom - top) / distance);
    queue();
  }

  function selectMaster() {
    master = smallScreen.matches ? masters.mobile : masters.desktop;
    const still = reducedMotion.matches || navigator.connection?.saveData;
    track.classList.toggle('cinematic-still', Boolean(still));
    const next = !still && near ? `/assets/hero/${master.name}.mp4` : '';
    if (source !== next) {
      source = next;
      smoothTime = 0;
      lastSeek = NaN;
      track.classList.remove('cinematic-video-ready');
      if (source) video.src = source;
      else video.removeAttribute('src');
      video.load();
    }
    measure();
  }

  function loadNearby() {
    near = true;
    proximity.disconnect();
    selectMaster();
  }

  function paint() {
    frame = 0;
    if (track.classList.contains('cinematic-still')) return;

    const scroll = scrollY - start;
    const progress = clamp(scroll / distance);
    const travel = progress <= knee ? 0 : (progress - knee) / (1 - knee);
    track.style.setProperty('--reveal', String(clamp(0.93 + Math.max(0, scroll) / (height * 0.44))));
    const exit = clamp((scroll - headingTop + height * 0.08) / (headingHeight + height * 0.08));
    track.style.setProperty('--title-exit', String(exit));
    track.style.setProperty('--roof', String(clamp((travel - 0.63) / 0.37)));

    if (!source || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !Number.isFinite(video.duration)) return;

    const end = Math.max(0, video.duration - frameDuration);
    const roof = Math.min(master.roofTime, end);
    const target = progress <= knee ? roof * progress / knee : roof + (end - roof) * travel;
    smoothTime += (target - smoothTime) * 0.22;
    if (Math.abs(target - smoothTime) < frameDuration / 2) smoothTime = target;

    // A busy decoder gets the latest scroll target after seeked, never a backlog of seeks.
    const tolerance = smoothTime === target ? 0.001 : frameDuration / 3;
    if (!video.seeking && smoothTime !== lastSeek && Math.abs(video.currentTime - smoothTime) > tolerance) {
      lastSeek = smoothTime;
      video.currentTime = smoothTime;
    }
    if (smoothTime !== target) queue();
  }

  video.addEventListener('loadeddata', queue, { signal });
  video.addEventListener('seeked', () => {
    track.classList.add('cinematic-video-ready');
    queue();
  }, { signal });
  video.addEventListener('error', () => track.classList.remove('cinematic-video-ready'), { signal });
  addEventListener('scroll', queue, { passive: true, signal });
  smallScreen.addEventListener('change', selectMaster, { signal });
  reducedMotion.addEventListener('change', selectMaster, { signal });
  navigator.connection?.addEventListener('change', selectMaster, { signal });
  sizes.observe(track);
  sizes.observe(script);
  sizes.observe(lastStep);
  sizes.observe(heading);
  proximity.observe(track);
  selectMaster();

  return () => {
    events.abort();
    sizes.disconnect();
    proximity.disconnect();
    cancelAnimationFrame(frame);
    if (source) {
      video.removeAttribute('src');
      video.load();
    }
  };
}
