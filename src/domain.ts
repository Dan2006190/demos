import { t, displayLog } from './locale.ts';
import { cells, fleet, localDate, productById, products, sites, zoneCapacity, zones } from './data.ts';

const storedStates = {
  new: "Новый", reserved: "В резерве", picking: "Комплектация", ready: "Готов к отгрузке",
  transit: "В пути", complete: "Выполнен", cancelled: "Отменён"
} as const;
export const states = Object.fromEntries(Object.entries(storedStates).map(([key, value]) => [key, displayLog(value)])) as Record<keyof typeof storedStates, string>;
export type Status = keyof typeof states;
export type Channel = 'commerce' | 'business';
export type Method = 'delivery' | 'pickup';
export type Line = { id: string; qty: number };
export type Position = Line & { cell: string };
export type Order = {
  id: string; created: string; date: string; address: string; method: Method; distance: number;
  site: string; channel: Channel; lines: (Line & { price: number })[]; allocations: Position[];
  cost: number; freight: number; kg: number; status: Status; truck: string;
  history: { label: string; at: string }[];
};
type Movement = Position & { at: string; reason: string; order?: string };
type Purchase = { id: string; item: string; qty: number; cell: string; received: boolean };
export type State = {
  version: 1; sequence: number; positions: Position[]; orders: Order[];
  movements: Movement[]; purchases: Purchase[]; carts: Record<Channel, Line[]>;
};
export type OrderInput = {
  channel: Channel; lines: Line[]; method: Method; date: string; address: string;
  distance: number; site: string;
};

const now = () => new Date().toISOString();
const fleetLogName: Record<string, string> = { 'Т-01': 'Бортовой 5 т', 'Т-02': 'Манипулятор 10 т', 'Т-03': 'Полуприцеп 20 т', 'Т-04': 'Цементовоз 20 т' };
const holding = (status: Status) => ['reserved', 'picking', 'ready'].includes(status);
const assert = (valid: unknown, message: string) => { if (!valid) throw new Error(message); };
const isQty = (qty: number) => Number.isSafeInteger(qty) && qty > 0 && qty <= 1_000_000;
const normalLines = (lines: Line[]) => {
  const groups = new Map<string, number>();
  for (const { id, qty } of lines) {
    productById(id);
    assert(isQty(qty), t("Enter a positive whole-number quantity.", "Введите целое положительное количество."));
    groups.set(id, (groups.get(id) ?? 0) + qty);
  }
  return [...groups].map(([id, qty]) => {
    assert(isQty(qty), t("The quantity exceeds the demo limit.", "Количество превышает предел демонстрации."));
    return { id, qty };
  });
};

export function positionStock(state: State, id: string, cell: string) {
  const physical = state.positions.find(pos => pos.id === id && pos.cell === cell)?.qty ?? 0;
  const reserved = state.orders.filter(order => holding(order.status))
    .flatMap(order => order.allocations).filter(pos => pos.id === id && pos.cell === cell)
    .reduce((sum, pos) => sum + pos.qty, 0);
  return { physical, reserved, available: physical - reserved };
}
export function stock(state: State, id: string) {
  return cells.map(cell => positionStock(state, id, cell)).reduce((acc, item) => ({
    physical: acc.physical + item.physical, reserved: acc.reserved + item.reserved,
    available: acc.available + item.available
  }), { physical: 0, reserved: 0, available: 0 });
}
export function priceFor(id: string, channel: Channel) {
  return Math.round(productById(id).price * (channel === 'business' ? 0.94 : 1));
}
export function quote(lines: Line[], channel: Channel, method: Method, km: number) {
  const cost = lines.reduce((sum, line) => sum + line.qty * priceFor(line.id, channel), 0);
  const kg = Math.round(lines.reduce((sum, line) => sum + line.qty * productById(line.id).kg, 0) * 10) / 10;
  const freight = method === 'delivery' && lines.length ? Math.round(1600 + Math.max(0, km || 0) * 56 + Math.max(0, kg - 1000) * .32) : 0;
  return { cost, kg, freight, total: cost + freight };
}
function record(order: Order, label: string, at = now()) { order.history.push({ label, at }); }

