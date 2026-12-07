// A burst belongs to a single receipt. Measure both anchors after the HUD or
// closing receipt has been painted, so a responsive layout can move either.
export function saleSparks(){
 const bursts=new Set()
 function clear(){
  for(const burst of bursts)burst.remove()
  bursts.clear()
 }
 function fly(count,bell,flame,dialog){
  if(!count || !bell || !flame)return
  const from=bell.getBoundingClientRect(),to=flame.getBoundingClientRect()
  if(!from.width || !to.width)return
  const x=from.left+from.width*.5,y=from.top+from.height*.3
  const dx=to.left+to.width*.5-x,dy=to.top+to.height*.55-y
  const burst=document.createElement("div")
  burst.className="sale-sparks"
  burst.setAttribute("aria-hidden","true")
  if(dialog && burst.showPopover)burst.setAttribute("popover","manual")
  const parent=dialog || document.body
  parent.append(burst)
  if(burst.hasAttribute("popover"))burst.showPopover()
  bursts.add(burst)
  const gap=Math.min(115,480/Math.max(1,count-1))
  for(let i=0;i<count;i++){
   const dot=document.createElement("span")
   dot.className="sale-spark"
   burst.append(dot)
   const bend=Math.min(56,Math.hypot(dx,dy)*.16)+(i%3)*5
   const frames=Array.from({length:13},(_,n)=>{
    const t=n/12,arc=4*t*(1-t)
    return {transform:'translate('+ (x+dx*t+bend*arc)+'px,'+(y+dy*t-26*arc)+'px) scale('+(.65+.35*arc)+')',
     opacity:n===0 || n===12?0:1}
   })
   const flight=dot.animate(frames,{duration:680,delay:i*gap,easing:"ease-in-out",fill:"both"})
   if(i===count-1)flight.onfinish=()=>{
    if(!bursts.delete(burst))return
    burst.remove()
    flame.closest(".flame-slot")?.animate([{transform:"scale(1)"},{transform:"scale(1.14)"},{transform:"scale(1)"}],{duration:180})
   }
  }
 }
 return {fly,clear}
}
