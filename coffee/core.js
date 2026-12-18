/* Демо «Заказ заранее + бонусы» — данные и правила. Без работы с разметкой:
   этот файл подключают index.html, admin.html и автотест (test.html / node tests.js).
   Всё состояние лежит одной записью в localStorage этого браузера. Меняется только через tx():
   запись перечитывается перед каждым изменением, поэтому вкладки гостя и бариста не затирают друг друга. */
(function(root,factory){
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;else root.Coffee=api;
})(typeof self!=='undefined'?self:this,function(){
'use strict';
const coffeeText = globalThis.portfolioLocale?.text ?? ((english, russian) => russian);
const english = globalThis.portfolioLocale?.language === 'en';
const locale = english ? 'en-US' : 'ru-RU';

/* ---------- условия программы: все значения — пример ---------- */
const RULES={
  stampEvery:6,        // каждый 6-й напиток в подарок
  pointsPct:5,         // баллы: 5% от оплаченного за товары
  pointsMaxShare:.3,   // баллами можно оплатить до 30% заказа
  deliveryFee:100,deliveryFree:500,deliveryLead:30,
  open:8*60,close:22*60,slotStep:10,slotLead:15,slotCount:18,
  absentDays:21
};
const KEY='coffee_demo_v1';

/* ---------- меню: названия и цены — пример ---------- */
const SIZES={
  std:[[coffeeText("8.5 fl oz", "250 мл"),0],[coffeeText("11.8 fl oz", "350 мл"),60],[coffeeText("15.2 fl oz", "450 мл"),110]],
  esp:[[coffeeText("1 fl oz", "30 мл"),0],[coffeeText("2 fl oz", "60 мл"),50]],
  flt:[[coffeeText("8.5 fl oz", "250 мл"),0],[coffeeText("11.8 fl oz", "350 мл"),50]],
  ice:[[coffeeText("11.8 fl oz", "350 мл"),0],[coffeeText("15.2 fl oz", "450 мл"),50]]
};
const MILKS={
  white:[[coffeeText("Dairy milk", "обычное молоко"),0],[coffeeText("Lactose-free milk", "безлактозное"),40],[coffeeText("Oat milk", "овсяное"),60],[coffeeText("Coconut milk", "кокосовое"),70]],
  black:[[coffeeText("No milk", "без молока"),0],[coffeeText("Dairy milk", "обычное молоко"),20],[coffeeText("Lactose-free milk", "безлактозное"),40],[coffeeText("Oat milk", "овсяное"),60]]
};
const SYRUPS=[[coffeeText("No syrup", "без сиропа"),0],[coffeeText("Vanilla", "ваниль"),40],[coffeeText("Caramel", "карамель"),40],[coffeeText("Hazelnut", "лесной орех"),40],[coffeeText("Coconut", "кокос"),40]];

/* [id, название, состав, выход, цена, размеры, молоко, сироп] */
const MENU=[
 {id:'coffee',t:coffeeText("Coffee", "Кофе"),drink:true,items:[
  ['c01',coffeeText("Espresso", "Эспрессо"),coffeeText("Full-bodied with a bittersweet, nutty finish", "плотный, с ореховой горчинкой"),coffeeText("1 fl oz", "30 мл"),130,'esp',null,false],
  ['c02',coffeeText("Americano", "Американо"),coffeeText("Espresso and hot water", "эспрессо и горячая вода"),coffeeText("8.5 fl oz", "250 мл"),150,'std','black',true],
  ['c03',coffeeText("Brewed coffee", "Фильтр-кофе"),coffeeText("Rotating beans, brewed by the cup", "зерно недели, заваривается порцией"),coffeeText("8.5 fl oz", "250 мл"),170,'flt','black',false],
  ['c04',coffeeText("Cappuccino", "Капучино"),coffeeText("Espresso with thick milk foam", "эспрессо и густая молочная пена"),coffeeText("8.5 fl oz", "250 мл"),190,'std','white',true],
  ['c05',coffeeText("Latte", "Латте"),coffeeText("Espresso mellowed with steamed milk", "больше молока, мягкий вкус"),coffeeText("8.5 fl oz", "250 мл"),210,'std','white',true],
  ['c06',coffeeText("Flat white", "Флэт уайт"),coffeeText("Double espresso with silky microfoam", "двойной эспрессо, тонкая пена"),coffeeText("8.5 fl oz", "250 мл"),220,'std','white',true],
  ['c07',coffeeText("Iced latte", "Айс-латте"),coffeeText("Espresso, milk, and ice", "эспрессо, молоко, лёд"),coffeeText("11.8 fl oz", "350 мл"),240,'ice','white',true],
  ['c08',coffeeText("Vanilla cream coffee", "Раф ванильный"),coffeeText("Espresso steamed with cream and vanilla", "взбитый со сливками и ванилью"),coffeeText("8.5 fl oz", "250 мл"),250,'std','white',true],
  ['c09',coffeeText("Mocha", "Мокко"),coffeeText("Espresso, milk, and dark chocolate", "эспрессо, молоко, тёмный шоколад"),coffeeText("8.5 fl oz", "250 мл"),260,'std','white',true]]},
 {id:'tea',t:coffeeText("Tea", "Чай"),drink:true,items:[
  ['t01',coffeeText("Black tea", "Чёрный"),coffeeText("Loose-leaf tea brewed in a pot", "листовой, заваривается в чайнике"),coffeeText("13.5 fl oz", "400 мл"),150],
  ['t02',coffeeText("Green tea", "Зелёный"),coffeeText("Loose-leaf tea brewed in a pot", "листовой, заваривается в чайнике"),coffeeText("13.5 fl oz", "400 мл"),150],
  ['t03',coffeeText("Herbal tea", "Травяной"),coffeeText("Mint, thyme, and linden blossom", "мята, чабрец, липа"),coffeeText("13.5 fl oz", "400 мл"),170],
  ['t04',coffeeText("Lemon ginger tea", "Имбирный с лимоном"),coffeeText("Ginger, lemon, and honey", "имбирь, лимон, мёд"),coffeeText("13.5 fl oz", "400 мл"),210],
  ['t05',coffeeText("Sea buckthorn tea", "Облепиховый"),coffeeText("Sea buckthorn, orange, and honey", "облепиха, апельсин, мёд"),coffeeText("13.5 fl oz", "400 мл"),220]]},
 {id:'breakfast',t:coffeeText("Breakfast", "Завтраки"),items:[
  ['b01',coffeeText("Berry oatmeal", "Овсяная каша с ягодами"),coffeeText("Oats cooked in milk, topped with berries and honey", "на молоке, ягоды, мёд"),coffeeText("9.9 oz", "280 г"),240],
  ['b02',coffeeText("Ham and cheese croissant", "Круассан с ветчиной и сыром"),coffeeText("Served warm from the oven", "тёплый, из печи"),coffeeText("6 oz", "170 г"),280],
  ['b03',coffeeText("Cheese omelet", "Омлет с сыром"),coffeeText("Three eggs, cheese, herbs, and toast", "три яйца, сыр, зелень, тост"),coffeeText("8.5 oz", "240 г"),290],
  ['b04',coffeeText("Farmer’s cheese pancakes", "Сырники со сметаной"),coffeeText("Farmer’s cheese, sour cream, and berry sauce", "творог, сметана, ягодный соус"),coffeeText("7.8 oz", "220 г"),320],
  ['b05',coffeeText("Avocado toast", "Тост с авокадо"),coffeeText("Sourdough, avocado, and a poached egg", "хлеб на закваске, авокадо, яйцо пашот"),coffeeText("8.1 oz", "230 г"),360],
  ['b06',coffeeText("Eggs Benedict", "Яйцо бенедикт"),coffeeText("Brioche, ham, and hollandaise", "бриошь, ветчина, голландский соус"),coffeeText("9.2 oz", "260 г"),390]]},
 {id:'burger',t:coffeeText("Burgers", "Бургеры"),items:[
  ['u01',coffeeText("Chicken burger", "С курицей"),coffeeText("Chicken breast, lettuce, and ranch", "куриное филе, салат, соус ранч"),coffeeText("11.3 oz", "320 г"),410],
  ['u02',coffeeText("Classic burger", "Классический"),coffeeText("Beef patty, tomato, cucumber, and house sauce", "говяжья котлета, томат, огурец, соус"),coffeeText("12 oz", "340 г"),420],
  ['u03',coffeeText("Mushroom burger", "С грибами"),coffeeText("Beef, button mushrooms, and cream sauce", "говядина, шампиньоны, сливочный соус"),coffeeText("12.3 oz", "350 г"),430],
  ['u04',coffeeText("Cheeseburger", "Чизбургер"),coffeeText("Beef, cheddar, and pickles", "говядина, чеддер, маринованный огурец"),coffeeText("12 oz", "340 г"),450]]},
 {id:'pizza',t:coffeeText("Pizza", "Пицца"),items:[
  ['p01',coffeeText("Margherita", "Маргарита"),coffeeText("Tomato sauce, mozzarella, and basil", "томатный соус, моцарелла, базилик"),coffeeText("15.9 oz", "450 г"),490],
  ['p02',coffeeText("Ham and mushroom", "Ветчина и грибы"),coffeeText("Ham, button mushrooms, and mozzarella", "ветчина, шампиньоны, моцарелла"),coffeeText("17.6 oz", "500 г"),540],
  ['p03',coffeeText("Pepperoni", "Пепперони"),coffeeText("Pepperoni, mozzarella, and tomato sauce", "пепперони, моцарелла, томатный соус"),coffeeText("17.6 oz", "500 г"),590],
  ['p04',coffeeText("Four cheese", "Четыре сыра"),coffeeText("Mozzarella, cheddar, Parmesan, and Gorgonzola", "моцарелла, чеддер, пармезан, горгонзола"),coffeeText("15.9 oz", "450 г"),620]]},
 {id:'steak',t:coffeeText("Steaks", "Стейки"),items:[
  ['s01',coffeeText("Turkey steak", "Из индейки"),coffeeText("Turkey thigh with grilled vegetables", "филе бедра, овощи гриль"),coffeeText("9.9 oz", "280 г"),690],
  ['s02',coffeeText("New York strip", "Стриплойн"),coffeeText("Beef steak, potatoes, and peppercorn sauce", "говядина, картофель, перечный соус"),coffeeText("11.3 oz", "320 г"),1150],
  ['s03',coffeeText("Ribeye", "Рибай"),coffeeText("Beef steak, grilled vegetables, and herb butter", "говядина, овощи гриль, масло с травами"),coffeeText("12.3 oz", "350 г"),1290]]},
 {id:'dessert',t:coffeeText("Desserts", "Десерты"),items:[
  ['d01',coffeeText("Butter croissant", "Круассан"),coffeeText("Buttery and oven-baked", "сливочный, из печи"),coffeeText("2.5 oz", "70 г"),150],
  ['d02',coffeeText("Brownie", "Брауни"),coffeeText("Dark chocolate and walnuts", "тёмный шоколад, грецкий орех"),coffeeText("3.2 oz", "90 г"),230],
  ['d03',coffeeText("Honey layer cake", "Медовик"),coffeeText("Layered with sour cream frosting", "сметанный крем"),coffeeText("4.6 oz", "130 г"),270],
  ['d04',coffeeText("Carrot cake", "Морковный торт"),coffeeText("Warm spices and cream cheese", "специи, сливочный сыр"),coffeeText("4.6 oz", "130 г"),280],
  ['d05',coffeeText("Cheesecake", "Чизкейк"),coffeeText("Classic cheesecake with berry sauce", "классический, ягодный соус"),coffeeText("4.6 oz", "130 г"),290],
  ['d06',coffeeText("Tiramisu", "Тирамису"),coffeeText("Mascarpone, ladyfingers, and espresso", "маскарпоне, савоярди, эспрессо"),coffeeText("4.9 oz", "140 г"),320]]}
].map(function(c){return {id:c.id,t:c.t,drink:!!c.drink,items:c.items.map(function(a){return {
  id:a[0],n:a[1],d:a[2],w:a[3],p:a[4],cat:c.id,drink:!!c.drink,
  sizes:a[5]?SIZES[a[5]]:null,milks:a[6]?MILKS[a[6]]:null,syrups:a[7]?SYRUPS:null,
  mods:!!a[5]
}})}});
const ITEMS={};MENU.forEach(function(c){c.items.forEach(function(i){ITEMS[i.id]=i})});

/* ---------- хранилище и часы (автотест подменяет их на свои) ---------- */
const mem={};
let store={
  getItem:function(k){let v=null;try{v=localStorage.getItem(k)}catch(e){}return v!==null?v:(k in mem?mem[k]:null)},
  setItem:function(k,v){try{localStorage.setItem(k,v)}catch(e){mem[k]=v}},
  removeItem:function(k){try{localStorage.removeItem(k)}catch(e){}delete mem[k]}
};
let clock=function(){return Date.now()};
const now=function(){return clock()};
const kvGet=function(k,d){try{const v=store.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}};
const kvSet=function(k,v){store.setItem(k,JSON.stringify(v))};

/* ---------- мелкие утилиты ---------- */
const esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
// Fixed portfolio scale keeps every price and redemption at an exact cent value.
const demoUnitsPerDollar=50;
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const rub=function(n){return english?usd.format(Number(n||0)/demoUnitsPerDollar):Number(n||0).toLocaleString('ru-RU').replace(/,/g,' ')+' ₽'};
const pad=function(n){return String(n).padStart(2,'0')};
const hm=function(ts){const d=new Date(ts);return english?d.toLocaleTimeString(locale,{hour:'numeric',minute:'2-digit'}):pad(d.getHours())+':'+pad(d.getMinutes())};
const plural=function(n,a,b,c){n=Math.abs(n);if(english)return n===1?a:b;return n%10===1&&n%100!==11?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c};
const uid=function(p){return p+'-'+now().toString(36)+'-'+Math.random().toString(36).slice(2,7)};
const dayStart=function(ts){const d=new Date(ts);return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()};
const dayDiff=function(a,b){return Math.round((dayStart(a)-dayStart(b))/86400000)};
function dayWord(ts){
  const d=dayDiff(ts,now());
  if(d===0)return coffeeText("today", "сегодня");if(d===1)return coffeeText("tomorrow", "завтра");if(d===-1)return coffeeText("yesterday", "вчера");
  return new Date(ts).toLocaleDateString(locale,{day:'numeric',month:'long'});
}
function dateTime(ts){return dayWord(ts)+', '+hm(ts)}

/* телефон — ключ карты: 10 цифр после кода страны; пустая строка, если номер неполный */
function normPhone(s){
  const d=String(s||'').replace(/\D/g,'');
  const phone=d.length===11&&['1','7','8'].includes(d[0])?d.slice(1):d;
  if(/^202555010[1-8]$/.test(phone))return '000100000'+phone.at(-1);
  return phone.length===10?phone:'';
}
function displayPhone(p){return english&&/^000100000[1-8]$/.test(p)?'202555010'+p.at(-1):String(p||'')}
function dialPhone(p){return coffeeText('+1','+7')+displayPhone(p)}
function fmtPhone(p){const d=displayPhone(p);if(d.length!==10)return d;return english?'+1 ('+d.slice(0,3)+') '+d.slice(3,6)+'-'+d.slice(6):'+7 '+p.slice(0,3)+' '+p.slice(3,6)+'-'+p.slice(6,8)+'-'+p.slice(8)}
const sampleNames=['Avery Brooks','Jordan Ellis','Morgan Lane','Casey Reed','Taylor Morgan','Elliot Shaw','Riley Hayes','Cameron Blake'];
function guestName(name,phone){
  const index=Number(String(phone).at(-1))-1, sample=DEMO_GUESTS[index];
  if(sample?.[1]===phone&&(name===sample[0]||name===sampleNames[index]))return english?sampleNames[index]:sample[0];
  return name;
}
function sampleAddress(o){return english&&o.src==='demo'&&o.addr==='ул. Образцовая, 5, кв. 12'?'105 Sample Lane, Apt 12':o.addr}
function sampleComment(o){return english&&o.src==='demo'&&o.comment==='Одну порцию без пены'?'One drink without foam, please':o.comment}

/* ---------- слоты: шаг 10 минут, ближайший — не раньше чем через 15 минут ---------- */
function slots(at,lead,count){
  at=at==null?now():at;lead=lead==null?RULES.slotLead:lead;count=count||RULES.slotCount;
  const d=new Date(at+lead*60000), step=RULES.slotStep, last=RULES.close-step;
  let m=d.getHours()*60+d.getMinutes()+((d.getSeconds()||d.getMilliseconds())?1:0);
  m=Math.ceil(m/step)*step;
  let y=d.getFullYear(),mo=d.getMonth(),day=d.getDate();
  if(m>last){day+=1;m=RULES.open}
  else if(m<RULES.open)m=RULES.open;
  const out=[];
  for(let t=m;t<=last&&out.length<count;t+=step)out.push(new Date(y,mo,day,0,t).getTime());
  return out;
}

/* ---------- цена строки корзины. Строка: {id, s, m, y, q} — индексы размера, молока, сиропа ---------- */
function lineKey(l){return [l.id,l.s||0,l.m||0,l.y||0].join('|')}
function unitPrice(l){
  const it=ITEMS[l.id];if(!it)return 0;
  let p=it.p;
  if(it.sizes&&it.sizes[l.s||0])p+=it.sizes[l.s||0][1];
  if(it.milks&&it.milks[l.m||0])p+=it.milks[l.m||0][1];
  if(it.syrups&&it.syrups[l.y||0])p+=it.syrups[l.y||0][1];
  return p;
}
function optsText(l){
  const it=ITEMS[l.id];if(!it||!it.mods)return it?it.w:'';
  const a=[it.sizes[l.s||0][0]];
  if(it.milks)a.push(it.milks[l.m||0][0]);
  if(it.syrups&&(l.y||0)>0)a.push(coffeeText("Syrup: ", "сироп: ")+it.syrups[l.y][0]);
  return a.join(', ');
}

const optionTranslations=[["250 мл","8.5 fl oz"],["350 мл","11.8 fl oz"],["450 мл","15.2 fl oz"],["30 мл","1 fl oz"],["60 мл","2 fl oz"],["400 мл","13.5 fl oz"],["280 г","9.9 oz"],["170 г","6 oz"],["240 г","8.5 oz"],["220 г","7.8 oz"],["230 г","8.1 oz"],["260 г","9.2 oz"],["320 г","11.3 oz"],["340 г","12 oz"],["350 г","12.3 oz"],["450 г","15.9 oz"],["500 г","17.6 oz"],["70 г","2.5 oz"],["90 г","3.2 oz"],["130 г","4.6 oz"],["140 г","4.9 oz"],["обычное молоко","Dairy milk"],["безлактозное","Lactose-free milk"],["овсяное","Oat milk"],["кокосовое","Coconut milk"],["без молока","No milk"],["без сиропа","No syrup"],["ваниль","Vanilla"],["карамель","Caramel"],["лесной орех","Hazelnut"],["кокос","Coconut"]];
const optionFromRussian=new Map(optionTranslations);
const optionFromEnglish=new Map(optionTranslations.map(([ru,en])=>[en,ru]));
function orderOptionText(row){
  if(ITEMS[row.id]&&row.s!==undefined)return optsText(row);
  const labels=english?optionFromRussian:optionFromEnglish;
  return String(row.opts||'').split(', ').map(option=>{
    const syrup=option.match(/^(?:сироп|Syrup): (.+)$/);
    return syrup?coffeeText('Syrup: ','сироп: ')+(labels.get(syrup[1])||syrup[1]):labels.get(option)||option;
  }).join(', ');
}

/* ---------- состояние ---------- */
const ACTIVE=['acc','cook','ready'];
const isActive=function(o){return ACTIVE.indexOf(o.st)>=0};
const ST_NAME={acc:coffeeText("Received", "Принят"),cook:coffeeText("In preparation", "Готовится"),ready:coffeeText("Ready", "Готов"),done:coffeeText("Completed", "Выдан"),cancel:coffeeText("Canceled", "Отменён")};
const FLOW={acc:['cook','ready','cancel'],cook:['acc','ready','cancel'],ready:['cook','done','cancel'],done:[],cancel:[]};

function raw(){return store.getItem(KEY)}
function read(){try{const v=store.getItem(KEY);return v?JSON.parse(v):null}catch(e){return null}}
function write(S){store.setItem(KEY,JSON.stringify(S))}

function ensure(){
  let S=read();
  if(!S||!S.guests||!S.orders){S=seed();write(S);return S}
  /* старые незавершённые заказы (больше 12 часов после времени выдачи) закрываем с возвратом баллов */
  let ch=false;const t=now();
  S.orders.filter(function(o){return isActive(o)&&t-o.slot>12*3600e3}).forEach(function(o){applyStatus(S,o,'cancel',t);ch=true});
  if(ch)write(S);
  return S;
}
function tx(fn){const S=ensure();const r=fn(S);write(S);return r}
function state(){return ensure()}
function reset(){store.removeItem(KEY);return ensure()}

function guestRec(S,phone,name){
  let g=S.guests[phone];
  if(!g){g=S.guests[phone]={phone:phone,name:name||coffeeText("Guest", "Гость"),drinks:0,points:0,visits:0,lastVisit:null,spent:0,since:now(),history:[]}}
  else if(name)g.name=name;
  return g;
}
function pendingDrinks(S,phone){
  return S.orders.filter(function(o){return o.phone===phone&&isActive(o)}).reduce(function(a,o){return a+o.drinks},0);
}

/* Расчёт заказа. Подарок считается по всем напиткам гостя, включая ещё не выданные заказы,
   иначе два заказа подряд получили бы один и тот же подарок. Бесплатным становится самый недорогой напиток. */
function priceOf(S,lines,phone,mode,usePoints){
  const rows=[],units=[];let goods=0;
  (lines||[]).forEach(function(l){
    const it=ITEMS[l.id];if(!it||!(l.q>0))return;
    const price=unitPrice(l);goods+=price*l.q;
    rows.push({id:l.id,n:it.n,opts:optsText(l),price:price,q:l.q,drink:it.drink,s:l.s||0,m:l.m||0,y:l.y||0});
    if(it.drink)for(let i=0;i<l.q;i++)units.push(price);
  });
  const p=normPhone(phone), g=p?S.guests[p]:null, E=RULES.stampEvery;
  const base=p?(g?g.drinks:0)+pendingDrinks(S,p):0;
  const drinks=units.length;
  const gifts=p?Math.floor((base+drinks)/E)-Math.floor(base/E):0;
  units.sort(function(a,b){return a-b});
  const giftSum=units.slice(0,gifts).reduce(function(a,b){return a+b},0);
  const afterGift=goods-giftSum;
  const avail=g?g.points:0;
  const maxUse=Math.min(avail,Math.floor(afterGift*RULES.pointsMaxShare));
  const want=Math.floor(Number(usePoints)||0);
  const used=Math.max(0,Math.min(want,maxUse));
  const net=afterGift-used;
  const fee=mode==='delivery'&&goods>0&&afterGift<RULES.deliveryFree?RULES.deliveryFee:0;
  const earn=p?Math.floor(net*RULES.pointsPct/100):0;
  return {rows:rows,goods:goods,drinks:drinks,base:base,gifts:gifts,giftSum:giftSum,afterGift:afterGift,
    avail:avail,maxUse:maxUse,used:used,net:net,fee:fee,total:net+fee,earn:earn,phone:p,known:!!g};
}
function price(lines,phone,mode,usePoints){return priceOf(ensure(),lines,phone,mode,usePoints)}

function createOrder(S,d,t){
  const P=priceOf(S,d.lines,d.phone,d.mode,d.usePoints);
  const g=guestRec(S,P.phone,d.name);
  S.seq.order+=1;
  const o={id:uid('o'),no:S.seq.order,ts:t,src:d.src||'guest',name:d.name,phone:P.phone,mode:d.mode,addr:d.addr||'',comment:d.comment||'',
    slot:d.slot,rows:P.rows,goods:P.goods,drinks:P.drinks,gifts:P.gifts,giftSum:P.giftSum,used:P.used,net:P.net,fee:P.fee,total:P.total,earn:P.earn,
    st:'acc',stTs:t,accrued:false,rating:null,complaint:null};
  S.orders.push(o);
  if(P.used>0){g.points-=P.used;g.history.push({ts:t,kind:'spend',no:o.no,points:-P.used,stamps:0})}
  return o;
}

/* Проверки при оформлении. Ответ: {ok:true, order} или {ok:false, err} */
function placeOrder(d){
  d=d||{};
  const lines=(d.lines||[]).filter(function(l){return ITEMS[l.id]&&l.q>0});
  const name=String(d.name||'').trim(), phone=normPhone(d.phone), mode=d.mode==='delivery'?'delivery':'pickup', addr=String(d.addr||'').trim();
  return tx(function(S){
    const t=now();
    if(!lines.length)return {ok:false,err:coffeeText("Your cart is empty.", "Корзина пуста")};
    const off=lines.filter(function(l){return S.off[l.id]});
    if(off.length)return {ok:false,err:coffeeText("Sold out: ", "Сегодня нет: ")+off.map(function(l){return ITEMS[l.id].n}).join(', ')+coffeeText(". Remove these items from your cart.", ". Уберите из корзины.")};
    if(name.length<2)return {ok:false,err:coffeeText("Enter your name.", "Укажите имя")};
    if(!phone)return {ok:false,err:coffeeText("Enter a 10-digit phone number.", "Укажите телефон: 10 цифр после +7")};
    let slot=d.slot;
    if(mode==='delivery'){
      if(addr.length<5)return {ok:false,err:coffeeText("Enter a street address and unit number if applicable.", "Укажите адрес: улица, дом, квартира")};
      slot=slots(t,RULES.deliveryLead,1)[0];
    }else{
      if(!slot)return {ok:false,err:coffeeText("Choose a time.", "Выберите время")};
      if(slot<t+5*60000)return {ok:false,err:coffeeText("This time has passed. Pick another slot.", "Это время уже прошло, выберите другое")};
    }
    const o=createOrder(S,{lines:lines,name:name,phone:phone,mode:mode,addr:addr,slot:slot,usePoints:d.usePoints,comment:String(d.comment||'').trim(),src:d.src},t);
    return {ok:true,order:o};
  });
}

/* Смена статуса. Баллы и штампы начисляются один раз — при выдаче. Отмена возвращает списанные баллы. */
function applyStatus(S,o,st,t){
  o.st=st;o.stTs=t;
  const g=S.guests[o.phone];if(!g)return;
  if(st==='done'&&!o.accrued){
    o.accrued=true;
    g.drinks+=o.drinks;g.points+=o.earn;g.visits+=1;g.lastVisit=t;g.spent+=o.net;
    g.history.push({ts:t,kind:'earn',no:o.no,points:o.earn,stamps:o.drinks,gifts:o.gifts});
  }
  if(st==='cancel'&&o.used>0){
    g.points+=o.used;
    g.history.push({ts:t,kind:'refund',no:o.no,points:o.used,stamps:0});
  }
}
function setStatus(id,st){
  return tx(function(S){
    const o=S.orders.find(function(x){return x.id===id});
    if(!o)return {ok:false,err:coffeeText("Order not found.", "Заказ не найден")};
    if(FLOW[o.st].indexOf(st)<0)return {ok:false,err:coffeeText("Cannot move order #", "Нельзя перевести заказ №")+o.no+coffeeText(" from “", " из «")+ST_NAME[o.st]+coffeeText("” to “", "» в «")+ST_NAME[st]+'»'};
    applyStatus(S,o,st,now());
    return {ok:true,order:o};
  });
}

/* ---------- обратная связь ---------- */
function rate(id,n){
  n=Math.round(Number(n));
  return tx(function(S){
    const o=S.orders.find(function(x){return x.id===id});
    if(!o||o.st!=='done')return {ok:false,err:coffeeText("You can rate an order once it’s complete.", "Оценить можно только выданный заказ")};
    if(o.rating)return {ok:false,err:coffeeText("A rating already exists for this order.", "Оценка уже есть")};
    if(!(n>=1&&n<=5))return {ok:false,err:coffeeText("Choose a rating from 1 to 5.", "Оценка от 1 до 5")};
    o.rating=n;return {ok:true,order:o};
  });
}
function complain(id,text){
  text=String(text||'').trim();
  return tx(function(S){
    const o=S.orders.find(function(x){return x.id===id});
    if(!o||!o.rating||o.rating>3)return {ok:false,err:coffeeText("The feedback form is available for ratings of 1 to 3.", "Форма жалобы открывается при оценке от 1 до 3")};
    if(o.complaint)return {ok:false,err:coffeeText("Feedback has already been submitted.", "Жалоба уже отправлена")};
    if(text.length<5)return {ok:false,err:coffeeText("Tell us what happened.", "Опишите, что случилось")};
    const c={id:uid('q'),orderId:o.id,no:o.no,name:o.name,phone:o.phone,rating:o.rating,text:text,ts:now(),st:'new'};
    S.complaints.push(c);o.complaint=c.id;
    return {ok:true,complaint:c};
  });
}
function resolveComplaint(id){
  return tx(function(S){const c=S.complaints.find(function(x){return x.id===id});if(c)c.st=c.st==='new'?'done':'new';return {ok:!!c}});
}

/* ---------- стоп-лист ---------- */
function setOff(id,off){
  return tx(function(S){if(!ITEMS[id])return false;if(off)S.off[id]=1;else delete S.off[id];return true});
}
function clearOff(){return tx(function(S){S.off={};return true})}

/* ---------- карта гостя ---------- */
function card(phone){
  const S=ensure(),p=normPhone(phone);if(!p)return null;
  const g=S.guests[p], pending=pendingDrinks(S,p), E=RULES.stampEvery, drinks=g?g.drinks:0;
  const stamps=drinks%E;
  return {exists:!!g,phone:p,name:g?g.name:'',points:g?g.points:0,drinks:drinks,stamps:stamps,pending:pending,
    toGift:E-(drinks+pending)%E,giftsTaken:Math.floor(drinks/E),visits:g?g.visits:0,lastVisit:g?g.lastVisit:null,spent:g?g.spent:0,
    history:g?g.history.slice().reverse():[]};
}
function getOrder(id){return ensure().orders.find(function(o){return o.id===id})||null}
function ordersOf(phone){const p=normPhone(phone);return ensure().orders.filter(function(o){return o.phone===p}).sort(function(a,b){return b.ts-a.ts})}
function guests(){
  const S=ensure(),t=now();
  return Object.keys(S.guests).map(function(k){
    const g=S.guests[k],days=g.lastVisit?-dayDiff(g.lastVisit,t):null;
    return {phone:g.phone,name:g.name,visits:g.visits,lastVisit:g.lastVisit,days:days,absent:days!==null&&days>=RULES.absentDays,
      points:g.points,drinks:g.drinks,stamps:g.drinks%RULES.stampEvery,spent:g.spent};
  });
}

/* ---------- тестовый заказ для панели ---------- */
function testOrder(){
  return tx(function(S){
    const t=now(),ph=Object.keys(S.guests),p=ph[Math.floor(Math.random()*ph.length)];
    const free=Object.keys(ITEMS).filter(function(id){return !S.off[id]});
    const drink=free.filter(function(id){return ITEMS[id].drink}), food=free.filter(function(id){return !ITEMS[id].drink});
    const lines=[];
    if(drink.length)lines.push({id:drink[Math.floor(Math.random()*drink.length)],q:1,s:0,m:0,y:0});
    if(food.length&&Math.random()<.6)lines.push({id:food[Math.floor(Math.random()*food.length)],q:1,s:0,m:0,y:0});
    if(!lines.length)return {ok:false,err:coffeeText("All items are sold out.", "Всё меню в стоп-листе")};
    const sl=slots(t);
    return {ok:true,order:createOrder(S,{lines:lines,name:S.guests[p].name,phone:p,mode:'pickup',slot:sl[Math.floor(Math.random()*Math.min(3,sl.length))],src:'test'},t)};
  });
}

/* ---------- демо-данные. Баллы и штампы считаются теми же правилами, а не вписаны руками ---------- */
const DEMO_GUESTS=[
  /* имя, телефон, визиты: [дней назад, напитков, оплачено] */
  ['Анна','0001000001',[[14,2,420],[3,3,610]]],
  ['Игорь','0001000002',[[60,1,190],[46,2,540]]],
  ['Светлана','0001000003',[[20,1,210],[9,2,380],[1,1,260]]],
  ['Дмитрий','0001000004',[[33,3,720],[24,1,150]]],
  ['Ксения','0001000005',[[5,4,960],[2,4,1040],[0,1,240]]],
  ['Павел','0001000006',[[12,1,690]]],
  ['Марина','0001000007',[[90,2,330]]],
  ['Олег','0001000008',[[7,2,410],[4,1,1290]]]
];
function seed(){
  const t=now();
  const S={ver:1,seq:{order:130},off:{},guests:{},orders:[],complaints:[]};
  DEMO_GUESTS.forEach(function(r){
    const g={phone:r[1],name:r[0],drinks:0,points:0,visits:0,lastVisit:null,spent:0,since:t,history:[]};
    r[2].slice().sort(function(a,b){return b[0]-a[0]}).forEach(function(v){
      const ts=t-v[0]*86400000,E=RULES.stampEvery,gifts=Math.floor((g.drinks+v[1])/E)-Math.floor(g.drinks/E),earn=Math.floor(v[2]*RULES.pointsPct/100);
      g.drinks+=v[1];g.points+=earn;g.visits+=1;g.lastVisit=ts;g.spent+=v[2];
      g.history.push({ts:ts,kind:'earn',no:0,points:earn,stamps:v[1],gifts:gifts});
    });
    S.guests[r[1]]=g;
  });
  /* три заказа в работе, чтобы панель не была пустой при первом открытии */
  const ceilTo=function(ts){const step=RULES.slotStep*60000;return Math.ceil(ts/step)*step};
  [
    ['Павел','0001000006',5,'cook',[{id:'c05',q:1,s:1,m:2,y:1},{id:'b04',q:1}],'',''],
    ['Светлана','0001000003',15,'acc',[{id:'c04',q:2,s:0,m:0,y:0},{id:'d05',q:1}],'','Одну порцию без пены'],
    ['Олег','0001000008',25,'acc',[{id:'c02',q:1,s:1,m:0,y:0},{id:'u04',q:1}],'ул. Образцовая, 5, кв. 12','']
  ].forEach(function(r){
    const o=createOrder(S,{lines:r[4],name:r[0],phone:r[1],mode:r[5]?'delivery':'pickup',addr:r[5],slot:ceilTo(t+r[2]*60000),comment:r[6],src:'demo'},t-3*60000);
    o.st=r[3];
  });
  return S;
}

return {
  RULES:RULES,MENU:MENU,ITEMS:ITEMS,ST_NAME:ST_NAME,FLOW:FLOW,
  esc:esc,rub:rub,hm:hm,pad:pad,plural:plural,dayWord:dayWord,dateTime:dateTime,normPhone:normPhone,fmtPhone:fmtPhone,dialPhone:dialPhone,guestName:guestName,sampleAddress:sampleAddress,sampleComment:sampleComment,orderOptionText:orderOptionText,
  now:now,raw:raw,state:state,reset:reset,kvGet:kvGet,kvSet:kvSet,isActive:isActive,
  slots:slots,lineKey:lineKey,unitPrice:unitPrice,optsText:optsText,price:price,placeOrder:placeOrder,setStatus:setStatus,
  rate:rate,complain:complain,resolveComplaint:resolveComplaint,setOff:setOff,clearOff:clearOff,
  card:card,getOrder:getOrder,ordersOf:ordersOf,guests:guests,testOrder:testOrder,
  _setStore:function(s){store=s},_setClock:function(f){clock=f}
};
});
