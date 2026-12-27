import {shape} from './aim.js'
import {advanceBlade,brandShot} from './kaizer.js'
import {armorDuration,returnSpeed} from './kaizer-motion.js'
import {skillCooldown} from './skill-cooldown.js'
import {skillDelay} from './skill-buffer.js'
import {projectileStride} from './stride.js'
import {travel} from './nav.js'
import {enemyDistance} from './targeting.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {dist,restorePreview,shieldTotal} from './kits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {advanceTime,impactTime,impactCountdown,tickRate} from './match-clock.js'

const dt=1/tickRate

// The return can start in the middle of a tick. Once it is in flight,
// update the catch estimate from the blade's actual position.
export function brandReturn(g){
  const {player:u,time:t}=g,b=u.blade
  if(!b||b.target!==u||!u.hp||g.replay||g.botPlayer||g.winner!=null||g.input.preview)return
  const wait=dist(b,u)/returnSpeed
  if(t+wait>b.expires+1e-8)return 'Out of reach'
  return 'Catch · '+impactCountdown(impactTime(t,wait),t)
}

// Run the live travel, interception, bounce and return code on copies.
// A blade visits each target at most once. Only unvisited runners can
// influence a later choice, so we need no movement model after a hit.
export function brandAim(g,hidden){
  const {player:u,input:i,time:t}=g,v=i.preview
  if(u.hero.id!==193||!v||i.shape!==shape(u.hero,0)||i.cancel||i.castError||
     !u.hp||g.replay||g.botPlayer||g.winner!=null||u.teleport||u.moonUntil>t||
     !u.ranks[0]||u.mana<u.hero.cost[0]||u.cd[0]>t)return
  const delay=skillDelay(g,0)
  if(delay&&(!delay.queue||!delay.ticks))return
  const wait=delay?.ticks??0,start=advanceTime(t,wait*dt)
  const origin=u.tempestDash&&!(u.stun>t+dt)?u.tempestDash.to:u
  const caster=Object.assign(Object.create(u),{x:origin.x,y:origin.y,cd:[start+skillCooldown(u,0,start)]})
  if(u.summoning>t&&u.summoning<=start)caster.armorUntil=u.summoning+armorDuration
  const path=[],units=[],moving=[]
  for(const target of g.units){
    if(!target.hp||target.team===u.team||target.kind==='tower'||target.kind==='base'||
       target.retired||hidden.has(target))continue
    const b=Object.assign(Object.create(target),{target,x:target.x,y:target.y})
    units.push(b)
    const track=g.settings.leadAim&&projectileStride(g,u,target)
    if(track)moving.push({b,v:{x:track.dx,y:track.dy},step:track.speed*dt})
  }
  const frame={units,enemies(source,r,p){
    return units.filter(b=>enemyDistance(source,b,p,r,this.time)>=0)
  }}
  let caught
  const shot=caster.blade=brandShot(caster,start,v,caster.cd[0]-start,null,scene=>{caught=scene.time})
  function land({time:at},blade,b){
    const target=b.target
    const hit={target,p:{x:b.x,y:b.y},step:path.length+1,at}
    path.push(hit)
    if(target.immune>at||target.invulnerable>at){hit.blocked='Immune';return false}
    const damage={u,at,power:blade.damage,spell:true,slot:0,attackPoint:caster}
    const [event]=target.hero?projectSequence(g,target,[damage]):farmHits(g,target,[damage])
    if(event?.blocked){hit.blocked=event.blocked;return false}
    if(target.teleportGuards||g.practice?.guard.has(target)){hit.protection='Immune';return true}
    if(event){
      hit.remaining=event.hp
      hit.absorbed=Math.min(shieldTotal(target,t),Math.max(0,event.damage-event.hpLoss))
      hit.hpLoss=event.hpLoss
      if(!event.hp){
        if(curtainReady(target,at)){hit.protection='Destiny';hit.remaining=1}
        else hit.protection=sanctuaryReady(target,at)?'Revive':'KO'
      }
    }
    return true
  }
  // Stop extrapolating a runner after nine map units. A fast runner
  // cannot make the preview chase indefinitely.
  for(let n=1;caster.blade;n++){
    frame.time=advanceTime(t,n*dt)
    if(n>wait)advanceBlade(frame,caster,dt,land)
    for(const {b,v,step} of moving)if(!shot.seen.has(b)&&n*step<=9)travel(b,v,step)
  }
  const count=shot.seen.size
  const blocked=path.at(-1)?.blocked
  let hint=blocked?blocked+' · No catch':'No visible hit'
  let healing=0
  if(caught){
    healing=restorePreview(u,shot.heal,caught)
    hint=count+(count===1?' hit':' hits')+' · Catch in '+impactCountdown(caught,t)
    if(healing)hint+=' · +'+healing+' HP'
  }
  const refund=caught&&!g.practice?.unlimited?.has(u)?shot.refund:0
  const description=hint+(refund?' · '+refund.toFixed(1)+'s cooldown refund':'')
  return {path,origin,box:shot.box,caught,healing,refund,hint,description}
}
