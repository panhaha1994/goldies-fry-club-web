export function rackOwners(work,capacity) {
  const slots=Array(capacity).fill(null)
  for(const row of work)if(Number.isInteger(row.rackSlot))slots[row.rackSlot]=row
  return slots
}

export function rackSnapshot(work,capacity,c,now) {
  return rackOwners(work,capacity).map((row,index)=>{
    if(!row)return {index,workId:null,menuId:null,name:"",art:null,state:"empty",progress:0,start:null,end:null}
    const menuId=row.items[row.itemIndex],dish=c.menu.find(m=>m.id===menuId)
    const job=row.job
    const progress=job?Math.max(0,Math.min(1,(now-job.start)/(job.end-job.start))):1
    return {index,workId:row.id,menuId,name:dish.name,art:dish.art,state:job?"draining":"ready",
      progress,start:job?.start??null,end:job?.end??null}
  })
}

export function restoreRackSlots(work,capacity,moveFor) {
  const occupied=new Set(),draining=[],ready=[]
  for(const row of work){
    const onRack=row.job?.toolId==="rack" || moveFor(row)?.from==="rack"
    const index=row.rackSlot
    if(!onRack){
      if(index!==undefined)throw Error("沥油格位存档与餐品工序不符。")
    }else if(index===undefined || index===null){
      if(row.job)draining.push(row)
      else ready.push(row)
    }else{
      if(!Number.isInteger(index) || index<0 || index>=capacity || occupied.has(index))throw Error("沥油格位存档无效。")
      occupied.add(index)
    }
  }
  // Earlier saves released a rack position as soon as draining finished. Preserve
  // those extra finished portions and put them on the rack as positions open up.
  let next=0,waiting=false
  for(const row of [...draining,...ready]){
    while(occupied.has(next))next++
    if(next<capacity)row.rackSlot=next++
    else if(row.job && row.rackSlot!==null)throw Error("正在沥油的餐品超过架位容量。")
    else {row.rackSlot=null;waiting=true}
  }
  return waiting
}

export function fillWaitingRackSlots(work,capacity,emit) {
  const slots=rackOwners(work,capacity)
  for(const row of work){
    if(row.rackSlot!==null)continue
    const index=slots.indexOf(null)
    if(index<0)return true
    row.rackSlot=index
    slots[index]=row
    emit("ToolStateChanged",{toolId:"rack"})
    emit("OrderUpdated",{orderId:row.id})
  }
  return false
}
