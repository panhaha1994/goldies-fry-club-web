import {configuredSetMeals} from "./domain/menu-unlocks.mjs"
export const stepCommands = ["PrepareIngredient","StartCooking","CompleteCooking","SeasonOrder","AssembleOrder","PackOrder"]
const check = (ok, field) => { if (!ok) throw new Error("无效配置 · " + field) }
const num = (v, min=0) => Number.isFinite(v) && v >= min
const integer = (v, min=0) => Number.isSafeInteger(v) && v >= min
// Menu purchases can first become available on a generated business day.
const menuGate = v => integer(v) && v < Number.MAX_SAFE_INTEGER
const rate = v => num(v) && v <= 1
function validateSteps(d,steps,gate,id) {
  const zones=["stock","rack","pass",...d.tools.filter(t=>t.cleared<=gate).map(t=>t.id)]
  steps.forEach((s,i)=>{
    check(s.label && stepCommands.includes(s.command) && d.tools.some(t=>t.id===s.toolId && t.cleared<=gate),id+" 步骤 "+i)
    if(s.move) check((zones.includes(s.move.from) || (s.move.from==="previous" && i>0)) && zones.includes(s.move.to) && s.move.name && s.move.prop,id+" 台面路径")
    if(s.move?.ingredientId) check(s.command==="AssembleOrder" && s.move.from==="stock" && s.move.to===s.toolId &&
      s.move.ingredientId===s.move.prop && i>0 && steps[i-1].toolId===s.toolId,id+" 组装投料")
    if(s.restMs!==undefined) check(s.command==="CompleteCooking" && s.move && num(s.restMs,1),id+" 沥油时间")
    if(s.patienceBaselineMs!==undefined) check(s.restMs!==undefined && num(s.patienceBaselineMs,1),id+" 沥油耐心基准")
    if(s.flourDistance!==undefined) check(s.toolId==="board" && s.command==="PrepareIngredient" && num(s.flourDistance) && s.flourDistance>0,id+" 裹粉距离")
    if(s.spiceDistance!==undefined) check(s.toolId==="shaker" && s.command==="SeasonOrder" && num(s.spiceDistance) && s.spiceDistance>0,id+" 撒料距离")
    if(s.command==="StartCooking") check(steps[i+1]?.command==="CompleteCooking" && steps[i+1].toolId===s.toolId,id+" 起锅")
    if(s.command==="CompleteCooking") check(steps[i-1]?.command==="StartCooking",id+" 下锅")
  })
}
export function validateConfig(d) {
  check(d?.version === 1 || d?.version === 2, "version")
  for (const key of ["menu","tools","customers","levels"]) {
    const rows = d[key]
    check(Array.isArray(rows) && rows.length && new Set(rows.map(r=>r.id)).size===rows.length,key)
    for (const r of rows) {
      const validGate=key==="menu"?menuGate(r.cleared):integer(r.cleared) && r.cleared<d.levels.length
      check(typeof r.id==="string" && r.id && r.name && validGate,key+"."+r.id)
    }
  }
  for (const t of d.tools) {
    check(t.unlockCost===undefined || integer(t.unlockCost),t.id+" 解锁费")
    if(t.patienceBaselineMs!==undefined)check(num(t.patienceBaselineMs,1),t.id+" 设备耐心基准")
    check(integer(t.baseCapacity??1,1) && (t.capacityCosts===undefined || (Array.isArray(t.capacityCosts) && t.capacityCosts.every(v=>integer(v,1)))),t.id+" 容量")
    check(t.art && t.usage && num(t.ms,1) && num(t.efficiencyGain) && integer(t.upgradeCleared) && Array.isArray(t.upgradeCosts) && t.upgradeCosts.every(v=>integer(v,1)),t.id)
  }
  for (const m of d.menu) {
    check(integer(m.orderWeight??1,1),m.id+" 点单权重")
    const steps=d.recipes[m.recipe]
    check(m.baseCost===undefined || integer(m.baseCost),m.id+" 单份成本")
    check(m.extraPrepPatience===undefined || num(m.extraPrepPatience),m.id+" 组装耐心")
    check(m.art && integer(m.price,1) && (m.unlockCost===undefined || integer(m.unlockCost)) && Array.isArray(steps) && steps.length,m.id)
    validateSteps(d,steps,m.cleared,m.id)
    const seasoned=d.seasonedRecipes?.[m.recipe]
    if(seasoned){
      check(Array.isArray(seasoned) && seasoned.filter(step=>step.spiceDistance).length===1,m.id+" 加料配方")
      validateSteps(d,seasoned,Math.max(m.cleared,d.tools.find(t=>t.id==="shaker")?.cleared??0),m.id)
    }
  }
  if(d.seasonings!==undefined){
    check(Array.isArray(d.seasonings) && new Set(d.seasonings.map(s=>s.id)).size===d.seasonings.length,"香料选项")
    for(const spice of d.seasonings)check(typeof spice.id==="string" && spice.id && spice.name && spice.art &&
      integer(spice.unlockCost,1) && integer(spice.priceBonus,1) && (spice.baseCost===undefined || integer(spice.baseCost)) && d.tools.some(t=>t.id==="shaker"),"香料配置")
    for(const customer of d.customers)if(customer.preferredSeasoning)
      check(d.seasonings.some(s=>s.id===customer.preferredSeasoning),customer.id+" 香料偏好")
  }
  check(d.additionalSetMeals===undefined || Array.isArray(d.additionalSetMeals),"套餐列表")
  const sets=configuredSetMeals(d)
  check(new Set(sets.map(m=>m.id)).size===sets.length,"套餐名称 ID 重复")
  for(const meal of sets){
    check(typeof meal.id==="string" && meal.id && !d.menu.some(m=>m.id===meal.id) && meal.name && meal.art && rate(meal.chance) && integer(meal.price,1) &&
      (meal.unlockCost===undefined || integer(meal.unlockCost)) &&
      (meal.cleared===undefined || menuGate(meal.cleared)) && Array.isArray(meal.items) &&
      meal.items.length>=2 && meal.items.every(id=>d.menu.some(m=>m.id===id)),"套餐")
  }
  for (const c of d.customers) check(c.art && c.request && num(c.patience,0.01) && num(c.budget,1) && (!c.special || num(c.minQuality,1)) &&
    d.menu.some(m=>m.cleared<=c.cleared && m.price<=c.budget),c.id)
  for(const guest of d.customers)if(guest.favoriteMenuIds!==undefined){
    check(Array.isArray(guest.favoriteMenuIds) && guest.favoriteMenuIds.every(id=>typeof id==="string" && id.length>0),guest.id+" 偏好餐品")
  }
  const starter=d.menu.filter(m=>m.cleared===0 && !m.unlockCost && d.recipes[m.recipe].every(step=>
    !d.tools.some(t=>t.unlockCost && [step.toolId,step.move?.from,step.move?.to].includes(t.id))))
  check(d.customers.some(c=>!c.special && c.cleared===0 && starter.some(m=>m.price<=c.budget)),"初始顾客与菜单")
  for (const [id,f] of Object.entries(d.difficulty)) check(num(f.interval,1) && num(f.patience,1) && num(f.extraItemPatience??0) && integer(f.capacity,1) && integer(f.maxItems,1) && rate(f.comboChance) && rate(f.specialChance) && num(f.timeScale,0.01) && num(f.idealHold),id)
  d.levels.forEach((l,i)=>check(l.cleared===i && l.day===i+1 && d.difficulty[l.difficulty] && num(l.duration,1) && integer(l.visitors,1) && integer(l.reward),l.id))
  if(d.orderScale!==undefined)check(rate(d.orderScale) && d.orderScale>0,"客流比例")
  for(const l of d.levels)if(l.previousVisitors!==undefined)check(integer(l.previousVisitors,1),l.id+" 原客流")
  if(d.endlessFromDay!==undefined)check(integer(d.endlessFromDay,d.levels.length+1),"无尽经营起始日")
  const e=d.economy
  check(integer(e.firstUpgradePrice??0) && integer(e.setMealReward??0),"首次改造费用与套餐奖励")
  check(integer(e.queuedMealBufferMs??0),"套餐排队缓冲")
  check(integer(e.mealQueueSpacingMs??0),"套餐积压到店间隔")
  check(rate(e.tipRate) && integer(e.loss) && num(e.maxQuality,1) && num(e.minQuality,1) && e.maxQuality>=e.minQuality && num(e.lateDecayPerSec) && rate(e.speedWeight),"economy")
  return true
}
