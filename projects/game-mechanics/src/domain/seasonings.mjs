import {ownsTool} from "./tool-unlocks.mjs"

export function seasoningOffer(spice,c,s,shopOpen) {
  const shaker=c.tools.find(tool=>tool.id==="shaker")
  const cleared=shaker.cleared
  const unlocked=s.profile.purchasedSeasoningIds.includes(spice.id)
  let unlockHint=""
  if(!unlocked) {
    if(s.profile.cleared<cleared) unlockHint="完成第 "+cleared+" 天后开放香料台"
    else if(!ownsTool(shaker,s.profile)) unlockHint="先解锁"+shaker.name
    else if(!shopOpen) unlockHint="请在营业前或结算后解锁"
    else if(s.profile.coins<spice.unlockCost) unlockHint="还差 "+(spice.unlockCost-s.profile.coins)+" 金币"
  }
  return {...spice,cleared,unlocked,canUnlock:!unlocked && !unlockHint,unlockHint}
}

export function buySeasoning(id,c,s,shopOpen,emit) {
  const spice=c.seasonings?.find(row=>row.id===id)
  if(!spice)return "没有这种香料。"
  const offer=seasoningOffer(spice,c,s,shopOpen)
  if(offer.unlocked)return "已拥有"+spice.name+"。"
  if(!offer.canUnlock)return offer.unlockHint
  s.profile.coins-=spice.unlockCost
  s.profile.purchasedSeasoningIds.push(id)
  emit("ContentUnlocked",{names:[spice.name],seasoningId:id,cost:spice.unlockCost})
}

export function restoreSeasonings(saved,c) {
  const ids=saved.purchasedSeasoningIds===undefined?[]:saved.purchasedSeasoningIds
  if(!Array.isArray(ids) || new Set(ids).size!==ids.length ||
     ids.some(id=>!c.seasonings?.some(spice=>spice.id===id)) ||
     (ids.length && !ownsTool(c.tools.find(t=>t.id==="shaker"),saved)))
    throw Error("香料存档无效")
  return [...ids]
}

// Reserve the base price of every item (or the discounted set) before adding extras.
export function requestSeasonings(customer,items,base,c,profile) {
  const spice=c.seasonings?.find(row=>row.id===customer.preferredSeasoning && profile.purchasedSeasoningIds.includes(row.id))
  let remaining=customer.budget-base
  return items.map(id=>{
    if(!spice || remaining<spice.priceBonus)return null
    const {recipe}=c.menu.find(m=>m.id===id)
    const steps=c.seasonedRecipes?.[recipe]??c.recipes[recipe]
    if(!steps.some(step=>step.spiceDistance))return null
    remaining-=spice.priceBonus
    return {id:spice.id,name:spice.name,priceBonus:spice.priceBonus}
  })
}

export function selectSeasoning(cmd,order,emit) {
  const work=order.job?.seasoning
  if(!work || order.itemIndex!==cmd.itemIndex || order.stepIndex!==cmd.stepIndex)
    return "香料台上的餐品已更新。"
  const request=order.seasoningRequests[order.itemIndex]
  if(!request)return "这份餐品使用基础调味。"
  if(cmd.seasoningId!==request.id)return "这份餐品需要"+request.name+"。"
  work.selectedId=request.id
  emit("OrderUpdated",{orderId:order.id})
}
