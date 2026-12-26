"use strict";
const current=()=>month===today.slice(0,7), closed=()=>month<today.slice(0,7);
const firstDay=()=>current()?+today.slice(-2):1;
const when=offset=>stamp(month,Math.min(endDay(month),firstDay()+offset));
const dayText=d=>date(d,{day:'numeric',month:'short'});
const data=()=>example()?model(plan(),demoMonth,demoDate,rate):model(plan(),month,today,rate);
const line=(key,v)=>`<div class="key">${key}<b>${v}</b></div>`;
const tag=(name,value)=>`<div><span>${name}</span><b>${value}</b></div>`;
const metrics=(...rows)=>`<div class="numbers">${rows.map(r=>tag(...r)).join('')}</div>`;
const titleRow=(label,btn)=>`<div class="row"><h2>${label}</h2>${btn}</div>`;
const card=(label,body,btn='')=>`<section class="card panel">${titleRow(label,btn)}${body}</section>`;
const tip=msg=>`<p class="hint">${msg}</p>`;
const link=(k,name)=>action(k,name,'link');
const dateField=(id,label,day,min=month+'-01',max=stamp(month,endDay(month)))=>`<label>${label}<input type="date" required id="${id}" min="${min}" max="${max}" value="${day}"></label>`;
const pair=(a,b)=>'<div class="pair">'+a+b+'</div>';
function sample(m=month,start=firstDay()){
 const when=offset=>stamp(m,Math.min(endDay(m),start+offset));
 const p={...blank(),fixed:315000,foreign:60000,manual:.15,goal:100000,reserve:80000,due:when(2),floor:3000};
 p.items=[[0,600],[1,280],[2,120],[3,80],[4,70]].map(([c,v],i)=>({c,sum:v*100,note:[t('Housing deposit','Залог за жильё'),t('Groceries','Продукты'),t('Metro pass','Проездной'),t('Mobile plan','Мобильная связь'),t('Cinema','Кино')][i],date:stamp(m,Math.max(1,start-4+i)),id:i,essential:i!==4}));
 p.bills=[{date:when(3),sum:210000,note:t('Rent','Аренда'),c:0},{date:when(31),sum:190000-(endDay(m)-start+1)*p.floor,note:t('Tuition instalment','Взнос за обучение'),c:5}];
 return p;
}
function summary(){
 const a=data(),z=project(a);
 return `<section class="hero"><div class="heroCopy"><div>${closed()?t('Closing balance','Остаток при закрытии'):current()?t('Cash on hand','Деньги на руках'):t('Opening funds','На начало месяца')}</div><strong class="${Math.abs(a.cashNow)>9999999?'compact':''}">${money(a.cashNow,true)}</strong><div class="per">${closed()?t('Month closed','Месяц завершён'):t('Daily limit · ','Лимит на день · ')+money(z.daily,true)+((plan().floor||0)?t(' after essentials',' после базовых трат'):'')}</div>${action('plan',book[month]?t('Edit budget','Изменить бюджет'):t('Set up budget','Создать бюджет'),'outline','pencil')}</div><div class="stats">${[['wallet',t('Expected net','Ожидается'),a.fx],['coins',t('Spent','Потрачено'),a.spent],['target',t('Savings goal','Цель накоплений'),a.goal]].map(([i,k,v])=>'<div>'+ico(i,26)+tag(k,money(v))+'</div>').join('')}</div></section>`
}
const warning=a=>a.missing?`<a href="#budget" class="notice">${t('Unconfirmed or overdue transfers excluded. Check dates in Budget.','Переводы без даты или с прошедшим сроком исключены. Проверьте даты в бюджете.')}</a>`:'';
function verdict(a,z){
 if(!a.n)return t('This month is closed.','Месяц завершён.');
 if(z.need)return t('First shortfall on ','Первый дефицит ')+dayText(stamp(a.m,z.first))+t('. To cover essentials you need ','. Для обязательных трат нужно ещё ')+money(z.need)+'.';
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
 return warning(a)+`<section class="pulse"><div><h2>${ico('shield-check',23)}${b.status?verdict(a,b):changeText(a,b,z)}</h2><p>${t('Free after bills and savings','Свободно после платежей и накоплений')} <b>${money(b.free)}</b> · ${t('At −10%','При −10%')} <b>${money(z.free)}</b></p></div>${action('risk',t('Test my budget','Проверить бюджет'),'primary','chevron-right')}</section>`
}
function budget(){
 const p=plan(),a=data(),z=project(a),e=totalOf(p.items.filter(i=>i.essential??(i.c<4)),i=>i.sum);
 const list=a.all.map(x=>`<button class="event" data-act="transfer-${x.i}"><span>${flag(x.code)} ${num(x.foreign/100,2)} ${x.code}</span><b>${money(x.received?x.actual:net(x,x.unit))}</b><small>${x.received?t('Received','Зачислено'):t('Expected','Ожидается')} · ${x.due?dayText(x.due):t('Set date','Укажите дату')}${x.received?'':' · '+(x.manual?t('Manual','Вручную'):t('Reference','Справочный'))+' · 1 '+x.code+' = ¥'+fxText(x.unit)}</small><small>${t('Edit','Изменить')} ›</small></button>`).join('');
 const bills=(p.bills||[]).map((b,i)=>({b,i})).sort((u,v)=>u.b.date.localeCompare(v.b.date)).map(({b,i})=>`<button class="event" data-act="bill-${i}"><span>${esc(b.note)}</span><b>${money(b.sum)}</b><small>${dayText(b.date)} ${!example()&&b.date<today?t('· overdue','· просрочено'):''}</small><small>${t('Edit / pay','Изменить / оплатить')} ›</small></button>`).join('');
 return warning(a)+`<div class="twins">${card(t('Monthly plan','План на месяц'),
 line(t('Opening funds','Начальная сумма'),money(p.fixed))+line(t('Received','Зачислено'),money(a.cashNow-p.fixed+a.spent))+line(t('Spent · essential / other','Расходы · обязательные / прочие'),money(e)+' / '+money(a.spent-e))+line(t('Cash balance','На руках'),money(a.cashNow))+line(t('Future transfers','Будущие переводы'),money(a.fx))+line(t('Bills & daily minimum','Платежи и ежедневный минимум'),money(totalOf(a.bills,x=>x)))+line(t('Monthly savings goal','Цель на месяц'),money(p.goal))+line(t('Projected free budget','Свободный остаток по плану'),money(z.free))+line(t('Separate reserve','Отдельный резерв'),money(a.reserve))+tip(verdict(a,z)),closed()?link('plan',t('Edit','Изменить')):link('risk',t('Risk Lab','Проверить риски')))}
 <div class="stack">${card(t('Transfers','Переводы'),list+tip(t('When a transfer arrives, open it and choose Received.','Когда перевод придёт, откройте его и выберите «Получен».')),link('transfer-new',t('+ Add','+ Добавить')))}
 ${card(t('Unpaid bills','Неоплаченные счета'),bills+line(t('Minimum per day','Минимум в день'),money(p.floor||0))+tip(t('Paid bills move to expenses automatically.','После оплаты счёт появится в расходах.')),closed()?'':link('bill-new',t('+ Add','+ Добавить')))}</div></div>${a.n?'<details class="fold"><summary>'+ico('calendar-days')+t('Daily cash flow calendar','Календарь платежей по дням')+ico('chevron-down')+'</summary>'+timeline(a,z)+'</details>':''}<div class="grid lower">${expenses(true)}${breakdown()}</div>`;
}
function parsePlan(){
 const obj={...(book[month]||blank())};
 for(const k of ['fixed','goal','reserve','floor']){obj[k]=value(k);if(obj[k]===null)return null}
 const transfer=readTransfer(true);
 if(!transfer)return null;
 return Object.assign(obj,transfer,{locked:0,last:null,asof:null});
}
function setup(){
 const p=book[month]||blank();
 const opening=field('fixed',book[month]?t('Starting balance (¥)','Юани на начало месяца (¥)'):t('Money in yuan (¥)','Сколько у вас юаней (¥)'),p.fixed);
 const note=book[month]?t('Before expenses, excluding transfers and your reserve.','До расходов, без переводов и резерва.'):t('Leave the transfer blank if you only have yuan.','Если деньги только в юанях, оставьте перевод пустым.');
 const extra=`<details class="options" ${p.reserve||p.floor?'open':''}><summary>${t('Reserve & daily essentials','Резерв и ежедневные расходы')}</summary>${pair(field('reserve',t('Separate reserve (¥)','Отдельный резерв (¥)'),p.reserve),field('floor',t('Daily minimum (¥)','Минимум в день (¥)'),p.floor))}${tip(t('Set aside this amount each day. Exclude bills and expenses already recorded.','Эта сумма на каждый день. Не включайте счета и уже записанные траты.'))}</details>`;
 modal(t('Monthly budget','Бюджет на месяц'),`<div class="budgetForm">${opening}<small>${note}</small>${transferFields(p,true)}${field('goal',t('Savings goal (¥)','Цель накоплений (¥)'),p.goal)}${extra}${previewBox()}</div>`,t('Save budget','Сохранить бюджет'),()=>{
 const p=parsePlan();if(!p)return error(issue(true));
 book[month]=p;save();location.hash='budget'
 });preview()
}
const invalid=()=>t('Enter non-negative amounts with up to two decimals.','Введите суммы от нуля, не более двух знаков после запятой.');
let transferIndex=null;
const previewBox=()=>'<div id="preview" role="status" aria-live="polite"></div>';
function transferFields(x,combined){
 const code=x.foreign?x.code:(ru?'RUB':'USD');
 const amountLabel=t('Transfer amount','Сумма перевода');
 const currency='<label>'+t('Currency','Валюта')+pick(code,'code',t('Currency','Валюта'))+'</label>';
 const status=`<label>${t('Status','Статус')}<select id="status">${closed()?'':'<option value="no">'+t('Expected','Ожидаю')+'</option>'}${month>today.slice(0,7)?'':'<option value="yes" '+(x.received?'selected':'')+'>'+t('Received','Получен')+'</option>'}</select></label>`;
 const bank=`<label><span id="manualLabel">${t('Bank rate · 1 ¥ in ','Курс банка · 1 ¥ в ')}${code}</span><input id="manual" inputmode="decimal" maxlength="18" placeholder="${t('Automatic','Автоматически')}" value="${x.manual||x.locked?(x.manual||x.locked).toFixed(8).replace(/\.?0+$/,'').replace('.',ru?',':'.'):''}"></label>`;
 return `<div class="transferFields">${pair(field('foreign',amountLabel,x.foreign),currency)}
 ${pair(field('fee',t('Commission (%)','Комиссия (%)'),x.fee),bank)}
 <div class="transferMore">${pair(status,dateField('due',t('Transfer date','Дата перевода'),x.due||(x.foreign?'':when(0))))}
 ${field('actual',t('Yuan actually received after fees (¥)','Фактически получено после комиссий (¥)'),x.actual)}
 <details class="options" ${x.flat?'open':''}><summary>${t('Fixed fee in yuan','Дополнительная комиссия в юанях')}</summary>${field('flat',t('Fixed fee (¥)','Фиксированная сумма (¥)'),x.flat)}</details></div>
 ${combined&&x.more?.length?'<small>'+t('Additional transfers are managed in Budget.','Остальные переводы редактируются в разделе «Бюджет».')+'</small>':''}</div>`
}
function issue(combined){
 const amt=value('foreign');
 if(amt===null)return invalid();
 if(!amt&&combined&&book[month]?.foreign)return t('To remove a saved transfer, open it in Budget and choose Delete.','Чтобы удалить сохранённый перевод, откройте его в бюджете и нажмите «Удалить».');
 if(!amt&&(!combined||$('#manual').value.trim()||value('fee')||value('flat')))return t('Enter the transfer amount first.','Укажите сумму перевода.');
 if(value('fee')>=10000)return t('Commission must be less than 100%.','Комиссия должна быть меньше 100%.');
 if(amt&&$('#status').value==='yes'&&!value('actual'))return t('Enter the net yuan you received.','Укажите, сколько юаней зачислено.');
 if(amt&&!$('#due').value)return t('Choose a transfer date.','Выберите дату перевода.');
 if(amt&&!readTransfer(combined))return t('Check the date, fees and rate. The net transfer must be positive.','Проверьте дату, комиссии и курс. После комиссии должна остаться положительная сумма.');
 return invalid()
}
function readTransfer(optional=false){
 const code=$('#code').value,foreign=value('foreign'),fee=value('fee'),flat=value('flat'),due=$('#due').value,received=$('#status').value==='yes',actual=value('actual');
 const str=$('#manual').value.trim(),manual=Number(str.replace(',','.'));
 if(optional&&foreign===0&&!book[month]?.foreign&&!str&&fee===0&&flat===0)return {foreign:0,fee:0,flat:0,manual:0,code,actual:0,received:false,due:null};
 if(!foreign||(!received&&due<today)||fee===null||flat===null||fee>=10000||!due||!due.startsWith(month)||received&&(!actual||due>today)||str&&(!/^\d+([.,]\d{1,8})?$/.test(str)||manual<.0001||manual>10000000)||foreign/(manual||rate(code))>1e12)return null;
 const entry=book[month],old=optional||transferIndex===0?entry:entry?.more?.[transferIndex-1];
 const same=old?.code===code&&old.foreign===foreign,confirmed=same&&old.received&&received&&old.due===due;
 const quote=rates[code],known=same&&old.reference;
 const x={code,foreign,fee,flat,due,manual,actual:received?actual:0,received,
  reference:known||(!received?quote.rate:null),referenceDate:known?old.referenceDate:!received?quote.date:null,
  receiptRate:received?(confirmed?old.receiptRate||null:quote.rate):null,
  receiptDate:received?(confirmed?old.receiptDate||null:quote.date):null};
 return net(x,1/(manual||rate(code)))||received?x:null
}
function preview(){
 if(!$('#preview'))return;
 const rec=$('#status').value==='yes',combined=!!$('#fixed'),empty=combined&&!value('foreign')&&!book[month]?.foreign;
 $('.transferMore').hidden=empty;
 $('#actual').parentNode.hidden=!rec;
 $('#due').disabled=empty;
 $('#due').min=rec||closed()?month+'-01':when(0);
 $('#due').max=rec&&current()?today:stamp(month,endDay(month));
 const x=combined?parsePlan():readTransfer();
 const out=$('#preview');
 if(!x){out.textContent=issue(combined);return}
 const after=x.received?x.actual:net(x,1/(x.manual||rate(x.code)));
 out.innerHTML=x.foreign?line(rec?t('Received','Зачислено'):t('Net transfer','Перевод после комиссии'),money(after,true)):'';
 if(combined){
 const a=model(x,month,today,rate),z=project(a);
 out.innerHTML+=line(t('Cash balance','На руках'),money(a.cashNow))+line(t('Left after bills and savings','После платежей и накоплений'),money(z.free));
 if(z.need)out.innerHTML+='<small>'+verdict(a,z)+'</small>';
 }
 if(x.foreign&&!rec)out.innerHTML+='<small>'+fxLabel(x)+'</small>'
}
function transfer(i){
 const p=book[month]||blank(),old=i==='new'?null:i===0?p:p.more[i-1],x=old||blank();
 transferIndex=i;
 modal(t('Transfer','Перевод'),(example()?tip(t('This starts a new personal plan without sample entries.','Откроется новый личный план без примеров.')):'')+transferFields(x,false)+previewBox(),t('Save','Сохранить'),()=>{
 const v=readTransfer();if(!v)return error(issue(false));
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
 modal(t('Try editing the sample?','Изменить пример?'),tip(t('Copy the sample to your current month. Payment dates and daily limits adapt to the remaining days. For an empty plan, choose Start fresh.','Даты платежей и дневной лимит в копии пересчитаются на оставшиеся дни текущего месяца. Для пустого плана выберите «С нуля».')),t('Use sample','Скопировать'),()=>{
 const p=sample();p.items.forEach(x=>x.id=newId());book[month]=p;save()
 },link('plan',t('Start fresh','С нуля')))
}
