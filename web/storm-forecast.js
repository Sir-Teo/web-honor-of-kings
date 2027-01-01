import {shadowRadius,shadowBreakAt} from './gao.js'
import {inSight,brush} from './vision.js'
import {inSpringRange} from './fountain.js'
import {marchPreview} from './march-preview.js'
import {steering} from './ground-steering.js'
import {landing,takeoffTick} from './lu-bu.js'
import {awakened,boltInterval,boltRange,stormDamage} from './awakening.js'
import {advanceTime,tickRate} from './match-clock.js'
import {pulseRoute} from './river-motion.js'
import {walkPending} from './stride.js'
import {enemyDistance} from './targeting.js'
import {dist} from './kits.js'

// Storm checks after released attacks but before the owner's walk. The
// cooldown starts on the first occupied scan, even against a guard.
export function stormForecast(g,u,limit,zones){
  if(!Number.isFinite(limit)||!u.hp||u.retired||!awakened(u,g.time)||u.stormBolt>g.time+limit/tickRate+1e-8)return
  const first=walkPending(g,u)?0:1
  const route=pulseRoute(g,u)
  const frames=[]
  let radius=boltRange,due=u.stormBolt
  for(let i=first;i<=limit;i++){
    const at=advanceTime(g.time,i/tickRate)
    if(!awakened(u,at)||route.returned(at))break
    if(at+1e-8<due)continue
    const p=i?route.targetAt(at):u
    if(!p)continue
    frames[i]={x:p.x,y:p.y}
    if(zones)radius=Math.max(radius,boltRange+dist(u,p))
  }
  if(!frames.length)return
  zones?.push({center:u,radius})
  return {u,frames,last:advanceTime(g.time,(frames.length-1)/tickRate),scan(i,at,units,visit,point){
    const center=frames[i]
    if(!center||at+1e-8<due)return
    for(const e of units){
      const p=point?point(e,at):e
      if(!p||enemyDistance(u,e,center,boltRange,at,p)<0)continue
      due=advanceTime(at,boltInterval)
      visit(e,center,p)
    }
  }}
}

// The caster's eight-unit circle is inside hero sight. Check concealment
// at the projected position without consulting hidden enemies or scouts.
function seenByStorm(g,viewer,u,center,e,p,at,afterTurn){
  if(!e.hero||e.revealed>at)return true
  let hidden=e.hiddenUntil>at
  if(e.hero.id===153){
    // Shadow fades in and proximity reveals on Gao's turn. Use only
    // the visible caster to predict whether detection will continue.
    const turn=afterTurn?at:advanceTime(at,-1/tickRate)
    if(e.fade&&e.fade<=turn+1e-8)hidden=true
    if(hidden&&shadowBreakAt(e)<=turn+1e-8&&
       dist(u,e)<=shadowRadius&&enemyDistance(e,u,p,shadowRadius,turn,center)>=0)hidden=false
  }
  hidden||=e.traceUntil>at
  const patch=brush(p)
  if(!hidden&&(!patch||e.exposed>at||brush(center)===patch))return true
  if(inSpringRange(p,u.team)||g.defenses.some(d=>d.team===u.team&&d.hp&&dist(d,p)<=d.range))return true
  if(hidden)return false
  if(u.team===viewer&&g.scouts.some(s=>s.team===viewer&&s.until>at&&dist(s,p)<=s.range))return true
  return g.heroes.some(h=>h!==u&&h.team===u.team&&h.hp&&!g.concealed(h,viewer)&&brush(h)===patch)
}

// Only a walk that has already run in Match.tick can carry a victim
// across the boundary. Move a held direction or Nimbus forward one
// sample in that case. Dashes have their own earlier movement pass.
function victimRoute(g,u,h){
  const route=pulseRoute(g,h)
  const afterTurn=g.units.indexOf(h)<g.units.indexOf(u)
  const walking=afterTurn&&(h.nimbus||steering(g,h))
  return {afterTurn,point(at){
    const next=advanceTime(at,1/tickRate)
    if(route.returned(afterTurn?next:at))return
    return route.targetAt(walking?next:at)
  }}
}

// Stop on the first occupied scan, even if the desired target was
// absent. A minion can spend a ready bolt before a hero enters range.
export function firstStorm(g,storm,ticks,viewer,match,skip){
  const {u,frames}=storm
  const moving=[],units=[],routes=new Map()
  for(const e of g.units){
    if(e===skip||!e.hp||e.team===u.team||e.retired||e.returning||!(e.hero||e.kind==='minion'||e.buff)||g.concealed(e,viewer))continue
    units.push(e)
    if(e.hero)routes.set(e,victimRoute(g,u,e))
    else if(e.kind==='minion'&&e.lane!=null&&(e.speed||e.squad||e.flight))moving.push(e)
  }
  const pending=g.laneCount>=0
  const march=moving.length&&(ticks>1||pending)?marchPreview(g,moving,viewer,ticks):null
  for(let i=walkPending(g,u)?0:1;i<=ticks&&i<frames.length;i++){
    if(i>1||i&&pending)march?.step(i-1)
    const center=frames[i]
    if(!center)continue
    const at=advanceTime(g.time,i/tickRate)
    let spent=false
    for(const e of units){
      const route=routes.get(e)
      const p=route?route.point(at):march?.copies.get(e)??e
      if(!p||enemyDistance(u,e,center,boltRange,at,p)<0||!seenByStorm(g,viewer,u,center,e,p,at,route?.afterTurn))continue
      if(!match||match(e,center,p,at))return at
      spent=true
    }
    if(spent)return
  }
}

export function stormThreat(g,u,h,horizon,landingPoint){
  const contact=stormContact(g,u,h,horizon)
  return contact?.(landingPoint&&(()=>landingPoint))
}

// Compare different walks against one set of caster positions. Other
// targets can spend the bolt independently of the route we are testing.
export function stormContact(g,u,h,horizon=.9){
  const t=g.time
  if(!awakened(u,t)||u.team===h.team||!u.hp||u.retired||u.stormBolt>t+horizon+1e-8||
     h.teleportGuards||g.practice?.guard.has(h)||g.concealed(u,h.team,undefined,h)||!inSight(g,u,h.team,h))return
  const storm=stormForecast(g,u,Math.floor(horizon*tickRate+1e-8))
  if(!storm)return
  const route=victimRoute(g,u,h),lift=takeoffTick(h,t)
  const frames=storm.frames
  let spent
  return function contact(position=route.point){
    let earlier=false
    for(let i=0;i<frames.length;i++){
      const center=frames[i]
      if(!center)continue
      const at=advanceTime(t,i/tickRate)
      const point=position(at,route.afterTurn)
      if(!point||at>=lift&&at+1e-8<h.halberd.start+landing||
         enemyDistance(u,h,center,boltRange,at,point)<0||!seenByStorm(g,h.team,u,center,h,point,at,route.afterTurn)){
        earlier=true
        continue
      }
      if(h.invulnerable>at)return
      if(earlier){
        spent??=firstStorm(g,storm,frames.length-1,h.team,null,h)??Infinity
        if(spent<at)return
      }
      return {at,u,center,attackPoint:center,point,radius:boltRange,source:u,storm:true,afterTurn:route.afterTurn,
        power:stormDamage(h),secondary:true,pure:true}
    }
  }
}
