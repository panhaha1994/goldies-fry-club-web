import {counterAsset,ingredientAsset} from "../art/worktop.mjs"
import {equipmentLevel} from "../art/equipment-finishes.mjs"
import {esc} from "./presenter.mjs"
import {coverageHint,installCoverage} from "./coverage.mjs"

const names={stock:"冷藏料盘",board:"裹粉砧板",fryer:"黄金炸锅",rack:"沥油架",shaker:"香料台",tap:"饮品机",iceCreamMachine:"冰淇淋机",bench:"拼盒台",bag:"装袋口",pass:"取餐铃"}
export const zoneName=(id,tools=[])=>names[id]||tools.find(t=>t.id===id)?.name||id
export function stockInstruction(o,tools){
 const move=o?.step?.move
 if(o?.job || move?.from!=="stock")return ""
 const destination=(move.ingredientId?"#"+String(o.number).padStart(2,"0")+" 的":"")+zoneName(move.to,tools)
 return "从冷藏料盘拖出"+move.name+" → "+destination
}
const burgerPatties={burger:"breadedPatty",beefBurger:"cookedBeefPatty"}
function platedArt(s,o){
 const patty=burgerPatties[o.items[o.itemIndex]]
 if(patty && o.stepIndex<=o.recipe.findIndex(step=>step.command==="AssembleOrder"))return patty
 return s.menu.find(m=>m.id===o.items[o.itemIndex])?.art??"drumstick"
}
function contents(s,o,station){
 if(station==="bench" && o?.restingTool===station)return o.move?.ingredientId?burgerPatties[o.items[o.itemIndex]]:platedArt(s,o)
 if(station==="shaker" && o?.move?.from===station)return platedArt(s,o)
 if(o?.hold?.toolId===station)return "basket"
 if(o?.job?.toolId===station){
  if(o.job.stockArt)return o.job.stockArt
  if(o.job.command==="CompleteCooking" || o.job.command==="PackOrder")return platedArt(s,o)
  if(o.job.command==="StartCooking")return "basket"
  return o.step.move?.prop==="dish"?platedArt(s,o):o.step.move?.prop
 }
 return null
}
function updateLayers(unit,order){
 const next=order?.restingTool==="bench" && order.move?.ingredientId
 let stack=unit.querySelector(".burger-layers")
 if(!next){stack?.remove();return}
 if(!stack){stack=document.createElement("span");stack.className="burger-layers";unit.append(stack)}
 const key=order.id+"/"+order.stepIndex
 if(stack.dataset.step===key)return
 stack.dataset.step=key
 const layers=order.recipe.slice(0,order.stepIndex).filter(step=>step.move?.ingredientId)
 const label="#"+String(order.number).padStart(2,"0")+" 待"+order.move.name
 stack.innerHTML=layers.map(step=>'<img alt="" src="'+ingredientAsset(step.move.prop)+'">').join("")+'<small>'+esc(label)+'</small>'
}
function zoneIds(tools){
 const order=tools.filter(t=>t.unlocked).map(t=>t.id)
 return ["stock",...order.filter(t=>t==="board"||t==="fryer"),"rack",...order.filter(t=>!["board","fryer","bag"].includes(t)),...order.filter(t=>t==="bag"),"pass"]
}
export function stockBin(row){
 return '<button type="button" class="stockbin" data-stock="'+esc(row.id)+'" aria-describedby="linestatus"><img alt="" draggable="false" src="'+ingredientAsset(row.art)+'"><b>'+esc(row.name)+'</b></button>'
}
export function installWorktop(root,onMove,notify,getStock,options,onClose,onSelect){
 const coverage=installCoverage(root,onMove,options)
 const equipment=root.querySelector("#equipment"),piece=root.querySelector("#piece")
 const bins=document.createElement("div")
 bins.id="stockbins";bins.className="stockgrid";bins.hidden=true
 bins.setAttribute("role","group");bins.setAttribute("aria-label","冷藏原料")
 root.append(bins)
 const status=document.getElementById("linestatus"),timing=document.getElementById("timing")
 const ghost=new Image();ghost.className="dragghost";ghost.alt="";ghost.hidden=true;document.body.append(ghost)
 let layout="",stateKey="",slots=new Map(),active=null,drag=null,choice=null,lastHint=""
 let trayOpen=false,stockRows=[],held=null,sourceButton=null,currentStockHint="",nextLayer=""
 function hint(value){if(value!==lastHint){status.textContent=value;lastHint=value}}
 let hover=null,frame=0,settling=null,pendingSource=null
 const reduced=matchMedia("(prefers-reduced-motion: reduce)")
 function setOver(id){
  if(hover===id)return
  slots.get(hover)?.classList.remove("over")
  hover=id
  slots.get(id)?.classList.add("over")
 }
 function cancel(){
  const captured=drag?.id
  const button=sourceButton
  if(held?.command){
   const target=slots.get(held.to)
   target?.classList.remove("stocktarget")
   target?.querySelector(".stockslot")?.classList.remove("stockslot")
  }
  drag=null;choice=null;held=null;sourceButton=null
  cancelAnimationFrame(frame);frame=0
  settling?.cancel();settling=null
  ghost.hidden=true
  root.classList.remove("carrying","pointercarry","returning")
  button?.classList.remove("lifted")
  if(captured!==undefined && button?.hasPointerCapture(captured))button.releasePointerCapture(captured)
  if(pendingSource){pendingSource.append(piece);pendingSource=null}
  setOver(null)
 }
 function refreshTray(){
  const bay=slots.get("stock")
  if(!bay)return
  bay.classList.toggle("expanded",trayOpen)
  bay.querySelector(".stockopen").setAttribute("aria-expanded",String(trayOpen))
  bins.hidden=!trayOpen
  if(!trayOpen)return
  stockRows=getStock()
  const draft=stockRows.some(row=>row.command?.type==="StartPrep")
  const roster=String(draft)+stockRows.map(row=>row.id).join("|")
  if(bins.dataset.roster!==roster){bins.innerHTML=(draft?"":'<button type="button" class="mini tray-prep" data-view="prep">自由备餐 · 选菜和口味</button>')+stockRows.map(stockBin).join("");bins.dataset.roster=roster}
  for(const button of bins.querySelectorAll("[data-stock]")){
   const row=stockRows.find(r=>r.id===button.dataset.stock)
   button.title=row.name+" · "+row.detail+(row.command?" → "+zoneName(row.targetId):"")
   button.setAttribute("aria-label",button.title)
  }
 }
 function closeTray(){
  coverage.cancel();cancel();trayOpen=false;onClose();refreshTray()
 }
 function pickSource(button){
  if(button===piece)return active
  const row=trayOpen && stockRows.find(r=>r.id===button?.dataset.stock)
  if(!row)return null
  if(!row.command){notify(row.detail);return null}
  return {from:"stock",to:row.targetId,name:row.name,orderId:row.command.orderId,command:row.command}
 }
 function sourceForInput(target){
  const button=target.closest("#piece,[data-stock],[data-pickup]")
  if(!button?.hasAttribute("data-pickup"))return button
  const id=button.dataset.pickup
  onSelect(id)
  return active?.orderId===id && !piece.hidden?piece:null
 }
 function lift(button,move){
  held=move;sourceButton=button;button.classList.add("lifted")
  if(move.command){
   const target=slots.get(move.to)
   target?.classList.add("stocktarget")
   if(move.orderId)target?.querySelector('.unit[data-order-id="'+CSS.escape(move.orderId)+'"]')?.classList.add("stockslot")
  }
 }
 const at=(x,y)=>document.elementFromPoint(x,y)?.closest("[data-zone]")?.dataset.zone
 const raised=(x,y)=>`translate3d(${x}px,${y}px,0) translate(-50%,-82%) rotate(-6deg)`
 function follow(){
  frame=0
  if(!drag)return
  ghost.style.transform=raised(drag.x,drag.y)
  setOver(at(drag.x,drag.y))
 }
 function drop(to,point){
  const move=held,source=sourceButton
  const hadFocus=document.activeElement===source
  const unit=point && document.elementFromPoint(point.x,point.y)?.closest(".unit")
  // The common counter surface and the seam between lanes belong to the
  // held ticket. Only an explicit drop inside a different occupied lane fails.
  const other=unit?.dataset.orderId && unit.dataset.orderId!==move?.orderId
  const rect=other && unit.getBoundingClientRect()
  const onOther=rect && point.x>rect.left+rect.width*.15 && point.x<rect.right-rect.width*.15
  cancel()
  if(!move)return
  let ok=false
  if(!to)notify("按住物品，拖到标有箭头的台面再松手。")
  else if(move.command && to!==move.to)notify("放错了，请把"+move.name+"拖到"+zoneName(move.to)+"。")
  else if(move.command?.type==="StartPrep" && onOther)notify("请放到空闲的设备上。")
  else if(move.command)ok=onMove({...move.command,to,targetOrderId:onOther?unit.dataset.orderId:move.orderId})
  else ok=onMove({type:"MoveIngredient",orderId:move.orderId,itemIndex:move.itemIndex,stepIndex:move.stepIndex,from:move.from,to,targetOrderId:to==="bench" && onOther?unit.dataset.orderId:move.orderId})
  if(ok && move.command){
   if(move.command.type==="StartPrep")move.orderId=ok
   if(!nextLayer)closeTray()
   const flour=slots.get(to)?.querySelector('.flour-surface[data-id="'+CSS.escape(move.orderId)+'"] .coat-food')
   hint(nextLayer?currentStockHint:flour?"按住食材，在粉盘四个区域来回裹粉。":move.name+"已放到"+zoneName(to)+"。")
   if(hadFocus&&!nextLayer)(flour??slots.get("stock")?.querySelector(".stockopen"))?.focus({preventScroll:true})
  }else if(ok && to==="shaker" && hadFocus){
   const pan=slots.get(to)?.querySelector('.season-surface[data-id="'+CSS.escape(move.orderId)+'"]')
   pan?.querySelector('.season-bottle:not(:disabled),.bottle-rack:not([hidden]) button')?.focus({preventScroll:true})
  }
  const bay=slots.get(ok?to:move.from)
  if(!bay||!root.isConnected||document.querySelector("dialog[open]"))return
  if(!point||reduced.matches){
   bay.querySelector(".plaque").animate([{backgroundColor:ok?"#acd7ac":"#f4b898"},{}],{duration:180})
   return
  }
  const placed=ok && bay.querySelector('.unit[data-order-id="'+CSS.escape(move.orderId)+'"]')
  const target=(ok?(placed||bay):source).getBoundingClientRect()
  const x=target.left+target.width/2,y=target.top+target.height*.49
  ghost.hidden=false
  if(!ok && !move.command)root.classList.add("returning")
  settling=ghost.animate([{transform:raised(point.x,point.y)},
   {transform:`translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(.78)`}],
   {duration:ok?120:180,easing:"cubic-bezier(.2,.75,.35,1)",fill:"forwards"})
  settling.onfinish=()=>{ghost.hidden=true;root.classList.remove("returning");settling?.cancel();settling=null}
 }
 root.addEventListener("pointerdown",e=>{
  if(e.button!==0 || !e.isPrimary)return
  if(drag && drag.id!==e.pointerId && sourceButton?.hasPointerCapture(drag.id))return
  const switched=!!e.target.closest("[data-pickup]")
  const button=sourceForInput(e.target)
  if(!button)return
  const move=pickSource(button)
  if(!move)return
  e.preventDefault();cancel();button.focus({preventScroll:true})
  lift(button,move)
  drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,switched}
  button.setPointerCapture(e.pointerId);root.classList.add("carrying","pointercarry")
  ghost.src=button.querySelector("img").src;ghost.hidden=false;follow()
 },options)
 root.addEventListener("pointermove",e=>{
  if(e.pointerId!==drag?.id)return
  drag.x=e.clientX;drag.y=e.clientY
  if(!frame)frame=requestAnimationFrame(follow)
 },options)
 root.addEventListener("pointerup",e=>{
  if(e.pointerId!==drag?.id)return
  const moved=Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5
  if(!moved && (held?.command || drag.switched)){cancel();return}
  drop(moved?at(e.clientX,e.clientY):null,{x:e.clientX,y:e.clientY})
 },options)
 root.addEventListener("lostpointercapture",e=>{if(drag?.id===e.pointerId&&!sourceButton?.hasPointerCapture(e.pointerId))cancel()},options)
 root.addEventListener("pointercancel",e=>{if(drag?.id===e.pointerId)cancel()},options)
 root.addEventListener("focusout",e=>{if(choice!==null && sourceButton===e.target)cancel()},options)
 root.addEventListener("keydown",e=>{
  if(e.key==="Escape" && (choice!==null||drag||trayOpen)){
   e.preventDefault();e.stopPropagation()
   if(held)cancel()
   else {closeTray();slots.get("stock")?.querySelector(".stockopen").focus()}
   hint(trayOpen?"按住原料，拖到对应工位。":"点开冷藏料盘取料。");return
  }
  if(drag || e.repeat && ["Enter"," "].includes(e.key))return
  if(!["Enter"," ","ArrowLeft","ArrowRight","ArrowDown","ArrowUp"].includes(e.key))return
  if(choice===null && e.key.startsWith("Arrow"))return
  const button=sourceForInput(e.target)
  if(!button)return
  const keys=[...slots.keys()]
  if(["Enter"," "].includes(e.key)){
    e.preventDefault()
    if(choice!==null){drop(keys[choice]);return}
    const move=pickSource(button)
    if(!move)return
    cancel();button.focus({preventScroll:true});lift(button,move)
    choice=keys.indexOf(move.from);root.classList.add("carrying");setOver(keys[choice]);hint("已拿起"+move.name+"。方向键选台面，回车放下。")
  }else if(choice!==null && ["ArrowLeft","ArrowRight","ArrowDown","ArrowUp"].includes(e.key)){
    e.preventDefault();const dir=["ArrowLeft","ArrowUp"].includes(e.key)?-1:1
    choice=(choice+dir+keys.length)%keys.length;setOver(keys[choice]);hint("准备放到"+zoneName(keys[choice])+"，回车确认。")
  }
 },options)
 equipment.addEventListener("click",e=>{
  if(!e.target.closest('[data-zone="stock"]') || e.target.closest(".stockgrid"))return
  const toggle=slots.get("stock")?.querySelector(".stockopen")
  if(!toggle || toggle.disabled)return
  cancel();trayOpen=!trayOpen;if(!trayOpen)onClose();refreshTray()
  hint(currentStockHint||(trayOpen?"按住小票所需的原料，拖到对应工位。":"点开冷藏料盘取料。"))
 },options)
 function render(s,o){
  currentStockHint=stockInstruction(o,s.tools);nextLayer=o?.move?.ingredientId??""
  const levels=new Map(s.tools.map(t=>[t.id,equipmentLevel(t,s.profile)]))
  const ids=zoneIds(s.tools),signature=ids.map(id=>[id,s.stationLoads[id]?.capacity??1,levels.get(id)??1].join("/")).join("|")
  if(layout!==signature){
   cancel();trayOpen=false;piece.hidden=true;root.append(piece);layout=signature
   equipment.innerHTML=ids.map(id=>{
    const count=s.stationLoads[id]?.capacity??1
    const unit='<span class="unit"><img class="machine" alt="" draggable="false" src="'+counterAsset(id,levels.get(id))+'"><img class="inprocess" alt="" draggable="false" hidden></span>'
    const plaque=id==="stock"?'<button type="button" class="plaque stockopen" aria-expanded="false" aria-controls="stockbins">冷藏料盘</button>':'<span class="plaque">'+esc(zoneName(id,s.tools))+'</span>'
    return '<div class="bay'+(count>1 && ["board","shaker"].includes(id)?" multi-manual":"")+'" data-zone="'+esc(id)+'"><div class="devices">'+unit.repeat(count)+'</div>'+plaque+'<span class="busyflag"></span></div>'
   }).join("")
   slots=new Map([...equipment.children].map(el=>[el.dataset.zone,el]))
   equipment.style.setProperty("--cols",String(ids.length===6?6:Math.ceil(ids.length/2)))
  }
  slots.get("stock").querySelector(".stockopen").disabled=s.phase!=="open"
  if(s.phase!=="open")closeTray()
  else if(trayOpen)refreshTray()
  const move=s.phase==="open"?o?.move:null
  const load=move && s.stationLoads[move.from]
  for(const [id,bay] of slots){
   const residents=s.stationLoads[id]?.occupants??[]
   const units=[...bay.querySelector(".devices").children]
   for(const unit of units)if(!residents.includes(unit.dataset.orderId))unit.dataset.orderId=""
   for(const resident of residents)if(!units.some(u=>u.dataset.orderId===resident)){
    const empty=units.find(u=>!u.dataset.orderId)
    if(empty)empty.dataset.orderId=resident
   }
  }
  const sourceUnits=move?[...slots.get(move.from).querySelector(".devices").children]:[]
  const sourceIndex=Math.max(0,sourceUnits.findIndex(u=>u.dataset.orderId===o?.id || (!u.dataset.orderId && !load?.occupants.includes(o?.id))))
  const key=[layout,s.phase,o?.id,o?.itemIndex,o?.stepIndex,o?.job?.start,move?.prop].join(":")
  if(key!==stateKey){
   if(!held?.command)cancel()
   stateKey=key;active=null;piece.hidden=true
   for(const b of slots.values())b.classList.remove("source","destination")
   if(move && move.from!=="stock"){
    const prop=move.prop==="dish"?platedArt(s,o):move.prop
    const name=move.prop==="dish"?(prop==="breadedPatty"?"炸鸡排":s.menu.find(m=>m.id===o.items[o.itemIndex])?.name):move.name
    active={...move,name,orderId:o.id,itemIndex:o.itemIndex,stepIndex:o.stepIndex,hint:"拖动"+name+" → "+zoneName(move.to,s.tools)}
    const source=slots.get(move.from),target=slots.get(move.to)
    if(source && target){
     piece.innerHTML='<img alt="" draggable="false" src="'+ingredientAsset(prop)+'"><span>拿起</span>'
     piece.setAttribute("aria-label","拿起"+name+"，目标"+zoneName(move.to,s.tools));piece.setAttribute("aria-describedby","linestatus")
     source.classList.add("source");piece.hidden=false
    }
   }
  }
  if(move && active){
   const slot=slots.get(move.from).querySelector(".devices").children[sourceIndex]
   // Moving a captured DOM node can interrupt a drag when a neighbouring basket leaves.
   pendingSource=piece.parentElement===slot?null:slot
   if(pendingSource && !drag && choice===null){slot.append(piece);pendingSource=null}
  }
  for(const [id,bay] of slots){
   const load=s.stationLoads[id]
   const occupant=s.orders.find(row=>load?.occupants.includes(row.id))
   const manual=id==="board" && s.orders.some(row=>row.job?.coating)?"手动裹粉":
    id==="shaker" && s.orders.some(row=>row.job?.seasoning)?"手动调味":""
   bay.classList.toggle("has-coverage",Boolean(manual))
   const assembly=occupant?.move?.ingredientId?"待"+occupant.move.name:""
   const flag=occupant?(load.occupants.length+"/"+load.capacity+" · "+(occupant.hold?"待起锅":id==="rack"?"沥油中":manual||assembly||(occupant.restingTool?"待取":"制作中"))):""
   bay.classList.toggle("destination",(active?.to===id || o?.step?.move?.from==="stock" && o.step.move.to===id) && !o?.placementBlock)
   const node=bay.querySelector(".busyflag")
   if(node.textContent!==flag)node.textContent=flag
   const units=bay.querySelector(".devices").children
   for(let i=0;i<units.length;i++){
    const unit=units[i],ticketId=unit.dataset.orderId??""
    unit.classList.toggle("target-ticket",Boolean(ticketId && ticketId===o?.id && o.move?.to===id))
    const ticket=ticketId?s.orders.find(row=>row.id===ticketId):null
    if(id==="fryer"){
     let pickup=unit.querySelector("[data-pickup]")
     if(s.phase==="open" && ticket && ticket.id!==o?.id && ticket.move?.from===id){
      if(!pickup){pickup=document.createElement("button");pickup.type="button";unit.append(pickup)}
      if(pickup.dataset.pickup!==ticket.id){
       pickup.dataset.pickup=ticket.id
       pickup.textContent=(ticket.isPrep?"备餐":"#"+String(ticket.number).padStart(2,"0"))+" 拿起"
       pickup.setAttribute("aria-label",pickup.textContent+"炸篮，目标"+zoneName(ticket.move.to,s.tools))
      }
     }else pickup?.remove()
    }
    if(id==="bench")updateLayers(unit,ticket)
    if(id==="board"||id==="shaker")coverage.sync(unit,ticket,s.phase==="open",ticket?.job?.seasoning?platedArt(s,ticket):null,s.seasonings)
    if(unit.dataset.orderId!==ticketId)unit.dataset.orderId=ticketId
    const layer=unit.querySelector(".inprocess")
    const carryingHere=move?.from===id && sourceIndex===i
    const prop=carryingHere?null:contents(s,ticket,id)
    if(layer.dataset.art!==(prop??"")){
     layer.dataset.art=prop??"";layer.hidden=!prop
     if(prop)layer.src=ingredientAsset(prop)
    }
    unit.classList.toggle("sizzling",id==="fryer" && !!ticket)
   }
  }
  if(!drag && choice===null){
   const next=o?.job && s.orders.find(row=>row.id!==o.id && !row.job && !row.ready && row.stepIndex===0)
   const manual=o?.job?.coating||o?.job?.seasoning
   const working=manual?coverageHint(o.job,o.seasoningRequests?.[o.itemIndex]):o?.job?.toolId==="rack"?"沥油中":o?.job?o.step.label+"中":""
   const idle=s.phase==="ready"?"开门后，点开冷藏料盘取料。":o?"点开冷藏料盘，拖出小票所需的原料。":"等候下一张小票。"
   const directions=o?.job?.seasoning?o.job.seasoning.requiredId&&!o.job.seasoning.selectedId?"。":"。按住香料瓶，在食材上来回撒料。":"。按住食材在粉盘内来回拖动。"
   const draft=trayOpen && stockRows.find(row=>row.command?.type==="StartPrep")
   hint((draft?draft.detail+" · 拖"+draft.name+"到"+zoneName(draft.targetId):"")||o?.placementBlock||currentStockHint||(trayOpen?"按住小票所需的原料，拖到对应工位。":active?.hint||(manual?working+directions:next?working+"，点 #"+String(next.number).padStart(2,"0")+" 小票可先备料。":working||idle)))
  }
 }
 function updateTiming(o,job){
  const value=o?.pickup?(o.pickup.remaining>0?"最佳起锅还剩 "+(o.pickup.remaining/1000).toFixed(1)+" 秒":"起锅已晚 · 品质 "+Math.round(o.pickup.quality)):(job?(job.seasoning?"调味进度 ":job.coating?"裹粉进度 ":"工序进度 ")+Math.round((o?.progress??0)*100)+"%":"")
  if(timing.textContent!==value)timing.textContent=value
  timing.classList.toggle("late",Boolean(o?.pickup && o.pickup.remaining<0))
 }
 return {render,updateTiming,openTray(){
  cancel();trayOpen=true;refreshTray()
  const row=stockRows[0]
  if(row){hint(row.detail+" · 拖"+row.name+"到"+zoneName(row.targetId));bins.querySelector("[data-stock]")?.focus()}
 },cancel(){coverage.cancel();cancel()},closeTray,dispose(){coverage.cancel();cancel();ghost.remove()}}
}
