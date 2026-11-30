import {ownsMenu,canServeMenu} from "./menu-unlocks.mjs"
import {requestSeasonings} from "./seasonings.mjs"
import {menuPrice} from "./economy.mjs"
import {preparePortions,remainingWork} from "./portions.mjs"
const pick=(rows,random)=>rows[Math.min(rows.length-1,Math.floor(random()*rows.length))]

// A favourite dish (or a set containing one) has two chances to each other choice's one.
function pickFood(offers,customer,random) {
  if(!customer.favoriteMenuIds?.length)return pick(offers,random)
  const weights=offers.map(offer=>{
    const liked=offer.items ? offer.items.some(id=>customer.favoriteMenuIds.includes(id)) : customer.favoriteMenuIds.includes(offer.id)
    return liked?2:1
  })
  let draw=random()*weights.reduce((total,n)=>total+n,0)
  for(let i=0;i<offers.length;i++){
    draw-=weights[i]
    if(draw<0)return offers[i]
  }
  return offers[offers.length-1]
}
export function arrive(s, catalog, random, emit) {
  const owned=catalog.menu.filter(m=>canServeMenu(m,s.profile))
  const people=catalog.customers.filter(c=>c.cleared<=s.profile.cleared && owned.some(m=>m.price<=c.budget))
  const specials=people.filter(c=>c.special)
  const pool=specials.length && random()<s.difficulty.specialChance ? specials : people.filter(c=>!c.special)
  const customer=pick(pool,random), items=[]
  const prepared=catalog.setMeals.filter(m=>m.cleared<=s.profile.cleared && m.items.every(id=>owned.some(dish=>dish.id===id)))
  const offers=prepared.filter(m=>ownsMenu(m,s.profile) && m.price<=customer.budget && m.items.length<=s.difficulty.maxItems)
  const meal=offers.length>1?pickFood(offers,customer,random):offers[0]
  const orderedSet=meal && random()<meal.chance
  if(orderedSet)items.push(...meal.items)
  else {
    let budget=customer.budget
    do {
      const choices=owned.filter(m=>m.price<=budget)
      if(!choices.length) break
      const menu=pickFood(choices,customer,random)
      items.push(menu.id)
      budget-=menu.price
    } while(!prepared.length && items.length<s.difficulty.maxItems && random()<s.difficulty.comboChance)
  }
  const id=s.session+"-"+s.level.id+"-"+(++s.admitted)
  // A guest also waits for the remaining hand-assembled dishes ahead of their ticket.
  const queuedItems=items.concat(...s.orders.map(o=>o.portions?remainingWork(o).map(p=>p.items[p.itemIndex]):o.items.slice(o.itemIndex)))
  const assemblyTime=queuedItems.reduce((ms,id)=>ms+(owned.find(m=>m.id===id)?.extraPrepPatience??0),0)
  const patience=s.difficulty.patience+(items.length-1)*(s.difficulty.extraItemPatience??0)+assemblyTime
  const setMealId=orderedSet?meal.id:null
  const seasoningRequests=requestSeasonings(customer,items,menuPrice(items,setMealId,catalog),catalog,s.profile)
  const order={id,number:s.admitted,customer,items,setMealId,setMealName:orderedSet?meal.name:null,seasoningRequests,itemIndex:0,stepIndex:0,selectedMenu:null,selectedTool:null,
    arrived:s.now,expires:s.now+Math.round(patience*customer.patience),
    job:null,hold:null,quality:catalog.economy.maxQuality,started:null}
  preparePortions(order)
  s.orders.push(order)
  if(!s.profile.visitedCustomerIds.includes(customer.id)){
    s.profile.visitedCustomerIds.push(customer.id)
    emit("CustomerDiscovered",{customerId:customer.id})
  }
  emit("CustomerArrived",{orderId:id,customer:customer.id}); emit("OrderCreated",{orderId:id,items:[...items],setMealId,seasoningRequests})
}
