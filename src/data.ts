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
  { id: 'CEM-042', name: 'Портландцемент ЦЕМ I 42,5Н', category: 'Цемент', unit: 'меш.', price: 600, cost: 450, kg: 50, min: 100, cell: 'A-01', initial: 640, detail: '50 кг · 40 мешков на палете' },
  { id: 'BRK-150', name: 'Кирпич рядовой М150', category: 'Кирпич', unit: 'шт.', price: 24, cost: 17, kg: 3.4, min: 1000, cell: 'B-01', initial: 14600, detail: '250 × 120 × 65 мм · полнотелый', dimensions: [250, 120, 65] },
  { id: 'BLK-500', name: 'Газосиликатный блок D500', category: 'Газосиликатные блоки', unit: 'шт.', price: 265, cost: 205, kg: 18, min: 120, cell: 'B-02', initial: 1320, detail: '600 × 300 × 200 мм · B2,5', dimensions: [600, 300, 200] },
  { id: 'MIX-025', name: 'Штукатурка цементно-известковая', category: 'Сухие строительные смеси', unit: 'меш.', price: 280, cost: 190, kg: 25, min: 80, cell: 'A-02', initial: 62, detail: '25 кг · для влажных помещений' },
  { id: 'GKL-125', name: 'Гипсокартон строительный', category: 'Гипсокартон', unit: 'шт.', price: 490, cost: 350, kg: 25, min: 45, cell: 'C-01', initial: 210, detail: '2500 × 1200 × 12,5 мм' },
  { id: 'PAV-060', name: 'Брусчатка серая', category: 'Бордюры и брусчатка', unit: 'пал.', price: 10800, cost: 7500, kg: 950, min: 8, cell: 'C-02', initial: 22, detail: 'Высота 60 мм · упаковка 10 м²' },
  { id: 'CEM-BULK', name: 'Портландцемент навалом', category: 'Цемент', unit: 'т', price: 10300, cost: 8100, kg: 1000, min: 15, cell: 'A-03', initial: 13, detail: 'Навалом · транспортировка цементовозом' },
  { id: 'BLK-VOL', name: 'Блоки для перегородок D500', category: 'Газосиликатные блоки', unit: 'м³', price: 7100, cost: 5700, kg: 500, min: 5, cell: 'B-03', initial: 22, detail: 'Объёмная позиция · заказ кратно 1 м³' }
];

export const zones = [
  { id: 'A', name: 'Цемент и сухие смеси', cells: ['A-01', 'A-02', 'A-03'], capacitiesKg: [27000, 18000, 25000] },
  { id: 'B', name: 'Стеновые материалы', cells: ['B-01', 'B-02', 'B-03'], capacitiesKg: [44000, 36000, 25000] },
  { id: 'C', name: 'Листы и благоустройство', cells: ['C-01', 'C-02', 'C-03'], capacitiesKg: [10500, 24500, 7000] }
];
export const cells = zones.flatMap(zone => zone.cells);
export const zoneCapacity = (zone: (typeof zones)[number]) => zone.capacitiesKg.reduce((sum, kg) => sum + kg, 0);
export const fleet = [
  { id: 'Т-01', name: 'Бортовой 5 т', capacity: 5000, kind: 'бортовой', bulk: false },
  { id: 'Т-02', name: 'Манипулятор 10 т', capacity: 10000, kind: 'манипулятор', bulk: false },
  { id: 'Т-03', name: 'Полуприцеп 20 т', capacity: 20000, kind: 'полуприцеп', bulk: false },
  { id: 'Т-04', name: 'Цементовоз 20 т', capacity: 20000, kind: 'цементовоз', bulk: true }
];

export const sites = [
  { id: 'object-1', name: 'Корпус А', address: 'Тамбов, демонстрационный объект А', stage: 'Кладка наружных стен' },
  { id: 'object-2', name: 'Логистический корпус Б', address: 'Тамбовский район, демонстрационный объект Б', stage: 'Внутренние перегородки' },
  { id: 'object-3', name: 'Площадка В', address: 'Тамбов, демонстрационный объект В', stage: 'Благоустройство' }
];

export function productById(id: string): Product {
  const product = products.find(item => item.id === id);
  if (!product) throw new Error('Товар не найден.');
  return product;
}
export function localDate(offset = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');
}
