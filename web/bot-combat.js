import {ultimateShape} from './ying-timing.js'
import {splitRadius,slingBox} from './gao-motion.js'
import {speedToward} from './movement.js'
import {opponentLevel,reactionTime,reacted} from './difficulty.js'
import {targetable} from './targeting.js'
import {volleyCount,volleyWidth,volleySpeed,screensVolley} from './garuda-motion.js'
import {firePath,cinderPath,fireContact,cinderPoint} from './angela-path.js'
import {flameRelease,cinderPulses,cinderInterval} from './angela.js'
import {timeBomb,timeLapse,rocketContact,rocketWindup,rocketBox,blowfish,sunBox,leadingEdge,daggerSpeed,unitContact} from './projectiles.js'
import {vaultPath,slamRadius,vaultContactReach} from './wukong.js'
import {escapeHeading} from './river-team.js'
import {frameSight,inSight} from './vision.js'
import {rememberMessage} from './team-messages.js'
import {covered,shotMultiplier,towerAttack} from './structures.js'
import {meleeActions} from './assets/melee-actions.js'
import {attackRate,unitAttackInterval} from './attack-speed.js'
import {dist,shieldTotal} from './kits.js'
import {barrageReady} from './luban.js'
import {afterglow,shape,areaLanding} from './aim.js'
import {dashGuide} from './dash.js'
import {leapLanding,leapBack} from './dian-wei.js'
import {brandRelease,brandSpeed,brandDistance,brandBoxes,tempestZones} from './kaizer-motion.js'
import {chargeLanding,chargeReach,excaliburLanding} from './arthur.js'
import {shockAndAwe} from './wuyan.js'
import {travel,clearLine,waypoint,fieldDiagonal} from './nav.js'
import {crossesRing,groundRoute,approachLength} from './ground-route.js'
import {slashContact,souleaterBox,landing} from './lu-bu.js'
import {iceContact} from './zhaojun-timing.js'
import {fanRelease,fanSpeed,fanFront,fanDistance,windHit,stormRadius} from './qiao-timing.js'
import {sunRelease,sunSpeed,stacks as bowStacks} from './hou-yi.js'
import {noteSpeed,noteRelease,noteBox} from './song-timing.js'
import {slingRelease} from './gao.js'
import {dajiRelease,soulSpeed,soulDistance,soulWidth,soulFront} from './daji-timing.js'
import {oakPath,oakRelease} from './yu-timing.js'
import {oakRate} from './consort-yu.js'
import {ramDistance,ramDepth} from './lian-po-timing.js'
import {judgmentPush} from './devara.js'
import {judgmentRadius,judgmentBlastTime} from './judgment.js'
import {firstCamp,pursuitMargin,wouldReset} from './jungle.js'

// The same skill can refresh an unspent basic attack. Take the attack first
// when it is ready, especially between Wukong's three staff strikes.
export function primedAttack(u,t){
  return u.charge>t||u.empowered>t||u.hammer>t||u.nextBolt>t||
    u.hero.id===112&&barrageReady(u,t)||u.hero.id===169&&u.multi>t
}

const rotations={
  142:[1,0,2],153:[1,2,0],114:[0,1,2],184:[1],109:[1,2,0],106:[1,0,2],
  152:[0,1,2],166:[0,1,2],129:[2,1,0],169:[2,1,0]
}
const standard=[2,0,1]
const siegeVolley=[0]
const secondFirst=[1,0,2],withoutVault=[2,0]
function unsupported(g,u,x,y){
  return g.defenses.some(t=>t.hp&&t.team!==u.team&&!(t.stun>g.time)&&
    Math.hypot(x-t.x,y-t.y)<=t.range&&!covered(g,t))
}

// Avoid getting pinned between the tower ring and a bank on the way
// home. Keep bends until reached. Ordinary line-of-sight shortcuts could
// cut straight across the blocked ring again.
export function retreatPoint(g,u,goal){
  const plan=u.retreatPath
  if(plan){
    const {tower,path}=plan
    if(goal===plan.goal&&plan.life===u.life&&g.time-plan.last<.25&&tower.hp&&
       !(tower.stun>g.time)&&!covered(g,tower)){
      while(path.length&&dist(u,path.at(-1))<1e-5)path.pop()
      const next=path.at(-1)
      if(next&&clearLine(u,next)&&!crossesRing(u,next,tower)){
        plan.last=g.time
        return next
      }
    }
    u.retreatPath=null
  }
  if(u.repathAt>g.time)return goal
  for(const d of g.defenses){
    if(d.team===u.team||!d.hp||d.stun>g.time)continue
    const gap=dist(u,d)-d.range
    if(gap<=0||gap>3||covered(g,d)||!crossesRing(u,waypoint(u,goal,groundRoute),d))continue
    const path=groundRoute(u,goal,d)
    if(!path.length){u.repathAt=g.time+.5;break}
    u.retreatPath={tower:d,goal,path,life:u.life,last:g.time}
    return path.at(-1)
  }
  return goal
}

