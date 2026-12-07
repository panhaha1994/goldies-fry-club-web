// A portion owns its basket from immersion until pickup, including the ready interval.
function basket(work) {
  if(work.job?.toolId==="fryer")return work.job
  if(work.hold?.toolId==="fryer")return work.hold
  return null
}

export function fryerOwners(work,capacity) {
  const owners=Array(capacity).fill(null)
  for(const row of work){
    const active=basket(row)
    if(active)owners[active.fryerSlot]=row
  }
  return owners
}

export function restoreFryerSlots(work,capacity) {
  const used=new Set(), legacy=[]
  for(const row of work){
    const active=basket(row)
    if(!active)continue
    const index=active.fryerSlot
    if(index===undefined){legacy.push(active);continue}
    if(!Number.isInteger(index) || index<0 || index>=capacity || used.has(index))throw Error("炸锅格位存档无效。")
    used.add(index)
  }
  let index=0
  for(const active of legacy){
    while(used.has(index))index++
    if(index>=capacity)throw Error("炸锅格位超过容量。")
    active.fryerSlot=index++
  }
}

export function fryerSnapshot(work,capacity,c,now) {
  return fryerOwners(work,capacity).map((row,index)=>{
    if(!row)return {index,workId:null,menuId:null,name:"",art:null,state:"empty",start:null,end:null,progress:0}
    const menuId=row.items[row.itemIndex], dish=c.menu.find(m=>m.id===menuId)
    const ready=row.hold?.toolId==="fryer"
    const start=ready?(row.hold.cookStart??null):row.job.start
    const end=ready?row.hold.since:row.job.end
    const progress=ready?1:end>start?Math.max(0,Math.min(1,(now-start)/(end-start))):0
    return {index,workId:row.id,menuId,name:dish.name,art:dish.art,state:ready?"ready":"frying",start,end,progress}
  })
}
