import {pen,placed,surface,ink,cream,gold,mint,leaf,red} from "./ink.mjs"
import {character} from "./guests.mjs"

function facade(ctx,w,h,wall,trim){
  const {path,line,rect}=pen(ctx)
  rect(0,0,w,h,2,wall,"#9e8a87",.9)
  rect(-2,-3,w+4,5,1,trim,"#8c8182",1)
  const count=Math.floor(w/15),gap=w/count
  for(let i=0;i<count;i++){
    placed(ctx,i*gap+gap/2-5,8,1,()=>{
      path("M0 17V6C0-2 10-2 10 6V17Z","#729897","#9b877c",1)
      line("M5 3v13M1 8h8","#d5d2b2",1)
      rect(-1,16,12,2,1,cream)
    })
  }
  rect(3,32,w-6,h-34,1,"#7fa9a0")
  for(let i=0;i<count;i++)line(`M${i*gap+5} 34v${h-38}`,"#dbcfad",2)
  for(let i=0;i<count*2;i++){
    const x=i*w/(2*count)
    placed(ctx,x,28,1,()=>path(`M0 0h${w/(2*count)}l1 6q-2 4 -${w/(2*count)} 1Z`,i%2?cream:trim,"#aa9990",.6))
  }
}
function tree(ctx){
  const {path,line,oval}=pen(ctx)
  line("M0 4v27m0-16 8-9","#836e65",3)
  path("M-9 7C-19 7-20-3-15-7C-18-16-10-20-5-18C-2-26 10-24 12-17C23-17 24-6 18-2Q20 9 9 11Q1 13-9 7Z","#79aa90","#6c9385",1.1)
  path("M-15-6Q-17-13-9-14Q-6-20 0-18Q8-22 11-14Q5-15 0-10Q-9-12-12-5Z","#b4cda0",null)
  line("M-7 8q8 3 16-1","#659784",1.2)
}
export function drawBackground(ctx){
  const {path,line,rect,oval}=pen(ctx)
  rect(0,0,432,155,0,"#b4e3df")
  oval(328,43,20,20,"#ffecb8")
  for(const [x,y,s] of [[16,38,1],[120,51,.8],[238,34,.9],[371,44,1.2]]){
    placed(ctx,x,y,s,()=>path("M0 3Q2-2 8 0Q10-8 19-6Q26-11 31-3Q37-4 40 3Z","#f9f0d3",null))
  }
  for(let i=0;i<17;i++)rect(i*27-6,53+(i*9)%18,23,48,2,"#a3c6bc")
  for(const [x,y,width,wall,edge] of [
    [-12,58,60,"#f1cba1","#be9a83"],[50,48,54,"#e9a893","#c78c78"],
    [107,63,65,"#f5d8ab","#9aada0"],[175,53,49,"#f2bd95","#c59779"],
    [225,63,64,"#dfb6a1","#bd9080"],[291,46,67,"#f3d5a8","#b89c82"],
    [360,57,77,"#d4c8b0","#a59e8e"]]){
    placed(ctx,x,y,1,()=>facade(ctx,width,119-y,wall,edge))
  }
  rect(0,118,432,8,0,"#dfd6b6");line("M0 124h432","#a0ab9e",1.5)
  for(const [x,y,s] of [[50,98,.92],[159,92,1.12],[278,100,.85],[383,94,1.1]]){
    placed(ctx,x,y,s,tree)
  }
  // Foreground jambs, striped canvas with scalloped valance and hanging enamel sign.
  rect(0,0,7,128,0,ink);rect(425,0,7,128,0,ink)
  for(let i=-1;i<18;i++){
    const x=i*27
    placed(ctx,x,0,1,()=>{
      path("M7-3H34L27 22H0Z",i%2?cream:"#eb7760","#b77260",.6)
      path("M0 21H27V25Q26 32 14 33Q2 33 0 26Z",i%2?"#f5d7aa":"#ce594b","#9c6359",1)
      line("M3 25q1 4 6 5",i%2?"#fff2ce":"#f69777",1)
    })
  }
  line("M24 28v14m63-14v14",ink,1.8)
  rect(14,40,84,30,5,ink);rect(14,38,84,29,5,leaf,ink,1.8)
  rect(18,42,76,21,3,leaf,"#b2d6ac",1)
  oval(19,42,1,1,cream);oval(93,42,1,1,cream)
  rect(0,126,432,13,1,"#ddb17f",ink,1.8);line("M0 129h432","#ffe3ad",2)
  rect(0,140,432,15,0,"#bf8265")
  for(let x=-5;x<432;x+=18)path(`M${x} 149l5-5 5 5-5 5Z`,"#edc08d",null)
}
export function props(ctx){
  const {path,line,rect,oval}=pen(ctx)
  path("M9 125L18 118H59L68 126Q65 130 58 130H14Z","#abc6bd",ink)
  for(const [x,y] of [[20,122],[27,118],[36,121],[45,118],[53,123]]){
    placed(ctx,x,y,1,()=>{path("M-4 3Q-6-1-2-3Q0-7 4-4Q8-4 8 0Q8 5 2 5Z",gold);line("M-1-1l3-2",cream,1)})
  }
  for(const [x,y,col] of [[72,103,red],[86,108,gold]]){
    placed(ctx,x,y,1,()=>{path("M2 9Q2 6 5 5L6 0H8L9 5Q13 7 13 10V23H1Z",col);rect(2,12,10,6,1,cream)})
  }
  path("M352 123L358 114L365 111L365 97Q365 93 370 93H388Q392 94 392 98V113L400 122V130H352Z",mint,ink,1.8)
  rect(369,97,18,12,2,ink);line("M373 103h9","#b7e0ac",2)
  rect(354,124,43,4,1,leaf)
  for(let i=0;i<5;i++){oval(363+i*5,119,1.8,1.2,cream,ink,.6);oval(362+i*5,122,1.7,1,cream,ink,.6)}
  path("M320 125L321 108L325 109L329 107L333 109L337 107L339 125Z","#e9bd81")
  line("M322 117l14 1",red,3)
}
let bg,foreground
const castSprites=new Map()
function guestImage(id,mood,chef=false){
  const key=id+"/"+mood+"/"+chef
  if(!castSprites.has(key))castSprites.set(key,surface(64,68,c=>character(c,id,mood,chef)))
  return castSprites.get(key)
}
// Between arrivals and expression changes, a kitchen tick only needs the DOM meters.
const painted=new WeakMap()
export function drawWindow(canvas,orders,selected,depart,phase,now=0,reduced=false){
  const prev=painted.get(canvas)
  if(!depart && prev && prev.orders===orders && prev.selected===selected && prev.phase===phase &&
    prev.reduced===reduced && prev.width===canvas.width && prev.height===canvas.height &&
    now>=prev.now && now<prev.next)return
  let next=Infinity
  for(const o of orders){
    if(!reduced && now<o.arrived+450)next=now
    const tense=o.expires-.26*(o.expires-o.arrived)
    if(now<=tense)next=Math.min(next,tense)
  }
  painted.set(canvas,{orders,selected,phase,reduced,width:canvas.width,height:canvas.height,now,next:depart?now:next})
  const ctx=canvas.getContext("2d");ctx.save()
  ctx.setTransform(canvas.width/432,0,0,canvas.height/155,0,0)
  bg??=surface(432,155,drawBackground);ctx.drawImage(bg,0,0,432,155)
  ctx.fillStyle=cream;ctx.textAlign="center";ctx.font="bold 13px Georgia, serif";ctx.fillText("FRY CLUB",56,58);ctx.textAlign="left"
  const cast=orders.length?orders.map(o=>({id:o.customer.art,mood:(o.expires-now)<.26*(o.expires-o.arrived)?"angry":"happy",active:o.id===selected,arrival:o.arrived})):
    [{id:depart?.art||"hen",mood:depart?.reason==="expired"||depart?.reason==="quality"?"angry":"happy",chef:!depart}]
  const positions=cast.length===1?[204]:cast.length===2?[185,261]:[155,222,285]
  cast.forEach((a,i)=>{
    const size=a.active||cast.length===1?1.22:.94
    const entering=!reduced && a.arrival!=null?Math.max(0,1-(now-a.arrival)/450)*28:0
    const leaving=!orders.length && depart?depart.travel*55:0
    ctx.drawImage(guestImage(a.id,a.mood,a.chef),positions[i]-32*size+entering+leaving,129-67*size,64*size,68*size)
  })
  if(orders.length && depart && depart.reason!=="closed"){
    ctx.drawImage(guestImage(depart.art,depart.reason==="served"?"happy":"angry"),303+depart.travel*57,78,48,51)
  }
  foreground??=surface(432,155,props);ctx.drawImage(foreground,0,0,432,155)
  if(phase==="ready" || phase==="open" && !orders.length || depart && !orders.length){
    pen(ctx).path("M246 47H269Q276 47 276 54V58Q276 65 268 65H249L241 69L242 63Q237 59 239 53Q239 47 246 47Z",cream)
    ctx.fillStyle=ink;ctx.textAlign="center";ctx.font="bold 10px sans-serif";ctx.fillText(depart?(depart.reason==="served"?"YES!":"…"):"HI!",257,59)
  }
  ctx.restore()
}
