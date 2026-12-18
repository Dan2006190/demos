'use strict';
/* Экран гостя: меню, корзина и оформление, статус заказа, оценка, карта. Правила — в core.js. */
const C=window.Coffee, R=C.RULES, esc=C.esc, rub=C.rub, hm=C.hm, plural=C.plural;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const ico=n=>`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const CART_KEY='coffee_cart_v1', ME_KEY='coffee_me_v1';
const view=$('#view');

let cart=C.kvGet(CART_KEY,[]).filter(l=>C.ITEMS[l.id]&&l.q>0);
let me=C.kvGet(ME_KEY,{name:'',phone:''});
const F={mode:'pickup',slot:null,name:C.guestName(me.name||'',me.phone),phone:me.phone?C.fmtPhone(me.phone):'',addr:'',comment:'',use:0,err:''};
let curScreen='menu',arg='';
const drafts={};          // черновики жалоб: не теряются при обновлении экрана
const known={};           // последние увиденные статусы, чтобы сообщить гостю о готовности

/* ---------- корзина ---------- */
const cartCount=()=>cart.reduce((a,l)=>a+l.q,0);
const cartGoods=()=>cart.reduce((a,l)=>a+C.unitPrice(l)*l.q,0);
function saveCart(){C.kvSet(CART_KEY,cart);updateBar()}
function addLine(l,q){
  const k=C.lineKey(l),ex=cart.find(x=>C.lineKey(x)===k);
  if(ex)ex.q=Math.min(99,ex.q+q);else cart.push({id:l.id,s:l.s||0,m:l.m||0,y:l.y||0,q});
  saveCart();
}
function changeLine(k,d){
  const ex=cart.find(x=>C.lineKey(x)===k);if(!ex)return;
  ex.q=Math.min(99,ex.q+d);
  if(ex.q<=0)cart=cart.filter(x=>x!==ex);
  saveCart();
}
function qtyOf(id){return cart.filter(l=>l.id===id).reduce((a,l)=>a+l.q,0)}
function updateBar(){
  const n=cartCount(),b=$('#cartbar'),show=n>0&&curScreen==='menu';
  b.hidden=!show;
  $('#cbN').textContent=n+' '+plural(n,coffeeText("item", "позиция"),coffeeText("items", "позиции"),coffeeText("items", "позиций"))+coffeeText(" · Check out", " · оформить");
  $('#cbSum').textContent=rub(cartGoods());
}
$('#cartbar').addEventListener('click',()=>{location.hash='#cart'});

let toastT;
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{e.hidden=true},2600)}

/* ---------- штампы ---------- */
function cupsHtml(stamps,pending){
  let h='';const E=R.stampEvery;
  for(let i=1;i<=E;i++){
    const on=i<=stamps, wait=!on&&i<=stamps+pending, six=i===E;
    h+=`<span class="cup${on?' on':''}${wait?' wait':''}${six?' six':''}">${ico(six?'gift':'cup')}</span>`;
  }
  return `<${coffeeText("div class=\"cups\" role=\"img\" aria-label=\"Stamps: ", "div class=\"cups\" role=\"img\" aria-label=\"Штампов ")}${stamps}${coffeeText(" of ", " из ")}${E-1}${coffeeText(", sixth drink free\">", ", шестой напиток в подарок\">")}${h}</div>`;
}

/* ---------- меню ---------- */
function ctlHtml(it,off){
  if(off)return coffeeText("<span class=\"nope\">Sold out</span>", "<span class=\"nope\">сегодня нет</span>");
  const q=qtyOf(it.id);
  if(it.mods)return `<button class="add" data-open="${it.id}${coffeeText("\">Customize", "\">Выбрать")}${q?` <em>${q}</em>`:''}</button>`;
  const k=C.lineKey({id:it.id});
  if(q)return `<span class="qty"><button class="qb" data-dec="${k}${coffeeText("\" aria-label=\"Remove one: ", "\" aria-label=\"Меньше: ")}${esc(it.n)}">${ico('minus')}</button><span class="q">${q}</span><button class="qb" data-inc="${k}${coffeeText("\" aria-label=\"Add one: ", "\" aria-label=\"Больше: ")}${esc(it.n)}">${ico('plus')}</button></span>`;
  return `<button class="add" data-add="${it.id}">${ico('plus')}${coffeeText("Add", "Добавить")}</button>`;
}
function renderMenu(){
  const S=C.state(), c=me.phone?C.card(me.phone):null;
  const line=c&&c.exists?`<a class="cardline" href="#card" style="text-decoration:none;color:inherit">${ico('card')}<div><b>${c.points} ${plural(c.points,coffeeText("point", "балл"),coffeeText("points", "балла"),coffeeText("points", "баллов"))}${coffeeText(" · Stamps: ", " · штампов ")}${c.stamps}${coffeeText(" of ", " из ")}${R.stampEvery-1}</b><span>${coffeeText("Rewards ", "Карта ")}${esc(C.fmtPhone(c.phone))}</span></div>${ico('right')}</a>`:'';
  view.innerHTML=`<section class="lead">
      <h2>${coffeeText("Order ahead and skip the line", "Закажите заранее и заберите без очереди")}</h2>
      <p>${coffeeText("Pick a time and we’ll have your order ready. Every sixth drink is on us, and you earn 5% back in points.", "Выберите время — заказ будет готов к нему. Каждый 6-й напиток в подарок, 5% от суммы возвращается баллами.")}</p>
    </section>${line}
    <nav class="chips" id="chips" aria-label="${coffeeText("Menu categories", "Категории")}">${C.MENU.map((m,i)=>`<button class="chip${i?'':' on'}" data-cat="${m.id}">${esc(m.t)}</button>`).join('')}</nav>
    ${C.MENU.map(m=>`<section class="cat" id="cat-${m.id}" data-sec="${m.id}">
      <div class="cat-h"><h2>${esc(m.t)}</h2><span class="tag">${coffeeText("Sample", "пример")}</span></div>
      ${m.items.map(it=>{const off=!!S.off[it.id];return `<article class="it${off?' off':''}">
        <div><h3>${esc(it.n)}</h3><p>${esc(it.d)}</p><span class="w">${esc(it.w)}</span></div>
        <div class="it-r"><b>${it.mods?coffeeText("From ", "от "):''}${rub(it.p)}</b><span data-ctl="${it.id}">${ctlHtml(it,off)}</span></div>
      </article>`}).join('')}
    </section>`).join('')}
    <p class="foot">${coffeeText("Explore the other demo screens. ", "Фото блюд в демо нет: меню свёрстано текстом. ")}<a href="admin.html">${coffeeText("Barista dashboard", "Панель бариста")}</a> · <a href="qr.html">${coffeeText("QR table tent", "Тейбл-тент с QR")}</a></p>`;
  initSpy();updateBar();
}
function refreshCtl(id){
  const S=C.state(),el=$(`[data-ctl="${id}"]`);
  if(el)el.innerHTML=ctlHtml(C.ITEMS[id],!!S.off[id]);
}
let spy=null;
function initSpy(){
  if(spy)spy.disconnect();
  if(!('IntersectionObserver' in window))return;
  spy=new IntersectionObserver(es=>{
    es.forEach(e=>{if(!e.isIntersecting)return;
      const id=e.target.dataset.sec,chips=$('#chips');if(!chips)return;
      $$('.chip',chips).forEach(b=>{const on=b.dataset.cat===id;b.classList.toggle('on',on);
        if(on)chips.scrollLeft=b.offsetLeft-16});
    });
  },{rootMargin:'-20% 0px -70% 0px'});
  $$('[data-sec]').forEach(s=>spy.observe(s));
}

