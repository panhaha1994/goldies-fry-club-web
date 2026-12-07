import {drinkMenu,iceMenu,ingredientAsset,drawNozzle} from "../art/worktop.mjs"
import {surface} from "../art/ink.mjs"
import {esc} from "./presenter.mjs"

const badges=new Map()
function nozzleArt(art){
 if(!badges.has(art))badges.set(art,surface(10,15,c=>drawNozzle(c,art),5).toDataURL())
 return badges.get(art)
}

export function installDrinkMachine(root,getStock,onMove,options){
 const panel=document.createElement("dialog")
 panel.className="drink-machine";panel.setAttribute("aria-labelledby","drink-machine-title")
 root.append(panel)
 let station="tap",snapshot,request,opener,pointer=null,source=null,origin,moved=false,suppressClick=false
 const cup=()=>panel.querySelector(".drink-cup")
 const hint=msg=>{panel.querySelector("[role=status]").textContent=msg}
 function release(){
  if(pointer==null)return
  const el=source,id=pointer
  pointer=null;el.style.transform="";el.classList.remove("pour-drag")
  if(el.hasPointerCapture(id))el.releasePointerCapture(id)
  panel.querySelector(".aim")?.classList.remove("aim")
 }
 function close(){
  release()
  if(panel.open){panel.close();opener?.focus({preventScroll:true})}
  request=null
 }
 function open(button,target="tap",held){
  station=target
  const ice=target==="iceCreamMachine"
  panel.classList.toggle("ice-machine",ice)
  opener=button
  const row=getStock().find(r=>r.id==="cup" && r.targetId===target)
  const command=held??row?.command
  const ticket=(snapshot.workOrders??snapshot.orders).find(o=>o.id===command?.orderId)
  const menuId=command?.menuId??ticket?.items[command?.itemIndex]
  const drinks=ice?iceMenu(snapshot.menu):drinkMenu(snapshot.menu)
  const drink=drinks.find(m=>m.id===menuId)
  request=drink?.unlocked?{command,drink}:null
  panel.innerHTML='<header class="drink-nameplate"><img alt="" draggable="false" src="'+ingredientAsset("cup")+'"><h2 id="drink-machine-title">'+(ice?"冰淇淋机":"饮品机")+'</h2><button type="button" data-dismiss>收起</button></header><div class="drink-bank">'+drinks.map(m=>
   '<button type="button" data-outlet="'+esc(m.id)+'" '+(m.unlocked?"":"disabled")+'><img alt="" draggable="false" src="'+nozzleArt(m.unlocked?m.art:"locked")+'"><b>'+esc(m.flavorName??m.name)+'</b>'+(m.unlocked?"":"<small>未购</small>")+'</button>').join("")+'</div><button type="button" class="drink-cup" aria-label="空纸杯"><img alt="" draggable="false" src="'+ingredientAsset("cup")+'"></button><p role="status"></p>'
  hint(drink?"点击「"+drink.name+"」，或把空杯拖到对应出口。":row?.detail||(station==="iceCreamMachine"?"当前没有待接的冰淇淋。":"当前没有待接的饮品。"))
  panel.showModal()
 }
 function pour(id){
  if(!request){hint((station==="iceCreamMachine"?"当前没有待接的冰淇淋。":"当前没有待接的饮品。"));return}
  if(id!==request.drink.id){hint("请对准「"+request.drink.name+"」的出口。");return}
  const command=request.command
  if(onMove({...command,to:station,outletMenuId:id}))close()
  else hint("工位或小票已更新，请收起后重新查看。")
 }
 panel.addEventListener("click",e=>{
  if(suppressClick && e.detail){suppressClick=false;return}
  if(e.target.closest("[data-dismiss]"))close()
  const nozzle=e.target.closest("[data-outlet]")
  if(nozzle)pour(nozzle.dataset.outlet)
 },options)
 panel.addEventListener("keydown",e=>{
  if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close()}
 },options)
 panel.addEventListener("cancel",e=>{e.preventDefault();close()},options)
 panel.addEventListener("pointerdown",e=>{
  if(!e.isPrimary || e.button!==0 || pointer!==null || !request)return
  source=e.target.closest(".drink-cup,[data-outlet]")
  if(!source)return
  pointer=e.pointerId;origin=[e.clientX,e.clientY];moved=false;suppressClick=false
  source.setPointerCapture(pointer)
 },options)
 const hit=e=>{
  const selector=source===cup()?"[data-outlet]":".drink-cup"
  return [...panel.querySelectorAll(selector)].find(el=>{
   const r=el.getBoundingClientRect()
   return e.clientX>=r.left && e.clientX<=r.right && e.clientY>=r.top && e.clientY<=r.bottom
  })
 }
 panel.addEventListener("pointermove",e=>{
  if(e.pointerId!==pointer)return
  const x=e.clientX-origin[0],y=e.clientY-origin[1]
  if(!moved && Math.hypot(x,y)<6)return
  moved=true;source.classList.add("pour-drag");source.style.transform='translate('+x+'px,'+y+'px)'
  panel.querySelector(".aim")?.classList.remove("aim");hit(e)?.classList.add("aim")
 },options)
 panel.addEventListener("pointerup",e=>{
  if(e.pointerId!==pointer)return
  const target=hit(e),id=source.dataset.outlet??target?.dataset.outlet
  suppressClick=moved;release()
  if(moved && target && id)pour(id)
 },options)
 for(const event of ["pointercancel","lostpointercapture"])panel.addEventListener(event,e=>{if(e.pointerId===pointer)release()},options)
 return {open,close,update(s){if(snapshot?.phase!==s.phase && panel.open)close();snapshot=s}}
}
