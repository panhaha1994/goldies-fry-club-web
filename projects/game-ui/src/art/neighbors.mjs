import {pen,placed,ink,cream,gold,mint,red} from "./ink.mjs"

// Each portrait occupies the same small service window. Ears, head contour and
// facial markings stay above the sill, and each visitor carries a hobby prop.
const round="M8 34Q9 18 26 17Q46 13 54 28Q62 46 47 52Q31 60 14 51Q6 46 8 34Z"
const long="M14 31Q15 15 32 16Q49 15 51 32L47 47Q43 56 32 56Q19 56 17 46Z"
const tuft="M7 34Q8 18 30 17Q50 15 55 31L60 36L55 37L59 42Q48 54 32 55Q15 54 5 43L10 40L5 36Z"
const bird="M10 36Q10 14 31 14Q51 12 55 33L57 43Q55 55 32 55Q10 55 8 45Z"
const wide="M5 38Q7 21 28 20Q49 17 57 32Q66 46 52 52Q29 61 11 52Q2 48 5 38Z"
const species={
  panda:["#fff3d9","#51756e","small",round],otter:["#ad7151","#437e96","button",wide],
  hedgehog:["#f4c294","#b56671","spines",long],duck:["#f1d178","#638658","none",bird],
  raccoon:["#a6a39e","#66889a","points",tuft],deer:["#ca9164","#679461","antlers",long],
  owl:["#bc8863","#847299","tufts",bird],penguin:["#455468","#73b6cb","none",bird],
  squirrel:["#c87543","#bd8973","brush",tuft],koala:["#b1bbbf","#769084","fluff",round],
  frog:["#89b66a","#d79148","eye",wide],corgi:["#e4a261","#6b98aa","bigpoints",wide],
  alpaca:["#efdcc4","#b5798a","upright",long],badger:["#aaa9a2","#668071","button",long],
  seal:["#b6c8cb","#5192a7","none",wide],parrot:["#70b59b","#c47b55","crest",bird],
  goat:["#ded0ae","#748b72","horns",long],mouse:["#bdacae","#8587a0","discs",long],
  giraffe:["#eabd67","#596785","ossicones",long],tiger:["#e7a053","#548b89","small",round],
  capybara:["#bd906a","#95a783","button",wide],beaver:["#a87554","#728c9a","button",wide],
  redPanda:["#c46c48","#729179","points",tuft],crane:["#f3e9d8","#b97689","none",bird],
  boar:["#ae8170","#788763","points",wide],polarBear:["#f3f1df","#689caf","small",round]
}
export const portraitIds=["bear","rabbit","cat","fox",...Object.keys(species)]
export const isNeighbor=id=>Object.prototype.hasOwnProperty.call(species,id)

function ears(p,kind,fur){
  const {oval,path,line}=p
  if(kind==="spines")return path("M7 49L2 45L6 39L1 34L7 30L3 23L11 22L9 15L17 16L18 8L25 12L30 4L34 11L41 5L43 13L51 9L51 18L59 16L56 24L63 26L58 32L63 37L58 42L61 47L52 52Z","#916551")
  if(kind==="antlers"){line("M23 22Q14 15 14 3M15 13L7 8M15 8L20 4M41 22Q50 15 50 3M49 13L57 8M49 8L44 4","#6d4c42",3.3)}
  if(kind==="horns")path("M17 24Q12 13 19 3Q20 12 26 19ZM38 19Q44 12 45 3Q52 13 47 24Z","#ac9873")
  if(kind==="ossicones"){line("M24 22L22 8M40 22L42 8",fur,5);for(const x of [22,42])oval(x,7,3.7,4.5,"#976649",ink)}
  if(["ossicones","antlers","horns"].includes(kind))return path("M19 28Q6 27 4 16Q14 13 25 23ZM45 28Q58 27 60 16Q50 13 39 23Z",fur)
  if(["points","tufts","bigpoints","upright","brush"].includes(kind)){
    const tip={points:8,tufts:9,bigpoints:2,upright:1,brush:4}[kind],x=kind==="upright"?15:7
    path(`M10 34Q6 20 ${x} ${tip}Q17 ${tip+1} 28 23L37 23Q47 ${tip+1} ${64-x} ${tip}Q58 20 54 34Z`,fur)
    path(`M12 25L${x+3} ${tip+5}L23 23ZM42 23L${61-x} ${tip+5}L52 25Z`,"#d99689",null)
    if(kind==="brush")line("M10 12L7 2M13 11L12 4M51 11L52 3M54 11L58 2",ink,1.7)
    return
  }
  if(kind==="crest")return path("M23 18Q17 14 16 4Q25 6 30 14Q29 8 34 2Q39 8 37 16Z","#cf765b")
  if(["none","eye"].includes(kind))return
  const [rx,ry,y]=({button:[5,5,24],small:[7,7,20],discs:[11,11,17],fluff:[11,10,23]})[kind]
  for(const x of [13,51]){
    oval(x,y,rx,ry,kind==="small" && fur==="#fff3d9"?ink:fur,ink,1.8)
    oval(x,y,rx*.57,ry*.57,kind==="fluff"?"#e3e2d5":"#d6a39a")
    if(kind==="fluff")line(`M${x-7} 18l-2 3m17-2 1 3`,cream,1.6)
  }
}

