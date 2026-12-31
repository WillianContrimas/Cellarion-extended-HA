let pt=false
function setLanguage(h){pt=/^pt(?:-|$)/i.test(h.language||h.locale?.language||'en')}
const tr=(english,portuguese)=>pt?portuguese:english
function renderWood(g,slots,color){
 const cfg=g.typeConfig||{},cab=g.type==='cabinet'
 if(!cab&&g.type!=='grid')throw Error(tr("Unsupported rack model.","Modelo ainda não suportado."))
 const width=cab?460:364,height=cab?102*g.rows+40:64*g.rows+44
 let html='',pos=0
 for(let i=0;i<g.rows;i++){
 const count=cab?(cfg.shelfCols?.[i]||g.cols):g.cols
 const depth=cab?(cfg.shelfRows?.[i]||1):1
 const step=cab?60:64,y=cab?82+i*102:54+i*64
 if(i<g.rows-1)html+='<div class="rail" style="top:'+100*(y+(cab?39:32))/height+'%"></div>'
 for(let j=0;j<depth;j++)for(let k=0;k<count;k++){
 const x=width/2+(k-(count-1)/2)*step+(cab?-30:0)+(j&&cfg.stagger?30:0)
 const d=cab?(j?37:51):55,w=slots[pos++]
 html+='<button aria-label="'+tr("Slot ","Posição ")+''+pos+'" style="left:'+100*x/width+'%;top:'+100*(y-j*23)/height+'%;width:'+100*d/width+'%;background:'+color(w)+'">'+(w?'<span></span>':pos)+'</button>'
 }}
 if(slots.length>pos)throw Error(tr("Some slots fall outside the rack layout.","Há posições fora da geometria do rack."))
 return '<div class="wood" style="aspect-ratio:'+width+'/'+height+';max-width:'+Math.round(660*width/height)+'px">'+html+'</div>'
}
const colors=['#8a1028','#c8b850','#d06888','#88a848','#935c42','#678796']
const wineTypes=()=>[tr('Red','Tinto'),tr('White','Branco'),'Rosé',tr('Sparkling','Espumante'),tr('Dessert','Sobremesa')]
const demo=Array.from({length:32},(_,i)=>i%7===3||i===14?null:{
 name:['Reserva','Chardonnay','Rosé','Brut'][i%9<5?0:i%3+1],get type(){return wineTypes()[i%9<5?0:i%3+1]},
 region:['Douro','Serra Gaúcha','Mendoza','Rioja','Alentejo'][i%5],year:2017+i%7,price:68+i*6,rating:3.6+i%8/10,drinkTo:2027+i%6})
