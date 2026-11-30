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
