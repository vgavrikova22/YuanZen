const assert=require("node:assert/strict"),{model,net,project,tolerance,thresholds,trade,strategies,endDay}=require("./engine");
const p={fixed:200000,foreign:60000,manual:.15,code:'USD',fee:0,goal:100000,items:[],due:'2026-01-03',reserve:30000,bills:[{date:'2026-01-04',sum:240000},{date:'2026-01-31',sum:160000}]};
const M=(x={})=>model({...p,...x},'2026-01','2026-01-01',()=>.15);
const a=M(),eq=assert.equal;
eq(project(a).free,100000);eq(project(a,{drop:10}).free,60000);
eq(tolerance(a,'drop'),25);eq(tolerance(a,'delay'),1);
assert.deepEqual(thresholds(a,a.active[0]),[10/3,5]);
eq(project(a,{delay:2}).first,4);eq(project(a,{delay:2}).need,40000);
eq(project(a,{delay:29}).late,400000);
eq(project(M({received:true,actual:395000}),{delay:30,drop:100}).free,95000);
eq(project(M({foreign:0})).need,200000);eq(project(M({due:null})).need,200000);
eq(project(M({items:[{sum:250000}]})).daily,0);
eq(trade(a,{drop:10},50).left,10000);eq(trade(a,{drop:10},100).draw,30000);
eq(net({foreign:10000,fee:100,flat:200},7),69100);
eq(endDay("2024-02"),29);
eq(project(M({more:[{...p,actual:800,received:true}]})).free,100800);
eq(project(M({due:'2026-01-01',floor:100})).free,96900);
eq(thresholds(M({due:'2026-01-05'}),M({due:'2026-01-05'}).active[0]),null);
const hist=Array.from({length:28},(_,i)=>({date:'2026-01-'+String(i+1).padStart(2,'0'),rate:7}));
assert.deepEqual(strategies(hist,10001,0,10)[0].parts,[69997,69987,69967]);
for(let i=0;i<500;i++){
 const a=M({fixed: i*910,goal:500*i,fee:i,flat:i*3,floor:100*i%1200,due:'2026-01-'+String(1+i%31).padStart(2,'0')});
 const z=project(a);
 if(z.room>=0){
  assert.ok(z.rows.every((r,j)=>r.free>=z.daily*(j+1)));
  assert.ok(z.rows.some((r,j)=>r.free<(z.daily+1)*(j+1)));
  for(const k of ['drop','delay']){
   const v=tolerance(a,k);
   assert.ok(project(a,{[k]:v}).room>=0);
   if(v<(k==='drop'?100:a.n))assert.ok(project(a,{[k]:v+(k==='drop'?.01:1)}).room<0)
  }
 }
}
console.log("Risk, cash flow, FX and 500 boundary cases passed");
const delayed=M({due:'2026-01-29'});
eq(project(delayed,{drop:10,delay:5,extra:30000}).free,-330000);
eq(project(M({foreign:0,fixed:0,goal:0,bills:[]})).daily,0);
eq(project(M({reserve:0,items:[{sum:200000}]})).room,0-100000);
eq(project(M({fee:100,flat:500})).free,95500);
eq(project(M({fee:100,flat:500}),{drop:10}).loss,39600);
eq(project(M({more:[{...p,manual:0.3,due:'2026-01-31'}]}),{delay:1}).late,200000);
eq(project(M({bills:[{date:'2026-01-01',sum:50000}],due:'2026-01-31'})).daily,5000);
eq(project(model(p,'2026-01','2026-01-31',()=>.15)).free,-300000);
eq(project(model(p,'2026-01','2026-02-01',()=>.15)).daily,0);
eq(net({foreign:50,fee:100,flat:0},1),50);
eq(project(M({due:'2026-01-01'}),{drop:100}).loss,400000);
console.log("Month boundaries and simultaneous shocks passed")

const {intervention,runway,frontier,breakdownFX}=require('./engine');
const safe=M({reserve:80000}),late={delay:3};
const bridged=trade(safe,late,0);
eq(bridged.bridge,40000);eq(bridged.left,80000);eq(bridged.draw,0);
eq(bridged.free,100000);eq(bridged.need,0);eq(bridged.rows.at(-1).repay,40000);
eq(trade(safe,late,0,false).need,40000);
eq(trade(a,late,0).need,10000);
eq(trade(safe,{delay:31},100).bridge,0);
eq(intervention(safe,late).temporary,40000);
eq(intervention(safe,{drop:30,delay:3}).permanent,20000);
eq(intervention(safe,{drop:30,delay:3}).temporary,20000);
eq(intervention(safe,{drop:30}).lowerGoal,80000);
eq(intervention(safe,{delay:31}).lowerGoal,null);
eq(intervention(a,late).outside,10000);
eq(runway(safe,0,0),3);
eq(runway(safe,0,80000),30);
eq(runway(safe,200000,80000),1);
eq(runway(M({fixed:500000}),0,0),31);
eq(frontier(a,{delay:0,extra:0}).find(x=>x.drop===10).daily,1935); // 60000 / 31
const parts=breakdownFX({foreign:10000,fee:100,flat:200,manual:1/6,unit:6,reference:0.125,receiptRate:1/7,received:true,actual:58000},.1);
eq(parts.base,80000);eq(parts.movement,10000);eq(parts.bank,10000);eq(parts.fees,800);eq(parts.other,1200);
eq(breakdownFX({...p,received:true,actual:1000},.2),null);
for(let i=0;i<500;i++){
 const a=M({reserve:i*356,fixed:i*724,goal:i*287,floor:i*2});
 const s={drop:i%101,delay:i%32,extra:i*100},m=intervention(a,s);
 eq(project(a,{...s,boost:m.permanent+m.temporary,repay:m.temporary}).status,0);
 const v=trade(a,s,i%101);
 eq(v.free,project(a,s).free+v.draw);assert.ok(v.left>=v.bridge);
}
console.log("Bridge, minimum funding, runway, FX reconciliation and 500 combined shocks passed");
