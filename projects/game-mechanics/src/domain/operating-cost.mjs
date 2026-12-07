import {recipeFor} from "./kitchen.mjs"
const groupNames={starter:"基础菜",purchased:"解锁菜",meal:"套餐",partial:"超时已完成部分",legacy:"旧档已结订单"}
export const emptyCostLedger=()=>({groups:{},equipmentSavings:0})

function portionCost(dish,c,profile,request){
  const spice=request && c.seasonings?.find(row=>row.id===request.id)
  const baseCost=(dish.baseCost??0)+(spice?.baseCost??0)
  const recipe=(spice && c.seasonedRecipes?.[dish.recipe]) || c.recipes[dish.recipe]
  const tools=new Set(recipe.map(step=>step.toolId))
  if(recipe.some(step=>step.restMs && step.move?.to==="rack"))tools.add("rack")
  let ranks=0
  for(const id of tools)ranks+=profile.upgrades[id]??0
  const savings=Math.min(ranks,Math.floor(baseCost/4))
  return {cost:baseCost-savings,savings}
}

export function menuMargin(row,c,profile){
  const cost=row.items?row.items.reduce((sum,id)=>sum+portionCost(c.menu.find(m=>m.id===id),c,profile).cost,0):
    portionCost(row,c,profile).cost
  return {unitCost:cost,unitProfit:row.price-cost}
}

function addGroup(ledger,key,sales,cost){
  const group=ledger.groups[key]??={sales:0,cost:0}
  group.sales+=sales
  group.cost+=cost
}

export function recordFoodSale(o,receipt,s,c){
  const ledger=s.stats.costLedger
  let operatingCost=0,equipmentSavings=0
  for(const [i,id] of o.items.entries()){
    const dish=c.menu.find(m=>m.id===id),request=o.seasoningRequests?.[i]
    const {cost,savings}=portionCost(dish,c,s.profile,request)
    operatingCost+=cost
    equipmentSavings+=savings
    if(!o.setMealId)addGroup(ledger,dish.unlockCost || dish.cleared?"purchased":"starter",dish.price+(request?.priceBonus??0),cost)
  }
  if(o.setMealId)addGroup(ledger,"meal",receipt.base,operatingCost)
  ledger.equipmentSavings+=equipmentSavings
  return {operatingCost,equipmentSavings,foodProfit:receipt.base-operatingCost}
}

export function recordTimeoutSale(order,s,c){
  let totalPrice=0,earnedPrice=0,seasoning=0,cost=0,savings=0
  for(const [i,id] of order.items.entries()){
    const dish=c.menu.find(m=>m.id===id),request=order.seasoningRequests?.[i]
    const work=order.portions?.[i]??order
    const packed=order.portions?work.packed:i<order.itemIndex
    const steps=packed?[]:recipeFor(work,c)
    const fraction=packed?1:steps.length?work.stepIndex/steps.length:0
    totalPrice+=dish.price
    earnedPrice+=dish.price*fraction
    if(packed || steps.slice(0,work.stepIndex).some(step=>step.spiceDistance))seasoning+=request?.priceBonus??0
    const portion=portionCost(dish,c,s.profile,request)
    cost+=portion.cost*fraction
    savings+=portion.savings*fraction
  }
  const meal=order.setMealId && c.setMeals.find(row=>row.id===order.setMealId)
  const income=Math.floor((meal && totalPrice?meal.price*(earnedPrice/totalPrice):earnedPrice)+seasoning+1e-9)
  const operatingCost=Math.ceil(cost-1e-9)
  if(income || operatingCost)addGroup(s.stats.costLedger,"partial",income,operatingCost)
  s.stats.costLedger.equipmentSavings+=Math.floor(savings+1e-9)
  s.stats.revenue+=income
  return income
}

export function dailyAccounting(stats){
  const ledger=stats.costLedger
  const groups=Object.entries(groupNames).filter(([key])=>ledger.groups[key]).map(([key,name])=>{
    const {sales,cost}=ledger.groups[key]
    return {name,sales,cost,profit:sales-cost}
  })
  const foodSales=groups.reduce((sum,g)=>sum+g.sales,0)
  const operatingCost=groups.reduce((sum,g)=>sum+g.cost,0)
  return {foodSales,operatingCost,equipmentSavings:ledger.equipmentSavings,foodProfit:foodSales-operatingCost,
    operatingProfit:stats.revenue-operatingCost-stats.loss,groups}
}

export function restoreCostLedger(stats,version){
  const foodSales=stats.revenue-stats.tips-stats.bonusCoins
  const count=n=>Number.isSafeInteger(n) && n>=0
  if(!count(foodSales))return false
  if(version<4 && stats.costLedger===undefined){
    stats.costLedger=emptyCostLedger()
    if(foodSales)addGroup(stats.costLedger,"legacy",foodSales,0)
  }
  const ledger=stats.costLedger
  if(!ledger || !count(ledger.equipmentSavings) || !ledger.groups || typeof ledger.groups!=="object" || Array.isArray(ledger.groups))return false
  let sales=0,cost=0
  for(const [key,row] of Object.entries(ledger.groups)){
    if(!Object.prototype.hasOwnProperty.call(groupNames,key) || !row || !count(row.sales) || !count(row.cost) || (key==="legacy" && row.cost!==0))return false
    sales+=row.sales
    cost+=row.cost
  }
  return sales===foodSales && count(cost) && ledger.equipmentSavings<=Math.floor(cost/3)
}
