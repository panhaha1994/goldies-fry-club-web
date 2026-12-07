import {pen,placed,surface,ink,cream,mint,leaf,steel,red,gold} from "./ink.mjs"
import {food,iceTints} from "./food.mjs"
import {fittings} from "./equipment-finishes.mjs"
const images=new Map()
function slab(ctx,wood=false){
  const {path,line}=pen(ctx)
  path("M6 52L15 38Q16 36 22 36H77Q80 36 81 39L89 51V58Q89 62 82 63H13Q6 63 6 58Z",wood?"#b67c52":"#839fa3",ink,1.9)
  path("M7 51L17 38H78L87 51Q86 55 81 55H13Q8 55 7 51Z",wood?"#efc68c":"#cfe3d9")
  line("M13 56h68",cream,1.5)
}
// A nozzle occupies 10 × 26 units on the 96 × 72 machine face.
export const drinkTints={soda:"#79b950",cola:"#b8473e",juice:"#f29a35",water:"#4c9dc1",sodaWater:"#788ab9",other:"#578b83"}
export const iceMenu=menu=>menu.filter(m=>Number.isInteger(m.iceCreamSlot)).sort((a,b)=>a.iceCreamSlot-b.iceCreamSlot)
export const drinkMenu=menu=>menu.filter(m=>m.unlocked && m.recipeSteps?.some(step=>step.move?.from==="stock" && step.move.to==="tap"))
export function drawNozzle(ctx,art,pouring=false){
  const {path,line,rect,oval}=pen(ctx),color=iceTints[art]?.[0]??(art==="locked"?"#88868b":drinkTints[art]??drinkTints.other)
  rect(2.5,6,5,8,1.4,steel,ink,1)
  rect(3,12,4,2,0.6,ink)
  rect(.6,.6,8.8,8.5,2,color,ink,1)
  if(art==="locked"){rect(3,4,4,3,0.5,ink);path("M3.6 4V3a1.4 1.4 0 0 1 2.8 0v1",null,ink,.8)}
  else if(iceTints[art])line("M2 6q4 1 5-3",iceTints[art][1],1.3)
  else if(art==="soda")path("M2 4Q5 8 8 3Q8 9 3 7Z",cream,null)
  else if(art==="cola")line("M2 6q2 0 3-2t3-1",cream,1.4)
  else if(art==="juice"){oval(5,4.8,2.7,2.7,cream);line("M5 3v2l2 1",color,.9)}
  else if(art==="sodaWater"){oval(3.5,5.7,1.4,1.4,cream);oval(6.4,3.4,1,1,cream)}
  else path("M5 2Q9 7 5 7Q1 7 5 2Z",cream,null)
  if(pouring){
    line("M5 14v6",color,1.7)
    path("M1 18H9L7.8 25H2.3Z",cream,ink,.9)
    line("M3.2 21h3.6",color,1.6)
  }
}
export function station(ctx,id,level=1,outlets=[],activeId=null){
  const {path,line,oval,rect}=pen(ctx)
  oval(48,63,40,3.7,"#52777544")
  if(id==="stock"){
    slab(ctx);path("M9 43L17 26Q18 24 22 24H76Q80 24 81 28L87 43L85 53H11Z","#7a9e9e")
    for(const [i,name] of ["raw","wing","sticks"].entries()){
      const x=13+i*24
      placed(ctx,x,27,1,()=>{path("M3 0H20L23 18H0Z",leaf,ink,1.2);placed(ctx,-1,-3,.38,c=>food(c,name))})
    }
    rect(31,53,33,5,2,cream,ink,1);line("M39 55h16",leaf,1)
  }else if(id==="board"){
    rect(14,17,16,24,3,steel,ink);rect(12,16,20,5,2,leaf,ink)
    rect(17,25,10,8,1,cream);line("M20 29h4",red,1.5)
    slab(ctx,true)
    path("M15 45Q18 40 24 40Q29 33 37 37Q44 33 50 42Q54 44 55 48Q28 51 15 47Z","#fff1d6","#b69b83",1)
    for(const [x,y] of [[25,44],[29,41],[37,45],[46,44]])oval(x,y,1,.65,"#c8b49b")
    placed(ctx,46,41,1,()=>{path("M1 0L17-15L24-8L8 7Q3 9 1 5Z","#cbdcda");line("M5 4L18-8",cream,1.4)
      path("M16-14L24-23Q27-25 30-22Q32-20 29-17L22-10Z","#9b644d");oval(26,-19,.8,.8,cream)})
  }else if(id==="fryer"){
    rect(35,2,26,13,2,steel,ink)
    path("M14 15L23 7H73L82 15V20H14Z",mint)
    line("M18 16h59",leaf,2);for(let x=28;x<70;x+=7)line(`M${x} 10l-2 3`,ink,1.2)
    rect(15,24,66,36,5,steel,ink,2)
    path("M12 39L19 25H76L84 38L81 44H14Z","#e1ebdd")
    path("M19 37L24 29H72L77 37Q51 42 19 37Z","#a25f39")
    line("M27 33q8-2 15 0m7 1 12-2",gold,2.5)
    rect(14,43,68,18,4,leaf,ink);rect(19,47,22,9,2,ink);line("M24 51h11",mint,1.8)
    for(const x of [60,72]){oval(x,51,4,4,x===60?gold:red,ink);line(`M${x} 49v2`,cream,1)}
    rect(19,61,8,4,1,ink);rect(68,61,8,4,1,ink)
  }else if(id==="rack"){
    slab(ctx);path("M13 46L20 28Q21 26 25 26H71L81 44V50H14Z",steel)
    path("M18 44L24 30H69L75 44Z","#617f83")
    for(let x=26;x<=67;x+=6)line(`M${x} 31l-3 12`,"#cce4dc",1.7)
    line("M22 36h48m-50 4h52","#b8d7ce",1.3);line("M17 48h59",cream,1.4)
  }else if(id==="shaker"){
    slab(ctx,true)
    placed(ctx,14,14,.67,c=>food(c,"shaker"),-.08)
    placed(ctx,37,7,.87,c=>food(c,"shaker"),.04)
  }else if(id==="tap"){
    rect(19,10,57,50,6,leaf,ink,2);rect(22,12,51,21,4,mint,ink)
    rect(27,16,40,13,3,cream,ink,1);oval(47,22,7,5,gold)
    line("M43 24q4-6 8-5",leaf,1.6)
    rect(21,32,53,24,2,"#435966",ink,1);line("M23 53h48","#899f9e",1.4)
    rect(17,56,62,7,3,steel,ink);line("M24 58h46",cream,1.3)
  }else if(id==="iceCreamMachine"){
    rect(20,11,54,50,6,"#d9847b",ink,2)
    rect(24,7,46,8,3,cream,ink,1.8)
    rect(22,16,50,14,4,"#ffe2ad",ink,1.6)
    for(const x of [28,33,38])line(`M${x} 20v6`,"#c57e65",1.3)
    oval(63,23,3,3,mint,ink,1)
    rect(20,30,55,25,3,"#675a64",ink)
    rect(18,56,59,7,3,steel,ink,1.8);line("M28 59h38",cream,1.5)
  }else if(id==="bag"){
    slab(ctx,true)
    for(let i=0;i<3;i++)rect(59,49+i*2,18,3,1,"#dbad78",ink,.7)
    path("M25 23L33 18H56L63 23L65 55L58 59L24 55Z","#d59660",ink,2)
    path("M25 24L33 19H55L62 23L56 27L33 27Z","#78584c")
    path("M25 25L32 28H56L57 56L26 53Z","#f3c48a")
    path("M26 35L56 37V49L26 46Z",red,null);oval(41,42,6,5,cream)
    line("M59 29l2 23",cream,1.2)
  }else if(id==="bench"){
    slab(ctx,true)
    path("M16 37L24 17L61 17L70 36L78 47L64 56L24 55L15 48Z","#d5a374",ink,1.9)
    path("M22 34L27 21H59L65 34Z","#fff0cb")
    path("M20 40L34 34L65 37L71 47L58 51L27 48Z","#fff0d5")
    line("M24 51l39 3",red,3);path("M28 42l8-5 11 4-8 5Z",gold)
  }else if(id==="pass"){
    slab(ctx,true)
    path("M13 46l9-7 11 2-8 9Z",cream);line("M18 45l6-4",red,1)
    rect(34,46,39,8,3,ink);rect(35,44,37,6,3,"#c98b41",ink)
    path("M36 44Q37 31 50 29Q50 24 54 24Q58 24 57 29Q70 32 72 44Z",gold,ink,1.9)
    oval(54,25,4,2,cream,ink);line("M41 39q2-6 8-7",cream,2.5)
  }else throw new Error("Unknown kitchen station "+id)
  fittings(ctx,id,Math.min(level,5))
  if(id==="tap" || id==="iceCreamMachine")outlets.forEach((m,i)=>{
    const pitch=50/outlets.length,width=Math.min(10,pitch)
    ctx.save();ctx.translate(47+(i+.5-outlets.length/2)*Math.min(13,pitch)-width/2,30)
    ctx.scale(width/10,1);drawNozzle(ctx,m.unlocked===false?"locked":m.art,m.id===activeId);ctx.restore()
  })
}
export function counterAsset(id,level=1,outlets=[],activeId=null){
  const key="station-"+id+"-"+Math.min(level,5)+(id==="tap" || id==="iceCreamMachine"?JSON.stringify([outlets.map(m=>[m.id,m.art,m.unlocked]),activeId]):"")
  if(!images.has(key))images.set(key,surface(96,72,c=>station(c,id,level,outlets,activeId)).toDataURL())
  return images.get(key)
}
export function ingredientAsset(id){
  if(!images.has(id))images.set(id,surface(64,68,c=>food(c,id)).toDataURL())
  return images.get(id)
}
export const bottleArt=row=>["cumin","chili"].includes(row?.id)?row.id:row?.art??"shaker"

