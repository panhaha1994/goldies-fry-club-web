import {stepFor,placementBlock} from "./kitchen.mjs"
import {canServeMenu} from "./menu-unlocks.mjs"

const ingredients = [
  {id:"leg",name:"鸡腿",art:"raw",prop:"raw"},
  {id:"wing",name:"鸡翅",art:"wing",prop:"wing"},
  {id:"chunks",name:"鸡肉块",art:"chunks",prop:"chunks"},
  {id:"fries",name:"生薯条",art:"sticks",prop:"sticks"},
  {id:"cup",name:"空纸杯",art:"cup",prop:"cup"},
  {id:"thighChunk",name:"去骨鸡腿肉",art:"thighChunk",prop:"thighChunk",hideUntilUsed:true},
  {id:"breastFillet",name:"鸡胸肉片",art:"breastFillet",prop:"breastFillet",hideUntilUsed:true},
  {id:"rawBeefPatty",name:"生牛肉饼",art:"rawBeefPatty",prop:"rawBeefPatty",hideUntilUsed:true},
  {id:"breadSlice",name:"面包片",art:"breadSlice",prop:"breadSlice",hideUntilUsed:true},
  {id:"lettuce",name:"生菜",art:"lettuce",prop:"lettuce",hideUntilUsed:true},
  {id:"tomato",name:"番茄",art:"tomato",prop:"tomato",hideUntilUsed:true}
]
function accepts(step,item) {
  return step?.move?.from==="stock" && step.move.prop===item.prop &&
    (step.command==="PrepareIngredient" || step.move.ingredientId===item.id)
}
export function stockTray(s,c,activeId) {
  const tray=[]
  for(const item of ingredients){
    const dishes=c.menu.filter(m=>c.recipes[m.recipe].some(step=>accepts(step,item)))
    const ownedDish=dishes.find(m=>canServeMenu(m,s.profile))
    if(item.hideUntilUsed && !ownedDish) continue
    const pending=s.orders.filter(o=>!o.job && accepts(stepFor(o,c),item))
    const sameTicket=pending.length && pending.every(o=>(o.ticketId??o.id)===(pending[0].ticketId??pending[0].id))
    const order=pending.find(o=>o.id===activeId)??(sameTicket?pending[0]:null)
    const sample=ownedDish??dishes[0]
    const step=order?stepFor(order,c):c.recipes[sample?.recipe]?.find(step=>accepts(step,item))
    const tool=c.tools.find(t=>t.id===step?.toolId)?.name??""
    const blocked=!ownedDish?"菜品尚未开放":s.phase==="ready"?"开始营业后可投料":!order && pending.length>1?
      "先点选小票 "+pending.map(o=>"#"+String(o.number).padStart(2,"0")).join(" / ")+"，再取"+item.name:!order?"暂无对应小票":placementBlock(order,step,s,c)
    tray.push({id:item.id,name:item.name,art:item.art,tool,targetId:step?.move?.to??step?.toolId??null,
      detail:blocked||("#"+order.number+" "+c.menu.find(m=>m.id===order.items[order.itemIndex]).name),
      command:blocked?null:{type:"SendStock",ingredientId:item.id,orderId:order.id,itemIndex:order.itemIndex,stepIndex:order.stepIndex}})
  }
  return tray
}
export function sendStock(cmd,o,s,c,emit,useKitchen) {
  const item=ingredients.find(i=>i.id===cmd.ingredientId),step=stepFor(o,c)
  if(!item || o.job || o.stepIndex!==cmd.stepIndex || o.itemIndex!==cmd.itemIndex || !accepts(step,item))
    return "小票与原料不匹配，请重新取料。"
  if(cmd.to!==undefined && cmd.to!==(step.move?.to??step.toolId))
    return "放错工位了，请把原料拖到对应的设备上。"
  const blocked=placementBlock(o,step,s,c)
  if(blocked)return blocked
  if(!o.selectedMenu){
    const error=useKitchen({type:"SelectMenuItem",menuId:o.items[o.itemIndex]},o,emit)
    if(error)return error
  }
  const error=useKitchen({...cmd,type:step.command},o,emit,step.toolId)
  if(!error && o.job)o.job.stockArt=item.art
  return error
}
