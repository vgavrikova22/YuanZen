"use strict";
function cash(raw){
 const s=String(raw).trim().replace(/[\u00a0\u202f]/g," ");
 if(!/^(?:\d+|\d{1,3}(?: \d{3})+)([.,]\d{1,2})?$/.test(s)) return null;
 const n=Number(s.replaceAll(" ","").replace(",","."));
 return n<=999999999 ? Math.round(n*100):null;
}
function convert(cents,from,to){return Math.round(cents*to/from)}
function days(month,date){
 const [y,m]=month.split("-").map(Number),last=new Date(Date.UTC(y,m,0)).getUTCDate();
 return date.slice(0,7)>month?0:last-(date.startsWith(month)?Number(date.slice(8))-1:0)
}
function calc(plan,perYuan,n){
 const fx=Math.round(plan.foreign*(10000-plan.fee)/(10000*perYuan));
 const total=plan.fixed+fx,spent=plan.items.reduce((s,i)=>s+i.sum,0);
 const free=total-spent-plan.goal,shock=Math.round(fx/10);
 return {total,spent,fx,free,shock,after:free-shock,daily:n?Math.max(0,Math.floor(free/n)):null};
}
if(typeof module!=="undefined")module.exports={cash,calc,convert,days}
