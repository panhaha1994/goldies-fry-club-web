import {rewardPathResolver} from "./reward-coin.mjs"
import {mobileAudio} from "./mobile-audio.mjs"

const soundKey="goldies.sound.v1"
const defaults={music:50,effects:70}
const clamp=value=>Math.max(0,Math.min(100,Math.round(value)))
const isMusic=name=>name==="music" || name==="shift"
export const perfectCueLimit=15
const tapIntervalMs=100
export function perfectCue(stacks){
  const tier=Math.min(perfectCueLimit,Math.max(1,Math.trunc(stacks)||1))
  return tier===1?"perfect":"perfect"+tier
}
const cues=["work","fry","lift","pack","serve"]
// Audio is optional. Some mobile backends throw synchronously while resuming.
function tryAudio(operation){
  try{return operation()}catch{return undefined}
}
function release(track){
  tryAudio(()=>track.pause())
  if(track.destroy)tryAudio(()=>track.destroy())
  else if(track.removeAttribute){
    tryAudio(()=>track.removeAttribute("src"))
    tryAudio(()=>track.load())
  }
}

export function createShopAudio({wechat,storage,base="audio"}){
  const levels={...defaults},players=new Map(),lastPlayed=new Map()
  let lastSaleTrack=null
  const rewardVoices=[],rewardPath=rewardPathResolver(wechat,base)
  const pendingTaps=[]
  let tapTimer=null
  let active=false,visible=true,disposed=false,phase="ready",playback=null
  const mobile=!wechat && mobileAudio(activate)
  try{
    const raw=wechat?wechat.getStorageSync(soundKey):storage?.getItem(soundKey)
    const saved=typeof raw==="string" && raw?JSON.parse(raw):raw
    for(const key of Object.keys(levels))if(Number.isFinite(saved?.[key]))levels[key]=clamp(saved[key])
  }catch{}
  function newTrack(){
    return tryAudio(()=>wechat?wechat.createInnerAudioContext?.():mobile?mobile.track():typeof Audio==="function"?new Audio():null)
  }
  function player(name){
    if(!players.has(name)){
      const track=newTrack()
      if(!track)return null
      try{
        track.loop=isMusic(name)
        if(!wechat && !track.loop)track.preload="auto"
        track.src=base+"/"+name+".wav"
      }catch{release(track);return null}
      players.set(name,track)
    }
    return players.get(name)
  }
  function music(){
    let name=phase==="open"?"shift":"music"
    if(!active || !visible || !levels.music || disposed || phase==="paused")name=null
    if(playback && playback.name!==name){
      tryAudio(()=>playback.track.pause())
      playback=null
    }
    if(!name)return
    const track=player(name)
    if(!track)return
    if(!playback || playback.volume!==levels.music)tryAudio(()=>{track.volume=levels.music/100})
    if(playback)playback.volume=levels.music
    if(playback)return
    const request={name,track,volume:levels.music}
    playback=request
    // A delayed rejection from the previous gesture must not cancel the new one.
    const rejected=()=>{if(playback===request)playback=null}
    try{track.play()?.catch(rejected)}catch{rejected()}
  }
  function stopSale(){
    stopCoins()
    if(lastSaleTrack)tryAudio(()=>lastSaleTrack.pause())
    lastSaleTrack=null
  }
  function stopCoins(){
    for(const voice of rewardVoices){
      tryAudio(()=>voice.track.pause())
      voice.free=true
    }
  }
  function playCoin(name){
    if(lastSaleTrack)tryAudio(()=>lastSaleTrack.pause())
    lastSaleTrack=null
    // Five voices cover a 407 ms coin with a new attack every 100 ms.
    let index=rewardVoices.findIndex(v=>v.free || v.track.ended)
    if(index<0 && rewardVoices.length===5)index=0
    let voice
    if(index>=0)[voice]=rewardVoices.splice(index,1)
    else{
      const track=newTrack()
      if(!track)return
      voice={track}
    }
    rewardVoices.push(voice)
    voice.free=false
    const track=voice.track
    tryAudio(()=>{
      if(name!==voice.name){
        track.src=rewardPath(name,Number(name.slice(7))||1)
        voice.name=name
      }else if(track.seek)track.seek(0)
      else track.currentTime=0
      track.volume=levels.effects/100
      track.play()?.catch(()=>{})
    })
  }
  function playEffect(name){
    if(!active||!visible||disposed||!levels.effects)return
    if(name.startsWith("perfect")){playCoin(name);return}
    const sale=name==="serve"
    if(sale)stopSale()
    const track=player(name)
    if(!track)return
    // Multiple callbacks in one input burst should not restart the attack.
    const time=Date.now(),last=lastPlayed.get(name)
    if(sale){
      // Each receipt has an attack of its own, including two rapid sales.
      lastSaleTrack=track
    }else if(name!=="spend" && last!==undefined && time>=last && time-last<55)return
    tryAudio(()=>{track.volume=levels.effects/100})
    if(last!==undefined)tryAudio(()=>{if(track.seek)track.seek(0);else track.currentTime=0})
    lastPlayed.set(name,time)
    tryAudio(()=>track.play()?.catch(()=>{}))
  }
  function cancelTaps(){
    clearTimeout(tapTimer)
    tapTimer=null
    pendingTaps.length=0
  }
  function nextTap(){
    tapTimer=null
    if(!pendingTaps.length)return
    playEffect(pendingTaps.shift())
    // Keep a gap after the last strike too, for back-to-back receipts.
    tapTimer=setTimeout(nextTap,tapIntervalMs)
  }
  function effect(name="work"){
    if(!active||!visible||disposed||!levels.effects)return
    if(name.startsWith("perfect")){
      const count=Math.min(perfectCueLimit,Math.max(1,Math.trunc(Number(name.slice(7)))||1))
      const cue=perfectCue(count)
      if(mobile && count<perfectCueLimit)mobile.warm(base+"/"+perfectCue(count+1)+".wav")
      for(let i=0;i<count;i++)pendingTaps.push(cue)
      if(tapTimer===null)nextTap()
      return
    }
    if(name==="serve")cancelTaps()
    playEffect(name)
  }
  function activate(){
    if(disposed || !visible)return
    const first=!active
    active=true;music()
    if(mobile && levels.effects)mobile.warm(base+"/perfect.wav")
    if(first && levels.effects)for(const cue of cues)player(cue)
  }
  return {
    levels:()=>({...levels}),
    activate,
    setPhase(value){
      if(value==="ready" || value==="paused" || value==="gameover" || (phase==="summary" && value==="open")){
        cancelTaps()
        stopSale()
      }
      phase=value;music()
    },
    effect,
    stopReward(){
      cancelTaps()
      stopCoins()
    },
    setVolume(key,value){
      if((key!=="music" && key!=="effects")||!Number.isFinite(value)||disposed)return
      levels[key]=clamp(value)
      const saved=JSON.stringify(levels)
      try{if(wechat)wechat.setStorageSync(soundKey,saved);else storage?.setItem(soundKey,saved)}catch{}
      if(key==="music")music()
      else{
        if(!levels.effects){cancelTaps();stopSale()}
        for(const {track} of rewardVoices)tryAudio(()=>{track.volume=levels.effects/100})
        for(const [name,track] of players)if(!isMusic(name))tryAudio(()=>{track.volume=levels.effects/100})
        effect()
      }
    },
    setVisible(value){
      visible=value
      if(!visible){cancelTaps();stopSale()}
      if(!visible)for(const [name,track] of players)if(!isMusic(name))tryAudio(()=>track.pause())
      music()
    },
    dispose(){
      disposed=true
      cancelTaps()
      playback=null
      for(const {track} of rewardVoices)release(track)
      rewardVoices.length=0
      for(const track of players.values())release(track)
      players.clear()
      if(mobile)mobile.dispose()
    }
  }
}
