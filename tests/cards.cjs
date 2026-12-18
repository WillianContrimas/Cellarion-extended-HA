const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const vm = require("node:vm")
const customElements = new Map()
customElements.define = customElements.set
const ctx = vm.createContext({HTMLElement:class {}, customElements})
vm.runInContext(fs.readFileSync("custom_components/cellarion_extended/www/cellarion.js","utf8"),ctx)
test("registers five Lovelace cards",()=>assert.equal(customElements.size,5))
test("rack capacities",()=>{
 for(const [g,n] of [[{type:"grid",rows:5,cols:5},25],[{type:"cabinet",rows:7,cols:6,typeConfig:{shelfRows:[2,2,2,2,2,1,1],shelfCols:[4,4,4,4,4,6,6],stagger:true}},52]]){
 const html=ctx.renderWood(g,[],()=>"gray")
 assert.equal(html.match(/<button/g).length,n)
 assert.throws(()=>ctx.renderWood(g,Array(n+1),()=>"gray"))
 }
})
test("pairing uses available bottles and prioritizes peak",()=>{
 const wine={status:"active",name:"A",profile:{foodPairings:["mushroom risotto"]}}
 const wines=[wine,{...wine,name:"B",maturity:"peak"},{...wine,name:"C",status:"consumed"}]
 const result=ctx.pairing(wines,"risoto de cogumelos")
 assert.equal(result.length,2)
 assert.equal(result[0].w.name,"B")
 assert.equal(ctx.pairing(wines,"sushi").length,0)
})
test("English is the fallback, Portuguese follows the Home Assistant language",()=>{
 const d={racks:[],wines:{a:{type:"red"}},bottles:[{wine:"a",maturity:"peak",status:"active"}]}
 for(const [language,type,phase,slot] of [["en","Red","At peak","Slot"],["pt-BR","Tinto","No auge","Posição"],["fr","Red","At peak","Slot"]]){
  ctx.setLanguage({language})
  const [b]=ctx.adapt(d,{},false)
  assert.equal(b.type,type)
  assert.equal(b.phase,phase)
  assert.ok(ctx.renderWood({type:"grid",rows:1,cols:1},[],()=>"gray").includes(slot+" 1"))
 }
})
test("English and Portuguese meal searches match the same bottle",()=>{
 const w={status:"active",name:"A",profile:{foodPairings:["grilled beef"]}}
 for(const meal of ["grilled beef","picanha na brasa"])assert.equal(ctx.pairing([w],meal)[0].w,w)
})
