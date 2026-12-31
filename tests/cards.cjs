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
test("label scanning keeps accents, rejects noise and avoids ambiguous years",()=>{
 const fields=ctx.labelFields("Vinícola São José\nReserva 2021\n750 ml\n13% vol")
 assert.equal(fields.lines.join("|"),"Vinícola São José|Reserva")
 assert.equal(fields.year,"2021")
 assert.equal(ctx.labelFields("2018\n2021").year,"")
})

test("BRL is converted only with an explicit rate",()=>{
 const p={price:"123,45",currency:"BRL"}
 assert.throws(()=>ctx.normalizePrice(p,""))
 assert.throws(()=>ctx.normalizePrice(p,"0"))
 assert.equal(ctx.normalizePrice(p,"5,00"),"BRL 123.45 ÷ 5.00 → ")
 assert.equal(p.currency,"USD")
 assert.equal(p.price,"24.69")
 const blank={price:"",currency:"BRL"}
 ctx.normalizePrice(blank,"")
 assert.deepEqual(blank,{})
 const eur={price:"12,30",currency:"EUR"}
 ctx.normalizePrice(eur,"")
 assert.equal(eur.price,"12.30")
 assert.equal(eur.currency,"EUR")
})
test("label matches preserve catalog accents and skip stored bottles",()=>{
 const opt={textContent:"Vinícola Santa Rita",value:"id"}
 assert.equal(ctx.labelMatches(["Vinicola Santa Rita"],[{...opt,value:"existing:123"},opt])[0],opt)
})
test("fragment is a suggestion, never a producer",()=>{
 for(const raw of ["Don Onnay","DONNAY","Chardonay","Chard onnay","ard onnay"]){
 const r=ctx.interpretLabel([raw,"Bodega São José","Mendoza","Gran Reserva"])
 assert.equal(r.grapes[0]?.name,"Chardonnay",raw)
 assert.deepEqual(Array.from(r.candidates,c=>c.text),["Bodega São José"])
 }
 assert.equal(ctx.interpretLabel(["Don Onnay"]).grapes[0].exact,false)
})
test("retain possible names, prioritize existing producers and preserve accents",()=>{
 const r=ctx.interpretLabel(["Don Melchor","Familia Giesse","Familia Geisse","Chardonnay"],["Família Geisse"])
 assert.equal(r.candidates[0].text,"Família Geisse")
 assert.ok(r.candidates.some(c=>c.text==="Don Melchor"))
 assert.equal(r.grapes.length,1)
})
test("blends, mixed lines and accents",()=>{
 const r=ctx.interpretLabel(["Altos del Valle Malbec","Cabernet Sauvignon & Merlot","CARMENERE","Merlot"])
 assert.deepEqual(Array.from(r.grapes,g=>g.name),["Malbec","Cabernet Sauvignon","Merlot","Carménère"])
 assert.equal(r.candidates[0].text,"Altos del Valle")
})
test("grape suggestions require a tap and preserve manually entered grapes",()=>{
 ctx.document={createElement:()=>({})}
 const fields={grapes:{value:"Malbec"}},picks=[]
 picks.append=x=>picks.push(x)
 ctx.showLabelPicks({elements:fields},{value:""},picks,ctx.interpretLabel(["Don Onnay"]))
 assert.equal(fields.grapes.value,"Malbec")
 picks[1].onclick()
 assert.equal(fields.grapes.value,"Malbec, Chardonnay")
})
test("native OCR text keeps wine, producer, grape and vintage distinct",()=>{
 const r=ctx.nativeLabel("DON GUERINO\nTerroir Selection\n2022\nTEROLDEGO\n12 MESES EM BARRICAS",["Don Guerino"])
 assert.equal(r.years.join(),"2022")
 assert.ok(r.candidates.some(c=>c.text==="Don Guerino"))
 assert.ok(r.candidates.some(c=>c.text==="Terroir Selection"))
 assert.equal(r.grapes[0].name,"Teroldego")
 assert.equal(ctx.nativeLabel("Desde 1990\n2020\n2021",[]).years.join(),"2020,2021")
 assert.equal(ctx.nativeLabel("",[]).years.length,0)
})
test('iOS notification only goes to selected device with matching request ID',async()=>{
 const nodes=[],calls=[]
 const el=()=>({style:{},addEventListener(){},append(){}})
 const scope=vm.createContext({HTMLElement:class{},customElements:{get:()=>true},crypto:require('node:crypto').webcrypto,document:{createElement:tag=>{const node={...el(),tag};nodes.push(node);return node}},setTimeout(){},clearTimeout(){}})
 vm.runInContext(fs.readFileSync('custom_components/cellarion_extended/www/cellarion.js','utf8'),scope)
 const form={...el(),elements:{cellar:{value:'abc',...el()}},querySelector:()=>({disabled:false})}
 const box={append(){}}
 scope.shortcutReceiver({c:{},h:{services:{notify:{mobile_app_phone:{},notify:{}}},user:{id:'u'},callWS:async msg=>{calls.push(msg);return {ready:true}}}},form,el(),box,()=>{})
 const target=nodes.find(x=>x.tag==='select'),button=nodes.find(x=>x.tag==='button')
 assert.equal(button.disabled,true)
 target.value='mobile_app_phone'
 target.onchange()
 await button.onclick({})
 assert.equal(calls.length,2)
 assert.equal(calls[0].start,true)
 assert.equal(calls[1].service,'mobile_app_phone')
 const shortcut=calls[1].service_data.data.shortcut
 assert.match(shortcut.request_id,/^[a-f0-9]{32}$/)
 assert.equal(shortcut.ignore_result,undefined)
 assert.equal(calls[0].request_id,shortcut.request_id)
 assert.equal(shortcut.name,'Cellarion OCR')
})

