// Mobile browsers grant audio playback to a native user gesture. Reuse that
// context for music and for reward notes dispatched later by the game clock.
export function mobileAudio(onGesture) {
  if (typeof window === "undefined") return null
  const {navigator} = window
  const Context = window.AudioContext || window.webkitAudioContext
  if (!Context || !(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return null

  let context, fallback = false
  const buffers = new Map()
  function load(url) {
    if (!buffers.has(url)) {
      const entry = {}
      entry.loading = fetch(url).then(response => {
        if (!response.ok) throw Error("Audio HTTP " + response.status)
        return response.arrayBuffer()
      }).then(bytes => new Promise((resolve, reject) => context.decodeAudioData(bytes, resolve, reject)))
        .then(buffer => { entry.buffer = buffer; return buffer })
      buffers.set(url, entry)
      entry.loading.catch(() => buffers.delete(url))
    }
    return buffers.get(url)
  }
  function gesture(event) {
    if (!event.isTrusted) return
    if (!context && !fallback) {
      try { context = new Context({latencyHint:"interactive"}) } catch { fallback = true }
      try { if (navigator.audioSession) navigator.audioSession.type = "playback" } catch {}
    }
    if (context && context.state !== "running") context.resume().catch(() => {})
    onGesture()
  }
  const events = ["pointerup", "touchend", "click", "keydown"]
  for (const name of events) window.addEventListener(name, gesture, true)

  function track() {
    if (fallback) return new Audio()
    if (!context) return null
    const gain = context.createGain()
    gain.connect(context.destination)
    let source, offset = 0, started = 0, revision = 0
    function pause() {
      revision++
      if (!source) return
      offset = (offset + context.currentTime - started) % source.buffer.duration
      source.onended = null
      source.stop()
      source.disconnect()
      source = null
    }
    return {
      src: "", loop: false, ended: false,
      set volume(value) { gain.gain.value = value },
      seek(seconds) { pause(); offset = seconds },
      pause,
      async play() {
        pause()
        this.ended = false
        const request = revision
        const entry = load(this.src)
        const buffer = entry.buffer || await entry.loading
        if (revision !== request) return
        source = context.createBufferSource()
        source.buffer = buffer
        source.loop = this.loop
        source.connect(gain)
        started = context.currentTime
        source.onended = () => {
          source.disconnect()
          source = null
          this.ended = true
          offset = 0
        }
        source.start(0, this.loop ? offset : 0)
      },
      destroy() { pause(); gain.disconnect() }
    }
  }
  return {
    track,
    get ready() { return !!context },
    warm(url) { load(url) },
    dispose() {
      for (const name of events) window.removeEventListener(name, gesture, true)
      buffers.clear()
      context?.close().catch(() => {})
    }
  }
}