// An enemy can be outside a tower on the far side of its firing arc.
// Test the actual next step, including wall sliding, before walking a
// chord through the ring. Keep the direction along the edge toward the bend.
export function pursuitHeading(g,u,heading,dt,limit){
  for(const d of g.defenses){
    if(!d.hp||d.team===u.team||d.stun>g.time)continue
    const x=u.x-d.x,y=u.y-d.y,r=d.range+Math.min(8*dt,limit)
    if(x*x+y*y>r*r||covered(g,d))continue
    const radius=Math.hypot(x,y)
    if(radius<=d.range)continue // siege() is already handling the exit
    const safe=v=>{
      const p={x:u.x,y:u.y}
      travel(p,v,Math.min(limit,dt*g.walkSpeed(u,v)))
      return dist(p,d)>d.range
    }
    if(safe(heading))continue
    const cross=x*heading.y-y*heading.x
    if(Math.abs(cross)<1e-8)return null
    // Keep going around the same side. The heading crosses the tower's
    // center line on almost every step of a tight curve.
    const last=u.skirt
    const side=last?.tower===d&&g.time-last.at<.5?last.side:Math.sign(cross)
    u.skirt={tower:d,side,at:g.time}
    const sign=side/radius
    const tangent={x:-y*sign,y:x*sign}
    return safe(tangent)?tangent:null
  }
  return heading
}

// Use the same terrain and cast targets as the player's skill guides.
// A target outside the ring can still draw a fixed-length dash inside it.
export function unsafeEngage(g,u,i,aim,opponent){
  const id=u.hero.id
  // Wukong already checks both legs in rotation, before choosing a combo.
  if(id===167)return false
  let end=dashGuide(g,u,i,aim,true)?.end
  if(i===2){
    if(id===105||id===123)end=areaLanding(u,shape(u.hero,i),aim)
    if(id===166||id===129||id===174){
      const {target,v}=g.resolveCast(u,i,aim)
      if(target){
        if(id===129){
          const back=leapBack(u,v)
          if(unsupported(g,u,back.x,back.y))return true
        }
        opponent=target
        end=id===129?leapLanding(u,target):id===166?excaliburLanding(u,target):target
      }
    }
  }
  return unsafeLanding(g,u,end,opponent)
}

// Valiant Charge picks its target on the basic attack, after the speed buff.
export function unsafeCharge(g,u,v){
  return dist(u,v)<=chargeReach&&unsafeLanding(g,u,chargeLanding(u,v),v)
}

function unsafeLanding(g,u,end,opponent){
  if(!end)return false
  let damage=0
  for(const d of g.defenses){
    if(!d.hp||d.team===u.team||d.stun>g.time)continue
    const depth=d.range-dist(end,d)
    if(depth<0)continue
    if(!covered(g,d))return true
    // Hitting a defender switches the tower off the minion. A different
    // hero already drawing its fire keeps priority until they leave.
    if(!opponent?.hero||dist(d,opponent)>d.range||d.focus?.hero&&d.focus!==u)continue
    const exit=g.time+.5+(depth+.5)/speedToward(g,u,d,true)
    let chain=d.focus===u?d.chain||0:0
    for(let at=Math.max(g.time,d.next);at<=exit;at+=unitAttackInterval(d,at)){
      const power=d.kind==='tower'?towerAttack(d.tier,at):d.atk
      damage+=power*shotMultiplier({chain:chain++})
    }
  }
  if(!damage)return false
  for(const s of g.shots)if(!s.done&&s.v===u&&s.life===u.life&&
    (s.u.kind==='tower'||s.u.kind==='base'))damage+=s.damage
  // Keep a quarter of maximum HP for the defender's counterattack.
  return u.hp+shieldTotal(u,g.time)-damage<u.max*.25
}

export function rotation(g,u,v,d){
  const id=u.hero.id
  if(id===169){
    // Boost the basic attack against a structure without wasting either
    // damaging skill. In a fight, slow first unless Triple Shot is ready.
    if(v.kind==='tower'||v.kind==='base')return siegeVolley
    if(bowStacks(u,g.time)===3)return standard
  }
  if(id===112&&d<=4)return secondFirst
  if(id===167&&d>0){
    // Furious Advance stops short of contact then vaults five units farther.
    // Prefer a Shroud into staff strike if the vault would draw tower fire.
    const {contact,end}=vaultPath(g,u,{x:(v.x-u.x)/d,y:(v.y-u.y)/d})
    if(unsupported(g,u,contact.x,contact.y)||unsupported(g,u,end.x,end.y))return withoutVault
    if(d>slamRadius)return secondFirst
  }
  return rotations[id]||standard
}

