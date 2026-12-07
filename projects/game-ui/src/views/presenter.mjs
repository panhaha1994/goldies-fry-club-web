import {coverageHint} from "./coverage.mjs"
export const mealOffers=s=>s.setMeals??(s.setMeal?[s.setMeal]:[])

export const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))
export const clock=ms=>{const n=Math.ceil(ms/1000);return n>0?Math.floor(n/60)+":"+String(n%60).padStart(2,"0"):"营业收尾"}
export function ticketClock(s,o,now){
 const ticket=o && !o.isPrep && Number.isFinite(o.expires)
 return ticket?{label:"本单剩余",value:now>=o.expires?"0:00":clock(o.expires-now)}:
   {label:"营业参考",value:clock(s.level.duration-now)}
}
export function instruction(o) {
 if(!o)return "等待下一位顾客"
 if(o.ready)return "交付给顾客"
 if(o.job?.coating||o.job?.seasoning)return coverageHint(o.job,o.seasoningRequests?.[o.itemIndex])
 if(o.job)return o.step.label+"中"
 if(!o.selectedMenu)return "选择小票上的餐品"
 if(o.selectedTool!==o.step.toolId)return "选择工位"
 return o.step.label
}
const servedColors=['#ffeee6','#f8e0db','#f2d2d0','#ebc4c5','#e4b6ba','#dda8af','#d79aa4','#d08c99','#c97e8d','#c37082','#bc6277','#b5546c','#ae4661','#a83856','#a12a4b']
export const metric=(icon,label,value,id,streak=0)=>{
 const tier=Math.min(streak,15)
 const heat=tier>0?' style="background-color:'+servedColors[tier-1]+';color:'+(tier>=12?'#ffffff':'#210a14')+'"':''
 return '<div class="metric"'+heat+'><i>'+icon+'</i><div><small>'+label+'</small><strong id="'+id+'">'+esc(value)+'</strong></div></div>'
}

export const bonusText=b=>'连单 '+(b.streak??b.stacks)+' · 加成 '+b.stacks+' 层 ×'+Number(b.multiplier.toFixed(4))
export const dailyBonus=bonus=>'<span class="bonus-meter">'+esc(bonusText(bonus))+'</span>'
export function saleMessage(e){
 const receipt="交付成功 +"+e.income+" 金币（小费 "+e.tip+"）"
 const detail=e.baseIncome==null?"":"\n"+(e.perfect?"完美订单":"普通订单")+" · 应收 "+e.baseIncome+" → 实收 "+e.income+"（加成 +"+e.bonusCoins+"）"
 return receipt+detail+(e.breakReason?" · 连击中断："+e.breakReason:"")+(e.setMealReward?" · 套餐另奖 +"+e.setMealReward:"")
}

export function perfectTimeLabel(ms, equipmentBlocked) {
 if (equipmentBlocked===true) return "最高普通 · 需设备提速"
 if (!Number.isFinite(ms)) return ""
 return ms>0?"完美剩 "+Math.ceil(ms/1000)+" 秒":"已过完美时限"
}