const esc=s=>String(s??'—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const formatMoney=(n,currency)=>n.toLocaleString(pt?'pt-BR':'en-US',{style:'currency',currency})
const style=`<style>
:host{display:block}ha-card{display:block;background:var(--ha-card-background,#fff);color:var(--primary-text-color,#302827);border:1px solid var(--divider-color,#e4e0dc);border-radius:10px;padding:16px;font:14px system-ui}
header,.row,.key{display:flex;align-items:center;justify-content:space-between;gap:8px}header{font-weight:650;font-size:16px;margin-bottom:16px}small{font:12px system-ui;opacity:.75}
.stats{display:flex;gap:18px;flex-wrap:wrap;justify-content:space-around}strong{display:block;font-size:clamp(19px,3vw,27px);color:var(--cellarion-accent,#a34051)}
.track{background:#bc987522;border-radius:4px;margin:5px 0 12px}.track div{height:10px;background:#87283b;border-radius:4px}
.rack{display:grid;background:#dcc8a4;border:6px solid #c8ad82;border-radius:7px;padding:6px;gap:6px}
button{border-radius:50%;aspect-ratio:1;width:100%;padding:0;border:2px solid #0002;box-shadow:inset 1px 3px 5px #0003;cursor:pointer;color:#382612;font-size:11px}
button[style*="8a1028"]{color:white}button:hover,button[aria-pressed=true]{outline:2px solid #551329;outline-offset:1px}
.key{justify-content:flex-start;flex-wrap:wrap;margin:12px 0}i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px}
.ring{width:42%;max-width:155px;aspect-ratio:1;border-radius:50%;display:grid;place-items:center}.ring b{display:grid;place-items:center;width:66%;height:66%;background:var(--ha-card-background,white);border-radius:50%;font-size:24px}

.wood{position:relative;margin:0 auto 12px;container-type:inline-size;background:repeating-linear-gradient(#dcc8a4 0 1.7%,#d6bf99 1.8% 2%);box-shadow:inset 0 0 0 4px #c8ad82;border-radius:12px}
.wood button{position:absolute;transform:translate(-50%,-50%);font:500 3.4cqw system-ui;color:#896942;box-shadow:none;border:2px solid #0002;display:grid;place-items:center}
.wood button:before{content:'';position:absolute;inset:7%;border-radius:50%;border:1px solid #0002}
.wood span{width:30%;aspect-ratio:1;background:#ffffff20;box-shadow:inset 0 0 0 3px #0007;border-radius:50%}
.rail{position:absolute;left:2%;width:96%;height:1%;background:#cfb38a;border-radius:4px;box-shadow:0 2px #b0906055}
</style>`
const cache=new WeakMap()
function inventory(h,id){
 let map=cache.get(h.connection||h)
 if(!map)cache.set(h.connection||h,map=new Map())
 let item=map.get(id)
 if(!item||Date.now()-item.time>5000){
 const promise=h.callWS({type:'call_service',domain:'cellarion',service:'get_bottles',service_data:id?{entry_id:id}:{},return_response:true}).then(r=>{
 if(!Array.isArray(r?.response?.bottles))throw Error(tr("Invalid inventory","Inventário inválido"))
 return r.response})
 item={time:Date.now(),promise};map.set(id,item)}
 return item.promise
}
const phaseNames=()=>({peak:tr('At peak','No auge'),early:tr('Early','Início'),late:tr('Late','Final'),declining:tr('Declining','Em declínio'),'not-ready':tr('Not ready','Aguardar')})
function adapt(d,c,isRack){
 const matches=d.racks.filter(r=>r.id===c.rack||r.name===c.rack)
 if((isRack||c.rack)&&matches.length!==1)throw Error(tr("Enter a unique rack name or ID.","Informe o nome ou ID de um rack válido e único."))
 const list=d.bottles.filter(b=>!b.consumed&&(!c.rack||b.location?.rack===matches[0].id)).map(b=>{
 const w=d.wines[b.wine]||{},l=b.location||{}
 return {...l,id:b.id,cellar:b.cellar,status:b.status,maturity:b.maturity,window:b.window,image:b.image||w.image,profile:w.profile,grapes:w.grapes,country:w.country,notes:b.notes,rawRating:b.rating,scale:b.ratingScale,size:b.size,purchaseDate:b.purchaseDate,purchaseLocation:b.purchaseLocation,name:[w.producer,w.displayName||w.name||b.pending?.name].filter(Boolean).join(' ')||tr("Unnamed","Sem nome"),year:b.vintage,type:({red:tr("Red","Tinto"),white:tr("White","Branco"),'rosé':'Rosé',rose:'Rosé',sparkling:tr("Sparkling","Espumante"),dessert:tr("Dessert","Sobremesa")})[w.type]||w.type||tr("Other","Outro"),region:w.region,price:b.price,currency:b.currency,rating:b.ratingScale=='5'?b.rating:null,drinkTo:b.window?.drinkTo,phase:phaseNames()[b.maturity]||tr("Unknown","Sem informação")}
 })
 if(!isRack)return list
 const last=Math.max(0,...list.map(w=>w.position))
 const size=c.capacity??last
 if(!Number.isInteger(size)||size<last||size>5000)throw Error(tr("Check rack capacity.","Verifique a capacidade do rack."))
 const slots=Array(size).fill(null)
 for(const w of list){if(!Number.isInteger(w.position)||w.position<1||slots[w.position-1])throw Error(tr("Invalid or duplicate slot.","Posição inválida ou repetida."));slots[w.position-1]=w}
 return slots
}
const mounted=new Set()
function refreshAll(owner){
 cache.delete(owner.h.connection||owner.h)
 for(const card of mounted)if(card.h&&!card.c?.demo&&!card.c?.entity&&card.c)card.load()
}
class Cellarion extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'})}
 connectedCallback(){mounted.add(this);this.start()}
 disconnectedCallback(){mounted.delete(this);clearInterval(this.timer);this.timer=null}
 start(){if(!this.isConnected||!this.c||!this.h||this.c.demo||this.c.entity||this.timer)return
 this.timer=setInterval(()=>this.load(),60000);this.load()}
 async load(){const c=this.c
 try{const data=await inventory(this.h,c.entry_id);if(this.c!==c)return
 this.data=data;this.error=null}
 catch(e){if(this.c!==c)return;this.error=e.message||tr("Could not run cellarion.get_bottles","Falha ao consultar cellarion.get_bottles")}
 this.draw()}
 setConfig(c){this.disconnectedCallback();if(this.isConnected)mounted.add(this);this.c=c;this.index=null;this.data=null;this.error=null;this.draw();this.start()}
 set hass(h){setLanguage(h);this.h=h;this.start();const s=h.states?.[this.c?.geometry_entity||this.c?.entity];if(s!==this.state){this.state=s;this.draw()}}
 draw(){
 const c=this.c;if(!c)return
 const state=this.h?.states?.[c.entity]
 let slots=c.demo?demo:['unknown','unavailable'].includes(state?.state)?null:state?.attributes[c.attribute||'slots']
 const root=this.shadowRoot
 const show=(title,body)=>root.innerHTML=style+'<ha-card><header>'+esc(c.title||title)+(c.demo?'<small>Demo</small>':'')+'</header>'+body+'</ha-card>'
 const live=!c.demo&&!c.entity
 if(live){
 if(this.error||!this.data)return show('Cellarion',esc(this.error||tr("Loading inventory…","Consultando inventário…")))
 try{slots=adapt(this.data,c,this.localName==='cellarion-rack')}catch(e){return show('Cellarion',esc(e.message))}}
 if(!Array.isArray(slots))return show('Cellarion',tr("Sensor or slot list unavailable.","Sensor ou lista de posições indisponível."))
 if(this.localName==='cellarion-pairing'){
 if(root.querySelector('.cx')&&this.search){this.search();return}
 if(!root.querySelector('.cx')){show(tr("Food pairing","Harmonização"),'<div id="pair"></div>');pairUI(this,root.querySelector('#pair'))}
 return}
 const wines=slots.filter(Boolean),n=wines.length
 const priced=wines.filter(w=>Number.isFinite(w.price))
 const currencies=new Set(priced.map(w=>live?w.currency:'BRL'))
 const unit=[...currencies][0]
 const valid=currencies.size===1&&/^[A-Z]{3}$/.test(unit)
 const money=n=>valid?formatMoney(n,unit):'—'
 const partial=priced.length<n?' ('+priced.length+'/'+n+tr(" priced)"," com preço)"):''
 const types=wineTypes(),phases=phaseNames()
 const byType=w=>types.indexOf(w.type)
 const color=w=>w?colors[byType(w)]||'#999':'#c4a478'
 const dot=(s,col)=>'<span><i style="background:'+col+'"></i>'+esc(s)+'</span>'
 if(this.localName==='cellarion-rack'){
 const cols=Math.max(1,Math.min(24,Math.floor(+c.columns)||8))
 if(c.geometry_entity){
 const sensor=this.h?.states?.[c.geometry_entity]
 const g=sensor?.attributes?.racks?.find(r=>r.name===c.rack||r.id===c.rack)
 if(!g||['unavailable','unknown'].includes(sensor.state))return show(c.rack,tr("Layout unavailable. Check geometry_entity.","Geometria indisponível. Confira geometry_entity."))
 try{
 const board=renderWood(g,slots,w=>this.lens&&w?(phaseColor[w.maturity]||'#999'):color(w))
 const total=(board.match(/<button/g)||[]).length
 show(g.name+' · '+n+'/'+total,board+'<output></output>')
 }catch(e){return show(c.rack,esc(e.message))}
 }else{
 show((c.rack||'Rack')+' · '+n+(live&&!c.capacity?tr(" bottles"," garrafas"):tr(" of "," de ")+slots.length),(live&&!c.capacity?'<p>'+tr("Showing slots through the last occupied one. Total capacity unknown.","Até a última posição ocupada. Capacidade desconhecida.")+'</p>':'')+'<div class="rack"  style="grid-template-columns:repeat('+cols+',minmax(0,1fr))">'+slots.map((w,i)=>(c.shelf_size&&i%c.shelf_size===0?'<b style="grid-column:1/-1;color:#543821">'+ tr("Shelf ","Prateleira ")+''+(1+i/c.shelf_size)+'</b>':'')+'<button aria-label="'+tr("Slot ","Posição ")+''+(i+1)+'" style="background:'+color(w)+'">'+(i+1)+'</button>').join('')+'</div><div class="key">'+types.map((t,i)=>dot(t,colors[i])).join('')+'</div><output></output>')
 }
 const buttons=root.querySelectorAll('button')
 const select=i=>{this.index=i;buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));const w=slots[i];root.querySelector('output').textContent=i==null?tr("Tap a slot for details.","Toque em uma posição para ver os detalhes."):tr("Slot ","Posição ")+(i+1)+' · '+(w?[w.name,w.year,w.type,w.region,w.phase,w.shelf&&tr("Shelf ","Prateleira ")+w.shelf,w.row&&tr("Row ","Linha ")+w.row,w.col&&tr("Column ","Coluna ")+w.col].filter(Boolean).join(' · '):tr("Empty","Livre"))}
 buttons.forEach((b,i)=>b.onclick=()=>{
 select(i)
 if(live&&slots[i])return details(this,slots[i])
 if(!live||slots[i]||!c.geometry_entity||c.allow_add===false||!this.h?.user?.is_admin)return
 const rack=this.data.racks.find(r=>r.id===c.rack||r.name===c.rack)
 const geom=this.h.states[c.geometry_entity].attributes.racks.find(g=>g.id===rack?.id||g.name===rack?.name)
 if(geom?.disabledPositions?.includes(i+1)){root.querySelector('output').textContent=tr("Disabled slot","Posição desativada");return}
 if(rack)openSlot(this,rack,i+1)
});select(this.index<slots.length?this.index:null)
 if(live&&root.querySelector('ha-card')?.append){
 const toolbar=document.createElement('div')
 toolbar.innerHTML=panelStyle()+'<div class="cx" style="margin-top:12px"><div class="top"><button>'+(this.lens?tr("By type","Por tipo"):tr("Maturity","Maturidade"))+'</button><button class="go">'+tr("Pair food","Harmonizar")+'</button></div></div>'
 const [lens,pair]=toolbar.querySelectorAll('button')
 lens.onclick=()=>{this.lens=!this.lens;this.draw()}
 pair.onclick=()=>pairUI(this,popup(tr("Food pairing","Harmonização"))[1])
 if(this.lens)toolbar.querySelector('.cx').insertAdjacentHTML('beforeend','<div class="key">'+Object.entries(phases).map(([id,t])=>dot(t,phaseColor[id])).join('')+'</div>')
 root.querySelector('ha-card').append(toolbar)
 }
 return
 }
 const ratings=wines.map(w=>w.rating).filter(Number.isFinite)
 const sum=a=>a.reduce((x,y)=>x+y,0)
 if(this.localName==='cellarion-summary')return show(tr("My cellar","Minha adega"),'<div class="stats">'+[[n,tr("Bottles","Garrafas")],[money(sum(priced.map(w=>w.price))),tr("Purchases","Compras")+partial],[ratings.length?(sum(ratings)/ratings.length).toFixed(1).replace('.',pt?',':'.'):'—',tr("Average rating / 5 (","Nota média / 5 (")+ratings.length+')']].map(([v,k])=>'<div><strong>'+v+'</strong><small>'+k+'</small></div>').join('')+'</div>')
 const region=c.view==='region',end=c.view==='maturity',field=region?'region':end?'drinkTo':c.view==='phase'?'phase':'type'
 const groups=new Map()
 for(const w of region?priced:wines){const k=w[field]??tr("Unknown","Sem informação");groups.set(k,(groups.get(k)||0)+(region?w.price:1))}
 const rows=[...groups].sort(([a,x],[b,y])=>end?String(a).localeCompare(String(b)):y-x)
 if(!n||region&&!valid)return show(tr("Cellar","Adega"),tr("Not enough data.","Dados insuficientes."))
 if(region||end)return show(region?tr("Spending by region","Investimento por região")+partial:tr("Drink by year","Fim da janela de consumo"),rows.map(([k,v])=>'<div class="row">'+esc(k)+'<b>'+(region?money(v):v)+'</b></div><div class="track"><div style="width:'+100*v/(Math.max(...groups.values())||1)+'%"></div></div>').join(''))
 let p=0
 const shade=k=>field==='phase'?colors[Object.values(phases).indexOf(k)]||'#999':color({type:k})
 const stops=rows.map(([k,v])=>shade(k)+' '+p+'% '+(p+=100*v/n)+'%')
 show(field==='phase'?tr("Drinking window","Janela de consumo"):tr("Wines by type","Vinhos por tipo"),'<div class="row"><div class="ring" style="background:conic-gradient('+stops.join(',')+')"><b>'+n+'</b></div><div style="width:52%">'+rows.map(([k,v])=>'<div class="row" style="margin:9px 0">'+dot(k,shade(k))+'<b>'+v+'</b></div>').join('')+'</div></div>')
 }}
