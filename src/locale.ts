const browser = typeof document !== 'undefined';
const preference = 'west-digital.locale';

function readLanguage() {
  if (!browser) return 'ru';
  const requested = new URLSearchParams(location.search).get('lang');
  if (requested === 'ru' || requested === 'en') return requested;
  try {
    if (localStorage.getItem(preference) === 'ru') return 'ru';
  } catch {
    // A fresh browser defaults to English even without storage.
  }
  return 'en';
}

export const language = readLanguage();
export const locale = language === 'en' ? 'en-US' : 'ru-RU';
export const t = (english: string, russian: string) => language === 'en' ? english : russian;
// A fixed portfolio price scale keeps each translated line price exact to a cent.
export const moneyUnits = (value: number) => language === 'en' ? value / 100 : value;
export const exportMoney = (value: number) => language === 'en' ? moneyUnits(value).toFixed(2) : value;

export const languagePicker = '<div class="language-picker" role="group" aria-label="' + t('Language','Язык') + '">' +
  (['en','ru'] as const).map(value => '<button type="button" data-language="' + value + '" lang="' + value + '" aria-label="' +
    (value === 'en' ? 'English' : 'Русский') + '" aria-pressed="' + (value === language) + '">' + value.toUpperCase() + '</button>').join('') + '</div>';

if (browser) {
  document.documentElement.lang = language;
  if (language === 'ru') {
    document.querySelectorAll<HTMLElement>('[data-ru]').forEach(node => { node.textContent = node.dataset.ru ?? ''; });
    document.querySelectorAll<HTMLElement>('[data-ru-content]').forEach(node => { node.setAttribute('content', node.dataset.ruContent ?? ''); });
  }

  document.addEventListener('click', event => {
    const requested = (event.target as Element | null)?.closest<HTMLElement>('[data-language]')?.dataset.language;
    if ((requested !== 'en' && requested !== 'ru') || requested === language) return;
    const url = new URL(location.href);
    try {
      localStorage.setItem(preference, requested);
    } catch {
      url.searchParams.set('lang', requested);
      location.replace(url);
      return;
    }
    if (url.searchParams.has('lang')) {
      url.searchParams.delete('lang');
      history.replaceState(history.state, '', url);
    }
    location.reload();
  });
}

const refPrefixes: Record<string, string> = {'ПР-':'PR-','ЗК-':'PO-','Т-':'T-'};
export const displayRef = (value: string) => language === 'en'
  ? value.replace(/^(ПР|ЗК|Т)-/, prefix => refPrefixes[prefix])
  : value;

const addresses = [
  ['Тамбов, бульвар Строителей, 6Б','600 Sample Industrial Way, Alder Bay, OR'],
  ['Тамбов, демонстрационный объект А','12 Sample Yard, Alder Bay, OR'],
  ['Тамбовский район, демонстрационный объект Б','34 Sample Yard, Alder Bay, OR'],
  ['Тамбов, демонстрационный объект В','56 Sample Yard, Alder Bay, OR']
] as const;
const categoryNames = [
  ['Цемент', 'Cement'], ['Кирпич', 'Brick'], ['Газосиликатные блоки', 'AAC blocks'],
  ['Сухие строительные смеси', 'Dry mixes'], ['Гипсокартон', 'Drywall'],
  ['Бордюры и брусчатка', 'Curbs and pavers']
] as const;
export function displayCategory(category: string) {
  const match = categoryNames.find(pair => pair.some(value => value === category));
  return match ? t(match[1], match[0]) : category;
}
export function displayAddress(address: string) {
  const match = addresses.find(pair => pair.some(value => value === address));
  return match ? t(match[1], match[0]) : address;
}

const labels = new Map([
  ['Новый','New'],['В резерве','Reserved'],['Комплектация','Picking'],['Готов к отгрузке','Ready to dispatch'],
  ['В пути','En route'],['Выполнен','Completed'],['Отменён','Canceled'],['Заказ оформлен','Order placed'],
  ['Резерв','Reserved'],['Поступление','Receipt'],['Инвентаризация','Cycle count'],['Корректировка','Adjustment'],
  ['Освобождение резерва','Reservation released'],['Отгрузка','Dispatch'],
  ['Бортовой 5 т','5 t flatbed'],['Манипулятор 10 т','10 t crane truck'],
  ['Полуприцеп 20 т','20 t semi-trailer'],['Цементовоз 20 т','20 t cement tanker']
]);
export function displayLog(label: string): string {
  if (language === 'ru') return label;
  const exact = labels.get(label);
  if (exact) return exact;
  const prefixes = [['Назначен транспорт ','Vehicle assigned: '],['Перемещение в ','Transfer to '],['Перемещение из ','Transfer from ']];
  const prefix = prefixes.find(([ru]) => label.startsWith(ru));
  return prefix ? prefix[1] + displayLog(label.slice(prefix[0].length)) : label;
}

export const salesEmail = 'sales@promreserve.example';
export const salesPhone = t('+1 (503) 555-0128', '+7 (4752) 63-31-16');
export const dispatchPhone = t('+1 (503) 555-0132', '+7 (4752) 63-31-28');
export const tel = (number: string) => 'tel:+' + number.replace(/\D/g, '');
export const contactEmail = t(salesEmail, 'promrest@mail.ru');
