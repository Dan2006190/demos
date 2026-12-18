const { text: stroyText, language: stroyLanguage } = window.portfolioLocale;
const stroyFormat = (() => {
  const english = stroyLanguage === 'en';
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const rubles = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  // Portfolio pricing uses a fixed illustrative scale. Estimates and units
  // stay in the original basis so every surface shares the same calculations.
  const demoRublesPerDollar = 40;
  const money = amount => english ? usd.format(amount / demoRublesPerDollar) : rubles.format(amount) + ' ₽';
  const range = (lo, hi) => english ? money(lo) + ' – ' + money(hi) : rubles.format(lo) + ' – ' + money(hi);
  function phone(value) {
    let digits = String(value || '').replace(/\D/g, '');
    const prefix = english ? '1' : '7';
    if (!english && digits[0] === '8') digits = prefix + digits.slice(1);
    if (digits[0] !== prefix || (digits.length === 10 && !String(value).startsWith('+'))) digits = prefix + digits;
    digits = digits.slice(1, 11);
    const area = digits.slice(0, 3);
    const exchange = digits.slice(3, 6);
    const local = digits.slice(6);
    return '+' + prefix + (area ? ' (' + area : '') + (area.length === 3 ? ')' : '') +
      (exchange ? ' ' + exchange : '') + (local ? '-' + (english ? local : local.slice(0, 2)) : '') +
      (!english && local.length > 2 ? '-' + local.slice(2) : '');
  }
  return { money, range, phone };
})();
