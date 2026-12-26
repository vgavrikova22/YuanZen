"use strict";
const $=q=>document.querySelector(q),dialog=$("dialog"),main=$("main");
let storageOK=true;
function read(key,fallback){try{return JSON.parse(localStorage.getItem('yz2.'+key))??fallback}catch{storageOK=false;return fallback}}
function write(key,v){try{localStorage.setItem('yz2.'+key,JSON.stringify(v))}catch{storageOK=false}}
const china=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Shanghai"}).format(new Date());
let today=china(), month=today.slice(0,7), ru=read("ru",false),book=read("plans",{}),page="home";
const t=(a,b)=>ru?b:a,locale=()=>t("en-US","ru-RU");
const num=(x,min=0,max=min)=>x.toLocaleString(locale(),{minimumFractionDigits:min,maximumFractionDigits:max});
const money=(n,full=false)=>(n<0?'−':'')+'¥'+num(Math.abs(n)/100,full||n%100?2:0);
const esc=s=>String(s).replace(/[&<>"']/g,k=>'&#'+k.charCodeAt(0)+';');
function date(s,opts={month:'short',day:'numeric',year:'numeric'}){return new Date(s+'T12:00:00Z').toLocaleDateString(locale(),{...opts,timeZone:'UTC'})}
function ico(k,w=19){return '<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>'}
function action(id,label,cls='',icon='',hint=''){return '<button type="button" class="'+cls+'" data-act="'+id+'" '+(hint?'aria-label="'+hint+'" title="'+hint+'"':'')+'>'+(icon?ico(icon):'')+label+'</button>'}
let timer;
function toast(message){$('#toast').textContent=message;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',3500)}
const cats=[
 ['Housing','Жильё','house','#8aac83','#edf3e6'],
 ['Food & dining','Питание','utensils','#11664e','#ffebda'],
 ['Transport','Транспорт','bus','#d87554','#e5f1fb'],
 ['Utilities','Связь и ЖКХ','zap','#eab452','#fff2d6'],
 ['Leisure','Досуг','clapperboard','#5683a6','#eaeafa'],
 ['Education','Учёба','graduation-cap','#9073ae','#eee6fa'],
 ['Shopping','Покупки','shopping-bag','#ae6574','#fbe6ec'],
 ['Other','Другое','ellipsis','#768083','#edf0ef']
];
const cat=i=>cats[i][+ru];
const blank=()=>({fixed:0,foreign:0,code:'USD',fee:0,goal:0,manual:0,items:[]});
function sample(){
 const p={...blank(),fixed:200000,foreign:60000,manual:0.15,goal:80000};
 p.items=[[0,990],[1,511.5],[2,475],[3,70],[4,175],[4,100],[3,260],[1,28],[2,20],[1,120.5]].map(([c,a],i)=>({c,sum:Math.round(a*100),note:[t('Rent','Аренда'),t('Groceries','Продукты'),t('Rail ticket','Билет на поезд'),t('Mobile plan','Мобильная связь'),t('Concert','Концерт'),t('Cinema','Кино'),t('Electricity','Электричество'),t('Campus lunch','Обед в столовой'),t('Metro','Метро'),t('Groceries','Продукты')][i],id:i,date:month+'-'+String(Math.max(1,Number(today.slice(8))-9+i)).padStart(2,'0')}));
 return p
}
const example=()=>!Object.keys(book).length&&month===today.slice(0,7);
const plan=()=>book[month]||(example()?sample():blank());
let rates={CNY:{rate:1,date:today}},cache=read('fx',null),syncing=false,failed=false;
function applyRates(list){
 let count=0;
 for(const r of list){
 if(r.base==='CNY'&&r.quote!=='CNY'&&codes.includes(r.quote)&&Number.isFinite(r.rate)&&r.rate>0&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&r.date<=today&&(!rates[r.quote]||r.date>=rates[r.quote].date)){rates[r.quote]=r;count++}
 }
 return count;
}
applyRates(seed);if(cache?.list)applyRates(cache.list);
let inputCode='USD',outputCode='CNY',amount=ru?'100,00':'100.00',search='';
const rate=k=>rates[k].rate;
const fxText=(x)=>num(x,4,x<0.01?8:6);
function info(p=plan()){return calc(p,p.manual||p.locked||rate(p.code),days(month,today))}
async function refresh(force=false){
 if(syncing||(!force&&cache&&Date.now()-cache.time<3600000))return;
 syncing=true;updateFx();
 try{
 const r=await fetch('https://api.frankfurter.dev/v2/rates?base=CNY',{signal:AbortSignal.timeout(10000),cache:'no-store',credentials:"omit"});
 if(!r.ok)throw Error();
 const rows=await r.json();if(!Array.isArray(rows)||!applyRates(rows))throw Error();
 cache={time:Date.now(),list:Object.values(rates)};write('fx',cache);failed=false;remember();
 }catch{failed=true}
 syncing=false;
 if(dialog.open)deferredRefresh=true;
 if(dialog.open||['INPUT','SELECT'].includes(document.activeElement?.tagName)){updateFx();if($('#preview'))preview()}
 else render();
 if(force)toast(failed?t('Offline · using stored rates','Нет связи · сохранённые курсы'):t('Rates checked','Курсы проверены'))
}
function rateDate(a,b){return [a,b].filter(k=>k!=='CNY').map(k=>rates[k].date).sort()[0]||today}
function stale(d){return failed||!cache||Date.now()-cache.time>86400000||Date.parse(today)-Date.parse(d)>3*86400000}
function flag(k){
 if(k==='RUB')return '<span class="currencyFlag tricolor" aria-hidden="true"></span>';
 return '<img class="currencyFlag" width="28" height="28" src="flags/'+k+'.svg" alt="">'
}
function pick(k,id,label){
 const choices=id==='code'?codes.filter(c=>c!=='CNY'):codes;
 return '<span class="picker currency">'+flag(k)+'<select data-currency="'+k+'" id="'+id+'" aria-label="'+label+'">'+choices.map(c=>'<option value="'+c+'" '+(c===k?'selected':'')+'>'+c+'</option>').join('')+'</select>'+ico('chevron-down',16)+'</span>'
}
function syncPlanCurrency(select){
 if(select.dataset.currency===select.value)return;
 select.dataset.currency=select.value;
 select.parentElement.querySelector('.currencyFlag').outerHTML=flag(select.value);
 $('#manual').value='';
 $('#manualLabel').textContent=t('Optional bank rate · 1 CNY in ','Курс банка (необязательно) · 1 CNY в ')+select.value;
 error('');preview()
}
function converter(){
 return '<section class="card converter"><h2>'+t('Currency converter','Конвертер валют')+'</h2><div class="exchange">'+pick(inputCode,'from',t('From','Из валюты'))+'<input inputmode="decimal" id="amount" maxlength="16" aria-label="'+t('Amount','Сумма')+'" value="'+esc(amount)+'"></div>'+action('swap','','swap','arrow-down-up',t('Swap currencies','Поменять валюты'))+'<div class="exchange">'+pick(outputCode,'to',t('To','В валюту'))+'<output id="result" for="amount"></output></div><div class="fxfoot" id="quote"></div></section>'
}
function updateFx(){
 if(!$('#result'))return;
 const a=inputCode,b=outputCode,d=rateDate(a,b),v=cash(amount);
 $('#result').textContent=v===null?'—':num(convert(v,rate(a),rate(b))/100,2);
 $('#amount').setAttribute('aria-invalid',v===null);
 $('#quote').innerHTML='<div><b>'+(v===null?t('Enter a valid amount','Проверьте сумму'):'1 '+a+' = '+fxText(rate(b)/rate(a))+' '+b)+'</b><small>'+ (syncing?t('Checking… · ','Проверяем… · '):stale(d)?t('Saved · ','Сохранено · '):'')+'Frankfurter · '+date(d)+'</small></div>'+action('refresh','','lite '+(syncing?'spin':''),'refresh-cw',t('Refresh rates','Обновить курсы'))
}
function summary(){
 const p=plan(),z=info(p),n=days(month,today);
 return '<section class="hero"><div class="heroCopy"><div>'+ (z.free<0?t('Budget shortfall','Дефицит бюджета'):t('Available to spend','Доступно для трат'))+'</div><strong class="'+(Math.abs(z.free)>9999999?'compact':'')+'">'+money(z.free,true)+'</strong><div class="per">'+(n?money(z.daily,true)+t(' per day',' в день'):t('Month closed','Месяц завершён'))+'</div>'+action('plan',example()||!book[month]?t('Set up budget','Создать бюджет'):t('Edit budget','Изменить бюджет'),'outline','pencil')+'</div><div class="stats">'+[['wallet',t('Monthly budget','Бюджет'),z.total],['coins',t('Spent','Расходы'),z.spent],['target',t('Savings goal','Цель накоплений'),p.goal]].map(([i,l,v])=>'<div>'+ico(i,28)+'<div><span>'+l+'</span><b>'+money(v)+'</b></div></div>').join('')+'</div></section>'
}
function breakdown(){
 const p=plan(),z=info(p);
 const sums=cats.map((_,c)=>p.items.filter(i=>i.c===c).reduce((a,i)=>a+i.sum,0));
 let start=0,stops=[],rows='';
 sums.forEach((v,c)=>{if(!v)return;const pct=v/z.spent*100;stops.push(cats[c][3]+' '+start+'% '+(start+pct)+'%');start+=pct;
 rows+='<div class="key"><i style="background:'+cats[c][3]+'"></i>'+cat(c)+'<span>'+num(pct,0,1)+'%</span><b>'+money(v,true)+'</b></div>'});
 return '<section class="card"><h2>'+t('Spending breakdown','Структура расходов')+'</h2><div class="analysis"><div class="ring" style="background:'+(z.spent?'conic-gradient('+stops.join(',')+')':'#e7eee9')+'"><div><b>'+money(z.spent)+'</b><small>'+t('Total spent','Всего')+'</small></div></div><div class="legend">'+(rows||t('Add an expense to see your spending by category.','Добавьте расход, чтобы увидеть распределение по категориям.'))+'</div></div></section>'
}
function expenses(all=false){
 const list=plan().items.slice().reverse().sort((a,b)=>b.date.localeCompare(a.date));
 return '<section class="card expenses"><div class="row"><h2>'+ (all?t('All expenses','Все расходы'):t('Recent expenses','Последние расходы'))+'</h2>'+(!all&&list.length>5?action('budget',t('View all','Все'),'link'):'')+'</div>'+list.slice(0,all?undefined:5).map(i=>{
 const c=cats[i.c];
 return '<button class="expense" data-act="'+(example()?'plan':'edit-'+i.id)+'"><span class="badge" style="background:'+c[4]+';color:'+['#507341','#ad491e','#266591','#976108','#524e9b','#765095','#944054','#4d5e59'][i.c]+'">'+ico(c[2])+'</span><span>'+esc(i.note||cat(i.c))+(i.note?'<small>'+cat(i.c)+'</small>':'')+'</span><small>'+date(i.date,{month:'short',day:'numeric'})+'</small><b>−'+money(i.sum,true)+'</b></button>'
 }).join('')+(!list.length?'<p>'+t('No expenses this month.','В этом месяце пока нет расходов.')+'</p>':'')+'</section>'
}
function risk(){
 const p=plan(),z=info(p),n=days(month,today);
 const delta=money(z.shock,true),gap=money(-z.free,true);
 const advice=z.free<0?t('You need '+gap+' to cover spending and your savings goal. Review the goal or add funding.','До покрытия трат и цели накоплений не хватает '+gap+'. Пересмотрите цель или добавьте финансирование.'):
 !n?t('This month is closed.','Месяц завершён.'):
 !z.fx?t('Your plan is entirely in yuan. Stay within '+money(z.daily,true)+' per day to keep your savings goal.','Ваш бюджет в юанях. Чтобы сохранить цель накоплений, тратьте до '+money(z.daily,true)+' в день.'):
 z.after<0?t('If the transfer buys 10% fewer yuan, you would need another '+money(-z.after,true)+' to protect your savings goal.','Если перевод принесёт на 10% меньше юаней, до цели накоплений будет не хватать '+money(-z.after,true)+'.'):
 t('If the transfer buys 10% fewer yuan, limit spending to '+money(Math.floor(z.after/n),true)+' per day to keep your savings goal.','Если перевод принесёт на 10% меньше юаней, для сохранения цели тратьте до '+money(Math.floor(z.after/n),true)+' в день.');
 return '<section class="card risk"><h2>'+ico('shield-check',24)+t('Currency risk','Валютный риск')+'</h2><p>'+(!z.total?t('Set a budget to assess currency risk.','Задайте бюджет для оценки риска.'):advice)+'</p>'+(example()?'<small>'+t('Sample plan · ¥2,000 + $600 at an illustrative 0.15 USD per yuan.','Пример · 2 000 юаней и 600 долларов по условному курсу 0,15 USD за юань.')+'</small>':'')+(z.total?'<div class="metrics"><div>'+t('Foreign share','Доля валюты')+'<b>'+num(z.fx/z.total*100,1)+'%</b></div><div>'+t('Loss at −10%','Потери при −10%')+'<b>'+delta+'</b></div><div>'+t('Remaining at −10%','Остаток при −10%')+'<b>'+money(z.after,true)+'</b></div></div>':'')+'<details><summary>'+t('How this works','Как это считается')+'</summary><p>'+t('Available = yuan funds + expected transfer after fees − expenses − monthly savings goal. The daily limit divides this amount by the days left, including today in China, rounded down to the fen. A 10% drop applies only to the expected transfer in yuan. This is a scenario, not a forecast.','Остаток = сумма в юанях + ожидаемый перевод за вычетом комиссии − расходы − цель накоплений на месяц. Дневной лимит делит остаток на дни до конца месяца, включая сегодня по времени Китая, с округлением вниз до фэня. Снижение на 10% касается только ожидаемого перевода в пересчёте на юани. Это условный сценарий.')+'</p></details></section>'
}
function budget(){
 const p=plan(),z=info(p);
 const line=(l,v)=>'<div class="key">'+l+'<b>'+v+'</b></div>';
 return '<div class="grid"><section class="card"><div class="row"><h2>'+t('Monthly plan','План на месяц')+'</h2>'+action('plan',t('Edit','Изменить'),'link','pencil')+'</div>'+line(t('Funds in yuan','Средства в юанях'),money(p.fixed))+line(t('Expected transfer','Ожидаемый перевод'),num(p.foreign/100,2)+' '+p.code)+line(t('After fees','После комиссии')+' ('+num(p.fee/100,0,2)+'%)',money(z.fx,true))+line(t('Savings goal','Цель накоплений'),money(p.goal))+line(t('Spent','Потрачено'),money(z.spent))+line(t('Available','Доступно'),money(z.free,true))+(p.foreign?'<small>'+fxLabel(p)+'</small>':'')+'</section>'+risk()+'</div><div class="grid lower">'+expenses(true)+breakdown()+'</div>'
}
function fxLabel(p){
 return (p.manual?t('Manual','Вручную'):p.locked?t('Fixed','Зафиксировано'): (stale(rates[p.code].date)?t('Saved · ','Сохранено · '):'')+'Frankfurter')+' · '+(p.manual?'':date(p.asof||rates[p.code].date)+' · ')+'1 CNY = '+num(p.manual||p.locked||rate(p.code),0,8)+' '+p.code
}
function table(){
 let list=codes.filter(k=>k!=='CNY'&&k.includes(search.toUpperCase().trim()));
 return list.map(k=>'<button class="expense" data-act="select-'+k+'">'+flag(k)+'<span>'+k+'</span><small>'+date(rates[k].date)+'</small><b>¥'+fxText(1/rate(k))+'</b></button>').join('')||t('No matching currency','Валюта не найдена')
}
function market(){
 return '<div class="grid market"><section class="card"><div class="row"><h2>'+t('Yuan per unit','Юаней за единицу')+'</h2>'+action('refresh','','lite','refresh-cw',t('Refresh','Обновить'))+'</div><input type="search" id="search" aria-label="'+t('Currency code','Код валюты')+'" placeholder="'+t('Search by currency code','Поиск по коду валюты')+'" value="'+esc(search)+'"><div id="list">'+table()+'</div></section><div>'+converter()+'<p>'+t('Reference rates from Frankfurter. For cross rates, the earlier date is shown. Your bank may use a different rate.','Справочные курсы Frankfurter. Для кросс-курсов указана более ранняя дата. Курс банка может отличаться.')+'</p></div></div>'
}
function about(){
 const findings=[
 [t('Spend less or dip into savings?','Сократить расходы или взять из накоплений?'),t('Students who relied entirely on currency conversion were more likely to say they would cover the full ¥400 by spending less.','Студенты, полностью зависевшие от обмена валюты, чаще отвечали, что сократят расходы на все 400 юаней.')],
 [t('¥78.26 vs ¥200','78,26 и 200 юаней'),t('Among those who gave a figure, students who needed to exchange all their living money planned to use ¥78.26 of savings on average. Those who exchanged only part of it planned to use ¥200. Both averages include zero.','Среди указавших сумму студенты с полной зависимостью от обмена планировали взять из накоплений в среднем 78,26 юаня, а с частичной — 200 юаней. В расчёт вошли и нулевые суммы.')],
 [t('The same ¥200','Те же 200 юаней'),t('Among those willing to use savings, both groups averaged ¥200. What differed was the decision to touch savings at all.','Среди тех, кто был готов потратить часть накоплений, средняя сумма в обеих группах совпала — 200 юаней. Разница была в самом решении трогать сбережения.')]
 ];
 return `<article class="about">
 <div class="hero"><h2>${t('Why YuanZen?','Зачем нужен YuanZen?')}</h2>
 <p>${t('The same transfer from home can buy you ¥4,000 one month and ¥3,600 the next. Your rent is still the same. Where do you find the missing ¥400?','В прошлом месяце за перевод из дома вы получили 4 000 юаней. В этом за ту же сумму дают 3 600. Аренда стоит столько же. Где взять недостающие 400 юаней?')}</p></div>
 <section class="card"><h2>${t('What students told me','Что рассказали студенты')}</h2>
 <p>${t('In an independent survey, I asked international students in mainland China how they would handle that ¥400 gap. Their answers describe what they thought they would do in this scenario.','В независимом опросе я спросила иностранных студентов в материковом Китае, как бы они покрыли эти 400 юаней. Речь шла о воображаемой ситуации, поэтому ответы отражают намерения участников.')}</p>
 <div class="findings">${findings.map(([h,p])=>'<div><h3>'+h+'</h3><p>'+p+'</p></div>').join('')}</div>
 <p class="takeaway">${t('In YuanZen you choose how much to set aside first. The daily limit shows what you can spend while keeping that amount intact. You can also see what changes if your next transfer buys 10% fewer yuan.','В YuanZen вы сначала решаете, сколько хотите отложить. Дневной лимит показывает, сколько можно тратить, сохраняя эту сумму. Ещё можно посмотреть, что изменится, если следующий перевод принесёт на 10% меньше юаней.')}</p></section>
 <section class="card founder"><div class="bio"><img src="avatar.jpg" alt="" width="108" height="108"><div><h2>Viktoriia Gavrikova</h2><strong>${t('Founder & Researcher','Основательница и исследовательница')}</strong></div></div>
 <p>${t('I never thought I’d check exchange rates almost every day. Then I moved to China.','Никогда бы не подумала, что буду почти каждый день проверять курсы валют. А потом я переехала в Китай.')}</p>
 <p>${t('I’m an international student studying Chinese at Sichuan University. I usually keep my budget in my head. I’d work out how much I could spend until the end of the month, then the rate would change and I’d have to do the math all over again. Sometimes I’d put off a purchase I thought I could afford.','Сейчас я изучаю китайский язык в Сычуаньском университете. Бюджет я обычно держу в голове. Только прикину, сколько могу потратить до конца месяца, как курс снова меняется и приходится всё пересчитывать. Иногда я откладывала покупку, на которую, казалось, уже хватало денег.')}</p>
 <p>${t('The hardest part was making plans when I couldn’t count on the same amount of money next month. I wondered how other students decided when to cut back and when to use their savings. That question led to my research, and then to YuanZen.','Сложнее всего было строить планы, когда не знаешь, на какую сумму рассчитывать в следующем месяце. Мне стало интересно, как другие студенты решают, когда лучше сэкономить, а когда взять деньги из накоплений. С этого вопроса началось моё исследование, а потом появился YuanZen.')}</p>
 <p>${t('I built the tool I wish I’d had when I first arrived in China.','Я сделала то, чего мне самой так не хватало, когда я только приехала в Китай.')}</p>
 <a href="mailto:vgavrikova22@gmail.com">vgavrikova22@gmail.com</a></section></article>`
}
const titles=()=>({home:t('Overview','Обзор'),budget:t('Budget','Бюджет'),rates:t('Exchange rates','Курсы валют'),about:t('About','О проекте')});
function render(){
 document.documentElement.lang=t('en','ru');document.title='YuanZen · '+titles()[page];
 $('header').innerHTML='<div class="wrap"><a class="brand" href="#home"><img src="coin.svg" width="39" height="39" alt="">YuanZen</a><nav>'+Object.entries(titles()).map(([k,v])=>'<a href="#'+k+'" '+(k===page?'aria-current="page"':'')+'>'+v+'</a>').join('')+'</nav><label class="picker language">'+ico('globe')+t('EN','RU')+ico('chevron-down',16)+'<select id="lang" aria-label="Language / Язык"><option value="en">English</option><option value="ru" '+(ru?'selected':'')+'>Русский</option></select></label></div>';
 const cal='<div class="month">'+action('prev','','','chevron-left',t('Previous month','Предыдущий месяц'))+ico('calendar-days')+date(month+'-01',{month:'long',year:'numeric'}).replace(' г.','')+action('next','','','chevron-right',t('Next month','Следующий месяц'))+'</div>';
 const finance=page==='home'||page==='budget';
 const bar='<div class="top"><div><h1>'+titles()[page]+'</h1>'+(finance&&example()?action('plan',t('Sample budget','Пример бюджета'),'pill','sprout'):'')+'</div>'+(finance?'<div>'+cal+action('add',t('Add expense','Добавить расход'),'primary','plus')+'</div>':'')+'</div>';
 main.innerHTML=bar+(page==='home'?'<div class="grid">'+summary()+converter()+'</div><div class="grid lower">'+breakdown()+expenses()+'</div>'+risk():page==='rates'?market():page==='budget'?budget():about());
 $('footer').innerHTML='<span>'+ico('lock-keyhole',16)+(storageOK?t('Data stays in this browser','Данные хранятся в этом браузере'):t('Storage unavailable · changes are temporary','Хранилище недоступно · изменения временные'))+'</span>'+(Object.keys(book).length?action('reset',t('Clear my data','Очистить мои данные'),'link'):'');
 updateFx()
}
let editing=null,deferredRefresh=false;
function modal(title,body,save,submit,extra=''){
 dialog.innerHTML='<form><div class="row"><h2 id="modalTitle">'+title+'</h2>'+action('close','','lite','x',t('Close','Закрыть'))+'</div>'+body+'<div role="alert"></div><div class="actions">'+extra+'<button class="primary">'+save+'</button></div></form>';
 $('form').onsubmit=e=>{e.preventDefault();submit()};
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0
}
function field(name,label,v,ph='0.00'){
 return '<label>'+label+'<input autocomplete="off" inputmode="decimal" maxlength="17" id="'+name+'" value="'+(v?num(v/100,0,2).replace(/[, ](?=\d{3})|\u00a0/g,''):'')+'" placeholder="'+ph+'"></label>'
}
function error(msg){$('[role=alert]').textContent=msg}
function value(id){return cash($('#'+id).value||'0')}
function parsePlan(){
 const fixed=value('fixed'),code=$('#code').value,foreign=value('foreign'),fee=value('fee'),goal=value('goal'),str=$('#manual').value.trim(),manual=Number(str.replace(',','.'));
 if([fixed,foreign,fee,goal].includes(null)||fee>=10000||str&&(!/^\d+([.,]\d{1,8})?$/.test(str)||manual<0.0001||manual>10000000)||!Number.isSafeInteger(Math.round(foreign/(manual||rate(code))))||foreign/(manual||rate(code))>1e12)return null;
 const old=book[month],locked=old?.code===code&&old.locked&&!manual?old.locked:0;
 return {fixed,code,foreign,fee,goal,manual,locked,asof:locked?old.asof:null,items:old?.items||[]}
}
function preview(){
 const p=parsePlan();
 $('#preview').textContent=p?t('Monthly budget · ','Бюджет на месяц · ')+money(info(p).total,true)+(p.foreign?' · '+fxLabel(p):''):t('Check amounts, fee and rate','Проверьте суммы, комиссию и курс')
}
function setup(){
 const p=book[month]||blank();
 modal(t('Monthly budget','Бюджет на месяц'),(example()?'<p>'+t('Your plan starts with no sample expenses.','Ваш план начнётся без расходов из примера.')+'</p>':'')+field('fixed',t('Money already in yuan (CNY)','Средства в юанях (CNY)'),p.fixed)+'<div class="pair">'+field('foreign',t('Expected transfer','Ожидаемый перевод'),p.foreign)+'<label>'+t('Currency','Валюта')+pick(p.code,'code',t('Currency','Валюта'))+'</label></div><div class="pair">'+field('fee',t('Transfer fee (%)','Комиссия (%)'),p.fee,'0')+field('goal',t('Savings goal (¥)','Цель накоплений (¥)'),p.goal)+'</div><label><span id="manualLabel">'+t('Optional bank rate · 1 CNY in ','Курс банка (необязательно) · 1 CNY в ')+p.code+'</span><input id="manual" inputmode="decimal" maxlength="18" placeholder="'+t('Automatic','Автоматически')+'" value="'+(p.manual||'')+'"></label><small>'+t('Only enter each source once. Automatic rates refresh until the month ends.','Укажите каждый источник один раз. Автоматический курс обновляется до конца месяца.')+'</small><div id="preview"></div>',t('Save budget','Сохранить бюджет'),()=>{
 let v=parsePlan();if(!v)return error(t('Use positive amounts or zero, up to 2 decimals and a fee below 100%. Check the rate.','Укажите неотрицательные суммы до сотых, комиссию меньше 100% и проверьте курс.'));
 if(!v.fixed&&!v.foreign)return error(t('Enter your funding first.','Введите сумму финансирования.'));
 book[month]=v;save()
 });preview()
}
function save(){
 freeze();remember();write('plans',book);dialog.close();render();toast(storageOK?t('Saved in this browser','Сохранено в браузере'):t('Temporary session only','Только для текущего сеанса'))
}
function freeze(){
 for(const [m,p] of Object.entries(book))if(m<today.slice(0,7)&&!p.manual&&!p.locked&&p.foreign){
 const row=p.last||rates[p.code];p.locked=row.rate;p.asof=row.date
 }
}
function expense(id){
 const i=book[month]?.items.find(o=>o.id===id);
 const last=new Date(Date.UTC(...[+month.slice(0,4),+month.slice(5),0])).toISOString().slice(0,10);
 const max=last<today?last:today;
 if(month>today.slice(0,7)){toast(t('Expenses can only be recorded up to today.','Расходы можно добавить только по сегодняшний день.'));return}
 editing=i;
 modal(i?t('Edit expense','Изменить расход'):t('Add expense','Добавить расход'),(example()?'<p>'+t('This starts your own month with no sample data. Set your budget next.','Эта запись откроет ваш месяц без данных примера. Затем укажите бюджет.')+'</p>':'')+field('sum',t('Amount (CNY)','Сумма (CNY)'),i?.sum)+'<label>'+t('Category','Категория')+'<select id="category">'+cats.map((_,k)=>'<option value="'+k+'" '+(k===(i?.c??1)?'selected':'')+'>'+cat(k)+'</option>').join('')+'</select></label><label>'+t('Date','Дата')+'<input type="date" id="day" min="'+month+'-01" max="'+max+'" required value="'+(i?.date||max)+'"></label><label>'+t('Description (optional)','Описание (необязательно)')+'<input maxlength="55" id="note" value="'+esc(i?.note||'')+'"></label>',t('Save expense','Сохранить расход'),()=>{
 const sum=value('sum');if(!sum)return error(t('Enter an amount above zero, up to 2 decimals.','Введите сумму больше нуля с точностью до сотых.'));
 const p=book[month]??=blank(),v={id:i?.id||crypto.randomUUID(),sum,date:$('#day').value,c:+$('#category').value,note:$('#note').value.trim()};
 if(i)Object.assign(i,v);else p.items.push(v);
 save()
 },i?action('delete',t('Delete','Удалить'),'danger','trash-2'):'')
}
function route(){
 const key=location.hash.slice(1);page=Object.hasOwn(titles(),key)?key:'home';if(dialog.open)dialog.close();render();window.scrollTo(0,0)
}
dialog.addEventListener('close',()=>{if(!dialog.open){dialog.replaceChildren();if(deferredRefresh){deferredRefresh=false;render()}}});
document.addEventListener('click',e=>{
 const k=e.target.closest('[data-act]')?.dataset.act;if(!k)return;
 if(k==='prev'||k==='next'){
 const d=new Date(month+'-01T12:00Z');d.setUTCMonth(d.getUTCMonth()+(k==='prev'?-1:1));month=d.toISOString().slice(0,7);render()
 }else if(k==='plan')setup();
 else if(k==='close')dialog.close();
 else if(k==='budget')location.hash='budget';
 else if(k==='add')expense();
 else if(k.startsWith('edit-'))expense(k.slice(5));
 else if(k==='reset'||k==='delete'){
 const reset=k==='reset';
 modal(reset?t('Clear all monthly plans and expenses?','Очистить все планы и расходы?'):t('Delete this expense?','Удалить расход?'),'<p>'+t('This cannot be undone.','Действие нельзя отменить.')+'</p>',t('Delete','Удалить'),()=>{if(reset)book={};else book[month].items=book[month].items.filter(o=>o.id!==editing.id);save()},action('close',t('Cancel','Отмена'),'outline'))
 }else if(k==='swap'){[inputCode,outputCode]=[outputCode,inputCode];render()}
 else if(k==='refresh')refresh(true);
 else if(k.startsWith('select-')){inputCode=k.slice(7);outputCode='CNY';render();$('#amount').focus();$('#amount').select()}
});
document.addEventListener('input',e=>{
 const {id,value:v}=e.target;
 if(id==='code')return syncPlanCurrency(e.target);
 if(id==='amount'){amount=v;updateFx()}
 if(id==='search'){search=v;$('#list').innerHTML=table()}
 if($('#preview'))preview()
});
document.addEventListener('change',e=>{
 const {id,value:v}=e.target;
 if(id==='amount'&&cash(v)!==null){amount=num(cash(v)/100,2).replace(/[, ](?=\d{3})|\u00a0/g,'');e.target.value=amount}
 if(id==='lang'){$('#toast').textContent='';ru=v==='ru';if(cash(amount)!==null)amount=amount.replace(/[.,]/,ru?',':'.');write('ru',ru);render()}
 if(id==='from'||id==='to'){
 if(id==='from'){if(v===outputCode)outputCode=inputCode;inputCode=v}
 else{if(v===inputCode)inputCode=outputCode;outputCode=v}
 render();$('#'+id).focus()
 }
 if(id==='code')syncPlanCurrency(e.target)
});
function remember(){
 let changed=false;
 for(const [m,p] of Object.entries(book)){
 if(m>=today.slice(0,7)&&p.foreign&&!p.manual&&p.last?.date!==rates[p.code].date){p.last=rates[p.code];changed=true}
 }
 if(changed)write('plans',book)
}
function tick(){
 if(document.hidden||dialog.open)return;
 const d=china();
 if(today!==d){if(month===today.slice(0,7))month=d.slice(0,7);today=d;freeze();remember();write('plans',book);render()}
 refresh()
}
window.addEventListener("hashchange",route);
window.addEventListener("storage",e=>{if(e.key==='yz2.plans'){book=read('plans',{});dialog.close();render()}});
document.addEventListener('visibilitychange',tick);
setInterval(tick,60000);
freeze();remember();if(Object.keys(book).length)write('plans',book);route();refresh();
