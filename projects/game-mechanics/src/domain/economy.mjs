export function menuPrice(items,setMealId,c) {
  return setMealId?c.setMeals.find(meal=>meal.id===setMealId).price:items.reduce((sum,id)=>sum+c.menu.find(m=>m.id===id).price,0)
}
export function sale(o,s,c) {
  const seasoningBonus=o.seasoningRequests?.reduce((sum,request)=>sum+(request?.priceBonus??0),0)??0
  const base=menuPrice(o.items,o.setMealId,c)+seasoningBonus
  const scoringWindow=o.expires-o.arrived-(o.machineAllowance??0)
  const remaining=Math.max(0,Math.min(1,(o.expires-s.now)/scoringWindow))
  const quality=Math.round(o.quality)
  const satisfaction=Math.round(100*((1-c.economy.speedWeight)*quality/c.economy.maxQuality+c.economy.speedWeight*remaining))
  const tip=Math.round(base*c.economy.tipRate*satisfaction/100)
  return {base,tip,quality,satisfaction,income:base+tip,cookingMs:s.now-o.started,...(seasoningBonus?{seasoningBonus}:{})}
}
export function bonusMultiplier(stacks) {
  return 1.05 ** stacks
}

// The receipt that breaks the streak already uses the base rate.
export function orderBonus(baseIncome,previousStreak,perfect,cap) {
  const perfectStreak=perfect?previousStreak+1:0
  const bonusStacks=Math.min(perfectStreak,cap)
  const multiplier=bonusMultiplier(bonusStacks)
  const income=Math.round(baseIncome*multiplier)
  return {perfect,perfectStreak,bonusStacks,bonusMultiplier:multiplier,baseIncome,bonusCoins:income-baseIncome,income}
}
export function removeOrder(s,o,reason,emit) {
  s.orders=s.orders.filter(row=>row!==o)
  for(const part of o.portions??[o]){
    const toolId=part.job?.toolId || part.hold?.toolId || part.restingTool
    if(toolId) emit("ToolStateChanged",{toolId})
  }
  emit("CustomerLeft",{orderId:o.id,name:o.customer.name,art:o.customer.art,reason})
}
export function failOrder(s,o,c,reason,emit,income=0) {
  s.stats.perfectStreak=0
  const loss=o.overdue && reason==="expired"?0:c.economy.loss
  s.stats.loss+=loss
  emit("OrderFailed",{orderId:o.id,reason,loss,income})
}
