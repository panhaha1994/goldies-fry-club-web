// Every icon has a coloured enamel silhouette, a dark contour and a cut-in detail.
export const pictograms={
 shop:["M3 10L5 4H19L21 10V12Q19 15 16 12Q14 15 12 12Q9 15 7 12Q4 15 3 12Z","M5 14v6h14v-6M9 20v-6h5v6","#e78a70"],
 menu:["M2.5 5Q7 3 12 6Q17 3 21.5 5V19Q17 17 12 20Q7 17 2.5 19Z","M12 6v14M5 9q2-1 4 0m6 0q2-1 4-1","#ffdb8c"],
 tool:["M15 3Q8 2 8 10L3 16Q1 19 4 21Q6 22 8 19L14 13Q22 13 21 6L17 9L14 7Z","M5 18l1-1","#a4d8ce"],
 sound:["M3 9H7L13 4V20L7 15H3Z","M16 8q4 4 0 8m3-11q6 7 0 14","#f2b771"],
 mute:["M3 9H7L13 4V20L7 15H3Z","M16 9l5 6m0-6-5 6","#c6bcae"],
 help:["M12 2a10 10 0 1 1-.01 0Z","M9 8q1-3 4-2q5 2 1 6q-2 1-2 3m0 2v.4","#a9d7ce"],
 clock:["M12 2a10 10 0 1 1-.01 0Z","M12 6v6l4 2","#ffda91"],
 coin:["M12 2a10 10 0 1 1-.01 0Z","M15 8h-5v8h5m-7-4h6","#f7bf56"],
 ticket:["M3 5H21V9Q16 12 21 15V19H3V15Q8 12 3 9Z","M14 7v2m0 2v2m0 2v2","#ffe8bc"],
 target:["M12 2a10 10 0 1 1-.01 0Z","M12 7a5 5 0 1 1-.01 0ZM12 11v2","#efac99"],
 bell:["M4 16Q4 9 10 7Q10 4 12 4Q14 4 14 7Q20 9 20 16Z","M3 19h18M8 12q1-2 3-2","#f4bc63"],
 chef:["M6 14Q0 12 3 7Q5 4 9 6Q12 0 16 5Q24 4 21 11Q21 13 18 14V20H6Z","M7 16h10","#fff0cd"],
 lock:["M5 10H19V21H5Z","M8 10V7q0-4 4-4t4 4v3m-4 4v3","#d7c2ab"],
 play:["M7 3L21 12L7 21Z","","#a4d8ce"],
 pause:["M5 4H10V20H5ZM14 4H19V20H14Z","","#ffdf92"],
 up:["M3 17L10 10L14 14L21 5V13H18V11L14 18L10 14L5 20Z","M16 5h5","#9bd1bd"],
 arrow:["M3 10H14L11 6L14 4L22 12L14 20L11 18L15 14H3Z","","#ffdd98"],
 star:["M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z","","#ffc651"],
 close:["M5 8L8 5L12 9L16 5L19 8L15 12L19 16L16 19L12 15L8 19L5 16L9 12Z","","#ebb49d"],
 stock:["M3 8L5 4H19L21 8V19H3Z","M3 9h18M9 13h6","#a4d8ce"],
 reset:["M3 10L3 4L6 6Q14-1 20 7Q25 15 18 20Q12 24 6 18L9 15Q13 19 16 16Q20 12 17 9Q14 5 9 8L11 10Z","","#efac99"]
}
export function drawIcon(ctx,id){
  const [outer,inner,color]=pictograms[id]
  ctx.lineJoin="round";ctx.lineCap="round";ctx.strokeStyle="#373348";ctx.lineWidth=1.65
  const path=new Path2D(outer);ctx.fillStyle=color;ctx.fill(path);ctx.stroke(path)
  if(inner)ctx.stroke(new Path2D(inner))
}

// Both the vector sheet and the mobile atlas use the same looping contours.
export const burnFrames=Array.from({length:16},(_,index)=>{
 const phase=index*Math.PI/8
 const wave=(rate,offset=0)=>Math.sin(phase*rate+offset)
 const pt=(x,y)=>Number(x.toFixed(2))+' '+Number(y.toFixed(2))
 const tip=pt(12+3.2*wave(1),3.4+1.8*wave(2,.4))
 const notch=pt(8+1.3*wave(1,.8),12+1.5*wave(1,1.4))
 const side=pt(19.4+1.1*wave(2),8+2.5*wave(1,1.7))
 const left=pt(5.2+wave(2,.8),9+2*wave(1,3))
 const outer='M12 23 C5.5 23.5 1.8 20 2.7 15.7 Q3.1 13.5 '+left+
  ' Q5.1 12.8 '+notch+' C9.6 10.1 13.8 7.5 '+tip+
  ' Q18.6 7.3 15.6 13 Q18.4 12 '+side+' C19.1 13 23.3 15.1 20.7 19.4 Q18.4 23.2 12 23Z'
 const orange='M12 22 C6.5 22.5 3.7 19.3 5.3 15 Q6.4 17.2 7.9 16.8 Q9.9 15.7 '+
  pt(8.9+wave(1,1.1),12.8+1.3*wave(2))+' Q13.9 12.2 '+pt(13.4+1.9*wave(1),7.6+1.6*wave(2,.2))+
  ' Q17.3 12.1 14.4 16 Q17.3 15.9 '+pt(18.4+.6*wave(2),12.5+1.2*wave(1,1.7))+' Q21.3 21.1 12 22Z'
 const core='M11.8 21.7 Q7.9 21.1 8.6 17.8 Q10.7 19 11.3 17.2 Q12.4 15.8 '+
  pt(11.7+1.4*wave(2,.9),13.1+1.6*wave(1,2.6))+' Q15.9 15.8 14.6 18.3 Q16.1 18.1 16.7 16.7 Q17.6 21.5 11.8 21.7Z'
 const age=index/16, radius=1.15*Math.sin(Math.PI*age)
 const x=5.4+1.6*wave(1,.2), y=10.6-age*9.5
 const spark='M'+pt(x,y-radius*1.5)+' Q'+pt(x+radius*1.5,y)+' '+pt(x,y+radius*1.5)+' Q'+pt(x-radius*1.5,y)+' '+pt(x,y-radius*1.5)+'Z'
 return [[outer,'#823c2a'],[orange,'#ff8935'],[core,'#ffe491'],[spark,'#ffac45']]
})
