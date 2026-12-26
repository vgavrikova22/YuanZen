"use strict";
let scenario={drop:10,delay:0,extra:0},share=50,rounds=3;
const scenarios=()=>[[t('As planned','По плану'),0,0,0],[t('Rate drops','Курс упадёт'),10,0,0],[t('Late transfer','Перевод задержат'),0,7,0],[t('Both + cost','Задержка, курс и трата'),10,7,30000],[t('Severe','Худший сценарий'),20,14,50000]];
const keyStatus=()=>[t('Goal covered','Цель достижима'),t('Savings gap','Не хватает до цели'),t('Bills at risk','Дефицит')];
const spanDay=d=>dayText(stamp(month,d));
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
 return card(t('Cash flow calendar','Календарь платежей'),tip(t('End of day before savings and optional spending.','Остаток к концу дня до накоплений и необязательных покупок.')+(base===z?'':t(' Dashed line shows your original plan.',' Пунктиром показан исходный план.')))+grid+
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
 (critical?`<details open><summary>${t('Critical rates · CNY per unit','Критические курсы · CNY за единицу')}</summary>${critical}${tip(t('Each rate holds other transfers constant. Zero means no transfer is needed.','Курс каждого перевода рассчитан при неизменных остальных. Ноль означает, что перевод не нужен.'))}</details>`:''))
}
function comparison(a,b,z){
 const a0=Math.max(1,Math.abs(b.free),Math.abs(z.free));
 return `<section class="card panel outcome"><div class="row"><h2>${t('Left this month','До конца месяца')}</h2><span class="state${z.status}">${keyStatus()[z.status]}</span></div>${[[t('Plan','План'),b],[t('Scenario','Сценарий'),z]].map(([name,v])=>`<div class="barline"><span>${name}</span><div><i style="width:${Math.abs(v.free)*100/a0}%;background:${v.free<0?'#b34c31':v===b?'#aac9b5':'#10684d'}"></i></div><b>${money(v.free)}</b></div>`).join('')}
 <p class="result">${verdict(a,z)}</p>
 ${metrics([t('Exchange loss','Потери на курсе'),money(z.loss)],[t('Arrives next month','Придёт позже'),money(z.late)],[t('Daily limit','Лимит на день'),money(z.daily,true)],[t('Needed to keep savings goal','Нужно для сохранения цели'),money(z.topup)])}
 ${tip(t('Additional funds beyond your reserve','Сверх имеющегося резерва')+' · '+money(Math.max(0,z.topup-a.reserve)))} </section>`
}
function decisions(a){
 const z=trade(a,scenario,share),before=project(a);
 const choices=[0,50,100].map((s,i)=>{
 const v=trade(a,scenario,s);
 return `<tr><td>${[t('Protect savings','Сберечь резерв'),t('Split equally','Поровну'),t('Keep spending','Сохранить траты')][i]}</td><td>${money(v.cut)}</td><td>${money(v.draw)}</td><td>${money(v.left)}</td><td>${money(v.daily,true)}</td></tr>`
 }).join('');
 const cumul=rounds*z.impact,draw=Math.min(a.reserve,rounds*Math.round(z.impact*share/100));
 return `<div class="chips">${[0,50,100].map((v,i)=>chip([t('Cut expenses','Сократить траты'),t('Split equally','Поровну'),t('Use reserve','Взять из резерва')][i],'share-'+v,share===v)).join('')}</div>`+
 metrics([t('Cut spending','Сократить траты'),money(z.cut)],[t('Draw from reserve','Взять из резерва'),money(z.draw)],[t('Reserve left','Остаток резерва'),money(z.left)],[t('Daily limit','Лимит на день'),money(z.daily,true)])+
 tip(verdict(a,z))+(z.need?tip(t('A further ','Дополнительно нужно ')+money(z.need)+t(' is needed for essentials. Remaining reserve can cover ',' для обязательных трат. Из оставшегося резерва можно покрыть ')+money(Math.min(z.left,z.need))+'.'):tip(t('A delay within this month can change the daily limit even if the total is unchanged.','Задержка в пределах месяца может изменить дневной лимит даже при неизменной итоговой сумме.')))+
 `<div class="scroll"><table><thead><tr>${[t('Choice','Выбор'),t('Cut','Сократить'),t('Use','Взять'),t('Left','Остаток'),t('Daily','В день')].map(l=>'<th>'+l+'</th>').join('')}</tr></thead><tbody>${choices}</tbody></table></div>`+
 `<h3>${t('Repeated shocks','Повторные потери')}</h3>`+
 tip(t('If the same net loss recurs each month without replenishment or catch-up transfers,','Если каждый месяц терять столько же без пополнения резерва и возврата задержанных денег,')+' '+t('total loss is ','общие потери составят ')+money(cumul)+t(' and the remaining reserve is ',' и в резерве останется ')+money(a.reserve-draw)+'.')+
 line(t('Uncovered after cuts and reserve','Не покрыто экономией и резервом'),money(Math.max(0,cumul-draw-Math.max(0,before.free)*rounds)))
}
let riskView='choices';
function scenarioIndex(){
 return scenarios().findIndex(([,d,l,e])=>d===scenario.drop&&l===scenario.delay&&e===scenario.extra)
}
function lab(){
 const a=data(),b=project(a);
 if(!a.n)return card(t('Month closed','Месяц завершён'),tip(t('Choose a current or future month.','Выберите текущий или будущий месяц.')));
 if(!example()&&!book[month])return card(t('Start with your budget','Начните с бюджета'),action('plan',t('Set up budget','Создать бюджет'),'primary'));
 return warning(a)+`<div class="twins"><section class="card panel knobs"><div class="row"><h2>${t('What if…','Что, если…')}</h2>${link('preset-0',t('Reset','Сбросить'))}</div>
 <div class="chips" id="presets"></div><label class="mobileScenario">${t('Scenario','Сценарий')}<select id="mobileScenario"><option value="-1" disabled>${t('Custom','Свой вариант')}</option>${scenarios().map(([n],i)=>'<option value="'+i+'">'+n+'</option>').join('')}</select></label>${range('drop',t('Exchange rate falls by','Падение курса'),scenario.drop,100,'%')}${range('delay',t('Transfer delay · days','Задержка · дней'),scenario.delay,31)}
 <label class="price">${t('One-off cost today (¥)','Разовая трата сегодня (¥)')}<input id="extra" inputmode="decimal" maxlength="14" value="${scenario.extra/100}"></label>
 <small id="costError"></small>${'<div id="dynamicNote"></div>'}</section><div id="output" aria-live="polite"></div></div>
 <div id="riskViews" aria-label="${t('Explore your results','Подробнее о расчётах')}">${[['choices',t('My options','Что делать')],['limits',t('Stress map','Карта рисков')],['calendar',t('Calendar','Календарь')],['history',t('History','История')]].map(([k,l])=>chip(l,'view-'+k,k===riskView)).join('')}</div>
 <div data-view="limits" ${riskView==='limits'?'':'hidden'} class="twins"><div id="gridmap"></div>${boundaries(a,b)}</div>
 <div data-view="calendar" ${riskView==='calendar'?'':'hidden'} id="timeline"></div>
 <div data-view="choices" ${riskView==='choices'?'':'hidden'}>
 ${card(t('How to cover the gap','Как покрыть разницу'),tip(t('Choose how much of the monthly loss to cover from your existing reserve. Only the simulation changes.','Выберите долю потерь за месяц, которую готовы покрыть резервом. Изменения касаются только сценария.'))+range('share',t('Cover from savings','Покрыть из резерва'),share,100,'%')+range('rounds',t('Repeat for months','Повторять месяцев'),rounds,12,'',1)+'<div id="decisions"></div>')}
 </div><div data-view="history" ${riskView==='history'?'':'hidden'}>${historyPanel()}</div>`
}
function paintLab(){
 if(!$('#output'))return;
 const a=data(),z=project(a,scenario),b=project(a);
 $('#mobileScenario').value=String(scenarioIndex());
 $('#presets').innerHTML=scenarios().map(([n,d,l,e],i)=>chip(n,'preset-'+i,d===scenario.drop&&l===scenario.delay&&e===scenario.extra)).join('');
 const d=project(a,{drop:scenario.drop});
 $('#dynamicNote').innerHTML=tip(!a.active.length?t('No dated transfers. Only a one-off cost can change your plan.','Нет ожидаемых переводов с датой. На план повлияет только разовая трата.'):b.free>0&&d.free>=0?t('Impact of the rate drop on your free budget · ','Из-за курса свободный бюджет уменьшится на ')+num(100*d.loss/b.free,0,2)+'%.':t('FX loss only · ','Только потери на курсе · ')+money(d.loss));
 $('#output').innerHTML=comparison(a,b,z);$('#gridmap').innerHTML=mapView(a);
 $('#timeline').innerHTML=timeline(a,z,b);
 $('#decisions').innerHTML=decisions(a);
}
document.addEventListener('input',e=>{
 const id=e.target.id,v=e.target.value;
 if(id==='extra'){
 const amount=cash(v||'0');$('#costError').textContent=amount===null?t('Invalid cost. Showing the previous result.','Неверная сумма. Показан предыдущий расчёт.'):'';
 if(amount===null)return;
 scenario.extra=amount;
 }else if(['drop','delay','rounds','share'].includes(id)){
 $('#'+id+'Text').textContent=v+(['drop','share'].includes(id)?'%':'');
 if(id==='rounds'||id==='share'){
 if(id==='rounds')rounds=+v;else share=+v;
 $('#decisions').innerHTML=decisions(data());return
 }
 scenario[id]=+v
 }else return;
 paintLab();
})