for(const name of ['summary','rack','chart','pairing'])if(!customElements.get('cellarion-'+name))customElements.define('cellarion-'+name,class extends Cellarion{})
class AddBottle extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'})}
 setConfig(c){this.c=c;this.ready=false;if(this.h)this.init()}
 set hass(h){setLanguage(h);this.h=h;if(this.c&&!this.ready)this.init()}
 async init(){
 this.ready=true
 const root=this.shadowRoot
 const dest=this.c.dest
 const label=dest?dest.name+tr(" · slot "," · posição ")+dest.position:tr("Not in a rack","Sem posição no rack")
 root.innerHTML=style+`<style>
 form,fieldset{display:grid;gap:12px}fieldset{border:none;padding:0;margin:0;min-width:0}
 [hidden]{display:none!important}label{display:grid;gap:5px}select,input,button{font:inherit;color:inherit;background:transparent;padding:10px;border-radius:8px;border:1px solid #998988;width:100%;box-sizing:border-box;min-width:0}
 option{color:#222;background:white}button{aspect-ratio:auto;background:#7a1e2d;color:white;box-shadow:none}button:disabled{opacity:.5}
 output{line-height:1.5;white-space:pre-line}summary{cursor:pointer;font-size:17px;font-weight:600}form{margin-top:16px}
 </style><ha-card><details open><summary>${dest?esc(label):tr("Add bottle · 750 ml","Cadastrar garrafa · 750 ml")}</summary>
 <form><fieldset><label>${tr("Cellar","Adega")}<select name="cellar"></select></label>
 <label>${tr("Wine","Rótulo")}<select name="wine_id"><option value="">${tr("New wine","Novo rótulo")}</option></select></label>
 <fieldset id="fresh"><label>${tr("Producer","Produtor")}<input name="producer" required></label><label>${tr("Wine name","Vinho")}<input name="name" required></label>
 <label>${tr("Grapes (optional, comma separated)","Uvas (opcional, separe por vírgula)")}<input name="grapes" maxlength="200" placeholder="Chardonnay"></label>
 <label>${tr("Country","País")}<input name="country" required></label><label>${tr("Region (optional)","Região (opcional)")}<input name="region"></label>
 <label>${tr("Appellation (optional)","Denominação (opcional)")}<input name="appellation" maxlength="200"></label>
 <label>${tr("Type","Tipo")} · v1.0.1<select name="type" required><option value="">—</option><option value="red">${tr("Red","Tinto")}</option><option value="white">${tr("White","Branco")}</option><option value="rosé">Rosé</option><option value="sparkling">${tr("Sparkling","Espumante")}</option><option value="dessert">${tr("Late Harvest · Dessert","Late Harvest · Sobremesa")}</option></select></label></fieldset>
 <label>${tr("Vintage","Safra")}<input name="vintage" required pattern="[0-9]{4}|NV" placeholder="${tr("2023 or NV","2023 ou NV")}"></label>
 <div class="row"><label>${tr("Price (optional)","Preço (opcional)")}<input type="text" inputmode="decimal" maxlength="14" name="price"></label><label>${tr("Currency","Moeda")}<select name="currency"><option>USD</option><option value="BRL">BRL → USD</option><option>EUR</option></select></label></div>
 <label hidden style="display:none" id="rateLabel">${tr('BRL per USD · only USD is saved','Reais por US$ 1 · somente USD será salvo')}<input id="rate" inputmode="decimal" maxlength="16"></label></fieldset>
 <output role="status">${tr("Loading inventory…","Carregando inventário…")}</output><button type="submit" disabled>${tr("Review","Revisar cadastro")}</button><button type="button" hidden>${tr("Edit","Editar")}</button></form></details></ha-card>`
 const f=root.querySelector('form'),box=f.querySelector('fieldset'),out=f.querySelector('output'),[send,edit]=f.querySelectorAll('button')
 const {cellar,wine_id:wine}=f.elements,fresh=root.querySelector('#fresh')
 let data
 const knownProducers=[]
 const option=(s,id,label)=>{const o=document.createElement('option');o.value=id;o.textContent=label;s.append(o)}
 try{
 data=await inventory(this.h,this.c.entry_id)
 for(const w of Object.values(data.wines||{}))if(w?.producer)knownProducers.push(w.producer)
 for(const c of data.cellars)if(['owner','editor'].includes(c.role)&&(!this.c.cellar||this.c.cellar===c.id))option(cellar,c.id,c.name)
 if(!cellar.length)throw Error(tr("No editable cellar found.","Nenhuma adega editável encontrada."))
 if(dest){
 for(const b of data.bottles){
 if(b.cellar!==dest.cellar||b.location?.rack||b.status!=='active')continue
 const w=data.wines[b.wine]||{}
 option(wine,'existing:'+b.id,tr("Already in cellar · ","Já cadastrada · ")+[w.producer,w.name,b.vintage,b.id.slice(-5)].filter(Boolean).join(' · '))
 }}
 for(const [id,w] of Object.entries(data.wines))option(wine,id,[w.producer,w.displayName||w.name,w.region?.name||w.region].filter(Boolean).join(' · '))
 }catch(e){out.textContent=e.message;return}
 let payload=null,busy=false
 const rate=root.querySelector('#rate'),rateLabel=root.querySelector('#rateLabel')
 const updateRate=()=>{
 const show=!existing()&&f.elements.currency.value==='BRL'&&!!f.elements.price.value.trim()
 rateLabel.hidden=!show;rateLabel.style.display=show?'grid':'none'
 }
 f.elements.price.oninput=f.elements.currency.onchange=updateRate
 const existing=()=>wine.value.startsWith('existing:')
 const reset=()=>{payload=null;send.hidden=false;for(const k of ['vintage','price','currency']){
 const field=f.elements[k];field.disabled=field.parentElement.hidden=existing()
 }updateRate();box.disabled=false;fresh.hidden=fresh.disabled=!!wine.value;send.disabled=false;edit.hidden=true;send.textContent=tr("Review","Revisar cadastro");out.textContent=dest?tr("Add a 750 ml bottle or place an existing bottle.","Novo cadastro de 750 ml ou garrafa já cadastrada sem posição."):label}
 reset();wine.onchange=reset;edit.onclick=reset
 nativeLabelUI(f,wine,knownProducers,this)
 wineSearch(f,wine,data.wines)
 f.onsubmit=async e=>{
 e.preventDefault()
 if(busy||send.disabled||send.hidden)return
 if(!payload){
 payload=Object.fromEntries(new FormData(f))
 for(const key of ['producer','name','country','region','grapes']){
 if(payload[key])payload[key]=payload[key].normalize('NFC').trim().replace(/\s+/g,' ')
 }
 if(!wine.value&&['producer','name','country'].some(k=>!payload[k]||/[�\u0000-\u001f]/u.test(payload[k]))){
 payload=null;out.textContent=tr('Check producer, name and country.','Confira produtor, vinho e país.');return
 }
 if(!payload.appellation)delete payload.appellation
 if(!payload.grapes)delete payload.grapes
 if(!payload.wine_id)delete payload.wine_id
 let conversion
 try{conversion=normalizePrice(payload,rate.value)}catch(err){out.textContent=err.message;payload=null;return}
 payload.request_id='xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,k=>((crypto.getRandomValues(new Uint8Array(1))[0]&(k==='x'?15:3))|(k==='x'?0:8)).toString(16))
 box.disabled=true;edit.hidden=false;send.textContent=existing()?tr("Confirm placement","Confirmar posição"):tr("Confirm one bottle","Confirmar 1 garrafa")
 out.textContent=[cellar.selectedOptions[0].textContent,wine.value?wine.selectedOptions[0].textContent:[payload.producer,payload.name,payload.country,payload.region,payload.appellation,payload.grapes,payload.type].filter(Boolean).join(' · '),payload.vintage,!existing()&&'750 ml',payload.price&&conversion+payload.currency+' '+payload.price,label].filter(Boolean).join(' · ')
 return}
 this.sending=true;busy=true;send.disabled=edit.disabled=true;out.textContent=tr("Submitting…","Enviando…")
 try{
 const {response:r}=existing()?{response:{created:true,bottle:wine.value.slice(9)}}:await this.h.callWS({type:'call_service',domain:'cellarion_extended',service:'add_bottle',service_data:payload,return_response:true})
 if(r?.rejected){
 reset()
 out.textContent=tr('Not added. Correct the details','Cadastro recusado. Corrija os dados')+' (HTTP '+r.rejected+'). '+(r.detail||tr('Check country, producer and vintage.','Confira país, produtor e safra.'))
 return
 }
 if(r?.created){
 cache.delete(this.h.connection||this.h)
 if(dest){
 edit.hidden=true;send.hidden=true;payload=null
 try{
 if(!r.bottle)throw Error(tr("ID unavailable.","ID indisponível."))
 const placed=await this.h.callWS({type:'call_service',domain:'cellarion_extended',service:'place_bottle',return_response:true,service_data:{cellar:dest.cellar,rack:dest.id,position:dest.position,bottle:r.bottle}})
 if(!placed.response?.placed)throw Error(tr("Check the rack.","Confira o rack."))
 out.textContent=tr("Bottle placed in ","Garrafa posicionada em ")+label+'.'
 }catch(err){
 out.textContent=tr("Bottle already added. ","Garrafa já cadastrada. ")+(err.message||tr("Placement not confirmed.","Posição não confirmada."))+tr(" Check inventory. If unassigned, choose another slot and select “Already in cellar” ("," Confira o inventário. Se estiver livre, escolha outra vaga e selecione “Já cadastrada” (")+(r.bottle||'').slice(-5)+').'
 }
 this.c.refresh();return
 }
 refreshAll(this);f.reset();reset();out.textContent=tr("Bottle added. The dashboard will update on the next refresh.","Garrafa cadastrada. O painel será atualizado na próxima consulta.")
 }else if(r?.matches?.length){
 for(const m of r.matches)option(wine,m._id,[tr("Suggestion","Sugestão"),m.producer,m.name,m.region?.name,m.country?.name,m.type].filter(Boolean).join(' · '))
 reset();out.textContent=tr("Nothing added. Check the suggestions at the end of the list and select the correct wine.","Nada cadastrado. Confira as sugestões no fim da lista de rótulos e selecione a correta.")
 }else throw Error(tr('Unexpected response.','Resposta inesperada.'))
 }catch(err){
 const message=err?.message||tr('Submission failed.','Falha ao enviar.')
 const refused=/HTTP (401|403|429)\b/.test(message)||['scope','token','limit','price','wine','admin','cellar'].includes(err?.translation_key)
 if(refused){reset();out.textContent=message}
 else{
 cache.delete(this.h.connection||this.h)
 out.textContent=message+(/invent/i.test(message)?'':tr(' Check inventory before retrying.',' Confira o inventário antes de repetir.'))
 // Keep the same idempotency key and payload on a retry after a lost response.
 send.disabled=false;send.textContent=tr('Retry same request','Repetir o mesmo pedido')
 }
 }
 finally{this.sending=false;busy=false;edit.disabled=false}
 }
 }}
