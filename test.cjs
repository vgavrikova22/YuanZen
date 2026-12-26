const assert=require("node:assert/strict")
const {cash,convert,days}=require("./math.js")
assert.equal(cash("1 000,15"),100015)
for(const v of ['-2','0.001','1e2','1 2','Infinity','10000000000'])assert.equal(cash(v),null)
assert.equal(convert(10000,2,1),5000)
assert.equal(convert(200,1,1.25),250)
assert.equal(days('2024-02','2024-02-29'),1)
assert.equal(days('2025-02','2024-12-01'),28)
assert.equal(days('2025-02','2025-03-01'),0)
console.log('Finance tests passed')
const vm=require("node:vm"),fs=require("node:fs");
const ctx=vm.createContext({});vm.runInContext(fs.readFileSync(__dirname+"/assets.js","utf8")+";this.data={codes,seed}",ctx)
const {codes,seed}=ctx.data
for(const a of codes){
 const base=a==="CNY"?1:seed.find(x=>x.quote===a).rate
 assert.ok(base>0)
 assert.ok(fs.existsSync(__dirname+"/flags/"+a+".svg"))
 for(const b of codes){
 const to=b==="CNY"?1:seed.find(x=>x.quote===b).rate
 assert.equal(convert(100000,base,to),Math.round(100000*to/base))
 }
}
console.log(codes.length**2,"currency pairs checked")
const ui=fs.readFileSync(__dirname+"/app.js","utf8")
vm.runInContext(ui.slice(ui.indexOf('function flag('),ui.indexOf('function converter()')),ctx)
ctx.ico=()=>''
ctx.codesForTest=codes
const manual={value:"77"},label={},img={}
ctx.$=selector=>selector==='#manual'?manual:label
ctx.error=()=>{}
ctx.t=en=>en
ctx.preview=()=>{}
for(const c of codes.filter(c=>c!=='CNY')){
 const html=ctx.pick(c,"code","Currency")
 assert.equal(html.includes('value="CNY"'),false)
 assert.ok(html.includes('value="'+c+'" selected'))
 const select={value:c,dataset:{currency:'CNY'},parentElement:{querySelector:()=>img}}
 manual.value='77';ctx.syncPlanCurrency(select)
 assert.equal(manual.value,'')
 assert.equal(img.outerHTML,ctx.flag(c));assert.ok(html.includes(ctx.flag(c)));if(c==='RUB')assert.ok(img.outerHTML.includes('tricolor'));else assert.ok(img.outerHTML.includes('flags/'+c+'.svg'))
 assert.ok(label.textContent.endsWith(c))
 manual.value='0.5';ctx.syncPlanCurrency(select);assert.equal(manual.value,'0.5')
}
console.log("All 41 foreign selectors passed")
