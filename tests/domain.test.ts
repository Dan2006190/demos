import assert from 'node:assert/strict';
import test from 'node:test';
import { localDate } from '../src/data.ts';
import { addCart, advance, assignTruck, checkout, createOrder, estimate, inventory, metrics, positionStock, purchase, receivePurchase, seed, stock, type State } from '../src/domain.ts';
import { localRepository, mutate } from '../src/store.ts';

function order(state: State, id = 'BLK-500', qty = 40, date = localDate(4)) {
  return createOrder(state,{ channel:'commerce', lines:[{id,qty}], method:'delivery', distance:18,
    date,address:'Тамбов, демонстрационный адрес',site:'' });
}
function prepare(state: State, id: string) {
  for (const action of ['reserve','picking','ready']) advance(state,id,action);
}

test('сквозной заказ резервирует ячейку, списывает один раз и отражается в показателях', () => {
  const state = seed();
  const id = 'BLK-500';
  const start = stock(state,id);
  const old = metrics(state);
  addCart(state,'commerce',id,40);
  const next = checkout(state,{channel:'commerce',method:'delivery',address:'Тамбов, демо объект',
    distance:12,date:localDate(5),site:''});
  assert.equal(state.carts.commerce.length,0);
  assert.equal(state.orders[0].id,next.id);
  prepare(state,next.id);
  assert.deepEqual(next.allocations,[{id,cell:'B-02',qty:40}]);
  assert.equal(positionStock(state,id,'B-02').reserved,start.reserved+40);
  assert.equal(stock(state,id).physical,start.physical);
  assert.throws(()=>advance(state,next.id,'ship'),/Назначьте/);
  assignTruck(state,next.id,'Т-01');
  advance(state,next.id,'ship');
  assert.equal(next.status,'transit');
  assert.equal(stock(state,id).physical,start.physical-40);
  assert.equal(stock(state,id).reserved,start.reserved);
  assert.throws(()=>advance(state,next.id,'ship'),/недоступно/);
  assert.equal(stock(state,id).physical,start.physical-40);
  assert.equal(metrics(state).revenue,old.revenue+next.cost+next.freight);
  advance(state,next.id,'complete');
  assert.equal(next.status,'complete');
});
test('отмена готового заказа освобождает резерв и транспорт, сохраняя физический остаток', () => {
  const state = seed();
  const start = stock(state,'BLK-500');
  const next = order(state);
  prepare(state,next.id);
  assignTruck(state,next.id,'Т-01');
  advance(state,next.id,'cancel');
  assert.equal(next.status,'cancelled');
  assert.equal(next.truck,'');
  assert.deepEqual(stock(state,'BLK-500'),start);
  assert.throws(()=>advance(state,next.id,'cancel'),/Отмена/);
});
test('поздний недостаток запасов блокирует весь резерв', () => {
  const state = seed();
  const qty = stock(state,'MIX-025').available;
  const next = order(state,'MIX-025',qty);
  advance(state,order(state,'MIX-025',qty).id,'reserve');
  assert.throws(()=>advance(state,next.id,'reserve'),/Недостаточно/);
  assert.equal(next.status,'new');
  assert.equal(next.allocations.length,0);
  assert.equal(stock(state,'MIX-025').available,0);
});
test('перегруз, цементовоз для палет и повторное назначение занятой машины запрещены', () => {
  const state = seed();
  const big = order(state,'BLK-500',320);
  prepare(state,big.id);
  assert.throws(()=>assignTruck(state,big.id,'Т-01'),/грузоподъёмность/);
  assert.throws(()=>assignTruck(state,big.id,'Т-04'),/цемент/);
  assignTruck(state,big.id,'Т-03');
  const next = order(state,'BLK-500',10);
  prepare(state,next.id);
  assert.throws(()=>assignTruck(state,next.id,'Т-03'),/занят/);
});
test('поступление, перемещение и инвентаризация соблюдают резервы, закупка принимается один раз', () => {
  const state = seed();
  const qty = stock(state,'BLK-500').physical;
  inventory(state,'receive','BLK-500','B-02','',20);
  inventory(state,'move','BLK-500','B-02','C-03',20);
  assert.equal(positionStock(state,'BLK-500','C-03').physical,20);
  assert.equal(stock(state,'BLK-500').physical,qty+20);
  assert.throws(()=>inventory(state,'count','BLK-500','B-02','',0),/меньше резерва/);
  inventory(state,'count','BLK-500','C-03','',12);
  assert.equal(positionStock(state,'BLK-500','C-03').physical,12);
  purchase(state,'MIX-025',30);
  const purchaseId = state.purchases[0].id;
  receivePurchase(state,purchaseId);
  assert.throws(()=>receivePurchase(state,purchaseId),/уже учтено/);
});
test('калькулятор учитывает проёмы, запас, размеры и не округляет точное целое вверх', () => {
  const input = { id:'BLK-500',length:10,height:3,thickness:.3,openings:3,margin:5,dimensions:[600,300,200] };
  const result = estimate(input);
  assert.equal(result.qty,237);
  assert.equal(result.cost,237*265);
  assert.equal(result.kg,237*18);
  assert.equal(estimate({...input,length:2,height:1,thickness:.3,openings:0,margin:20}).qty,20);
  assert.equal(estimate({...input,dimensions:[610,300,200]}).kg,null);
  assert.throws(()=>estimate({...input,openings:31}),/Проверьте/);
});
test('сохранение и повторное чтение, откат неуспешной команды и сброс', () => {
  const storage = new Map<string,string>();
  const adapter: Storage = {
    get length() { return storage.size; }, clear:()=>storage.clear(),
    key:index=>[...storage.keys()][index]??null, getItem:key=>storage.get(key)??null,
    setItem:(key,val)=>void storage.set(key,val),removeItem:key=>void storage.delete(key)
  };
  const original = localRepository(adapter);
  const id = mutate(original,state=>order(state).id);
  assert.equal(localRepository(adapter).read().orders[0].id,id);
  assert.throws(()=>mutate(original,state=>{ state.orders.splice(0,1); throw new Error('test'); }),/test/);
  assert.equal(original.read().orders[0].id,id);
  original.reset();
  assert.notEqual(original.read().orders[0].id,id);
});
