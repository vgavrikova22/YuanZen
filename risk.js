"use strict";
let scenario={drop:10,delay:0,extra:0},share=50,rounds=3;
const scenarios=()=>[[t('As planned','По плану'),0,0,0],[t('Rate drops','Курс упадёт'),10,0,0],[t('3 days late','Задержка 3 дня'),0,3,0],[t('Both + cost','Задержка, курс и трата'),10,7,30000],[t('Severe','Сильный стресс'),20,14,50000]];
const keyStatus=()=>[t('Goal covered','Цель достижима'),t('Savings gap','Не хватает до цели'),t('Bills at risk','Дефицит')];
const spanDay=d=>dayText(stamp(example()?demoMonth:month,d));
const chip=(label,k,on)=>`<button class="chip" data-act="${k}" aria-pressed="${on}">${label}</button>`;
function range(id,label,value,max,suffix='',min=0){
 return `<label class="slider"><span>${label}<b id="${id}Text">${value}${suffix}</b></span><input type="range" min="${min}" max="${max}" id="${id}" value="${value}"></label>`;
}
function timeline(a,z,base=z){
 const values=[a.cashNow,...[z,base].flatMap(o=>o.rows.map(r=>r.balance)),z.rows[0].balance+z.rows[0].bill-z.rows[0].income];
 const low=Math.min(0,...values),high=Math.max(100,...values);
 const y=v=>Math.round(143-128*(v-low)/(high-low));
 const x=i=>Math.round(6+688*i/a.n);
 const points=o=>[[x(0),y(o.rows[0].balance+o.rows[0].bill-o.rows[0].income)],...o.rows.map((r,i)=>[x(i+1),y(r.balance)])].map(r=>r.join(',')).join(' ');
 const grid=`<svg viewBox="0 0 700 155" class="curve" role="img" aria-label="${t('End of day balance before savings','Остаток к концу дня до накоплений')}"><rect x="0" width="700" y="${y(0)}" height="${143-y(0)}" fill="#fcf0ea"/><path d="M0 ${y(0)} H700" stroke="#adbbb4" stroke-dasharray="4 4"/><polyline points="${points(base)}" stroke="#96aea5" stroke-dasharray="7 6" fill="none" stroke-width="2.5"/><polyline points="${points(z)}" stroke="#0a6950" stroke-linejoin="round" fill="none" stroke-width="3.5"/>${z.rows.map((r,i)=>`<circle cx="${x(i+1)}" cy="${y(r.balance)}" r="4.3" fill="${r.balance<0?'#b44127':'#0a6950'}"><title>${spanDay(r.day)} · ${money(r.balance)}</title></circle>`).join('')}</svg>`;
 return card(t('Cash flow calendar','Календарь платежей'),tip(t('Before savings, optional spending and reserve use.','До накоплений, необязательных покупок и использования резерва.')+(base===z?'':t(' Dashed line shows your original plan.',' Пунктиром показан исходный план.')))+grid+
 `<div class="edges"><span>${spanDay(a.start)}</span><b>${t('Low','Минимум')} ${money(z.min)}</b><span>${spanDay(a.start+a.n-1)}</span></div><details><summary>${t('Daily balances','Остатки по дням')}</summary><div class="scroll"><table><thead><tr>${[t('Day','День'),t('In','Доход'),t('Bills + minimum','Счета и минимум'),t('Balance','Остаток')].map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${z.rows.map(r=>`<tr><td>${spanDay(r.day)}</td><td>${money(r.income)}</td><td>${money(r.bill)}</td><td>${money(r.balance)}</td></tr>`).join('')}</tbody></table></div></details>`+tip(t('One-off costs are subtracted before the first day. Transfers arrive before bills on the same day.','Разовые расходы вычитаются до начала расчёта. В день платежа перевод учитывается первым.')))
}
function mapView(a){
 const drops=[0,10,20,30,50],delays=[0,1,3,7,14],selected=project(a,scenario);
 return card(t('Stress map','Карта рисков'),tip(t('Rows show days late. Columns show the exchange rate drop. Select a cell to recalculate with your one-off cost.','Строки — дни задержки, столбцы — падение курса. Выберите ячейку для пересчёта с учётом разовой траты.'))+
 `<div class="heat"><span>${t('Days','Дни')}</span>${drops.map(v=>`<span>${v}%</span>`).join('')}${delays.map(delay=>`<span>+${delay}</span>`+drops.map(drop=>{
 const z=project(a,{...scenario,delay,drop}),l='+'+delay+t(' days',' дн.')+' · −'+drop+'% · '+keyStatus()[z.status]+' · '+money(z.free);
 return `<button aria-label="${l}" title="${l}" class="state${z.status}" aria-pressed="${scenario.drop===drop&&scenario.delay===delay}" data-act="cell-${drop}-${delay}">${['✓','~','!'][z.status]}</button>`
 }).join('')).join('')}</div><div class="keys">${keyStatus().map((v,i)=>`<span class="state${i}">${['✓','~','!'][i]} ${v}</span>`).join('')}</div><div class="selection">${t('Selected','Выбрано')} · −${scenario.drop}% · +${scenario.delay} ${t('days','дн.')}<br>${verdict(a,selected)}</div>`)
}
function boundaries(a,b){
 const pct=tolerance(a,'drop'),delay=tolerance(a,'delay');
 const critical=a.active.map(x=>{
 const prices=thresholds(a,x);
 return `<h3>${x.code} · ${dayText(x.due)} · ${num(x.foreign/100,2)}</h3>`+(prices?line(t('Savings threshold','Для цели'),fxText(prices[1]))+line(t('Essentials threshold','Для обязательных трат'),fxText(prices[0])):tip(t('A shortfall occurs before this transfer. No rate can fix it.','Дефицит возникает до перевода. Курс его не устранит.')))
 }).join('');
 const ratio=b.free>0&&a.active.length?num(totalOf(a.active,x=>x.foreign*x.unit*(1-x.fee/10000))/b.free,0,2)+'×':'—';
 return card(t('Your limits','Пределы бюджета'),line(t('Maximum FX decline','Допустимое падение курса'),pct===null?'—':num(pct,0,2)+'%')+line(t('Maximum delay, days','Допустимая задержка, дней'),delay===null?'—':delay===a.n?t('Beyond month','За пределами месяца'):delay)+line(t('Affordable purchase today','На покупку сегодня'),money(Math.max(0,b.room)))+line(t('Budget sensitivity','Чувствительность бюджета'),ratio)+tip(t('Each limit changes one factor in your original plan. Both bills and savings must be covered. Sensitivity measures the percentage of free money lost per 1% FX decline near the current rate.','Каждый предел рассчитан отдельно для исходного плана с сохранением цели. Чувствительность показывает, на сколько процентов сократится свободная сумма при небольшом снижении курса на 1%.'))+
 (critical?`<details><summary>${t('Critical rates · CNY per unit','Критические курсы · CNY за единицу')}</summary>${critical}${tip(t('Each rate holds other transfers constant. Zero means no transfer is needed.','Курс каждого перевода рассчитан при неизменных остальных. Ноль означает, что перевод не нужен.'))}</details>`:''))
}
function comparison(a,b,z){
 const a0=Math.max(1,Math.abs(b.free),Math.abs(z.free));
 return `<section class="card panel outcome"><div class="row"><h2>${t('After bills and savings','После платежей и накоплений')}</h2><span class="state${z.status}">${keyStatus()[z.status]}</span></div>${[[t('Plan','План'),b],[t('Scenario','Сценарий'),z]].map(([name,v])=>`<div class="barline"><span>${name}</span><div><i style="width:${Math.abs(v.free)*100/a0}%;background:${v.free<0?'#b34c31':v===b?'#aac9b5':'#10684d'}"></i></div><b>${money(v.free)}</b></div>`).join('')}
 <p class="result">${verdict(a,z)}</p>
 ${metrics([t('Exchange loss','Потери на курсе'),money(z.loss)],[t('Beyond this month','За пределами месяца'),money(z.late)],[t('Daily limit','Лимит на день'),money(z.daily,true)],[t('Minimum funding needed','Минимум для счетов и цели'),money(z.topup)])}
 ${tip(z.topup>a.reserve?t('Additional funds beyond your reserve','Сверх имеющегося резерва')+' · '+money(z.topup-a.reserve):t('Before using your reserve','До использования резерва'))} </section>`
}
let allowBridge=true,goalPct=100;
function nextStep(a,b,z){
 const m=intervention(a,scenario),cut=Math.max(0,b.daily-z.daily);
 if(!z.topup)return '<p class="result">'+(cut?t('Without using reserves, reduce optional spending by ','Без использования резерва уменьшите дневной лимит на ')+money(cut,true)+t(' per day to stay on track.',' для сохранения цели.'):t('You can keep your planned daily limit.','Дневной лимит можно оставить прежним.'))+'</p>';
 const timing=m.temporary&&m.outside===0;
 return '<p class="result">'+(m.outside?t('Even with your reserve you need another ','Даже с резервом для сохранения цели не хватает ')+money(m.outside)+'. ':
 (m.permanent?t('Use ','На весь месяц из резерва понадобится ')+money(m.permanent)+t(' from your reserve. ','. '):'')+
 (timing?t('Borrow ','Временно возьмите ')+money(m.temporary)+t(' from the reserve and return it by month-end.',' из резерва и верните к концу месяца.'):''))
 +(m.lowerGoal!==null?' '+t('Without using reserves, you can save ','Без резерва можно отложить ')+money(m.lowerGoal)+'.':'')+'</p>'+
 tip(t('Minimum funding assumes no optional spending.','Минимальная сумма рассчитана без необязательных покупок.'));
}
function howLong(a,b){
 const levels=[b.daily,Math.floor(b.daily*.75),0].filter((n,i,l)=>l.indexOf(n)===i);
 return tip(t('Full days covered if no more transfers arrive. Includes the selected one-off cost and essentials, before savings.','На сколько полных дней хватит денег без новых переводов. Учтены разовая трата и обязательные расходы, без цели накоплений.'))+
 levels.map(v=>{
 const days=runway(a,v,0,scenario.extra),withReserve=runway(a,v,a.reserve,scenario.extra);
 return `<div class="coverage"><div class="row"><span>${v?money(v,true)+t(' extra per day',' сверх минимума в день'):t('Essentials only','Только обязательные расходы')}</span><b>${days} / ${a.n}</b></div>
 <div class="track"><i style="width:${100*withReserve/a.n}%"></i><i style="width:${100*days/a.n}%"></i></div>
 ${a.reserve?'<small>'+t('Including reserve','С резервом')+' · '+withReserve+' / '+a.n+'</small>':''}</div>`;
 }).join('')+tip(a.reserve?t('Dark green shows days covered by cash. Light green adds the reserve. The count stops at month-end.','Тёмным показаны дни без резерва, светлым — дополнительные дни с резервом. Расчёт до конца месяца.'):t('The count stops at month-end.','Расчёт до конца месяца.'));
}
function curveView(a){
 const goal=roundFen(a.goal*goalPct/100),rows=frontier(a,scenario,goal),max=Math.max(1,...rows.map(v=>v.daily));
 return tip(t('Extra spending per day with the selected delay and one-off cost, without using reserves.','Доступно в день сверх минимума с выбранной задержкой и разовой тратой, без резерва.'))+
 line(t('Savings in this comparison','Накопления в сравнении'),money(goal))+
 rows.map(v=>`<div class="frontRow ${v.drop===scenario.drop?'chosen':''}"><span>${v.drop?'−':''}${v.drop}%</span><div class="track"><i style="width:${100*v.daily/max}%"></i></div><b>${v.topup?t('Gap ','Не хватает ')+money(v.topup):money(v.daily,true)}</b></div>`).join('');
}
function decisions(a){
 const z=trade(a,scenario,share,allowBridge);
 return metrics([t('Spend less this month','Сокращение трат'),money(z.cut)],[t('Reserve spent','Расход резерва'),money(z.draw)],[t('Reserve left at month-end','Резерв в конце месяца'),money(z.left)],[t('New daily limit','Новый лимит на день'),money(z.daily,true)])+
 (z.bridge?line(t('Return to reserve by month-end','Вернуть в резерв до конца месяца'),money(z.bridge)):'')+
 tip(verdict(a,z))+(z.topup?line(t('Still needed for bills and goal','Ещё нужно для счетов и цели'),money(z.topup)):'');
}
function comparisonTable(a){
 const choices=[0,50,100].map(s=>{
 const v=trade(a,scenario,s,allowBridge);
 return `<tr><td>${s}%</td><td>${money(v.cut)}</td><td>${money(v.draw)}</td><td>${money(v.bridge)}</td><td>${money(v.topup)}</td><td>${money(v.daily,true)}</td></tr>`;
 }).join('');
 return `<div class="scroll" tabindex="0"><table><thead><tr>${[t('Share','Доля'),t('Cut','Сократить'),t('Spent','Из резерва'),t('Temporary','Временно'),t('Gap','Не хватает'),t('Daily','В день')].map(l=>'<th>'+l+'</th>').join('')}</tr></thead><tbody>${choices}</tbody></table></div>`;
}
function repeated(a){
 const z=trade(a,scenario,share,allowBridge),before=project(a);
 const cumul=rounds*z.impact,draw=Math.min(a.reserve,rounds*z.draw);
 return tip(t('If the same monthly loss repeats without replenishment or catch-up transfers. Temporary advances are returned each month.','Если каждый месяц терять столько же без пополнения резерва и поступления задержанных денег. Временные займы возвращаются ежемесячно.'))+
 line(t('Total impact','Суммарные потери'),money(cumul))+line(t('Reserve left','Остаток резерва'),money(a.reserve-draw))+
 line(t('Loss beyond cuts and reserve','Потери сверх экономии и резерва'),money(Math.max(0,cumul-draw-Math.max(0,before.free)*rounds)));
}
function paintChoices(a){
 const z=trade(a,scenario,share,false);
 $('#adjust').hidden=!z.impact||!a.reserve;
 $('#bridgeOpt').hidden=!(a.reserve&&z.need&&z.balance>=0);
 $('#decisions').innerHTML=decisions(a);
 $('#compare').hidden=!z.impact||!a.reserve;
 $('#variants').innerHTML=comparisonTable(a);
 $('#repeat').hidden=!z.impact;
 $('#repeated').innerHTML=repeated(a);
}
function optionsPanel(a){
 return card(t('What can I change?','Что можно изменить?'),
 '<div id="advice"></div>'+
 `<div id="adjust">${range('share',t('Share to cover from reserve','Какую долю потерь покрыть из резерва'),share,100,'%')}
 <div class="chips">${[0,50,100].map((v,i)=>chip([t('Cut spending','Экономить'),t('Split equally','Поровну'),t('Use reserve','Использовать резерв')][i],'share-'+v,share===v)).join('')}</div></div>
 <label id="bridgeOpt"><input type="checkbox" id="bridge" ${allowBridge?'checked':''}>${t('Use the reserve temporarily until the transfer arrives','Временно использовать резерв до перевода')}</label>
 <div id="decisions" aria-live="polite"></div>${tip(t('Simulation only. Your saved budget stays the same.','Ваш сохранённый бюджет не изменится.'))}
 <details id="compare"><summary>${t('Compare three options','Сравнить три варианта')}</summary><div id="variants"></div></details>
 <details id="repeat"><summary>${t('What if it happens again?','Если потери повторятся')}</summary>${range('rounds',t('Months','Месяцы'),rounds,12,'',1)}<div id="repeated"></div></details>
 <details><summary>${t('How long can I last without transfers?','На сколько дней хватит денег без переводов?')}</summary><div id="survival"></div></details>`)
}
let riskView='choices';
function scenarioIndex(){
 return scenarios().findIndex(([,d,l,e])=>d===scenario.drop&&l===scenario.delay&&e===scenario.extra)
}
function lab(){
 const a=data(),b=project(a);
 if(!a.n)return card(t('Month closed','Месяц завершён'),tip(t('Choose a current or future month.','Выберите текущий или будущий месяц.')));
 if(!example()&&!book[month])return card(t('Start with your budget','Начните с бюджета'),action('plan',t('Set up budget','Создать бюджет'),'primary'));
 return warning(a)+`<div class="twins"><section class="card panel knobs"><div class="row"><h2>${t('What if…','Что, если…')}</h2>${link('scenario-reset',t('Reset','Сбросить'))}</div>
 <div class="chips" id="presets"></div><label class="mobileScenario">${t('Scenario','Сценарий')}<select id="mobileScenario"><option value="-1" disabled>${t('Custom','Свой вариант')}</option>${scenarios().map(([n],i)=>'<option value="'+i+'">'+n+'</option>').join('')}</select></label>${range('drop',t('Exchange rate falls by','Падение курса'),scenario.drop,100,'%')}${range('delay',t('Transfer delay · days','Задержка · дней'),scenario.delay,31)}
 <label class="price">${t('One-off cost today (¥)','Разовая трата сегодня (¥)')}<input id="extra" inputmode="decimal" maxlength="14" value="${scenario.extra/100}"></label>
 <small id="costError"></small>${'<div id="dynamicNote"></div>'}</section><div id="output" aria-live="polite"></div></div>
 <div id="riskViews" aria-label="${t('Explore your results','Подробнее о расчётах')}">${[['choices',t('My options','Что делать')],['limits',t('Stress map','Карта рисков')],['calendar',t('Calendar','Календарь')],['history',t('History','История')]].map(([k,l])=>chip(l,'view-'+k,k===riskView)).join('')}</div>
 <div data-view="limits" ${riskView==='limits'?'':'hidden'} class="twins"><div class="stack"><div id="gridmap"></div>
 ${card(t('Daily limit by rate drop','Лимит при падении курса'),(a.goal?range('goalPct',t('Keep this share of the goal','Сохранить от цели'),goalPct,100,'%'):'')+'<div id="frontier"></div>')}</div>${boundaries(a,b)}</div>
 <div data-view="calendar" ${riskView==='calendar'?'':'hidden'} id="timeline"></div>
 <div data-view="choices" ${riskView==='choices'?'':'hidden'}>
 ${optionsPanel(a)}
 </div><div data-view="history" ${riskView==='history'?'':'hidden'}>${historyPanel()}</div>`
}
function paintLab(){
 if(!$('#output'))return;
 const a=data(),z=project(a,scenario),b=project(a);
 $('#mobileScenario').value=String(scenarioIndex());
 $('#presets').innerHTML=scenarios().map(([n,d,l,e],i)=>chip(n,'preset-'+i,d===scenario.drop&&l===scenario.delay&&e===scenario.extra)).join('');
 const d=project(a,{drop:scenario.drop});
 $('#dynamicNote').innerHTML=tip(!a.active.length?t('No dated transfers. Only a one-off cost can change your plan.','Нет ожидаемых переводов с датой. На план повлияет только разовая трата.'):!scenario.drop?verdict(a,z):b.free>0&&d.free>=0?t('Impact of the rate drop on your free budget · ','Из-за курса свободный бюджет уменьшится на ')+num(100*d.loss/b.free,0,2)+'%.':t('FX loss only · ','Только потери на курсе · ')+money(d.loss));
 $('#output').innerHTML=comparison(a,b,z);$('#gridmap').innerHTML=mapView(a);
 const expanded=$('#timeline details')?.open;
 $('#timeline').innerHTML=timeline(a,z,b);
 if(expanded)$('#timeline details').open=true;
 $('#advice').innerHTML=nextStep(a,b,z);
 $('#survival').innerHTML=howLong(a,b);
 $('#frontier').innerHTML=curveView(a);
 paintChoices(a);
}
document.addEventListener('input',e=>{
 const id=e.target.id,v=e.target.value;
 if(id==='bridge'){allowBridge=e.target.checked;paintChoices(data());return}
 if(id==='goalPct'){goalPct=+v;$('#goalPctText').textContent=v+'%';$('#frontier').innerHTML=curveView(data());return}
 if(id==='extra'){
 const amount=cash(v||'0');$('#costError').textContent=amount===null?t('Invalid cost. Showing the previous result.','Неверная сумма. Показан предыдущий расчёт.'):'';
 if(amount===null)return;
 scenario.extra=amount;
 }else if(['drop','delay','rounds','share'].includes(id)){
 $('#'+id+'Text').textContent=v+(['drop','share'].includes(id)?'%':'');
 if(id==='rounds'||id==='share'){
 if(id==='rounds')rounds=+v;else share=+v;
 document.querySelectorAll('#adjust .chip').forEach(el=>el.setAttribute('aria-pressed',el.dataset.act==='share-'+share));
 paintChoices(data());return
 }
 scenario[id]=+v
 }else return;
 paintLab();
})

