import {mountShell} from "./shell.mjs"
import {icon} from "./views/icons.mjs"
import {sprite} from "./art/sprites.mjs"
import {drawWindow} from "./art/window.mjs"
import {counter} from "./views/counter.mjs"
import {ticketClock,esc,mealOffers,saleMessage,perfectTimeLabel} from "./views/presenter.mjs"
import {dialogContent} from "./views/dialogs.mjs"
import {installWorktop} from "./views/worktop.mjs"
import {saleSparks} from "./views/sale-sparks.mjs"

export function mountGameUI(game) {
  const removeShell=mountShell()
  const events=new AbortController(), options={signal:events.signal}
  const $=id=>document.getElementById(id)
  const dlg=$("dialog"),scene=$("window"),reduced=matchMedia("(prefers-reduced-motion: reduce)")
  let stockTicket=null,selected=null,view=null,resumeOnClose=false,dirty=true,snapshot
  let prepDraft=null
  let levelParent=null,finalSale=""
  let menuPage="dishes",guestPage=0
  let depart=null,toastTimer,running=false
  const sparks=saleSparks(), pendingSparks=[]
  function clearSparks(){pendingSparks.length=0;sparks.clear()}
  const line=installWorktop($("worktop"),({type,...payload})=>command(type,payload),notify,() => {
   const tray=game.getStockTray(stockTicket===selected?selected:null)
   if(!prepDraft)return tray
   const {ingredientId,menuId,seasoningId,targetId,name}=prepDraft
   return tray.filter(row=>row.id===ingredientId).map(row=>({...row,targetId,detail:"提前备餐 · "+name,
    command:{type:"StartPrep",ingredientId,menuId,seasoningId}}))
  },options,()=>{prepDraft=null})
  $("logo").src=sprite("hen")
  for(const [key,label,glyph] of [["play","营业台","shop"],["menu","菜单图鉴","menu"],["tools","工具升级","tool"]])
   document.querySelector('[data-view="'+key+'"]').innerHTML=icon(glyph,18)+label
  $("manual").innerHTML=icon("help");$("sound").innerHTML=icon("sound")
  $("kitchentitle").innerHTML=icon("chef",22)+"开放式厨房"
  $("windowname").innerHTML=icon("shop",18)+"街角取餐窗"
  dlg.setAttribute("aria-labelledby","dialogheading")
  function notify(msg){$("toast").textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").textContent="",3100)}
  function order(s){
   const rows=[...(s.workOrders??s.orders),...(s.prepWork??[])]
   return rows.find(x=>x.id===selected)||rows.find(x=>x.ticketId===selected?.split("~")[0])||rows[0]
  }
  function nav(){document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===(view==="guests"?"menu":["menu","tools","shopLevel"].includes(view)?view:"play")))}
  function show(key,message=""){
   if(key!=="summary")clearSparks()
   line.closeTray()
   if(key==="shopLevel" && view!=="shopLevel")levelParent=view
   if(!dlg.open){
    resumeOnClose=game.getPhase()==="open"
    if(resumeOnClose)game.pauseGame()
   }
   if(key==="guests" && view!=="guests")guestPage=0
   if(key==="menu" && view!=="menu" && view!=="guests")menuPage="dishes"
   view=key;$("dialogbody").innerHTML=dialogContent(key,game.getGameSnapshot(),key==="summary"?message||finalSale:message,selected,game.sound.levels(),menuPage,guestPage,game.localSlot)
   if(key==="prep"){
    $("prepchoices").innerHTML=game.getPrepChoices().map(row=>'<div class="cardrow"><b>'+esc(row.name)+'</b><div class="prep-flavors">'+
     [{id:"",name:"原味"},...row.seasonings].map(f=>'<button class="mini" data-prep="'+esc(row.menuId)+'" data-flavor="'+esc(f.id)+'">'+esc(f.name)+'</button>').join("")+'</div></div>').join("")
   }
   if(!dlg.open)dlg.showModal()
   if(key==="guests" && !dlg.contains(document.activeElement))dlg.querySelector("[data-close]")?.focus()
   nav()
  }
  function hide(resume=true){
   clearSparks()
   if(resume && view==="shopLevel" && levelParent){show(levelParent);dlg.querySelector('[data-view="shopLevel"]')?.focus();return}
   if(resume && view==="guests"){show("menu");dlg.querySelector('[data-view="guests"]')?.focus();return}
   if(resume && view==="restartDay"){show(game.getPhase()==="paused"?"pause":"summary");return}
   if(dlg.open)dlg.close()
   view=null
   if(resume && resumeOnClose && game.getPhase()==="paused")game.resumeGame()
   resumeOnClose=false;dirty=true;nav();paint()
  }
  const metrics=$("metrics"), nextMetrics=document.createElement("div")
  let lastMetrics=""
  function paintMetrics(html){
   if(html===lastMetrics)return
   lastMetrics=html
   if(!metrics.children.length){metrics.innerHTML=html;return}
   nextMetrics.innerHTML=html
   const served=$("served").closest(".metric")
   for(const [i,next] of Array.from(nextMetrics.children).entries()){
    const cell=metrics.children[i]
    if(cell!==served){cell.replaceWith(next);continue}
    const style=next.getAttribute("style")
    if(style)cell.setAttribute("style",style)
    else cell.removeAttribute("style")
    const fire=cell.querySelector(".perfect-flame"), target=next.querySelector(".perfect-flame")
    if(fire && target){
     for(const attr of ["style","class","aria-label"]){
      const value=target.getAttribute(attr)
      if(fire.getAttribute(attr)!==value)fire.setAttribute(attr,value)
     }
    }else if(fire || target)cell.querySelector("i").innerHTML=next.querySelector("i").innerHTML
    $("served").textContent=next.querySelector("strong").textContent
   }
  }
  function paint(){
   if(dirty)snapshot=game.getGameSnapshot()
   const s=snapshot,o=order(s)
   const live=dirty?{now:s.now,order:o}:game.getKitchenTiming(o?.id)
   running=s.phase==="open"
   if(stockTicket===selected && o && o.ticketId===selected?.split("~")[0])stockTicket=o.id
   selected=o?.id??null
   if(dirty){
    const focused=document.activeElement,attr=["data-act","data-station","data-order","data-portion"].find(a=>focused?.hasAttribute(a)),value=attr&&focused.getAttribute(attr)
    const rankButton=$("shop-rank")
    rankButton.hidden=!s.shopLevel
    if(s.shopLevel)rankButton.textContent="店铺 "+s.shopLevel.level+" 级"
    const v=counter(s,o)
    if(s.phase==="paused")clearSparks()
    paintMetrics(v.metrics)
    for(const key of ["day","status","ticket"])$(key).innerHTML=v[key]
    const savedDay=s.phase==="ready" && game.localSlot?.day()
    if(savedDay){
     const load=document.createElement("button")
     load.className="mini";load.dataset.act="loadShift"
     load.textContent="继续本机存档 · 第 "+savedDay+" 天"
     $("ticket").append(load)
    }
    $("windowstate").innerHTML='<i></i>'+({ready:"STANDBY",open:"OPEN",paused:"PAUSED",summary:"CLOSED",gameover:"CLOSED",finished:"CLOSED"}[s.phase])
    if(attr && !dlg.open)document.querySelector('['+attr+'="'+CSS.escape(value)+'"]:not(:disabled)')?.focus({preventScroll:true})
    line.render({...s,orders:[...(s.workOrders??s.orders),...(s.prepWork??[])]},o)
    dirty=false
   }
   const remaining=ticketClock(s,o,live.now).value
   if($("remaining").textContent!==remaining)$("remaining").textContent=remaining
   for(const ticket of s.orders){
    const urgent=!ticket.overdue && (ticket.expires-live.now)/(ticket.expires-ticket.arrived)<=.2
    const chip=$("ticket").querySelector('[data-order="'+CSS.escape(ticket.id)+'"] .urgent-label')
    if(chip && chip.hidden===urgent)chip.hidden=!urgent
    const current=ticket.id===(o?.ticketId??selected) && $("ticket-urgent")
    if(current && current.hidden===urgent)current.hidden=!urgent
   }
   const meter=live.order
   const deadline=$("perfect-time")
   if(deadline){
    const text=perfectTimeLabel(meter?.perfectRemainingMs??o?.perfectRemainingMs,
      meter?.perfectEquipmentBlocked??o?.perfectEquipmentBlocked)
    if(deadline.textContent!==text)deadline.textContent=text
    if(deadline.hidden!==!text)deadline.hidden=!text
   }
   if(meter && $("patiencebar")){
    $("patiencebar").value=meter.patience
    const percent=Math.ceil(meter.patience*100)+"%"
    if($("patiencetext").textContent!==percent)$("patiencetext").textContent=percent
   }
   if(o?.job && meter && $("jobbar"))$("jobbar").value=meter.progress
   line.updateTiming(meter,o?.job,live.now,o?.quality)
   if(pendingSparks.length){
    const summary=view==="summary"
    const fire=document.querySelector((summary?"#dialog .daily-income":"#metrics")+" .perfect-flame")
    const bell=document.querySelector('[data-zone="pass"] .machine')
    for(const count of pendingSparks.splice(0))if(!reduced.matches && (summary || !dlg.open))sparks.fly(count,bell,fire,summary?dlg:null)
   }
   const elapsed=depart?performance.now()-depart.at:Infinity
   if(elapsed>1200)depart=null
   drawWindow(scene,s.orders,o?.ticketId??selected,depart?{...depart,travel:reduced.matches?0:elapsed/1200}:null,s.phase,live.now,reduced.matches)
  }
  const unsubscribe=game.subscribeEvents(e=>{
   if(e.type!=="CookingProgressChanged")dirty=true
   if(e.type==="PreparedFoodAdded")notify("备餐已打包，已放入成品柜。")
   if(e.type==="SessionChanged"){finalSale="";clearSparks()}
   if(e.type==="OrderCompleted"){
    if(e.perfect && e.perfectStreak>0)pendingSparks.push(e.perfectStreak)
    else clearSparks()
    const closing=["summary","gameover"].includes(game.getPhase())
    finalSale=closing && e.perfect?"完美交付":""
    notify(closing?"":saleMessage(e))
   }
   if(e.type==="OrderFailed"){
    clearSparks()
    const message=(e.reason==="quality"?"品质拒收 · 原单待重做":"顾客超时离店 · 已收餐款 +"+e.income+" 金币")+" · 损耗 "+e.loss+" 金币 · 连续完美归零"
    finalSale=["summary","gameover"].includes(game.getPhase())?message:""
    notify(finalSale?"":message)
   }
   if(e.type==="CustomerLeft" && e.reason!=="closed")depart={...e,at:performance.now()}
   if(e.type==="LevelCompleted" || e.type==="GameOver"){if(view!=="summary")show("summary")}
  })
  function command(type,p={}){
   const result=game.dispatchCommand({type,orderId:selected,...p})
   if(result.ok && type==="StartPrep"){selected=stockTicket=result.prepId;prepDraft=null}
   if(result.ok && ["SelectMenuItem","MoveIngredient","SendStock"].includes(type))stockTicket=p.orderId??selected
   if(result.ok && (type==="SendStock"||type==="SelectSeasoning"||type==="MoveIngredient"))selected=p.orderId
   if(type==="CoatIngredient"||type==="SpreadSeasoning"){
    if(result.ok && !dirty && type==="CoatIngredient")line.updateCoating(id=>game.getKitchenTiming(id).order?.coatingCoverage)
    // Only a newly covered area or the finished job invalidates the kitchen.
    if(dirty){
     const keyboardSource=document.activeElement?.closest(".coverage-tool")
     if(result.ok && (type!=="CoatIngredient" || !game.getKitchenTiming(p.orderId).order?.coatingCoverage))selected=p.orderId
     paint()
     if(keyboardSource && !keyboardSource.isConnected && !$("piece").hidden)$("piece").focus({preventScroll:true})
    }
    return result.ok
   }
   if(!result.ok){if(dlg.open)$("dialogmsg").textContent=result.error;else notify(result.error)}
   dirty=true;paint()
   if(result.ok && type==="SelectMenuItem"){
    const pickup=$("piece").hidden?document.querySelector(".stockopen"):$("piece")
    pickup?.focus({preventScroll:true})
    if(matchMedia("(max-width:735px)").matches)$("worktop").scrollIntoView({block:"nearest"})
   }
   return result.ok && type==="StartPrep"?result.prepId:result.ok
  }
  async function act(action){
   switch(action){
    case "saveShift":{
     const r=game.localSlot.save()
     show("pause",r.ok?"已保存到本机，可关闭网页。":r.error)
     break
    }
    case "loadShift":{
     const r=game.localSlot.load()
     if(!r.ok){notify(r.error);break}
     show("pause","已恢复本机存档。")
     resumeOnClose=true
     break
    }
    case "start": {depart=null;const r=game.startGame();if(!r.ok)notify(r.error);break}
    case "energy": {
     const r=await game.watchEnergyAd(),message=r.ok?"体力 +"+r.amount:r.error
     if(events.signal.aborted)return
     if(dlg.open)show(view,message);else notify(message)
     break
    }
    case "pause":show("pause");break
    case "summary":show("summary");break
    case "dish": {
     const s=game.getGameSnapshot(),o=order(s)
     if(s.menu.filter(m=>m.unlocked && m.available!==false).length>1)show("pick")
     else if(o)command("SelectMenuItem",{menuId:o.items[o.itemIndex]})
     break
    }
    case "next":hide(false);command("NextLevel");break
   case "restartDay":show("restartDay");break
   case "cancelDay":show(game.getPhase()==="paused"?"pause":"summary");break
   case "confirmDay":
    if(view==="restartDay" && command("RestartDay")){depart=null;hide(false)}
    break
    case "retry": {const r=game.restartGame();if(!r.ok){show("summary",r.error);break}hide(false);depart=null;break}
    case "replay":show("replay");break
    case "reset":hide(false);game.resetCampaign();depart=null;break
   }
   dirty=true;paint()
  }
  function selectTicket(id){
   line.closeTray()
   if(stockTicket===id && selected===id)return
   stockTicket=id;selected=id;dirty=true;paint()
  }
  // A touch immediately after a drag can end without a compatibility click.
  let ticketTouch=null
  function ticketAt(element){
   const b=element?.closest("button[data-order],button[data-portion]")
   return !b?.disabled && (b?.dataset.portion??b?.dataset.order)
  }
  $("ticket").addEventListener("pointerdown",e=>{
   if(e.pointerType!=="touch" || !e.isPrimary)return
   const id=ticketAt(e.target)
   ticketTouch=id?{pointer:e.pointerId,id,x:e.clientX,y:e.clientY}:null
  },options)
  $("ticket").addEventListener("pointercancel",()=>{ticketTouch=null},options)
  $("ticket").addEventListener("pointerup",e=>{
   const tap=ticketTouch
   if(!tap || tap.pointer!==e.pointerId)return
   ticketTouch=null
   if(Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<10 &&
      ticketAt(document.elementFromPoint(e.clientX,e.clientY))===tap.id)selectTicket(tap.id)
  },options)
  document.addEventListener("click",e=>{
   const b=e.target.closest("button");if(!b)return
   game.sound.activate()
   const {act:action,view:panel,order:id,upgrade}=b.dataset
   if(b.dataset.prep){
    const row=game.getPrepChoices().find(v=>v.menuId===b.dataset.prep)
    if(!row)return
    hide();prepDraft={...row,seasoningId:b.dataset.flavor||null}
    line.openTray();return
   }
   if(b.dataset.serve){command("ServePrepared",{orderId:b.dataset.serve});return}
   if(b.dataset.work){hide();selectTicket(b.dataset.work);return}
   if(action)return act(action)
   if(b.hasAttribute("data-close"))return hide()
   if(b.dataset.pick){hide();return command("SelectMenuItem",{menuId:b.dataset.pick})}
   if(view==="guests" && b.dataset.guestStep){
    guestPage+=Number(b.dataset.guestStep)
    show("guests")
    const step=dlg.querySelector('[data-guest-step="'+b.dataset.guestStep+'"]:not(:disabled)') || dlg.querySelector('[data-guest-step]:not(:disabled)')
    step?.focus({preventScroll:true})
    dlg.scrollTop=0
    return
   }
   if(view==="menu" && b.dataset.menuPage){
    menuPage=b.dataset.menuPage
    show("menu")
    dlg.scrollTop=0
    dlg.querySelector('[data-menu-page][aria-pressed="true"]')?.focus({preventScroll:true})
    return
   }
   if((b.dataset.unlockMenu||b.dataset.unlockSeasoning) && view==="menu"){
    const seasoning=b.dataset.unlockSeasoning,id=seasoning||b.dataset.unlockMenu,scroll=dlg.scrollTop
    const bought=seasoning?command("UnlockSeasoning",{seasoningId:id}):command("UnlockMenu",{menuId:id})
    if(bought){
     const item=seasoning?snapshot.seasonings.find(row=>row.id===id):
      [...snapshot.menu,...mealOffers(snapshot)].find(row=>row.id===id)
     show("menu",item.name+(seasoning?"已加入香料台。":"已加入菜单。"))
     dlg.scrollTop=scroll
     dlg.querySelector('[data-'+(seasoning?"seasoning":"menu")+'-id="'+CSS.escape(id)+'"]')?.focus({preventScroll:true})
    }
    return
   }
   if(panel)return panel==="play"?hide():show(panel)
   if(id || b.dataset.portion){selectTicket(b.dataset.portion??id);return}
   if(b.dataset.buyTool && view==="tools"){
    const toolId=b.dataset.buyTool
    if(command("UnlockTool",{toolId})){
     const tool=snapshot.tools.find(t=>t.id===toolId)
     show("tools",tool.name+"已购入，已放到厨房。")
     dlg.querySelector('[data-tool-id="'+CSS.escape(toolId)+'"]')?.focus({preventScroll:true})
    }
    return
   }
   if(upgrade && command("UpgradeTool",{toolId:upgrade})){show("tools","升级成功，工位制作时间已缩短。");return}
   if(b.dataset.expand && command("UpgradeTool",{toolId:b.dataset.expand,kind:"capacity"})){show("tools","扩容成功，增加了一个位置。");return}
   if(b.id==="alltools")show("tools")
   if(b.id==="manual")show("help")
   if(b.id==="sound")show("settings")
  },options)
  dlg.addEventListener("input",e=>{
   const key=e.target.dataset.volume
   if(!key)return
   game.sound.setVolume(key,e.target.valueAsNumber)
   $("volume-"+key).textContent=e.target.value+"%"
  },options)
  dlg.addEventListener("cancel",e=>{e.preventDefault();hide()},options)
  document.addEventListener("keydown",e=>{if(e.key==="Escape" && !dlg.open && game.getPhase()==="open"){e.preventDefault();show("pause")}},options)
  paint()
  if(game.getPhase()==="paused"){
   show("pause","已恢复上次营业进度。")
   resumeOnClose=true
  }
  return {
    notify,
    renderFrame(){if(running||dirty||depart)paint()},
    pauseForBackground(){clearSparks();line.cancel();if(game.getPhase()==="open")show("pause")},
    dispose(){clearSparks();events.abort();unsubscribe();clearTimeout(toastTimer);line.dispose();removeShell()}
  }
}
