import {ownsMenu,canServeMenu} from "./menu-unlocks.mjs"
import {requestSeasonings} from "./seasonings.mjs"
import {menuPrice} from "./economy.mjs"
import {preparePortions,remainingWork} from "./portions.mjs"
import {recipeFor,machineDuration,drainDuration,capacityFor} from "./kitchen.mjs"
import {perfectDeadline} from "./business-day.mjs"
import {perfectEquipmentBlocked} from "./tool-unlocks.mjs"
const pick=(rows,random)=>rows[Math.min(rows.length-1,Math.floor(random()*rows.length))]

// A favourite dish (or a set containing one) has two chances to each other choice's one.
function pickFood(offers,customer,random) {
  const weights=offers.map(offer=>{
    const liked=offer.items ? offer.items.some(id=>customer.favoriteMenuIds?.includes(id)) : customer.favoriteMenuIds?.includes(offer.id)
    return (offer.orderWeight??1)*(liked?2:1)
  })
  let draw=random()*weights.reduce((total,n)=>total+n,0)
  for(let i=0;i<offers.length;i++){
    draw-=weights[i]
    if(draw<0)return offers[i]
  }
  return offers[offers.length-1]
}
// Count only extra machine time still ahead of the guest. A running job
// keeps its saved deadline, including jobs started with older timings.
export function remainingMachineAllowance(order,c,profile,difficulty,now){
  let allowance=0
  for(const work of remainingWork(order)){
    const steps=recipeFor(work,c)
    for(let i=work.stepIndex;i<steps.length;i++){
      const step=steps[i]
      const job=i===work.stepIndex?work.job:null
      let duration,baseline
      if(step.command==="CompleteCooking"){
        if(step.patienceBaselineMs==null)continue
        duration=drainDuration(step,c,profile)
        baseline=drainDuration(step,c,profile,step.patienceBaselineMs)
      }else{
        const tool=c.tools.find(t=>t.id===step.toolId)
        if(tool.patienceBaselineMs==null || step.flourDistance || step.spiceDistance || step.move?.ingredientId)continue
        duration=machineDuration(tool,profile,difficulty)
        baseline=machineDuration(tool,profile,difficulty,tool.patienceBaselineMs)
      }
      const extra=job?Math.min(job.end-now,job.end-job.start-baseline):duration-baseline
      allowance+=Math.max(0,extra)
    }
  }
  return Math.round(allowance)
}

// Count remaining portions per long-running station at the instant a ticket opens.
// Lifting a basket occupies the drain rack, not another fryer slot.
function machineDemand(tickets,c){
  const demand=new Map()
  for(const ticket of tickets)for(const work of remainingWork(ticket)){
    for(const step of recipeFor(work,c).slice(work.stepIndex)){
      const id=step.move?.to??step.toolId
      if(step.restMs || c.tools.some(t=>t.id===id && t.patienceBaselineMs)){
        demand.set(id,(demand.get(id)??0)+1)
      }
    }
  }
  return demand
}

export function queuedMealBuffer(order,s,c){
  const maximum=c.economy.queuedMealBufferMs??0
  if(!maximum || s.level.day<23 || !order.setMealId || order.items.length<3 || !s.orders.length)return 0
  const ahead=machineDemand(s.orders,c)
  let buffer=0
  for(const [id,portions] of machineDemand([order],c)){
    const queued=ahead.get(id)??0,capacity=capacityFor(id,c,s.profile)
    if(queued>=capacity)return maximum
    if(queued && queued+portions>capacity)buffer=Math.round(maximum/2)
  }
  return buffer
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
    } while(!offers.length && items.length<s.difficulty.maxItems && random()<s.difficulty.comboChance)
  }
  // Old in-progress shifts may need extra customers for previously lost tickets.
  const number=++s.admitted+(s.stats?.lost??0)-(s.stats?.expiredOrders??0)
  const id=s.session+"-"+s.level.id+"-"+number
  // A guest also waits for the remaining hand-assembled dishes ahead of their ticket.
  const queuedItems=items.concat(...s.orders.map(o=>o.portions?remainingWork(o).map(p=>p.items[p.itemIndex]):o.items.slice(o.itemIndex)))
  const assemblyTime=queuedItems.reduce((ms,id)=>ms+(owned.find(m=>m.id===id)?.extraPrepPatience??0),0)
  const patience=s.difficulty.patience+(items.length-1)*(s.difficulty.extraItemPatience??0)+assemblyTime
  const setMealId=orderedSet?meal.id:null
  const seasoningRequests=requestSeasonings(customer,items,menuPrice(items,setMealId,catalog),catalog,s.profile)
  const order={id,number,customer,items,setMealId,setMealName:orderedSet?meal.name:null,seasoningRequests,itemIndex:0,stepIndex:0,selectedMenu:null,selectedTool:null,
    arrived:s.now,expires:s.now+Math.round(patience*customer.patience),
    job:null,hold:null,quality:catalog.economy.maxQuality,started:null}
  order.perfectEquipmentBlocked=perfectEquipmentBlocked(s.level,s.admitted===s.level.visitors,catalog.tools,s.profile)
  preparePortions(order)
  const allowance=[...s.orders,order].reduce((ms,ticket)=>ms+remainingMachineAllowance(ticket,catalog,s.profile,s.difficulty,s.now),0)
  if(allowance){
    order.machineAllowance=allowance
    order.expires+=allowance
  }
  order.perfectExpires=perfectDeadline(s.level.day,order.arrived,order.expires)
  const buffer=Math.min(queuedMealBuffer(order,s,catalog),order.expires-order.perfectExpires)
  if(buffer){
    order.queuedMealBufferMs=buffer
    order.perfectExpires+=buffer
  }
  for(const part of order.portions??[]){
    part.expires=order.expires
    part.perfectExpires=order.perfectExpires
  }
  s.orders.push(order)
  if(!s.profile.visitedCustomerIds.includes(customer.id)){
    s.profile.visitedCustomerIds.push(customer.id)
    emit("CustomerDiscovered",{customerId:customer.id})
  }
  emit("CustomerArrived",{orderId:id,customer:customer.id}); emit("OrderCreated",{orderId:id,items:[...items],setMealId,seasoningRequests})
}
