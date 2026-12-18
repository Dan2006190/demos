/* =====================================================================
   ЦЕНЫ СТРОЙДЕМО — ПРИМЕРНЫЕ (ДЕМО). Общие для калькулятора (index.html)
   и для «Ремонта в 3D» (viz.html).
   Компания заменяет их на свои: меняйте только числа в этом объекте.

   Калькулятор:
   work      — стоимость работ за единицу (м² или м³) по уровням
   materials — стоимость материалов за единицу по уровням
   options   — доп. опции: цена за единицу для каждого вида работ
               (нет ключа вида работ — опция для него недоступна),
               min — минимальная стоимость опции
   spread    — ширина вилки цены: 0.12 = ±12% (и в калькуляторе, и в 3D)

   Ремонт в 3D (finish):
   floor / walls / ceiling — покрытия, цена за м²: work — работы, mat — материалы
   skirting — плинтус, цена за погонный метр

   Дом снаружи в 3D (exterior) — ВСЕ ЦЕНЫ ПРИМЕР:
   roof / facade / plinth — кровля, фасад, цоколь, цена за м²: work — работы, mat — материалы
   gutter   — водосточная система, цена за погонный метр (желоба и трубы)
   demoRoof — демонтаж старой кровли за м²
   porch    — крыльцо за штуку (у каждой двери)
   ===================================================================== */
