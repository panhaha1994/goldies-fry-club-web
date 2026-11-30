export function configuredSetMeals(c) {
  return [...(c.setMeal?[c.setMeal]:[]),...(c.additionalSetMeals??[])]
}

export function withSetMeals(c) {
  const paid=c.tools.filter(t=>t.unlockCost)
  const menu=c.menu.map(m=>{
    const steps=c.recipes[m.recipe]
    const machines=paid.filter(t=>steps.some(step=>step.toolId===t.id || step.move?.to===t.id || step.move?.from===t.id))
    const requiredToolIds=machines.filter(t=>!t.afterMenu && !t.recipeBeforeTool).map(t=>t.id)
    const servingToolIds=machines.filter(t=>t.afterMenu || t.recipeBeforeTool).map(t=>t.id)
    return {...m,...(requiredToolIds.length?{requiredToolIds}:{}),...(servingToolIds.length?{servingToolIds}:{})}
  })
  const setMeals=configuredSetMeals(c).map(meal=>{
    const members=meal.items.map(id=>c.menu.find(m=>m.id===id))
    const individualPrice=members.reduce((sum,m)=>sum+m.price,0)
    return {...meal,description:members.map(m=>m.name).join("＋"),individualPrice,savings:individualPrice-meal.price,
      cleared:Math.max(meal.cleared??0,...members.map(m=>m.cleared))}
  })
  return {...c,menu,setMeals,setMeal:c.setMeal?setMeals[0]:null}
}

// Old custom catalogues omit unlockCost and keep their existing day-based unlocks.
export function ownsMenu(row,profile) {
  return row.cleared<=profile.cleared && (!row.unlockCost || profile.purchasedMenuIds.includes(row.id)) &&
    (!row.requiredToolIds || row.requiredToolIds.every(id=>profile.purchasedToolIds.includes(id)))
}

export function missingMember(meal,c,profile) {
  return meal.items.map(id=>c.menu.find(m=>m.id===id)).find(m=>!ownsMenu(m,profile))
}

export function canServeMenu(row,profile){
  return ownsMenu(row,profile) && (!row.servingToolIds || row.servingToolIds.every(id=>profile.purchasedToolIds.includes(id)))
}

export function menuOffer(row,c,s,shopOpen) {
  const {profile}=s, unlockCost=row.unlockCost??0
  const missing=c.setMeals.includes(row) && missingMember(row,c,profile)
  const missingTool=row.requiredToolIds?.find(id=>!profile.purchasedToolIds.includes(id))
  const unlocked=ownsMenu(row,profile) && !missing
  let unlockHint=""
  if(!unlocked) {
    if(profile.cleared<row.cleared) unlockHint="完成第 "+row.cleared+" 天后开放"
    else if(missing) unlockHint="先解锁"+missing.name
    else if(missingTool) unlockHint="先解锁"+c.tools.find(t=>t.id===missingTool).name
    else if(!shopOpen) unlockHint="请在营业前或结算后解锁"
    else if(profile.coins<unlockCost) unlockHint="还差 "+(unlockCost-profile.coins)+" 金币"
  }
  const awaitingTool=unlocked && (row.items??[row.id]).map(id=>c.menu.find(m=>m.id===id))
    .flatMap(m=>m.servingToolIds??[]).find(id=>!profile.purchasedToolIds.includes(id))
  if(awaitingTool)unlockHint="购入"+c.tools.find(t=>t.id===awaitingTool).name+"后供应"
  return {...row,unlockCost,unlocked,available:unlocked && !awaitingTool,canUnlock:!unlocked && !unlockHint,unlockHint}
}

export function buyMenu(menuId,c,s,shopOpen,emit) {
  const row=c.menu.find(m=>m.id===menuId)??c.setMeals.find(m=>m.id===menuId)
  if(!row)return "没有这项餐品。"
  const offer=menuOffer(row,c,s,shopOpen)
  if(offer.unlocked)return "这项餐品已拥有。"
  if(!offer.canUnlock)return offer.unlockHint
  s.profile.coins-=offer.unlockCost
  s.profile.purchasedMenuIds.push(menuId)
  emit("ContentUnlocked",{names:[row.name],menuId,cost:offer.unlockCost})
}

export function restoreMenuPurchases(saved,c) {
  const entries=[...c.menu,...c.setMeals]
  const eligible=entries.filter(m=>m.cleared<=saved.cleared)
  if(saved.purchasedMenuIds===undefined)return eligible.filter(m=>m.unlockCost>0 && m.legacyAutoUnlock!==false).map(m=>m.id)
  const ids=saved.purchasedMenuIds
  if(!Array.isArray(ids) || new Set(ids).size!==ids.length || ids.some(id=>!eligible.some(m=>m.id===id)))
    throw Error("菜单存档无效")
  if(c.setMeals.some(meal=>ids.includes(meal.id) && missingMember(meal,c,saved)))throw Error("套餐成员存档无效")
  return [...ids]
}
