import {bottleArt,ingredientAsset,seasoningAsset} from "../art/worktop.mjs"

const areas=["左上","右上","左下","右下"]
const covered=(mask,i)=>Boolean(mask & (1<<i))
export function coverageHint(job,request){
 if(job.seasoning?.requiredId && job.seasoning.selectedId!==job.seasoning.requiredId)
  return request?"请选择"+request.name+"瓶":"请按小票选择香料瓶"
 const mask=(job.seasoning??job.coating).mask
 const missing=areas.filter((_,i)=>!covered(mask,i))
 const label=job.seasoning?"调味":"裹粉",remaining=job.seasoning?"待撒":"待裹"
 return label+" "+(4-missing.length)+"/4"+(missing.length?" · "+remaining+" "+missing.join("、"):"")
}

function image(src,classes=""){
 return '<img alt="" draggable="false" class="'+classes+'" src="'+src+'">'
}
function overlays(src){
 return areas.map((_,i)=>'<img class="coverage-fill crumb-'+i+'" hidden alt="" draggable="false" src="'+src+'">').join("")
}
function padMarkup(job,order,dish){
 const tool=job.seasoning?"season-bottle":"coat-food"
 const button='<button type="button" class="coverage-tool '+tool+'" aria-pressed="false">'
 const cells=areas.map(()=>'<i class="coverage-area" aria-hidden="true"></i>').join("")
 const count='<small class="coat-count" aria-hidden="true"></small>'
 if(job.seasoning){
  const serving='<span class="season-serving">'+image(seasoningAsset(dish))+
   overlays(seasoningAsset(dish,true,job.seasoning.requiredId))+'</span>'
  return cells+serving+button+image(ingredientAsset("shaker"))+'</button>'+count
 }
 const raw=job.stockArt??order.step.move?.prop??"raw"
 return cells+button+image(ingredientAsset(raw))+
  overlays(ingredientAsset(order.recipe[order.stepIndex+1].move.prop))+'</button>'+count
}
export function installCoverage(root,onStroke,options){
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
  pad.surface.classList.remove("gesture-locked")
  pad.button.classList.remove("rubbing")
  pad.button.setAttribute("aria-pressed","false")
  if(pointer!==null && pad.button.hasPointerCapture(pointer))pad.button.releasePointerCapture(pointer)
 }
 function take(pad,pointer,previous){
  if(pointer!==null){
   const r=pad.surface.getBoundingClientRect()
   // A ticket change above the kitchen can reflow the page during a stroke.
   for(const key of ["left","top","width","height"])pad.surface.style.setProperty("--gesture-"+key,r[key]+"px")
   pad.surface.classList.add("gesture-locked")
  }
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
   onStroke({type:pad.command,orderId:pad.orderId,itemIndex:pad.itemIndex,stepIndex:pad.stepIndex,
    fromX:previous.x,fromY:previous.y,x:point.x,y:point.y})
  }
 }
 function position(event,bounds){
  if(!bounds.width || !bounds.height)return null
  const x=(event.clientX-bounds.left)/bounds.width,y=(event.clientY-bounds.top)/bounds.height
  return x>=0 && x<=1 && y>=0 && y<=1?{x,y}:null
 }
 root.addEventListener("click",e=>{
  const choice=e.target.closest("[data-choose-seasoning]")
  if(!choice || choice.disabled || choice.parentElement.hidden)return
  const button=choice.closest(".season-surface").querySelector(".coverage-tool"),pad=pads.get(button)
  const ok=onStroke({type:"SelectSeasoning",orderId:pad.orderId,itemIndex:pad.itemIndex,
   stepIndex:pad.stepIndex,seasoningId:choice.dataset.chooseSeasoning})
  if(ok && !button.disabled)button.focus({preventScroll:true})
 },options)
 root.addEventListener("pointerdown",e=>{
  const button=e.target.closest(".coverage-tool"),pad=pads.get(button)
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
  const button=e.target.closest(".coverage-tool"),pad=pads.get(button)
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
 function sync(unit,order,enabled,dish,seasonings=[]){
  let surface=unit.querySelector(".coverage-surface")
  const job=order?.job
  const progress=job?.coating??job?.seasoning
  if(!progress){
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
   surface=document.createElement("span");surface.className="coverage-surface "+(job.seasoning?"season-surface":"flour-surface")
   surface.dataset.id=id;surface.dataset.item=String(order.itemIndex)
   surface.innerHTML=padMarkup(job,order,dish)
   if(job.seasoning?.requiredId){
    const rack=document.createElement("span");rack.className="bottle-rack";rack.setAttribute("role","group")
    rack.setAttribute("aria-label","为 #"+order.number+" 选择香料瓶")
    for(const spice of seasonings.filter(row=>row.unlocked)){
     const choice=document.createElement("button")
     choice.type="button";choice.dataset.chooseSeasoning=spice.id
     choice.innerHTML=image(ingredientAsset(bottleArt(spice)))
     choice.append(document.createTextNode(spice.name))
     rack.append(choice)
    }
    surface.append(rack)
   }
   unit.append(surface)
   const button=surface.querySelector("button")
   pads.set(button,{button,surface,orderId:id,itemIndex:order.itemIndex,stepIndex:order.stepIndex,
    command:job.seasoning?"SpreadSeasoning":"CoatIngredient",x:.5,y:.5})
  }
  const button=surface.querySelector(".coverage-tool"),mask=progress.mask
  const needSelection=Boolean(job.seasoning?.requiredId && progress.selectedId!==progress.requiredId)
  button.disabled=!enabled||needSelection
  button.hidden=needSelection
  const rack=surface.querySelector(".bottle-rack")
  if(rack){
   rack.hidden=!needSelection
   for(const choice of rack.children)choice.disabled=!enabled
  }
  if(!enabled && held?.pad.surface===surface)cancel()
  const selection=progress.selectedId??""
  if(job.coating)paintCrumbs(button,order.coatingCoverage)
  if(surface.dataset.mask===String(mask) && surface.dataset.selection===selection)return
  surface.dataset.mask=String(mask)
  surface.dataset.selection=selection
  const spice=selection && seasonings.find(row=>row.id===selection)
  if(spice)button.querySelector("img").src=ingredientAsset(bottleArt(spice))
  let count=0
  const fills=surface.querySelectorAll(".coverage-fill")
  for(let i=0;i<4;i++){
   const done=covered(mask,i)
   surface.children[i].classList.toggle("coated",done)
   if(job.seasoning || !order.coatingCoverage)fills[i].hidden=!done
   if(done)count++
  }
  const ticket="#"+String(order.number).padStart(2,"0")
  surface.querySelector(".coat-count").textContent=ticket+(spice?" "+spice.name:"")+" · "+count+"/4"
  const help=job.seasoning?"按住香料瓶，在食材上来回撒料":"按住食材拖过粉盘"
  button.setAttribute("aria-label",ticket+" "+coverageHint(job,order.seasoningRequests?.[order.itemIndex])+"。"+help+"，或用空格拿起、方向键移动。")
 }
 function paintCrumbs(button,coverage){
  if(!coverage)return
  const pad=pads.get(button)
  if(!pad.flakes)pad.flakes=button.querySelectorAll(".coverage-fill")
  coverage.forEach((amount,i)=>{
   const stage=amount===1?8:Math.ceil(amount*7),flake=pad.flakes[i]
   if(flake.dataset.stage===String(stage))return
   flake.dataset.stage=String(stage)
   flake.hidden=stage===0
   flake.style.setProperty("--crumb-radius",(stage*.56)+"px")
  })
 }
 function updateCoating(getCoverage){
  for(const surface of root.querySelectorAll(".flour-surface"))
   paintCrumbs(surface.querySelector(".coat-food"),getCoverage(surface.dataset.id))
 }
 return {sync,cancel,updateCoating}
}
