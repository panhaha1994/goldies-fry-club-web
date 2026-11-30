export function menuPrice(items,setMealId,c) {
  return setMealId?c.setMeals.find(meal=>meal.id===setMealId).price:items.reduce((sum,id)=>sum+c.menu.find(m=>m.id===id).price,0)
}
export function sale(o,s,c) {
  const seasoningBonus=o.seasoningRequests?.reduce((sum,request)=>sum+(request?.priceBonus??0),0)??0
  const base=menuPrice(o.items,o.setMealId,c)+seasoningBonus
  const remaining=(o.expires-s.now)/(o.expires-o.arrived)
  const quality=Math.round(o.quality)
  const satisfaction=Math.round(100*((1-c.economy.speedWeight)*quality/c.economy.maxQuality+c.economy.speedWeight*remaining))
  const tip=Math.round(base*c.economy.tipRate*satisfaction/100)
  return {base,tip,quality,satisfaction,income:base+tip,cookingMs:s.now-o.started,...(seasoningBonus?{seasoningBonus}:{})}
}
export function removeOrder(s,o,reason,emit) {
  s.orders=s.orders.filter(row=>row!==o)
  for(const part of o.portions??[o]){
    const toolId=part.job?.toolId || part.hold?.toolId || part.restingTool
    if(toolId) emit("ToolStateChanged",{toolId})
  }
  emit("CustomerLeft",{orderId:o.id,name:o.customer.name,art:o.customer.art,reason})
}
export function failOrder(s,o,c,reason,emit) {
  s.stats.lost++; s.stats.loss+=c.economy.loss
  emit("OrderFailed",{orderId:o.id,reason,loss:c.economy.loss})
  removeOrder(s,o,reason,emit)
}
