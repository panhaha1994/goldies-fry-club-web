// Each WeChat app owns its own rewarded-video placement.
export const rewardedVideoUnits={minigame:"",miniprogram:""}

export function createVideoPlacement(wx,adUnitId) {
  if(!wx?.createRewardedVideoAd || !adUnitId)return null
  let cancel
  function watch() {
    if(cancel)return Promise.reject(new Error("广告已打开。"))
    return new Promise((resolve,reject)=>{
      const ad=wx.createRewardedVideoAd({adUnitId})
      let finished=false
      function finish(completed,error){
        if(finished)return
        finished=true
        ad.offClose(onClose)
        ad.offError(onError)
        cancel=null
        ad.destroy?.()
        if(error)reject(error)
        else resolve(completed)
      }
      const onClose=result=>finish(result?.isEnded===true)
      const onError=()=>finish(false,new Error("广告暂时无法播放，请稍后再试。"))
      cancel=()=>finish(false)
      ad.onClose(onClose)
      ad.onError(onError)
      Promise.resolve().then(()=>ad.load()).then(()=>{if(!finished)return ad.show()}).catch(onError)
    })
  }
  return {watch,dispose(){cancel?.()}}
}
