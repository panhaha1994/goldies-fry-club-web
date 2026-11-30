import {prepChoices,newPrep,addToCounter,counterSummary,matchPrepared,detachWork,restorePrep} from "./domain/advance-prep.mjs"
import {stockTray,sendStock} from "./domain/stock.mjs"
import {spreadAcrossDish,coatingProgress} from "./domain/coating.mjs"
import {arrive} from "./domain/customers.mjs"
import {menuOffer,buyMenu} from "./domain/menu-unlocks.mjs"
import {buyTool,toolOffer} from "./domain/tool-unlocks.mjs"
import {seasoningOffer,buySeasoning,selectSeasoning} from "./domain/seasonings.mjs"
import {stepFor,recipeFor,finishJob,kitchen,stationLoad,placementBlock,moveFor,pickupWindow} from "./domain/kitchen.mjs"
import {sale,failOrder,removeOrder} from "./domain/economy.mjs"
import {profileFor,catalogForProfile,settle,upgrade,upgradeCost,workshopOpen,staminaRules as standardStamina} from "./domain/progression.mjs"
import {businessDay} from "./domain/business-day.mjs"
import {copyData} from "./copy-data.mjs"
import {preparePortions,saveTicket,remainingWork,currentWork} from "./domain/portions.mjs"

export function createGame(settings,random=Math.random,{freeOpening=false}={}) {
  const staminaRules=freeOpening?{...standardStamina,dayCost:0}:standardStamina
  const catalog=settings.getInitialConfig(), listeners=new Set()
  let s,c,openingProfile,seq=0,prep
  const emptyPrep=()=>({seq:0,work:[],food:[]})
  function reset(profile) {
    prep=emptyPrep()
    openingProfile=null
    c=catalogForProfile(catalog,profile)
    const {level,difficulty}=businessDay(c,profile.cleared+1)
    s={phase:"ready",profile,level,difficulty,
      now:0,admitted:0,nextArrival:0,orders:[],stats:{served:0,lost:0,revenue:0,tips:0,loss:0},result:null,session:++seq}
  }
  const publish=events=>{ for(const e of events) for(const fn of listeners) fn(copyData(e)) }
  function initialize(saved) { reset(profileFor(saved,catalog)); publish([{type:"SessionChanged"}]); return getGameSnapshot() }
  function exportShift() {
    if(s.phase!=="paused")throw Error("请先暂停营业。")
    const {profile,now,admitted,orders,stats,session}=s
    return copyData({version:3,prep,day:s.level.day,profile,openingProfile,now,admitted,orders:orders.map(saveTicket),stats,session,
      nextArrival:Number.isFinite(s.nextArrival)?s.nextArrival:null})
  }
  function restoreShift(slot) {
    if(s.phase!=="ready")throw Error("请在开店前读取存档。")
    const invalid=()=>{throw Error("本机营业存档无效。")}
    const count=n=>Number.isSafeInteger(n) && n>=0
    if(![1,2,3].includes(slot?.version) || !slot.profile || !slot.openingProfile)invalid()
    const profile=profileFor(slot.profile,catalog), opening=profileFor(slot.openingProfile,catalog)
    const config=catalogForProfile(catalog,profile)
    const {level,difficulty}=businessDay(config,profile.cleared+1)
    const {now,admitted,session,nextArrival}=slot
    if(slot.day!==level.day || opening.cleared!==profile.cleared || !Number.isFinite(now) || now<0 ||
       !count(session) || !count(admitted) || admitted>level.visitors ||
       !(admitted===level.visitors?nextArrival===null:Number.isFinite(nextArrival) && nextArrival>=now))invalid()
    const orders=copyData(slot.orders), stats=copyData(slot.stats)
    if(!Array.isArray(orders) || orders.length>difficulty.capacity || !stats ||
       !["served","lost","revenue","tips","loss"].every(k=>count(stats[k])) || !count(stats.setMealRewards??0) ||
       admitted!==stats.served+stats.lost+orders.length || new Set(orders.map(o=>o.id)).size!==orders.length)invalid()
    for(const o of orders){
      const customer=config.customers.find(row=>row.id===o.customer?.id)
      if(!customer || !count(o.number) || o.number<1 || o.number>admitted || o.id!==session+"-"+level.id+"-"+o.number ||
         !Array.isArray(o.items) || !o.items.length || !o.items.every(id=>config.menu.some(m=>m.id===id)) ||
         (o.setMealId!=null && !config.setMeals.some(m=>m.id===o.setMealId)) ||
         !Array.isArray(o.seasoningRequests) || o.seasoningRequests.length!==o.items.length ||
         !o.seasoningRequests.every(r=>r===null || config.seasonings?.some(sp=>sp.id===r.id && sp.priceBonus===r.priceBonus)) ||
         !Number.isFinite(o.quality) ||
         !count(o.itemIndex) || o.itemIndex>o.items.length || !count(o.stepIndex) ||
         (o.itemIndex===o.items.length?o.stepIndex!==0:o.stepIndex>=recipeFor(o,config).length) ||
         !Number.isFinite(o.arrived) || o.arrived>now || !Number.isFinite(o.expires) || o.expires<=now)invalid()
      const saved=o.portions
      if(slot.version>=2 && o.items.length>1 && (!Array.isArray(saved) || saved.length!==o.items.length ||
         saved.some(p=>!p || typeof p.packed!=="boolean" || !Number.isFinite(p.quality) || !count(p.stepIndex) ||
           (p.packed && (p.job || p.hold || p.restingTool || p.stepIndex!==0)))))invalid()
      if(saved && (slot.version<2 || o.items.length<2))invalid()
      preparePortions(o,saved)
      for(const work of remainingWork(o)){
       if(work.ticketId && work.stepIndex>=recipeFor(work,config).length)invalid()
       if(work.job){
        const j=work.job, coverage=j.coating??j.seasoning
        if(!stepFor(work,config) || j.command!==stepFor(work,config).command ||
           !Number.isFinite(j.start) || j.start>now || (j.end===null?
           !coverage || !Array.isArray(coverage.distance) || coverage.distance.length!==4 ||
           !coverage.distance.every(n=>Number.isFinite(n) && n>=0) || !Number.isFinite(coverage.required) || coverage.required<=0:
           !Number.isFinite(j.end) || j.end<=now))invalid()
       }
      }
      o.customer=customer
    }
    prep=slot.version>=3?restorePrep(copyData(slot.prep),session,now,config,profile):emptyPrep()
    c=config; openingProfile=opening; seq=Math.max(seq,session)
    s={phase:"paused",profile,level,difficulty,now,admitted,nextArrival:nextArrival??Infinity,orders,stats,result:null,session}
    publish([{type:"SessionChanged"}])
  }
  function change(fn) {
    const events=[],emit=(type,p={})=>events.push({type,...p})
    const error=fn(emit)
    if(error) return {ok:false,error}
    for(const work of prep.work.filter(w=>w.itemIndex===w.items.length)){
      addToCounter(prep.food,work)
      prep.work=prep.work.filter(w=>w!==work)
      emit("PreparedFoodAdded",{prepId:work.id,menuId:work.menuId})
    }
    publish(events); return {ok:true}
  }
  function settleAfterLastGuest(emit) {
    if(s.admitted===s.level.visitors && s.orders.length===0){prep=emptyPrep();settle(s,c,emit)}
  }
  function scheduleNextArrival() {
    s.nextArrival=s.admitted>=s.level.visitors?Infinity:s.now+s.difficulty.interval
  }
  function kitchenState(){
    return {...s,orders:s.orders.flatMap(remainingWork).concat(prep.work)}
  }
  function resolveWork(id,itemIndex){
    const ticket=s.orders.find(t=>t.id===id || t.portions?.some(p=>p.id===id))
    if(!ticket)return {work:prep.work.find(w=>w.id===id)}
    if(ticket.id===id && ticket.portions && Number.isInteger(itemIndex) && itemIndex<ticket.items.length){
      const part=ticket.portions[itemIndex]
      return {ticket,work:part && !part.packed?part:null}
    }
    const work=ticket.id===id?currentWork(ticket):ticket.portions.find(p=>p.id===id && !p.packed)
    return {ticket,work}
  }
  function useKitchen(cmd,o,emit,toolId) {
    const error=kitchen(cmd,o,kitchenState(),c,emit,toolId)
    // Let the next guest order while the first basket cooks, even on opening day.
    if(!error && cmd.type==="StartCooking" && s.admitted===1 &&
       s.admitted<s.level.visitors && s.orders.length<s.difficulty.capacity) {
      arrive(s,c,random,emit)
      scheduleNextArrival()
    }
    return error
  }
  function advance(ms) {
    if(!Number.isFinite(ms) || ms<0) throw Error("无效时间")
    if(s.phase!=="open") return
    const end=s.now+ms
    change(emit=>{
      while(s.phase==="open") {
        let due=s.nextArrival
        for(const order of s.orders){
          due=Math.min(due,order.expires)
          for(const p of remainingWork(order))due=Math.min(due,p.job?.end??Infinity)
        }
        for(const w of prep.work)due=Math.min(due,w.job?.end??Infinity)
        if(due>end) break
        s.now=due
        for(const o of [...s.orders]) {
          if(o.expires<=due) failOrder(s,o,c,"expired",emit)
          else for(const p of remainingWork(o))if(p.job?.end===due)finishJob(p,s,c,emit)
        }
        for(const w of prep.work)if(w.job?.end===due)finishJob(w,s,c,emit)
        if(s.nextArrival===due) {
          if(s.orders.length<s.difficulty.capacity && s.admitted<s.level.visitors) arrive(s,c,random,emit)
          scheduleNextArrival()
        }
        settleAfterLastGuest(emit)
      }
      if(s.phase==="open") s.now=end
      for(const o of kitchenState().orders)if(o.job?.end!=null)
        emit("CookingProgressChanged",{orderId:o.id,progress:(s.now-o.job.start)/(o.job.end-o.job.start)})
    })
  }
  function phase(from,to) {
    if(s.phase!==from) return {ok:false,error:"当前营业状态不支持此操作。"}
    s.phase=to; publish([{type:"SessionChanged"}]); return {ok:true}
  }
  function startGame() {
    if(s.phase!=="ready") return {ok:false,error:"当前无法开店。"}
    if(staminaRules.dayCost>0 && s.profile.paidDay!==s.level.day){
      if(s.profile.energy<staminaRules.dayCost)return {ok:false,error:"体力不足，开店需要 "+staminaRules.dayCost+" 点体力。"}
      s.profile.energy-=staminaRules.dayCost
      s.profile.paidDay=s.level.day
      publish([{type:"EnergyChanged"}])
    }
    openingProfile=copyData(s.profile)
    const result=phase("ready","open")
    if(result.ok) advance(0)
    return result
  }
  function restartGame() {
    if(s.phase!=="gameover")return {ok:false,error:"请在营业失败后重试。"}
    if(s.profile.energy<staminaRules.dayCost)return {ok:false,error:"体力不足，开店需要 "+staminaRules.dayCost+" 点体力。"}
    reset(s.profile); return startGame()
  }
  function resetCampaign() {
    const profile=profileFor(null,catalog)
    profile.energy=s.profile.energy
    reset(profile)
    publish([{type:"SessionChanged"}])
  }
  function creditRewardedVideo() {
    const before=s.profile.energy
    s.profile.energy=staminaRules.max
    if(s.profile.energy!==before)publish([{type:"EnergyChanged"}])
    return s.profile.energy-before
  }
  function dispatchCommand(cmd) {
    if(cmd?.type==="RestartDay"){
      if(!openingProfile || !["paused","summary"].includes(s.phase))return {ok:false,error:"请在暂停或达标结算时重新经营本日。"}
      const profile={...openingProfile,energy:s.profile.energy,visitedCustomerIds:[...s.profile.visitedCustomerIds]}
      reset(profile)
      return startGame()
    }
    let prepId
    const result=change(emit=>{
      if(cmd?.type==="NextLevel") {
        if(s.phase!=="summary") return "当前没有下一营业日。"
        reset(s.profile);emit("SessionChanged");return
      }
      if(cmd?.type==="UpgradeTool") return upgrade(s,c.tools.find(t=>t.id===cmd.toolId),emit,cmd.kind,c.economy)
      if(cmd?.type==="UnlockTool") return buyTool(c.tools.find(t=>t.id===cmd.toolId),s,workshopOpen(s.phase),emit,c)
      if(cmd?.type==="UnlockMenu") return buyMenu(cmd.menuId,c,s,workshopOpen(s.phase),emit)
      if(cmd?.type==="UnlockSeasoning") return buySeasoning(cmd.seasoningId,c,s,workshopOpen(s.phase),emit)
      if(s.phase!=="open") return "请先开始或继续营业。"
      if(cmd?.type==="StartPrep"){
        const choice=prepChoices(c,s.profile).find(m=>m.menuId===cmd.menuId)
        if(!choice || choice.ingredientId!==cmd.ingredientId || choice.targetId!==cmd.to)return "请选择可制作的餐品，把原料放到对应工位。"
        const seasoning=choice.seasonings.find(sp=>sp.id===cmd.seasoningId)
        if(cmd.seasoningId!=null && !seasoning)return "这份餐品不能使用这种香料。"
        const work=newPrep(prep.seq+1,s.session,choice,seasoning,s.now,c.economy.maxQuality)
        const error=sendStock({...cmd,itemIndex:0,stepIndex:0},work,kitchenState(),c,emit,useKitchen)
        if(error)return error
        prep.seq++;prep.work.push(work);prepId=work.id
        emit("PrepStarted",{prepId,menuId:choice.menuId})
        return
      }
      if(cmd?.type==="ServePrepared"){
        for(const ticket of s.orders){
          if(cmd.orderId!=null && ticket.id!==cmd.orderId)continue
          const plan=matchPrepared(ticket,prep.food,c)
          if(!plan)continue
          prep.food=prep.food.filter((_,index)=>!plan.used.has(index))
          for(const work of remainingWork(ticket)){
            if(work.started!=null && work.itemIndex<work.items.length)
              prep.work.push(detachWork(work,++prep.seq,s.session,c))
          }
          ticket.quality=plan.quality;ticket.started=plan.started
          closeSale(ticket,emit)
          return
        }
        return "暂时没有餐品、数量和口味都符合的完整订单。"
      }
      const {ticket,work:o}=resolveWork(cmd?.orderId,cmd?.itemIndex)
      if(!o) return "这张小票已离开柜台。"
      if(cmd.type==="SelectSeasoning")return selectSeasoning(cmd,o,emit)
      if(cmd.type==="CoatIngredient" || cmd.type==="SpreadSeasoning")return spreadAcrossDish(cmd,o,emit,()=>finishJob(o,s,c,emit))
      if(cmd.type==="SendStock")return sendStock(cmd,o,kitchenState(),c,emit,useKitchen)
      if(cmd.type==="MoveIngredient"){
        const move=moveFor(o,c)
        if(!move || o.itemIndex!==cmd.itemIndex || o.stepIndex!==cmd.stepIndex) return "台面状态已更新，请重新拿取。"
        if(cmd.from!==move.from || cmd.to!==move.to) return "放错位置了，请放到提示的台面。"
        const step=stepFor(o,c)
        if(step)return useKitchen({...cmd,type:step.command},o,emit,step.toolId)
        cmd={type:"ServeOrder",orderId:o.id}
      }
      if(cmd.type!=="ServeOrder") return useKitchen(cmd,o,emit)
      if(o!==ticket || stepFor(o,c) || o.itemIndex!==o.items.length) return "小票上的餐品还未全部打包。"
      if(ticket.portions){
        const qualityLoss=ticket.portions.reduce((sum,p)=>sum+Math.max(0,o.quality-p.quality),0)
        o.quality=Math.max(c.economy.minQuality,o.quality-qualityLoss)
        const starts=[o.started,...ticket.portions.map(p=>p.started)].filter(Number.isFinite)
        o.started=starts.length?Math.min(...starts):o.arrived
      }
      closeSale(o,emit)
    })
    return result.ok && prepId?{...result,prepId}:result
  }
  function closeSale(o,emit){
    const receipt=sale(o,s,c)
    if(o.customer.special && receipt.quality<o.customer.minQuality) failOrder(s,o,c,"quality",emit)
    else {
      const setMealReward=o.setMealId?(c.economy.setMealReward??0):0
      if(setMealReward)s.stats.setMealRewards=(s.stats.setMealRewards??0)+setMealReward
      s.stats.served++; s.stats.tips+=receipt.tip; s.stats.revenue+=receipt.income
      emit("OrderCompleted",{orderId:o.id,setMealReward,...receipt});emit("RewardGranted",{kind:"sale",amount:receipt.income})
      removeOrder(s,o,"served",emit)
    }
    settleAfterLastGuest(emit)
  }
  function orderTiming(o) {
    const coverage=o.job?.coating??o.job?.seasoning
    return {patience:o.isPrep?1:Math.max(0,(o.expires-s.now)/(o.expires-o.arrived)),pickup:pickupWindow(o,s,c),
      progress:coverage?coatingProgress(coverage):o.job?(s.now-o.job.start)/(o.job.end-o.job.start):0}
  }
  function getKitchenTiming(orderId) {
    const {work:order}=resolveWork(orderId)
    return {now:s.now,order:order?orderTiming(order):null}
  }
  function orderTitles(order) {
    if(order.setMealName)return [order.setMealName]
    const counts=new Map()
    for(const id of order.items)counts.set(id,(counts.get(id)??0)+1)
    return Array.from(counts,([id,count])=>c.menu.find(m=>m.id===id).name+(count>1?" ×"+count:""))
  }
  function getGameSnapshot() {
    const kitchen=kitchenState(),workOrders=[]
    const orders=s.orders.map(ticket=>{
      const {portions,...base}=ticket
      const parts=portions?.map(p=>({id:p.id,itemIndex:p.itemIndex,packed:p.packed}))
      const packedCount=parts?parts.filter(p=>p.packed).length:ticket.itemIndex
      const remaining=remainingWork(ticket)
      const rows=(remaining.length?remaining:[ticket]).map(o=>({...base,...o,portions:parts,ticketId:ticket.id,
        orderTitles:orderTitles(ticket),packedCount,...orderTiming(o),step:stepFor(o,c)??null,recipe:recipeFor(o,c),
        move:moveFor(o,c),placementBlock:placementBlock(o,stepFor(o,c),kitchen,c),ready:o.itemIndex===o.items.length}))
      workOrders.push(...rows)
      const canServePrepared=!!matchPrepared(ticket,prep.food,c)
      return {...rows[0],id:ticket.id,canServePrepared}
    })
    const prepWork=prep.work.map(w=>({...w,...orderTiming(w),step:stepFor(w,c),recipe:recipeFor(w,c),
      move:moveFor(w,c),placementBlock:placementBlock(w,stepFor(w,c),kitchen,c),ready:false}))
    const stationLoads={}
    for(const id of [...c.tools.map(t=>t.id),"rack"]){
      stationLoads[id]=stationLoad(id,kitchen,c)
    }
    const tools=c.tools.map(t=>{
      const nextCost=upgradeCost(t,s.profile,"speed",c.economy),nextCapacityCost=upgradeCost(t,s.profile,"capacity",c.economy)
      const offer=toolOffer(t,s,workshopOpen(s.phase),c)
      const canShop=workshopOpen(s.phase) && offer.unlocked && s.profile.cleared>=t.upgradeCleared
      const rank=s.profile.upgrades[t.id]??0
      const speed=1+rank*t.efficiencyGain, faster=speed+t.efficiencyGain
      const savedSeconds=(t.ms*s.difficulty.timeScale*(1/speed-1/faster)/1000).toFixed(2)
      const shorter=Math.round(100*(1-speed/faster))
      const speedBenefit=t.id==="shaker"?"撒料行程减 "+shorter+"%":t.id==="board"?"备料省 "+savedSeconds+" 秒，裹粉行程减 "+shorter+"%":"每份省 "+savedSeconds+" 秒"
      return {...t,...offer,speedBenefit,busy:stationLoads[t.id].occupants[0]??null,
        capacity:stationLoads[t.id].capacity,rank:s.profile.upgrades[t.id]||0,nextCost,nextCapacityCost,
        canSpeedUp:canShop && nextCost!==null && s.profile.coins>=nextCost,
        canExpand:canShop && nextCapacityCost!==null && s.profile.coins>=nextCapacityCost}
    })
    const offer=m=>menuOffer(m,c,s,workshopOpen(s.phase))
    const setMeals=c.setMeals.map(offer)
    return copyData({...s,setMealReward:c.economy.setMealReward??0,staminaRules,nextArrival:Number.isFinite(s.nextArrival)?s.nextArrival:null,orders,workOrders,prepWork,preparedFood:counterSummary(prep.food,c),tools,stationLoads,setMeals,setMeal:c.setMeal?setMeals[0]:null,
      balance:Math.max(0,s.profile.coins+(["open","paused"].includes(s.phase)?s.stats.revenue-s.stats.loss+(s.stats.setMealRewards??0):0)),
      menu:c.menu.map(m=>({...offer(m),recipeSteps:c.recipes[m.recipe]})),
      customers:c.customers.map(guest=>({...guest,unlocked:s.profile.visitedCustomerIds.includes(guest.id)})),
      seasonings:(c.seasonings??[]).map(spice=>seasoningOffer(spice,c,s,workshopOpen(s.phase)))})
  }
  reset(profileFor(null,catalog))
  return {initialize,startGame,getPrepChoices:()=>copyData(prepChoices(c,s.profile)),exportShift,restoreShift,getStockTray:activeId=>stockTray(kitchenState(),c,resolveWork(activeId).work?.id),pauseGame:()=>phase("open","paused"),resumeGame:()=>phase("paused","open"),restartGame,resetCampaign,creditRewardedVideo,
    advance,dispatchCommand,getGameSnapshot,getKitchenTiming,getPhase:()=>s.phase,getProfile:()=>copyData(s.profile),
    subscribeEvents(fn){listeners.add(fn);return ()=>listeners.delete(fn)}}
}
