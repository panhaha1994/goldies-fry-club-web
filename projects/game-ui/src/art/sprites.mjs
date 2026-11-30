import {surface} from "./ink.mjs"
import {character} from "./guests.mjs"
import {counterAsset,ingredientAsset} from "./worktop.mjs"
import {portraitIds} from "./neighbors.mjs"
const cast=new Set(["hen","guestUnknown",...portraitIds])
const guests=new Map()
export function sprite(id){
  if(cast.has(id)){
    if(!guests.has(id))guests.set(id,surface(64,68,c=>character(c,id,"happy",id==="hen")).toDataURL())
    return guests.get(id)
  }
  if(["board","fryer","bag","tap","bench","iceCreamMachine"].includes(id))return counterAsset(id)
  return ingredientAsset(id)
}