function face(p,id,fur,mood){
  const {path,oval,line}=p
  if(id==="panda")for(const x of [21,43])oval(x,34,7.5,9.2,ink)
  if(id==="raccoon")path("M9 29Q19 25 31 32Q45 25 55 29L51 39Q42 44 33 37Q21 46 12 37Z","#524f53",null)
  if(id==="badger")path("M13 27Q16 20 21 20L29 46L25 48ZM51 27Q48 20 43 20L36 46L40 48Z","#454449",null)
  if(id==="redPanda")path("M8 33Q17 25 25 29L20 32L14 32L16 39L11 40ZM56 33Q47 25 39 29L44 32L50 32L48 39L53 40ZM19 45Q30 36 33 42Q39 36 47 44Q33 60 19 45Z",cream,null)
  if(["owl","penguin","crane"].includes(id)){
    for(const x of [23,41])oval(x,35,12,14,id==="owl"?"#f1d5a3":cream)
    if(id==="owl")line("M10 23Q17 19 28 27M54 23Q47 19 36 27",ink,2)
    if(id==="crane"){oval(32,17,8,3.7,red);line("M13 30L18 36M51 30L46 36",ink,3)}
  }
  if(id==="tiger"){path("M19 21l9 7-3-9ZM32 18l1 9 5-9ZM45 21l-5 7 8-5ZM8 32l10 5-11-1ZM55 32l-11 5 12-1ZM9 41l8 3-5 2ZM55 41l-8 3 5 2Z","#604c48",null)}
  if(id==="corgi")path("M33 18Q31 31 24 37Q15 36 10 43Q18 56 33 55Q48 53 54 44Q47 36 39 37Q35 30 35 19Z",cream,null)
  if(id==="deer"||id==="giraffe")for(const [x,y] of [[19,25],[24,22],[44,24],[47,28],[15,29]])oval(x,y,id==="deer"?1.4:2.5,id==="deer"?1.2:2.2,id==="deer"?cream:"#ac7849")
  if(id==="alpaca")path("M16 23Q12 16 20 16Q20 9 27 13Q32 6 37 13Q46 10 46 18Q51 23 44 25Q39 21 35 25Q29 20 25 25Q21 21 16 23Z",cream)
  if(id==="goat")path("M24 48Q22 56 30 63L32 58L36 62L40 49Z",cream)
  if(id==="parrot")path("M12 30Q21 22 32 31Q40 23 51 27Q54 43 40 46L26 44Q16 45 12 30Z","#e4dcab",null)
  if(id==="hedgehog")path("M18 33Q19 22 28 21L32 27L36 21Q47 24 47 33L39 48H26Z","#ffe0ae",null)
  const eyes=id==="frog"?[[18,22],[46,22]]:[[22,34],[42,34]]
  for(const [x,y] of eyes){
    if(id==="frog"){oval(x,y,8.2,9,fur,ink);oval(x,y,5.9,6,cream)}
    if(id==="panda"||id==="raccoon"||id==="badger")oval(x,y,3.5,4,cream)
    oval(x,y,2.2,3,ink);oval(x-.6,y-1,.75,.85,"#fff")
  }
  if(mood==="angry")line("M17 28l7 3m15 0 7-3",ink,2)
  if(id==="frog"){line("M15 41Q31 55 50 40",ink,1.7);return}
  if(id==="duck"){path("M17 39Q21 32 30 37Q38 32 44 38L50 40Q39 50 22 45Z","#efa247");line("M21 40Q33 44 44 40");return}
  if(id==="crane"){path("M27 38Q31 34 36 37L54 44L35 42L30 44Z","#ce994c");return}
  if(id==="parrot"){path("M25 38Q29 31 36 36Q43 41 32 48L32 42L25 42Z","#c67b4c");return}
  if(id==="owl"||id==="penguin"){path("M27 38Q32 34 38 38L33 44Z",gold);return}
  if(id==="koala"){oval(32,39,4.5,7,ink);line("M29 48q4 3 7-1");return}
  if(id==="boar"){
    oval(32,43,11,7,"#d49483",ink);oval(27.7,43,1.5,2.4,ink);oval(36.4,43,1.5,2.4,ink)
    path("M16 48Q11 46 12 39L19 46ZM48 48Q53 46 52 39L45 46Z",cream);return
  }
  if(["seal","otter","beaver","polarBear","giraffe","capybara","mouse","squirrel","tiger"].includes(id))
    oval(32,44,id==="capybara"?16:12,7,id==="capybara"?"#ac7858":"#f2d8af")
  if(id==="beaver"||id==="squirrel"){path("M28 45H36V52Q31 54 28 51Z",cream);line("M32 46v6")}
  if(id==="giraffe"){oval(27,42,1.4,1,ink);oval(38,42,1.4,1,ink)}
  else {path("M28 39Q32 37 36 39Q35 44 32 43Q29 42 28 39Z",id==="mouse"?"#bd7d7c":ink,null)}
  line("M32 44Q33 48 28 47M33 44Q35 48 38 45")
  if(["seal","otter","mouse","beaver"].includes(id))line("M9 39l11 3m-12 2 12 0m24-2 11-3m-11 6 12 0",ink,1)
}