export function inPosition(u,v,d,i,reach=u.range,t=Infinity){
  const id=u.hero.id
  if(id===537&&i===1&&d>shape(u.hero,i).reach+judgmentRadius)return false
  if(id===537&&i===1&&v.sector){
    // Divine Judgment can knock an entire pack out of its pursuit
    // area. Simulate the push against the same terrain before casting.
    for(const member of v.wild?.pack??[v]){
      if(!member.hp||member.returning||Math.hypot(member.x-v.x,member.y-v.y)>judgmentRadius)continue
      const point={x:member.x,y:member.y}
      judgmentPush(u,point,u.face)
      if(pursuitMargin(member.sector,point)<.2)return false
    }
  }
  // Keep long cooldowns for fights, major objectives and mech sieges.
  if(i===2&&!v.hero&&!v.boss&&!(id===114&&(v.kind==='tower'||v.kind==='base')))return false
  if(id===538&&i!==1)return d<=(i===2?ultimateShape(u,t):shape(u.hero,0)).reach
  if(id===153&&(!i&&d>splitRadius||i===2&&(!v.hero||d<4)))return false
  if(id===105&&!i)return d<=ramDistance+ramDepth
  if(id===114&&i&&d>shape(u.hero,i).reach)return false
  if(id===117){
    if(i===1)return d<=shockAndAwe.reach+shockAndAwe.width
    if(i===2)return !!v.hero&&d<=shape(u.hero,i).reach
    if(d<4)return false
  }
  if(id===193&&i<2){
    const form=Number(u.armorUntil>t)
    return d<=(i?tempestZones[form].reach:brandDistance+brandBoxes[form].front)
  }
  if(id===109)return d<=(i?shape(u.hero,i).reach:soulDistance+soulFront)
  if(id===106&&!i)return d<=fanDistance+fanFront
  if(id===106&&i===1){
    const field=shape(u.hero,i)
    return d<=field.reach+field.width
  }
  if(id===106&&i===2)return !!v.hero&&d<=stormRadius
  if(i===2&&([110,142,169].includes(id)&&!v.hero||u.volley&&d>3))return false
  if(id===142||id===118&&i!==1)return d<=shape(u.hero,i).reach
  if(id===169&&!i)return d<=reach
  if(id===123&&i===1)return d>=souleaterBox.offset&&d<=souleaterBox.reach
  if(id===167&&i===1)return d<=vaultContactReach
  if(id===167&&i===2||id===129&&i===1||id===105&&i===1||
     id===166&&i===1||id===123&&!i){
    return d<=shape(u.hero,i).reach
  }
  return true
}

// Break off from travel or a healthy camp for a nearby visible invader.
// Keep the camp assignment so losing sight resumes the original route.
export function jungleThreat(g,u){
  // On the way back from a gank, defend the camp and answer close
  // attacks without restarting pursuit of a laner.
  const c=u.camp
  if(u.returningToCamp&&(!c||c.aggro===u||Math.hypot(c.x-u.x,c.y-u.y)<=u.range))
    u.returningToCamp=false
  if(c&&(c.boss||c.hp<=c.max*.25))return
  let nearest,range=6.9
  for(const e of g.heroes){
    if(!e.hp||e.team===u.team||e.invulnerable>g.time)continue
    const d=Math.hypot(e.x-u.x,e.y-u.y)
    if(d>range||g.concealed(e,u.team)||unsupported(g,u,e.x,e.y))continue
    if(u.returningToCamp&&d>u.range&&Math.hypot(c.x-e.x,c.y-e.y)>6.9)continue
    range=d
    nearest=e
  }
  return nearest
}

// One track per hero, shared by the opposing team. Sample after everyone
// moves so initiative order doesn't change the measured speed. Discard
// turns, blinks and broken sight before extrapolating a fresh stride.
export function observeMovement(g,dt){
  // Nothing moves during this pass. Share two packed lists of living
  // observers, then rebuild them after movement on the next tick.
  const views=g.botSight??=[frameSight(g),frameSight(g)]
  views[0].refresh(0)
  views[1].refresh(1)
  for(const u of g.heroes){
    const old=u.observed
    if(!u.hp||g.concealed(u,1-u.team,views[1-u.team])||dt<=0||dt>.15){
      u.observed=null
      continue
    }
    const since=old?.life===u.life&&old.at>=g.time-dt-1e-8?old.since:g.time
    const sample={x:u.x,y:u.y,life:u.life,at:g.time,since}
    u.observed=sample
    if(!old||old.life!==u.life||!u.moving)continue
    const dx=u.x-old.x,dy=u.y-old.y,d=Math.hypot(dx,dy)
    if(d<.001||d>dt*16)continue
    sample.dx=dx/d
    sample.dy=dy/d
    if(old.dx!=null&&old.dx*sample.dx+old.dy*sample.dy>.94)sample.speed=d/dt
  }
}

