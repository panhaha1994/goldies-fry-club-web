import {copyData} from "../copy-data.mjs"
import {withSetMeals,restoreMenuPurchases} from "./menu-unlocks.mjs"
import {restoreSeasonings} from "./seasonings.mjs"
import {ownsTool,restoreToolPurchases} from "./tool-unlocks.mjs"

export const staminaRules=Object.freeze({max:100,dayCost:20})

// Only these unlocks moved later than their v1 thresholds.
const oldToolThreshold={tap:1,bench:2}
const oldMenuThreshold={fries:1,soda:1,feast:2}
function earnedThreshold(row,old,legacyCleared) {
  const prior=old[row.id]
  return prior<=legacyCleared ? Math.min(row.cleared,prior) : row.cleared
}
export function catalogForProfile(c,profile) {
  if(!profile.legacyCleared) return withSetMeals(c)
  const tools=c.tools.map(t=>({...t,cleared:earnedThreshold(t,oldToolThreshold,profile.legacyCleared)}))
  const toolGates=new Map(tools.map(t=>[t.id,t.cleared]))
  const menu=c.menu.map(m=>{
    let cleared=earnedThreshold(m,oldMenuThreshold,profile.legacyCleared)
    // A customized recipe can reference a newer station than the original one.
    for(const step of c.recipes[m.recipe])
      cleared=Math.max(cleared,toolGates.get(step.toolId),toolGates.get(step.move?.from)??0,toolGates.get(step.move?.to)??0)
    return {...m,cleared}
  })
  return withSetMeals({...c,tools,menu})
}
export function profileFor(saved,c) {
  if(saved==null) return {version:c.version,equipmentShopVersion:2,cleared:0,coins:0,upgrades:{},capacityUpgrades:{},purchasedMenuIds:[],purchasedSeasoningIds:[],purchasedToolIds:[],visitedCustomerIds:[],energy:staminaRules.max,paidDay:0}
  const legacy=saved.version===1
  if((!legacy && saved.version!==c.version) || !Number.isSafeInteger(saved.cleared) || saved.cleared<0 ||
     saved.cleared>=Number.MAX_SAFE_INTEGER || (legacy && saved.cleared>3) ||
     !Number.isSafeInteger(saved.coins) || saved.coins<0 || !saved.upgrades || typeof saved.upgrades!=="object" || Array.isArray(saved.upgrades)) throw Error("营业存档无效")
  if(saved.failedDays!==undefined && (!Array.isArray(saved.failedDays) || saved.failedDays.some((r,i,rows)=>
    !r || !Number.isSafeInteger(r.day) || r.day<1 || r.day>saved.cleared+1 || (i>0 && rows[i-1].day>=r.day) ||
    !Number.isSafeInteger(r.attempts) || r.attempts<1 || !Number.isSafeInteger(r.netIncome))))throw Error("失败结算记录无效")
  const legacyCleared=legacy?saved.cleared:(saved.legacyCleared??0)
  if(!Number.isInteger(legacyCleared) || legacyCleared<0 || legacyCleared>Math.min(3,saved.cleared)) throw Error("旧版营业进度无效")
  const capacityUpgrades=saved.capacityUpgrades??{}
  const catalog=catalogForProfile(c,{legacyCleared})
  const purchasedToolIds=restoreToolPurchases(saved,catalog)
  for(const [ranks,costKey] of [[saved.upgrades,"upgradeCosts"],[capacityUpgrades,"capacityCosts"]]){
    if(typeof ranks!=="object" || Array.isArray(ranks)) throw Error("工具存档无效")
    for(const [id,n] of Object.entries(ranks)){
      const t=c.tools.find(t=>t.id===id)
      if(!t || !Number.isInteger(n) || n<0 || n>(t[costKey]?.length??0) || earnedThreshold(t,oldToolThreshold,legacyCleared)>saved.cleared || (n && (t.upgradeCleared>saved.cleared || (t.unlockCost && !purchasedToolIds.includes(id))))) throw Error("工具存档无效")
    }
  }
  const energy=Number.isInteger(saved.energy)?Math.max(0,Math.min(staminaRules.max,saved.energy)):staminaRules.max
  const paidDay=saved.paidDay===saved.cleared+1?saved.paidDay:0
  const purchasedMenuIds=restoreMenuPurchases({...saved,purchasedToolIds},catalog)
  const purchasedSeasoningIds=restoreSeasonings({...saved,purchasedToolIds},catalog)
  const visitedCustomerIds=Array.isArray(saved.visitedCustomerIds)
    ? saved.visitedCustomerIds.filter((id,i,ids)=>ids.indexOf(id)===i && c.customers.some(guest=>guest.id===id)) : []
  return {...copyData(saved),equipmentShopVersion:2,capacityUpgrades:{...capacityUpgrades},purchasedMenuIds,purchasedSeasoningIds,purchasedToolIds,visitedCustomerIds,version:c.version,energy,paidDay,...(legacyCleared?{legacyCleared}:{})}
}
export function targetMet(s) {
  return s.stats.served>=s.level.targetOrders && s.stats.revenue>=s.level.targetRevenue
}
export function settle(s,c,emit) {
  const passed=targetMet(s), before=s.profile.cleared
  s.profile.paidDay=0
  const bonus=passed?s.level.reward:0
  if(passed) s.profile.cleared=Math.max(before,s.level.day)
  const openingCoins=s.profile.coins
  s.profile.coins=Math.max(0,s.profile.coins+s.stats.revenue-s.stats.loss+(s.stats.setMealRewards??0)+bonus)
  const unlocked=[...c.menu.filter(m=>!m.unlockCost && !m.requiredToolIds),...c.tools.filter(t=>!t.unlockCost),...c.levels].filter(x=>x.cleared>before && x.cleared<=s.profile.cleared).map(x=>x.name)
  const netIncome=s.profile.coins-openingCoins
  if(!passed){
    const ledger=s.profile.failedDays??=[]
    let day=ledger[ledger.length-1]
    if(day?.day!==s.level.day){day={day:s.level.day,attempts:0,netIncome:0};ledger.push(day)}
    day.attempts++;day.netIncome+=netIncome
  }
  s.result={passed,netIncome,bonus,unlocked,final:false}
  s.phase=passed?"summary":"gameover"
  emit(passed?"LevelCompleted":"GameOver",{...s.result})
  if(bonus) emit("RewardGranted",{amount:bonus,kind:"bonus"})
  if(unlocked.length) emit("ContentUnlocked",{names:unlocked})
}
export function upgradeCost(t,profile,kind,economy={}) {
  const capacity=kind==="capacity"
  const rank=(capacity?profile.capacityUpgrades:profile.upgrades)?.[t.id]??0
  const base=(capacity?t.capacityCosts:t.upgradeCosts)?.[rank]
  if(base===undefined)return null
  const first=economy.firstUpgradePrice!==undefined && ![profile.upgrades,profile.capacityUpgrades].some(ranks=>Object.values(ranks??{}).some(n=>n>0))
  return first?Math.min(base,economy.firstUpgradePrice):base
}
export const workshopOpen=phase=>["ready","summary","gameover","finished"].includes(phase)
export function upgrade(s,t,emit,kind="speed",economy={}) {
  if(!workshopOpen(s.phase)) return "请在营业前或结算后升级工具。"
  if(!t || !ownsTool(t,s.profile) || s.profile.cleared<t.upgradeCleared) return "尚未满足升级条件。"
  if(kind!=="speed" && kind!=="capacity") return "无效的工具升级项目。"
  const cost=upgradeCost(t,s.profile,kind,economy)
  if(cost===null) return "此项改造已满级。"
  if(s.profile.coins<cost) return "金币不足。"
  const ranks=kind==="capacity"?s.profile.capacityUpgrades:s.profile.upgrades
  s.profile.coins-=cost; ranks[t.id]=(ranks[t.id]??0)+1
  emit("ToolStateChanged",{toolId:t.id})
}