test('label search ignores accents, case and order, including unplaced bottles',()=>{
 const options=[{value:'',textContent:'Novo rótulo'},{value:'a',textContent:'São José · Tinto'},{value:'existing:1',textContent:'Já cadastrada · São José · Tinto · 2021'}]
 const wines={a:{name:'Seleção'}}
 assert.equal(ctx.searchLabels(options,wines,'TIN sao').length,2)
 assert.equal(ctx.searchLabels(options,wines,'jose selec')[0].value,'a')
 assert.equal(ctx.searchLabels(options,wines,'2021 sao')[0].value,'existing:1')
 for(const q of ['','novo','xpto'])assert.equal(ctx.searchLabels(options,wines,q).length,0)
})
test('search loads more results and selects the intended wine without submitting',()=>{
 const nodes=[]
 const document={createElement:tag=>{
  const n={style:{},children:[],setAttribute(){},append(child){this.children.push(child);child.parent=this},
   replaceChildren(){this.children=[]},remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}}
  nodes.push(n);return n
 }}
 const scope=vm.createContext({document,Event:class{constructor(type){this.type=type}},HTMLElement:class{},customElements:{get:()=>true}})
 vm.runInContext(fs.readFileSync('custom_components/cellarion_extended/www/cellarion.js','utf8'),scope)
 const wine={options:Array.from({length:10},(_,i)=>({value:String(i),textContent:'Reserva '+i})),
  parentElement:{before(){}},addEventListener(k,f){this[k]=f},dispatchEvent(e){this[e.type]()}}
 scope.wineSearch({addEventListener(){}},wine,{})
 const [,input,results]=nodes
 input.value='res'
 input.oninput()
 assert.equal(results.children.length,9)
 results.children.at(-1).onclick()
 assert.equal(results.children.length,10)
 results.children[9].onclick()
 assert.equal(wine.value,'9')
 assert.equal(input.value,'')
 assert.equal(results.children.length,0)
})
test("dessert wines use the localized rack and chart category",()=>{
 const data={racks:[],bottles:[{wine:"a"}],wines:{a:{type:"dessert"}}}
 for(const [language,label] of [["pt-BR","Sobremesa"],["en","Dessert"]]){
  ctx.setLanguage({language})
  assert.equal(ctx.adapt(data,{},false)[0].type,label)
  assert.equal(vm.runInContext("wineTypes()[4]",ctx),label)
 }
})
test('new wine form renders Late Harvest in both locales and entry points',async()=>{
 const registry=new Map(),rendered=Error('rendered')
 const scope=vm.createContext({HTMLElement:class{attachShadow(){this.shadowRoot={querySelector(){throw rendered}}}},customElements:{get:k=>registry.get(k),define:(k,v)=>registry.set(k,v)}})
 vm.runInContext(fs.readFileSync('custom_components/cellarion_extended/www/cellarion.js','utf8'),scope)
 const version=JSON.parse(fs.readFileSync('custom_components/cellarion_extended/manifest.json','utf8')).version
 for(const language of ['en','pt-BR'])for(const dest of [null,{name:'Rack',position:1}]){
  scope.setLanguage({language})
  const card=new (registry.get('cellarion-add'))()
  card.c={dest}
  await assert.rejects(card.init(),e=>e===rendered)
  assert.ok(card.shadowRoot.innerHTML.includes('v'+version+'<select name="type"'))
  const select=card.shadowRoot.innerHTML.match(/<select name="type".*?<\/select>/)[0]
  assert.match(select,/<option value="dessert">Late Harvest · (Dessert|Sobremesa)<\/option>/)
 }
})
