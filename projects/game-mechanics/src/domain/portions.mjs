// Each portion keeps its place in the customer's original list, including duplicates.
const progressKeys=["stepIndex","job","hold","restingTool","rackSlot","selectedMenu","selectedTool","started","quality"]
function progress(row){
  return Object.fromEntries(progressKeys.filter(key=>row[key]!==undefined).map(key=>[key,row[key]]))
}
export function preparePortions(order,saved){
  if(order.items.length<2)return
  const empty={stepIndex:0,job:null,hold:null,selectedMenu:null,selectedTool:null,started:null,quality:order.quality}
  order.portions=order.items.map((_,i)=>{
    const row=saved?.[i]??(i===order.itemIndex?order:empty)
    return {...progress(row),packed:saved?row.packed:i<order.itemIndex,
      id:i===0?order.id:order.id+"~"+i,ticketId:order.id,itemIndex:i,
      number:order.number,items:order.items,seasoningRequests:order.seasoningRequests,arrived:order.arrived,expires:order.expires,
      perfectExpires:order.perfectExpires,perfectEquipmentBlocked:order.perfectEquipmentBlocked}
  })
  // The ticket itself represents the sealed bag once all portions are packed.
  Object.assign(order,empty,{started:order.started,itemIndex:order.items.length,restingTool:null})
  delete order.rackSlot
}
export function saveTicket(order){
  if(!order.portions)return order
  return {...order,portions:order.portions.map(p=>({...progress(p),packed:p.packed}))}
}
export function remainingWork(order){
  return order.portions?order.portions.filter(p=>!p.packed):[order]
}
export function currentWork(order){
  return order.portions?.find(p=>!p.packed)??order
}
