export function ownsTool(tool,profile) {
  return profile.cleared>=tool.cleared && (!tool.unlockCost || profile.purchasedToolIds.includes(tool.id))
}

export function toolOffer(tool,s,shopOpen) {
  const unlocked=ownsTool(tool,s.profile),unlockCost=tool.unlockCost??0
  let unlockHint=""
  if(!unlocked){
    if(s.profile.cleared<tool.cleared)unlockHint="完成第 "+tool.cleared+" 天后开放"
    else if(!shopOpen)unlockHint="请在营业前或结算后购买"
    else if(s.profile.coins<unlockCost)unlockHint="还差 "+(unlockCost-s.profile.coins)+" 金币"
  }
  return {unlocked,unlockCost,canUnlock:!unlocked && unlockCost>0 && !unlockHint,unlockHint}
}

export function buyTool(tool,s,shopOpen,emit) {
  if(!tool?.unlockCost)return "这台设备无需购买。"
  const offer=toolOffer(tool,s,shopOpen)
  if(offer.unlocked)return "已拥有"+tool.name+"。"
  if(!offer.canUnlock)return offer.unlockHint
  s.profile.coins-=tool.unlockCost
  s.profile.purchasedToolIds.push(tool.id)
  emit("ContentUnlocked",{names:[tool.name],toolId:tool.id,cost:tool.unlockCost})
  emit("ToolStateChanged",{toolId:tool.id})
}

export function restoreToolPurchases(saved,c) {
  const ownedMenu=c.menu.filter(m=>Array.isArray(saved.purchasedMenuIds) && saved.purchasedMenuIds.includes(m.id))
  // Creator's loose spread transform assumes arrays. Materialize the IDs before migration.
  const required=Array.from(new Set(ownedMenu.flatMap(m=>m.requiredToolIds??[])))
  const ids=saved.purchasedToolIds===undefined?required:saved.purchasedToolIds
  if(!Array.isArray(ids) || new Set(ids).size!==ids.length ||
    ids.some(id=>!c.tools.some(t=>t.id===id && t.unlockCost && t.cleared<=saved.cleared)) ||
    required.some(id=>!ids.includes(id)))throw Error("设备购买存档无效")
  return [...ids]
}