/* ---------- окно модификаторов ---------- */
let M=null;
function openSheet(id){M={id,s:0,m:0,y:0,q:1};renderSheet();$('#sheet').hidden=false;$('#shade').hidden=false;document.body.style.overflow='hidden';const x=$('#sheet .x');if(x)x.focus({preventScroll:true})}
function closeSheet(){M=null;$('#sheet').hidden=true;$('#shade').hidden=true;document.body.style.overflow=''}
function optGroup(title,list,key,val){
  if(!list)return '';
  return `<div class="grp"><h3>${title}</h3><div class="opts">${list.map((o,i)=>`<button class="opt" data-opt="${key}" data-i="${i}" aria-pressed="${i===val}">${esc(o[0])}${o[1]?`<small>+${rub(o[1])}</small>`:''}</button>`).join('')}</div></div>`;
}
function renderSheet(){
  const it=C.ITEMS[M.id];
  $('#sheet').innerHTML=`<div class="sheet-h"><h2>${esc(it.n)}</h2><button class="x" data-closesheet aria-label="${coffeeText("Close", "Закрыть")}">${ico('x')}</button></div>
    <p class="mut">${esc(it.d)}</p>
    ${optGroup(coffeeText("Size", "Объём"),it.sizes,'s',M.s)}${optGroup(coffeeText("Milk", "Молоко"),it.milks,'m',M.m)}${optGroup(coffeeText("Syrup", "Сироп"),it.syrups,'y',M.y)}
    <div class="sheet-f"><span class="qty"><button class="qb" data-sq="-1" aria-label="${coffeeText("Decrease quantity", "Меньше")}">${ico('minus')}</button><span class="q">${M.q}</span><button class="qb" data-sq="1" aria-label="${coffeeText("Increase quantity", "Больше")}">${ico('plus')}</button></span>
    <button class="btn main" data-sheetadd>${coffeeText("Add to cart · ", "В корзину · ")}${rub(C.unitPrice(M)*M.q)}</button></div>`;
}
$('#shade').addEventListener('click',closeSheet);
$('#sheet').addEventListener('click',e=>{
  if(e.target.closest('[data-closesheet]')){closeSheet();return}
  const o=e.target.closest('[data-opt]');
  if(o){M[o.dataset.opt]=+o.dataset.i;renderSheet();return}
  const sq=e.target.closest('[data-sq]');
  if(sq){M.q=Math.max(1,Math.min(20,M.q+ +sq.dataset.sq));renderSheet();return}
  if(e.target.closest('[data-sheetadd]')){
    const id=M.id,q=M.q;addLine(M,q);closeSheet();refreshCtl(id);toast(C.ITEMS[id].n+coffeeText(" added to cart", " в корзине"));
  }
});