if(!customElements.get('cellarion-add'))customElements.define('cellarion-add',AddBottle)

function openSlot(owner,rack,position){
 const modal=document.createElement('dialog')
 modal.style.cssText='width:min(420px,88vw);max-height:85vh;border:0;border-radius:14px;padding:12px;background:var(--card-background-color,white)'
 const close=document.createElement('button')
 close.textContent=tr("Close ×","Fechar ×");close.style.cssText='display:block;margin:0 0 10px auto;border:none;background:none;color:var(--primary-text-color,#712235);padding:8px;cursor:pointer'
 const form=document.createElement('cellarion-add')
 const refresh=()=>{refreshAll(owner)}
 form.setConfig({entry_id:owner.c.entry_id,cellar:rack.cellar,dest:{...rack,position},refresh})
 form.hass=owner.h
 close.onclick=()=>{if(!form.sending)modal.close()}
 modal.oncancel=e=>{if(form.sending)e.preventDefault()}
 modal.onclose=()=>modal.remove()
 modal.append(close,form);document.body.append(modal);modal.showModal()
}

const fold=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const dishes=[
 ['cogumelo','cogumelos?|funghi|shimeji|shitake|shiitake|mushrooms?|champignon|portobello'],
 ['risoto','risoto|risotto'],['cordeiro','cordeiro|carneiro|lamb|ovelha'],['porco','porco|suin[ao]|pork|pernil|leitao'],
 ['costela','costela|costelinha|ribs?'],['linguiça','linguica|sausages?|chorizo'],['churrasco','barbecue|churrasco|parrilla|asado|grelhad[ao]s?|grilled|brasa|bbq'],
 ['bovino','bife|bistecca|picanha|maminha|file|alcatra|carne|sirloin|beef|steak|ribeye|ancho|entrecote|fraldinha|contrafile|costela|bovino|bovina|hamburguer|churrasco|asado'],
 ['massa','pasta|massa|macarrao|spaghetti|espaguete|lasanha|talharim|nhoque|orecchiette|tajarin|fettuccine|ravioli'],
 ['ragù','ragu|bolonhesa|bolognese'],['queijo','queijos?|cheeses?|parmesao|parmigiano|pecorino|manchego|caciocavallo|fondue'],
 ['curado','curados?|maturados?|aged|parmesao|parmigiano'],['frango','frango|galinha|chicken'],['assado','assad[ao]s?|roast|roasted|forno'],
 ['cozido','cozid[ao]|panela|ensopado|braised|stew'],['frios','cold cuts|frios|charcutaria|charcuterie|salame|presunto'],
 ['trufa','trufas?|trufado|truffle'],['caça','caca|javali|game|boar'],['berinjela','eggplant|berinjela|aubergine'],['lentilha','lentilhas?|lentil'],['empanada','empanadas?'],
 ['peixe','peixe|fish|salmao|salmon|bacalhau|sushi'],['marisco','camarao|prawns?|shrimp|seafood|marisco|ostras|oysters'],['pizza','pizza'],['tomate','tomate|tomato'],['chocolate','chocolate']
]
const tags=x=>dishes.filter(([,r])=>new RegExp('(?:^| )('+r+')(?: |$)').test(fold(x))).map(([k])=>k)
function pairing(list,q){
 const query=tags(q),terms=fold(q).split(' ').filter(t=>t.length>3)
 const ranked=[]
 for(const w of list){
 if(w.status!=='active')continue
 let score=0,reason=''
 for(const food of w.profile?.foodPairings||[]){
 const labels=tags(food),hits=query.filter(x=>labels.includes(x))
 const main=hits.filter(t=>!['assado','cozido','curado','churrasco'].includes(t))
 const match=terms.filter(t=>fold(food).split(' ').includes(t))
 if(!main.length&&!match.length)continue
 if(query.includes('frango')&&labels.includes('bovino')&&!labels.includes('frango'))continue
 if(query.includes('porco')&&labels.includes('bovino')&&!labels.includes('porco'))continue
 const value=hits.length*10+match.length*2+(fold(food)===fold(q)?15:0)
 if(value>score){score=value;reason=food}
 }
 if(score)ranked.push({w,score,reason})
 }
 const phase=w=>({peak:4,late:3,early:2,declining:1}[w.maturity]||0)
 const seen=new Set()
 return ranked.sort((a,b)=>b.score-a.score||phase(b.w)-phase(a.w)||(b.w.rating||0)-(a.w.rating||0)).filter(({w})=>{
 const k=w.name+' '+w.year;if(seen.has(k))return false;seen.add(k);return true}).slice(0,3)
}
const phaseColor={'not-ready':'#4076c6',early:'#619fa3',peak:'#308451',late:'#da922c',declining:'#a42d49'}
function panelStyle(){return `<style>
.cx{display:grid;gap:12px;color:var(--primary-text-color,#312529);font:14px/1.45 system-ui}
.cx h2,.cx p{margin:0}.cx h2{font-size:20px}.cx button,.cx select,.cx input{border:1px solid #aa928d80;border-radius:9px;padding:11px;box-sizing:border-box;min-width:0;width:100%;background:transparent;color:inherit;font:inherit;cursor:pointer;aspect-ratio:auto;box-shadow:none;text-align:left}
.cx button:hover{background:#b9847320}.cx button.go{background:#86283c;color:white;text-align:center;font-weight:600}
.cx button:disabled{opacity:.6}.cx small{display:block;font-size:13px;opacity:.8}.cx option{background:white;color:#333}
.cx img{max-height:185px;max-width:100%;margin:auto;border-radius:9px}.cx [hidden]{display:none}
.cx section{display:grid;gap:8px}.cx .top{display:flex;align-items:center;justify-content:space-between;gap:10px}.cx .top button{width:auto}
</style>`}
function popup(title){
 const d=document.createElement('dialog')
 d.style.cssText='border:0;box-shadow:0 12px 54px #0005;border-radius:16px;background:var(--card-background-color,#fff);padding:18px;width:min(410px,84vw);max-height:84vh'
 d.innerHTML=panelStyle()+'<div class="cx"><div class="top"><h2>'+esc(title)+'</h2><button aria-label="'+tr("Close","Fechar")+'">✕</button></div><section></section></div>'
 d.querySelector('button').onclick=()=>{if(!d.busy)d.close()};d.oncancel=e=>{if(d.busy)e.preventDefault()}
 d.onclose=()=>{if(d.url)URL.revokeObjectURL(d.url);d.remove()}
 document.body.append(d);d.showModal();return [d,d.querySelector('section')]
}
const locationText=w=>w.rackName?w.rackName+tr(" · slot "," · posição ")+w.position+(w.shelf?tr(" · shelf "," · prateleira ")+w.shelf:''):tr("Unassigned","Sem posição")
function pairUI(owner,box){
 box.innerHTML=panelStyle()+`<form class="cx"><label>${tr("What are you eating?","O que você vai comer?")}<input required maxlength="160" placeholder="${tr("e.g. mushroom risotto","Ex.: risoto de cogumelos")}"></label><button class="go">${tr("Find a pairing","Pesquisar harmonização")}</button><small>${tr("Searches Cellarion food suggestions. Maturity and rating break ties.","Busca nos pratos sugeridos pelo Cellarion. Em caso de empate, prioriza maturidade e nota.")}</small><section></section></form>`
 const f=box.querySelector('form'),results=f.querySelector('section')
 f.onsubmit=e=>{e.preventDefault();if(owner.localName==='cellarion-pairing')owner.search=()=>f.onsubmit({preventDefault(){}})
 const q=f.querySelector('input').value
 const rows=pairing(adapt(owner.data,{},false),q)
 results.textContent=rows.length?'':tr("No direct match. Try another ingredient or cooking method.","Nenhuma sugestão direta. Tente outro ingrediente ou modo de preparo.")
 rows.forEach(({w,reason},i)=>{
 const b=document.createElement('button');b.type='button'
 b.innerHTML='<b>'+ (i+1)+'. '+esc(w.name)+' · '+esc(w.year)+'</b><small>'+esc(locationText(w))+' · '+esc(w.phase)+'</small><small>'+ tr("Profile suggestion: ","Sugestão do perfil: ")+''+esc(reason)+'</small>'
 b.onclick=()=>details(owner,w);results.append(b)})
 }
}
async function loadPhoto(owner,w,img,d){
 const m=/^\/api\/uploads\/thumbs\/(processed|originals)\/([a-zA-Z0-9_-]+\.(?:png|jpe?g|webp)\.webp)$/.exec(w.image||'')
 const entry=owner.data.entry_id||owner.c.entry_id
 if(!m||!entry)return
 try{const r=await owner.h.fetchWithAuth('/api/cellarion/image/'+encodeURIComponent(entry)+'/'+m[1]+'/'+m[2])
 if(!r.ok)return
 const blob=await r.blob();if(!d.open)return
 img.src=d.url=URL.createObjectURL(blob);img.hidden=false}catch{}
}
function details(owner,w){
 const [d,box]=popup(w.name)
 const profile=w.profile||{},list=[w.year,w.type,w.size,w.region,w.country].filter(Boolean)
 box.innerHTML='<img hidden alt="'+tr("Wine","Rótulo")+'"><b>'+esc(list.join(' · '))+'</b><small>'+esc(locationText(w))+'</small>'
 loadPhoto(owner,w,box.querySelector('img'),d)
 function line(label,value){if(!value)return;const p=document.createElement('p');p.innerHTML='<b>'+label+'</b> · '+esc(value);box.append(p)}
 line(tr("Grapes","Uvas"),w.grapes?.join(', '));line(tr("Maturity","Maturidade"),[w.phase,w.window?.drinkFrom,w.drinkTo].filter(Boolean).join(' · '))
 line(tr("Purchase","Compra"),Number.isFinite(w.price)?[w.currency,w.price,w.purchaseDate,w.purchaseLocation].filter(Boolean).join(' · '):null)
 line(tr("Rating","Avaliação"),w.rawRating!=null?w.rawRating+' / '+w.scale:null);line(tr("Notes","Notas"),w.notes)
 line(tr("Profile","Perfil"),[profile.body,profile.acidity,profile.tannin].some(Boolean)?[tr("Body ","Corpo ")+(profile.body||'—'),tr("acidity ","acidez ")+(profile.acidity||'—'),tr("tannins ","taninos ")+(profile.tannin||'—')].join(', '):null)
 line(tr("Flavors","Aromas"),profile.flavors?.join(', '));line(tr("Pairs with","Harmoniza com"),profile.foodPairings?.join(', '))
 if(!owner.h.user?.is_admin||w.status!=='active')return
 const actions=document.createElement('section');box.append(actions)
 const msg=document.createElement('p');msg.role='status';box.append(msg)
 const act=(title,fn)=>{const b=document.createElement('button');b.textContent=title;b.onclick=fn;actions.append(b);return b}
 function confirmAction(text,fn,success){
 actions.replaceChildren();msg.textContent=text
 act(tr("Confirm","Confirmar"),async()=>{
 if(d.busy)return;d.busy=true;actions.replaceChildren();msg.textContent=tr("Submitting…","Enviando…")
 try{await fn();msg.textContent=success}
 catch(e){msg.textContent=(e.message||tr("Uncertain result.","Resposta incerta."))+tr(" Check inventory before retrying."," Confira o inventário antes de repetir.")}
 finally{d.busy=false;refreshAll(owner)}
 }).className='go'
 act(tr("Cancel","Cancelar"),()=>d.close())
 }
 act(tr("Mark as consumed","Registrar consumo"),()=>confirmAction(tr("Mark this bottle as consumed and free its slot?","Marcar esta garrafa como consumida e liberar a posição?"),()=>owner.h.callService('cellarion','consume_bottle',{bottle_id:w.id,reason:'drank',...(owner.data.entry_id?{entry_id:owner.data.entry_id}:{})}), tr("Consumption recorded.","Consumo registrado.")))
 const layouts=owner.h.states[owner.c.geometry_entity||'sensor.cellarion_extended_racks']?.attributes?.racks||[]
 const racks=owner.data.racks.filter(r=>r.cellar===w.cellar&&layouts.some(g=>g.id===r.id||(!g.id&&g.name===r.name)))
 if(racks.length)act(tr("Move bottle","Mover garrafa"),()=>{
 actions.replaceChildren()
 const rs=document.createElement('select'),ps=document.createElement('select')
 for(const r of racks)rs.add(new Option(r.name,r.id))
 actions.append(rs,ps)
 const next=act(tr("Review move","Revisar mudança"),()=>{
 const pos=Number(ps.value),rack=rs.value
 if(!pos)return
 confirmAction(tr("Move to ","Mover para ")+rs.selectedOptions[0].textContent+tr(" · slot "," · posição ")+pos+'?',async()=>{
 const r=await owner.h.callWS({type:'call_service',domain:'cellarion_extended',service:'place_bottle',service_data:{cellar:w.cellar,bottle:w.id,rack,position:pos,...(w.rack?{source_rack:w.rack,source_position:w.position}:{})},return_response:true})
 if(!r.response?.placed)throw Error(tr("Placement not confirmed.","Posição não confirmada."))},tr("Bottle moved.","Garrafa movimentada."))
 })
 rs.onchange=()=>{
 const r=racks.find(x=>x.id===rs.value),g=layouts.find(x=>x.id===r.id||(!x.id&&x.name===r.name))
 const count=(renderWood(g,[],()=> '#ddd').match(/<button/g)||[]).length
 const used=new Set(owner.data.bottles.filter(b=>b.location?.rack===r.id).map(b=>b.location.position))
 ps.replaceChildren()
 for(let i=1;i<=count;i++)if(!used.has(i)&&!g.disabledPositions?.includes(i))ps.add(new Option(tr("Slot ","Posição ")+i,i))
 next.disabled=!ps.length;msg.textContent=ps.length?'':tr("No empty slots.","Sem vagas disponíveis.")}
 rs.onchange()
 })
}
// Keep diacritics and punctuation used by wine names. Reject noisy lines instead
// of silently turning logos, capacity and alcohol content into registry fields.
const grapeNames=[
 'Teroldego',
 'Chardonnay','Sauvignon Blanc','Cabernet Sauvignon','Cabernet Franc','Merlot','Malbec','Pinot Noir',
 'Pinot Grigio','Pinot Gris','Pinot Blanc','Pinot Meunier','Pinotage','Carménère','Syrah','Shiraz',
 'Tannat','Petit Verdot','Tempranillo','Sangiovese','Nebbiolo','Barbera','Dolcetto','Primitivo',
 'Zinfandel','Grenache','Garnacha','Mourvèdre','Monastrell','Gamay','Bonarda','Carignan','Cinsault',
 'Touriga Nacional','Touriga Franca','Tinta Roriz','Aragonez','Trincadeira','Baga','Alicante Bouschet',
 'Nero d’Avola','Corvina','Rondinella','Montepulciano','Aglianico','Riesling','Gewürztraminer',
 'Chenin Blanc','Viognier','Torrontés','Albariño','Alvarinho','Loureiro','Arinto',
 'Verdejo','Vermentino','Trebbiano','Glera','Moscatel','Moscato','Muscat',
 'Grüner Veltliner','Marsanne','Roussanne','Fiano','Garganega','Sémillon','Tinta Barroca','Arneis'
]
const grapeIndex=new Map(grapeNames.map(g=>[fold(g).replaceAll(' ',''),g]))
function distance(a,b){
 let row=Array.from({length:b.length+1},(_,i)=>i)
 for(let i=0;i<a.length;i++){
 const next=[i+1]
 for(let j=0;j<b.length;j++)next.push(Math.min(next[j]+1,row[j+1]+1,row[j]+Number(a[i]!==b[j])))
 row=next
 }
 return row[b.length]
}
function identifyGrape(key){
 if(grapeIndex.has(key))return {name:grapeIndex.get(key),exact:true}
 // Fragment observed on curved labels. A suggestion always needs a tap.
 if(key.length>=6&&key.length<=9&&key.endsWith('onnay')&&distance(key,'donnay')<=2)return {name:'Chardonnay',exact:false}
 if(key.length>=7&&key.length<=22){
 const tails=[...grapeIndex].filter(([word])=>word.length-key.length<=3&&word.endsWith(key))
 if(tails.length===1)return {name:tails[0][1],exact:false}
 }
 if(key.length<6||key.length>22)return null
 let best=3,match=null
 for(const [word,name] of grapeIndex){
 if(Math.abs(word.length-key.length)>2||word[0]!==key[0])continue
 const diff=distance(key,word)
 if(diff>(key.length>=10?2:1))continue
 if(diff<best){best=diff;match={name,exact:false}}
 else if(diff===best)match=null
 }
 return match
}
function interpretLabel(lines,known=[]){
 const grapes=new Map(),candidates=[],others=[]
 const producers=new Map(known.filter(x=>typeof x==='string'&&x.trim()).map(x=>[fold(x),x]))
 const generic=/^(?:(?:gran |grand |grande )?reserva|reserve|reserva especial|estate bottled|bottled by|produzido por|vinho branco|branco|rose|vinho fino.*|vinho de mesa.*|white wine|red blend|blend|seco|dry|brut|extra brut|docg?|ig[tp]|denominacion de origen.*|denominacao de origem.*|product of .*|argentina|brasil|brazil|chile|uruguai|uruguay|france|franca|italia|italy|portugal|espanha|spain|mendoza|bordeaux|rioja|douro|toscana|vale dos vinhedos)$/
 for(const raw of lines){
 if(!identifyGrape(fold(raw).replaceAll(' ',''))&&producers.has(fold(raw))){candidates.push({text:producers.get(fold(raw)),score:4});continue}
 const parts=raw.split(/[\s,&/]+/u),rest=[]
 for(let i=0;i<parts.length;){
 let found=null
 for(let count=Math.min(3,parts.length-i);count>0;count--){
 const words=parts.slice(i,i+count).join(' ')
 const key=fold(words).replaceAll(' ','')
 const g=identifyGrape(key)
 if(!g)continue
 if(!g.exact&&count>1&&parts.slice(i,i+count).some(w=>grapeIndex.has(fold(w))))continue
 found={...g,raw:words,count};break
 }
 if(!found){rest.push(parts[i++]);continue}
 if(!grapes.get(found.name)?.exact)grapes.set(found.name,found)
 i+=found.count
 }
 const text=rest.join(' ').replace(/^[\s–.-]+|[\s–.-]+$/g,'')
 const key=fold(text)
 if(key.length<3||!/[a-z]{3}/.test(key))continue
 if(generic.test(key)){others.push(text);continue}
 const score=producers.has(key)?4:/\b(vinicola|vinhedos|vinha|vinas?|bodegas?|chateau|domaine|quinta|adega|cantina|winery|wines|tenuta|finca|familia|vignobles|weingut)\b/.test(key)?3:1
 candidates.push({text:producers.get(key)||text,score})
 }
 candidates.sort((a,b)=>b.score-a.score)
 return {grapes:[...grapes.values()],candidates,others}
}
function showLabelPicks(form,wine,picks,result){
 const add=(title,fn)=>{
 const b=document.createElement('button');b.type='button';b.textContent=title
 b.onclick=()=>{if(wine.value||b.disabled)return;fn();b.disabled=true}
 picks.append(b)
 }
 const title=t=>{const el=document.createElement('strong');el.textContent=t;picks.append(el)}
 const fields=form.elements
 if(result.grapes.length)title(tr('Grapes · tap to confirm','Uvas · toque para confirmar'))
 for(const g of result.grapes){
 add(g.exact?'+ '+g.name:g.raw+' → '+g.name+'?',()=>{
 const values=fields.grapes.value.split(/[,;]/).map(s=>s.trim()).filter(Boolean)
 if(!values.some(v=>fold(v)===fold(g.name)))values.push(g.name)
 fields.grapes.value=values.join(', ')
 })
 }
 for(const [region,country] of result.places||[]){
 add('+ '+[region,country].filter(Boolean).join(' · '),()=>{
 if(!fields.country.value)fields.country.value=country
 if(region&&!fields.region.value&&fold(fields.country.value)===fold(country))fields.region.value=region
 })
 }
 if(result.candidates.length)title(tr('Possible producer or wine name','Possível produtor ou nome do vinho'))
 for(const c of result.candidates){
 const row=document.createElement('span');row.textContent=c.text+(c.title?tr(' · likely wine name',' · provável nome do vinho'):c.likely?tr(' · likely producer',' · provável produtor'):'')
 picks.append(row)
 for(const [key,caption] of [['producer',tr('Producer','Produtor')],['name',tr('Wine name','Vinho')]]){
 const b=document.createElement('button');b.type='button';b.textContent=caption
 b.onclick=()=>{if(!wine.value)fields.namedItem(key).value=c.text}
 row.append(b)
 }
 row.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:5px;align-items:center;overflow-wrap:anywhere'
 }
}

