const { text: kkText, language: kkLanguage, locale: kkLocale } = window.portfolioLocale;
const kkEnglish = kkLanguage === 'en';
const kkUsd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const kkRubles = new Intl.NumberFormat('ru-RU');
// All order arithmetic stays in the original demo price units.
const kkMoney = value => kkEnglish ? kkUsd.format(Number(value || 0) / 50) : kkRubles.format(Number(value || 0)) + ' ₽';
const kkTime = date => date.toLocaleTimeString(kkLocale, {
  hour: kkEnglish ? 'numeric' : '2-digit', minute: '2-digit', hour12: kkEnglish
});
const kkClock = time => {
  if (!kkEnglish || !/^\d{1,2}:\d{2}$/.test(time)) return time;
  const date = new Date();
  const [hour, minute] = time.split(':').map(Number);
  date.setHours(hour, minute, 0, 0);
  return kkTime(date);
};

const kkNames = [
  [
    "Ветчина с грибами",
    "Ham and mushroom"
  ],
  [
    "Супер пепперони",
    "Loaded pepperoni"
  ],
  [
    "Маргарита",
    "Margherita"
  ],
  [
    "4 сыра",
    "Four cheese"
  ],
  [
    "Мексиканская",
    "Mexican-style chicken"
  ],
  [
    "Дары моря",
    "Seafood"
  ],
  [
    "Колибри",
    "Colibri"
  ],
  [
    "Супермясная",
    "Meat lovers"
  ],
  [
    "Двойной бекон",
    "Double bacon"
  ],
  [
    "Каламбур",
    "Four-way sampler"
  ],
  [
    "Римская",
    "Roman-style"
  ],
  [
    "Курица с ананасом",
    "Chicken and pineapple"
  ],
  [
    "Пепперони",
    "Pepperoni"
  ],
  [
    "По-тамбовски",
    "House special"
  ],
  [
    "Курица терияки",
    "Teriyaki chicken"
  ],
  [
    "Сладкая",
    "Dessert pizza"
  ],
  [
    "Ветчинная",
    "Double ham"
  ],
  [
    "С лососем",
    "Salmon"
  ],
  [
    "Карбонара",
    "Carbonara"
  ],
  [
    "Курица с грибами",
    "Chicken and mushroom"
  ],
  [
    "Овощная",
    "Garden vegetable"
  ],
  [
    "Цезарь",
    "Chicken Caesar pizza"
  ],
  [
    "Старопражские",
    "Old Prague sausages"
  ],
  [
    "Жатецкие с сыром",
    "Žatec cheese sausages"
  ],
  [
    "Нюрнбергские колбаски",
    "Nuremberg sausages"
  ],
  [
    "Баварские",
    "Bavarian sausages"
  ],
  [
    "Словенская",
    "Slovenian sausages"
  ],
  [
    "По-пльзеньски",
    "Pilsen-style sausages"
  ],
  [
    "По-вацлавски",
    "Wenceslas-style sausages"
  ],
  [
    "«Метровая колбаса»",
    "The Yardlong"
  ],
  [
    "«Расколбас»",
    "Sausage sharing platter"
  ],
  [
    "По-берлински",
    "Berlin-style ribs"
  ],
  [
    "По-чешски",
    "Czech-style honey ribs"
  ],
  [
    "С клюквенным соусом",
    "Cranberry-glazed ribs"
  ],
  [
    "По-австрийски",
    "Austrian-style ribs"
  ],
  [
    "Сливочные",
    "Creamy mushroom ribs"
  ],
  [
    "По-канадски",
    "Canadian-style ribs"
  ],
  [
    "Ассорти из рёбер",
    "Mixed ribs platter"
  ],
  [
    "Пицца «Колибри»",
    "Colibri pizza"
  ],
  [
    "Баварские колбаски",
    "Bavarian sausages"
  ],
  [
    "Рёбра по-чешски, в мёде",
    "Czech-style honey ribs"
  ],
  [
    "Салат «Вальдбах»",
    "Waldbach salad"
  ],
  [
    "Анна",
    "Avery"
  ],
  [
    "Игорь",
    "Jordan"
  ],
  [
    "Светлана",
    "Morgan"
  ],
  [
    "Дмитрий",
    "Casey"
  ],
  [
    "Ксения",
    "Taylor"
  ],
  [
    "Павел",
    "Elliot"
  ],
  [
    "Олег",
    "Cameron"
  ],
  [
    "Марина",
    "Riley"
  ],
  [
    "Алексей",
    "Sage"
  ],
  [
    "Наталья",
    "Natalie"
  ],
  [
    "Евгений",
    "Evan"
  ],
  [
    "Юлия",
    "Jamie"
  ],
  [
    "ул. Советская",
    "Sample Lane"
  ],
  [
    "ул. Мичуринская",
    "Demo Way"
  ],
  [
    "ул. Интернациональная",
    "Example Avenue"
  ],
  [
    "ул. Гастелло",
    "Sample Avenue"
  ],
  [
    "ул. Карла Маркса",
    "Model Street"
  ],
  [
    "Новый",
    "New"
  ],
  [
    "Принят",
    "Accepted"
  ],
  [
    "Готовится",
    "Preparing"
  ],
  [
    "Отдан",
    "Completed"
  ],
  [
    "Принять",
    "Accept"
  ],
  [
    "Елена",
    "Eleanor"
  ],
  [
    "Сергей",
    "Sam"
  ],
  [
    "Хотят поставить свою пластинку",
    "Bringing their own record to play"
  ],
  [
    "Татьяна",
    "Tessa"
  ],
  [
    "Алина",
    "Alina"
  ],
  [
    "День рождения, торт свой",
    "Birthday. Bringing their own cake."
  ],
  [
    "Николай",
    "Nicholas"
  ],
  [
    "Обед, торопится",
    "Lunch. Short on time."
  ],
  [
    "Роман",
    "Roman"
  ],
  [
    "Ирина",
    "Irene"
  ],
  [
    "Нужен детский стул",
    "Needs a high chair"
  ],
  [
    "Артём",
    "Arthur"
  ],
  [
    "Компания, придут к началу концерта",
    "Group arriving when the show starts"
  ],
  [
    "Глеб",
    "Glen"
  ],
  [
    "Ольга",
    "Morgan"
  ],
  [
    "Дарья",
    "Daria"
  ],
  [
    "Пожелание: у окна (демо-заявка «с сайта»)",
    "Window seating requested in this sample web inquiry"
  ],
  [
    "День рождения",
    "Birthday"
  ],
  [
    "Зал с часами (до 25 гостей)",
    "Clock Room (up to 25 guests)"
  ],
  [
    "Мария",
    "Maria"
  ],
  [
    "Нужен проектор для слайд-шоу",
    "Needs a projector for a slideshow"
  ],
  [
    "Корпоратив",
    "Company party"
  ],
  [
    "Основной зал (до 50 гостей, фуршет до 70)",
    "Main dining room (50 seated or 70 standing)"
  ],
  [
    "Андрей",
    "Andrew"
  ],
  [
    "Бюджет около 2 000 ₽ на человека",
    "Budget around $40 per guest"
  ],
  [
    "Юбилей",
    "Anniversary"
  ],
  [
    "Уголок у проигрывателя (до 10 гостей)",
    "Record Player Nook (up to 10 guests)"
  ],
  [
    "Галина",
    "Gail"
  ],
  [
    "Перезвонили, думает над меню",
    "Called back. Reviewing menu options."
  ],
  [
    "Выпускной",
    "Graduation"
  ],
  [
    "Сет «Старатель», живая музыка",
    "Prospector package and live music"
  ],
  [
    "Диван",
    "Booth"
  ],
  [
    "У окна",
    "Window table"
  ],
  [
    "Без пожеланий",
    "No preference"
  ],
  [
    "Ближе к музыкантам",
    "Near the stage"
  ],
  [
    "Тихий стол",
    "Quiet table"
  ],
  [
    "Свадьба",
    "Wedding"
  ],
  [
    "Другое",
    "Other"
  ],
  [
    "Основной зал",
    "Main dining room"
  ],
  [
    "Зал с часами",
    "Clock Room"
  ],
  [
    "Уголок у проигрывателя",
    "Record Player Nook"
  ],
  [
    "Сегодня к",
    "Today at"
  ],
  [
    "Завтра к",
    "Tomorrow at"
  ]
];
const kkDisplayNames = new Map(kkNames.map(([ru, en]) => kkEnglish ? [ru, en] : [en, ru]));
const kkDisplay = name => kkDisplayNames.get(name) ?? name;
function kkDemoPhone(phone) {
  const match = String(phone || '').replace(/\D/g, '');
  if (!kkEnglish || !/^7900\d{7}$/.test(match)) return phone;
  for (let n = 0; n < 100; n++) {
    const expected = '7900' + (100 + n * 137 % 900) + String((n * 29 + 11) % 100).padStart(2, '0') + String((n * 53 + 7) % 100).padStart(2, '0');
    if (match === expected) return '+1 (503) 555-01' + String(n).padStart(2, '0');
  }
  return '+1 (503) 555-01' + match.slice(-2);
}

function kkContactPhone(record) {
  return record.src === 'demo' || record.src === 'test' ? kkDemoPhone(record.phone) : record.phone;
}

function kkDemoAddress(record) {
  if (record.src !== 'demo' && record.src !== 'test') return record.addr;
  const match = String(record.addr || '').match(/^(.*),\s*(\d+)$/);
  if (!match) return record.addr;
  return kkEnglish ? match[2] + ' ' + kkDisplay(match[1]) : kkDisplay(match[1]) + ', ' + match[2];
}