const PRICES = {
  currency: '₽',
  spread: 0.12,
  levels: {
    econ: { name: stroyText("Essential", "Эконом"),   desc: stroyText("Cost-effective materials for straightforward projects", "Бюджетные материалы российских производителей") },
    std:  { name: stroyText("Standard", "Стандарт"), desc: stroyText("Practical finishes from widely available brands", "Оптимум цены и качества, популярные бренды") },
    prem: { name: stroyText("Premium", "Премиум"),  desc: stroyText("Higher-end materials and detailed finishes", "Материалы премиум-класса, сложная отделка") }
  },
  works: {
    turnkey: {
      name: stroyText("Complete apartment renovation", "Ремонт квартиры под ключ"), unit: stroyText("m²", "м²"), qtyLabel: stroyText("Apartment floor area", "Площадь квартиры"),
      min: 10, max: 500, step: 1, def: 50,
      work:      { econ: 7000, std: 9500,  prem: 13500 },
      materials: { econ: 6000, std: 10000, prem: 18000 }
    },
    cosmetic: {
      name: stroyText("Cosmetic renovation", "Косметический ремонт"), unit: stroyText("m²", "м²"), qtyLabel: stroyText("Interior floor area", "Площадь помещений (по полу)"),
      min: 5, max: 500, step: 1, def: 40,
      work:      { econ: 2500, std: 3500, prem: 5000 },
      materials: { econ: 1200, std: 2200, prem: 4000 }
    },
    foundation: {
      name: stroyText("Foundations", "Фундамент"), unit: stroyText("m³", "м³"), qtyLabel: stroyText("Concrete volume", "Объём бетона"),
      min: 1, max: 300, step: 0.5, def: 20,
      work:      { econ: 3500, std: 4500, prem: 6000 },
      materials: { econ: 7000, std: 8500, prem: 11000 }
    },
    roof: {
      name: stroyText("Roofing", "Кровля"), unit: stroyText("m²", "м²"), qtyLabel: stroyText("Roof area", "Площадь кровли"),
      min: 10, max: 1000, step: 1, def: 120,
      work:      { econ: 900, std: 1300, prem: 1900 },
      materials: { econ: 800, std: 1600, prem: 3200 }
    },
    facade: {
      name: stroyText("Siding and cladding", "Фасад"), unit: stroyText("m²", "м²"), qtyLabel: stroyText("Exterior wall area", "Площадь фасада"),
      min: 10, max: 2000, step: 1, def: 150,
      work:      { econ: 1200, std: 1700, prem: 2500 },
      materials: { econ: 900,  std: 1800, prem: 3500 }
    }
  },
  options: {
    demolition: {
      name: stroyText("Demolition", "Демонтаж"), desc: stroyText("Remove existing finishes and assemblies", "Снятие старых покрытий и конструкций"),
      prices: { turnkey: 500, cosmetic: 250, roof: 300, facade: 250 }
    },
    garbage: {
      name: stroyText("Debris removal", "Вывоз мусора"), desc: stroyText("Load and dispose of construction debris", "Погрузка и вывоз строительного мусора"),
      prices: { turnkey: 150, cosmetic: 80, foundation: 250, roof: 120, facade: 100 },
      min: 3500
    },
    design: {
      name: stroyText("Design package", "Дизайн-проект"), desc: stroyText("Layout, visualization, and construction drawings", "Планировка, визуализация, рабочие чертежи"),
      prices: { turnkey: 1200, cosmetic: 600, facade: 300 },
      min: 20000
    }
  },
  finish: {
    floor: {
      lam_light: { name: stroyText("Light laminate", "Ламинат светлый"), desc: stroyText("Class 33 with underlayment", "33 класс, с подложкой"), work: 450,  mat: 1100 },
      lam_dark:  { name: stroyText("Dark laminate", "Ламинат тёмный"),  desc: stroyText("Class 33 with underlayment", "33 класс, с подложкой"), work: 450,  mat: 1300 },
      tile:      { name: stroyText("Tile", "Плитка"),          desc: stroyText("60 × 60 cm porcelain tile", "Керамогранит 60×60"),    work: 1400, mat: 1500 },
      spc:       { name: stroyText("Luxury vinyl plank", "Кварцвинил"),      desc: stroyText("Water-resistant click-lock flooring", "Замковый, влагостойкий"), work: 550, mat: 2100 }
    },
    walls: {
      paint:     { name: stroyText("Paint", "Покраска"), desc: stroyText("Skim coat, primer, and two coats of paint", "Шпаклёвка, грунт, 2 слоя"), work: 650,  mat: 250 },
      wallpaper: { name: stroyText("Wallpaper", "Обои"),     desc: stroyText("Non-woven wallpaper with surface preparation", "Флизелиновые, с подготовкой"), work: 500, mat: 550 },
      tile:      { name: stroyText("Tile", "Плитка"),   desc: stroyText("30 × 60 cm bathroom wall tile", "Настенная 30×60, для ванной"), work: 1700, mat: 1300 }
    },
    ceiling: {
      paint:   { name: stroyText("Paint", "Покраска"),        desc: stroyText("Skim coat and two coats", "Шпаклёвка, 2 слоя"),    work: 750, mat: 200 },
      stretch: { name: stroyText("Gloss stretch ceiling", "Натяжной глянец"), desc: stroyText("PVC membrane and installation", "ПВХ-полотно, монтаж"),  work: 450, mat: 550 }
    },
    skirting: { name: stroyText("Baseboard", "Плинтус"), unit: stroyText("linear m", "пог. м"), work: 200, mat: 280 }
  },
  exterior: {
    note: stroyText("Sample", "пример"),
    roof: {
      tile_red:      { name: stroyText("Red metal tile", "Металлочерепица красная"), work: 1300, mat: 1100 },
      tile_graphite: { name: stroyText("Graphite metal tile", "Металлочерепица графит"),  work: 1300, mat: 1100 },
      tile_brown:    { name: stroyText("Brown metal tile", "Металлочерепица коричневая"), work: 1300, mat: 1100 },
      prof:          { name: stroyText("Corrugated metal", "Профнастил"),     work: 1100, mat: 800 },
      soft:          { name: stroyText("Asphalt roofing", "Мягкая кровля"),  work: 1300, mat: 1400 },
      seam:          { name: stroyText("Standing seam", "Фальцевая"),      work: 1900, mat: 2200 }
    },
    facade: {
      siding_light:  { name: stroyText("Light siding", "Сайдинг светлый"),    work: 1200, mat: 900 },
      siding_dark:   { name: stroyText("Dark siding", "Сайдинг тёмный"),     work: 1200, mat: 1100 },
      brick:         { name: stroyText("Brick-look panels", "Панели под кирпич"),  work: 1500, mat: 1800 },
      stone:         { name: stroyText("Stone-look panels", "Панели под камень"),  work: 1700, mat: 2300 },
      plaster_white: { name: stroyText("White stucco", "Штукатурка белая"),   work: 1400, mat: 700 },
      plaster_grey:  { name: stroyText("Gray stucco", "Штукатурка серая"),   work: 1400, mat: 750 }
    },
    plinth: {
      plaster: { name: stroyText("Gray stucco", "Штукатурка серая"), work: 1200, mat: 500 },
      stone:   { name: stroyText("Stone finish", "Под камень"),       work: 1700, mat: 2300 },
      clinker: { name: stroyText("Dark brick veneer", "Клинкер тёмный"),   work: 1800, mat: 2400 }
    },
    gutter:   { name: stroyText("Gutters", "Водостоки"), unit: stroyText("linear m", "пог. м"), work: 450, mat: 850 },
    demoRoof: { name: stroyText("Remove existing roofing", "Демонтаж старой кровли"), unit: stroyText("m²", "м²"), work: 300, mat: 0 },
    porch: {
      plain:  { name: stroyText("With steps", "Со ступенями"), unit: stroyText("each", "шт."), work: 25000, mat: 20000 },
      canopy: { name: stroyText("Covered", "С навесом"),    unit: stroyText("each", "шт."), work: 38000, mat: 37000 }
    }
  }
};