export function setCart(state: State, channel: Channel, id: string, qty: number) {
  productById(id);
  assert(qty === 0 || isQty(qty), t("Enter a positive whole-number quantity.", "Введите целое положительное количество."));
  assert(qty <= stock(state, id).available, t("The requested quantity exceeds available stock.", "Количество превышает доступный остаток."));
  const cart = state.carts[channel].filter(item => item.id !== id);
  state.carts[channel] = qty ? [...cart, { id, qty }] : cart;
}
export function addCart(state: State, channel: Channel, id: string, qty: number) {
  assert(isQty(qty), t("Enter a positive whole-number quantity.", "Введите целое положительное количество."));
  setCart(state, channel, id, (state.carts[channel].find(item => item.id === id)?.qty ?? 0) + qty);
}
export function repeatOrder(state: State, channel: Channel, order: Order) {
  const combined = normalLines([...state.carts[channel], ...order.lines]);
  combined.forEach(line => assert(line.qty <= stock(state, line.id).available, t("There is insufficient stock to reorder these items.", "Недостаточно товара для повтора заказа.")));
  state.carts[channel] = combined;
}
export function createOrder(state: State, input: OrderInput, created = now(), seed = false) {
  const lines = normalLines(input.lines);
  assert(lines.length && (input.method === 'delivery' || input.method === 'pickup'), t("Review your order items and fulfillment method.", "Проверьте состав и способ получения."));
  const parsedDate = new Date(input.date + 'T00:00:00.000Z');
  assert(/^\d{4}-\d{2}-\d{2}$/.test(input.date) && Number.isFinite(+parsedDate) &&
    parsedDate.toISOString().slice(0, 10) === input.date && (seed || input.date >= localDate()),
  t("Choose a valid date on or after today.", "Выберите существующую дату не раньше сегодняшней."));
  assert(input.method !== 'delivery' || (input.address.trim().length >= 5 && Number.isFinite(input.distance) && input.distance >= 0 && input.distance <= 500), t("Enter an address and a distance of 0 to 500 km.", "Укажите адрес и расстояние от 0 до 500 км."));
  assert(!input.site || sites.some(site => site.id === input.site), t("Select an existing job site.", "Выберите существующий объект."));
  for (const line of lines) assert(line.qty <= stock(state, line.id).available, t("Insufficient stock: ", "Недостаточно товара: ") + productById(line.id).name);
  const { cost, kg, freight } = quote(lines, input.channel, input.method, input.distance);
  const id = 'ПР-' + ++state.sequence;
  const order: Order = { id, created, date: input.date, address: input.method === 'pickup' ? t("600 Sample Industrial Way, Alder Bay, OR", "Тамбов, бульвар Строителей, 6Б") : input.address.trim(),
    method: input.method, distance: input.method === 'pickup' ? 0 : input.distance, channel: input.channel, site: input.site,
    lines: lines.map(line => ({ ...line, price: priceFor(line.id, input.channel) })), cost, kg, freight,
    status: 'new', truck: '', allocations: [], history: [] };
  record(order, "Заказ оформлен", created);
  state.orders.unshift(order);
  return order;
}
export function checkout(state: State, input: Omit<OrderInput, 'lines'>) {
  const order = createOrder(state, { ...input, lines: state.carts[input.channel] });
  state.carts[input.channel] = [];
  return order;
}
function reserve(state: State, order: Order) {
  const allocations: Position[] = [];
  for (const line of order.lines) {
    let remaining = line.qty;
    for (const cell of cells) {
      const qty = Math.min(remaining, positionStock(state, line.id, cell).available);
      if (qty > 0) allocations.push({ id: line.id, cell, qty });
      remaining -= qty;
    }
    assert(!remaining, t("Insufficient stock to reserve: ", "Недостаточно для резерва: ") + productById(line.id).name);
  }
  order.allocations = allocations;
  for (const line of allocations) state.movements.unshift({ ...line, at: now(), reason: "Резерв", order: order.id });
}
function changePosition(state: State, id: string, cell: string, qty: number, reason: string, order?: string) {
  const position = state.positions.find(pos => pos.id === id && pos.cell === cell);
  if (position) position.qty += qty;
  else state.positions.push({ id, cell, qty });
  if (qty || reason === 'Инвентаризация') state.movements.unshift({ id, cell, qty, at: now(), reason, order });
}
export function inventory(state: State, command: string, id: string, from: string, to: string, qty: number) {
  productById(id);
  assert(cells.includes(from) && (command !== 'move' || (cells.includes(to) && to !== from)), t("Check the storage bins for this transaction.", "Проверьте ячейки операции."));
  assert(isQty(qty) || (qty === 0 && ['adjust', 'count'].includes(command)), t("Enter a whole-number quantity.", "Введите целое количество."));
  const current = positionStock(state, id, from);
  switch (command) {
    case 'receive': changePosition(state, id, from, qty, "Поступление"); break;
    case 'move':
      assert(qty <= current.available, t("Only unreserved stock can be transferred.", "Переместить можно только свободный остаток."));
      changePosition(state, id, from, -qty, "Перемещение в " + to);
      changePosition(state, id, to, qty, "Перемещение из " + from);
      break;
    case 'adjust': case 'count':
      assert(qty >= current.reserved, t("On-hand quantity cannot fall below reserved stock.", "Физический остаток не может быть меньше резерва."));
      changePosition(state, id, from, qty - current.physical, command === 'count' ? "Инвентаризация" : "Корректировка");
      break;
    default: throw new Error(t("Unknown transaction.", "Неизвестная операция."));
  }
}
function findOrder(state: State, id: string): Order {
  const found = state.orders.find(order => order.id === id);
  if (!found) throw new Error(t("Order not found.", "Заказ не найден."));
  return found;
}
export function truckBusy(state: State, truckId: string, date: string, exclude?: string) {
  return state.orders.some(order => order.id !== exclude && order.truck === truckId &&
    (order.status === 'transit' || (order.date === date && order.status === 'ready')));
}
export function assignTruck(state: State, id: string, truckId: string) {
  const order = findOrder(state, id);
  const truck = fleet.find(item => item.id === truckId);
  assert(order.method === 'delivery' && order.status === 'ready', t("You can assign a vehicle once a delivery is ready.", "Транспорт назначается готовой доставке."));
  if (!truck) throw new Error(t("Select a vehicle.", "Выберите автомобиль."));
  assert(order.kg <= truck.capacity, t("The cargo exceeds the vehicle’s weight limit.", "Масса груза превышает грузоподъёмность."));
  const bulk = order.lines.some(line => line.id === 'CEM-BULK');
  assert(truck.bulk === bulk && (!bulk || order.lines.every(line => line.id === 'CEM-BULK')),
    t("Bulk cement requires a separate order and a cement tanker.", "Для цемента навалом требуется отдельный заказ и цементовоз."));
  assert(!truckBusy(state, truckId, order.date, order.id), t("This vehicle is assigned for the selected date or already en route.", "Автомобиль уже занят на эту дату или находится в рейсе."));
  if (order.truck !== truckId) {
    order.truck = truckId;
    record(order, 'Назначен транспорт ' + fleetLogName[truck.id]);
  }
}
export function advance(state: State, id: string, action: string) {
  const order = findOrder(state, id);
  const expected: Record<string, Status> = { reserve: 'new', picking: 'reserved', ready: 'picking', ship: 'ready', complete: 'transit' };
  const next: Record<string, Status> = { reserve: 'reserved', picking: 'picking', ready: 'ready', ship: 'transit', complete: 'complete' };
  if (action === 'cancel') {
    assert(['new', 'reserved', 'picking', 'ready'].includes(order.status), t("Orders can be canceled before dispatch.", "Отмена доступна только до отгрузки."));
    for (const line of order.allocations) state.movements.unshift({ ...line, qty: -line.qty, at: now(), reason: "Освобождение резерва", order: order.id });
    order.status = 'cancelled'; order.truck = '';
    record(order, storedStates.cancelled);
    return order;
  }
  assert(expected[action] === order.status, t("This action is unavailable for the current order status.", "Действие недоступно для текущего статуса."));
  if (action === 'reserve') reserve(state, order);
  if (action === 'ship') {
    if (order.method === 'delivery') {
      assert(order.truck, t("Assign a vehicle before dispatch.", "Назначьте транспорт перед отгрузкой."));
      assert(!truckBusy(state, order.truck, order.date, order.id), t("The assigned vehicle is unavailable.", "Назначенный транспорт занят."));
    }
    for (const line of order.allocations) {
      assert(positionStock(state, line.id, line.cell).physical >= line.qty, t("Check on-hand stock.", "Проверьте физический остаток."));
    }
    for (const line of order.allocations) changePosition(state, line.id, line.cell, -line.qty, "Отгрузка", order.id);
  }
  order.status = action === 'ship' && order.method === 'pickup' ? 'complete' : next[action];
  record(order, storedStates[order.status]);
  return order;
}
export function purchase(state: State, id: string, qty: number) {
  const product = productById(id);
  assert(isQty(qty), t("Enter a whole-number purchase quantity.", "Введите целый объём закупки."));
  state.purchases.unshift({ id: 'ЗК-' + ++state.sequence, item: id, qty, cell: product.cell, received: false });
}
export function receivePurchase(state: State, id: string) {
  const entry = state.purchases.find(item => item.id === id);
  if (!entry || entry.received) throw new Error(t("This purchase has already been received or could not be found.", "Поступление по закупке уже учтено или закупка не найдена."));
  inventory(state, 'receive', entry.item, entry.cell, '', entry.qty);
  entry.received = true;
}

