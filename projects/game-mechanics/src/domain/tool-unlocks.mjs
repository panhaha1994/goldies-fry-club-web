import {ownsMenu,missingMember} from "./menu-unlocks.mjs"

export function ownsTool(tool,profile) {
  return profile.cleared>=tool.cleared && (!tool.unlockCost || profile.purchasedToolIds.includes(tool.id))
}

export function perfectEquipmentBlocked(level,isFinalGuest,tools,profile){
  return level.day>=65 && isFinalGuest && !tools.some(tool=>ownsTool(tool,profile) && profile.upgrades[tool.id]>0)
}

const tiers=[[3,2],[4,3],[5,7],[6,12],[7,18]].map(([requiredTools,requiredMenus],index)=>({
  level:index+1,requiredTools,requiredMenus,bonusCap:(index+1)*3
}))

export function shopLevelFor(c,profile) {
  // The draining rack comes with the fryer; buying rack space is not a new appliance unlock.
  const ownedCount=c.tools.filter(tool=>tool.id!=="rack" && ownsTool(tool,profile)).length
  const ownedMenuCount=c.menu.filter(row=>ownsMenu(row,profile)).length+
    c.setMeals.filter(meal=>ownsMenu(meal,profile) && !missingMember(meal,c,profile)).length
  const current=tiers.reduce((reached,tier)=>
    ownedCount>=tier.requiredTools && ownedMenuCount>=tier.requiredMenus?tier:reached,tiers[0])
  const next=tiers[current.level]
  return {level:current.level,ownedCount,ownedMenuCount,maxLevel:tiers.length,bonusCap:current.bonusCap,
    nextRequired:next?.requiredTools??null,nextRequiredMenus:next?.requiredMenus??null,tiers}
}

export function toolOffer(tool,s,shopOpen,c) {
  const unlocked=ownsTool(tool,s.profile),unlockCost=tool.unlockCost??0
  let unlockHint=""
  if(!unlocked){
    if(tool.afterMenu && !c.menu.some(m=>m.servingToolIds?.includes(tool.id) && ownsMenu(m,s.profile)))
      unlockHint="先解锁任一饮品菜谱"
    else if(s.profile.cleared<tool.cleared)unlockHint="完成第 "+tool.cleared+" 天后开放"
    else if(!shopOpen)unlockHint="请在营业前或结算后购买"
    else if(s.profile.coins<unlockCost)unlockHint="还差 "+(unlockCost-s.profile.coins)+" 金币"
  }
  const canUnlock=!unlocked && unlockCost>0 && !unlockHint
  return {unlocked,unlockCost,canUnlock,unlockHint:canUnlock && tool.afterMenu?"饮品菜谱已解锁，可购机":unlockHint}
}

export function buyTool(tool,s,shopOpen,emit,c) {
  if(!tool?.unlockCost)return "这台设备无需购买。"
  const offer=toolOffer(tool,s,shopOpen,c)
  if(offer.unlocked)return "已拥有"+tool.name+"。"
  if(!offer.canUnlock)return offer.unlockHint
  s.profile.coins-=tool.unlockCost
  s.profile.purchasedToolIds.push(tool.id)
  emit("ContentUnlocked",{names:[tool.name],toolId:tool.id,cost:tool.unlockCost})
  emit("ToolStateChanged",{toolId:tool.id})
}

export function restoreToolPurchases(saved,c) {
  const ownedMenu=c.menu.filter(m=>saved.purchasedMenuIds===undefined
    ? m.cleared<=saved.cleared && m.legacyAutoUnlock!==false
    : Array.isArray(saved.purchasedMenuIds) && saved.purchasedMenuIds.includes(m.id))
  // Creator's loose spread transform assumes arrays. Materialize the IDs before migration.
  const required=Array.from(new Set(ownedMenu.flatMap(m=>m.requiredToolIds??[])))
  const ids=saved.purchasedToolIds===undefined && (saved.equipmentShopVersion??0)<2 ? required : saved.purchasedToolIds
  if(!Array.isArray(ids) || new Set(ids).size!==ids.length ||
    ids.some(id=>!c.tools.some(t=>t.id===id && t.unlockCost && t.cleared<=saved.cleared)))throw Error("设备购买存档无效")
  const restored=[...ids]
  // Preserve earlier purchases that relied on the formerly free seasoning station.
  const shaker=c.tools.find(t=>t.id==="shaker")
  if((saved.equipmentShopVersion??0)<2 && shaker?.unlockCost && shaker.cleared<=saved.cleared && !restored.includes(shaker.id)){
    if(ownedMenu.some(m=>m.servingToolIds?.includes(shaker.id)) || saved.purchasedSeasoningIds?.length || saved.upgrades.shaker>0 || saved.capacityUpgrades?.shaker>0)
      restored.push(shaker.id)
  }
  if(required.some(id=>!restored.includes(id)))throw Error("设备购买存档无效")
  // Earlier shops received the drink dispenser automatically on reaching its opening day.
  if(saved.equipmentShopVersion===undefined){
    for(const tool of c.tools.filter(t=>t.afterMenu && t.cleared<=saved.cleared)){
      const used=ownedMenu.some(m=>m.servingToolIds?.includes(tool.id)) ||
        saved.upgrades?.[tool.id]>0 || saved.capacityUpgrades?.[tool.id]>0
      if(used && !restored.includes(tool.id))restored.push(tool.id)
    }
  }
  return restored
}
