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
  const sound=createShopAudio({wechat,storage:wechat?null:platform.webStorage})
  const web=!wechat && browserCheckpoint(platform.webStorage,platform.freeOpening)
  const runtime = createRuntime(simulation, {
    sound,
    watchRewardedVideo: placement?.watch,
    now: () => milliseconds,
    readCheckpoint() {
      if (!wechat) return web.readCheckpoint()
      const saved = wechat.getStorageSync(checkpointKey)
      if (saved == null || saved === "") return null
      return typeof saved === "string" ? saved : JSON.stringify(saved)
    },
    writeCheckpoint(value) {
      if (wechat) wechat.setStorageSync(checkpointKey, value)
      else web.writeCheckpoint(value)
    },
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

  function disable() {
    if (!enabled) return
    hide()
    enabled = false
    lifecycle.offHide(hide)
    lifecycle.offShow(show)
  }

  return {
    enable() {
      if (disposed || enabled) return
      enabled = true
      lifecycle.onHide(hide)
      lifecycle.onShow(show)
      show()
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
