export function createFrameSampler(report) {
  let last = null, elapsed = 0
  const intervals = []
  function reset() { last = null; elapsed = 0; intervals.length = 0 }
  function frame(time) {
    if (last !== null) {
      const interval = time - last
      intervals.push(interval)
      elapsed += interval
      if (elapsed >= 5000) {
        intervals.sort((a,b) => a-b)
        report({
          fps: intervals.length * 1000 / elapsed,
          p95: intervals[Math.ceil(intervals.length * .95) - 1],
          longFrames: intervals.filter(ms => ms > 50).length
        })
        reset()
      }
    }
    last = time
  }
  return {frame, reset}
}

export function mountFrameMeter(cc) {
  const label = document.createElement("output")
  label.setAttribute("aria-live", "off")
  label.style.cssText = "position:fixed;top:max(2px,env(safe-area-inset-top));left:max(2px,env(safe-area-inset-left));padding:3px 7px;background:#294e4ef0;color:#fff9eb;border:1px solid #f6e3b8;border-radius:7px;font:12px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums;pointer-events:none"
  const waiting = "正在采样 5 秒…"
  label.textContent = waiting
  document.body.append(label)
  const sample = createFrameSampler(({fps,p95,longFrames}) => {
    label.textContent = fps.toFixed(1)+" FPS · P95 "+p95.toFixed(1)+" ms · >50 ms "+longFrames+" 帧"
  })
  const draw = () => { if (!document.hidden) sample.frame(performance.now()) }
  const reset = () => { sample.reset(); label.textContent = waiting }
  function leave(event) {
    reset()
    if (event.persisted) return
    cc.director.off(cc.Director.EVENT_AFTER_DRAW,draw)
    document.removeEventListener("visibilitychange",reset)
    window.removeEventListener("pagehide",leave)
    label.remove()
  }
  cc.director.on(cc.Director.EVENT_AFTER_DRAW,draw)
  document.addEventListener("visibilitychange",reset)
  window.addEventListener("pagehide",leave)
}
