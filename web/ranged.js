import {swingRelease} from './attack-motion.js'
// Release frame, final sample, forward offset, lateral offset and height.
// Estimated from hand bones and weapon extension in the APK battle rigs,
// including the field's 1.25 scale. The two bow stances share a draw time.
export const launches={
  110:[[7,42,1.12,-.21,2.05],[5,38,.94,.24,2.21],[7,44,.57,0,2.03]],
  142:[[8,37,.65,-.02,1.43],[10,37,.77,-.08,1.27],[8,37,.85,.21,1.23]],
  169:[[6,35,.83,-.07,2.26],[6,35,1,.01,2.16]],
  174:[[4,43,.88,.11,2.05],[4,43,.69,.03,1.7],[4,43,.8,-.19,1.84],[4,47,1.1,.44,2.02]],
  106:[[9,39,1.22,-.09,1.26],[9,39,.85,-.78,1.35],[6,39,1.07,.03,1.78]],
  109:[[9,49,.86,.13,1.55],[10,49,.89,-.14,1.46],[10,49,.58,-.25,2.41]],
  152:[[4,39,1.2,-.29,1.6],[10,39,.9,-.39,1.75],[7,39,.8,.25,1.78],[7,48,.46,-.53,1.35]],
  112:[[5,26,1.3,-.15,.96],[5,26,1.3,.03,.98]],
  184:[[10,45,.78,-.64,2.22],[11,45,.57,-.08,2.13],[9,45,1.09,-.42,2.14],[10,23,.5,.21,1.68]],
  118:[[8,31,.95,-.29,1.21],[9,31,.94,.01,1.73],[6,31,.61,.02,1.62],[8,31,1.87,.12,.84]]
}

// Consort Yu extends both hands in Atk4. The second bolt leaves her right hand.
export const rightBolt=[4,47,1.18,-.2,1.85]
export function rangedShot(shot,delay=0){
  const {u}=shot
  const origin=shot.dryad?rightBolt:launches[u.hero.id][Number(u.action.at(-1))-1]
  const [frame,last]=origin
  shot.sourceLife=u.life
  shot.launch={origin,at:u.attackAt+(u.busy-u.attackAt)*frame/last+delay}
  swingRelease(u,shot.launch.at)
  return shot
}

// Only the fraction of the current simulation step after release counts
// towards travel. Once released, the shot is independent of its caster.
export function releaseRanged(shot,t,dt){
  const {u,v,launch}=shot
  if(!u.hp||u.life!==shot.sourceLife||u.stun>t||!v.hp||v.life!==shot.life){
    shot.done=true
    return 0
  }
  if(t<launch.at)return 0
  const [,,forward,side,height]=launch.origin
  const dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy)
  const k=Math.min(1,d/(forward+.25))/(d||1)
  shot.x=u.x+(dx*forward+dy*side)*k
  shot.y=u.y+(dy*forward-dx*side)*k
  shot.height=height
  shot.distance=Math.hypot(v.x-shot.x,v.y-shot.y)
  shot.launch=null
  return Math.min(dt,t-launch.at)
}

export function rangedHeight(shot){
  if(!shot.distance)return 1.4
  const {v,x,y}=shot
  const end=v.kind==='minion'?.7:1.25
  return end+(shot.height-end)*Math.min(1,Math.hypot(v.x-x,v.y-y)/shot.distance)
}
