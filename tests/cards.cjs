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
