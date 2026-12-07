export {customers} from "./guest-roster.mjs"
export const difficulty = {
  gentle:{interval:9500,patience:70000,capacity:2,maxItems:1,comboChance:0,specialChance:0,timeScale:1,idealHold:6500},
  lunch:{interval:8200,patience:65000,extraItemPatience:8000,capacity:2,maxItems:2,comboChance:0.35,specialChance:0,timeScale:1.04,idealHold:4500},
  rush:{interval:7400,patience:62000,extraItemPatience:8000,capacity:3,maxItems:3,comboChance:0.6,specialChance:0.35,timeScale:1.1,idealHold:3000},
  afternoon:{interval:6900,patience:60000,extraItemPatience:8000,capacity:3,maxItems:3,comboChance:0.63,specialChance:0.37,timeScale:1.1,idealHold:3000},
  dinner:{interval:6600,patience:58000,extraItemPatience:8000,capacity:3,maxItems:3,comboChance:0.66,specialChance:0.39,timeScale:1.1,idealHold:3000}
}
// Keep the original quotas as the reference for scaling and active shift migration.
export const orderScale=3/5
export const levels = [
  {id:"opening",name:"街角试营业",cleared:0,day:1,duration:110000,previousVisitors:5,reward:0,difficulty:"gentle"},
  {id:"lunch",name:"午间小热潮",cleared:1,day:2,duration:125000,previousVisitors:8,reward:0,difficulty:"lunch"},
  {id:"rush",name:"周末人气店",cleared:2,day:3,duration:165000,previousVisitors:10,reward:0,difficulty:"rush"},
  {id:"afternoon",name:"午后茶点档",cleared:3,day:4,duration:185000,previousVisitors:12,reward:0,difficulty:"afternoon"},
  {id:"dinner",name:"街坊聚餐夜",cleared:4,day:5,duration:205000,previousVisitors:13,reward:0,difficulty:"dinner"}
].map(level=>({...level,visitors:Math.round(level.previousVisitors*orderScale)}))
export const endlessFromDay = 21
export const economy = {tipRate:0.28,loss:3,maxQuality:100,minQuality:50,lateDecayPerSec:3,speedWeight:0.42,
  firstUpgradePrice:235,setMealReward:10,queuedMealBufferMs:2000,mealQueueSpacingMs:12000}
