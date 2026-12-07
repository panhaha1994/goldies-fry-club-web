import {firstIngredient} from "./stock.mjs"
import {canServeMenu} from "./menu-unlocks.mjs"
import {recipeFor} from "./kitchen.mjs"

export function prepChoices(c,profile) {
  const choices=[]
  for(const dish of c.menu){
    if(!canServeMenu(dish,profile))continue
    const recipe=c.recipes[dish.recipe], first=recipe[0], ingredient=firstIngredient(first)
    if(!ingredient || first.command!=="PrepareIngredient")continue
    const flavored=c.seasonedRecipes?.[dish.recipe]??recipe
    const seasonings=flavored.some(step=>step.spiceDistance) ? (c.seasonings??[]).filter(sp=>profile.purchasedSeasoningIds.includes(sp.id)) : []
    choices.push({menuId:dish.id,name:dish.name,ingredientId:ingredient.id,ingredientName:ingredient.name,
      targetId:first.move?.to??first.toolId,seasonings})
  }
  return choices
}

export function newPrep(seq,session,choice,seasoning,now,quality){
  const request=seasoning?{id:seasoning.id,name:seasoning.name,priceBonus:seasoning.priceBonus}:null
  return {id:"prep-"+session+"-"+seq,number:seq,isPrep:true,menuId:choice.menuId,displayName:choice.name,
    items:[choice.menuId],seasoningRequests:[request],itemIndex:0,stepIndex:0,selectedMenu:null,selectedTool:null,
    started:null,arrived:now,job:null,hold:null,quality}
}

export function addToCounter(food,work){
  food.push({menuId:work.menuId,seasoningId:work.seasoningRequests[0]?.id??null,quality:work.quality,started:work.started})
}

export function counterSummary(food,c){
  const rows=new Map()
  for(const item of food){
    const key=JSON.stringify([item.menuId,item.seasoningId])
    if(!rows.has(key))rows.set(key,{menuId:item.menuId,name:c.menu.find(m=>m.id===item.menuId).name,
      seasoningId:item.seasoningId,seasoningName:c.seasonings?.find(s=>s.id===item.seasoningId)?.name??"",count:0})
    rows.get(key).count++
  }
  return Array.from(rows.values())
}

// Reserve distinct units for repeated dishes, with the customer's exact seasoning.
// A portion already sealed for this ticket can be combined with counter stock.
export function matchPrepared(ticket,food,c){
  const used=new Set(), qualities=[],starts=[]
  for(let i=0;i<ticket.items.length;i++){
    const own=ticket.portions?.[i]??ticket
    if(own.packed || (!ticket.portions && ticket.itemIndex===ticket.items.length)){
      qualities.push(own.quality)
      if(Number.isFinite(own.started))starts.push(own.started)
      continue
    }
    const spice=ticket.seasoningRequests[i]?.id??null
    let best=-1
    for(let n=0;n<food.length;n++){
      const unit=food[n]
      if(used.has(n) || unit.menuId!==ticket.items[i] || unit.seasoningId!==spice)continue
      if(best<0 || unit.quality>food[best].quality)best=n
      if(!ticket.customer.special)break
    }
    if(best<0)return null
    used.add(best);qualities.push(food[best].quality);starts.push(food[best].started)
  }
  const loss=qualities.reduce((sum,q)=>sum+c.economy.maxQuality-q,0)
  const quality=Math.max(c.economy.minQuality,c.economy.maxQuality-loss)
  if(ticket.customer.special && Math.round(quality)<ticket.customer.minQuality)return null
  return {used,quality,started:starts.length?Math.min(...starts):ticket.arrived}
}

// When stock fills an order, its unfinished work can still be used for a later customer.
export function detachWork(work,seq,session,c){
  const index=work.itemIndex,menuId=work.items[index],dish=c.menu.find(m=>m.id===menuId)
  const prep=newPrep(seq,session,{menuId,name:dish.name},work.seasoningRequests[index],work.arrived,work.quality)
  for(const key of ["stepIndex","selectedMenu","selectedTool","started","job","hold","restingTool"])prep[key]=work[key]??null
  if(work.rackSlot!==undefined)prep.rackSlot=work.rackSlot
  return prep
}

export function restorePrep(data,session,now,c,profile){
  const invalid=()=>{throw Error("备餐存档无效。")}
  if(!data || !Number.isSafeInteger(data.seq) || data.seq<0 || !Array.isArray(data.work) || !Array.isArray(data.food))invalid()
  const choices=prepChoices(c,profile), ids=new Set()
  const choiceFor=(id,spice)=>choices.find(m=>m.menuId===id && (spice===null || m.seasonings.some(s=>s.id===spice)))
  const qualityOK=q=>Number.isFinite(q) && q>=c.economy.minQuality && q<=c.economy.maxQuality
  const timeOK=t=>Number.isFinite(t) && t>=0 && t<=now
  for(const item of data.food)if(!item || !choiceFor(item.menuId,item.seasoningId) || !qualityOK(item.quality) || !timeOK(item.started))invalid()
  for(const w of data.work){
    if(!w || !w.isPrep || w.id!=="prep-"+session+"-"+w.number || ids.has(w.id) ||
      !Number.isSafeInteger(w.number) || w.number<1 || w.number>data.seq ||
      !Array.isArray(w.items) || w.items.length!==1 || w.items[0]!==w.menuId || w.itemIndex!==0 ||
      !Array.isArray(w.seasoningRequests) || w.seasoningRequests.length!==1 || !qualityOK(w.quality) ||
      !timeOK(w.started) || !timeOK(w.arrived))invalid()
    const request=w.seasoningRequests[0],choice=choiceFor(w.menuId,request?.id??null)
    if(!choice || w.selectedMenu!==w.menuId || w.ticketId || w.packed ||
      (request!==null && !choice.seasonings.some(sp=>sp.id===request?.id && sp.priceBonus===request.priceBonus)))invalid()
    const steps=recipeFor(w,c)
    if(!Number.isInteger(w.stepIndex) || w.stepIndex<0 || !steps[w.stepIndex])invalid()
    const job=w.job,step=steps[w.stepIndex]
    if(job){
      const tool=job.command==="CompleteCooking"?step.move.to:step.toolId
      const coverage=job.coating??job.seasoning
      if(job.command!==step.command || job.toolId!==tool || !timeOK(job.start) ||
        (job.end===null ? !(coverage && Array.isArray(coverage.distance) && coverage.distance.length===4 &&
          coverage.distance.every(n=>Number.isFinite(n) && n>=0) && Number.isFinite(coverage.required) && coverage.required>0)
          : !Number.isFinite(job.end) || job.end<=now))invalid()
    }
    ids.add(w.id)
  }
  return data
}

