import {ingredientAsset} from "../art/worktop.mjs"

const areas=["左上","右上","左下","右下"]
const covered=(mask,i)=>Boolean(mask & (1<<i))
export function coatingHint(mask){
 const missing=areas.filter((_,i)=>!covered(mask,i))
 return "裹粉 "+(4-missing.length)+"/4"+(missing.length?" · 待裹 "+missing.join("、"):"")
}

export function installCoating(root,onStroke,options){
 const pads=new WeakMap()
 let held=null,frame=0
 function place(pad){
  pad.button.style.left=pad.x*100+"%"
  pad.button.style.top=pad.y*100+"%"
 }
 function cancel(){
  if(!held)return
  const {pad,pointer}=held
  held=null
  cancelAnimationFrame(frame);frame=0;place(pad)
  pad.button.classList.remove("rubbing")
  pad.button.setAttribute("aria-pressed","false")
  if(pointer!==null && pad.button.hasPointerCapture(pointer))pad.button.releasePointerCapture(pointer)
 }
 function take(pad,pointer,previous){
  held={pad,pointer,previous}
  pad.button.classList.add("rubbing")
  pad.button.setAttribute("aria-pressed","true")
 }
 function drawPosition(pad,x,y){
  pad.x=x;pad.y=y
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;place(pad)})
 }
 function stroke(point){
  const {pad,previous}=held
  held.previous=point
  if(!point)return
  drawPosition(pad,point.x,point.y)
  if(previous && (previous.x!==point.x || previous.y!==point.y)){
   onStroke({type:"CoatIngredient",orderId:pad.orderId,itemIndex:pad.itemIndex,stepIndex:pad.stepIndex,
    fromX:previous.x,fromY:previous.y,x:point.x,y:point.y})
  }
 }
 function position(event,bounds){
  if(!bounds.width || !bounds.height)return null
  const x=(event.clientX-bounds.left)/bounds.width,y=(event.clientY-bounds.top)/bounds.height
  return x>=0 && x<=1 && y>=0 && y<=1?{x,y}:null
 }
 root.addEventListener("pointerdown",e=>{
  const button=e.target.closest(".coat-food"),pad=pads.get(button)
  if(!pad||button.disabled||held||!e.isPrimary||e.button!==0)return
  const start=position(e,pad.surface.getBoundingClientRect())
  if(!start)return
  e.preventDefault();button.focus({preventScroll:true});take(pad,e.pointerId,start)
  button.setPointerCapture(e.pointerId)
 },options)
 function track(e){
  if(!held || e.pointerId!==held.pointer)return
  const bounds=held.pad.surface.getBoundingClientRect()
  for(const sample of e.getCoalescedEvents?.()??[]){
   if(!held)break
   stroke(position(sample,bounds))
  }
  if(held)stroke(position(e,bounds))
 }
 root.addEventListener("pointermove",track,options)
 root.addEventListener("pointerup",e=>{if(held?.pointer===e.pointerId){track(e);cancel()}},options)
 root.addEventListener("pointercancel",e=>{if(held?.pointer===e.pointerId)cancel()},options)
 root.addEventListener("lostpointercapture",e=>{if(held?.pointer===e.pointerId&&!held.pad.button.hasPointerCapture(e.pointerId))cancel()},options)
 root.addEventListener("focusout",e=>{if(held?.pointer===null && held.pad.button===e.target)cancel()},options)
 root.addEventListener("keydown",e=>{
  const button=e.target.closest(".coat-food"),pad=pads.get(button)
  if(!pad||button.disabled)return
  if(e.key==="Escape" && held?.pad===pad){e.preventDefault();e.stopPropagation();cancel();return}
  if(held && (held.pad!==pad || held.pointer!==null))return
  if(e.key===" " || e.key==="Enter"){
   e.preventDefault()
   if(!e.repeat){if(held)cancel();else take(pad,null,{x:pad.x,y:pad.y})}
   return
  }
  const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(!held || !direction)return
  e.preventDefault()
  const next=(v,d)=>Math.min(.9,Math.max(.1,v+d*.2))
  stroke({x:next(pad.x,direction[0]),y:next(pad.y,direction[1])})
 },options)
 function sync(unit,order,enabled){
  let surface=unit.querySelector(".flour-surface")
  const job=order?.job
  if(!job?.coating){
   if(surface){
    if(held?.pad.surface===surface)cancel()
    surface.remove()
   }
   return
  }
  const id=order.id
  if(surface && (surface.dataset.id!==id || Number(surface.dataset.item)!==order.itemIndex)){
   if(held?.pad.surface===surface)cancel()
   surface.remove();surface=null
  }
  if(!surface){
   surface=document.createElement("span");surface.className="flour-surface"
   surface.dataset.id=id;surface.dataset.item=String(order.itemIndex)
   const raw=job.stockArt??order.step.move?.prop??"raw"
   const breaded=ingredientAsset(raw==="wing"?"breadedWing":"breaded")
   surface.innerHTML=areas.map(()=>'<i class="flour-area" aria-hidden="true"></i>').join("")+
    '<button type="button" class="coat-food" aria-pressed="false"><img alt="" draggable="false" src="'+ingredientAsset(raw)+'">'+
    areas.map((_,i)=>'<img class="crumb crumb-'+i+'" hidden alt="" draggable="false" src="'+breaded+'">').join("")+'</button><small class="coat-count" aria-hidden="true"></small>'
   unit.append(surface)
   const button=surface.querySelector("button")
   pads.set(button,{button,surface,orderId:id,itemIndex:order.itemIndex,stepIndex:order.stepIndex,x:.5,y:.5})
  }
  const button=surface.querySelector("button"),mask=job.coating.mask
  button.disabled=!enabled
  if(!enabled && held?.pad.surface===surface)cancel()
  if(surface.dataset.mask===String(mask))return
  surface.dataset.mask=String(mask)
  let count=0
  for(let i=0;i<4;i++){
   const done=covered(mask,i)
   surface.children[i].classList.toggle("coated",done)
   button.children[i+1].hidden=!done
   if(done)count++
  }
  const ticket="#"+String(order.number).padStart(2,"0")
  surface.querySelector(".coat-count").textContent=ticket+" · "+count+"/4"
  button.setAttribute("aria-label",ticket+" "+coatingHint(mask)+"。按住食材拖过粉盘，或用空格拿起、方向键移动。")
 }
 return {sync,cancel}
}
