import {pictograms} from "../art/icons.mjs"
export function icon(id,size=20){
 const [outer,inner,fill]=pictograms[id]||["","","none"]
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="#373348" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path fill="'+fill+'" d="'+outer+'"/><path d="'+inner+'"/></svg>'
}