// Release delay in seconds, ground speed and optional leading edge.
// Homing spells, lunges and instant casts use the current target position.
const timing={
  106:[[fanRelease,fanSpeed,fanFront],[windHit]],
  109:[[dajiRelease(0),soulSpeed,soulFront]],
  112:[[blowfish.delay],[rocketWindup,rocketContact]],
  117:[null,[shockAndAwe.delay]],
  118:[[timeBomb.release,timeBomb.speed,timeBomb.front],null,[timeLapse.release,timeLapse.speed,timeLapse.front]],
  142:[[flameRelease(0),fireContact,firePath.front+firePath.forward],[flameRelease(1),cinderPath.speed,cinderPath.front]],
  123:[[slashContact],null,[landing]],
  152:iceContact.map(time=>[time]),
  153:[null,[slingRelease,daggerSpeed,slingBox.front]],
  169:[null,[afterglow.delay],[sunRelease,sunSpeed]],
  174:[[oakRelease,oakPath.speed,oakPath.spawn+oakPath.front]],
  184:[null,[noteRelease,noteSpeed,noteBox.front]],
  193:[[brandRelease,brandSpeed]],
  537:[null,[0,judgmentBlastTime]]
}
export function leadAim(g,u,v,i,d,maxLead=9){
  if(opponentLevel(g,u)==='Easy')return
  const track=v.observed,id=u.hero.id,shot=timing[id]?.[i]
  if(!shot||!track?.speed||track.life!==v.life||g.time-track.at>.15||
    v.stun>g.time||g.concealed(v,u.team)||!d)return
  // A dash or a sharp turn may already have occurred this frame.
  const dx=v.x-track.x,dy=v.y-track.y,moved=Math.hypot(dx,dy)
  if(moved>16*(g.time-track.at)+.001||dx*track.dx+dy*track.dy<moved*.94)return
  if(id===112&&i===1&&d<=4)return // point-blank knockback
  const delay=id===174?shot[0]/oakRate(u,g.time)+oakPath.delay:shot[0]
  const speed=shot[1],front=id===193?brandBoxes[Number(u.armorUntil>g.time)].front:shot[2]??0
  // Refine the travel time once for enemies running across or away.
  let distance=d,point
  for(let step=0;step<(speed?2:1);step++){
    const flight=speed===judgmentBlastTime?judgmentBlastTime(distance):
      speed===fireContact?fireContact(null,distance-shot[2]):
      speed===rocketContact?rocketContact(null,distance-rocketBox.front):
      speed?Math.max(0,distance-front)/speed:0
    const seconds=delay+flight
    point={x:v.x,y:v.y}
    travel(point,{x:track.dx,y:track.dy},Math.min(maxLead,track.speed*seconds))
    distance=Math.hypot(point.x-u.x,point.y-u.y)
  }
  if(distance<.01)return
  return {x:(point.x-u.x)/distance,y:(point.y-u.y)/distance,distance}
}

// Time Lapse is harmless between hits. Keep fighting until there is
// enough time for a center-to-edge crossing plus a small turning margin.
function imminent(g,u,w){
  if(w.kind!=='timeLapse')return true
  // The opening 90% slow wears off well before the delayed blast.
  const start=u.lapseSlow>g.time?u.lapseSlow:g.time
  return w.at-start<=.4+w.radius/speedToward(g,u,w,true,start)
}

// The fireball stops on the first body. Its ground pulses remain
// dangerous after stun, even when Angela is out of sight or defeated.
export function evadeCinders(g,u,dt){
  for(const c of g.cinders){
    if(c.u.team===u.team||c.ticks>=cinderPulses)continue
    const last=c.start+(cinderPulses-1)*cinderInterval
    if(u.invulnerable>last||u.recall&&u.recall<c.start+c.ticks*cinderInterval)continue
    const point=cinderPoint(c,c.start+c.ticks*cinderInterval)
    const gap=dist(point,u)-c.radius
    if(gap>.4||!inSight(g,c,u.team))continue
    if(!(c.first===u&&g.time-c.start>=reactionTime(g,u))&&!reacted(g,u,c,dt))continue
    if(gap>.1)return !u.recall&&!u.retreat
    if(u.cinderExit?.zone!==c||u.cinderExit.check<=g.time){
      const unsafe=p=>unsupported(g,u,p.x,p.y)||g.warnings.some(w=>
        w.team!==u.team&&imminent(g,u,w)&&dist(p,w)<=w.radius&&inSight(g,w,u.team))
      const heading=escapeHeading(u,null,{x:point.x,y:point.y,radius:c.radius},unsafe)
      u.cinderExit={zone:c,heading,check:g.time+.2}
    }
    const v=u.cinderExit.heading
    if(!v||gap+(last-g.time)*g.walkSpeed(u,v)<=0)continue
    g.walk(u,v,dt)
    return true
  }
  u.cinderExit=null
  return false
}

