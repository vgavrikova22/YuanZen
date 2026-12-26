const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),test=require("node:test");
function fixture(){
 const cache={},fields={},el={addEventListener(){},showModal(){},close(){},querySelector(){return null}};
 const ctx=vm.createContext({console,Intl,Date,AbortSignal,setTimeout,clearTimeout,localStorage:{getItem:k=>cache[k]??null,setItem:(k,v)=>cache[k]=v},document:{addEventListener(){},querySelector:q=>fields[q]||(['dialog','main'].includes(q)?el:null)}});
 const run=s=>vm.runInContext(s,ctx);
 for(const name of ['assets','math','engine','planner','risk','history','app']){
  const code=fs.readFileSync(__dirname+'/'+name+'.js','utf8');
  run(name==='app'?code.split('window.addEventListener("hashchange"')[0]:code);
 }
 run("today='2026-12-26';month='2026-12';ru=true;modal=(title,body)=>{globalThis.body=body};preview=()=>{};repaintHistory=()=>{}");
 const set=values=>Object.entries(values).forEach(([k,v])=>fields['#'+k]={value:String(v)});
 return {ctx,cache,run,set}
}
test('one budget form, CNY and RUB with fees, manual bank rate and savings',()=>{
 const {run,set}=fixture();
 const form=run('setup();body');
 for(const k of ['fixed','foreign','code','fee','manual','flat','status','due','actual','reserve','goal','floor'])assert.ok(form.includes('id="'+k+'"'),k);
 assert.match(form,/value="RUB" selected/);
 set({fixed:2000,goal:500,reserve:100,floor:0,foreign:'50 000',fee:'1,5',manual:'12,5',flat:20,status:'no',actual:'',due:'2026-12-27',code:'RUB'});
 assert.equal(run("book[month]=parsePlan();data().cashNow"),200000);
 assert.equal(run("data().fx"),392000);
 assert.equal(run("project(data()).free"),542000);
 set({fee:100});assert.equal(run('parsePlan()'),null);
 set({fee:0,status:'yes',due:'2026-12-26',actual:'3919,99'});
 assert.equal(run("book[month]=parsePlan();data().cashNow"),591999);
 assert.equal(run("data().fx"),0);
});
test('CNY only remains valid and additional transfers survive',()=>{
 const {run,set}=fixture();run("book[month]={...blank(),more:[{...blank(),foreign:1000,manual:.1,due:today}]}");
 set({fixed:0,goal:0,reserve:0,floor:0,foreign:'',fee:0,manual:'',flat:0,status:'no',actual:'',due:'',code:'RUB'});
 assert.equal(run('parsePlan().more.length'),1);assert.equal(run('parsePlan().foreign'),0)
});
test('all 41 foreign quotes in an initially collapsed list',()=>{
 const {run}=fixture();const s=run('market()');
 assert.match(s,/<details[^>]*id="quoteMenu"/);
 assert.doesNotMatch(s,/<details[^>]*open/);assert.equal((s.match(/data-act="select-/g)||[]).length,41);
 assert.equal(run("search='rub';table().includes('select-RUB')"),true);
});
test('two completed refreshes, failure, retry and month rollover',async()=>{
 const {run,ctx}=fixture();let calls=0;
 ctx.fetch=async (url,opts)=>{
  calls++;if(calls===3)throw Error('offline');
  return {ok:true,json:async()=>Array.from({length:27},(_,i)=>({date:'2026-11-'+String(i+1).padStart(2,'0'),rate:7,base:'USD',quote:'CNY'}))}
 };
 await run('loadHistory()');assert.equal(run('historicalRows(histSource()).length'),1);
 await run('loadHistory()');assert.equal(calls,2);assert.match(run('historyPanel()'),/без изменений/i);
 await run('loadHistory()');assert.match(run('historyPanel()'),/повторить/i);assert.equal(run('historicalRows(histSource()).length'),1);
 await run('loadHistory()');assert.equal(calls,4);assert.doesNotMatch(run('historyPanel()'),/повторить/i);
 assert.equal(run("today='2027-01-01';historicalRows(histSource()).length"),12);
});
test('risk results stay on top and each detail has one dedicated view',()=>{
 const {run}=fixture();
 const s=run('lab()');
 assert.ok(s.includes('id="riskViews"'));
 for(const k of ['choices','limits','calendar','history'])assert.ok(s.includes('data-act="view-'+k+'"'));
 assert.ok(s.indexOf('id="output"')<s.indexOf('id="riskViews"'));
});
test('existing plan keeps multiple sources, expenses and scheduled payments intact',()=>{
 const {run,set}=fixture();
 run('book[month]={...sample(),more:[{...blank(),code:"RUB",manual:12,foreign:12000,due:today}]}');
 set({fixed:3150,goal:1000,reserve:800,floor:30,foreign:'600',fee:'',manual:'0,15',flat:'',status:'no',actual:'',due:'2026-12-28',code:'USD'});
 assert.equal(run("book[month]=parsePlan();data().fx"),401000);
 assert.equal(run("data().spent"),115000);assert.equal(run("plan().bills.length"),2);
 set({foreign:''});assert.equal(run("parsePlan()"),null);
});
test('compact scenario picker reflects the same selections as desktop',()=>{
 const {run}=fixture();assert.match(run('lab()'),/id="mobileScenario"/);
 assert.equal(run('scenarioIndex()'),1);
 assert.equal(run('scenario={drop:20,delay:14,extra:50000};scenarioIndex()'),4);
 assert.equal(run('scenario.drop=35;scenarioIndex()'),-1)
});
test('a failed history request cannot block a different currency',async()=>{
 const {run,ctx}=fixture();let done;
 ctx.fetch=()=>new Promise(resolve=>{done=resolve});
 const first=run('loadHistory()');
 ctx.fetch=async()=>({ok:false});
 await run("book[month]={...sample(),code:'RUB'};loadHistory()");
 assert.match(run('historyPanel()'),/Повторить/);
 done({ok:false});await first;
 assert.equal(run('pendingHistory.size'),0)
});

test('example is stable through year-end and leap February, personal calendar stays local',()=>{
 const {run}=fixture();
 for(const date of ['2026-12-26','2026-12-31','2027-01-01','2028-02-29']){
  run("today='"+date+"';month=today.slice(0,7)");
  assert.equal(run("project(data(),{delay:3}).need"),25000);
  assert.equal(run("data().n"),22);
  assert.equal(run("project(data(),{drop:10}).free"),60000);
  assert.equal(run("book[month]=sample();data().start"),Number(date.slice(-2)));
  run("book={}");
 }
});
test('reference rates saved independently of later live quotes',()=>{
 const {run,set}=fixture();
 set({fixed:100,goal:0,reserve:0,floor:0,foreign:5000,fee:'1,5',manual:'12,5',flat:20,status:'no',actual:'',due:'2026-12-26',code:'RUB'});
 run("rates.RUB.rate=12;book[month]=parsePlan();rates.RUB.rate=13");
 set({status:'yes',actual:355});
 assert.equal(run('book[month]=parsePlan();plan().reference'),12);
 assert.equal(run('rates.RUB.rate=15;parsePlan().receiptRate'),13);
});
test('duplicate daily data does not become a complete historical month',async()=>{
 const {run,ctx}=fixture();
 ctx.fetch=async()=>({ok:true,json:async()=>Array.from({length:20},(_,i)=>({date:'2026-11-'+(i?'25':'01'),rate:7,base:'USD',quote:'CNY'}))});
 await run('loadHistory()');assert.equal(run("cachedHistory('USD')"),null);
});

test('date validation prevents stale or malformed feed rows replacing real quotes',()=>{
 const {run}=fixture();
 assert.equal(run("applyRates([{date:'2026-02-31',base:'CNY',quote:'USD',rate:1}])"),0);
 assert.equal(run("applyRates([{date:'2026-12-26',base:'CNY',quote:'USD',rate:1e-20}])"),0);
});
test('simulation shows the cash gap and separates temporary from permanent use',()=>{
 const {run}=fixture();
 run('scenario={delay:3,drop:0,extra:0}');
 assert.match(run('decisions(data())'),/Вернуть в резерв до конца месяца/);
 assert.match(run('decisions(data())'),/¥250/);
 assert.match(run('allowBridge=false;decisions(data())'),/дефицит/);
 assert.match(run('scenario.delay=0;curveView(data())'),/¥27,27/);
 assert.match(run('goalPct=0;curveView(data())'),/¥72,72/);
});
test('additional transfers keep their own reference when the main source changes',()=>{
 const {run,set}=fixture();
 run("book[month]={...blank(),more:[{code:'RUB',foreign:500000,reference:11,referenceDate:'2026-12-24'}]};transferIndex=1");
 set({foreign:5000,fee:'0',manual:'',flat:0,status:'no',actual:'',due:'2026-12-26',code:'RUB'});
 assert.equal(run('readTransfer().reference'),11);
 set({code:'USD'});
 assert.equal(run('readTransfer().reference'),run('rates.USD.rate'));
});