type Estimate = { length: number; height: number; thickness: number; openings: number; margin: number; dimensions: number[]; id: string };
export function estimate(input: Estimate) {
  const { length, height, thickness, openings, margin, dimensions, id } = input;
  const values = [length, height, thickness, openings, margin, ...dimensions];
  assert(dimensions.length === 3 && values.every(Number.isFinite) && length > 0 && height > 0 &&
    thickness > 0 && openings >= 0 && openings < length * height && margin >= 0 && margin <= 50 &&
    dimensions.every(n => n > 0 && n <= 2000), t("Check the dimensions, openings area, and the allowance from 0% to 50%.", "Проверьте размеры, площадь проёмов и запас от 0 до 50%."));
  const volume = (length * height - openings) * thickness;
  const unitVolume = dimensions.reduce((a, b) => a * b, 1) / 1e9;
  const rawQty = volume * (1 + margin / 100) / unitVolume;
  const qty = Math.ceil(rawQty - Number.EPSILON * rawQty * 4);
  assert(isQty(qty), t("The estimated quantity exceeds the demo limit.", "Расчёт выходит за пределы демонстрационного объёма."));
  const product = productById(id);
  const standardDimensions = product.dimensions?.every((value, index) => value === dimensions[index]) ?? false;
  return { qty, volume, materialVolume: qty * unitVolume,
    kg: standardDimensions ? qty * product.kg : null, cost: standardDimensions ? qty * product.price : null };
}

