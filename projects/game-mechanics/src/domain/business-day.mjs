// Later days approach a fixed workload; extra time and visitors leave room for missed orders.
export function businessDay(config,day) {
  const authored=config.levels[day-1]
  if(authored) return {level:authored,difficulty:config.difficulty[authored.difficulty]}
  const last=config.levels[config.levels.length-1], base=config.difficulty[last.difficulty]
  const extra=day-last.day, pressure=extra/(extra+12), id="day-"+day
  const level={...last,id,day,cleared:day-1,name:day>config.finale?.day?"无尽经营":"街坊日常营业",difficulty:id,
    duration:last.duration+Math.round(55000*pressure),visitors:last.visitors+Math.round(5*pressure),
    targetOrders:last.targetOrders+Math.round(2*pressure),targetRevenue:last.targetRevenue+Math.round(20*pressure),
    reward:last.reward+Math.round(25*pressure)}
  if(day===config.finale?.day)Object.assign(level,config.finale)
  const difficulty={...base,interval:base.interval*(1-0.2*pressure),patience:base.patience*(1-0.1*pressure),
    comboChance:base.comboChance+(1-base.comboChance)*0.25*pressure,
    specialChance:base.specialChance+(1-base.specialChance)*0.25*pressure}
  return {level,difficulty}
}
