// Paint on a deliberately small integer grid. Larger displays use nearest-neighbour scaling.
export function brush(ctx) {
  const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  function p(points,c) {
    // Scan conversion gives diagonal edges the same square pixels as straight edges.
    const ys=points.map(a=>a[1]),first=Math.min(...ys),last=Math.max(...ys)
    for(let y=first;y<last;y++){
      const xs=[]
      for(let i=0;i<points.length;i++){
        const a=points[i],b=points[(i+1)%points.length],cy=y+.5
        if((a[1]<=cy && b[1]>cy)||(b[1]<=cy && a[1]>cy)) xs.push(a[0]+(cy-a[1])*(b[0]-a[0])/(b[1]-a[1]))
      }
      xs.sort((a,b)=>a-b)
      for(let i=0;i<xs.length;i+=2) r(Math.round(xs[i]),y,Math.round(xs[i+1])-Math.round(xs[i]),1,c)
    }
  }
  const box=(x,y,w,h,fill,edge="#48372e")=>{r(x+2,y,w-4,h,edge);r(x,y+2,w,h-4,edge);r(x+2,y+2,w-4,h-4,fill)}
  return {r,p,box}
}
export function surface(w,h,fn){
 const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h
 const ctx=canvas.getContext("2d");ctx.imageSmoothingEnabled=false;fn(ctx)
 return canvas
}
