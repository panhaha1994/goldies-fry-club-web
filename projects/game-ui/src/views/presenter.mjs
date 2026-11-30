import {coverageHint} from "./coverage.mjs"
export const mealOffers=s=>s.setMeals??(s.setMeal?[s.setMeal]:[])

export const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))
export const clock=ms=>{const n=Math.ceil(ms/1000);return n>0?Math.floor(n/60)+":"+String(n%60).padStart(2,"0"):"营业收尾"}
export function instruction(o) {
 if(!o)return "等待下一位顾客"
 if(o.ready)return "交付给顾客"
 if(o.job?.coating||o.job?.seasoning)return coverageHint(o.job,o.seasoningRequests?.[o.itemIndex])
 if(o.job)return o.step.label+"中"
 if(!o.selectedMenu)return "选择小票上的餐品"
 if(o.selectedTool!==o.step.toolId)return "选择工位"
 return o.step.label
}
export const metric=(icon,label,value,id)=>'<div class="metric"><i>'+icon+'</i><div><small>'+label+'</small><strong id="'+id+'">'+esc(value)+'</strong></div></div>'
