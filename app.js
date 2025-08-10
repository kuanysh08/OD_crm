
const $ = (s, el=document)=> el.querySelector(s);
const $$ = (s, el=document)=> Array.from(el.querySelectorAll(s));

// THEME
const themeSwitch = ()=>{
  const isLight = localStorage.getItem('theme') === 'light';
  if(isLight) document.documentElement.classList.add('light');
  const el = document.getElementById('themeSwitch');
  if(el) el.checked = isLight;
};
document.addEventListener('DOMContentLoaded', themeSwitch);
document.addEventListener('change', (e)=>{
  if(e.target.id==='themeSwitch'){
    const on = e.target.checked;
    localStorage.setItem('theme', on ? 'light' : 'dark');
    document.documentElement.classList.toggle('light', on);
  }
});

let deals = JSON.parse(localStorage.getItem('deals')||'[]');
function saveDeals(){ localStorage.setItem('deals', JSON.stringify(deals)); }
function money(n){ return (n||0).toLocaleString('ru-RU') + ' ₸'; }

const SCREENS = {};
function render(screen='pipeline', data){ const root = document.getElementById('screen-container'); root.innerHTML=''; root.appendChild(SCREENS[screen](data)); }
function setActiveTab(name){ $$('.tabs button').forEach(b=> b.classList.toggle('active', b.dataset.screen===name)); }

SCREENS.pipeline = () => {
  const el = document.createElement('div');
  const info = document.createElement('div'); info.className='card'; info.innerHTML = '<div class="row" style="justify-content:space-between"><div><strong>Воронка</strong><div class="badge">Лид → Контакт → Консультация → КП → Оплата → Доставка → Установка</div></div><button class="btn small" id="newDealTop">+ Сделка</button></div>';
  el.appendChild(info);

  if(!deals.length){ const empty = document.createElement('div'); empty.className='card'; empty.innerHTML='<div>Пока нет сделок. Нажми «＋» чтобы добавить.</div>'; el.appendChild(empty); return el; }

  deals.slice().reverse().forEach(d=>{
    const card = document.createElement('div'); card.className='card';
    card.innerHTML = `
      <div class="row" style="justify-content:space-between">
        <div><strong>${d.client||'Без имени'}</strong><div class="badge">${d.phone||''} • ${d.source||''}</div></div>
        <div class="badge">${d.stage||'Лид'}</div>
      </div>
      <div class="row" style="margin-top:6px;gap:12px;justify-content:space-between">
        <div class="badge">Выручка: ${money(d.total||0)}</div>
        <div class="badge">Себестоимость: ${money(d.cost||0)}</div>
        <div class="badge" style="border-color:#16a34a;color:#16a34a">Маржа: ${money((d.profit||0))} (${((d.marginPct||0)).toFixed(0)}%)</div>
      </div>
      <div class="row" style="margin-top:8px">
        <button class="btn" data-open>Открыть</button>
        <button class="btn" data-next>След. этап</button>
        <a class="btn" target="_blank" href="https://wa.me/?text=Здравствуйте!%20Ваше%20КП%20готово.">WhatsApp</a>
      </div>
    `;
    card.querySelector('[data-open]').onclick = ()=>{ render('deal', d.id); setActiveTab('deal'); };
    card.querySelector('[data-next]').onclick = ()=>{ nextStage(d.id); render('pipeline'); };
    el.appendChild(card);
  });
  el.querySelector('#newDealTop')?.addEventListener('click', openSheetClean);
  return el;
};

SCREENS.deal = (id) => {
  const d = deals.find(x=>x.id===id) || deals[deals.length-1];
  const el = document.createElement('div'); if(!d){ el.innerHTML='<div class="card">Сделка не найдена</div>'; return el; }
  const itemsRows = (d.items||[]).map(i=> `<tr><td>${i.name}</td><td>${i.qty}</td><td>${money(i.price)}</td><td>${money(i.qty*i.price)}</td><td>${money(i.cost)}</td></tr>`).join('');
  el.innerHTML = `
    <div class="card">
      <div class="row" style="justify-content:space-between">
        <div><strong>${d.client}</strong><div class="badge">${d.phone} • ${d.source}</div></div>
        <div class="badge">${d.stage||'Лид'}</div>
      </div>
      <div class="badge" style="margin-top:6px">${d.address||''} • ${d.datetime||''}</div>
    </div>
    <div class="card">
      <table class="table">
        <thead><tr><th>Позиция</th><th>Кол-во</th><th>Цена</th><th>Сумма</th><th>Себест.</th></tr></thead>
        <tbody>${itemsRows}</tbody>
      </table>
      <div class="row" style="justify-content:flex-end;margin-top:8px">
        <strong>Выручка: ${money(d.total)} • Себестоимость: ${money(d.cost)} • Маржа: ${money(d.profit)} (${(d.marginPct||0).toFixed(0)}%)</strong>
      </div>
      <div class="row" style="margin-top:8px;gap:8px">
        <button class="btn">КП</button>
        <button class="btn">Счёт</button>
        <button class="btn">Накладная</button>
      </div>
    </div>
  `;
  return el;
};

SCREENS.clients = () => {
  const el = document.createElement('div');
  const card = document.createElement('div'); card.className='card';
  const unique = {};
  deals.forEach(d=> unique[d.client||'Без имени']= {phone:d.phone, source:d.source});
  const rows = Object.entries(unique).map(([name, v])=> `<tr><td>${name}</td><td>${v.phone||''}</td><td>${v.source||''}</td></tr>`).join('');
  card.innerHTML = `<h3>Клиенты</h3><table class="table"><thead><tr><th>Имя</th><th>Телефон</th><th>Источник</th></tr></thead><tbody>${rows}</tbody></table>`;
  el.appendChild(card);
  return el;
};

