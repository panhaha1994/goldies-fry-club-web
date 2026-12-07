import {fryerSnapshot,restoreFryerSlots} from "./domain/fryer.mjs"
import {rackSnapshot,restoreRackSlots,fillWaitingRackSlots} from "./domain/rack.mjs"
import {prepChoices,newPrep,addToCounter,counterSummary,matchPrepared,detachWork,restorePrep} from "./domain/advance-prep.mjs"
import {stockTray,sendStock} from "./domain/stock.mjs"
import {spreadAcrossDish,coatingProgress} from "./domain/coating.mjs"
import {arrive,remainingMachineAllowance} from "./domain/customers.mjs"
import {menuOffer,buyMenu} from "./domain/menu-unlocks.mjs"
import {buyTool,toolOffer,shopLevelFor,perfectEquipmentBlocked} from "./domain/tool-unlocks.mjs"
import {seasoningOffer,buySeasoning,selectSeasoning} from "./domain/seasonings.mjs"
import {stepFor,recipeFor,finishJob,kitchen,stationLoad,capacityFor,placementBlock,moveFor,pickupWindow,machineDuration} from "./domain/kitchen.mjs"
import {sale,failOrder,removeOrder,orderBonus,bonusMultiplier} from "./domain/economy.mjs"
import {dailyAccounting,emptyCostLedger,menuMargin,recordFoodSale,recordTimeoutSale,restoreCostLedger} from "./domain/operating-cost.mjs"
import {profileFor,catalogForProfile,settle,upgrade,upgradeCost,workshopOpen,staminaRules as standardStamina} from "./domain/progression.mjs"
import {businessDay,previousShiftVisitors,previousScaledVisitors} from "./domain/business-day.mjs"
import {copyData} from "./copy-data.mjs"
import {preparePortions,saveTicket,remainingWork,currentWork} from "./domain/portions.mjs"

