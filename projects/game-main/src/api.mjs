import {perfectCue} from "./shop-audio.mjs"
// The host owns wall time and persistence. The simulation owns game time and rules.
export const checkpointKey = "goldies.fry.club.v1"
export function browserCheckpoint(storage,preview){
  const key=preview?checkpointKey+".preview":checkpointKey
  return {
    readCheckpoint:()=>storage.getItem(key)??(preview?storage.getItem(checkpointKey):null),
    writeCheckpoint:value=>storage.setItem(key,value),
    readShift:()=>storage.getItem(key+".shift"),
    writeShift:value=>storage.setItem(key+".shift",value)
  }
}
const checkpointCommands = new Set(["UpgradeTool","UnlockTool","UnlockMenu","UnlockSeasoning","RestartDay"])
function kitchenCue(command){
  if(command.type==="SendStock" || command.type==="StartPrep")return "work"
  if(command.type!=="MoveIngredient" || command.to==="pass")return
  if(command.to==="fryer")return "fry"
  if(command.from==="fryer" && command.to==="rack")return "lift"
  if(command.to==="bag")return "pack"
  return "work"
}

export function createRuntime(simulation,{readCheckpoint,writeCheckpoint,readShift,writeShift,now,onNotice=()=>{},watchRewardedVideo,sound}){
  let previous=now(), writeFailed=false, running=false
  let watching=false,disposed=false
  const getPhase=()=>simulation.getPhase?.()??simulation.getGameSnapshot().phase
  const localSlot=readShift && writeShift ? {
    day(){
      try{return JSON.parse(readShift()??"null")?.day??null}catch{return null}
    },
    save(){
      try{
        writeShift(JSON.stringify(simulation.exportShift()))
        return {ok:true}
      }catch{return {ok:false,error:"未能保存，请检查浏览器的站点存储权限或剩余空间。"}}
    },
    load(){
      try{
        const data=readShift()
        if(!data)return {ok:false,error:"这台设备还没有手动存档。"}
        simulation.restoreShift(JSON.parse(data))
        return {ok:true}
      }catch{return {ok:false,error:"无法读取本机营业存档，当前进度已保留。"}}
    }
  } : null
  function save(){
    try{
      writeCheckpoint(JSON.stringify(simulation.getProfile?.()??simulation.getGameSnapshot().profile))
      writeFailed=false
    }catch{
      if(!writeFailed)onNotice("本机无法保存进度，本次营业仍可继续。")
      writeFailed=true
    }
  }
  try{simulation.initialize(JSON.parse(readCheckpoint()??"null"))}
  catch{simulation.initialize();onNotice("营业记录无法读取，已进入首日准备。")}
  const unsubscribe=simulation.subscribeEvents(event=>{
    if(event.type==="ToolUpgraded" && event.cost>0)sound?.effect("spend")
    if(event.type==="OrderCompleted"){
      const cue=event.perfect===true?perfectCue(event.bonusStacks):"serve"
      sound?.effect(cue)
    }
    if(event.type==="OrderFailed")sound?.stopReward?.()
    if(event.type==="SessionChanged"){
      const phase=getPhase()
      running=phase==="open"
      previous=now()
      sound?.setPhase(phase)
    }
    if(event.type==="LevelCompleted"||event.type==="GameOver"){
      running=false
      sound?.setPhase(event.type==="LevelCompleted"?"summary":"gameover")
      save()
    }
    if(event.type==="EnergyChanged" || event.type==="CustomerDiscovered")save()
  })
  const game=Object.freeze({
    sound,localSlot,
    getPhase,
    getGameSnapshot:simulation.getGameSnapshot,
    getKitchenTiming:simulation.getKitchenTiming,
    getStockTray:simulation.getStockTray,
    getPrepChoices:simulation.getPrepChoices,
    subscribeEvents:simulation.subscribeEvents,
    startGame:simulation.startGame,
    pauseGame:simulation.pauseGame,
    resumeGame:simulation.resumeGame,
    restartGame:simulation.restartGame,
    resetCampaign(){simulation.resetCampaign();save()},
    async watchEnergyAd(){
      const s=simulation.getGameSnapshot()
      if(s.profile.energy>=s.staminaRules.max)return {ok:false,error:"体力已满。"}
      if(watching)return {ok:false,error:"正在播放广告。"}
      if(!["ready","summary","gameover"].includes(s.phase))return {ok:false,error:"请在开店前或结算后观看。"}
      if(!watchRewardedVideo)return {ok:false,error:"当前没有可用的微信激励视频。"}
      watching=true
      try{
        const completed=await watchRewardedVideo()
        if(disposed||completed!==true)return {ok:false,error:"完整观看视频后可恢复体力。"}
        return {ok:true,amount:simulation.creditRewardedVideo()}
      }catch{
        return {ok:false,error:"广告暂时无法播放，请稍后再试。"}
      }finally{watching=false}
    },
    dispatchCommand(command){
      if((command?.type==="SendStock" || command?.type==="MoveIngredient") &&
         command.targetOrderId && command.targetOrderId!==command.orderId){
        const snapshot=simulation.getGameSnapshot()
        if(snapshot.prepWork?.some(row=>row.id===command.orderId))
          return {ok:false,error:"这格已有其他餐品，请放到当前备餐对应的工位。"}
        const ticket=(snapshot.workOrders??snapshot.orders).find(o=>o.id===command.orderId)
        if(ticket?.portions?.some(p=>p.id===command.targetOrderId))
          return {ok:false,error:"这格是同一张小票的另一份，请放到第 "+(ticket.itemIndex+1)+" 份的工位。"}
        return {ok:false,error:ticket?"这格属于另一张小票，请放到 #"+String(ticket.number).padStart(2,"0")+" 的工位。":"这张小票已离开柜台。"}
      }
      const result=simulation.dispatchCommand(command)
      if(result.ok && sound){
        const cue=kitchenCue(command)
        if(cue)sound.effect(cue)
      }
      if(result.ok && checkpointCommands.has(command.type))save()
      return result
    }
  })
  return {game,dispose(){disposed=true;unsubscribe?.()},tick(time){
    if(!Number.isFinite(time))return false
    const elapsed=time-previous
    // Idle views only poll for presentation changes such as resized Cocos
    // canvases, asynchronously loaded art and expiring notices.
    if(elapsed<(running?80:400))return false
    previous=time
    if(running)simulation.advance(elapsed)
    return true
  }}
}
