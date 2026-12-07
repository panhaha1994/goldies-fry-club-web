// Measure the part of one real pointer segment inside a coverage patch. This
// gives the same coverage for a slow stream of samples or a single long move.
function distanceInPatch(x,y,dx,dy,length,left,top) {
  let enter=0,leave=1
  for(const [position,delta,min] of [[x,dx,left],[y,dy,top]]) {
    const max=min+0.45
    if(delta===0) {
      if(position<min || position>max)return 0
    } else {
      const a=(min-position)/delta,b=(max-position)/delta
      enter=Math.max(enter,Math.min(a,b))
      leave=Math.min(leave,Math.max(a,b))
    }
  }
  return Math.max(0,leave-enter)*length
}

export function spreadAcrossDish(cmd,order,emit,complete,boardBatch) {
  const seasoning=cmd.type==="SpreadSeasoning"
  const coating=seasoning?order.job?.seasoning:order.job?.coating
  if(!coating || order.itemIndex!==cmd.itemIndex || order.stepIndex!==cmd.stepIndex)
    return seasoning?"这份餐品已不在香料台，请重新取瓶。":"这份食材已不在粉盘中，请重新拿取。"
  if(seasoning && coating.requiredId && coating.selectedId!==coating.requiredId)
    return "请先选择小票要求的"+order.seasoningRequests[order.itemIndex].name+"。"
  const {fromX,fromY,x,y}=cmd
  if(![fromX,fromY,x,y].every(n=>Number.isFinite(n) && n>=0 && n<=1))
    return seasoning?"请在香料台的食材上方拖动香料瓶。":"请在备料台的粉盘内拖动。"
  const dx=x-fromX,dy=y-fromY,length=Math.hypot(dx,dy)
  if(!length)return
  const distances=[0,1,2,3].map(i=>distanceInPatch(fromX,fromY,dx,dy,length,(i%2)*0.55,Math.floor(i/2)*0.55))
  for(const work of boardBatch??[order]){
    const layer=seasoning?work.job?.seasoning:work.job?.coating
    if(!layer)continue
    const previous=layer.mask
    for(let i=0;i<4;i++) {
      if(layer.mask & (1<<i))continue
      layer.distance[i]+=distances[i]
      if(layer.distance[i]+1e-9>=layer.required)layer.mask|=1<<i
    }
    if(layer.mask===15)complete(work)
    else if(layer.mask!==previous)emit("OrderUpdated",{orderId:work.id})
  }
}

export function coatingProgress(coating) {
  return coating.distance.reduce((sum,d)=>sum+Math.min(1,d/coating.required),0)/4
}
