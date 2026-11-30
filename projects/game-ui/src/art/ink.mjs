// Shared vector drawing primitives. Coordinates are logical kitchen units.
export const ink="#373348", cream="#fff5d7", gold="#f9af31", toast="#bd632f",
  leaf="#387d77", mint="#a4ded0", steel="#a5c7c6", red="#cd4f41", pink="#f8ae99"
const outlines=new Map()
function cachedPath(d){
  if(!outlines.has(d))outlines.set(d,new Path2D(d))
  return outlines.get(d)
}
export function pen(ctx){
  function paint(path,fill,stroke,width){
    if(fill){ctx.fillStyle=fill;ctx.fill(path)}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineCap="round";ctx.lineJoin="round";ctx.stroke(path)}
  }
  const path=(d,fill,stroke=ink,width=1.65)=>paint(cachedPath(d),fill,stroke,width)
  const line=(d,color=ink,width=1.3)=>path(d,null,color,width)
  const oval=(x,y,rx,ry,color,stroke=null,width=1.5)=>{
    const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,Math.PI*2);paint(p,color,stroke,width)
  }
  function rect(x,y,w,h,r,color,stroke=null,width=1.5){
    const d=`M${x+r} ${y}h${w-2*r}q${r} 0 ${r} ${r}v${h-2*r}q0 ${r} -${r} ${r}h-${w-2*r}q-${r} 0 -${r} -${r}v-${h-2*r}q0 -${r} ${r} -${r}Z`
    path(d,color,stroke,width)
  }
  return {path,line,oval,rect}
}
export function placed(ctx,x,y,scale,draw,rotation=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(scale,scale);draw(ctx);ctx.restore()
}
export function surface(w,h,draw,scale=3){
  const canvas=document.createElement("canvas")
  canvas.width=w*scale;canvas.height=h*scale
  const ctx=canvas.getContext("2d");ctx.scale(scale,scale);draw(ctx)
  return canvas
}
