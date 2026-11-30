import {pen,ink,cream,mint,gold,steel} from "./ink.mjs"

// Fittings sit on the housing and rear corners. The tray, basket and pickup
// openings stay in the same place through all five workshop levels.
export const workshopStations=["board","fryer","bag","shaker","tap","bench","iceCreamMachine"]
const enamels=["","","#41877c","#b85f47","#466886","#d79b43"]
export function equipmentLevel(tool,profile){
  return tool?.unlocked ? 1+tool.rank+(profile.capacityUpgrades?.[tool.id]??0) : 1
}
export function fittings(ctx,id,level){
  if(level<2 || !workshopStations.includes(id))return
  const {path,line,rect,oval}=pen(ctx), enamel=enamels[level],metal=level===5?gold:steel
  const light=level===5?"#fff0ba":cream
  if(["board","shaker","bench","bag"].includes(id)){
    // Folded enamel apron and exposed corner fasteners on the low worktables.
    path("M7 52Q12 56 20 55H80L88 52V59Q86 63 80 63H15Q7 63 7 58Z",enamel)
    line("M14 57H81",light,1.5)
    for(const x of [14,80])oval(x,60,1,1,ink)
  }else if(id==="fryer"){
    path("M17 33H7V45H17V41H11V37H17Z",metal)
    rect(14,42,68,19,4,enamel,ink)
    rect(18,46,24,11,2,ink);line("M22 51h14",mint,2)
    for(const x of [59,72]){oval(x,51,4.5,4.5,light,ink);line(`M${x} 48v3`,ink,1.2)}
    path("M13 15H83L79 21H17Z",enamel)
  }else{
    const ice=id==="iceCreamMachine"
    path("M21 33H13V49H21V45H17V37H21Z",metal)
    rect(ice?22:19,ice?14:10,ice?50:57,ice?16:20,4,enamel,ink)
    if(ice){path("M31 24Q29 20 36 18Q33 22 40 23Q43 28 33 27Z",light,ink,1);oval(63,22,3,3,mint,ink,1)}
    else{oval(47,20,8,6,light,ink,1);line("M43 22q4-6 8-5",enamel,2)}
    rect(18,56,58,7,2,enamel,ink);line("M22 58h49",light,1)
  }
  if(level>=3){
    switch(id){
      case "board": // A second flour tin travels with the board.
        rect(4,24,12,18,2,"#e2cfaa",ink);rect(3,22,14,5,2,enamel,ink);line("M7 32h6",cream,2);break
      case "shaker": // Side-mounted wooden spice mill.
        path("M6 46Q4 42 8 37L8 29H16V38Q21 45 17 47Z","#c9996c");oval(12,27,6,5,enamel,ink);break
      case "bench": // Upright stack of wrapping sheets.
        path("M68 41L65 24L77 19L81 39Z",light);line("M70 26l6-3m-5 7 6-3","#9c7963");rect(67,38,16,7,2,enamel,ink);break
      case "bag": // Dispenser for the sealing tape.
        path("M63 49L65 38Q70 30 77 38L83 48Z",enamel);oval(71,39,5,5,light,ink);oval(71,39,2,2,ink);line("M77 46h5",cream,2);break
      case "fryer": // External analog oil thermometer.
        line("M81 46V30",ink,3);oval(81,27,7,7,light,ink);line("M81 27l3-3",enamel,2);break
      case "tap": // Transparent syrup reservoir and mounting bracket.
        rect(72,18,13,26,4,"#d7e8df",ink);rect(74,27,9,13,2,"#dc9658");rect(71,15,15,5,2,enamel,ink);line("M75 23v9",cream);break
      case "iceCreamMachine": // Glass hopper shows the vanilla mix.
        rect(29,2,37,12,5,"#d3e9de",ink);rect(31,7,33,6,2,cream);rect(27,12,41,4,1,enamel,ink);break
    }
  }
  if(level>=4){
    switch(id){
      case "board": // Wooden magnetic strip with a spare scraper.
        rect(32,17,32,6,2,enamel,ink);rect(41,13,4,8,1,"#b88e66",ink);path("M37 22H49L48 30H37Z",metal);break
      case "shaker":
        path("M45 19V8H79V23H75V13H49V19Z",enamel);line("M52 10h20",light);break
      case "bench":
        path("M10 40V18L17 7H61L66 14H20L15 19V41Z",enamel);line("M20 10h38",light,1.5);break
      case "bag":
        path("M13 48V18Q13 12 19 12H44V18H21V47Z",enamel);rect(32,17,10,5,1,metal,ink);break
      case "fryer":
        path("M8 15L19 4H76L88 15V20H8Z",enamel);line("M14 16h68",light,1.8)
        for(let x=24;x<73;x+=8)line(`M${x} 8l-3 5`,metal,2);break
      case "tap":
        path("M14 13L20 3H73L79 13L74 16H18Z",enamel);line("M20 12h53",light,2);break
      case "iceCreamMachine":
        rect(70,26,12,26,3,enamel,ink);for(const y of [31,36,41,46])line(`M73 ${y}h6`,light,1.6);break
    }
  }
  if(level===5){
    // A brass maker's crest is inset in the final model's front panel.
    const crest={board:[47,59],shaker:[47,59],bench:[47,59],bag:[47,59],fryer:[48,51],tap:[47,20],iceCreamMachine:[48,22]}[id]
    const [x,y]=crest
    path(`M${x-9} ${y-4}l5 2 4-4 4 4 5-2-2 9H${x-7}Z`,light,ink,1.2)
    line(`M${x-4} ${y+2}h8`,"#ac6c34",1.1)
  }
}