// Only react to an opposing warning visible on the ground. Measure the
// reaction delay from first sight, including for late arrivals at the fight.
export function evadeSpell(g,u,dt){
  if(!g.warnings.length){u.evading=null;return false}
  let danger
  for(const w of g.warnings){
    if(w.team===u.team||u.invulnerable>w.at||u.recall&&u.recall<w.at)continue
    const distance=Math.hypot(w.x-u.x,w.y-u.y)
    if(distance>w.radius+3||!inSight(g,w,u.team)){w.seen.delete(u);continue}
    if(!w.seen.has(u))w.seen.set(u,g.time)
    if(g.time-w.seen.get(u)+1e-8<reactionTime(g,u)||distance>w.radius+.5||!imminent(g,u,w))continue
    // A late escape from the center can still avoid bonus damage even
    // when the bot has too little time to leave the whole impact circle.
    if(distance+(w.at-g.time)*speedToward(g,u,w,true)<(w.inner||w.radius))continue
    if(!danger||w.at<danger.at)danger=w
  }
  if(!danger){u.evading=null;return false}
  if(Math.hypot(danger.x-u.x,danger.y-u.y)>danger.radius+.12)return true
  if(u.evading?.zone!==danger||u.evading.check<=g.time){
    const unsafe=p=>unsupported(g,u,p.x,p.y)||g.warnings.some(w=>
      w!==danger&&w.team!==u.team&&w.seen.has(u)&&imminent(g,u,w)&&Math.hypot(p.x-w.x,p.y-w.y)<=w.radius)
    const heading=escapeHeading(u,null,danger,unsafe)
    u.evading={zone:danger,heading,check:g.time+.2}
  }
  if(!u.evading.heading)return false
  g.walk(u,u.evading.heading,dt)
  return true
}

const soulBox={radius:soulWidth,front:soulFront}

// Beyond normal acquisition range, only follow visible targets already
// in the firing lane or within one short sidestep of its edge.
export function barrageTarget(g,u){
  if(opponentLevel(g,u)==='Easy')return
  const {x,y}=u.volley.direction,reach=shape(u.hero,2).reach
  let best,gap=Infinity
  for(const v of g.heroes){
    if(v.team===u.team||!targetable(v,g.time)||v.invulnerable>g.time)continue
    const dx=v.x-u.x,dy=v.y-u.y,ahead=x*dx+y*dy,side=Math.abs(x*dy-y*dx)
    if(ahead<=0||ahead>reach||side>volleyWidth(ahead)+3||g.concealed(v,u.team))continue
    const cost=side+ahead*.1
    if(cost<gap){best=v;gap=cost}
  }
  return best
}

// Move the firing lane with Garuda's feet. Never rotate a live volley
// or chase a target behind him.
export function alignBarrage(g,u,v,dt){
  const cast=u.volley,t=g.time
  if(!cast||cast.end<=t||!v.hero||opponentLevel(g,u)==='Easy'||u.retreat||
    !v.observed||v.observed.life!==v.life||t-v.observed.since<reactionTime(g,u)||
    !targetable(v,t)||v.invulnerable>t||g.concealed(v,u.team))return false
  const {x,y}=cast.direction,dx=v.x-u.x,dy=v.y-u.y
  const ahead=x*dx+y*dy,offset=x*dy-y*dx
  if(ahead<3||ahead>shape(u.hero,2).reach)return false
  // Keep firing from outside basic attack range. Walking straight up to a
  // distant target wastes the reach of the barrage and invites a counter.
  const lateral=Math.abs(offset)>=.65?Math.sign(offset):0
  const back=ahead<Math.max(u.range,v.range)+2&&!lateral?1:0
  if(!lateral&&!back)return ahead>u.range
  const heading={x:-y*lateral-x*back,y:x*lateral-y*back}
  const speed=g.walkSpeed(u,heading)
  if((cast.end-t)*speed<Math.abs(offset)-volleyWidth(ahead))return false
  const probe={x:u.x,y:u.y}
  travel(probe,heading,.8)
  if((probe.x-u.x)*heading.x+(probe.y-u.y)*heading.y<.2||
    g.defenses.some(d=>d.team!==u.team&&d.hp&&!(d.stun>t)&&dist(d,probe)<=d.range)||
    g.warnings.some(w=>w.team!==u.team&&imminent(g,u,w)&&dist(w,probe)<=w.radius&&inSight(g,w,u.team)))return false
  g.walk(u,heading,dt,lateral?Math.abs(offset):Infinity)
  return true
}

// Wings of Judgment locks its axis but moves with Garuda. React to the
// visible barrage once, then recalculate the escape from his current
// position. Losing vision resets the reaction delay even during the cast.
function barrageExit(g,u,dt){
  const h=g.heroes.find(h=>h.team!==u.team&&h.volley?.left>0)
  const cast=h?.volley
  if(!cast||!h.hp||cast.left===volleyCount||g.concealed(h,u.team)||!reacted(g,u,cast,dt))return
  const {x:dx,y:dy}=cast.direction,x=u.x-h.x,y=u.y-h.y
  const depth=x*dx+y*dy
  if(depth<=0||depth>shape(h.hero,2).reach)return
  const side=y*dx-x*dy,width=volleyWidth(depth)
  const until=cast.end+depth/volleySpeed
  if(Math.abs(side)>width||u.invulnerable>=until||u.recall&&u.recall<g.time+depth/volleySpeed)return
  // A frontliner or minion close to the source can screen the entire
  // fan. Only count visible bodies that intercept the outer rays too.
  if(g.units.some(m=>{
    if(m===u||m.team===h.team||m.kind==='tower'||m.kind==='base'||m.buff&&m.returning||
      !targetable(m,g.time))return false
    const x=m.x-h.x,y=m.y-h.y,d=x*dx+y*dy
    return d>.15&&d<depth-.15&&screensVolley(d,y*dx-x*dy)&&
      !g.concealed(m,u.team)
  }))return
  const exits=[]
  for(const sign of side<0?[-1,1]:[1,-1]){
    const heading={x:-dy*sign,y:dx*sign},needed=width+.16-side*sign
    if(g.walkSpeed(u,heading)*(until-g.time)>=needed)exits.push({heading,needed,sign})
  }
  if(exits.length)return {dx,dy,side,width,exits}
}

