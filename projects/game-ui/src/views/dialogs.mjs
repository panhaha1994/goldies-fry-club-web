import {icon,streakFlame} from "./icons.mjs"
import {art} from "./counter.mjs"
import {esc,mealOffers} from "./presenter.mjs"
import {bottleArt,counterAsset,iceMenu,drinkMenu} from "../art/worktop.mjs"
import {equipmentLevel,workshopStations} from "../art/equipment-finishes.mjs"
import {portraitIds} from "../art/neighbors.mjs"
function marginRate(profit,sales,known=true) {
  return known && sales>0 ? (profit/sales*100).toFixed(1)+'%' : '—'
}
function workshopLabel(action,price){
 return '<span>'+action+'</span>'+(price==null?'':'<span class="workshop-price">'+price+' 金币</span>')
}
const titles={shopLevel:["SHOP LEVEL","店铺等级"],prep:["PREP","提前备餐"],guests:["GUEST BOOK","顾客图鉴"],pick:["SELECT DISH","选择制作餐品"],menu:["RECIPE BOOK","菜单图鉴"],tools:["WORKSHOP","工具升级"],help:["FIELD GUIDE","营业指南"],pause:["ON BREAK","营业暂停"],summary:["DAILY RECEIPT","今日结算"],replay:["NEW GAME","重新经营"]}
export function dialogContent(view,s,message="",orderId=null,levels,menuPage="dishes",guestPage=0,localSlot=null){
 const [en,name]=view==="restartDay"?["RESTART DAY","重新经营第 "+s.level.day+" 天"]:view==="settings"?["SOUND","声音设置"]:titles[view]
 const symbol={shopLevel:"shop",prep:"chef",guests:"menu",pick:"chef",menu:"menu",tools:"tool",help:"help",pause:"pause",summary:"ticket",replay:"reset",restartDay:"reset",settings:"sound"}[view]
 const title='<div class="dialogtitle"><div><small>'+en+'</small><h2 id="dialogheading">'+icon(symbol,25)+name+'</h2></div><button class="icon" data-close aria-label="关闭">'+icon("close")+'</button></div>'
 let body=""
 if(view==="shopLevel" && s.shopLevel){
  const rank=s.shopLevel
  const topTier=rank.tiers[rank.tiers.length-1]
  const progress=(label,owned,required,unit)=>'<span>'+label+' '+owned+' / '+required+' '+unit+' · '+(owned>=required?'已达标':'还差 '+(required-owned)+' '+unit)+'</span>'
  body='<div class="level-progress"><strong>店铺 '+rank.level+' 级</strong><span>完美订单加成上限 '+rank.bonusCap+' 层</span><span class="today-cap">今日可达 '+(rank.todayCap??'—')+' 层</span><b>'+
   (rank.nextRequired==null?'已达最高等级':'升至 '+(rank.level+1)+' 级需同时达标')+'</b>'+
   progress('设备',rank.ownedCount,rank.nextRequired??topTier.requiredTools,'种')+progress('菜单',rank.ownedMenuCount,rank.nextRequiredMenus??topTier.requiredMenus,'款')+'</div>'+
   '<table class="margin-table level-tiers"><caption>店铺升级条件</caption><thead><tr><th>等级</th><th>设备</th><th>菜单</th><th>完美订单加成上限</th></tr></thead><tbody>'+
   rank.tiers.map(t=>'<tr'+(t.level===rank.level?' class="current-tier"':'')+'><th scope="row">'+t.level+' 级'+(t.level===rank.level?' · 当前':'')+'</th><td>'+t.requiredTools+' 种</td><td>'+t.requiredMenus+' 款</td><td>'+t.bonusCap+' 层</td></tr>').join("")+'</tbody></table>'
 }
 if(view==="prep"){
  const work=s.prepWork??[],food=s.preparedFood??[]
  body='<h3>制作中</h3>'+(work.length?work.map(row=>'<div class="cardrow"><b>'+esc(row.displayName)+" · "+esc(row.seasoningRequests?.[0]?.name??"原味")+'</b><button class="mini" data-work="'+esc(row.id)+'">继续制作</button></div>').join(""):'<p>暂无在制餐品</p>')+
   '<h3>成品柜</h3>'+(food.length?food.map(row=>'<div class="cardrow"><b>'+esc(row.name)+" · "+esc(row.seasoningName||"原味")+'</b><strong>× '+row.count+'</strong></div>').join(""):'<p>暂无成品</p>')+
   '<h3>新备一份</h3><p>选好餐品和口味，再把原料拖到工位。</p><div id="prepchoices"></div>'
 }
 if(view==="settings")body=[["music","背景音乐"],["effects","操作音效"]].map(([key,label])=>
  '<label class="cardrow"><b>'+label+'</b><input type="range" aria-label="'+label+'" min="0" max="100" step="10" data-volume="'+key+'" value="'+levels[key]+'"><output id="volume-'+key+'">'+levels[key]+'%</output></label>').join("")+'<p>音量调至 0 即可静音</p>'
 if(view==="pick"){
  const o=(s.workOrders??s.orders).find(x=>x.id===orderId)
  const wanted=s.menu.find(m=>m.id===o?.items[o.itemIndex])
  body='<p class="dialogcopy">小票要求 <b>'+esc(wanted?.name)+'</b></p>'+s.menu.filter(m=>m.unlocked && m.available!==false).map(m=>'<div class="cardrow">'+art(m.art)+'<div><b>'+esc(m.name)+'</b><small>'+m.price+' 金币</small></div><button class="mini" data-pick="'+esc(m.id)+'">制作</button></div>').join("")
 }
 if(view==="menu"){
  const sets=mealOffers(s),entries=menuPage==="dishes"?s.menu:menuPage==="meals"?sets:[]
  const pages=[["dishes","单品",s.menu.length],["meals","套餐",sets.length],["spices","香料",s.seasonings?.length]]
  const pager='<div class="menu-pages" role="group" aria-label="图鉴分类">'+pages.filter(p=>p[2]).map(([id,label])=>
   '<button type="button" data-menu-page="'+id+'" aria-pressed="'+(menuPage===id)+'">'+label+'</button>').join("")+'</div>'
  const browsing=["open","paused"].includes(s.phase)
  body='<p class="dialogcopy menu-balance">可用余额 <b>'+s.profile.coins+' 金币</b></p>'+
   (s.customers?.length?'<button class="mini guest-entry" data-view="guests">'+icon("menu",18)+'顾客图鉴</button>':'')+
   (browsing?'<p class="dialogcopy">营业期间可查看菜单，结算后可解锁菜品和香料。</p>':'')+pager+entries.map(m=>{
   const id=esc(m.id),name=esc(m.name)
   const state=m.unlocked?'<span class="menu-owned">'+(m.unlockCost===0 && !m.cleared?'初始供应':'已解锁')+'</span>':
    '<button type="button" class="mini" data-unlock-menu="'+id+'" aria-label="解锁'+name+'，'+m.unlockCost+'金币" aria-describedby="unlock-note-'+id+'" '+(m.canUnlock?'':'disabled')+'>解锁</button>'
   const note=m.unlockHint
   return '<div class="cardrow menu-row" data-menu-id="'+id+'" tabindex="-1">'+art(menuPage==="meals"?m.id:m.art)+
    '<div><b>'+name+'</b><small class="unit-quote">'+(m.unitCost!=null?'<span>每份成本 '+m.unitCost+'</span> · ':'')+'<span>售价 '+m.price+' 金币</span></small>'+
    (m.unitProfit!=null?'<small>毛利 '+m.unitProfit+' 金币 · 毛利率 '+marginRate(m.unitProfit,m.price)+'</small>':'')+
    '<small>一次性解锁费 '+m.unlockCost+' 金币</small><small>'+esc([m.category,m.description??m.recipeSteps.map(x=>x.label).join(' → ')].filter(Boolean).join(' · '))+'</small>'+
    (m.items && s.setMealReward?'<small>整单交付奖励 +'+s.setMealReward+' 金币</small>':'')+(m.savings>0?'<small>单点合计 '+m.individualPrice+' 金币 · 套餐省 '+m.savings+' 金币</small>':'')+
    '<small id="unlock-note-'+id+'">'+esc(note)+'</small></div>'+state+'</div>'
  }).join("")
  if(menuPage==="spices" && s.seasonings?.length)body+='<section aria-label="香料">'+s.seasonings.map(spice=>{
   const id=esc(spice.id),name=esc(spice.name)
   return '<div class="cardrow menu-row" data-seasoning-id="'+id+'" tabindex="-1">'+art(bottleArt(spice))+
    '<div><b>'+name+'</b><small>买断价 '+spice.unlockCost+' 金币 · 每份加价 +'+spice.priceBonus+' 金币</small><small id="spice-note-'+id+'">'+esc(spice.unlockHint)+'</small></div>'+
    (spice.unlocked?'<span class="menu-owned">已解锁</span>':'<button type="button" class="mini" data-unlock-seasoning="'+id+'" aria-label="解锁'+name+'，'+spice.unlockCost+'金币" aria-describedby="spice-note-'+id+'" '+(spice.canUnlock?'':'disabled')+'>解锁</button>')+'</div>'
  }).join("")+'</section>'
  if(["summary","gameover"].includes(s.phase))body+='<button class="mini" data-act="summary">返回今日结算</button>'
 }
 if(view==="guests"){
  const guests=s.customers??[],pages=Math.max(1,Math.ceil(guests.length/3))
  const page=Math.min(pages-1,Math.max(0,guestPage))
  body='<div class="album-tally"><b>已遇 '+guests.filter(g=>g.unlocked).length+' / '+guests.length+' 位</b></div>'+
   guests.slice(page*3,page*3+3).map(guest=>{
    const seen=!!guest.unlocked
    const portrait=seen?(portraitIds.includes(guest.art)?guest.art:"bear"):"guestUnknown"
    return '<article class="cardrow guest-card'+(seen?'':' unvisited')+'">'+art(portrait)+'<div><b>'+esc(seen?guest.name:"尚未遇见")+'</b>'+
     (seen?'<small>口味 · '+esc(guest.taste||"待了解")+'</small><small>爱好 · '+esc(guest.hobby||"待了解")+'</small>':'')+'</div></article>'
   }).join("")+'<div class="album-nav"><button class="mini" data-guest-step="-1" '+(page===0?'disabled':'')+'>上一页</button><span role="status">第 '+(page+1)+' / '+pages+' 页</span><button class="mini" data-guest-step="1" '+(page===pages-1?'disabled':'')+'>下一页</button></div>'
 }
 if(view==="tools")body=s.tools.map(t=>{
  const gate=Math.max(t.cleared,t.upgradeCleared)
  const gateNote=s.profile.cleared<gate?'<small>完成第 '+gate+' 天可改造</small>':''
  const grade=equipmentLevel(t,s.profile)
  const picture=t.id==="rack" || workshopStations.includes(t.id)?'<img class="pixel" alt="" src="'+counterAsset(t.id,grade,t.id==="iceCreamMachine"?iceMenu(s.menu):drinkMenu(s.menu))+'">':art(t.art)
  const card='<div class="cardrow" tabindex="-1" data-tool-id="'+esc(t.id)+'">'+picture+'<div><b>'+esc(t.name)+'</b>'
  if(t.unlockCost && !t.unlocked)return card+'<small>'+esc(t.unlockHint)+'</small></div><button type="button" class="mini" data-buy-tool="'+esc(t.id)+'" '+(t.canUnlock?'':'disabled')+'>'+workshopLabel('购入',t.unlockCost)+'</button></div>'
  const level=t.unlocked?'<small>设备等级 '+grade+' 级</small>':''
  return card+level+gateNote+'</div><section class="toolbuys">'+
    (t.upgradeCosts.length?'<button class="mini" data-upgrade="'+esc(t.id)+'" '+(t.canSpeedUp?'':'disabled')+'>'+workshopLabel(t.nextCost==null?'提速已满':'提速',t.nextCost)+'</button>':'')+
    '<button class="mini" data-expand="'+esc(t.id)+'" '+(t.canExpand?'':'disabled')+'>'+workshopLabel(t.nextCapacityCost==null?'容量已满':'加位 '+t.capacity+'→'+(t.capacity+1),t.nextCapacityCost)+'</button></section></div>'
 }).join("")
 if(view==="tools" && s.shopLevel)body='<button class="level-link" data-view="shopLevel">店铺 '+s.shopLevel.level+' 级 · 查看升级条件 ›</button>'+body
 if(view==="tools" && ["summary","gameover"].includes(s.phase))body+='<button class="mini" data-act="summary">返回今日结算</button>'
 if(view==="help")body='<div class="dialogcopy"><ol><li>开门接单，点开冷藏料盘，按住小票所需的原料拖到首道工位。做饮料时把空纸杯拖到饮品机，做冰淇淋时拖到冰淇淋机。</li><li>把生鸡拖到备料台，再按住鸡肉，在粉盘的四个区域来回裹粉。每完成一区就会出现勾号，四区裹匀后再把鸡肉拖进炸锅。生牛肉饼在备料台自动整形后即可下锅。把食材拖进油锅的空格，炸好后从原格拖到沥油架，错过最佳起锅时间会降低品质。</li><li>沥油时炸锅可以接下一份。需要调味时，把食材从沥油架拖到香料台，有指定口味时先按小票选择香料瓶，再按住瓶子扫过四区。撒匀后按小票提示拼盒或入袋。做汉堡时，先将熟鸡排或熟牛肉饼放上拼盒台，再从冷藏料盘依次拖入面包片、生菜和番茄。最后把餐袋拖到取餐铃。</li><li>当日来客全部离店后收工。顾客超时会离开，按已完成的制作步骤付款，品质拒收后在原小票重做。多单时点小票编号切换。开店前或结算后，可在菜单图鉴用结存金币解锁菜品和香料，也可以升级设备。</li></ol><p>用鼠标或手指按住并拖放。键盘用 Tab 聚焦食材，空格拿起，方向键挑选工位，回车放下。在粉盘或香料台按空格拿起鸡肉或香料瓶，用方向键移动，Esc 松手。</p></div>'
 if(view==="pause")body='<p class="dialogcopy">营业时钟、顾客耐心和厨房工位已暂停。</p><button class="primary" data-close>'+icon("play")+'继续营业</button><button class="mini" data-act="restartDay">重新经营本日</button>'
 if(view==="pause" && localSlot){
  const saved=localSlot.day()
  body+='<button class="mini" data-act="saveShift">'+(saved?'更新本机存档':'保存到本机')+'</button>'
  if(saved)body+='<button class="mini" data-act="loadShift">读取手动存档 · 第 '+saved+' 天</button>'
 }
 if(view==="summary"){
  const result=s.result
  const a=result?.accounting
  const rows=result?[
   ["餐品收入",a?.foodSales??"—"],["小费",s.stats.tips??"—"],["完美订单加成",s.stats.bonusCoins??"—"],
   ["营业成本",a?(a.operatingCost?"−"+a.operatingCost:0):"—"],
   ["营业净利润",a?.operatingProfit??"—"]
  ]:[["完成营业日",s.profile.cleared],["结存金币",s.profile.coins]]
  const failures=s.profile.failedDays?.find(row=>row.day===s.level.day)
  if(result?.passed && failures)rows.unshift(["此前失败 "+failures.attempts+" 次净所得（已入账）",failures.netIncome])
  const income=result?'<div class="daily-income"><div><b>今日营业收入'+streakFlame(s)+'</b></div><div class="daily-total"><strong>'+s.stats.revenue+'</strong> 金币</div></div>':''
  const finalReceipt=message?'<p class="final-sale">'+esc(message)+'</p>':""
  message=""
  body=income+finalReceipt+'<h3>'+(!result?'经营记录':s.stats.served===s.level.visitors?'今日来客已全部交付':(s.stats.expiredOrders?'今日收工 · 超时离店 '+s.stats.expiredOrders+' 位':'往日营业记录'))+'</h3><div class="receipt">'+rows.map(([k,v])=>'<div'+(k==='营业净利润'?' data-total':'')+(/^[−-]/.test(String(v))?' class="deduction"':'')+'><span>'+k+'</span><b>'+v+'</b></div>').join("")+'</div>'+
   (s.staminaRules.dayCost>0?'<p>体力 '+s.profile.energy+' / '+s.staminaRules.max+'</p>':'')+(s.staminaRules.dayCost>0 && s.profile.energy<s.staminaRules.max?'<button class="mini" data-act="energy">看广告回满体力</button>':'')+
   '<button class="primary" data-act="'+(!result?'replay':result.passed?'next':'retry')+'">'+(!result?'从首日重新经营':result.passed?'准备下一营业日':'重新经营本日')+' '+icon("arrow",16)+'</button>'
  if(result)body+='<div class="receipt-actions">'+(result.passed?'<button class="mini" data-act="restartDay">重新经营本日</button>':'')
  if(result)body+='<button class="mini" data-view="menu">菜单解锁</button><button class="mini" data-view="tools">工具升级</button></div>'
 }
 if(view==="replay")body='<p class="dialogcopy">重新经营会用首日进度替换当前通关存档。</p><button class="primary" data-act="reset">确认从第一天开始</button>'
 if(view==="restartDay")body='<p class="dialogcopy">金币、设备和解锁进度将恢复到本日开店时。订单和计时重新开始，保留当前体力。</p><button class="primary" data-act="confirmDay">确认重开第 '+s.level.day+' 天</button><button class="mini" data-act="cancelDay">取消</button>'
 return title+body+'<p role="status" id="dialogmsg">'+esc(message)+'</p>'
}
