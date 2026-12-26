"use strict";
const current=()=>month===today.slice(0,7), closed=()=>month<today.slice(0,7);
const firstDay=()=>current()?+today.slice(-2):1;
const when=offset=>stamp(month,Math.min(endDay(month),firstDay()+offset));
const dayText=d=>date(d,{day:'numeric',month:'short'});
const data=()=>model(plan(),month,today,rate);
const line=(key,v)=>`<div class="key">${key}<b>${v}</b></div>`;
const tag=(name,value)=>`<div><span>${name}</span><b>${value}</b></div>`;
const metrics=(...rows)=>`<div class="numbers">${rows.map(r=>tag(...r)).join('')}</div>`;
const titleRow=(label,btn)=>`<div class="row"><h2>${label}</h2>${btn}</div>`;
const card=(label,body,btn='')=>`<section class="card panel">${titleRow(label,btn)}${body}</section>`;
const tip=msg=>`<p class="hint">${msg}</p>`;
const link=(k,name)=>action(k,name,'link');
const dateField=(id,label,day,min=month+'-01',max=stamp(month,endDay(month)))=>`<label>${label}<input type="date" required id="${id}" min="${min}" max="${max}" value="${day}"></label>`;
const pair=(a,b)=>'<div class="pair">'+a+b+'</div>';
function sample(){
 const p={...blank(),fixed:315000,foreign:60000,manual:.15,goal:100000,reserve:80000,due:when(2),floor:3000};
 p.items=[[0,600],[1,280],[2,120],[3,80],[4,70]].map(([c,v],i)=>({c,sum:v*100,note:[t('Housing deposit','Залог за жильё'),t('Groceries','Продукты'),t('Metro pass','Проездной'),t('Mobile plan','Мобильная связь'),t('Cinema','Кино')][i],date:stamp(month,Math.max(1,firstDay()-4+i)),id:i,essential:i!==4}));
 p.bills=[{date:when(3),sum:210000,note:t('Rent','Аренда'),c:0},{date:when(31),sum:190000-days(month,today)*p.floor,note:t('Tuition instalment','Взнос за обучение'),c:5}];
 return p;
}
function summary(){
 const a=data(),z=project(a);
 return `<section class="hero"><div class="heroCopy"><div>${closed()?t('Closing balance','Остаток при закрытии'):current()?t('Cash on hand','Уже на руках'):t('Opening funds','На начало месяца')}</div><strong class="${Math.abs(a.cashNow)>9999999?'compact':''}">${money(a.cashNow,true)}</strong><div class="per">${closed()?t('Month closed','Месяц завершён'):money(z.daily,true)+t(' extra per day',' в день сверх минимума')}</div>${action('plan',book[month]?t('Edit budget','Изменить бюджет'):t('Set up budget','Создать бюджет'),'outline','pencil')}</div><div class="stats">${[['wallet',t('Expected net','Ожидается'),a.fx],['coins',t('Spent','Потрачено'),a.spent],['target',t('Savings goal','Цель накоплений'),a.goal]].map(([i,k,v])=>'<div>'+ico(i,26)+tag(k,money(v))+'</div>').join('')}</div></section>`
}
const warning=a=>a.missing?`<a href="#budget" class="notice">${t('Unconfirmed or overdue transfers excluded. Check dates in Budget.','Переводы без даты или с прошедшим сроком исключены. Проверьте даты в бюджете.')}</a>`:'';
function verdict(a,z){
 if(!a.n)return t('This month is closed.','Месяц завершён.');
 if(z.need)return t('First shortfall on ','Первый дефицит ')+dayText(stamp(month,z.first))+t('. To cover essentials you need ','. Для обязательных трат нужно ещё ')+money(z.need)+'.';
 if(z.topup)return t('Essentials covered. Savings gap of ','Обязательные расходы покрыты. До цели не хватает ')+money(z.topup)+'.';
 return t('Bills and savings goal covered.','Обязательные расходы и цель накоплений покрыты.');
}
function changeText(a,b,z){
 if(!a.active.length)return t('Add a dated transfer to test currency risk.','Для оценки валютного риска добавьте перевод с датой.');
 if(b.free<=0)return t('No spare budget. A 10% rate drop costs ','Нет свободного остатка. При падении курса на 10% потери составят ')+money(z.loss)+'.';
 if(z.free<0)return t('A 10% rate drop leaves a gap of ','При падении курса на 10% не хватит ')+money(-z.free)+'.';
 const pct=num(z.loss*100/b.free,0,1)+'%';
 return t('A 10% rate drop cuts your free budget by ','При падении курса на 10% свободный бюджет сократится на ')+pct+'.';
}
function insight(){
 const a=data(),b=project(a),z=project(a,{drop:10});
 if(!a.n)return '';
 return warning(a)+`<section class="pulse"><div><h2>${ico('shield-check',23)}${b.status?verdict(a,b):changeText(a,b,z)}</h2><p>${t('Free after bills and savings','Свободно после платежей и накоплений')} <b>${money(b.free)}</b> · ${t('At −10%','При −10%')} <b>${money(z.free)}</b></p></div>${action('risk',t('Open Risk Lab','Анализ рисков'),'primary','chevron-right')}</section>`
}
function budget(){
 const p=plan(),a=data(),z=project(a),e=totalOf(p.items.filter(i=>i.essential??(i.c<4)),i=>i.sum);
 const list=a.all.map(x=>`<button class="event" data-act="transfer-${x.i}"><span>${flag(x.code)} ${num(x.foreign/100,2)} ${x.code}</span><b>${money(x.received?x.actual:net(x,x.unit))}</b><small>${x.received?t('Received','Зачислено'):t('Expected','Ожидается')} · ${x.due?dayText(x.due):t('Set date','Укажите дату')}${x.received?'':' · '+(x.manual?t('Manual','Вручную'):t('Reference','Справочный'))+' · 1 '+x.code+' = ¥'+fxText(x.unit)}</small><small>${t('Edit','Изменить')} ›</small></button>`).join('');
 const bills=(p.bills||[]).map((b,i)=>({b,i})).sort((u,v)=>u.b.date.localeCompare(v.b.date)).map(({b,i})=>`<button class="event" data-act="bill-${i}"><span>${esc(b.note)}</span><b>${money(b.sum)}</b><small>${dayText(b.date)} ${b.date<today?t('· overdue','· просрочено'):''}</small><small>${t('Edit / pay','Изменить / оплатить')} ›</small></button>`).join('');
 return warning(a)+`<div class="twins">${card(t('Monthly plan','План на месяц'),
 line(t('Opening funds','Начальная сумма'),money(p.fixed))+line(t('Received','Зачислено'),money(a.cashNow-p.fixed+a.spent))+line(t('Spent · essential / other','Расходы · обязательные / прочие'),money(e)+' / '+money(a.spent-e))+line(t('Cash balance','На руках'),money(a.cashNow))+line(t('Future transfers','Будущие переводы'),money(a.fx))+line(t('Bills & daily minimum','Платежи и ежедневный минимум'),money(totalOf(a.bills,x=>x)))+line(t('Monthly savings goal','Цель на месяц'),money(p.goal))+line(t('Projected free budget','Свободный остаток по плану'),money(z.free))+line(t('Separate reserve','Отдельный резерв'),money(a.reserve))+tip(verdict(a,z)),link('plan',t('Edit','Изменить')))}
 <div class="stack">${card(t('Transfers','Переводы'),list+tip(t('Confirm the exact yuan received to move a transfer into cash.','Чтобы учесть перевод в балансе, подтвердите полученную сумму в юанях.')),link('transfer-new',t('+ Add','+ Добавить')))}
 ${card(t('Unpaid bills','Неоплаченные счета'),bills+line(t('Minimum per day','Минимум в день'),money(p.floor||0))+tip(t('Record bills here once. Mark paid to move them into expenses.','Добавьте счёт один раз. После отметки об оплате он перейдёт в расходы.')),closed()?'':link('bill-new',t('+ Add','+ Добавить')))}</div></div>${a.n?timeline(a,z):''}<div class="grid lower">${expenses(true)}${breakdown()}</div>`;
}
function parsePlan(){
 const obj={...book[month]||blank()};
 for(const k of ['fixed','goal','reserve','floor']){obj[k]=value(k);if(obj[k]===null)return null}
 return obj
}
function setup(){
 const p=book[month]||blank();
 modal(t('Monthly plan','План на месяц'),tip(example()?t('Saving starts a clean budget without the sample.','После сохранения откроется ваш бюджет без данных примера.'):t('Enter opening funds before recorded expenses. Exclude transfers and the separate reserve.','Введите сумму до записанных расходов, без переводов и отдельного резерва.'))+
 field('fixed',t('Opening yuan funds','Юани на начало месяца'),p.fixed)+pair(field('goal',t('Savings goal this month','Цель на месяц'),p.goal),field('reserve',t('Existing reserve','Уже накоплено'),p.reserve))+field('floor',t('Daily essentials left to pay (¥)','Оставшиеся базовые траты в день (¥)'),p.floor)+tip(t('Count this amount every day from today through month-end. Exclude recorded costs and scheduled bills. Add transfers and bills in Budget.','Минимум учитывается каждый день с сегодняшнего до конца месяца. Исключите уже учтённые расходы и счета. Добавьте переводы и счета в разделе «Бюджет».')),t('Save budget','Сохранить бюджет'),()=>{
 const p=parsePlan();if(!p)return error(invalid());
 book[month]=p;save();location.hash='budget'
 })
}
const invalid=()=>t('Check amounts, dates and rate. Use non-negative amounts with up to two decimals.','Проверьте суммы, даты и курс. Укажите неотрицательные суммы с точностью до сотых.');
let transferIndex=null;
function readTransfer(){
 const code=$('#code').value,foreign=value('foreign'),fee=value('fee'),flat=value('flat'),due=$('#due').value,received=$('#status').value==='yes',actual=value('actual');
 const str=$('#manual').value.trim(),manual=Number(str.replace(',','.'));
 if(!foreign||(!received&&due<today)||fee===null||flat===null||fee>=10000||!due||!due.startsWith(month)||received&&(!actual||due>today)||str&&(!/^\d+([.,]\d{1,8})?$/.test(str)||manual<.0001||manual>10000000)||foreign/(manual||rate(code))>1e12)return null;
 const x={code,foreign,fee,flat,due,manual,actual:received?actual:0,received};
 return net(x,1/(manual||rate(code)))||received?x:null
}
function preview(){
 if(!$('#preview'))return;
 const rec=$('#status').value==='yes';
 $('#actual').parentNode.hidden=!rec;
 $('#due').min=rec||closed()?month+'-01':when(0);
 $('#due').max=rec&&current()?today:stamp(month,endDay(month));
 const x=readTransfer();
 $('#preview').textContent=x?(rec?t('Received · ','Получено · ')+money(x.actual):t('Expected net · ','Ожидается · ')+money(net(x,1/(x.manual||rate(x.code))))+' · '+fxLabel(x)):invalid();
}
function transfer(i){
 const p=book[month]||blank(),old=i==='new'?null:i===0?p:p.more[i-1],x=old||blank();
 transferIndex=i;
 modal(t('Transfer','Перевод'),(example()?tip(t('This starts a new personal plan without sample entries.','Откроется новый личный план без примеров.')):'')+pair(field('foreign',t('Source amount','Сумма перевода'),x.foreign),'<label>'+t('Currency','Валюта')+pick(x.code,'code',t('Currency','Валюта'))+'</label>')+
 pair(`<label>${t('Status','Статус')}<select id="status">${closed()?'':'<option value="no">'+t('Expected','Ожидается')+'</option>'}${month>today.slice(0,7)?'':'<option value="yes" '+(x.received?'selected':'')+'>'+t('Received','Получено')+'</option>'}</select></label>`,dateField('due',t('Transfer date','Дата перевода'),x.due||when(0)))+field('actual',t('Actual net credited (¥)','Зачислено после комиссий (¥)'),x.actual)+
 pair(field('fee',t('Fee (%)','Комиссия (%)'),x.fee),field('flat',t('Plus fixed fee (¥)','Плюс сбор (¥)'),x.flat))+
 `<label><span id="manualLabel">${t('Optional bank rate · 1 CNY in ','Курс банка (необязательно) · 1 CNY в ')}${x.code}</span><input id="manual" inputmode="decimal" maxlength="18" placeholder="${t('Automatic','Автоматически')}" value="${x.manual||x.locked||''}"></label><div id="preview"></div>`,t('Save','Сохранить'),()=>{
 const v=readTransfer();if(!v)return error(invalid()+t(' Fee must be below 100% and the net amount positive.',' Комиссия должна быть меньше 100%, сумма после комиссии — больше нуля.'));
 p.more??=[];
 if(i===0||i==='new'&&!p.foreign)Object.assign(p,v,{locked:0,last:null,asof:null});
 else if(i==='new')p.more.push(v);else p.more[i-1]=v;
 book[month]=p;save()
 },old?link('remove-transfer',t('Delete','Удалить')):'');preview()
}
let billIndex;
const categoryField=c=>`<label>${t('Category','Категория')}<select id="category">${cats.map((_,k)=>`<option value="${k}" ${k===c?'selected':''}>${cat(k)}</option>`).join('')}</select></label>`;
function bill(i){
 const p=book[month]||blank(),b=p.bills?.[i];billIndex=i;
 modal(t('Essential bill','Обязательный платёж'),(example()?tip(t('Saving replaces the example with your own plan.','После сохранения вместо примера появится ваш план.')):'')+`<label>${t('Description','Описание')}<input id="billNote" maxlength="55" required value="${esc(b?.note||'')}"></label>`+categoryField(b?.c??0)+pair(field('sum',t('Amount (¥)','Сумма (¥)'),b?.sum),dateField('day',t('Due date','Срок оплаты'),b?.date||when(0))),t('Save','Сохранить'),()=>{
 const sum=value('sum'),note=$('#billNote').value.trim();if(!sum||!note)return error(invalid());
 p.bills??=[];p.bills[b?i:p.bills.length]={note,sum,date:$('#day').value,c:+$('#category').value};book[month]=p;save()
 },b?link('remove-bill',t('Delete','Удалить'))+(current()?link('pay',t('Pay today','Оплачено сегодня')):''):'')
}
function confirmItem(k){
 const pay=k==='pay',p=book[month];
 modal(pay?t('Record this bill as paid today?','Отметить оплату сегодня?'):t('Delete entry?','Удалить запись?'),tip(t('This uses the saved amount.','Действие применяется к сохранённой сумме.')),pay?t('Record','Подтвердить'):t('Delete','Удалить'),()=>{
 if(k==='remove-transfer'){
 if(!transferIndex)Object.assign(p,{foreign:0,actual:0,fee:0,flat:0,manual:0,received:false,locked:0,due:null,last:null});
 else p.more.splice(transferIndex-1,1);
 }else{
 const b=p.bills.splice(billIndex,1)[0];
 if(pay)p.items.push({...b,id:newId(),date:today,essential:true})
 }
 save()
 })
}
function newId(){return Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-")}
function copyDemo(){
 modal(t('Try editing the sample?','Изменить пример?'),tip(t('Keep a copy of the sample in this browser to explore changes. For an empty plan, choose Start fresh.','Сохраните копию примера в браузере, чтобы менять её. Для пустого плана выберите «С нуля».')),t('Use sample','Скопировать'),()=>{
 const p=sample();p.items.forEach(x=>x.id=newId());book[month]=p;save()
 },link('plan',t('Start fresh','С нуля')))
}
