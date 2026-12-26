"use strict";
// First available observations from days 1, 8, 15, 22 and month-end, DEXCHUS.
const usd2025=[[7.2994,7.3316,7.3304,7.2728,7.2422],[7.2422,7.3045,7.2786,7.2476,7.2828],[7.2843,7.2591,7.2327,7.2531,7.2567],[7.2697,7.3388,7.315,7.3118,7.2706],[7.2706,7.234,7.2067,7.2037,7.1991],[7.1975,7.1802,7.179,7.179,7.1636],[7.1647,7.1738,7.1729,7.1748,7.2002],[7.2116,7.1839,7.1817,7.1651,7.1304],[7.139,7.1293,7.1186,7.114,7.119],[7.12,7.12,7.1262,7.1257,7.1169],[7.1222,7.1193,7.1075,7.102,7.0751],[7.0717,7.071,7.047,7.0367,6.9931]];
let historyKey='',loadingHistory='',historyError='',histIndex=0;
const histories={};
function historicalRows(x){
 const r=histories[x.code]||read('hist.'+x.code,null);
 if(r?.length)return strategies(r,x.foreign,x.fee,x.flat||0);
 if(x.code!=='USD')return [];
 return usd2025.map((rates,i)=>{
 const parts=[1,2,4].map(n=>totalOf(Array.from({length:n},(_,j)=>j),j=>net({...x,foreign:Math.floor(x.foreign/n)+(j<x.foreign%n?1:0)},rates[j*4/n])));
 return {m:'2025-'+pad2(i+1),parts,change:100*(rates[4]/rates[0]-1)}
 })
}
function histSource(){
 const a=data();
 return a.active[histIndex]||a.active[0]||{foreign:60000,fee:0,flat:0,code:'USD'}
}
async function loadHistory(){
 const x=histSource(),k=x.code;
 if(loadingHistory)return;
 const from=new Date(monthNow()+'-01T00:00Z');from.setUTCFullYear(from.getUTCFullYear()-1);
 const to=new Date(monthNow()+'-01T00:00Z');to.setUTCDate(0);
 loadingHistory=k;historyError='';repaintHistory();
 try{
 const res=await fetch('https://api.frankfurter.dev/v2/rates?base='+k+'&quotes=CNY&from='+from.toISOString().slice(0,10)+'&to='+to.toISOString().slice(0,10),{signal:AbortSignal.timeout(10000),credentials:'omit'});
 if(!res.ok)throw Error();
 const rows=(await res.json()).filter(r=>r.base===k&&r.quote==='CNY'&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&r.date<monthNow()&&Number.isFinite(r.rate)&&r.rate>0).sort((a,b)=>a.date.localeCompare(b.date));
 if(!strategies(rows,x.foreign,x.fee,x.flat||0).length)throw Error();
 histories[k]=rows;write('hist.'+k,rows);
 }catch{historyError=k}
 loadingHistory='';repaintHistory()
}
const monthNow=()=>today.slice(0,7);
function repaintHistory(){if($('#hist'))$('#hist').outerHTML=historyPanel()}
function historyPanel(){
 const a=data(),x=histSource(),rows=historicalRows(x),live=histories[x.code]||read('hist.'+x.code,null);
 const tools=action('fetchhist',loadingHistory?t('Loading…','Загрузка…'):t('Load last 12 months','Загрузить 12 месяцев'),'link','refresh-cw');
 const selector=a.active.length>1?'<div class="chips">'+a.active.map((r,j)=>chip(r.code+' · '+dayText(r.due),'hist-'+j,r.i===x.i)).join('')+'</div>':'';
 let content=selector+tip((a.active.length?'':t('Example · ','Пример · '))+num(x.foreign/100,2)+' '+x.code+' · '+t('per conversion','за операцию')+' '+num(x.fee/100,0,2)+'% + '+money(x.flat||0));
 if(historyError===x.code)content+=tip(t('History unavailable. Any table below uses saved data.','Не удалось загрузить историю. Ниже показаны только сохранённые данные.'));
 if(rows.length){
 const worst=rows.reduce((a,b)=>a.change<b.change?a:b);
 const replay=project({...a,active:a.active.map(v=>v.i===x.i?{...v,unit:v.unit*(1+worst.change/100)}:v)});
 const mean=[0,1,2].map(j=>money(Math.round(totalOf(rows,r=>r.parts[j])/rows.length)));
 content+=metrics([t('Lowest monthly change','Минимальное изменение'),num(worst.change,2)+'% · '+worst.m],[t('Free after replay','Остаток при повторении'),a.active.length?money(replay.free):'—'])+
 tip(t('Replay applies the lowest first-to-last monthly price change to this transfer only. Compare one, two or four equal conversions below, assuming all funds are available on day one.','Минимальное изменение с первой до последней котировки месяца применяется только к этому переводу. В таблице — обмен всей суммы сразу или равными частями, если деньги доступны с первого дня.'))+
 `<div class="scroll"><table><thead><tr><th>${t('Month','Месяц')}</th><th>Δ %</th><th>1×</th><th>2×</th><th>4×</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.m}</td><td>${num(r.change,2)}</td>${r.parts.map(v=>'<td>'+money(v,true)+'</td>').join('')}</tr>`).join('')}<tr><th>${t('Mean','Среднее')}</th><td></td>${mean.map(v=>'<th>'+v+'</th>').join('')}</tr></tbody></table></div>`+
 tip(t('First available quotes from day 1, days 1 and 15, or days 1, 8, 15 and 22. Net yuan after fees. Past outcomes do not predict future rates.','Первая доступная котировка с 1-го, с 1-го и 15-го или с 1-го, 8-го, 15-го и 22-го числа. В юанях после комиссий. История не предсказывает будущий курс.'))+
 (live?'<a href="https://frankfurter.dev/">Frankfurter · '+x.code+'/CNY</a>':'<a href="https://fred.stlouisfed.org/series/DEXCHUS">Federal Reserve · FRED DEXCHUS · 2025</a>');
 }else content+=tip(t('Load completed months for this currency to compare schedules.','Загрузите историю по этой валюте для сравнения графиков обмена.'));
 return '<div id="hist">'+card(t('Historical replay & backtest','Исторические сценарии и стратегии'),content,tools)+'</div>'
}
function costs(){
 const a=data();
 return card(t('Cost of conversion','Стоимость обмена'),(a.all.length?a.all.map(x=>{
 const gross=Math.round(x.foreign/rate(x.code)),bank=Math.round(x.foreign*x.unit),actual=x.received?x.actual:net(x,x.unit),gap=gross-actual;
 return `<h3>${num(x.foreign/100,2)} ${x.code} · ${date(rates[x.code].date)}</h3>`+
 line(t('Reference equivalent','По справочному курсу'),money(gross))+
 (x.received?'':line(t('Rate difference','Разница курсов'),money(gross-bank))+line(t('Fees','Комиссии'),money(bank-actual)))+
 line(x.received?t('Received','Зачислено'):t('Net estimate','После комиссий'),money(actual))+line(t('Difference vs reference','Разница со справочным'),money(gap)+(gross?' · '+num(100*gap/gross,2)+'%':''))
 }).join(''):tip(t('Add a transfer with your bank rate and fees in Budget.','Укажите курс банка и комиссии при добавлении перевода.')))+tip(t('Positive values mean fewer yuan than the dated reference. For received transfers this includes any change in rates since receipt.','Положительная разница означает, что вы получили меньше справочной суммы. Для прошлых переводов на неё влияет и изменение курса после зачисления.')),link('budget',t('Budget','Бюджет')))
}
