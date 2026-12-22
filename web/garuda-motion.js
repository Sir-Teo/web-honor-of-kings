import {garudaActions} from './assets/garuda-actions.js'
import {actorFrames} from './assets/actor-frames.js'
import {movingCasts} from './assets/hero-transitions.js'

const {gold,blessing}=garudaActions
export const formationRadius=gold.radius/1000,blessingRadius=blessing.radius/1000
export const formationWarning=gold.warning/1000,formationStart=gold.contact/1000
export const formationInterval=.5,formationPulses=gold.duration/1000/formationInterval
export const formationEnd=formationStart+gold.duration/1000,formationFade=3.5
export const goldRecovery=gold.recovery/1000,blessingRecovery=blessing.active/1000
export const garudaDurations=[gold.clip/1000,blessing.clip/1000]

// 12.1.1.10 Animator states Spell3_ready, Spell3_loop and Spell3_end.
// Only the middle pose repeats. Burst follows the separate Spell3_4_1 exit.
export const readyTime=actorFrames[110].spell3_1/30,closeTime=actorFrames[110].spell3_3/30,volleyTime=5
const epsilon=1e-8
export const volleyCount=90,volleyRate=volleyCount/volleyTime,volleySpeed=48
export const volleyAngle=i=>((i*7)%15-7)*.014
// The outermost shot travels at a fixed angle to the aim line. At a
// given depth its perpendicular hit radius projects onto the lateral axis.
export const volleyRadius=1.2
const spread=Math.abs(volleyAngle(0))
const slope=Math.tan(spread),padding=volleyRadius/Math.cos(spread)
export const volleyWidth=depth=>depth*slope+padding
export const screensVolley=(depth,offset)=>depth*slope+Math.abs(offset)<=padding
// The first arrow is due as the channel opens. Keep the fractional part
// of each release time so a slow frame doesn't merge adjacent arrows.
export const volleyDue=age=>Math.min(volleyCount,Math.max(0,1+Math.floor(age*volleyRate+epsilon)))

// Both meshes are animated across the opening and closing. Swap near the
// narrowest spread of each pair, where the silhouette changes least.
export function openWings(name,elapsed){
  if(name==='Spell3_1')return elapsed+epsilon>=12/30
  if(name.startsWith('Spell3_3'))return elapsed+epsilon<15/30
  if(name.startsWith('Spell3_4'))return elapsed+epsilon<6/30
  return name==='Spell3_2'
}

export function volleyPose(u,action,t){
  if(!u.hp||u.recall||u.stun>t)return
  const moving=u.moving?1:0
  if(action==='Spell3_4')
    return {name:movingCasts[110].Spell3_4_1[moving],elapsed:Math.max(0,t-u.busy+.6),once:true}
  if(action!=='Run'&&action!=='Idle'&&action!=='Spell3_1')return
  const start=u.volley?.start
  if(start!=null&&t<u.volley.end){
    const age=Math.max(0,t-start)
    return age+epsilon<readyTime?{name:'Spell3_1',elapsed:age,once:true}:
      {name:'Spell3_2',elapsed:Math.max(0,age-readyTime)}
  }
  const end=u.wingFinish
  if(end!=null&&t+epsilon>=end&&t+epsilon<end+closeTime&&!(u.busy>end||u.stun>end))
    return {name:movingCasts[110].Spell3_end[moving],elapsed:Math.max(0,t-end),once:true}
}