// Tiny held objects are drawn last, in local coordinates on the coat.
function keepsake(p,id){
  const {path,oval,line,rect}=p
  switch(id){
    case "bear":path("M1 17L10 2L21 17Z",gold);path("M7 17l4-9 5 9Z",cream);break
    case "rabbit":line("M9 18l3-11m-2 8-5-3","#4c8271",2);for(const [x,y] of [[10,3],[14,4],[15,8],[10,10],[7,7]])oval(x,y,2.7,2.7,"#d68794",ink,.65);oval(11,7,1.8,1.8,gold);break
    case "cat":oval(11,10,9,9,ink,cream);oval(11,10,4,4,"#d48379");oval(11,10,1.2,1.2,cream);line("M5 6q2-3 5-3",cream);break
    case "fox":rect(2,6,19,12,2,"#597777",ink);rect(5,3,6,3,1,cream,ink);oval(13,12,4.3,4.3,cream,ink);oval(13,12,2.5,2.5,ink);break
    case "panda":path("M3 17L7 10L11 12Q10 18 3 17Z",ink);line("M8 12L18 1",ink,3.6);line("M10 10l7-8","#e2a85e",1.8);break
    case "otter":line("M3 18L19 2",ink,3);path("M3 12L8 9L11 12L7 18Q1 20 3 12Z",gold);break
    case "hedgehog":oval(8,12,6,6,"#dd8181",ink);line("M4 9l8 3m-10 0 11 3M12 12L20 1",cream,1.5);line("M12 13L20 2",ink,1);break
    case "duck":rect(4,3,5,10,2,"#71897d",ink);rect(13,3,5,10,2,"#71897d",ink);line("M8 8h6",ink,3);for(const x of [6,16])oval(x,14,4.8,4.8,mint,ink);break
    case "raccoon":path("M3 15l9-9q-2-5 4-6l-1 4 3 1 3-3q2 7-6 7L7 18Q3 21 3 15Z","#bccbc4");break
    case "deer":path("M4 11h13l-2 8H6Z","#c47559");line("M10 12V5",ink,1.6);path("M10 8Q4 9 2 3Q10 1 10 8ZM11 7Q11 1 19 1Q18 7 11 7Z","#7ca568");break
    case "owl":path("M1 4q5-2 10 2 5-4 10-2v13q-6-1-10 2-4-3-10-2Z",cream);line("M11 6v12m-7-9 4 1m6 0 4-1","#9a7164");break
    case "penguin":path("M7 2h6v8l6 2v3H4V8h3Z",cream);line("M2 18h17l2-3m-13 0v3m7-3v3",ink,1.7);break
    case "squirrel":path("M2 10q-1-5 4-6 2-6 6-3 5-1 6 5 4 1 2 6Z","#efb15e");path("M2 10h18l-3 8H6Z","#b77469");line("M7 12l1 4m5-4v4",cream);break
    case "koala":path("M2 6h5q-2-6 2-6t2 6h5v4q6-2 6 2t-6 3v4H2v-5q5 1 5-2t-5-2Z","#e7b35b");break
    case "frog":rect(2,8,18,10,2,"#d27562",ink);line("M3 9l4 7 4-7 4 7 4-7",cream);line("M2 1l14 7M19 0L6 7",ink,1.8);break
    case "corgi":oval(11,12,10,5,"#e89964",ink);oval(11,11,7,2.4,gold,ink,.7);break
    case "alpaca":oval(9,12,7.5,7,"#d697aa",ink);line("M3 10l10 6m-11-3 8 5m-4-11 9 6M9 9L17 0M13 11l8-9",ink,1);break
    case "badger":path("M1 13L5 7L14 4L21 12L17 17L6 18Z","#93b4ac");line("M5 8l5 5 4-8m-4 8 7 3",cream);break
    case "seal":oval(11,11,10,8,red,ink);oval(11,11,5,3.7,"#6a9cae",ink);line("M4 6l3 3m8 4 3 3m0-10-3 3m-8 5-3 2",cream,2.8);break
    case "parrot":path("M5 17l6-11 5 3-8 11Z","#68777f");oval(15,6,5,5,"#bac9c8",ink);line("M12 4l5 4m-3-5 4 3",ink,.9);break
    case "goat":path("M2 18L8 7L12 12L16 5L22 18Z","#91a398");path("M13 10l3-5 3 7-3-2Z",cream,null);line("M4 11L10 1",ink,2);break
    case "mouse":path("M3 16l12-13 5-1-1 5-11 11Z",cream);path("M8 11L2 8l8-1 3 1ZM12 13l1 6 3-2v-8Z","#82abba");break
    case "giraffe":path("M3 9L15 2l4 6-13 7Z","#6997a1");line("M14 3l4 6M10 12v3l-5 4m5-4 6 4",ink,2);break
    case "tiger":oval(11,10,8.5,8.5,"#dc8754",ink);line("M3 10h16M11 2v16M5 4q7 6 0 12m12-12q-7 6 0 12",ink,1);break
    case "capybara":path("M1 11h20l-4 7H5Z","#bc8268");line("M5 9q4-3 1-6m5 6q4-3 1-8m5 8q4-3 1-6",cream,1.8);break
    case "beaver":path("M2 14L17 2l4 5L6 19Z","#e1b26e");line("M5 13l2 2m2-5 2 2m2-5 2 2m2-5 2 2",ink,1);break
    case "redPanda":path("M1 5l6-3 7 3 7-3v14l-7 3-7-3-6 3Z",cream);line("M7 3v12m7-9v12","#c5a57c");line("M3 12l5-3 5 3 5-7","#a96356");break
    case "crane":path("M1 16q9-6 10-14l4 2q2 9 6 12-9 5-20 0Z","#db91a0");line("M4 15q7-3 9-10m-3 12 4-9",cream);break
    case "boar":path("M5 18Q6 7 15 1Q20 11 17 18Z","#b5ad64");line("M6 14l10-4m-7 0 6-4m-7 10 10-2",ink,1);break
    case "polarBear":line("M2 18Q11 0 20 2L20 14",ink,1.6);path("M11 15q3-5 7-1l3-2v6l-3-2q-5 4-7-1Z","#82b6c3");break
  }
}
export function hobbyProp(ctx,id){
  placed(ctx,40,49,.88,c=>keepsake(pen(c),id))
}
export function neighbor(ctx,id,mood){
  const p=pen(ctx),[fur,coat,kind,head]=species[id]
  if(id==="squirrel")p.path("M12 65Q3 65 2 53Q0 44 5 42Q12 38 15 47Q16 51 12 55Q10 58 16 59Z",fur)
  p.path("M7 67Q8 52 23 49H42Q56 52 58 67Z",coat)
  p.path("M20 52L31 58L43 51L40 59L31 63L23 59Z",cream)
  if(id==="giraffe"){
    p.path("M24 45H40L41 61Q33 67 23 61Z",fur)
    p.path("M25 55l5 1 1 5-5 1ZM36 53l4 1v5l-4-1Z","#ac7849",null)
  }
  ears(p,kind,fur)
  p.path(head,fur,ink,2)
  face(p,id,fur,mood)
  hobbyProp(ctx,id)
}
export function anonymous(ctx){
  const p=pen(ctx)
  p.path("M9 67Q10 56 22 51Q13 46 14 33Q14 16 32 16Q50 16 50 34Q51 45 42 51Q55 56 56 67Z","#a69d90","#786f6a",1.8)
  p.line("M26 31Q26 24 33 25Q42 26 37 32L32 37V39",cream,3)
  p.oval(32,45,1.8,2,cream)
}