export function createGame(settings,random=Math.random,{freeOpening=false}={}) {
  const staminaRules=freeOpening?{...standardStamina,dayCost:0}:standardStamina
  const catalog=settings.getInitialConfig(), listeners=new Set()
  let s,c,openingProfile,shiftBonusCap,seq=0,prep
  let hasRackWaiters=false
  const emptyPrep=()=>({seq:0,work:[],food:[]})
  function reset(profile) {
    prep=emptyPrep()
    hasRackWaiters=false
    openingProfile=null
    c=catalogForProfile(catalog,profile)
    shiftBonusCap=shopLevelFor(c,profile).bonusCap
    const {level,difficulty}=businessDay(c,profile.cleared+1)
    s={phase:"ready",profile,level,difficulty,
      now:0,admitted:0,nextArrival:0,orders:[],stats:{served:0,lost:0,revenue:0,tips:0,loss:0,perfectOrders:0,perfectStreak:0,peakBonusStacks:0,bonusCoins:0,costLedger:emptyCostLedger()},result:null,session:++seq}
  }
  const publish=events=>{ for(const e of events) for(const fn of listeners) fn(copyData(e)) }
  function initialize(saved) { reset(profileFor(saved,catalog)); publish([{type:"SessionChanged"}]); return getGameSnapshot() }
  function exportShift({allowOpen=false}={}) {
    if(s.phase!=="paused" && !(allowOpen && s.phase==="open"))throw Error("请先暂停营业。")
    const {profile,now,admitted,orders,stats,session}=s
    return copyData({version:11,visitors:s.level.visitors,prep,day:s.level.day,profile,openingProfile,now,admitted,orders:orders.map(saveTicket),stats,session,
      nextArrival:Number.isFinite(s.nextArrival)?s.nextArrival:null})
  }
  function restoreShift(slot,{allowPaused=false}={}) {
    if(s.phase!=="ready" && !(allowPaused && s.phase==="paused"))throw Error("请在开店前读取存档。")
    const invalid=()=>{throw Error("本机营业存档无效。")}
    const count=n=>Number.isSafeInteger(n) && n>=0
    if(![1,2,3,4,5,6,7,8,9,10,11].includes(slot?.version) || !slot.profile || !slot.openingProfile)invalid()
    const profile=profileFor(slot.profile,catalog), opening=profileFor(slot.openingProfile,catalog)
    const config=catalogForProfile(catalog,profile)
    const {level:scheduled,difficulty}=businessDay(config,profile.cleared+1)
    const previousVisitors=previousShiftVisitors(config,scheduled.day)
    const visitors=slot.version<6?previousVisitors:slot.visitors
    if(visitors!==scheduled.visitors && visitors!==previousVisitors && visitors!==previousScaledVisitors(config,scheduled.day))invalid()
    const level={...scheduled,visitors,targetOrders:visitors}
    const {now,session}=slot
    let {admitted,nextArrival}=slot
    if(slot.day!==level.day || opening.cleared!==profile.cleared || !Number.isFinite(now) || now<0 ||
       !count(session) || !count(admitted) || admitted>level.visitors ||
       !(admitted===level.visitors?nextArrival===null:Number.isFinite(nextArrival) && nextArrival>=now))invalid()
    const orders=copyData(slot.orders), stats=copyData(slot.stats)
    if(!Array.isArray(orders) || orders.length>difficulty.capacity || !stats ||
       !["served","lost","revenue","tips","loss"].every(k=>count(stats[k])) || !count(stats.setMealRewards??0) ||
       stats.lost>level.visitors || new Set(orders.map(o=>o.id)).size!==orders.length)invalid()
    if(slot.version<5 && stats.lost){
      admitted-=stats.lost
      if(nextArrival===null)nextArrival=now+difficulty.interval
    }
    const departures=stats.expiredOrders??0
    if(!count(departures) || departures>stats.lost || admitted!==stats.served+departures+orders.length)invalid()
    // Old shifts have no quality history. Preserve their credited revenue and start at zero layers.
    if(stats.perfectOrders===undefined)stats.perfectOrders=0
    if(stats.perfectStreak===undefined)stats.perfectStreak=0
    if(stats.bonusCoins===undefined)stats.bonusCoins=0
    if(!count(stats.perfectOrders) || stats.perfectOrders>stats.served ||
       !count(stats.perfectStreak) || stats.perfectStreak>stats.perfectOrders ||
       !count(stats.bonusCoins) ||
       stats.bonusCoins>stats.revenue || (stats.perfectOrders===0 && stats.bonusCoins!==0))invalid()
    if(!restoreCostLedger(stats,slot.version))invalid()
    const bonusCap=shopLevelFor(config,opening).bonusCap
    if(stats.peakBonusStacks!==undefined && (!count(stats.peakBonusStacks) ||
       stats.peakBonusStacks<Math.min(stats.perfectStreak,bonusCap) ||
       stats.peakBonusStacks>Math.min(stats.perfectOrders,bonusCap)))invalid()
    for(const o of orders){
      const customer=config.customers.find(row=>row.id===o.customer?.id)
      if(!customer || !count(o.number) || o.number<1 || o.number>admitted+stats.lost || o.id!==session+"-"+level.id+"-"+o.number ||
         !Array.isArray(o.items) || !o.items.length || !o.items.every(id=>config.menu.some(m=>m.id===id)) ||
         (o.setMealId!=null && !config.setMeals.some(m=>m.id===o.setMealId)) ||
         !Array.isArray(o.seasoningRequests) || o.seasoningRequests.length!==o.items.length ||
         !o.seasoningRequests.every(r=>r===null || config.seasonings?.some(sp=>sp.id===r.id && sp.priceBonus===r.priceBonus)) ||
         !Number.isFinite(o.quality) ||
         !count(o.itemIndex) || o.itemIndex>o.items.length || !count(o.stepIndex) ||
         (o.itemIndex===o.items.length?o.stepIndex!==0:o.stepIndex>=recipeFor(o,config).length) ||
         !Number.isFinite(o.arrived) || o.arrived>now || !Number.isFinite(o.expires) || o.expires<=o.arrived ||
         (slot.version>=10 && (!Number.isFinite(o.perfectExpires) || o.perfectExpires<=o.arrived || o.perfectExpires>o.expires)) ||
         (o.overdue??false)!==(o.expires<=now) ||
         (o.machineAllowance!==undefined && (!count(o.machineAllowance) || o.machineAllowance>=o.expires-o.arrived)))invalid()
      const saved=o.portions
      if(slot.version>=2 && o.items.length>1 && (!Array.isArray(saved) || saved.length!==o.items.length ||
         saved.some(p=>!p || typeof p.packed!=="boolean" || !Number.isFinite(p.quality) || !count(p.stepIndex) ||
           (p.packed && (p.job || p.hold || p.restingTool || p.rackSlot!==undefined || p.stepIndex!==0)))))invalid()
      if(saved && (slot.version<2 || o.items.length<2))invalid()
      const isFinalGuest=admitted===level.visitors && o.number===admitted+stats.lost-departures
      o.perfectEquipmentBlocked=perfectEquipmentBlocked(level,isFinalGuest,config.tools,profile)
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
    if(slot.version<9){
      // v8 already granted the earlier machine allowances. Only unstarted
      // fry steps will run longer when resuming a shift with the new default.
      const fryer=config.tools.find(t=>t.id==="fryer")
      const extraPerFry=slot.version===8 && fryer?.ms===12200 && fryer.patienceBaselineMs===2200
        ? machineDuration(fryer,profile,difficulty)-machineDuration(fryer,profile,difficulty,7200) : 0
      let allowance=0
      for(const order of orders){
        if(order.overdue)continue
        if(slot.version<8){
          allowance+=remainingMachineAllowance(order,config,profile,difficulty,now)
          if(order.machineAllowance!==undefined)continue
        }else if(extraPerFry){
          for(const work of remainingWork(order)){
            const pending=recipeFor(work,config).slice(work.stepIndex+(work.job?1:0))
            allowance+=extraPerFry*pending.filter(step=>step.toolId==="fryer" && step.command==="StartCooking").length
          }
        }
        if(!allowance)continue
        order.machineAllowance=(order.machineAllowance??0)+allowance
        order.expires+=allowance
        for(const part of order.portions??[])part.expires=order.expires
      }
    }
    if(slot.version<10)for(const order of orders){
      order.perfectExpires=order.expires
      for(const part of order.portions??[])part.perfectExpires=order.expires
    }
    const loadedPrep=slot.version>=3?restorePrep(copyData(slot.prep),session,now,config,profile):emptyPrep()
    const work=orders.flatMap(remainingWork).concat(loadedPrep.work)
    // Older shifts released the board as soon as preparation finished. Keep
    // every waiting portion, even if the old shift filled the same place twice.
    for(const row of work){
      if(!row.job && !row.hold && !row.restingTool && row.stepIndex>0 && moveFor(row,config)?.from==="board")
        row.restingTool="board"
    }
    restoreFryerSlots(work,capacityFor("fryer",config,profile))
    const rackCapacity=capacityFor("rack",config,profile)
    if(slot.version<11){
      restoreRackSlots(work,capacityFor("fryer",config,profile),row=>moveFor(row,config))
      for(const row of work)if(row.rackSlot>=rackCapacity)row.rackSlot=null
    }
    hasRackWaiters=restoreRackSlots(work,rackCapacity,row=>moveFor(row,config))
    prep=loadedPrep
    c=config; openingProfile=opening; seq=Math.max(seq,session)
    shiftBonusCap=shopLevelFor(c,opening).bonusCap
    s={phase:"paused",profile,level,difficulty,now,admitted,nextArrival:nextArrival??Infinity,orders,stats,result:null,session}
    publish([{type:"SessionChanged"}])
  }
  function change(fn) {
    const events=[],emit=(type,p={})=>events.push({type,...p})
    const wasShopping=s.phase==="summary",beforeCoins=s.profile.coins
    const error=fn(emit)
    if(error) return {ok:false,error}
    if(wasShopping && s.phase==="summary")s.result.purchaseSpending+=beforeCoins-s.profile.coins
    if(hasRackWaiters)hasRackWaiters=fillWaitingRackSlots(kitchenState().orders,capacityFor("rack",c,s.profile),emit)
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
    if(s.admitted>=s.level.visitors){s.nextArrival=Infinity;return}
    const backlogged=s.level.day>=41 && s.orders.filter(o=>o.setMealId && remainingWork(o).length>=2).length>=2
    const extra=backlogged?Math.round((c.economy.mealQueueSpacingMs??0)*Math.min(1,(s.level.day-40)/25)):0
    s.nextArrival=s.now+s.difficulty.interval+extra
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
          due=Math.min(due,Math.max(order.expires,s.now))
          for(const p of remainingWork(order))due=Math.min(due,p.job?.end??Infinity)
        }
        for(const w of prep.work)due=Math.min(due,w.job?.end??Infinity)
        if(due>end) break
        s.now=due
        for(const o of [...s.orders]) {
          for(const p of remainingWork(o))if(p.job?.end===due)finishJob(p,s,c,emit)
          if(o.expires<=due){
            const income=recordTimeoutSale(o,s,c)
            failOrder(s,o,c,"expired",emit,income)
            s.stats.lost++
            s.stats.expiredOrders=(s.stats.expiredOrders??0)+1
            removeOrder(s,o,"expired",emit)
          }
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
    s.phase=to
    if(to==="open" && s.orders.some(o=>o.overdue))advance(0)
    publish([{type:"SessionChanged"}]); return {ok:true}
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
    shiftBonusCap=shopLevelFor(c,openingProfile).bonusCap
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
      if(!openingProfile || !["paused","summary"].includes(s.phase))return {ok:false,error:"请在暂停或收工后重新经营本日。"}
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
      const {ticket,work:o}=cmd?.orderId!=null?resolveWork(cmd.orderId,cmd.itemIndex):{}
      if(cmd?.outletMenuId!==undefined){
        const startingPrep=cmd.type==="StartPrep"
        const target=startingPrep?cmd.to:o && stepFor(o,c)?.move?.to
        const menuId=startingPrep?cmd.menuId:o?.items[o.itemIndex]
        if(!["tap","iceCreamMachine"].includes(target) || cmd.outletMenuId!==menuId)
          return "请选择与餐品一致的口味出口。"
      }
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
      if(!o) return "这张小票已离开柜台。"
      if(cmd.type==="SelectSeasoning")return selectSeasoning(cmd,o,emit)
      if(cmd.type==="CoatIngredient" || cmd.type==="SpreadSeasoning"){
        const batch=cmd.type==="CoatIngredient"?kitchenState().orders.filter(work=>work.job?.toolId==="board" && work.job.coating):null
        return spreadAcrossDish(cmd,o,emit,work=>finishJob(work,s,c,emit),batch)
      }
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
    if(o.customer.special && receipt.quality<o.customer.minQuality){
      failOrder(s,o,c,"quality",emit)
      const fresh={id:o.id,number:o.number,customer:o.customer,items:o.items,setMealId:o.setMealId,setMealName:o.setMealName,
        seasoningRequests:o.seasoningRequests,arrived:o.arrived,expires:o.expires,perfectExpires:o.perfectExpires,perfectEquipmentBlocked:o.perfectEquipmentBlocked,queuedMealBufferMs:o.queuedMealBufferMs,
        machineAllowance:o.machineAllowance,overdue:!!o.overdue,
        quality:c.economy.maxQuality,itemIndex:0,stepIndex:0,started:null,job:null,hold:null,selectedMenu:null,selectedTool:null}
      preparePortions(fresh)
      s.orders[s.orders.indexOf(o)]=fresh
      emit("OrderUpdated",{orderId:o.id})
    }
    else {
      const previousStreak=s.stats.perfectStreak
      const withinPerfectTime=s.now<(o.perfectExpires??o.expires)
      const perfect=!o.overdue && !o.perfectEquipmentBlocked && withinPerfectTime && receipt.quality===Math.round(c.economy.maxQuality)
      const bonus=orderBonus(receipt.income,previousStreak,perfect,shiftBonusCap)
      const costs=recordFoodSale(o,receipt,s,c)
      // Older saves may lack a peak. Only publish a peak known from recorded history.
      if(s.stats.peakBonusStacks!==undefined || previousStreak===s.stats.perfectOrders || bonus.bonusStacks===shiftBonusCap)
        s.stats.peakBonusStacks=Math.max(s.stats.peakBonusStacks??Math.min(previousStreak,shiftBonusCap),bonus.bonusStacks)
      if(bonus.perfect)s.stats.perfectOrders++
      s.stats.perfectStreak=bonus.perfectStreak
      s.stats.bonusCoins+=bonus.bonusCoins
      const setMealReward=o.setMealId?(c.economy.setMealReward??0):0
      if(setMealReward)s.stats.setMealRewards=(s.stats.setMealRewards??0)+setMealReward
      s.stats.served++; s.stats.tips+=receipt.tip; s.stats.revenue+=bonus.income
      const ordinaryReason=o.overdue?"交付超时":o.perfectEquipmentBlocked?"设备尚未提速":!withinPerfectTime?"超过完美时限":"起锅迟了"
      emit("OrderCompleted",{orderId:o.id,setMealReward,...receipt,...bonus,...costs,
        perfectMarginMs:(o.perfectExpires??o.expires)-s.now,queuedMealBufferMs:o.queuedMealBufferMs??0,
        ...(bonus.perfect?{}:{ordinaryReason}),...(previousStreak && !bonus.perfect?{breakReason:ordinaryReason}:{})})
      emit("RewardGranted",{kind:"sale",amount:bonus.income})
      removeOrder(s,o,"served",emit)
    }
    settleAfterLastGuest(emit)
  }
  function orderTiming(o) {
    const coverage=o.job?.coating??o.job?.seasoning
    return {patience:o.isPrep?1:Math.max(0,(o.expires-s.now)/(o.expires-o.arrived)),pickup:pickupWindow(o,s,c),
      ...(o.perfectEquipmentBlocked?{perfectEquipmentBlocked:true}:{}),
      ...(o.perfectExpires<o.expires?{perfectRemainingMs:Math.max(0,o.perfectExpires-s.now)}:{}),
      ...(o.job?.coating?{coatingCoverage:coverage.distance.map((d,i)=>coverage.mask&(1<<i)?1:Math.min(1,d/coverage.required))}:{}),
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
    for(const {id} of c.tools){
      stationLoads[id]=stationLoad(id,kitchen,c)
    }
    stationLoads.rack??=stationLoad("rack",kitchen,c)
    const fryerSlots=fryerSnapshot(kitchen.orders,stationLoads.fryer?.capacity??0,c,s.now)
    const rackSlots=rackSnapshot(kitchen.orders,stationLoads.rack.capacity,c,s.now)
    const tools=c.tools.map(t=>{
      const nextCost=upgradeCost(t,s.profile,"speed",c.economy),nextCapacityCost=upgradeCost(t,s.profile,"capacity",c.economy)
      const offer=toolOffer(t,s,workshopOpen(s.phase),c)
      const canShop=workshopOpen(s.phase) && offer.unlocked && s.profile.cleared>=t.upgradeCleared
      const rank=s.profile.upgrades[t.id]??0
      const speed=1+rank*t.efficiencyGain, faster=speed+t.efficiencyGain
      const baseMs=t.id==="rack"?t.ms:t.ms*s.difficulty.timeScale
      const savedSeconds=(baseMs*(1/speed-1/faster)/1000).toFixed(2)
      const shorter=Math.round(100*(1-speed/faster))
      const speedBenefit=t.id==="shaker"?"撒料行程减 "+shorter+"%":t.id==="board"?"备料省 "+savedSeconds+" 秒，裹粉行程减 "+shorter+"%":
        "每份省 "+savedSeconds+" 秒"
      return {...t,...offer,speedBenefit,busy:stationLoads[t.id].occupants[0]??null,
        capacity:stationLoads[t.id].capacity,rank:s.profile.upgrades[t.id]||0,nextCost,nextCapacityCost,
        canSpeedUp:canShop && nextCost!==null && s.profile.coins>=nextCost,
        canExpand:canShop && nextCapacityCost!==null && s.profile.coins>=nextCapacityCost}
    })
    const offer=m=>({...menuOffer(m,c,s,workshopOpen(s.phase)),...menuMargin(m,c,s.profile)})
    const setMeals=c.setMeals.map(offer)
    const shopLevel=shopLevelFor(c,s.profile)
    const playingProfile=openingProfile??s.profile
    const eligibleTickets=s.level.visitors-Number(perfectEquipmentBlocked(s.level,true,c.tools,playingProfile))
    shopLevel.todayCap=Math.min(openingProfile?shiftBonusCap:shopLevel.bonusCap,eligibleTickets)
    const stacks=Math.min(s.stats.perfectStreak,shiftBonusCap)
    const bonus={stacks,streak:s.stats.perfectStreak,multiplier:bonusMultiplier(stacks)}
    return copyData({...s,bonus,shopLevel,setMealReward:c.economy.setMealReward??0,staminaRules,nextArrival:Number.isFinite(s.nextArrival)?s.nextArrival:null,orders,workOrders,fryerSlots,rackSlots,prepWork,preparedFood:counterSummary(prep.food,c),tools,stationLoads,setMeals,setMeal:c.setMeal?setMeals[0]:null,
      balance:Math.max(0,s.profile.coins+(["open","paused"].includes(s.phase)?dailyAccounting(s.stats).operatingProfit+(s.stats.setMealRewards??0):0)),
      menu:c.menu.map(m=>({...offer(m),recipeSteps:c.recipes[m.recipe]})),
      customers:c.customers.map(guest=>({...guest,unlocked:s.profile.visitedCustomerIds.includes(guest.id)})),
      seasonings:(c.seasonings??[]).map(spice=>seasoningOffer(spice,c,s,workshopOpen(s.phase)))})
  }
  reset(profileFor(null,catalog))
  return {initialize,startGame,getPrepChoices:()=>copyData(prepChoices(c,s.profile)),exportShift,restoreShift,getStockTray:activeId=>stockTray(kitchenState(),c,resolveWork(activeId).work?.id),pauseGame:()=>phase("open","paused"),resumeGame:()=>phase("paused","open"),restartGame,resetCampaign,creditRewardedVideo,
    advance,dispatchCommand,getGameSnapshot,getKitchenTiming,getPhase:()=>s.phase,getProfile:()=>copyData(s.profile),
    subscribeEvents(fn){listeners.add(fn);return ()=>listeners.delete(fn)}}
}