/* ---------- корзина и оформление ---------- */
function renderCart(){
  if(!cart.length){
    view.innerHTML=`<div class="empty"><h2>${coffeeText("Your cart is empty", "В корзине пусто")}</h2><p>${coffeeText("Add something from the menu, then choose a pickup time.", "Добавьте напиток или завтрак — время выдачи выберете на следующем шаге.")}</p><a class="btn main" href="#menu">${coffeeText("Browse menu", "Открыть меню")}</a></div>`;
    return;
  }
  view.innerHTML=`<div class="page-h"><h1>${coffeeText("Your order", "Ваш заказ")}</h1></div>
   <section class="sec"><ul class="lines" id="lines"></ul></section>
   <section class="sec"><h2>${coffeeText("Fulfillment", "Как получить")}</h2>
     <div class="seg">
       <button data-mode="pickup" aria-pressed="${F.mode==='pickup'}">${ico('clock')}${coffeeText("Schedule pickup", "Забрать к…")}</button>
       <button data-mode="delivery" aria-pressed="${F.mode==='delivery'}">${ico('pin')}${coffeeText("Local delivery", "Доставка рядом")}</button>
     </div>
     <div id="modeBody"></div>
   </section>
   <section class="sec"><h2>${coffeeText("Contact details", "Контакты")}</h2>
     <label class="f" style="margin-top:0">${coffeeText("Name", "Имя")}<input id="fName" autocomplete="name" value="${esc(F.name)}${coffeeText("\" placeholder=\"Name for pickup\">", "\" placeholder=\"Как вас позвать у стойки\">")}</label>
     <label class="f">${coffeeText("Phone number for your rewards account", "Телефон — он же карта гостя")}<input id="fPhone" type="tel" inputmode="tel" autocomplete="tel" value="${esc(F.phone)}" placeholder="${coffeeText('+1 (202) 555-0190', '+7 000 000-00-00')}"></label>
     <label class="f">${coffeeText("Order notes", "Комментарий")}<input id="fComment" value="${esc(F.comment)}${coffeeText("\" placeholder=\"For example, no sugar\">", "\" placeholder=\"Например, без сахара\">")}</label>
     <div class="bonus" id="bonus"></div>
     <div class="sum" id="sum"></div>
     <p class="err" id="fErr" hidden></p>
     <button class="btn main full" id="pay" style="margin-top:14px"></button>
     <p class="note">${coffeeText("Payment is simulated. The order appears in the barista dashboard in this browser.", "Оплата при получении. В демо платежа нет, заказ увидит только панель в этом браузере.")}</p>
   </section>`;
  renderLines();renderMode();renderBonus();renderSum();
}
function renderLines(){
  const S=C.state(),el=$('#lines');if(!el)return;
  el.innerHTML=cart.map(l=>{const it=C.ITEMS[l.id],k=C.lineKey(l),off=S.off[l.id];
    return `<li><div class="n">${esc(it.n)}<small>${esc(C.optsText(l))} · ${rub(C.unitPrice(l))}</small>${off?coffeeText("<small class=\"nope\">Sold out. Remove this item to continue.</small>", "<small class=\"nope\">сегодня нет — уберите из заказа</small>"):''}</div>
      <div class="p">${rub(C.unitPrice(l)*l.q)}</div>
      <span class="qty"><button class="qb" data-dec="${esc(k)}${coffeeText("\" aria-label=\"Decrease quantity\">", "\" aria-label=\"Меньше\">")}${ico('minus')}</button><span class="q">${l.q}</span><button class="qb" data-inc="${esc(k)}${coffeeText("\" aria-label=\"Increase quantity\">", "\" aria-label=\"Больше\">")}${ico('plus')}</button></span></li>`}).join('');
}
function renderMode(){
  const el=$('#modeBody');if(!el)return;
  if(F.mode==='delivery'){
    const t=C.slots(C.now(),R.deliveryLead,1)[0];
    el.innerHTML=`<label class="f">${coffeeText("Local delivery address", "Адрес рядом с кофейней")}<input id="fAddr" autocomplete="street-address" value="${esc(F.addr)}${coffeeText("\" placeholder=\"Street address and unit number\">", "\" placeholder=\"Улица, дом, квартира\">")}</label>
      <p class="note">${coffeeText("Estimated delivery: ", "Привезём примерно к ")}${C.dayWord(t)===coffeeText('today','сегодня')?'':C.dayWord(t)+' '}${hm(t)}${coffeeText(". Delivery fee: ", ". Доставка ")}${rub(R.deliveryFee)}${coffeeText(", orders over ", ", от ")}${rub(R.deliveryFree)}${coffeeText(" qualify for free delivery ", " — бесплатно ")}<span class="tag">${coffeeText("Sample", "пример")}</span></p>`;
    return;
  }
  const list=C.slots();
  if(list.indexOf(F.slot)<0)F.slot=list[0];
  const word=C.dayWord(list[0]);
  el.innerHTML=`<p class="note">${coffeeText("Earliest available time: ", "Ближайшее время — ")}${word===coffeeText('today','сегодня')?'':word+' '}${hm(list[0])}. ${word===coffeeText('today','сегодня')&&list[0]-C.now()<=25*60000?coffeeText("Please allow 15 minutes for preparation.", "На приготовление нужно 15 минут."):coffeeText("The café is open 8 AM to 10 PM.", "Кофейня работает с 08:00 до 22:00.")}</p>
    <div class="slots" role="group" aria-label="${coffeeText("Pickup time", "Время выдачи")}">${list.map(t=>`<button class="slot" data-slot="${t}" aria-pressed="${t===F.slot}">${hm(t)}</button>`).join('')}</div>`;
}
function renderBonus(){
  const el=$('#bonus');if(!el)return;
  const p=C.normPhone(F.phone);
  if(!p){el.innerHTML=`<h3>${coffeeText("Rewards account", "Карта гостя")}</h3><p class="note" style="margin:0">${coffeeText("Enter your phone number to start earning 5% back in points and a free drink every sixth purchase.", "Укажите телефон: каждый 6-й напиток в подарок и 5% от суммы баллами. Карта заведётся сама.")}</p>`;return}
  const c=C.card(p),P=C.price(cart,p,F.mode,F.use);
  let h=`<h3>${c.exists?coffeeText("Rewards: ", "Карта: ")+esc(C.guestName(c.name,c.phone)||''):coffeeText("New rewards account", "Новая карта")}</h3>${cupsHtml(c.stamps,Math.min(c.pending,R.stampEvery-c.stamps))}`;
  if(c.pending)h+=`<p class="note">${coffeeText("Dashed stamps show drinks in open orders: ", "Пунктиром — напитки из заказов, которые ещё не выданы: ")}${c.pending}.</p>`;
  if(P.gifts){
    h+=`<div class="gift">${ico('gift')}<span>${P.gifts>1?P.gifts+coffeeText(" drinks", " напитка"):coffeeText("One drink", "Один напиток")}${coffeeText(" free in this order: −", " в этом заказе в подарок: −")}${rub(P.giftSum)}${coffeeText(". The lowest-priced drink is free.", ". Бесплатным становится самый недорогой.")}</span></div>`;
  }else{
    const left=R.stampEvery-((P.base+P.drinks)%R.stampEvery);
    h+=`<p class="note">${coffeeText("Drinks left until your reward after this order: ", "После этого заказа до подарка: ")}${left} ${plural(left,coffeeText("drink", "напиток"),coffeeText("drinks", "напитка"),coffeeText("drinks", "напитков"))}.</p>`;
  }
  if(P.avail>0&&P.maxUse>0){
    h+=`<div class="points-row"><label class="f">${coffeeText("Redeem points (balance: ", "Списать баллы (есть ")}${P.avail}${coffeeText(", up to ", ", можно до ")}${P.maxUse})<input id="fUse" type="number" inputmode="numeric" min="0" max="${P.maxUse}" value="${F.use||''}" placeholder="0"></label>
      <button class="btn line" data-maxuse style="min-height:48px">${coffeeText("All", "Все")}</button></div>
      <p class="note">${coffeeText("Each point is worth $0.02. Redeem points for up to 30% of the order. ", "1 балл = 1 ₽. Баллами можно оплатить до 30% заказа ")}<span class="tag">${coffeeText("Sample", "пример")}</span></p>`;
  }else if(P.avail>0){
    h+=`<p class="note">${coffeeText("Points: ", "Баллов: ")}${P.avail}${coffeeText(". There are no points to redeem on this order.", ". В этом заказе списать нечего.")}</p>`;
  }
  el.innerHTML=h;
}
function renderSum(){
  const el=$('#sum');if(!el)return;
  const P=C.price(cart,F.phone,F.mode,F.use);
  let h=`<div><span>${coffeeText("Items", "Товары")}</span><span>${rub(P.goods)}</span></div>`;
  if(P.gifts)h+=`<div class="minus"><span>${coffeeText("Free drink reward", "Подарок на карте")}</span><span>−${rub(P.giftSum)}</span></div>`;
  if(P.used)h+=`<div class="minus"><span>${coffeeText("Points", "Баллы")}</span><span>−${rub(P.used)}</span></div>`;
  if(F.mode==='delivery')h+=`<div><span>${coffeeText("Delivery", "Доставка")}</span><span>${P.fee?rub(P.fee):coffeeText("Free", "бесплатно")}</span></div>`;
  h+=`<div class="tot"><span>${coffeeText("Total", "Итого")}</span><span>${rub(P.total)}</span></div>`;
  if(P.phone)h+=`<p class="note">${coffeeText("Earn on completion: ", "После выдачи начислим: ")}${P.earn} ${plural(P.earn,coffeeText("point", "балл"),coffeeText("points", "балла"),coffeeText("points", "баллов"))}${P.drinks?`${coffeeText(" and ", " и ")}${P.drinks} ${plural(P.drinks,coffeeText("stamp", "штамп"),coffeeText("stamps", "штампа"),coffeeText("stamps", "штампов"))}`:''}.</p>`;
  el.innerHTML=h;
  const pay=$('#pay');if(pay)pay.textContent=coffeeText("Place order · ", "Отправить заказ · ")+rub(P.total);
}
function showErr(t){const e=$('#fErr');if(!e)return;e.textContent=t;e.hidden=!t;if(t)e.scrollIntoView({block:'center'})}
function submitOrder(){
  /* перед проверкой обновляем список времени: страница могла быть открыта долго */
  const r=C.placeOrder({lines:cart,name:F.name,phone:F.phone,mode:F.mode,addr:F.addr,slot:F.slot,usePoints:F.use,comment:F.comment});
  if(!r.ok){showErr(r.err);if(F.mode==='pickup')renderMode();renderLines();return}
  me={name:r.order.name,phone:r.order.phone};C.kvSet(ME_KEY,me);
  cart=[];saveCart();F.use=0;F.comment='';F.addr='';F.slot=null;F.name=C.guestName(me.name,me.phone);F.phone=C.fmtPhone(me.phone);
  known[r.order.id]=r.order.st;
  location.hash='#order/'+r.order.id;
}
view.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='fName')F.name=t.value;
  else if(t.id==='fComment')F.comment=t.value;
  else if(t.id==='fAddr')F.addr=t.value;
  else if(t.id==='fPhone'){F.phone=t.value;F.use=0;renderBonus();renderSum()}
  else if(t.id==='fUse'){F.use=Math.max(0,Math.floor(Number(t.value)||0));renderSum()}
  else if(t.id==='fCompl')drafts[t.dataset.id]=t.value;
  else if(t.id==='cardPhone'){const b=$('#cardGo');if(b)b.disabled=!C.normPhone(t.value)}
});
view.addEventListener('change',e=>{
  /* при выходе из поля показываем, сколько баллов спишется на самом деле */
  if(e.target.id==='fUse'){const P=C.price(cart,F.phone,F.mode,F.use);F.use=P.used;e.target.value=P.used||''}
});

