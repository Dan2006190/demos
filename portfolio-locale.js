(function () {
  'use strict';

  const preference = 'west-digital.locale';
  const url = new URL(location.href);
  const requested = url.searchParams.get('lang');
  let language = 'en';
  try {
    if (requested === 'en' || requested === 'ru') {
      language = requested;
      localStorage.setItem(preference, language);
      url.searchParams.delete('lang');
      history.replaceState(history.state, '', url);
    } else if (localStorage.getItem(preference) === 'ru') {
      language = 'ru';
    }
  } catch {
    if (requested === 'ru') language = 'ru';
  }

  document.documentElement.lang = language;
  const text = (english, russian) => language === 'en' ? english : russian;

  function init() {
    if (language === 'ru') {
      document.querySelectorAll('[data-ru]').forEach(node => {
        node.textContent = node.dataset.ru;
      });
      document.querySelectorAll('[data-ru-label]').forEach(node => {
        node.setAttribute('aria-label', node.dataset.ruLabel);
      });
      for (const attr of ['placeholder', 'content', 'title', 'alt', 'href']) {
        document.querySelectorAll('[data-ru-' + attr + ']').forEach(node => {
          node.setAttribute(attr, node.getAttribute('data-ru-' + attr));
        });
      }
    }
    document.querySelectorAll('[data-portfolio-language]').forEach(switcher => {
      switcher.setAttribute('aria-label', text('Language', 'Язык'));
      switcher.querySelectorAll('button').forEach(button => {
        const target = button.value;
        button.setAttribute('aria-pressed', String(target === language));
        button.addEventListener('click', () => {
          if (target === language) return;
          try {
            localStorage.setItem(preference, target);
          } catch {
            // The URL fallback works for a direct visit without storage.
            const url = new URL(location.href);
            url.searchParams.set('lang', target);
            location.replace(url);
            return;
          }
          const url = new URL(location.href);
          if (url.searchParams.has('lang')) {
            url.searchParams.delete('lang');
            history.replaceState(history.state, '', url);
          }
          location.reload();
        });
      });
    });
  }

  window.addEventListener('storage', event => {
    if (event.key !== preference && event.key !== null) return;
    const next = event.newValue === 'ru' ? 'ru' : 'en';
    if (next !== language) location.reload();
  });
  window.portfolioLocale = Object.freeze({
    get language() { return language; },
    get locale() { return text('en-US', 'ru-RU'); },
    text,
    init
  });
})();