SCREENS.tasks = () => {
  const el = document.createElement('div');
  const rows = deals.filter(d=>d.datetime).map(d=> `<tr><td>${d.client}</td><td>${d.address||''}</td><td>${d.datetime}</td><td><a class="btn" target="_blank" href="https://wa.me/?text=Напоминание:%20доставка%20${encodeURIComponent(d.datetime)}">WhatsApp</a></td></tr>`).join('');
  el.innerHTML = `<div class="card"><h3>Доставки/Установки</h3><table class="table"><thead><tr><th>Клиент</th><th>Адрес</th><th>Когда</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan=4>Нет задач</td></tr>'}</tbody></table></div>`;
  return el;
};

SCREENS.reports = () => {
  let revenue = deals.reduce((s,d)=> s+(d.total||0), 0);
  let cost = deals.reduce((s,d)=> s+(d.cost||0), 0);
  let profit = revenue - cost;
  const el = document.createElement('div');
  el.innerHTML = `<div class="card"><h3>Отчёт</h3><div class="row" style="gap:12px"><div class="badge">Выручка: ${money(revenue)}</div><div class="badge">Себестоимость: ${money(cost)}</div><div class="badge" style="border-color:#16a34a;color:#16a34a">Маржа: ${money(profit)}</div></div></div>`;
  return el;
};

SCREENS.settings = () => {
  const el = document.createElement('div'); el.innerHTML = '<div class="card"><h3>Настройки</h3><div class="badge">Тема: Светлая/Тёмная</div></div>'; return el;
};

// Sheet logic
const sheet = document.getElementById('sheet');
const itemsBox = document.getElementById('items');
function openSheetClean(){
  $('#fClient').value=''; $('#fPhone').value=''; $('#fSource').value='Instagram'; $('#fAddress').value=''; $('#fDatetime').value='';
  itemsBox.innerHTML=''; addItemRow(); updateSum();
  sheet.classList.remove('hidden'); requestAnimationFrame(()=> sheet.classList.add('show'));
}
function closeSheet(){ sheet.classList.remove('show'); setTimeout(()=> sheet.classList.add('hidden'), 200); }

function addItemRow(){
  const row = document.createElement('div'); row.className='item-row';
  row.innerHTML = `
    <input placeholder="Название" class="input name">
    <input type="number" placeholder="Кол-во" class="input qty" value="1">
    <input type="number" placeholder="Цена" class="input price" value="0">
    <input type="number" placeholder="Себест." class="input cost" value="0">
    <button class="btn small del">–</button>
  `;
  row.querySelector('.del').onclick = ()=>{ row.remove(); updateSum(); };
  ['input','change'].forEach(ev=> row.addEventListener(ev, updateSum));
  itemsBox.appendChild(row);
}

function updateSum(){
  let total=0, cost=0;
  $$('.item-row').forEach(r=>{
    const qty = parseFloat(r.querySelector('.qty').value||'0');
    const price = parseFloat(r.querySelector('.price').value||'0');
    const c = parseFloat(r.querySelector('.cost').value||'0');
    total += qty*price;
    cost += qty*c;
  });
  const profit = total - cost;
  const pct = total>0 ? (profit/total*100) : 0;
  $('#sumBlock').textContent = `Итого: ${money(total)} • Себестоимость: ${money(cost)} • Маржа: ${money(profit)} (${pct.toFixed(0)}%)`;
}

document.getElementById('addItem').onclick = addItemRow;
document.getElementById('fab').onclick = openSheetClean;
document.getElementById('addDealBtn').onclick = openSheetClean;
document.getElementById('closeSheet').onclick = closeSheet;

document.getElementById('saveDeal').onclick = ()=>{
  const d = {
    id: 'DL-' + Date.now(),
    client: $('#fClient').value.trim(),
    phone: $('#fPhone').value.trim(),
    source: $('#fSource').value,
    address: $('#fAddress').value.trim(),
    datetime: $('#fDatetime').value,
    stage: 'Лид',
    items: []
  };
  let total=0, cost=0;
  $$('.item-row').forEach(r=>{
    const name = r.querySelector('.name').value.trim();
    const qty = parseFloat(r.querySelector('.qty').value||'0');
    const price = parseFloat(r.querySelector('.price').value||'0');
    const c = parseFloat(r.querySelector('.cost').value||'0');
    if(!name || qty<=0) return;
    d.items.push({name, qty, price, cost:c});
    total += qty*price; cost += qty*c;
  });
  d.total = total; d.cost = cost; d.profit = total - cost; d.marginPct = total>0 ? (d.profit/total*100) : 0;
  deals.push(d); saveDeals();
  closeSheet();
  render('pipeline'); setActiveTab('pipeline');
};

function nextStage(id){
  const stages = ['Лид','Контакт','Консультация','КП','Оплата','Доставка','Установка'];
  const d = deals.find(x=>x.id===id);
  if(!d) return;
  const idx = stages.indexOf(d.stage||'Лид');
  d.stage = stages[Math.min(idx+1, stages.length-1)];
  saveDeals();
}

// router
$$('.tabs button').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    $$('.tabs button').forEach(b=> b.classList.remove('active'));
    btn.classList.add('active');
    render(btn.dataset.screen);
  });
});

// PWA install prompt for Android/Chrome
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e)=>{
  e.preventDefault(); deferredPrompt = e;
  const banner = document.getElementById('installBanner'); banner.hidden = false;
  document.getElementById('installBtn').onclick = async ()=>{
    banner.hidden = true; if(deferredPrompt){ deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; }
  };
});

if('serviceWorker' in navigator){ window.addEventListener('load', ()=> navigator.serviceWorker.register('sw.js')); }

render('pipeline');