export function metrics(state: State) {
  const start = localDate(-29);
  const orders = state.orders.filter(order => order.created.slice(0, 10) >= start && order.status !== 'cancelled');
  const active = state.orders.filter(order => !['cancelled', 'complete'].includes(order.status));
  const shipped = orders.filter(order => ['transit', 'complete'].includes(order.status));
  const balances = products.map(product => ({ product, ...stock(state, product.id) }));
  const inventoryValue = balances.reduce((sum, item) => sum + item.physical * item.product.cost, 0);
  const shippedCost = shipped.flatMap(order => order.lines).reduce((sum, line) => sum + line.qty * productById(line.id).cost, 0);
  const low = balances.filter(item => item.available < item.product.min);
  const stagnant = balances.filter(item => item.physical > 0 && !shipped.some(order => order.lines.some(line => line.id === item.product.id)));
  const capacity = zones.reduce((sum, zone) => sum + zoneCapacity(zone), 0);
  const physicalKg = balances.reduce((sum, item) => sum + item.physical * item.product.kg, 0);
  return { orders, active, shipped, balances, low, stagnant, inventoryValue,
    orderValue: orders.reduce((sum, order) => sum + order.cost, 0),
    revenue: shipped.reduce((sum, order) => sum + order.cost + order.freight, 0),
    turnover: inventoryValue ? shippedCost / inventoryValue : 0, load: physicalKg / capacity,
    deliveries: active.filter(order => order.method === 'delivery' && order.status === 'transit').length };
}

export function seed(): State {
  const state: State = { version: 1, sequence: 1040, positions: products.map(product => ({ id: product.id, cell: product.cell, qty: product.initial })),
    orders: [], movements: [], purchases: [], carts: { commerce: [], business: [] } };
  const samples = [
    { delta: -24, item: 'CEM-042', qty: 100, phase: 'complete' },
    { delta: -19, item: 'BLK-500', qty: 440, phase: 'complete' },
    { delta: -16, item: 'BRK-150', qty: 2300, phase: 'complete' },
    { delta: -12, item: 'BLK-500', qty: 160, phase: 'complete' },
    { delta: -8, item: 'CEM-042', qty: 110, phase: 'complete' },
    { delta: -3, item: 'BRK-150', qty: 1500, phase: 'transit' },
    { delta: -2, item: 'BLK-500', qty: 190, phase: 'ready' },
    { delta: -1, item: 'CEM-042', qty: 160, phase: 'picking' },
    { delta: 0, item: 'BRK-150', qty: 1200, phase: 'reserved' },
    { delta: 0, item: 'GKL-125', qty: 35, phase: 'new' }
  ];
  samples.forEach((entry, index) => {
    const site = sites[index % sites.length];
    const day = localDate(entry.delta);
    const order = createOrder(state, { channel: 'business', lines: [{ id: entry.item, qty: entry.qty }], method: 'delivery',
      date: localDate(entry.delta + 2), address: site.address, distance: 18 + index * 2, site: site.id }, day + 'T09:00:00.000Z', true);
    for (const action of ['reserve', 'picking', 'ready', 'ship', 'complete']) {
      if (order.status === entry.phase) break;
      if (action === 'ship') assignTruck(state, order.id, entry.qty > 1000 || entry.qty * productById(entry.item).kg > 5000 ? 'Т-02' : 'Т-01');
      advance(state, order.id, action);
    }
    order.history.forEach((event, step) => { event.at = day + `T${String(9 + step).padStart(2, '0')}:00:00.000Z`; });
    state.movements.filter(event => event.order === order.id).forEach(event => { event.at = day + 'T10:00:00.000Z'; });
  });
  return state;
}