export function evadeProjectile(g,u,dt){
  const caster=g.heroes.find(h=>h.fan?.x!=null&&h.team!==u.team)
  if(!caster&&!g.feathers.length&&!g.sunArrows.length&&!g.rockets.length&&!g.oakBolts.length&&!g.daggers.length&&
    !g.fireballs.length&&!g.notes.length&&!g.timeShots.length&&!g.dajiShots.length)return false
  let danger,hold=false
  function watch(p,speed,shape,remaining=p.left,interceptable=false){
    const width=shape.radius??shape.width
    if(p.u.team===u.team||p.release>g.time||p.seen?.has(u))return
    const dx=p.v?.x??p.dx,dy=p.v?.y??p.dy
    const x=u.x-p.x,y=u.y-p.y,along=x*dx+y*dy,side=y*dx-x*dy
    if(along<=0||along>24||Math.abs(side)>width+4||!inSight(g,p,u.team))return
    if(!reacted(g,u,p,dt)||Math.abs(side)>width+.45)return
    // The leading edge may reach us even when the center stops short.
    const distance=along-leadingEdge(width,side,shape.front)
    if(distance>remaining+1e-8)return
    const contact=typeof speed==='function'?speed(p,distance):distance/speed
    consider(dx,dy,side,width,contact,interceptable?p:null,along)
  }
  function consider(dx,dy,side,width,contact,shot,along){
    if(contact<=0||contact>.48||u.invulnerable>g.time+contact||u.recall&&u.recall<g.time+contact)return
    if(shot){
      // A visible ally or monster in the way will take the first hit.
      // A later Earworm bounce already tracks its target.
      const hit=unitContact(g,shot,along,e=>g.concealed(e,u.team))
      if(hit&&hit.first!==u)return
    }
    // Keep the safety margin without letting a near miss mask a direct hit.
    if(Math.abs(side)>=width+.15){hold=true;return}
    if(danger&&contact>=danger.contact)return
    const exits=[]
    for(const sign of side<0?[-1,1]:[1,-1]){
      const needed=width+.16-side*sign
      const heading={x:-dy*sign,y:dx*sign}
      if(g.walkSpeed(u,heading)*contact>=needed)exits.push({sign,heading,needed})
    }
    if(exits.length)danger={dx,dy,side,width,contact,exits}
  }
  for(const p of g.sunArrows)if(!p.drawing)watch(p,sunSpeed,sunBox,fieldDiagonal-p.travel)
  for(const p of g.rockets)if(!p.drawing)watch(p,rocketContact,rocketBox,Infinity)
  for(const p of g.daggers)if(!p.drawing)watch(p,daggerSpeed,slingBox)
  for(const p of g.notes)if(!p.drawing&&!p.target)watch(p,noteSpeed,noteBox,p.left,true)
  for(const p of g.timeShots)if(!p.drawing&&!p.ultimate)watch(p,p.speed,timeBomb,p.left,true)
  for(const p of g.fireballs)if(p.launched)watch(p,p.slot?cinderPath.speed:fireContact,p)
  for(const p of g.dajiShots)if(!p.i&&!p.drawing)watch(p,soulSpeed,soulBox)
  for(const p of g.oakBolts){
    if(!(p.flyAt>g.time))watch(p,oakPath.speed,oakPath,p.reach-p.distance)
  }
  const fan=caster?.fan
  if(fan&&inSight(g,fan,u.team)&&reacted(g,u,fan,dt)){
    function leg(x,y,dx,dy,length,delay){
      const along=(u.x-x)*dx+(u.y-y)*dy,side=(u.y-y)*dx-(u.x-x)*dy
      if(along>=-fanFront&&along<=length+fanFront&&Math.abs(side)<=fan.width+.45)
        consider(dx,dy,side,fan.width,(delay+Math.max(0,along-fanFront))/fanSpeed)
    }
    if(fan.left>0&&!fan.seen.has(u))leg(fan.x,fan.y,fan.dx,fan.dy,fan.left,0)
    // The turn clears the per-leg hit set. Recompute the return line
    // from the visible caster each step, including after a Flash.
    if((fan.left>0||!fan.seen.has(u))&&!g.concealed(caster,u.team)){
      const x=fan.x+fan.left*fan.dx,y=fan.y+fan.left*fan.dy
      const dx=caster.x-x,dy=caster.y-y,length=Math.hypot(dx,dy)
      if(length)leg(x,y,dx/length,dy/length,length,fan.left)
    }
  }
  if(!danger&&g.feathers.length)danger=barrageExit(g,u,dt)
  if(!danger)return hold&&!u.recall
  const {dx,dy,side,width,exits}=danger
  for(const {sign,heading,needed} of exits){
    const probe={x:u.x,y:u.y}
    let safe=true
    for(let moved=0;moved<needed;moved+=.3){
      travel(probe,heading,Math.min(.3,needed-moved))
      if(unsupported(g,u,probe.x,probe.y)||g.warnings.some(w=>w.team!==u.team&&
        imminent(g,u,w)&&Math.hypot(probe.x-w.x,probe.y-w.y)<=w.radius&&inSight(g,w,u.team))){
        safe=false
        break
      }
    }
    if(!safe||sign*((probe.y-u.y)*dx-(probe.x-u.x)*dy+side)<width+.15)continue
    g.walk(u,heading,dt,needed)
    return true
  }
  return false
}

