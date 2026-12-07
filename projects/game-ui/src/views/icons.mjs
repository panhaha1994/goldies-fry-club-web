import {pictograms,burnFrames} from "../art/icons.mjs"
export function icon(id,size=20){
 const [outer,inner,fill]=pictograms[id]||["","","none"]
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="#373348" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path fill="'+fill+'" d="'+outer+'"/><path d="'+inner+'"/></svg>'
}

const sheet=burnFrames.map((layers,i)=>'<g transform="translate('+(i%4)*24+' '+Math.floor(i/4)*24+')">'+
 layers.map(([d,fill])=>'<path d="'+d+'" fill="'+fill+'"/>').join("")+'</g>').join("")
export const burnDefs='<svg width="0" height="0" aria-hidden="true" style="position:absolute;pointer-events:none"><defs><g id="goldies-burn-sheet">'+sheet+'</g></defs></svg>'
export function streakFlame(s){
 const count=s.bonus?.stacks
 if(!(count>0))return ""
 const growth=(Math.min(count,15)-1)/14
 const size='width:'+(.78+1.40*growth).toFixed(3)+'em;height:'+(.92+1.98*growth).toFixed(3)+'em'
 const moving=s.phase==="open"?" flame-burning":""
 return '<span class="flame-slot"><svg preserveAspectRatio="none" style="'+size+'" class="perfect-flame'+moving+'" role="img" aria-label="连续完美 '+Number(s.bonus.streak??count)+' 单" viewBox="0 0 24 24">'+
   '<g class="burn-row"><use class="burn-column" href="#goldies-burn-sheet"/></g></svg></span>'
}
