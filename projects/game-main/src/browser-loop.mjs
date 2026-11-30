export function runBrowserLoop({display, page, tick, setVisible, dispose}){
  let frame=null, visible=null, away=false, closed=false
  function draw(time){
    frame=null
    if(!visible || closed)return
    tick(time)
    if(visible && !closed)frame=display.requestAnimationFrame(draw)
  }
  function refresh(){
    const next=!away && !page.hidden
    if(closed || next===visible)return
    visible=next
    setVisible(next)
    if(next)frame=display.requestAnimationFrame(draw)
    else if(frame!==null){display.cancelAnimationFrame(frame);frame=null}
  }
  function close(){
    if(closed)return
    closed=true
    if(frame!==null)display.cancelAnimationFrame(frame)
    page.removeEventListener("visibilitychange",refresh)
    display.removeEventListener("pagehide",hide)
    display.removeEventListener("pageshow",show)
    dispose()
  }
  function hide(event){
    away=true
    refresh()
    if(!event.persisted)close()
  }
  function show(){away=false;refresh()}
  page.addEventListener("visibilitychange",refresh)
  display.addEventListener("pagehide",hide)
  display.addEventListener("pageshow",show)
  refresh()
  return close
}