// Step out of melee reach during a ranged attack's recovery. swingMotion
// records the LAST release, including both hands and all three strafe pulses.
export function kite(g,u,v,d,dt,wave){
  if(u.hero.id===537||!u.action?.startsWith('Atk'))return
  const t=g.time,level=opponentLevel(g,u)
  if(level==='Easy'||t>=Math.max(u.next,u.busy))return
  const motion=u.swingMotion
  if(t<u.busy&&(!motion||motion.action!==u.action||motion.start!==u.attackAt||t<motion.contact))return
  if(u.hero.range<=4){
    // Follow a retreating opponent between swings. Reserve the distance
    // they can move during the next windup, without stepping into danger.
    const track=v.observed
    if(!d||!track?.speed||track.life!==v.life||t-track.at>.15||g.concealed(v,u.team))return
    const dir={x:(v.x-u.x)/d,y:(v.y-u.y)/d}
    const speed=track.speed*(track.dx*dir.x+track.dy*dir.y)
    if(speed<=0)return
    const windup=meleeActions.timings[u.hero.id].contact/(1000*attackRate(u,t))
    const distance=Math.min(d-1.25,d+speed*(Math.max(0,u.next-t)+windup)-u.range)
    if(distance<=0)return
    const step=Math.min(distance,g.walkSpeed(u,dir)*dt)
    const x=u.x+dir.x*step,y=u.y+dir.y*step
    if(unsupported(g,u,x,y)||g.warnings.some(w=>w.team!==u.team&&imminent(g,u,w)&&
      Math.hypot(x-w.x,y-w.y)<=w.radius+.15&&inSight(g,w,u.team)))return
    g.walk(u,dir,dt,distance)
    return
  }
  const gap=(wave?u.range-.5:u.range*(level==='Hard'?.72:.62))-d
  if(gap<=0)return
  const others=g.heroes.filter(e=>e!==v&&e.hp&&e.team!==u.team&&
    Math.hypot(e.x-u.x,e.y-u.y)<e.range+3&&!g.concealed(e,u.team))
  const away=Math.atan2(u.y-v.y,u.x-v.x)
  let best=.05,heading
  const length=wave?Math.min(1.2,gap,u.range-dist(u,wave)):Math.min(1.2,gap)
  if(length<=0)return
  for(const turn of [0,1,-1,2,-2]){
    const angle=away+turn*Math.PI/6
    const dir={x:Math.cos(angle),y:Math.sin(angle)}
    const probe={x:u.x,y:u.y}
    let safe=true
    for(let i=0;i<3;i++){
      travel(probe,dir,length/3)
      if(unsupported(g,u,probe.x,probe.y)||g.warnings.some(w=>w.team!==u.team&&
        imminent(g,u,w)&&Math.hypot(probe.x-w.x,probe.y-w.y)<=w.radius+.15&&inSight(g,w,u.team))){
        safe=false
        break
      }
    }
    if(!safe)continue
    let score=Math.hypot(probe.x-v.x,probe.y-v.y)-d
    for(const e of others){
      const before=Math.min(e.range+1,Math.hypot(e.x-u.x,e.y-u.y))
      score-=2*Math.max(0,before-Math.hypot(e.x-probe.x,e.y-probe.y))
    }
    if(score>best){best=score;heading=dir}
  }
  if(heading)g.walk(u,heading,dt,length)
}

