import {canServeMenu} from "./menu-unlocks.mjs"
import {ownsTool} from "./tool-unlocks.mjs"

export function recipeFor(o,c) {
  if(o.packed)return []
  const recipe=c.menu.find(m=>m.id===o.items[o.itemIndex])?.recipe
  if(!recipe)return []
  const request=o.seasoningRequests?.[o.itemIndex]
  if(!request)return c.recipes[recipe]
  const steps=c.seasonedRecipes?.[recipe]??c.recipes[recipe]
  return steps.map(step=>step.spiceDistance?{...step,label:"撒上"+request.name}:step)
}
export const stepFor=(o,c)=>recipeFor(o,c)[o.stepIndex]
export const occupied=(o)=>o.job?.toolId ?? o.hold?.toolId ?? o.restingTool
// The draining rack is supplied with the fryer and gains a place with each new basket.
export function capacityFor(id,c,profile) {
  const tool=c.tools.find(t=>t.id===(id==="rack"?"fryer":id))
  return tool?(tool.baseCapacity??1)+(profile.capacityUpgrades?.[tool.id]??0):1
}
export function stationLoad(id,s,c,order) {
  const capacity=capacityFor(id,c,s.profile)
  const occupants=s.orders.filter(other=>other!==order && occupied(other)===id).map(other=>other.id)
  return {capacity,occupants,full:occupants.length>=capacity}
}
export function placementBlock(o,step,s,c) {
  if(!step || o.job)return ""
  const destination=step.move?.to??step.toolId
  let blocked=destination
  if(!stationLoad(destination,s,c,o).full){
    if(step.toolId===destination || !stationLoad(step.toolId,s,c,o).full)return ""
    blocked=step.toolId
  }
  if(blocked==="fryer"){
    const ready=s.orders.find(other=>other!==o && other.hold?.toolId==="fryer" && stepFor(other,c)?.move?.to==="rack")
    if(!ready)return "炸篮已满，等待炸好后起锅"
    if(!stationLoad("rack",s,c,ready).full)return "先把 #"+String(ready.number).padStart(2,"0")+" 炸篮拖到沥油架"
    return "沥油架已满，等空位后再起锅"
  }
  if(blocked==="shaker"){
    for(const ticket of s.orders){
      if(ticket.restingTool!=="shaker")continue
      const to=moveFor(ticket,c)?.to
      const tool=to && c.tools.find(t=>t.id===to)
      if(tool && !stationLoad(to,s,c,ticket).full)
        return "先把 #"+String(ticket.number).padStart(2,"0")+" 调好味的餐品拖到"+tool.name
    }
  }
  const name=blocked==="rack"?"沥油架":c.tools.find(t=>t.id===blocked)?.name??blocked
  return name+"已满，请等工位空出"
}
export function moveFor(o,c){
  if(o.job)return null
  if(o.itemIndex===o.items.length)return {from:"bag",to:"pass",prop:"sealed",name:"打包好的餐袋"}
  if(!o.selectedMenu)return null
  const recipe=recipeFor(o,c),step=recipe[o.stepIndex],previous=recipe[o.stepIndex-1]
  const priorLocation=previous?.move?.to??previous?.toolId??"stock"
  const move=step.move??{from:"previous",to:step.toolId,prop:"dish",name:"餐品"}
  return {...move,from:move.from==="previous"?priorLocation:move.from}
}
export function pickupWindow(o,s,c){
  if(!o.hold)return null
  const remaining=s.difficulty.idealHold-(s.now-o.hold.since)
  const quality=Math.max(c.economy.minQuality,o.quality+Math.min(0,remaining)/1000*c.economy.lateDecayPerSec)
  return {remaining,quality}
}
export function finishStep(o,c) {
  o.stepIndex++
  if(o.stepIndex>=recipeFor(o,c).length) {
    if(o.ticketId)o.packed=true
    else o.itemIndex++
    o.stepIndex=0; o.selectedMenu=null
  }
  o.selectedTool=null
}
export function finishJob(o,s,c,emit) {
  const job=o.job
  o.job=null
  if(job.command==="StartCooking") o.hold={toolId:job.toolId,since:s.now}
  finishStep(o,c)
  if(job.seasoning && moveFor(o,c)?.from===job.toolId)o.restingTool=job.toolId
  const next=stepFor(o,c)
  if(next?.move?.ingredientId && next.toolId===job.toolId)o.restingTool=job.toolId
  emit("CookingProgressChanged",{orderId:o.id,progress:1})
  emit("ToolStateChanged",{toolId:job.toolId}); emit("OrderUpdated",{orderId:o.id})
}
export function kitchen(cmd,o,s,c,emit,toolId=o.selectedTool) {
  const step=stepFor(o,c)
  if(!step) return "这张小票已备齐，可以交付。"
  if(o.job) return "工位正在制作，请稍候。"
  if(cmd.type==="SelectMenuItem") {
    const menu=c.menu.find(m=>m.id===cmd.menuId && canServeMenu(m,s.profile))
    if(!menu) return "这道餐品尚未开放。"
    if(menu.id!==o.items[o.itemIndex]) return "餐品与小票不符，请核对当前餐品。"
    o.selectedMenu=menu.id
  } else if(cmd.type==="SelectTool") {
    const tool=c.tools.find(t=>t.id===cmd.toolId && ownsTool(t,s.profile))
    if(!tool) return "这台工具尚未开放。"
    if(!o.selectedMenu) return "请先在小票上选择餐品。"
    if(stationLoad(tool.id,s,c,o).full) return "这个工位已满，请稍后再放。"
    o.selectedTool=tool.id
    emit("ToolStateChanged",{toolId:tool.id})
  } else {
    if(!o.selectedMenu || cmd.type!==step.command || toolId!==step.toolId) return "请按配方选择正确的工位和步骤。"
    const blocked=placementBlock(o,step,s,c)
    if(blocked)return blocked
    if(step.move?.ingredientId){
      if(cmd.ingredientId!==step.move.ingredientId || cmd.stepIndex!==o.stepIndex || cmd.itemIndex!==o.itemIndex)
        return "请从原料台取"+step.move.name+"。"
      if(o.restingTool!==step.toolId)return "请先将主料放到拼盒台。"
      finishStep(o,c)
      emit("OrderUpdated",{orderId:o.id})
      return
    }
    if(cmd.type==="CompleteCooking") {
      if(!o.hold) return "还没有可以捞起的餐品。"
      o.quality=pickupWindow(o,s,c).quality
      o.hold=null
      if(step.restMs){
        o.job={toolId:step.move.to,command:cmd.type,start:s.now,end:s.now+step.restMs}
        emit("ToolStateChanged",{toolId:step.move.to})
      }else finishStep(o,c)
    } else {
      const t=c.tools.find(t=>t.id===step.toolId)
      const speed=1+(s.profile.upgrades[t.id]||0)*t.efficiencyGain
      o.started??=s.now
      o.job={toolId:t.id,command:cmd.type,start:s.now,end:null}
      const distance=step.flourDistance??step.spiceDistance
      if(distance) {
        o.job[step.spiceDistance?"seasoning":"coating"]={mask:0,distance:[0,0,0,0],required:distance/speed}
        if(step.spiceDistance){
          o.job.seasoning.requiredId=o.seasoningRequests?.[o.itemIndex]?.id??null
          o.job.seasoning.selectedId=null
        }
      } else {
        const duration=Math.round(t.ms*s.difficulty.timeScale/speed)
        o.job.end=s.now+Math.max(1,duration)
      }
    }
    if(o.restingTool){
      emit("ToolStateChanged",{toolId:o.restingTool})
      delete o.restingTool
    }
    emit("ToolStateChanged",{toolId:step.toolId})
  }
  emit("OrderUpdated",{orderId:o.id})
}