/* ---------- статус заказа ---------- */
const stepsOf=o=>[['acc',coffeeText("Received", "Принят"),coffeeText("The barista has your order", "Заказ у бариста")],['cook',coffeeText("In preparation", "Готовится"),''],['ready',o.mode==='delivery'?coffeeText("Out for delivery", "Готов, курьер выехал"):coffeeText("Ready for pickup at the counter", "Готов, заберите у стойки"),'']];
function orderHtml(o){
  const steps=stepsOf(o),order=['acc','cook','ready'],cur=order.indexOf(o.st);
  const dw=C.dayWord(o.slot),at=(dw===coffeeText('today','сегодня')?'':dw+' ')+coffeeText("by ", "к ")+hm(o.slot);
  const when=o.mode==='delivery'?`${coffeeText("Delivery ", "Доставка ")}${esc(at)}: ${esc(C.sampleAddress(o))}`:`${coffeeText("Pick up ", "Забрать ")}${esc(at)}${coffeeText(", 101 Sample Lane", ", ул. Образцовая, 1")}`;
  let body='';
  if(o.st==='cancel'){
    body=`<div class="sec"><p class="err" style="margin:0">${coffeeText("Order canceled.", "Заказ отменён.")}${o.used?` ${o.used} ${plural(o.used,coffeeText("point was returned", "балл вернулся"),coffeeText("points were returned", "балла вернулись"),coffeeText("points were returned", "баллов вернулись"))}${coffeeText(" to your account.", " на карту.")}`:''}</p></div>`;
  }else if(o.st==='done'){
    body=`<div class="sec"><p class="bigno" style="font-size:27px">${coffeeText("Order completed", "Заказ выдан")}</p>
      <div class="earned">${coffeeText("Added to your rewards: ", "На карту начислено: ")}${o.earn} ${plural(o.earn,coffeeText("point", "балл"),coffeeText("points", "балла"),coffeeText("points", "баллов"))}${o.drinks?`${coffeeText(" and ", " и ")}${o.drinks} ${plural(o.drinks,coffeeText("stamp", "штамп"),coffeeText("stamps", "штампа"),coffeeText("stamps", "штампов"))}`:''}.</div></div>
      ${feedbackHtml(o)}`;
  }else{
    body=`${o.st==='ready'?`<div class="ready">${esc(steps[2][1])}.${o.mode==='delivery'?'':`${coffeeText(" Give the barista order # ", " Назовите номер ")}${o.no}${coffeeText(" and your name.", " и имя.")}`}</div>`:''}
      <div class="sec"><ol class="track">${steps.map((s,i)=>`<li class="${i<cur?'past':i===cur?'now':''}"${i===cur?' aria-current="step"':''}>${esc(s[1])}</li>`).join('')}</ol></div>`;
  }
  return `<div class="page-h"><p class="mut">${coffeeText("Order", "Заказ")}</p><p class="bigno">${coffeeText('#','№')}${o.no}</p><p class="when">${when}</p></div>${body}
    <section class="sec"><h2>${coffeeText("Order details", "Состав")}</h2><ul class="lines">${o.rows.map(r=>`<li><div class="n">${esc(C.ITEMS[r.id]?.n||r.n)} × ${r.q}<small>${esc(C.orderOptionText(r))}</small></div><div class="p">${rub(r.price*r.q)}</div></li>`).join('')}</ul>
      <div class="sum">
        ${o.gifts?`<div class="minus"><span>${coffeeText("Free drink reward", "Подарок на карте")}</span><span>−${rub(o.giftSum)}</span></div>`:''}
        ${o.used?`<div class="minus"><span>${coffeeText("Points", "Баллы")}</span><span>−${rub(o.used)}</span></div>`:''}
        ${o.mode==='delivery'?`<div><span>${coffeeText("Delivery", "Доставка")}</span><span>${o.fee?rub(o.fee):coffeeText("Free", "бесплатно")}</span></div>`:''}
        <div class="tot"><span>${coffeeText("Total", "Итого")}</span><span>${rub(o.total)}</span></div>
        ${C.isActive(o)?`<p class="note">${coffeeText("Earn on completion: ", "После выдачи начислим: ")}${o.earn} ${plural(o.earn,coffeeText("point", "балл"),coffeeText("points", "балла"),coffeeText("points", "баллов"))}${o.drinks?`${coffeeText(" and ", " и ")}${o.drinks} ${plural(o.drinks,coffeeText("stamp", "штамп"),coffeeText("stamps", "штампа"),coffeeText("stamps", "штампов"))}`:''}.</p>`:''}
      </div></section>
    ${C.isActive(o)?`<div class="demo-act"><b>${coffeeText("Demo controls.", "Для показа демо.")}</b>${coffeeText(" Update the order in the barista dashboard in this browser, or use these controls to preview the next status.\n      ", " Статус меняет бариста в панели, открытой в этом же браузере. Если показываете с одного телефона, нажмите за него:\n      ")}<div class="row"><button class="btn line sm" data-demo-next="${o.id}">${o.st==='acc'?coffeeText("In preparation", "Готовится"):o.st==='cook'?coffeeText("Ready", "Готов"):coffeeText("Complete order", "Выдать заказ")}</button><a class="btn line sm" href="admin.html" target="_blank" rel="noopener">${coffeeText("Barista dashboard", "Панель бариста")}</a></div></div>`:''}`;
}
function feedbackHtml(o){
  if(!o.rating){
    return `<section class="sec"><h2>${coffeeText("How was your order?", "Как вам?")}</h2><p class="mut">${coffeeText("Rate order #", "Оцените заказ №")}${o.no}.</p>
      <div class="stars" role="group" aria-label="${coffeeText("Rating", "Оценка")}">${[1,2,3,4,5].map(n=>`<button class="star" data-rate="${n}" data-id="${o.id}${coffeeText("\" aria-label=\"Rating ", "\" aria-label=\"Оценка ")}${n}${coffeeText(" out of 5\">", " из 5\">")}${ico('star')}${n}</button>`).join('')}</div></section>`;
  }
  if(o.rating>=4){
    return `<section class="sec"><h2>${coffeeText("Thanks for rating us ", "Спасибо за ")}${o.rating}${coffeeText(" out of 5", " из 5")}</h2><p class="mut" style="margin-bottom:12px">${coffeeText("A public review helps people discover the café.", "Отзыв на картах помогает другим гостям найти кофейню.")}</p>
      <button class="btn main full" data-review>${coffeeText("Leave a review", "Оставить отзыв на картах")}</button></section>`;
  }
  if(o.complaint){
    return `<section class="sec"><h2>${coffeeText("Feedback submitted", "Передали администратору")}</h2><p class="mut">${coffeeText("The manager can find your feedback under this phone number: ", "Он увидит вашу жалобу и свяжется по номеру ")}${esc(C.fmtPhone(o.phone))}.</p></section>`;
  }
  return `<section class="sec"><h2>${coffeeText("Tell us what went wrong", "Жаль, что так вышло")}</h2><p class="mut">${coffeeText("Rating ", "Оценка ")}${o.rating}${coffeeText(" out of 5. Let the manager know what happened.", " из 5. Напишите, что случилось: жалобу прочитает администратор, а не бариста за стойкой.")}</p>
    <label class="f">${coffeeText("What went wrong?", "Что пошло не так")}<textarea id="fCompl" data-id="${o.id}" rows="4">${esc(drafts[o.id]||'')}</textarea></label>
    <p class="err" id="complErr" hidden></p>
    <button class="btn main full" style="margin-top:12px" data-complain="${o.id}${coffeeText("\">Send feedback", "\">Отправить администратору")}</button></section>`;
}
function renderOrder(){
  let o=arg?C.getOrder(arg):null;
  const mine=me.phone?C.ordersOf(me.phone):[];
  if(!o)o=mine.find(C.isActive)||mine[0]||null;
  if(!o){
    view.innerHTML=`<div class="empty"><h2>${coffeeText("No orders yet", "Заказов пока нет")}</h2><p>${coffeeText("Place an order to track its status here.", "Оформите заказ — здесь будет видно, когда он готов.")}</p><a class="btn main" href="#menu">${coffeeText("Browse menu", "Открыть меню")}</a></div>`;
    return;
  }
  const others=mine.filter(x=>x.id!==o.id).slice(0,8);
  view.innerHTML=orderHtml(o)+(others.length?`<section class="sec"><h2>${coffeeText("Other orders", "Другие заказы")}</h2><ul class="past-orders">${others.map(x=>`<li><a href="#order/${x.id}"><b>${coffeeText('#','№')}${x.no}</b>${esc(C.ST_NAME[x.st])}<span>${rub(x.total)}</span></a></li>`).join('')}</ul></section>`:'');
}

