import { t } from './locale.ts';
export interface Product {
  id: string;
  name: string;
  category: string;
  unit: string;
  price: number;
  cost: number;
  kg: number;
  min: number;
  cell: string;
  initial: number;
  detail: string;
  dimensions?: [number, number, number];
}

export const products: Product[] = [
  { id: 'CEM-042', name: t("Portland cement CEM I 42.5 N", "Портландцемент ЦЕМ I 42,5Н"), category: t("Cement", "Цемент"), unit: t("bags", "меш."), price: 600, cost: 450, kg: 50, min: 100, cell: 'A-01', initial: 640, detail: t("50 kg · 40 bags per pallet", "50 кг · 40 мешков на палете") },
  { id: 'BRK-150', name: t("Solid clay brick M150", "Кирпич рядовой М150"), category: t("Brick", "Кирпич"), unit: t("units", "шт."), price: 24, cost: 17, kg: 3.4, min: 1000, cell: 'B-01', initial: 14600, detail: t("250 × 120 × 65 mm · solid", "250 × 120 × 65 мм · полнотелый"), dimensions: [250, 120, 65] },
  { id: 'BLK-500', name: t("D500 autoclaved aerated concrete block", "Газосиликатный блок D500"), category: t("AAC blocks", "Газосиликатные блоки"), unit: t("units", "шт."), price: 265, cost: 205, kg: 18, min: 120, cell: 'B-02', initial: 1320, detail: t("600 × 300 × 200 mm · B2.5", "600 × 300 × 200 мм · B2,5"), dimensions: [600, 300, 200] },
  { id: 'MIX-025', name: t("Cement-lime plaster", "Штукатурка цементно-известковая"), category: t("Dry mixes", "Сухие строительные смеси"), unit: t("bags", "меш."), price: 280, cost: 190, kg: 25, min: 80, cell: 'A-02', initial: 62, detail: t("25 kg · suitable for damp rooms", "25 кг · для влажных помещений") },
  { id: 'GKL-125', name: t("Standard drywall panel", "Гипсокартон строительный"), category: t("Drywall", "Гипсокартон"), unit: t("units", "шт."), price: 490, cost: 350, kg: 25, min: 45, cell: 'C-01', initial: 210, detail: t("2,500 × 1,200 × 12.5 mm", "2500 × 1200 × 12,5 мм") },
  { id: 'PAV-060', name: t("Gray paving blocks", "Брусчатка серая"), category: t("Curbs and pavers", "Бордюры и брусчатка"), unit: t("pallets", "пал."), price: 10800, cost: 7500, kg: 950, min: 8, cell: 'C-02', initial: 22, detail: t("60 mm thick · 10 m² per pallet", "Высота 60 мм · упаковка 10 м²") },
  { id: 'CEM-BULK', name: t("Bulk Portland cement", "Портландцемент навалом"), category: t("Cement", "Цемент"), unit: t("t", "т"), price: 10300, cost: 8100, kg: 1000, min: 15, cell: 'A-03', initial: 13, detail: t("Bulk delivery by cement tanker", "Навалом · транспортировка цементовозом") },
  { id: 'BLK-VOL', name: t("D500 partition blocks", "Блоки для перегородок D500"), category: t("AAC blocks", "Газосиликатные блоки"), unit: t("m³", "м³"), price: 7100, cost: 5700, kg: 500, min: 5, cell: 'B-03', initial: 22, detail: t("Order in 1 m³ increments", "Объёмная позиция · заказ кратно 1 м³") }
];

export const zones = [
  { id: 'A', name: t("Cement and dry mixes", "Цемент и сухие смеси"), cells: ['A-01', 'A-02', 'A-03'], capacitiesKg: [27000, 18000, 25000] },
  { id: 'B', name: t("Masonry materials", "Стеновые материалы"), cells: ['B-01', 'B-02', 'B-03'], capacitiesKg: [44000, 36000, 25000] },
  { id: 'C', name: t("Panels and landscaping", "Листы и благоустройство"), cells: ['C-01', 'C-02', 'C-03'], capacitiesKg: [10500, 24500, 7000] }
];
export const cells = zones.flatMap(zone => zone.cells);
export const zoneCapacity = (zone: (typeof zones)[number]) => zone.capacitiesKg.reduce((sum, kg) => sum + kg, 0);
export const fleet = [
  { id: 'Т-01', name: t("5 t flatbed", "Бортовой 5 т"), capacity: 5000, kind: t("Flatbed", "бортовой"), bulk: false },
  { id: 'Т-02', name: t("10 t crane truck", "Манипулятор 10 т"), capacity: 10000, kind: t("Crane truck", "манипулятор"), bulk: false },
  { id: 'Т-03', name: t("20 t semi-trailer", "Полуприцеп 20 т"), capacity: 20000, kind: t("Semi-trailer", "полуприцеп"), bulk: false },
  { id: 'Т-04', name: t("20 t cement tanker", "Цементовоз 20 т"), capacity: 20000, kind: t("Cement tanker", "цементовоз"), bulk: true }
];

export const sites = [
  { id: 'object-1', name: t("Building A", "Корпус А"), address: t("12 Sample Yard, Alder Bay, OR", "Тамбов, демонстрационный объект А"), stage: t("Exterior masonry", "Кладка наружных стен") },
  { id: 'object-2', name: t("Distribution Center B", "Логистический корпус Б"), address: t("34 Sample Yard, Alder Bay, OR", "Тамбовский район, демонстрационный объект Б"), stage: t("Interior partitions", "Внутренние перегородки") },
  { id: 'object-3', name: t("Site C", "Площадка В"), address: t("56 Sample Yard, Alder Bay, OR", "Тамбов, демонстрационный объект В"), stage: t("Site improvements", "Благоустройство") }
];

export function productById(id: string): Product {
  const product = products.find(item => item.id === id);
  if (!product) throw new Error(t("Product not found.", "Товар не найден."));
  return product;
}
export function localDate(offset = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');
}
