import {heroSkillStats} from './assets/hero-skill-stats.js'
import {rangedActions} from './assets/ranged-actions.js'
import {zhaojunActions} from './assets/zhaojun-actions.js'

export const icicleReach=heroSkillStats.attacks[152].replacementReach/1000
export const icicleWindow=rangedActions.timings[152].window/1000
export const iceShots=(u,t)=>u.icicleUntil&&t+1e-8>=u.icicleUntil?0:u.hits||0

const {ice,prison,winter,burst}=zhaojunActions
const spells=[ice,prison,winter]
export const iceRadius=spells.map(s=>s.radius/1000)
export const iceRelease=spells.map(s=>s.release/1000)
export const iceContact=spells.map(s=>(s.release+s.delay)/1000)
export const iceRecovery=spells.map(s=>s.recovery/1000)
export const iceDuration=spells.map(s=>s.clip/1000)
export const iceSight=ice.outerRadius/1000,iceBurstRadius=burst.radius/1000
export const prisonWarning=prison.delay/1000
export const winterDelay=winter.delay/1000,winterDuration=(winter.delay+winter.active)/1000
export const winterScan=winter.scan/1000
export const winterInterval=winter.interval/1000,winterPulses=winter.active/winter.interval
export const winterSchedule={radius:iceRadius[2],first:winterDelay,scan:winterScan,interval:winterInterval,count:winterPulses}

// Spell3 is a long channel clip. Its ordinary action plays only the
// opening second at 1x. The snowstorm continues independently.
export function icePose(slot,age,clip){
  return slot===2?age:age*(clip.rows.length-1)/clip.rate/iceDuration[slot]
}
