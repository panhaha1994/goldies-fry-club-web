import {sprite} from "../art/sprites.mjs"
import {icon,streakFlame} from "./icons.mjs"
import {esc,ticketClock,instruction,metric,mealOffers,dailyBonus,perfectTimeLabel} from "./presenter.mjs"
import {stockInstruction,zoneName} from "./worktop.mjs"
export const art=(id,cls="")=>'<img class="pixel '+cls+'" alt="" src="'+sprite(id)+'">'
const pad=n=>String(n).padStart(2,"0")
const flavorText=request=>(request?.name??"原味")+" · 加价 "+(request?.priceBonus??0)+" 金币"
function recipeLine(steps,current=-1){
 return '<div class="recipeline" aria-label="制作顺序">'+steps.map((step,i)=>'<span class="'+(i===current?'current':current>i?'done':'')+'">'+(current>i?'✓ ':'')+esc(step.label)+'</span>').join('<i aria-hidden="true">›</i>')+'</div>'
}
const action=(id,label,glyph="arrow")=>'<button class="primary" data-act="'+id+'">'+icon(glyph,18)+esc(label)+'</button>'
export function counter(s,o) {
 const d=s.level, timer=ticketClock(s,o,s.now)
 return {day:'<span class="daynum">DAY '+pad(d.day)+'</span><span>'+esc(d.name)+'</span><small>'+(s.staminaRules.dayCost===0?"免体力试玩":"体力 "+s.profile.energy+"/"+s.staminaRules.max)+'</small>',
 status:s.phase==="open"?'<button class="icon labeled" data-act="pause">'+icon("pause",15)+' 暂停营业</button>':'<span class="statuschip"><i></i>'+({ready:"准备营业",paused:"营业暂停",summary:"今日收工",gameover:"已打烊",finished:"已结算"}[s.phase]||"")+'</span>',
 metrics:[metric(icon("coin"),"持有金币",s.balance,"balance"),metric(icon("up"),"今日营业额"+(s.bonus?dailyBonus(s.bonus):""),s.stats.revenue+" 金币","revenue"),metric(streakFlame(s)||icon("ticket"),"已交付",s.stats.served+" / "+d.visitors,"served",s.bonus?.stacks),metric(icon("clock"),timer.label,timer.value,"remaining")].join(""),
 ticket:(s.phase==="open"?'<div class="orderlist ticket-actions"><button data-view="prep">提前备餐 · 成品柜 '+(s.preparedFood??[]).reduce((n,row)=>n+row.count,0)+'</button>'+
 s.orders.filter(row=>row.canServePrepared).map(row=>'<button data-serve="'+esc(row.id)+'">从柜中交付 #'+pad(row.number)+'</button>').join("")+'</div>':"")+ticket(s,o)}
}
function milestone(s){
 const offers=[...s.menu,...mealOffers(s)]
 if(!s.level.endless){
  const day="第 "+s.level.day+" 天"
  return "菜单 "+offers.filter(m=>m.unlocked).length+"/"+offers.length+" · "+day+" · 今日 "+s.level.visitors+" 位来客，全部离店后收工"
 }
 const complete=s.tools.filter(t=>t.unlocked && t.nextCost===null && t.nextCapacityCost===null).length
 return "无尽经营 · "+(complete===s.tools.length?"全设备挑战完成":"全设备挑战 "+complete+"/"+s.tools.length+" 台满级")
}
function ticket(s,o){
 if(s.phase==="ready" || s.phase==="finished"){
  const menu=s.menu.find(m=>m.unlocked),title=s.phase==="ready"?"开店准备":"经营记录"
  return '<div class="tickethead"><h2>'+title+'</h2><b>#'+pad(s.level.day)+'</b></div>'+
   '<div class="foodrow"><div class="dish">'+art(menu.art)+'</div><div><small>今日供应</small><h3>'+esc(menu.name)+'</h3><span class="price">'+icon("coin",15)+' '+menu.price+'</span></div></div>'+
   '<p class="campaign-goal">'+esc(milestone(s))+'</p><div class="prepguide"><small>首份配方</small>'+recipeLine(menu.recipeSteps)+'</div>'+
   (s.phase==="ready"?action("start",s.staminaRules.dayCost===0?"开始营业":s.profile.paidDay===s.level.day?"开始营业 · 本日已扣体力":"开始营业 · "+s.staminaRules.dayCost+" 体力","play")+
     (s.staminaRules.dayCost>0 && s.profile.energy<s.staminaRules.max?action("energy","看广告回满体力","play"):""):action("summary","查看经营成绩","star"))
 }
 if(s.phase==="summary" || s.phase==="gameover")return '<div class="tickethead"><h2>营业已结束</h2></div><p>完成 '+s.stats.served+' 单，营业额 '+s.stats.revenue+' 金币。</p>'+action("summary","查看今日结算","ticket")
 if(!o) return '<div class="tickethead"><h2>等候来客</h2></div><div class="waiting">'+art("bag")+'<p>下一位顾客即将到店</p></div>'
 const current=o.items[o.itemIndex]||o.items.at(-1), dish=s.menu.find(m=>m.id===current)
 const choices=(s.orders.length>1||o.isPrep)?'<div class="orderlist">'+s.orders.map(x=>{
  const state=x.ready?"可递餐":x.hold?"待起锅":x.job?.toolId==="rack"?"沥油中":x.job?x.step.label+"中":x.selectedMenu?x.step.label:"待选餐"
  const flavor=x.seasoningRequests?.[Math.min(x.itemIndex,x.items.length-1)]
  return '<button data-order="'+esc(x.id)+'" class="'+(x.id===(o.ticketId??o.id)?'on':'')+'" aria-pressed="'+(x.id===(o.ticketId??o.id))+'"><strong class="order-title">'+(x.id===(o.ticketId??o.id)?'▶ ':'')+x.orderTitles.map(esc).join('<br>')+'</strong>#'+pad(x.number)+' '+esc(x.customer.name)+(flavor?' · '+esc(flavor.name)+' +'+flavor.priceBonus:'')+' · '+esc(state)+(x.overdue?' · 已超时':'')+(x.items.length>1?' · 已装袋 '+(x.packedCount??x.itemIndex)+'/'+x.items.length:'')+'<span class="urgent-label" hidden> ⏱ 即将超时</span></button>'
 }).join("")+'</div>':""
 if(o.isPrep)return choices+'<div class="tickethead"><h2>提前备餐</h2></div><div class="foodrow">'+art(dish.art)+'<strong>'+esc(o.displayName??dish.name)+" · "+esc(o.seasoningRequests?.[0]?.name??"原味")+'</strong></div>'+recipeLine(o.recipe,o.stepIndex)+'<div class="next">'+esc(instruction(o))+'</div>'
 const portions=o.portions && !o.ready?'<div class="orderlist" aria-label="选择本单餐品">'+o.portions.map(p=>
  '<button type="button" data-portion="'+esc(p.id)+'" aria-pressed="'+(p.id===o.id)+'" '+(p.packed?'disabled':'')+' class="'+(p.id===o.id?'on':'')+'">'+
  (p.id===o.id?'▶ ':'')+'第 '+(p.itemIndex+1)+' 份 · '+esc(s.menu.find(m=>m.id===o.items[p.itemIndex]).name)+(p.packed?' ✓ 已装袋':'')+'</button>').join("")+'</div>':""
 const perfect=perfectTimeLabel(o.perfectRemainingMs,o.perfectEquipmentBlocked)
 const deadline='<span id="perfect-time"'+(perfect?'':' hidden')+'>'+perfect+'</span>'
 const choose=!o.job && !o.ready && !o.selectedMenu
 const tastes=o.seasoningRequests??[]
 const meal=o.setMealId?mealOffers(s).find(m=>m.id===o.setMealId):null
 const group=o.setMealId?(o.setMealName??meal?.name??"套餐"):"整单"
 const cart=o.items.length>1?'<small class="combos">已装袋 '+(o.packedCount??o.itemIndex)+'/'+o.items.length+' · '+(meal?art(meal.id,"combo-icon"):"")+esc(group)+(meal?' · 套餐价 '+meal.price+' 金币 · 交付奖励 +'+s.setMealReward:'')+' · '+o.items.map((id,i)=>esc(s.menu.find(m=>m.id===id).name)+(tastes[i]?'（'+esc(flavorText(tastes[i]))+'）':'')).join(" + ")+'</small>':""
 return choices+'<div class="tickethead"><h2>'+esc(o.customer.name)+'的小票</h2><span class="urgent-label" id="ticket-urgent" hidden>⏱ 即将超时</span><b>#'+pad(o.number)+'</b></div>'+
 '<small class="request">'+esc(o.customer.request)+(o.customer.special?' 品质 ≥ '+o.customer.minQuality:'')+ '</small>'+cart+portions+
 '<button class="foodrow choice" data-act="dish" '+(choose?'':'disabled')+'><span class="dish">'+art(dish.art)+'</span><span><small>'+(!o.selectedMenu && !o.ready?'点此选择餐品':'餐品 '+Math.min(o.itemIndex+1,o.items.length)+' / '+o.items.length)+'</small><strong>'+esc(dish.name)+'</strong></span></button>'+
 '<div class="ticket-flavor">口味　'+esc(flavorText(tastes[Math.min(o.itemIndex,o.items.length-1)]))+'</div>'+
 (o.selectedMenu?recipeLine(o.recipe,o.stepIndex):'')+
 (o.overdue?'<div class="patience"><strong>已超时 · 恢复营业时结算</strong>'+deadline+'</div>':'<div class="patience"><span>顾客耐心</span><progress id="patiencebar" max="1" value="'+o.patience+'"></progress><b id="patiencetext">'+Math.ceil(o.patience*100)+'%</b>'+deadline+'</div>')+
 (o.job?'<div class="job"><span>'+esc(instruction(o))+'</span><progress id="jobbar" max="1" value="'+o.progress+'"></progress></div>':
 '<div class="next">'+icon("arrow",16)+' '+esc(o.placementBlock||stockInstruction(o,s.tools)||(o.move?'拖到'+zoneName(o.move.to,s.tools):choose?'点开冷藏料盘，拖出所需原料':'等待工位'))+'</div>')
}
