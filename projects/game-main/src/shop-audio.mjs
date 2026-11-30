const soundKey="goldies.sound.v1"
const defaults={music:50,effects:70}
const clamp=value=>Math.max(0,Math.min(100,Math.round(value)))
const isMusic=name=>name==="music" || name==="shift"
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
  const levels={...defaults},players=new Map()
  let active=false,visible=true,disposed=false,phase="ready",playback=null
  try{
    const raw=wechat?wechat.getStorageSync(soundKey):storage?.getItem(soundKey)
    const saved=typeof raw==="string" && raw?JSON.parse(raw):raw
    for(const key of Object.keys(levels))if(Number.isFinite(saved?.[key]))levels[key]=clamp(saved[key])
  }catch{}
  function player(name){
    if(!players.has(name)){
      const track=tryAudio(()=>wechat?wechat.createInnerAudioContext?.():typeof Audio==="function"?new Audio():null)
      if(!track)return null
      try{
        track.loop=isMusic(name)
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
  function effect(name="work"){
    if(!active||!visible||disposed||!levels.effects)return
    const track=player(name)
    if(!track)return
    tryAudio(()=>{track.volume=levels.effects/100})
    tryAudio(()=>{if(track.seek)track.seek(0);else track.currentTime=0})
    tryAudio(()=>track.play()?.catch(()=>{}))
  }
  return {
    levels:()=>({...levels}),
    activate(){active=true;music()},
    setPhase(value){phase=value;music()},
    effect,
    setVolume(key,value){
      if((key!=="music" && key!=="effects")||!Number.isFinite(value)||disposed)return
      levels[key]=clamp(value)
      const saved=JSON.stringify(levels)
      try{if(wechat)wechat.setStorageSync(soundKey,saved);else storage?.setItem(soundKey,saved)}catch{}
      if(key==="music")music()
      else{
        for(const [name,track] of players)if(!isMusic(name))tryAudio(()=>{track.volume=levels.effects/100})
        effect()
      }
    },
    setVisible(value){
      visible=value
      if(!visible)for(const [name,track] of players)if(!isMusic(name))tryAudio(()=>track.pause())
      music()
    },
    dispose(){
      disposed=true
      playback=null
      for(const track of players.values())release(track)
      players.clear()
    }
  }
}
