"use strict";
// All monetary amounts are integer fen (or hundredths of the source currency).
const totalOf=(rows,f)=>rows.reduce((s,x)=>s+f(x),0);
const pad2=x=>String(x).padStart(2,'0');
const endDay=m=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).getUTCDate();
const stamp=(m,d)=>m+'-'+pad2(d);
const roundFen=v=>Math.round(v+Math.min(1e-6,Math.abs(v)*Number.EPSILON*3));
const net=(x,unit,drop=0)=>Math.max(0,roundFen(x.foreign*(1-x.fee/10000)*unit*(1-drop/100))- (x.flat||0));
function model(p,m,now,quote){
 const end=endDay(m),start=now.slice(0,7)>m?end+1:now.startsWith(m)?+now.slice(-2):1;
 const spent=totalOf(p.items,x=>x.sum),n=end-start+1;
 const all=[p,...(p.more||[])].map((x,i)=>({...x,i,unit:1/(x.manual||x.locked||quote(x.code))})).filter(x=>x.foreign);
 const cashNow=p.fixed+totalOf(all,x=>x.received?x.actual:0)-spent;
 const pending=all.filter(x=>!x.received),active=pending.filter(x=>x.due && x.due>=now && x.due.startsWith(m));
 const bills=Array(n).fill(p.floor||0);
 for(const b of p.bills||[])if(n)bills[Math.max(0,+b.date.slice(-2)-start)]+=b.sum;
 return {m,start,n,spent,cashNow,all,active,bills,goal:p.goal,reserve:p.reserve||0,missing:pending.length-active.length,fx:totalOf(active,x=>net(x,x.unit))};
}
function project(a,{drop=0,delay=0,extra=0,boost=0,repay=0,omit=-1}={}){
 const incoming=Array(a.n).fill(0);
 let late=0,loss=0;
 for(const x of a.active){
  if(x.i===omit)continue;
  const j=+x.due.slice(-2)-a.start+delay,v=net(x,x.unit,drop);
  loss+=net(x,x.unit)-v;
  if(j<a.n)incoming[j]+=v;else late+=v;
 }
 let balance=a.cashNow+boost-extra,min=balance,first=balance<0?a.start:null,limit=Infinity;
 const rows=a.bills.map((bill,i)=>{
  const payment=i===a.n-1?repay:0;
  bill+=payment;
  balance+=incoming[i]-bill;
  min=Math.min(min,balance);
  if(balance<0&&first===null)first=i+a.start;
  const free=balance-(i===a.n-1?a.goal:0);
  limit=Math.min(limit,Math.floor(free/(i+1)));
  return {day:i+a.start,repay:payment,bill,income:incoming[i],balance,free};
 });
 const free=balance-a.goal,room=Math.min(min,free);
 return {rows,free,min,first,balance,loss,late,room,need:Math.max(0,-min),topup:Math.max(0,-room),
  daily:a.n&&min>=0?Math.max(0,limit):0,status:min<0?2:free<0?1:0};
}
// Largest admissible shock on a discrete grid (basis points or full days).
function tolerance(a,kind){
 if(!a.active.length||project(a).room<0)return null;
 let l=0,h=kind==='drop'?10000:a.n;
 while(l<h){
  const mid=Math.ceil((l+h)/2);
  if(project(a,{[kind]:kind==='drop'?mid/100:mid}).room>=0)l=mid;else h=mid-1;
 }
 return kind==='drop'?l/100:l;
}
function thresholds(a,x){
 const base=project(a,{omit:x.i}),due=+x.due.slice(-2);
 if(a.cashNow<0||base.rows.some(r=>r.day<due&&r.balance<0))return null;
 const need=Math.max(0,...base.rows.filter(r=>r.day>=due).map(r=>-r.balance));
 const price=v=>v?(v+(x.flat||0))/(x.foreign*(1-x.fee/10000)):0;
 return [price(need),price(Math.max(need,-base.free))];
}
// A temporary advance must be repaid after the last inflow and before savings.
function intervention(a,s){
 const v=project(a,s),permanent=Math.max(0,-v.free);
 return {permanent,temporary:v.topup-permanent,outside:Math.max(0,v.topup-a.reserve),
  lowerGoal:!v.need&&permanent?a.goal-permanent:null};
}
function trade(a,s,share,allowBridge=true){
 const initial=project(a),hit=project(a,s);
 const impact=Math.max(0,initial.free-hit.free);
 const draw=Math.min(a.reserve,Math.round(impact*share/100));
 const after=project(a,{...s,boost:draw});
 const bridge=allowBridge&&after.balance>=0?Math.min(a.reserve-draw,after.need):0;
 const z=bridge?project(a,{...s,boost:draw+bridge,repay:bridge}):after;
 return {...z,draw,bridge,impact,left:a.reserve-draw,cut:Math.min(Math.max(0,initial.free),impact-draw)};
}
function runway(a,optional,boost,extra=0){
 const z=project({...a,bills:a.bills.map(v=>v+optional)},{boost,delay:31,extra});
 return z.first===null?a.n:z.first-a.start;
}
function frontier(a,s,goal=a.goal){
 const grid=[...new Set([0,5,10,20,30,50,100,s.drop??0])].sort((a,b)=>a-b);
 return grid.map(drop=>{
  const {daily,topup}=project({...a,goal},{...s,drop});
  return {drop,daily,topup};
 });
}
// Source currency per CNY. Calculate each leg from rounded totals so they reconcile exactly.
function breakdownFX(x,current){
 if(x.received&&!x.receiptRate)return null;
 const ref=x.received?x.receiptRate:current;
 const base=roundFen(x.foreign/(x.reference||ref)),market=roundFen(x.foreign/ref);
 const unit=x.manual?1/x.manual:1/ref;
 const gross=roundFen(x.foreign*unit),expected=net(x,unit);
 const amount=x.received?x.actual:expected;
 return {base,movement:base-market,bank:market-gross,fees:gross-expected,other:expected-amount,amount};
}
function strategies(data,foreign,fee,flat){
 const groups={};
 for(const r of data)(groups[r.date.slice(0,7)]??=[]).push(r);
 return Object.entries(groups).filter(([,rows])=>rows.length>=12&&+rows[0].date.slice(-2)<=7&&+rows.at(-1).date.slice(-2)>=23).map(([m,rows])=>{
  const parts=[1,2,4].map(count=>{
   let amount=0;
   for(let j=0;j<count;j++){
    const r=rows.find(v=>+v.date.slice(-2)>=1+28*j/count);
    amount+=net({foreign:Math.floor(foreign/count)+(j<foreign%count?1:0),fee,flat},r.rate);
   }
   return amount;
  });
  return {m,parts,change:100*(rows.at(-1).rate/rows[0].rate-1)};
 });
}
if(typeof module!=='undefined')module.exports={model,net,project,tolerance,thresholds,trade,strategies,endDay,intervention,runway,frontier,breakdownFX};
