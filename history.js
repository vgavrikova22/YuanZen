"use strict";
// First available observations from days 1, 8, 15, 22 and month-end, DEXCHUS.
const usd2025=[[7.2994,7.3316,7.3304,7.2728,7.2422],[7.2422,7.3045,7.2786,7.2476,7.2828],[7.2843,7.2591,7.2327,7.2531,7.2567],[7.2697,7.3388,7.315,7.3118,7.2706],[7.2706,7.234,7.2067,7.2037,7.1991],[7.1975,7.1802,7.179,7.179,7.1636],[7.1647,7.1738,7.1729,7.1748,7.2002],[7.2116,7.1839,7.1817,7.1651,7.1304],[7.139,7.1293,7.1186,7.114,7.119],[7.12,7.12,7.1262,7.1257,7.1169],[7.1222,7.1193,7.1075,7.102,7.0751],[7.0717,7.071,7.047,7.0367,6.9931]];
let histIndex=0;
const histories={},histStatus={},pendingHistory=new Set();
const monthNow=()=>today.slice(0,7);
const histKey=code=>code+'.'+monthNow();
function cachedHistory(code){
 const key=histKey(code),saved=histories[key]||read('hist.'+key,null);
 return Array.isArray(saved?.rows)&&saved.rows.length&&saved.rows.every((r,i)=>validQuote(r)&&r.date.slice(0,7)<monthNow()&&(!i||r.date>saved.rows[i-1].date))?saved:null;
}
function historicalRows(x){
 const r=cachedHistory(x.code);
 if(r)return strategies(r.rows,x.foreign,x.fee,x.flat||0);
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
 const x=histSource(),k=x.code,key=histKey(k);
 if(pendingHistory.has(key))return;
 const first=new Date(monthNow()+'-01T00:00Z');first.setUTCFullYear(first.getUTCFullYear()-1);
 const end=new Date(monthNow()+'-01T00:00Z');end.setUTCDate(0);
 const start=first.toISOString().slice(0,10),last=end.toISOString().slice(0,10);
 pendingHistory.add(key);histStatus[key]='loading';
 try{
 repaintHistory();
 const res=await fetch('https://api.frankfurter.dev/v2/rates?base='+k+'&quotes=CNY&from='+start+'&to='+last,{signal:AbortSignal.timeout(12000),credentials:'omit',cache:'no-store'});
 if(!res.ok)throw Error();
 const raw=await res.json();
 const valid=raw.filter(r=>r?.base===k&&r.quote==='CNY'&&validQuote(r)&&r.date>=start&&r.date<=last).map(({date,rate})=>({date,rate})).sort((a,b)=>a.date.localeCompare(b.date));
 const rows=[...new Map(valid.map(r=>[r.date,r])).values()];
 if(!strategies(rows,x.foreign,x.fee,x.flat||0).length)throw Error();
 const prev=cachedHistory(k);
 if(prev&&strategies(prev.rows,x.foreign,x.fee,x.flat||0).length>strategies(rows,x.foreign,x.fee,x.flat||0).length)throw Error();
 histStatus[key]=JSON.stringify(prev?.rows)===JSON.stringify(rows)?'same':'new';
 histories[key]={rows,time:Date.now()};write('hist.'+key,histories[key]);
 }catch{histStatus[key]='error'}
 finally{
 pendingHistory.delete(key);
 if(key===histKey(histSource().code))repaintHistory()
 }
}
function repaintHistory(){
 const node=$('#hist');if(!node)return;
 const focus=node.contains(document.activeElement)?document.activeElement?.dataset.act:null;
 const expanded=$('#monthlyData')?.open;
 node.outerHTML=historyPanel();
 if(expanded&&$('#monthlyData'))$('#monthlyData').open=true;
 if(focus)$('#hist [data-act="'+focus+'"]')?.focus({preventScroll:true})
}
function histPlot(rows){
 const scale=Math.max(.01,...rows.map(r=>Math.abs(r.change)));
 const bars=rows.map(r=>{
 const s=num(r.change,2)+'%',up=r.change>=0;
 const name=date(r.m+'-01',{month:'long',year:'numeric'})+' · '+s;
 return `<span class="stick" title="${name}" aria-label="${name}" role="img"><i class="${up?'gain':'loss'}" style="height:${Math.max(.5,Math.abs(r.change)*45/scale)}%"></i><small>${r.m.slice(-2)}</small></span>`
 }).join('');
 return `<div class="historyPlot" aria-label="${t('Monthly exchange rate change','Изменение курса за месяц')}" role="group"><div class="axis"><span>+${num(scale,2)}%</span><span>0%</span><span>−${num(scale,2)}%</span></div><div class="series">${bars}</div></div>`
}
function historyPanel(){
 const a=data(),x=histSource(),rows=historicalRows(x),live=cachedHistory(x.code),key=histKey(x.code),status=histStatus[key];
 const busy=pendingHistory.has(key),bad=status==='error';
 const label=busy?t('Checking…','Проверяем…'):bad?t('Retry','Повторить'):live?t('Refresh 12 months','Обновить за 12 месяцев'):t('Load last 12 months','Загрузить 12 месяцев');
 const tools=`<button type="button" class="outline historyBtn ${busy?'spin':''}" data-act="fetchhist" aria-disabled="${busy}">${ico('refresh-cw',16)}${label}</button>`;
 const selector=a.active.length>1?'<div class="chips">'+a.active.map((r,j)=>chip(r.code+' · '+dayText(r.due),'hist-'+j,r.i===x.i)).join('')+'</div>':'';
 let content=selector+`<div class="sourceLine">${(a.active.length?'':t('Example · ','Пример · '))+num(x.foreign/100,2)+' '+x.code+' · '+t('fee per conversion','комиссия за обмен')+' '+num(x.fee/100,0,2)+'% + '+money(x.flat||0)}</div>`;
 const timestamp=live?new Date(live.time).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}):'';
 const msg=busy?t('Checking the last 12 complete months…','Проверяем последние 12 полных месяцев…'):bad?t('Could not update. Check your connection and try again.','Не удалось обновить. Проверьте подключение и повторите попытку.'):live?(status==='same'?t('Checked · no changes','Проверено · без изменений'):status==='new'?t('Updated','Обновлено'):t('Saved data','Сохранённые данные'))+' · '+date(new Date(live.time).toLocaleDateString('sv-SE'))+' · '+timestamp:rows.length?t('Offline example · 2025','Пример за 2025 год'):'';
 content+=`<p class="histFeedback ${bad?'danger':''}" role="status">${msg}${bad&&rows.length?t(' Showing saved data.',' Показаны сохранённые данные.'):''}</p>`;
 if(rows.length){
 const worst=rows.reduce((a,b)=>a.change<b.change?a:b);
 const replay=project({...a,active:a.active.map(v=>v.i===x.i?{...v,unit:v.unit*(1+worst.change/100)}:v)});
 const mean=[0,1,2].map(j=>money(Math.round(totalOf(rows,r=>r.parts[j])/rows.length)));
 const period=m=>date(m+'-01',{month:'short',year:'numeric'});
 content+=`<div class="histSummary"><div><h3>${t('Monthly change','Изменение курса')} · ${x.code}/CNY</h3><small>${period(rows[0].m)} — ${period(rows.at(-1).m)} · ${rows.length}/12</small>${histPlot(rows)}</div><div>${line(t('Lowest change','Минимальное изменение'),num(worst.change,2)+'%')}${line(t('Month','Месяц'),period(worst.m))}${a.active.length?line(t('Free if repeated','Останется в таком сценарии'),money(replay.free)):''}${tip(t('The chart compares the first and last rate each month. The replay applies the lowest change to this transfer only.','Сравниваем первый и последний курсы месяца. Минимальное изменение применяем только к этому переводу.'))}</div></div>`;
 content+=`<details id="monthlyData"><summary>${t('Compare converting once, twice or four times a month','Сравнить обмен 1, 2 или 4 раза в месяц')}</summary>`+
 tip(t('All money is available on day one. Figures show net yuan after fees for equal instalments.','Вся сумма доступна с первого дня. В таблице — юани после комиссий при обмене равными частями.'))+
 `<div class="scroll" tabindex="0"><table><thead><tr><th>${t('Month','Месяц')}</th><th>Δ %</th><th>1×</th><th>2×</th><th>4×</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.m}</td><td>${num(r.change,2)}</td>${r.parts.map(v=>'<td>'+money(v,true)+'</td>').join('')}</tr>`).join('')}<tr><th>${t('Mean','Среднее')}</th><td></td>${mean.map(v=>'<th>'+v+'</th>').join('')}</tr></tbody></table></div>`+
 tip(t('First available rates from day 1, days 1 and 15, or days 1, 8, 15 and 22. Past changes do not predict future rates.','Первая доступная котировка с 1-го, с 1-го и 15-го или с 1-го, 8-го, 15-го и 22-го числа. Будущий курс может отличаться.'))+
 (live?'<a href="https://frankfurter.dev/">Frankfurter · '+x.code+'/CNY</a>':'<a href="https://fred.stlouisfed.org/series/DEXCHUS">Federal Reserve · FRED DEXCHUS · 2025</a>')+'</details>';
 }else if(!busy&&!bad)content+=tip(t('Load completed months for this currency to compare schedules.','Загрузите историю по этой валюте для сравнения графиков обмена.'));
 return '<div id="hist">'+card(t('Historical scenarios','Исторические сценарии'),content,tools)+'</div>'
}
function costs(){
 const a=data();
 return card(example()?t('Sample transfer','Пример перевода'):t('Your transfers','Ваши переводы'),(a.all.length?a.all.map(x=>{
 const quote=rates[x.code],v=breakdownFX(x,x.locked||quote.rate);
 const title=num(x.foreign/100,2)+' '+x.code+' → '+money(x.received?x.actual:net(x,x.unit));
 const refDate=x.received?x.receiptDate:x.asof||quote.date;
 return `<details><summary>${title}</summary>`+
 (!v?tip(t('No reference quote was saved at confirmation. Only the actual receipt is known.','При подтверждении курс не сохранился. Известна только сумма зачисления.')):
 line(x.reference?t('At planning','На момент планирования'):t('Reference amount','По справочному курсу'),money(v.base))+
 (x.reference?line(t('Market movement','Изменение курса'),money(v.movement)):'')+
 (x.manual?line(t('Bank rate difference','Разница курса банка'),money(v.bank)):'')+
 line(t('Fees','Комиссии'),money(v.fees))+
 (x.received&&v.other?line(t('Unexplained difference','Прочая разница'),money(v.other)):'')+
 line(x.received?t('Received','Зачислено'):t('Net estimate','После комиссий'),money(v.amount))+
 line(t('Total difference','Итого разница'),money(v.base-v.amount))+
 tip(t('Reference quotes','Даты справочных курсов')+' · '+[x.referenceDate,refDate].filter(Boolean).map(d=>date(d)).join(' → ')+
 (x.received?t('. Confirmation uses the latest available quote at that time.','. При подтверждении используется доступная на тот момент котировка.'):''))
 )+'</details>'
 }).join(''):tip(t('Add a transfer with your bank rate and fees in Budget.','Укажите курс банка и комиссии при добавлении перевода.')))+
 (a.all.length?tip(t('Positive differences reduce the amount received. Negative ones increase it.','Положительная разница уменьшает сумму к получению, отрицательная увеличивает.')):''),link('budget',t('Budget','Бюджет')))
}
