import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PROMRESERVE_PLAYWRIGHT || 'playwright-core');
const root = fileURLToPath(new URL('../',import.meta.url));
const destination = join(root,'artifacts','screenshots');
const base = `http://127.0.0.1:${process.env.PROMRESERVE_PORT || 4173}/#/`;
assert.equal((await fetch(base.split('#')[0])).status,200,'Запустите npm start перед тестом.');
const executablePath = [process.env.PROMRESERVE_CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(value => value && existsSync(value));
const browser = await chromium.launch({ executablePath, headless: true, args:['--disable-gpu'] });
await mkdir(destination,{recursive:true});
try {
  const page = await browser.newPage({ viewport:{width:1440,height:900}, deviceScaleFactor:1, locale:'ru-RU' });
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  page.on('console',message => { if (message.type() === 'error') errors.push(message.text()); });
  const button = name => page.getByRole('button',{name,exact:true});
  const link = name => page.getByRole('link',{name,exact:true});
  const open = async path => {
    await page.goto(base+path);
    await page.locator('#content h1').waitFor();
  };
  const capture = async name => {
    await page.evaluate(async () => { window.scrollTo(0,0); await Promise.all([...document.images].filter(img=>img.loading !== 'lazy').map(img=>img.decode().catch(()=>{}))); });
    await page.waitForFunction(()=>!document.querySelector('#notice.active'));
    await page.screenshot({path:join(destination,name+'.jpg'),type:'jpeg',quality:90,animations:'disabled'});
  };
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('promreserve-demo.v1')||'null'));
  const reserved = (record,id) => record.orders.filter(order=>['reserved','picking','ready'].includes(order.status))
    .flatMap(order=>order.allocations).filter(line=>line.id === id).reduce((sum,line)=>sum+line.qty,0);
  const physical = (record,id) => record.positions.filter(pos=>pos.id === id).reduce((sum,pos)=>sum+pos.qty,0);
  const waitText = async (selector, text) => page.locator(selector).filter({hasText:text}).waitFor();
  const orderRoute = id => 'control/orders?id='+encodeURIComponent(id);
  const stage = async (name,status) => { await button(name).click(); await waitText('.detail .badge',status); };

  await open('');
  await page.setViewportSize({width:1920,height:1080});
  await capture('01-home-desktop-1920');
  await page.setViewportSize({width:1440,height:900});
  await open('catalog');
  assert.equal(await page.locator('.product-media img').evaluateAll(images => images.every(img => {
    const picture = img.getBoundingClientRect();
    const wrapper = img.parentElement.getBoundingClientRect();
    return picture.bottom <= wrapper.bottom + 1 && picture.top >= wrapper.top - 1;
  })),true);
  await capture('02-catalog-1440');
  await page.getByRole('textbox',{name:'Название или артикул'}).fill('BLK-500');
  assert.equal(await page.locator('.product').count(),1);
  await open('calculator');
  assert.match(await page.locator('.calc-result h2').innerText(),/237/);
  await capture('03-calculator-1440');
  await button('Добавить расчёт в корзину').click();
  await page.getByLabel('Адрес объекта').fill('Тамбов, демонстрационный объект для приёмки');
  await capture('04-checkout-1440');
  await button('Оформить демозаказ').click();
  await page.getByRole('heading',{name:/Заказ ПР-\d+ оформлен/}).waitFor();
  const before = await state();
  const first = before.orders[0].id;
  await capture('05-order-created-1440');
  await link('Открыть в системе управления').click();
  await stage('Подтвердить и зарезервировать','В резерве');
  assert.equal(reserved(await state(),'BLK-500'),reserved(before,'BLK-500')+237);
  assert.equal(physical(await state(),'BLK-500'),physical(before,'BLK-500'));
  await link('B-02 · BLK-500').click();
  await page.getByRole('heading',{name:'Карта склада'}).waitFor();
  await waitText('#cell-detail',first);
  await capture('08-warehouse-1440');
  await page.getByRole('button',{name:/Ячейка C-03/}).focus();
  await page.keyboard.press('Enter');
  await waitText('#cell-detail','Ячейка свободна');
  await open(orderRoute(first));
  await stage('Создать задание на комплектацию','Комплектация');
  await stage('Подтвердить комплектацию','Готов к отгрузке');
  assert.equal(await button('Отгрузить заказ').isDisabled(),true);
  await capture('07-orders-1440');
  await open('control/logistics?id='+encodeURIComponent(first));
  await capture('09-logistics-1440');
  await page.getByRole('combobox',{name:'Транспорт',exact:true}).selectOption('Т-01');
  await button('Назначить').click();
  await waitText('#notice','Транспорт назначен');
  await open(orderRoute(first));
  await stage('Отгрузить заказ','В пути');
  const shipped = await state();
  assert.equal(physical(shipped,'BLK-500'),physical(before,'BLK-500')-237);
  assert.equal(reserved(shipped,'BLK-500'),reserved(before,'BLK-500'));
  assert.equal(shipped.movements.filter(item=>item.order === first && item.reason === 'Отгрузка').length,1);
  assert.equal(await button('Отгрузить заказ').count(),0);
  await stage('Подтвердить доставку','Выполнен');
  await page.reload();
  await waitText('.detail .badge','Выполнен');
  await open('business/orders?id='+encodeURIComponent(first));
  await waitText('.detail .badge','Выполнен');
  const download = page.waitForEvent('download');
  await button('Экспорт CSV').click();
  assert.match((await download).suggestedFilename(),/\.csv$/);
  await capture('06-business-1440');
  await open('control');
  await capture('10-control-1440');
  await open('calculator');
  await button('Добавить расчёт в корзину').click();
  await page.getByLabel('Адрес объекта').fill('Тамбов, второй демонстрационный объект');
  await button('Оформить демозаказ').click();
  await page.getByRole('heading',{name:/Заказ ПР-\d+ оформлен/}).waitFor();
  const second = (await state()).orders[0].id;
  await link('Открыть в системе управления').click();
  await stage('Подтвердить и зарезервировать','В резерве');
  await button('Отменить заказ').click();
  await button('Подтвердить').click();
  await waitText('.detail .badge','Отменён');
  assert.equal(physical(await state(),'BLK-500'),physical(shipped,'BLK-500'));
  assert.equal(reserved(await state(),'BLK-500'),reserved(shipped,'BLK-500'));
  console.log('Заказ, склад, отгрузка, B2B, CSV, хранение и отмена: пройдены.');

  await open('catalog');
  await page.getByRole('textbox',{name:'Название или артикул'}).fill('BRK-150');
  await button('В корзину').click();
  await waitText('#notice','Материал добавлен');
  const responsive = [];
  const paths = ['', 'catalog','calculator','cart','business','business/catalog','control','control/orders',
    'control/stock','control/warehouse','control/purchases','control/logistics','control/analytics'];
  for (const [width,height] of [[1920,1080],[1440,900],[768,1024],[390,844]]) {
    await page.setViewportSize({width,height});
    for (const path of paths) {
      await open(path);
      const size = await page.evaluate(() => ({width:innerWidth, scroll:document.documentElement.scrollWidth}));
      assert.ok(size.scroll <= size.width,`${path || 'Главная'}: ${size.scroll} > ${size.width}`);
      responsive.push({width,height,path:path||'home',scrollWidth:size.scroll});
    }
    if (width === 768) { await open('control/warehouse'); await capture('11-warehouse-tablet-768'); }
    if (width === 390) {
      await open(''); await capture('12-home-mobile-390');
      await open('catalog'); await capture('13-catalog-mobile-390');
      await open('control'); await capture('14-control-mobile-390');
    }
  }
  await page.setViewportSize({width:1440,height:900});
  await open('business/objects?id=object-1');
  await link('Подобрать материалы').click();
  await page.getByRole('row').filter({hasText:'BRK-150'}).getByRole('button',{name:'Добавить',exact:true}).click();
  await waitText('#notice','Материал добавлен');
  await link('К оформлению').click();
  assert.equal(await page.locator('select[name="site"]').inputValue(),'object-1');
  await button('Оформить демозаказ').click();
  await page.getByRole('heading',{name:/Заказ ПР-\d+ оформлен/}).waitFor();
  const b2b = (await state()).orders[0];
  assert.equal(b2b.channel,'business');
  assert.equal(b2b.site,'object-1');
  assert.equal(b2b.lines[0].price,Math.round(24*.94));
  console.log('Закупка B2B на объект с индивидуальной ценой: пройдена.');
  assert.equal(errors.length,0,errors.join('\n'));
  const mediaAssets = /\/assets\/yard\.(mp4|webp)$/;
  await page.route(mediaAssets, route => route.abort());
  await page.goto(base.split('#')[0],{waitUntil:'load'});
  await page.locator('.hero-track').waitFor();
  await page.mouse.move(400,450);
  const videoBlocked = page.waitForEvent('requestfailed',{predicate:request=>request.url().endsWith('/assets/yard.mp4'),timeout:6000});
  await page.mouse.wheel(0,260);
  await videoBlocked;
  await page.waitForFunction(()=>document.querySelector('video').error !== null,{},{timeout:6000});
  assert.equal(await page.locator('.hero-track.video-ready').count(),0);
  assert.equal(await link('Смотреть каталог').isVisible(),true);
  await page.unroute(mediaAssets);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();
  await page.evaluate(() => window.scrollTo(0,160));
  assert.equal(await page.locator('video').getAttribute('src'),null);
  await open('control');
  await button('Сбросить демонстрацию').click();
  await button('Подтвердить').click();
  await waitText('#notice','Исходные данные восстановлены');
  assert.equal(await state(),null);
  await writeFile(join(root,'artifacts','browser-qa.json'),JSON.stringify({
    browser:browser.version(), responsive, consoleErrorsBeforeFaultInjection:0, steps:'checkout → reserve → pick → assign → ship → complete, B2B checkout, CSV, reload, cancel, reset, media failure, reduced motion'
  },null,2));
  console.log('52 проверки вёрстки; сбой медиа, reduced motion и сброс: пройдены.');
} finally {
  await browser.close();
}
