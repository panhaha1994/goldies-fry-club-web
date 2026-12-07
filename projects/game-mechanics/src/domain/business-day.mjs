const extraVisitors=5
const pressureDays=12
const visitorStepDays=6

// Five introductory days, then remove 0.25 percentage points of the
// patience window per day until visitor volume reaches its plateau.
export function perfectDeadline(day,arrived,expires){
  const days=Math.min(60,Math.max(0,day-5))
  return expires-Math.round((expires-arrived)*days/400)
}

// A custom level can override the authored visitor count independently of the standard curve.
function previousQuota(level,scale) {
  return level.previousVisitors!==undefined && Math.round(level.previousVisitors*scale)===level.visitors
    ? level.previousVisitors : level.visitors
}

export function previousShiftVisitors(config,day){
  const last=config.levels[config.levels.length-1]
  if(day<=last.day)return previousQuota(config.levels[day-1],config.orderScale)
  const extra=day-last.day
  return previousQuota(last,config.orderScale)+Math.round(extraVisitors*extra/(extra+pressureDays))
}

// The first scaled release stored this quota in v6 saves. Finish those shifts as started.
export function previousScaledVisitors(config,day){
  const last=config.levels[config.levels.length-1]
  if(day<=last.day)return config.levels[day-1].visitors
  const reference=previousShiftVisitors(config,day)
  const scale=config.orderScale
  if(!scale || previousQuota(last,scale)===last.visitors)return reference
  // round(5 * extra / (extra + 12)) first equals 5 when extra reaches 108.
  const oldPeakDay=last.day+(2*extraVisitors-1)*pressureDays
  if(day<=oldPeakDay)return Math.round(reference*scale)
  const newPeakDay=Math.ceil(oldPeakDay/scale)
  if(day>=newPeakDay)return reference
  const reducedPeak=Math.round(reference*scale)
  return reducedPeak+Math.floor((reference-reducedPeak)*(day-oldPeakDay)/(newPeakDay-oldPeakDay))
}

function dailyVisitors(config,day,last){
  const scale=config.orderScale
  const baseline=previousQuota(last,scale)
  if(!scale || baseline===last.visitors)return previousShiftVisitors(config,day)
  const stepStart=last.day+pressureDays
  if(day<=stepStart)return Math.round(previousShiftVisitors(config,day)*scale)
  const startCount=Math.round(previousShiftVisitors(config,stepStart)*scale)
  return Math.min(baseline+extraVisitors,startCount+Math.floor((day-stepStart)/visitorStepDays))
}

export function businessDay(config,day) {
  const authored=config.levels[day-1]
  if(authored) return {level:authored,difficulty:config.difficulty[authored.difficulty]}
  const last=config.levels[config.levels.length-1], base=config.difficulty[last.difficulty]
  const extra=day-last.day, pressure=extra/(extra+pressureDays), id="day-"+day
  const endless=day>=(config.endlessFromDay??Infinity)
  const visitors=dailyVisitors(config,day,last)
  const level={...last,id,day,cleared:day-1,endless,name:endless?"无尽经营":"街坊日常营业",difficulty:id,
    duration:last.duration+Math.round(55000*pressure),visitors,targetOrders:visitors,targetRevenue:0,
    reward:0}
  const difficulty={...base,interval:base.interval*(1-0.2*pressure),patience:base.patience*(1-0.1*pressure),
    comboChance:base.comboChance+(1-base.comboChance)*0.25*pressure,
    specialChance:base.specialChance+(1-base.specialChance)*0.25*pressure}
  return {level,difficulty}
}
