export {createGame} from "./simulation.mjs"
import {menu,tools,recipes,setMeal,additionalSetMeals,seasonedRecipes,seasonings} from "./data/kitchen.mjs"
import {levels,customers,difficulty,economy,endlessFromDay,orderScale} from "./data/campaign.mjs"
import {validateConfig} from "./validation.mjs"
import {copyData} from "./copy-data.mjs"
import {businessDay} from "./domain/business-day.mjs"
export {validateConfig}
export function createSettings(input={version:2,menu,tools,recipes,setMeal,additionalSetMeals,seasonedRecipes,seasonings,levels,customers,difficulty,economy,endlessFromDay,orderScale}) {
  validateConfig(input)
  const data=copyData(input)
  const fryer=data.tools.find(t=>t.id==="fryer")
  if(fryer && !data.tools.some(t=>t.id==="rack")){
    const rack=tools.find(t=>t.id==="rack")
    data.tools.push({...copyData(rack),cleared:fryer.cleared,upgradeCleared:fryer.upgradeCleared})
  }
  data.version=2
  // Keep the old snapshot fields readable for older clients.
  for(const level of data.levels){
    level.targetOrders=level.visitors
    level.targetRevenue=0
    level.reward=0
  }
  const one=(rows,id)=>copyData(rows.find(row=>row.id===id))
  function later(id) {
    if(typeof id!=="string" || !/^day-[1-9]\d*$/.test(id)) return
    const day=Number(id.slice(4))
    if(Number.isSafeInteger(day) && day>data.levels.length) return businessDay(data,day)
  }
  return Object.freeze({
    getInitialConfig:()=>copyData(data),
    getMenu:id=>one(data.menu,id), getTool:id=>one(data.tools,id),
    getRecipe:id=>copyData(data.recipes[id]), getLevel:id=>copyData(data.levels.find(row=>row.id===id)??later(id)?.level),
    getDifficulty:id=>copyData(data.difficulty[id]??later(id)?.difficulty),
    getUnlockRules:()=>{
      const rules={}
      for(const key of ["menu","tools","customers","levels"]) rules[key]=data[key].map(({id,cleared})=>({id,cleared}))
      return rules
    }
  })
}