// Food lies loose on the seasoning tray, before it goes into a carton or bag.
export function seasoningAsset(dish,sprinkled=false,spiceId=null){
 const key="season-"+dish+(sprinkled?"-"+(spiceId??"pepper"):"")
 if(!images.has(key)){
  const art=surface(96,66,ctx=>{
   const {path,line,oval}=pen(ctx)
   if(["drumstick","friedWing","breadedPatty","cutlet","cookedBeefPatty"].includes(dish)){
    ctx.save();ctx.translate(2,-5);ctx.scale(1.45,1.1);food(ctx,dish);ctx.restore()
   }else for(const [x,y,a] of [[24,16,-.1],[71,17,.13],[26,47,.07],[71,48,-.15]]){
    placed(ctx,x,y,1,()=>{
     if(dish==="fries"){
      for(const [dx,dy,r] of [[-3,-8,.08],[-1,0,-.12],[2,7,.13]]){
       placed(ctx,dx,dy,1,()=>{path("M-19-3L15-4L19-2L19 3L-15 4L-19 2Z",gold,ink,1);line("M-15-1l27-1",cream,1.2)},r)
      }
     }else{
      path("M-19 1Q-21-6-13-9Q-10-15-2-12Q4-16 11-9Q21-8 19 0Q23 7 15 10Q10 16 3 12Q-5 16-11 10Q-20 10-19 1Z",gold,ink,1.4)
      line("M-14 0q1-6 7-6m7-2 4 1m-9 13 3-2",cream,2.2)
     }
    },a)
   }
   if(sprinkled){
    ctx.globalCompositeOperation="source-atop"
    const flecks=spiceId==="chili"?["#a43527","#d45834","#f7cb77"]:spiceId==="cumin"?["#685134","#8f773c","#dac184"]:["#603e31","#ab4e23","#fff2c7"]
    for(let i=0;i<190;i++){
     const x=(i*37+i*i*13)%97,y=(i*17+Math.floor(i/4)*3)%67
     oval(x,y,i%4===0?1.15:.78,.75,flecks[i%3])
    }
   }
  })
  images.set(key,art.toDataURL())
 }
 return images.get(key)
}