function labelFields(raw){
 const lines=[],years=new Set()
 for(const line of raw.normalize('NFC').split(/\r?\n/)){
   const clean=line.replaceAll('/', ' ').replace(/[\u200b-\u200f\ufeff]/g,'').replace(/\s+/g,' ').trim()
   if(!clean || clean.length>200 || /�|Ã[\u0080-\u00bf]|https?:|www\.|\b(?:ml|abv|vol|sulfitos|sulfites)\b|\d\s*%/iu.test(clean))continue
   const year=clean.match(/\b(?:19|20)\d{2}\b/g)||[]
   for(const y of year)if(+y<=new Date().getFullYear())years.add(y)
   const name=clean.replace(/\b(?:19|20)\d{2}\b/g,'').replace(/^[\s|:•-]+|[\s|:•-]+$/g,'').trim()
   if(!/^[\p{L}\p{M}\d .,'’&()ºª–-]+$/u.test(name)||!/[\p{L}]{3}/u.test(name))continue
   if(/(.)\1{3,}/u.test(name)||/^(safra|vintage|vinho|wine|tinto|red wine|vinho tinto|produto de .*)$/i.test(name))continue
   if(!lines.includes(name))lines.push(name)
 }
 return {lines,year:years.size===1?[...years][0]:''}
}
function repairSpacedText(raw){
 // With no bounding boxes, only join runs of three or more single letters.
 return raw.replace(/(?<![\p{L}\d])\p{L}(?: \p{L}){2,}(?![\p{L}\d])/gu,m=>m.replaceAll(' ','')).replace(/ {2,}/g,' ')
}
const winePlaces=[
 ['Mendoza','Argentina'],['Valle de Uco','Argentina'],['Salta','Argentina'],['Patagonia','Argentina'],
 ['Serra Gaúcha','Brasil'],['Vale dos Vinhedos','Brasil'],['Campanha Gaúcha','Brasil'],
 ['Maipo','Chile'],['Colchagua','Chile'],['Casablanca','Chile'],['Canelones','Uruguay'],
 ['Bordeaux','France'],['Bourgogne','France'],['Champagne','France'],['Rhône','France'],
 ['Rioja','Spain'],['Ribera del Duero','Spain'],['Douro','Portugal'],['Alentejo','Portugal'],
 ['Piemonte','Italy'],['Toscana','Italy'],['Veneto','Italy'],['Napa Valley','United States']
]
function isLabelFinePrint(text){
 return /\b(barricas?|carvalho|valhos?|americano|frances|vinhedo|garrafas?|meses|lote|parcela|uso|safra|abv|volume|oak|barrels?|months|bottles?|single parcel|single parcei)\b/.test(fold(text))||/\d\s*%/.test(text)
}

function labelMatches(lines,options){
 const tokens=new Set(fold(lines.join(' ')).split(' ').filter(t=>t.length>=3))
 return Array.from(options).filter(o=>o.value&&!o.value.startsWith('existing:')).map(o=>{
 const words=new Set(fold(o.textContent).split(' ').filter(t=>t.length>=3))
 const hits=[...words].filter(t=>tokens.has(t))
 return {o,score:hits.length>=2?hits.length+hits.length/words.size:0}
 }).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.o)
}
function normalizePrice(payload,rate){
 const value=String(payload.price??'').trim().replace(',','.')
 if(!value){delete payload.price;delete payload.currency;return ''}
 if(!/^\d+(?:\.\d{1,2})?$/.test(value))throw Error(tr('Check the price.','Confira o preço.'))
 payload.price=value
 if(payload.currency!=='BRL')return ''
 const fx=String(rate).trim().replace(',','.')
 if(!/^\d+(?:\.\d{1,8})?$/.test(fx)||Number(fx)<=0)throw Error(tr('Enter BRL per USD.','Informe quantos reais equivalem a US$ 1.'))
 const [a,b='']=value.split('.'),[u,v='']=fx.split('.')
 const cents=BigInt(a+b.padEnd(2,'0')),divisor=BigInt(u+v)
 const usd=(cents*10n**BigInt(v.length)+divisor/2n)/divisor
 if(cents>0n&&!usd)throw Error(tr('Check the exchange rate.','Confira a cotação.'))
 payload.price=String(usd/100n)+'.'+String(usd%100n).padStart(2,'0')
 payload.currency='USD'
 return 'BRL '+value+' ÷ '+fx+' → '
}
function nativeLabel(text,known){
 const lines=text.slice(0,6000).split(/\r?\n/).map(line=>repairSpacedText(line.trim())).filter(Boolean)
 const clean=labelFields(lines.join('\n')).lines
 const parsed=interpretLabel(clean.filter(line=>!isLabelFinePrint(line)),known)
 parsed.lines=clean
 parsed.places=winePlaces.filter(([region])=>clean.some(line=>fold(line)===fold(region)))
 parsed.candidates=parsed.candidates.filter(c=>!parsed.places.some(([r])=>fold(r)===fold(c.text))).slice(0,8)
 const years=new Set()
 for(const line of lines){
  if(/\b(desde|since|established|fundada|est|founded)\b/.test(fold(line)))continue
  for(const hit of line.matchAll(/\b(?:19|20)\d{2}\b/g))if(+hit[0]<=new Date().getFullYear())years.add(hit[0])
 }
 return {...parsed,years:[...years]}
}
function nativeLabelUI(form,wine,known,owner){
 if(!owner.h.user?.is_admin)return
 const box=document.createElement('details'),heading=document.createElement('summary')
 heading.textContent=tr('iPhone · Scan by notification','iPhone · Ler por notificação')
 const results=document.createElement('div')
 results.style.cssText='display:grid;gap:8px;margin-top:10px'
 box.append(heading)
 wine.parentElement.before(box)
 const clear=()=>results.replaceChildren()
 form.addEventListener('reset',()=>{clear();box.open=false;box.hidden=false})
 wine.addEventListener('change',()=>{box.hidden=!!wine.value;clear()})
 form.elements.cellar.addEventListener('change',clear)
 shortcutReceiver(owner,form,wine,box,text=>{
  clear()
  if(wine.value)return
  const raw=document.createElement('details'),title=document.createElement('summary'),body=document.createElement('div')
  title.textContent=tr('Recognized text','Texto reconhecido')
  body.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere'
  body.textContent=text;raw.append(title,body)
  const parsed=nativeLabel(text,known)
  for(const year of parsed.years){
   const button=document.createElement('button')
   button.type='button';button.textContent=tr('Confirm vintage · ','Confirmar safra · ')+year
   button.onclick=()=>{if(!wine.value)form.elements.vintage.value=year}
   results.append(button)
  }
  for(const opt of labelMatches(parsed.lines,wine.options)){
   const pick=document.createElement('button')
   pick.type='button';pick.textContent=tr('Existing wine · ','Rótulo existente · ')+opt.textContent
   pick.onclick=()=>{wine.value=opt.value;wine.dispatchEvent(new Event('change'));clear()}
   results.append(pick)
  }
  showLabelPicks(form,wine,results,parsed)
  if(!results.childElementCount)results.textContent=tr('Review the text and fill the fields manually.','Confira o texto e preencha os campos manualmente.')
  results.append(raw)
 })
 box.append(results)
}

function shortcutReceiver(owner,form,wine,box,apply){
 const cellar=form.elements.cellar,dest=owner.c.dest
 const status=document.createElement('small')
 const panel=document.createElement('div'),target=document.createElement('select'),notify=document.createElement('button'),notice=document.createElement('small')
 panel.style.cssText='display:grid;gap:8px;margin:10px 0'
 const devices=Object.keys(owner.h.services?.notify||{}).filter(k=>k.startsWith('mobile_app_'))
 for(const value of ['',...devices]){
  const opt=document.createElement('option')
  opt.value=value;opt.textContent=value||tr('Choose your iPhone','Escolha seu iPhone')
  target.append(opt)
 }
 notify.type='button'
 notify.textContent=tr('Send camera notification','Fotografar por notificação · retorno automático')
 notify.disabled=true
 target.onchange=()=>{notify.disabled=!target.value}
 panel.append(target,notify,notice)
 if(!devices.length){
  notice.textContent=tr('No mobile_app notification service found.','Nenhuma ação notify.mobile_app encontrada.')
 }
 box.append(panel,status)
 status.style.display='block'
 const key=()=>JSON.stringify(['ce-ocr',owner.h.user.id,cellar.value,dest?.id,dest?.position])
 let active,timer
 function stop(){
  clearTimeout(timer)
  if(active)try{if(sessionStorage.getItem(active.key)===JSON.stringify(active))sessionStorage.removeItem(active.key)}catch{}
  active=null
  notice.textContent=''
  status.textContent=''
 }
 async function poll(){
  const req=active
  if(!req||!form.isConnected)return
  if(Date.now()>req.until){stop();status.textContent=tr('Reading expired.','Leitura expirada.');return}
  if(req.key!==key()){stop();return}
  if(!document.hidden){
   try{
    const result=await owner.h.callWS({type:'cellarion_extended/ocr_result',request_id:req.id})
    if(req!==active||!form.isConnected)return
    if(result.error){
     stop()
     status.textContent=result.error==='empty'?tr('Shortcut returned no text. End with Extract Text.','O atalho voltou sem texto. Termine com Extrair Texto da Imagem.'):result.error==='cancelled'?tr('Cancelled.','Leitura cancelada.'):tr('Shortcut failed.','Erro na execução do atalho.')
     return
    }
    if(!result.text)status.textContent=tr('HA connected · no text received. ','HA conectado · nenhum texto recebido. ')+Math.max(0,Math.ceil((req.until-Date.now())/1000))+' s'
    if(result.text){
     stop()
     apply(result.text)
     status.textContent=tr('Text received. Review the suggestions.','Texto recebido. Confira as sugestões.')
     return
    }
   }catch{
    if(req===active)status.textContent=tr('Waiting for HA connection…','Aguardando conexão com o HA…')
   }
  }
  if(req===active)timer=setTimeout(poll,1500)
 }
 function begin(){
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
  active={key:key(),id,until:Date.now()+300000}
  try{sessionStorage.setItem(active.key,JSON.stringify(active))}catch{}
  status.textContent=tr('Waiting for Cellarion OCR…','Aguardando o atalho Cellarion OCR…')
  timer=setTimeout(poll,1500)
 }
 notify.onclick=async()=>{
  if(!devices.includes(target.value)||wine.value||form.querySelector('fieldset').disabled){
   notice.textContent=tr('Select your phone and New wine.','Selecione seu iPhone e Novo rótulo.')
   return
  }
  if(active)stop()
  begin()
  const req=active
  if(!req)return
  notify.disabled=target.disabled=true
  try{
   const ack=await owner.h.callWS({type:'cellarion_extended/ocr_result',request_id:req.id,start:true})
   if(active!==req)return
   if(!ack?.ready){
    stop()
    notice.textContent=tr('Update integration and restart HA.','Atualize a integração para 1.0.1 e reinicie o HA.')
    return
   }
   await owner.h.callWS({type:'call_service',domain:'notify',service:target.value,service_data:{
    message:tr('Tap to photograph a wine label','Toque para fotografar o rótulo'),
    data:{shortcut:{name:'Cellarion OCR',request_id:req.id}}
   }})
   if(active===req)notice.textContent=tr('Tap the notification on your iPhone.','Toque na notificação do iPhone. Confira a Central de Notificações.')
  }catch{
   if(active===req)stop();else return
   notice.textContent=tr('Could not send notification. Check HA permissions.','Falha ao enviar. Confira as permissões do HA.')
  }finally{notify.disabled=target.disabled=false}
 }
 for(const [el,event] of [[form,'reset'],[cellar,'change'],[wine,'change'],[form,'submit']])el.addEventListener(event,stop)
 try{
  active=JSON.parse(sessionStorage.getItem(key()))
  if(active){
   box.open=true
   timer=setTimeout(poll,200)
  }
 }catch{}
}


function searchLabels(options,wines,query){
 const words=fold(query).split(' ').filter(Boolean)
 if(!words.length)return []
 return Array.from(options).filter(option=>{
  if(!option.value)return false
  const w=wines[option.value]
  const text=fold([option.textContent,w?.name,w?.displayName,w?.producer].filter(Boolean).join(' '))
  return words.every(word=>text.includes(word))
 }).sort((a,b)=>Number(a.value.startsWith('existing:'))-Number(b.value.startsWith('existing:')))
}

function wineSearch(form,wine,wines){
 const label=document.createElement('label'),input=document.createElement('input'),results=document.createElement('div')
 label.textContent=tr('Find an existing wine','Buscar rótulo existente')
 input.type='search';input.autocomplete='off'
 input.placeholder=tr('Producer or wine name','Produtor ou nome do vinho')
 results.style.cssText='display:grid;gap:6px'
 results.setAttribute('aria-live','polite')
 label.append(input)
 wine.parentElement.before(label,results)
 const clear=()=>{input.value='';results.replaceChildren()}
 form.addEventListener('reset',clear)
 wine.addEventListener('change',clear)
 input.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()}
 input.oninput=()=>{
  results.replaceChildren()
  if(!fold(input.value))return
  const matches=searchLabels(wine.options,wines,input.value)
  if(!matches.length)results.textContent=tr('No matches.','Nenhum rótulo encontrado.')
  let shown=0
  const more=document.createElement('button')
  more.type='button'
  more.onclick=()=>{
   more.remove()
   for(const option of matches.slice(shown,shown+8)){
   const pick=document.createElement('button')
   pick.type='button';pick.textContent=option.textContent
   pick.style.cssText='text-align:left;white-space:normal;overflow-wrap:anywhere'
   pick.onclick=()=>{
    wine.value=option.value
    wine.dispatchEvent(new Event('change'))
   }
   results.append(pick)
   shown++
   }
   if(shown<matches.length){
    more.textContent=tr('Show more','Mostrar mais')+' · '+shown+'/'+matches.length
    results.append(more)
   }
  }
  more.onclick()
 }
}
