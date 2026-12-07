import {checkpointKey, browserCheckpoint, createRuntime} from "./api.mjs"
import {createVideoPlacement,rewardedVideoUnits} from "./wechat-ads.mjs"
import {createShopAudio} from "./shop-audio.mjs"

// Cocos supplies elapsed seconds. Keep both the simulation and session events
// on this same foreground-only clock across WeChat and web builds.
export function createCocosHost(simulation, platform) {
  const {wechat, mount} = platform
  let lifecycle = platform.lifecycle
  if (wechat?.onAppHide && wechat.offAppHide && wechat.onAppShow && wechat.offAppShow) {
    // A standard WeChat Mini Program exposes app lifecycle events.
    lifecycle = {
      onHide: cb => wechat.onAppHide(cb), offHide: cb => wechat.offAppHide(cb),
      onShow: cb => wechat.onAppShow(cb), offShow: cb => wechat.offAppShow(cb)
    }
  } else if (wechat?.onHide && wechat.offHide && wechat.onShow && wechat.offShow) {
    lifecycle = wechat
  }
  let milliseconds = 0
  let enabled = false
  let hidden = false
  let skipNextFrame = false
  let disposed = false
  let counter, startupNotice
  const placement=createVideoPlacement(wechat,rewardedVideoUnits[platform.adTarget??"minigame"])
  const storage=!wechat && {getItem:key=>platform.webStorage.getItem(key),setItem:(key,value)=>platform.webStorage.setItem(key,value)}
  const sound=createShopAudio({wechat,storage})
  const runtime = createRuntime(simulation, {
    sound,
    watchRewardedVideo: placement?.watch,
    now: () => milliseconds,
    ...(wechat ? {readCheckpoint() {
      const saved = wechat.getStorageSync(checkpointKey)
      if (saved == null || saved === "") return null
      return typeof saved === "string" ? saved : JSON.stringify(saved)
    },
    writeCheckpoint(value) {
      wechat.setStorageSync(checkpointKey, value)
    }} : browserCheckpoint(storage,platform.freeOpening)),
    onNotice(message) {
      if (counter) counter.notify(message)
      else startupNotice = message
    }
  })
  counter = mount(runtime.game, startupNotice)

  function hide() {
    if (!enabled || hidden) return
    hidden = true
    sound.setVisible(false)
    counter.pauseForBackground()
  }

  function show() {
    if (!enabled || !hidden) return
    hidden = false
    sound.setVisible(true)
    skipNextFrame = true
  }
  const webPage=platform.page,webWindow=webPage?.defaultView
  function visibility(){if(webPage.hidden)hide();else show()}

  function disable() {
    if (!enabled) return
    hide()
    enabled = false
    lifecycle.offHide(hide)
    lifecycle.offShow(show)
    webPage?.removeEventListener("visibilitychange",visibility)
    webWindow?.removeEventListener("pagehide",hide)
    webWindow?.removeEventListener("pageshow",visibility)
  }

  return {
    enable() {
      if (disposed || enabled) return
      enabled = true
      lifecycle.onHide(hide)
      lifecycle.onShow(show)
      webPage?.addEventListener("visibilitychange",visibility)
      webWindow?.addEventListener("pagehide",hide)
      webWindow?.addEventListener("pageshow",visibility)
      if(webPage)visibility();else show()
    },
    disable,
    update(seconds) {
      if (!enabled || hidden) return
      if (skipNextFrame) {
        skipNextFrame = false
        return
      }
      if (!Number.isFinite(seconds) || seconds <= 0) return
      counter.flushInput?.()
      milliseconds += seconds * 1000
      if (runtime.tick(milliseconds)) counter.renderFrame()
    },
    dispose() {
      if (disposed) return
      disable()
      disposed = true
      counter.dispose()
      runtime.dispose()
      sound.dispose()
      placement?.dispose()
    }
  }
}
