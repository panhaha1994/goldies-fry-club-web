import {pen,placed,cream,ink,gold,toast,mint,leaf,red,pink,steel} from "./ink.mjs"

function breading(ctx,points){
  const {path,line}=pen(ctx)
  for(const [x,y] of points)placed(ctx,x,y,1,()=>{
    path("M-3 1Q-3-1-1-2L2-2L3 0L1 1Z","#ffe09a",null)
    line("M0 2l2-1",toast,.8)
  })
}
function chicken(ctx,id){
  const {path,line}=pen(ctx),wing=["wing","breadedWing","friedWing"].includes(id)
  const raw=id==="raw"||id==="wing", fried=id==="friedWing"||id==="drumstick"
  const body=raw?pink:fried?gold:"#eed096",shade=raw?"#d78077":fried?"#dc842c":"#cda56d"
  if(wing){
    path("M6 35Q8 28 14 29Q19 28 25 36Q30 44 34 32L39 20Q42 11 51 10Q60 9 59 15Q58 21 53 25L47 40Q42 52 32 54Q21 56 15 46L10 41Q4 41 6 35Z",body,ink,2.2)
    path("M9 37Q14 35 18 41Q26 53 35 46Q42 42 46 30Q49 23 54 21Q51 25 47 38Q43 51 32 52Q22 54 16 44Z",shade,null)
    line("M11 33Q17 32 21 38M40 28Q43 15 51 14",cream,2.1)
    if(!raw)breading(ctx,[[15,34],[25,44],[33,43],[40,34],[47,22],[52,15]])
  }else{
    path("M9 46Q12 48 21 35L28 40Q17 50 18 53Q19 59 14 60Q10 60 9 56Q3 57 3 52Q2 47 9 46Z","#ffeac6",ink,2)
    path("M16 35C14 29 19 25 22 22Q21 16 28 14Q31 8 38 10Q45 5 50 10Q56 10 57 17Q64 23 59 30Q61 36 54 39Q52 45 45 44Q40 50 34 46Q28 47 24 42Q17 43 16 35Z",body,ink,2.2)
    path("M18 34Q23 39 29 38Q36 44 41 38Q48 41 51 34Q58 33 59 26Q60 36 53 38Q51 44 44 42Q38 49 33 44Q26 46 23 40Q18 41 18 34Z",shade,null)
    if(raw){line("M23 28Q25 19 34 17M33 27Q36 20 43 19","#ffdac0",2.6)}
    else breading(ctx,[[23,29],[29,20],[36,15],[44,14],[51,20],[36,27],[43,34],[28,35],[53,29]])
  }
}
function carton(ctx,id){
  const {path,line,oval}=pen(ctx),fries=id==="fries"
  if(fries){
    for(const [x,y,a] of [[10,18,-.20],[17,11,-.12],[25,15,-.07],[31,8,.03],[38,14,.1],[46,10,.16],[53,18,.23]]){
      placed(ctx,x,y,1,()=>{path("M0 1L6 0L6 29L0 30Z","#fbc251");line("M1 3v20",cream,1.5)},a)
    }
  }else{
    for(const [x,y] of [[15,27],[23,20],[32,23],[42,19],[49,28],[33,30]]){
      placed(ctx,x,y,1,()=>{path("M-8 2Q-10-4-5-6Q-1-11 4-7Q10-7 9 0Q12 6 4 8Q-3 10-8 5Z",gold);line("M-5-2q1-4 5-4",cream,2)})
    }
  }
  path("M7 30Q20 32 30 38Q43 34 56 29L49 55Q48 61 31 61Q17 61 15 56Z",red,ink,2)
  path("M40 37L53 32L47 55Q44 58 39 58Z","#ad3f3e",null)
  line("M10 32Q20 34 29 39Q45 34 54 32",cream,2)
  oval(31,48,8,8,cream);path("M26 50q4-8 10-8q-1 7-7 10Z",gold,null)
}
function chickenChunks(ctx,coated){
  const {path,line}=pen(ctx)
  for(const [x,y,a] of [[20,22,-.16],[43,21,.18],[17,43,.2],[40,45,-.12]]){
    placed(ctx,x,y,1,()=>{
      path("M-11-5Q-9-10-4-10L6-9Q11-8 12-3L11 6Q9 10 4 11L-6 9Q-12 8-12 3Z",
        coated?"#efd5a5":pink,ink,1.8)
      path("M-11 0Q-10 5-6 5L4 7Q9 6 11 2L10 7Q8 11 3 10L-6 8Q-12 7-11 0Z",
        coated?"#cba670":"#d27e73",null)
      if(coated)breading(ctx,[[-5,-4],[5,-3],[0,3]])
      else line("M-7-3q2-4 6-4m2 9 4-2","#ffdfc9",1.7)
    },a)
  }
}
function nuggets(ctx){
  const {path,line}=pen(ctx)
  path("M5 37L15 23L54 23L60 38L49 53L14 54Z","#fff0c8",ink,2)
  for(const [x,y,a] of [[22,29,-.32],[42,28,.24],[32,39,-.08]]){
    placed(ctx,x,y,1,()=>{
      path("M-12-3Q-12-7-7-8L1-9Q5-8 6-6L10-5Q14-3 12 3L8 7Q5 9-2 7L-8 7Q-13 6-12-3Z","#e99935",ink,1.8)
      path("M-10 2Q-7 6-2 4Q6 7 11 0Q10 8 4 7L-7 6Z",toast,null)
      breading(ctx,[[-6,-3],[3,-4],[6,1]])
    },a)
  }
  path("M5 38L15 46Q34 51 59 38L52 52Q32 61 13 54Z",red,ink,2)
  line("M16 50q13 5 26 1",cream,1.8)
}
function thigh(ctx,id){
  const {path,line}=pen(ctx),raw=id==="thighChunk",fried=id==="originalChunk"
  path("M8 32Q5 25 12 20Q12 13 20 13Q26 7 34 12Q45 8 51 17Q59 19 57 29Q62 36 55 43Q53 52 42 53Q36 60 26 55Q16 59 12 49Q5 46 8 39Q4 35 8 32Z",
    raw?"#e99685":fried?"#e9a03c":"#ecd098",ink,2.3)
  path("M9 34Q17 35 21 44Q28 49 35 45Q44 51 55 39Q53 49 43 51Q36 57 27 53Q17 57 13 47Q8 45 9 40Z",
    raw?"#c7726b":fried?"#bb682f":"#c8a572",null)
  line("M15 26q2-9 11-9m8 0q10-4 14 3",raw?"#ffddbe":cream,2.4)
  line("M15 34q7-4 14 3t15-1",raw?"#b66a61":fried?"#a45c30":"#bb9767",1.9)
  if(!raw)breading(ctx,[[16,28],[25,21],[36,18],[47,24],[35,29],[21,40],[31,46],[44,42],[51,32]])
}
function patty(ctx,id){
  const {path,line}=pen(ctx)
  if(id==="breastFillet"){
    path("M5 42Q6 30 16 25Q27 17 40 15Q54 13 59 23Q63 34 51 43Q41 50 25 51Q13 54 6 48Q3 46 5 42Z","#f6b7a0",ink,2.2)
    path("M6 44Q20 50 38 43Q51 39 58 28Q58 42 42 47Q24 54 10 49Z","#d88f82",null)
    line("M12 37q13-12 31-15m-22 17q12-9 25-13m-16 15q9-7 18-10","#ffe0c5",1.9)
    return
  }
  const fried=id==="cutlet"
  path("M6 34Q4 29 10 25Q12 19 19 20Q25 15 31 18Q38 14 44 19Q53 18 55 25Q62 29 57 38Q57 45 47 47Q42 54 33 50Q25 54 18 49Q7 48 6 41Q3 38 6 34Z",fried?"#e89b37":"#edc68b",ink,2.2)
  line("M8 39q4 8 12 7q8 5 14 1q8 4 15-2","#b98957",2.8)
  breading(ctx,[[12,32],[20,26],[31,22],[39,29],[49,25],[53,36],[42,40],[30,33],[20,39]])
  if(fried)line("M19 42l10-13m2 16 11-14","#a66430",2)
}
function beefPatty(ctx,id){
  const {path,line,oval}=pen(ctx)
  if(id==="rawBeefPatty"){
    path("M6 39Q5 32 12 27Q12 22 18 23Q21 16 28 19Q35 13 40 19Q47 16 51 23Q60 24 58 32Q63 37 56 43Q54 51 46 50Q39 56 31 52Q22 55 17 50Q8 51 8 44Z","#b95857",ink,2.2)
    for(const [x,y] of [[13,31],[24,23],[37,22],[45,27],[17,38],[30,34],[41,38],[26,44]])
      line(`M${x} ${y}q2-5 6-1t5-2`,"#f19a89",2.2)
    return
  }
  const cooked=id==="cookedBeefPatty"
  oval(32,37,27,17,cooked?"#704332":"#b55b59",ink,2.2)
  oval(32,32,27,15,cooked?"#986044":"#dc7b70",ink,2)
  if(cooked){
    for(const [x,y] of [[12,33],[22,35],[32,37],[43,37]])line(`M${x} ${y}l9-11`,"#633e34",2.6)
    line("M15 29l24 10m-16-15 26 10","#794832",1.6)
  }else{
    for(const [x,y] of [[15,30],[23,23],[29,34],[39,26],[46,33],[21,37]])oval(x,y,2.5,1.2,"#f6c1a5")
    line("M10 32q6-11 17-12","#ffc6af",1.7)
  }
}
function burger(ctx,beef=false){
  const {path,line}=pen(ctx)
  path("M5 45Q31 39 59 44L57 51Q54 59 33 60Q12 60 8 54Z","#eaa050",ink,2.2)
  line("M13 52q13 6 31 3","#ffe6ae",2)
  if(beef){
    path("M3 37Q9 32 30 33Q53 31 61 37L60 45Q53 53 31 52Q10 52 3 45Z","#774936",ink,2.2)
    line("M10 43l5-4m5 7 7-6m8 6 6-6m6 4 6-5","#aa7251",2.1)
  }else{
    path("M4 38Q6 34 12 35L18 32L26 35Q30 31 36 34Q42 31 47 34Q57 33 59 39L57 46L50 48L44 47Q36 53 29 49L22 50L16 47Q6 49 4 42Z","#c57832",ink,2.2)
    breading(ctx,[[11,40],[19,43],[35,42],[48,40],[54,41]])
  }
  path("M7 34Q23 32 31 34Q47 31 57 34L56 38Q45 41 32 38Q19 40 7 37Z","#dc6650",ink,1.3)
  path("M5 32L57 31L59 36L53 37Q52 41 47 39L43 37Q40 42 35 38L28 36L21 40L15 36Q8 39 4 35Z","#82ab60",ink,1.8)
  path("M4 30Q6 10 26 7Q43 4 52 14Q58 20 60 30Q59 34 49 34L15 34Q6 34 4 30Z",beef?"#ce8850":"#f6b658",ink,2.2)
  line("M10 25q3-10 14-13","#ffdc95",2)
  if(beef)line("M19 24q4-8 9-11m4 13q4-8 9-12","#ffdb9a",2.8)
  else for(const [x,y,dx,dy] of [[17,22,3,-2],[25,15,3,-1],[37,13,2,2],[44,21,4,1],[28,24,3,1],[50,26,2,1]])
    line(`M${x} ${y}l${dx} ${dy}`,cream,1.9)
}
function iceCream(ctx){
  const {path,line}=pen(ctx)
  path("M10 35Q19 30 52 34L46 56Q44 61 32 62Q19 62 16 57Z","#92ccc4",ink,2)
  path("M14 42Q32 49 50 41L48 47Q31 53 15 47Z",cream,null)
  path("M11 36Q7 29 18 25Q15 20 25 16Q23 12 31 9Q35 6 33 3Q47 7 43 15Q51 18 47 23Q57 25 52 31Q59 36 51 38Q28 44 11 36Z","#fff1ce",ink,2)
  line("M25 16q11 3 17-2M18 25q14 4 27-2M13 33q18 5 34-1","#d6b48b",1.7)
}
function combo(ctx,id){
  const {path,line}=pen(ctx),hasBurger=id==="burgerMeal"
  if(id==="orangeMeal" || id==="beefSodaMeal"){
    const beef=id==="beefSodaMeal"
    placed(ctx,31,0,.54,c=>drink(c,beef?"sodaWater":"juice"))
    if(beef)placed(ctx,0,4,.55,c=>carton(c,"fries"))
    placed(ctx,beef?6:0,16,.72,c=>beef?burger(c,true):chicken(c,"drumstick"))
    path("M3 48Q32 56 61 44L57 55Q34 65 8 56Z",beef?leaf:gold,ink,1.8)
    line("M12 53q20 5 38-2",cream,1.5)
    return
  }
  placed(ctx,29,-1,.52,c=>drink(c,"cola"))
  placed(ctx,0,8,.61,c=>hasBurger?iceCream(c):carton(c,"fries"))
  path("M2 41L22 32L61 39L58 50L37 59L6 54Z","#ffdf9c",ink,1.8)
  placed(ctx,17,18,.69,c=>hasBurger?burger(c):nuggets(c))
  path("M3 45L33 54L61 42L59 51L35 63L6 55Z",hasBurger?leaf:red,ink,1.8)
  line("M8 50l25 8l22-9",cream,1.5)
}
function drink(ctx,id){
  const {path,line,oval,rect}=pen(ctx)
  if(id==="sodaWater"){
    path("M13 15Q32 11 51 15L46 55Q45 61 32 62Q19 61 18 55Z","#b9e6ea",ink,2)
    oval(32,15,19,3.6,"#e4f6f0",ink,1.6)
    for(const [x,y,r] of [[34,25,3],[24,32,2],[38,39,4],[28,49,3]])
      oval(x,y,r,r,cream,"#478fa7",1.3)
    line("M19 22l2 14",cream,2)
    return
  }
  if(id==="water"){
    path("M26 15H39V21Q39 24 45 28Q48 31 48 37V55Q48 61 41 62H23Q16 61 16 55V36Q16 31 21 27Q26 24 26 21Z","#cbefeb",ink,2)
    rect(24,8,16,9,2,leaf,ink);rect(17,38,30,13,3,"#488ca7",ink,1.2)
    path("M32 39Q25 46 30 48Q36 51 37 46Q37 44 32 39Z",cream,null)
    line("M21 35q0-3 4-6m-4 24v3",cream,2)
    return
  }
  const empty=id==="cup",cola=id==="cola",juice=id==="juice"
  if(!empty){line("M34 20l3-12 11-3",ink,5);line("M34 20l3-12 11-3","#ed8768",2.7)}
  path("M13 19Q31 16 51 19L46 55Q45 61 32 62Q19 61 19 56Z",empty?"#ffefd0":cola?"#724752":juice?"#f8b144":"#8fc8a0",ink,2.1)
  path("M15 26Q35 30 49 24L47 43Q33 49 18 43Z",empty?red:cola?"#cf554c":juice?"#ffe19a":leaf,null)
  if(juice){
    oval(33,36,6,6,"#f79e35","#fff5d7");line("M33 31v10m-5-5h10",cream,1)
  }else if(cola)line("M22 38q3-6 8-2t12-4",cream,2.5)
  else if(!empty){path("M27 39q-1-10 12-10q-1 12-12 10Z",mint);line("M27 39l9-7",leaf,1)}
  else line("M24 35q7 3 15-1",cream,2.5)
  line("M21 47l1 7",cream,1.7)
  oval(32,20,20,3.8,empty?"#b89c88":"#fff1ce",ink,1.6)
  if(!empty)line("M32 19l3-1",ink,1)
}
export function food(ctx,id){
  const {path,line,rect,oval}=pen(ctx)
  if(id==="breadSlice"){
    path("M4 39Q7 29 26 29Q44 29 50 39L48 46Q45 51 26 52Q10 52 6 47Z","#ce8549",ink,2)
    oval(27,39,22,8,"#ffe6a6",ink,1.6)
    path("M16 30Q18 12 37 10Q55 8 60 27Q62 32 56 34Q34 40 19 34Z","#efa857",ink,2)
    line("M21 25q4-9 13-11","#ffe2a1",2.2)
    for(const [x,y] of [[31,21],[38,17],[47,20],[41,25],[53,26]])line(`M${x} ${y}l2 -1`,cream,1.7)
    return
  }
  if(id==="lettuce"){
    path("M7 33Q3 26 11 24Q7 15 18 17Q20 7 29 15Q36 5 42 14Q51 8 52 19Q64 18 57 29Q63 37 53 38Q54 45 45 44Q42 51 33 47L26 54Q21 55 22 49Q13 51 15 42Q5 44 9 37Z","#8fc567",ink,2)
    line("M24 49Q33 36 44 21M31 39l-9-8m15 0 10-2m-14 9 10-1","#528652",2)
    line("M15 24l4-2m9-3 3-1m17 0 2 3","#d9ea9a",2)
    return
  }
  if(id==="tomato"){
    for(const [x,y,a] of [[27,25,-.12],[37,39,.22]])placed(ctx,x,y,1,()=>{
      oval(0,0,21,12,"#c34b40",ink,1.8);oval(0,-2,20,10,"#ed7460",ink,1.4)
      for(const [dx,dy] of [[-10,-3],[8,-4],[5,2],[-9,2]])oval(dx,dy,2.5,1.2,"#ffd590")
      line("M-4-6l4 4 5-4m-5 4 3 5","#ffd0a4",2)
    },a)
    return
  }
  if(id==="nuggets")return nuggets(ctx)
  if(["thighChunk","breadedThigh","originalChunk"].includes(id))return thigh(ctx,id)
  if(["breastFillet","breadedPatty","cutlet"].includes(id))return patty(ctx,id)
  if(["rawBeefPatty","formedBeefPatty","cookedBeefPatty"].includes(id))return beefPatty(ctx,id)
  if(id==="burger" || id==="beefBurger")return burger(ctx,id==="beefBurger")
  if(id==="iceCream")return iceCream(ctx)
  if(["burgerMeal","nuggetsMeal","orangeMeal","beefSodaMeal"].includes(id))return combo(ctx,id)
  if(id==="chunks" || id==="breadedChunks")return chickenChunks(ctx,id==="breadedChunks")
  if(["drumstick","raw","breaded","friedWing","wing","breadedWing"].includes(id))return chicken(ctx,id)
  if(["cup","soda","cola","juice","water","sodaWater"].includes(id))return drink(ctx,id)
  if(id==="popcorn"||id==="fries")return carton(ctx,id)
  if(id==="potato"){
    path("M8 38Q6 29 16 23Q24 12 37 14Q50 13 54 24Q63 34 54 44Q47 54 30 55Q12 57 8 45Z","#dbaa65",ink,2.2)
    path("M10 40Q19 51 36 47Q52 44 56 33Q57 48 38 53Q14 58 10 45Z","#bd884d",null)
    line("M15 32q6-11 16-13","#ffe0a2",3)
    for(const [x,y] of [[21,38],[32,27],[40,39],[47,25]])oval(x,y,1.3,1.1,"#946546")
  }else if(id==="sticks"){
    for(const [x,y,a] of [[8,36,-.67],[16,39,-.63],[22,44,-.66],[31,46,-.8]]){
      placed(ctx,x,y,1,()=>{path("M0 0L30 0L33 3L32 8L1 8L-2 5Z","#ebaf58");line("M1 2h27","#ffe6a0",2)},a)
    }
  }else if(id==="basket"){
    line("M41 33l10-17 8-4",ink,6);line("M42 31l9-14",steel,3);line("M52 16l7-4",red,4)
    path("M5 29L44 28L40 48Q39 52 17 53Q12 53 11 48Z",steel,ink,2)
    for(let x=14;x<40;x+=6)line(`M${x} 33l2 14`,leaf,1)
    line("M10 37h31m-30 6h27",leaf,1);oval(25,29,20,4,gold,ink)
  }else if(["shaker","cumin","chili"].includes(id)){
    const spice=id==="cumin"?"#aa854b":id==="chili"?"#ca5339":"#dfa167"
    path("M21 22Q19 39 16 49Q15 57 28 59Q47 60 47 52L42 22Z",spice,ink,2)
    path("M19 36Q31 40 44 35L46 47Q30 52 17 45Z",cream,ink,1)
    if(id==="chili"){
      path("M24 44q7 2 10-6l5 2q-3 9-15 4Z",red,ink,.7);line("M36 39l2-3",leaf,1.5)
    }else if(id==="cumin"){
      for(const [x,y] of [[26,41],[32,43],[36,40]]){oval(x,y,2.8,1.5,spice,ink,.6);line(`M${x-1} ${y}h2`,cream,.65)}
    }else path("M26 43Q31 36 37 42Q32 48 26 43Z",red,null)
    rect(18,15,26,10,3,id==="shaker"?steel:spice,ink);oval(31,16,13,4.5,id==="shaker"?mint:cream,ink)
    for(const x of [25,31,37])oval(x,16,1,1,ink)
  }else if(id==="sealed"){
    path("M14 18L20 12L43 12L49 18L53 56L45 60L11 57Z","#e4ad75",ink,2)
    path("M16 19H44L43 26H15Z","#f8d497")
    path("M43 27L48 19L50 54L45 57Z","#ba875e",null)
    rect(26,14,8,16,1,cream,ink,1.1)
    path("M13 34L44 35V50L12 48Z",red,null)
    oval(29,42,6,6,cream);line("M26 43l2 2 4-6",leaf,1.7)
  }else if(id==="feast"||id==="wingMeal"){
    if(id==="wingMeal"){
      placed(ctx,2,14,.63,c=>chicken(c,"friedWing"));placed(ctx,19,1,.55,c=>carton(c,"fries"));placed(ctx,37,9,.54,c=>drink(c,"cola"))
      path("M3 42Q32 54 61 40L57 55Q36 66 9 55Z",red);line("M11 51q20 8 42 0",cream,2);return
    }
    path("M5 31L26 20L58 26L58 48L36 59L7 51Z","#d69c63",ink,2)
    path("M6 31L35 38L58 27L58 35L36 47L6 39Z",red)
    path("M3 29L25 17L60 24L36 38Z","#fff0c9")
    path("M15 23L21 20L53 28L47 31Z",red,null)
    line("M10 45l18 5",cream,2);line("M39 48l14-7",cream,2)
  }else throw new Error("Unknown kitchen item "+id)
}
