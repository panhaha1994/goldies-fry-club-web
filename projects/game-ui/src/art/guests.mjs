import {pen,ink,cream,red,mint,gold} from "./ink.mjs"

import {isNeighbor,neighbor,anonymous,hobbyProp} from "./neighbors.mjs"

const coats={hen:cream,bear:"#417a88",rabbit:"#6d9986",cat:"#6873a5",fox:"#cf694e"}
const fur={hen:"#fff0bc",bear:"#bd855e",rabbit:"#ffeddb",cat:"#e7ac76",fox:"#ed955c"}
export function character(ctx,id,mood="happy",chef=false){
  if(id==="guestUnknown")return anonymous(ctx)
  if(isNeighbor(id))return neighbor(ctx,id,mood)
  if(!fur[id])id="bear"
  const {path,line,oval,rect}=pen(ctx), color=fur[id]||fur.bear
  const hen=id==="hen",bear=id==="bear",rabbit=id==="rabbit",cat=id==="cat",fox=id==="fox"
  // A different collar, apron or scarf identifies each guest below the face.
  path("M7 67Q8 52 22 49L42 49Q56 52 58 67Z",coats[id]||coats.bear)
  if(chef||hen){
    path("M17 53L26 52L31 60L38 52L44 53L41 67H20Z",red)
    oval(34,64,1,1,cream)
  }else if(bear){
    path("M17 52Q30 58 47 51L46 56Q36 60 32 59L26 66L21 62L24 58Z",gold)
    line("M22 55Q33 59 42 55",cream,1)
  }else if(rabbit){
    path("M18 53Q26 50 33 55Q39 50 46 53Q41 64 33 57Q24 63 18 53Z",cream)
    oval(33,62,1.3,1.3,gold)
  }else if(cat){
    line("M16 60Q32 65 50 60M14 65Q32 70 51 65",cream,2)
  }else{
    path("M18 53L31 58L46 52L43 58L31 64L21 59Z",mint)
  }
  if(rabbit){
    path("M19 24C10 16 10 1 15 1C22 0 26 12 26 23ZM35 23C33 12 38 0 43 1C49 2 44 18 42 24Z",color)
    line("M16 6Q16 12 21 19M42 6Q38 13 39 18","#e8a59d",2.5)
  }else if(bear){
    for(const x of [14,50]){oval(x,22,8,9,color,ink,2);oval(x,22,4.5,5,"#ebb698")}
  }else if(cat||fox){
    path("M9 32Q7 18 11 8Q14 6 26 21L38 20Q46 10 53 8Q57 17 54 33Z",color)
    path("M12 24L13 13L22 23ZM43 22L51 13L52 24Z","#e39a91",null)
  }
  path(fox?"M10 28Q14 18 30 18Q47 16 53 29L59 34L55 36L58 39Q49 49 34 53Q17 52 7 41L10 38L5 35Z":
    "M9 32Q10 20 25 18Q42 14 51 25Q58 32 56 42Q55 51 39 54Q19 57 10 48Q5 43 9 32Z",color,ink,2.1)
  if(fox||cat)path("M10 38Q18 35 27 40Q30 42 33 40Q44 34 53 37Q52 47 34 52Q18 51 10 44Z",cream,null)
  if(bear)oval(33,43,11,7,"#f5d7ae")
  if(cat){line("M26 21l3 5m4-6 1 5m5-5-1 4","#a56a52",2)}
  if(chef || hen){
    path("M15 21L15 16C7 13 10 4 18 6Q22 0 29 4Q36 -1 42 6Q53 4 53 12Q53 16 47 18L46 23Z","#fff9e7")
    path("M16 17Q28 14 46 18L46 23Q29 20 16 23Z","#f2d4ae")
    line("M22 10q-1 3 1 6m15-6q2 4 0 7","#d1b8a4",1)
  }
  for(const x of [22,42]){
    oval(x,35,2.6,3.4,ink);oval(x-.6,33.9,.85,.9,"#fff")
    oval(x+(x===22?-5:5),40,3.8,1.8,"#ed9b87")
  }
  if(mood==="angry")line("M18 29l7 3m14 0 7-3",ink,2.3)
  if(hen){
    oval(33,46,2.8,3,red,ink,1)
    path("M26 39Q31 34 39 38Q35 45 30 43Z",gold)
  }else{
    path("M29 39Q32 37 36 39Q34 44 32 43Z",ink,null)
    line(mood==="angry"?"M28 47Q32 43 37 46":"M32 42Q33 47 28 45M33 43Q35 47 38 44")
  }
  if(cat)line("M8 39l7 2m-8 3 8-1m35-2 7-3m-7 5 7 1",ink,.9)
  if(fox){path("M19 18Q23 11 31 15L36 19Z","#aa6653");line("M19 20q9-2 18 0",ink,2.2)}
  if(!hen)hobbyProp(ctx,id)
}
