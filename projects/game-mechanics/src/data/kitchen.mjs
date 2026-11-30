// Each step names a command and the tool that owns its duration.
const step = (command, toolId, label, from, to, prop, name) => ({command, toolId, label,move:{from,to,prop,name}})
const prep = {...step("PrepareIngredient","board","鸡腿裹粉","stock","board","raw","生鸡腿"),flourDistance:0.2}
const fry = step("StartCooking","fryer","下锅油炸","board","fryer","breaded","裹粉鸡肉")
const lift = {...step("CompleteCooking","fryer","提篮沥油","fryer","rack","basket","炸篮"),restMs:1000}
const pack = step("PackOrder","bag","装袋打包","previous","bag","dish","熟食")
const season = {...step("SeasonOrder","shaker","撒上椒盐","rack","shaker","dish","沥好的食材"),spiceDistance:0.2}
const assemble = step("AssembleOrder","bench","组装餐盒","previous","bench","dish","调味好的炸鸡")
const drink = name => [step("PrepareIngredient","tap","接取"+name,"stock","tap","cup","空杯"),pack]
const prepChunks={...prep,label:"鸡肉块裹粉",move:{...prep.move,prop:"chunks",name:"鸡肉块"}}
const fryChunks={...fry,move:{...fry.move,prop:"breadedChunks",name:"裹粉鸡肉块"}}
const prepThigh={...prep,label:"去骨鸡腿肉裹粉",move:{...prep.move,prop:"thighChunk",name:"去骨鸡腿肉"}}
const fryThigh=step("StartCooking","fryer","炸原味大鸡块","board","fryer","breadedThigh","裹粉大鸡块")
const prepPatty={...prep,label:"鸡胸肉片裹粉",move:{...prep.move,prop:"breastFillet",name:"鸡胸肉片"}}
const fryPatty={...fry,label:"炸鸡排",move:{...fry.move,prop:"breadedPatty",name:"裹粉鸡排"}}
const platePatty=step("AssembleOrder","bench","把鸡排放上拼盒台","previous","bench","dish","炸鸡排")
const formBeef=step("PrepareIngredient","board","整形牛肉饼","stock","board","rawBeefPatty","生牛肉饼")
const fryBeef=step("StartCooking","fryer","炸牛肉饼","board","fryer","formedBeefPatty","整形牛肉饼")
const plateBeef=step("AssembleOrder","bench","把牛肉饼放上拼盒台","previous","bench","cookedBeefPatty","熟牛肉饼")
const seasonBeef={...season,move:{...season.move,prop:"cookedBeefPatty",name:"熟牛肉饼"}}
const burgerLayers=[["breadSlice","面包片"],["lettuce","生菜"],["tomato","番茄"]].map(([id,name])=>({
  command:"AssembleOrder",toolId:"bench",label:"加入"+name,move:{from:"stock",to:"bench",prop:id,name,ingredientId:id}
}))
export const recipes = {
  classic: [prep, fry, lift, pack],
  wing: [{...step("PrepareIngredient","board","鸡翅裹粉","stock","board","wing","生鸡翅"),flourDistance:0.2},
    step("StartCooking","fryer","炸鸡翅","board","fryer","breadedWing","裹粉鸡翅"),lift,pack],
  pepper: [prepChunks,fryChunks,lift,season,pack],
  nuggets: [prepChunks,fryChunks,lift,pack],
  originalChunk: [prepThigh,fryThigh,lift,pack],
  cutlet: [prepPatty,fryPatty,lift,pack],
  iceCream: [step("PrepareIngredient","iceCreamMachine","挤入香草软冰","stock","iceCreamMachine","cup","空纸杯"),pack],
  burger: [prepPatty,fryPatty,lift,platePatty,...burgerLayers,pack],
  beefBurger: [formBeef,fryBeef,lift,plateBeef,...burgerLayers,pack],
  fries: [step("PrepareIngredient","board","薯条备料","stock","board","sticks","生薯条"),step("StartCooking","fryer","下锅油炸","board","fryer","sticks","生薯条"), lift, season, pack],
  soda: drink("青柠气泡饮"),
  sodaWater: drink("原味苏打水"),
  cola: drink("可乐"),
  juice: drink("橙汁"),
  water: drink("饮用水"),
  feast: [prep, fry, lift, season, assemble, pack]
}
export const menu = [
  {id:"classic", name:"招牌脆皮鸡腿", art:"drumstick", price:18, unlockCost:0, recipe:"classic", cleared:0},
  {id:"wing", name:"香酥鸡翅", art:"friedWing", price:20, unlockCost:0, recipe:"wing", cleared:0},
  {id:"pepper", name:"椒盐鸡米花", art:"popcorn", price:24, unlockCost:90, recipe:"pepper", cleared:1},
  {id:"fries", name:"海盐薯条", art:"fries", price:14, unlockCost:145, recipe:"fries", cleared:2},
  {id:"soda", name:"青柠气泡饮", category:"碳酸饮料", art:"soda", price:13, unlockCost:210, recipe:"soda", cleared:3},
  {id:"cola", name:"可乐", category:"碳酸饮料", art:"cola", price:12, unlockCost:180, recipe:"cola", cleared:3},
  {id:"juice", name:"橙汁", category:"果汁", art:"juice", price:14, unlockCost:230, recipe:"juice", cleared:3},
  {id:"water", name:"饮用水", category:"水", art:"water", price:8, unlockCost:95, recipe:"water", cleared:3},
  {id:"feast", name:"金羽分享盒", art:"feast", price:36, unlockCost:550, recipe:"feast", cleared:4},
  {id:"nuggets",name:"金黄炸鸡块",art:"nuggets",price:26,unlockCost:210,recipe:"nuggets",cleared:2,legacyAutoUnlock:false},
  {id:"iceCream",name:"香草冰淇淋",art:"iceCream",category:"甜品",price:16,unlockCost:50,recipe:"iceCream",cleared:3,legacyAutoUnlock:false},
  {id:"burger",name:"脆鸡汉堡",art:"burger",price:34,unlockCost:390,recipe:"burger",cleared:4,extraPrepPatience:3000,legacyAutoUnlock:false},
  {id:"originalChunk",name:"原味大鸡块",art:"originalChunk",price:28,unlockCost:260,recipe:"originalChunk",cleared:3,legacyAutoUnlock:false},
  {id:"cutlet",name:"香酥鸡排",art:"cutlet",price:32,unlockCost:340,recipe:"cutlet",cleared:4,legacyAutoUnlock:false},
  {id:"beefBurger",name:"牛肉汉堡",art:"beefBurger",price:38,unlockCost:460,recipe:"beefBurger",cleared:5,extraPrepPatience:3000,legacyAutoUnlock:false},
  {id:"sodaWater",name:"原味苏打水",art:"sodaWater",category:"碳酸饮料",price:10,unlockCost:130,recipe:"sodaWater",cleared:3,legacyAutoUnlock:false}
]
// These dishes only visit the seasoning station when the guest asks for a spice.
export const seasonedRecipes={
  classic:[prep,fry,lift,season,pack],
  wing:[...recipes.wing.slice(0,3),season,pack],
  nuggets:[prepChunks,fryChunks,lift,season,pack],
  cutlet:[prepPatty,fryPatty,lift,season,pack],
  burger:[prepPatty,fryPatty,lift,season,platePatty,...burgerLayers,pack],
  beefBurger:[formBeef,fryBeef,lift,seasonBeef,plateBeef,...burgerLayers,pack]
}
export const seasonings=[
  {id:"cumin",name:"孜然粉",art:"shaker",unlockCost:120,priceBonus:4},
  {id:"chili",name:"辣椒粉",art:"shaker",unlockCost:180,priceBonus:6}
]
export const setMeal={id:"wingMeal",name:"鸡翅薯条可乐套餐",items:["wing","fries","cola"],price:42, unlockCost:420,chance:0.85,art:"friedWing"}
export const additionalSetMeals=[
  {id:"nuggetsMeal",name:"鸡块薯条套餐",items:["nuggets","fries","cola"],price:47,unlockCost:460,chance:0.85,art:"nuggetsMeal",legacyAutoUnlock:false},
  {id:"burgerMeal",name:"汉堡冰淇淋套餐",items:["burger","iceCream","cola"],price:55,unlockCost:620,chance:0.85,art:"burgerMeal",legacyAutoUnlock:false},
  {id:"orangeMeal",name:"鸡腿橙汁套餐",items:["classic","juice"],price:29,unlockCost:220,chance:0.85,art:"orangeMeal",legacyAutoUnlock:false},
  {id:"beefSodaMeal",name:"牛堡薯条苏打套餐",items:["beefBurger","fries","sodaWater"],price:56,unlockCost:500,chance:0.85,art:"beefSodaMeal",legacyAutoUnlock:false}
]
// Per-device quotes after the one-time opening discount.
const prices={
  board:[[800,950],[1000,1500]],fryer:[[850,1100],[1000,1500]],
  bag:[[750,900],[780,1000]],shaker:[[800,950],[1000,1500]],
  tap:[[825,1000],[1000,1000]],bench:[[850,1050],[1000,1500]],
  iceCreamMachine:[[825,1000],[1000,1050]]
}
const tool = (id,name,art,usage,ms,cleared) =>
  ({id,name,art,usage,ms,cleared,upgradeCosts:prices[id][0],baseCapacity:1,capacityCosts:prices[id][1],efficiencyGain:0.35,upgradeCleared:1})
export const tools = [
  tool("board","备料台","board","切配 · 裹粉",700,0),
  tool("fryer","黄金炸锅","fryer","油炸 · 沥油",2200,0),
  tool("bag","打包台","bag","装袋 · 封口",550,0),
  {...tool("shaker","香料台","shaker","拖动香料瓶 · 撒匀椒盐",850,1),unlockCost:40,recipeBeforeTool:true},
  {...tool("tap","饮品机","tap","加冰 · 接饮",1100,3),unlockCost:140,afterMenu:true},
  tool("bench","拼盒台","bench","搭配 · 组装",1100,4),
  {...tool("iceCreamMachine","冰淇淋机","iceCreamMachine","挤入香草软冰",1100,3),unlockCost:140}
]
