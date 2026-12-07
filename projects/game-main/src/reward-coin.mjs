// The approved 09 sample is a mono, 16-bit PCM WAV with a 44-byte header.
export function pitchCoin(source,tier){
  if(tier===1)return source
  const original=new DataView(source), frames=(source.byteLength-44)/2
  const speed=2**((tier-1+(tier===15?4:0))/12)
  const count=Math.ceil(frames/speed)
  const result=new ArrayBuffer(44+count*2), wav=new DataView(result)
  new Uint8Array(result,0,44).set(new Uint8Array(source,0,44))
  wav.setUint32(4,result.byteLength-8,true)
  wav.setUint32(40,count*2,true)
  for(let i=0;i<count;i++){
    const pos=i*speed, left=Math.floor(pos)
    const a=original.getInt16(44+left*2,true)
    const b=original.getInt16(44+Math.min(left+1,frames-1)*2,true)
    wav.setInt16(44+i*2,Math.round(a+(pos-left)*(b-a)),true)
  }
  return result
}

// Mini games package just the master coin. Each register is rendered once
// per session into WeChat's audio-readable local storage.
export function rewardPathResolver(wechat,base){
  let master
  const cached=new Map()
  return (name,tier)=>{
    const path=base+"/"+name+".wav"
    if(tier===1 || !wechat?.getFileSystemManager || !wechat.env?.USER_DATA_PATH)return path
    if(cached.has(tier))return cached.get(tier)
    const first=base+"/perfect.wav"
    try{
      const files=wechat.getFileSystemManager()
      master??=files.readFileSync(first)
      const local=wechat.env.USER_DATA_PATH+"/goldies-coin09-"+name+".wav"
      files.writeFileSync(local,pitchCoin(master,tier))
      cached.set(tier,local)
      return local
    }catch{return first}
  }
}