/* ---------- карта гостя ---------- */
function histRow(h){
  const pts=h.points;
  let title='',sub='';
  if(h.kind==='earn'){
    title=h.no?`${coffeeText("Order #", "Заказ №")}${h.no}${coffeeText(" completed", " выдан")}`:coffeeText("Visit", "Визит");
    sub=h.stamps?`${h.stamps} ${plural(h.stamps,coffeeText("stamp", "штамп"),coffeeText("stamps", "штампа"),coffeeText("stamps", "штампов"))}${h.gifts?`${coffeeText(", free drinks: ", ", подарков: ")}${h.gifts}`:''}`:coffeeText("no drinks", "без напитков");
  }else if(h.kind==='spend'){title=`${coffeeText("Points redeemed on order #", "Списание, заказ №")}${h.no}`}
  else{title=`${coffeeText("Points returned for order #", "Возврат, заказ №")}${h.no}${coffeeText(" canceled", " отменён")}`}
  return `<li><div>${esc(title)}<small>${esc(C.dateTime(h.ts))}${sub?' · '+esc(sub):''}</small></div><b class="${pts<0?'down':'up'}">${pts>0?'+':''}${pts} ${plural(pts,coffeeText("point", "балл"),coffeeText("points", "балла"),coffeeText("points", "баллов"))}</b></li>`;
}
function renderCard(){
  const c=me.phone?C.card(me.phone):null;
  if(!c){
    view.innerHTML=`<div class="page-h"><h1>${coffeeText("Rewards account", "Карта гостя")}</h1></div>
      <section class="sec"><p>${coffeeText("Your phone number is all you need to access your rewards.", "Карта — это ваш номер телефона. Приложение и пластик не нужны.")}</p>
        <label class="f">${coffeeText("Phone", "Телефон")}<input id="cardPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="${coffeeText('+1 (202) 555-0190', '+7 000 000-00-00')}"></label>
        <button class="btn main full" id="cardGo" style="margin-top:12px" disabled>${coffeeText("View rewards", "Открыть карту")}</button>
        <p class="note">${coffeeText("This demo opens the account without SMS verification.", "В рабочей версии вход подтверждается кодом из СМС; в демо код не спрашиваем.")}</p>
      </section>
      <section class="sec"><h2>${coffeeText("Try a sample account", "Посмотреть на примере")}</h2>
        <p class="mut" style="margin-bottom:10px">${coffeeText("Avery has five stamps. Their next drink is free.", "Демо-гость Анна: 5 штампов, следующий напиток будет в подарок.")}</p>
        <button class="btn line" data-demo-card="0001000001">${coffeeText("View Avery’s rewards", "Открыть карту Анны")}</button></section>`;
    return;
  }
  const left=c.toGift;
  view.innerHTML=`<div class="page-h"><h1>${c.name?esc(C.guestName(c.name,c.phone))+coffeeText(", your rewards", ", ваша карта"):coffeeText("Your rewards", "Ваша карта")}</h1><p class="mut">${esc(C.fmtPhone(c.phone))}</p></div>
    <section class="sec">
      <h2>${coffeeText("Stamps: ", "Штампы: ")}${c.stamps}${coffeeText(" of ", " из ")}${R.stampEvery-1}</h2>
      ${cupsHtml(c.stamps,Math.min(c.pending,R.stampEvery-c.stamps))}
      <p class="note">${c.pending?`${coffeeText("In open orders: ", "В невыданных заказах: ")}${c.pending} ${plural(c.pending,coffeeText("drink", "напиток"),coffeeText("drinks", "напитка"),coffeeText("drinks", "напитков"))}. `:''}${left===R.stampEvery&&c.drinks+c.pending>0?coffeeText("Reward redeemed. Start earning your next one.", "Подарок получен, собираем следующий."):left===1?coffeeText("Your next drink is free.", "Следующий напиток — в подарок."):`${coffeeText("Until your next reward: ", "До подарка: ")}${left} ${plural(left,coffeeText("drink", "напиток"),coffeeText("drinks", "напитка"),coffeeText("drinks", "напитков"))}.`}${coffeeText(" Coffee and tea qualify.", " Считаются кофе и чай.")}</p>
      <div class="big-pts"><b>${c.points}</b><span>${plural(c.points,coffeeText("point", "балл"),coffeeText("points", "балла"),coffeeText("points", "баллов"))}</span></div>
      <p class="note" style="margin-top:0">${coffeeText("Each point is worth $0.02 on a future order. Visits: ", "1 балл = 1 ₽ при следующем заказе. Визитов: ")}${c.visits}${coffeeText(", drinks: ", ", напитков: ")}${c.drinks}.</p>
    </section>
    <section class="sec"><h2>${coffeeText("Activity", "История")}</h2>${c.history.length?`<ul class="hist">${c.history.slice(0,30).map(histRow).join('')}</ul>`:coffeeText("<p class=\"mut\">No activity yet. Your first stamps and points appear after your first completed order.</p>", "<p class=\"mut\">Пока пусто. Штампы и баллы появятся после выдачи первого заказа.</p>")}</section>
    <section class="sec"><h2>${coffeeText("How rewards work", "Как это работает")}</h2><ol class="rules">
      <li>${coffeeText("Every sixth drink is free. Stamps are added when the order is complete.", "Каждый 6-й напиток бесплатно. Штамп ставится при выдаче заказа.")}</li>
      <li>${coffeeText("Earn 5% back in points on the items you pay for, excluding delivery.", "5% от оплаченной суммы за товары возвращается баллами, доставка не считается.")}</li>
      <li>${coffeeText("Redeem points for up to 30% of an order. ", "Баллами можно оплатить до 30% заказа. ")}<span class="tag">${coffeeText("Sample", "пример")}</span></li>
    </ol>
    <button class="btn line sm" style="margin-top:14px" data-logout>${coffeeText("Use another number", "Другой номер")}</button></section>`;
}