// A support drafted into Jungle has very little solo damage at level
// one. With a roaming gem, help briefly at Azure without taking its buff.
export function helpFirstBuff(g,u,dt){
  if(g.time>=36||g.practice||!u.roam||u.hero.lane!=='Roaming'||u.retreat||u.recall)return false
  const ally=g.heroes.find(h=>h.team===u.team&&h.hero.lane==='Jungle'&&
    h.hero.role==='Support'&&h.common==='smite'&&h.hp&&!h.retreat&&!h.recall)
  if(!ally)return false
  const c=firstCamp(g,u)
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  if(c.life!==1||c.returning||g.time>=30&&(!c.hp||c.hp<=c.max*.6)||
     g.time>=25&&distance(ally,c.spawn)>12||
     g.heroes.some(v=>v.team!==u.team&&v.hp&&distance(v,u)<12&&!g.concealed(v,u.team)))return false
  // Rejoin at the outer tower instead of backtracking through our base.
  u.step=u.team?5:3
  if(!c.hp){
    if(distance(u,c.spawn)>2)g.walkTo(u,c.spawn,dt)
  }else if(!g.concealed(c,u.team)){
    if(distance(u,c)>g.attackReach(u)||wouldReset(c,u))g.walkTo(u,c,dt)
    else g.attack(u,c)
  }else return false
  return true
}

// A support clearing alone has little dueling power. Cross mid behind
// the outer tower on long trips between our two jungle quadrants.
export function campApproach(g,u,c){
  if(u.hero.role!=='Support'||!c.wild||c.side!==u.team||c.aggro||u.level<4)return c
  // Mid runs along x+y=100. Once in the lane, continue to the pack
  // even if the next step leaves the tower's radius.
  const side=c.x+c.y-100
  if(Math.abs(side)<15||(u.x+u.y-100)*Math.sign(side)>=-12)return c
  const tower=g.defenses.find(d=>d.team===u.team&&d.lane===1&&d.tier===2&&d.hp)
  return tower&&dist(u,tower)>tower.range?tower:c
}

// Step just outside the monster's reach during attack recovery. Check
// the entire pack against the APK leash before pulling it toward a bank.
export function kiteCamp(g,u,v,d,dt){
  if(u.range<=5||!v.sector||v.aggro!==u||u.swingMotion?.strafe!=null||
     d>=v.range+.35||!d||opponentLevel(g,u)==='Easy')return
  const heading={x:(u.x-v.x)/d,y:(u.y-v.y)/d}
  const step=Math.min(v.range+.35-d,g.walkSpeed(u,heading)*dt)
  const to={x:u.x,y:u.y}
  travel(to,heading,step)
  if(wouldReset(v,to)||unsupported(g,u,to.x,to.y))return
  g.walk(u,heading,dt,step)
}

const gankDuration=9
const gankApproach=gankDuration-2

// Between camps, use the first ultimate to help an ally on a side lane.
// Tower pressure and the ordinary combat AI still decide how to engage.
export function openingGank(g,u){
  if(u.gank){
    trackGank(g,u)
    return u.gank?.heroTarget
  }
  if(u.ganked||g.time>=120||u.level!==4||!u.ranks[2]||u.cd[2]>g.time||
    u.hp<u.max*.45||u.mana<u.maxMana*.15||g.camps.some(c=>c.hp&&c.aggro===u))return
  let best,score=Infinity
  for(const e of g.heroes){
    if(e.team===u.team||!e.hp||e.invulnerable>g.time||g.concealed(e,u.team))continue
    const distance=Math.hypot(e.x-u.x,e.y-u.y)
    if(distance>36||unsupported(g,u,e.x,e.y))continue
    // Leave two seconds to fight after walking into basic attack range.
    const budget=gankApproach*speedToward(g,u,e)
    if(distance>u.range+budget)continue
    const near=h=>Math.hypot(e.x-h.x,e.y-h.y)<=15
    const partner=g.heroes.find(h=>h!==u&&h.team===u.team&&h.lane!==1&&
      h.hp>=h.max*.2&&!h.recall&&!h.retreat&&near(h))
    if(!partner)continue
    const tower=g.defenses.find(d=>d.team===u.team&&d.tier===3&&d.lane===partner.lane)
    if(!tower||Math.hypot(e.x-tower.x,e.y-tower.y)>25)continue
    const walk=approachLength(u,e,u.range)
    if(walk>budget)continue
    const cost=walk+10*e.hp/e.max
    if(cost<score){score=cost;best=e}
  }
  if(!best)return
  u.ganked=true
  u.gank={type:'attack',heroTarget:best,life:best.life,x:best.x,y:best.y,
    at:g.time,until:g.time+3,label:u.hero.name+' · Attack '+best.hero.name}
  rememberMessage(g,'Attack '+best.hero.name,'assets/signal-attack.png',u)
  return best
}

// Check every tick, even when the jungler is stunned. A lost target
// cannot be tracked through brush or reacquired after a respawn.
export function trackGank(g,u){
  const call=u.gank
  if(!call)return
  const e=call.heroTarget
  if(!u.hp||u.recall||u.retreat||u.hp<u.max*.27||g.time>=call.at+gankDuration||
    !e.hp||e.life!==call.life||g.concealed(e,u.team)||
    Math.hypot(e.x-u.x,e.y-u.y)>40||unsupported(g,u,e.x,e.y)){
    u.gank=null
    u.returningToCamp=!!u.hp
    return
  }
  call.x=e.x;call.y=e.y
}