/* ---------- маршруты ---------- */
function render(){
  if(curScreen==='cart')renderCart();
  else if(curScreen==='order')renderOrder();
  else if(curScreen==='card')renderCard();
  else renderMenu();
  $$('.tabbar a').forEach(a=>{const on=a.dataset.tab===curScreen;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  updateBar();updateDot();
}
function route(){
  const h=location.hash.replace(/^#/,'')||'menu',p=h.split('/');
  curScreen=['menu','cart','order','card'].includes(p[0])?p[0]:'menu';arg=p[1]||'';
  closeSheet();render();window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);

function updateDot(){const d=$('#ordDot');d.hidden=!(me.phone&&C.ordersOf(me.phone).some(C.isActive))}

/* ---------- нажатия ---------- */
document.addEventListener('click',e=>{
  const t=e.target;let b;
  if((b=t.closest('[data-cat]'))){const s=$('#cat-'+b.dataset.cat);if(s)s.scrollIntoView({block:'start'});return}
  if((b=t.closest('[data-open]'))){openSheet(b.dataset.open);return}
  if((b=t.closest('[data-add]'))){const id=b.dataset.add;addLine({id},1);refreshCtl(id);return}
  if((b=t.closest('[data-inc],[data-dec]'))){
    const k=b.dataset.inc||b.dataset.dec,id=k.split('|')[0];
    changeLine(k,b.dataset.inc?1:-1);
    if(curScreen==='cart'){if(cart.length){renderLines();renderBonus();renderSum()}else renderCart()}
    else refreshCtl(id);
    return;
  }
  if((b=t.closest('[data-mode]'))){F.mode=b.dataset.mode;$$('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',x===b));renderMode();renderBonus();renderSum();return}
  if((b=t.closest('[data-slot]'))){F.slot=+b.dataset.slot;$$('[data-slot]').forEach(x=>x.setAttribute('aria-pressed',x===b));return}
  if(t.closest('[data-maxuse]')){const P=C.price(cart,F.phone,F.mode,1e9);F.use=P.maxUse;const i=$('#fUse');if(i)i.value=P.maxUse||'';renderSum();return}
  if(t.closest('#pay')){submitOrder();return}
  if((b=t.closest('[data-demo-next]'))){
    const o=C.getOrder(b.dataset.demoNext);if(!o)return;
    const r=C.setStatus(o.id,{acc:'cook',cook:'ready',ready:'done'}[o.st]);
    if(r.ok)render();
    return;
  }
  if((b=t.closest('[data-rate]'))){C.rate(b.dataset.id,+b.dataset.rate);render();return}
  if(t.closest('[data-review]')){toast(coffeeText("This button previews where the café’s map listing would open.", "В демо ссылка не подключена: здесь откроется карточка кофейни на картах."));return}
  if((b=t.closest('[data-complain]'))){
    const id=b.dataset.complain,r=C.complain(id,drafts[id]||'');
    if(r.ok){delete drafts[id];render()}
    else{const er=$('#complErr');er.textContent=r.err;er.hidden=false}
    return;
  }
  if(t.closest('#cardGo')){const p=C.normPhone($('#cardPhone').value);if(p){me={name:'',phone:p};C.kvSet(ME_KEY,me);F.phone=C.fmtPhone(p);render()}return}
  if((b=t.closest('[data-demo-card]'))){const p=b.dataset.demoCard,c=C.card(p);me={name:c.name,phone:p};C.kvSet(ME_KEY,me);F.name=C.guestName(c.name,p);F.phone=C.fmtPhone(p);F.use=0;render();return}
  if(t.closest('[data-logout]')){me={name:'',phone:''};C.kvSet(ME_KEY,me);F.name='';F.phone='';F.use=0;render();return}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&M)closeSheet()});

/* ---------- обновления от панели бариста (другая вкладка) ---------- */
let sig=C.raw();
function noteReady(){
  if(!me.phone)return;
  C.ordersOf(me.phone).forEach(o=>{
    if(known[o.id]&&known[o.id]!==o.st&&o.st==='ready'){
      toast(coffeeText("Order #", "Заказ №")+o.no+coffeeText(" is ready", " готов")+(o.mode==='delivery'?coffeeText(", and the courier is on the way", ", курьер выехал"):coffeeText(". Pick it up at the counter.", ", заберите у стойки")));
      if(navigator.vibrate)navigator.vibrate(200);
    }
    known[o.id]=o.st;
  });
}
function onData(){
  noteReady();updateDot();
  const a=document.activeElement,typing=a&&(a.tagName==='TEXTAREA'||a.tagName==='INPUT');
  if(curScreen==='menu'){if(!M){const y=window.scrollY;renderMenu();window.scrollTo(0,y)}}
  else if(curScreen==='cart'){renderLines();if(!typing){renderBonus()}renderSum()}
  else if(!typing)render();
}
function tick(){const r=C.raw();if(r!==sig){sig=r;onData()}}
window.addEventListener('storage',tick);
setInterval(tick,2500);
/* список времени сдвигается сам, пока открыт экран оформления */
setInterval(()=>{if(curScreen==='cart'&&cart.length){const a=document.activeElement;if(!(a&&a.id==='fAddr'))renderMode();renderSum()}},30000);

C.state();sig=C.raw();
if(me.phone)C.ordersOf(me.phone).forEach(o=>{known[o.id]=o.st});
route();
