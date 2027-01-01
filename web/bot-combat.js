import {queuedDashHero} from './dash-contacts.js'
import {dashDanger} from './dash-danger.js'
import {dreadProtected} from './volley-danger.js'
import {piercingDanger} from './piercing-danger.js'
import {fanPath,fanAim,assistedFan} from './fan-contacts.js'
import {botFan} from './fan-aim.js'
import {homingArrival} from './homing-arrival.js'
import {attackBoundary} from './attack-limits.js'
import {projectilePoint,tempestLanding,tempestReach} from './kaizer.js'
import {projectSequence} from './team-aid.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {evadeBarrage} from './barrage-danger.js'
import {assistedBarrage} from './barrage-contacts.js'
import {assistedCinders} from './cinder-contacts.js'
import {ultimateShape,sweepShape,sweep,moonslash} from './ying-timing.js'
import {clawContact,clawArea} from './mech-timing.js'
import {splitRadius,slingBox} from './gao-motion.js'
import {movementScale,speedToward} from './movement.js'
import {opponentLevel,reactionTime,reacted,dodgeClearance} from './difficulty.js'
import {targetable} from './targeting.js'
import {groundSpell,groupAim,groundCast,blastPoint,leapPlacement} from './area-aim.js'
import {sampleStride,trackedStride,stridePoint} from './stride.js'
import {strikeArea,strikeAim,strikeFacing,botStrike} from './strike-aim.js'
import {botPiercing,piercingAim,piercingSkill} from './piercing-aim.js'
import {botSling} from './sling-aim.js'
import {formationStart,formationWarning,volleyCount,volleyWidth,volleySpeed,screensVolley} from './garuda-motion.js'
import {firePath,cinderPath,fireContact} from './angela-path.js'
import {flameRelease} from './angela.js'
import {tapTime,timeLanding} from './time-aim.js'
import {botBrand} from './brand-aim.js'
import {timeBomb,timeLapse,rocketContact,rocketWindup,rocketBox,blowfish,sunBox,daggerSpeed} from './projectiles.js'
import {vaultPath,slamRadius,vaultContactReach,staffLanding,staffReach} from './wukong.js'
import {imminent,groundExit,insideWarning,groundProtected,walkStep} from './ground-danger.js'
import {visibleField,fieldContact} from './pulse-fields.js'
import {dodgeFlash} from './bot-common.js'
import {linked,linkRange} from './starburst.js'
import {frameSight,inSight,visibleWarning} from './vision.js'
import {rememberMessage} from './team-messages.js'
import {covered,shotMultiplier,defenseAttack} from './structures.js'
import {meleeActions} from './assets/melee-actions.js'
import {moonDuration} from './moonguard.js'
import {yuImpact} from './ranged.js'
import {basicBlocked,magicSkill,windsBlocksBasic} from './strikes.js'
import {laneContacts} from './lane-impact.js'
import {tickRate,impactTime,advanceTime} from './match-clock.js'
import {shotContact,exposedToShot} from './shot-danger.js'
import {globalMotion,globalSkill,globalSweep} from './global-motion.js'
import {shotArrival} from './shot-forecast.js'
import {attackRate,unitAttackInterval,basicReady} from './attack-speed.js'
import {dist,shieldTotal} from './kits.js'
import {barrageReady} from './luban.js'
import {afterglow,shape,areaLanding,targetedLeap} from './aim.js'
import {dashGuide} from './dash.js'
import {leapLanding,leapBack} from './dian-wei.js'
import {brandRelease,brandSpeed,brandDistance,brandBoxes,tempestZones} from './kaizer-motion.js'
import {chargeLanding,chargeReach,excaliburLanding} from './arthur.js'
import {shockAndAwe} from './wuyan.js'
import {travel,clearLine,waypoint,flightRange} from './nav.js'
import {retreatRoute} from './tower-escape.js'
import {crossesRing,groundRoute,approachLength} from './ground-route.js'
import {slashArea,slashContact,souleaterBox,landing,takeoffTick} from './lu-bu.js'
import {iceContact,prisonWarning} from './zhaojun-timing.js'
import {windContact,fanRelease,fanSpeed,fanFront,fanDistance,windHit,windWarning,stormRadius} from './qiao-timing.js'
import {sunRelease,sunSpeed,stacks as bowStacks} from './hou-yi.js'
import {earwormAim} from './note-aim.js'
import {noteSpeed,noteRelease,noteBox,noteDistance} from './song-timing.js'
import {slingRelease} from './gao.js'
import {heartTravel,soulTouchdown} from './daji-contacts.js'
import {dajiRelease,soulSpeed,soulDistance,soulFront} from './daji-timing.js'
import {oakPath,oakRelease} from './yu-timing.js'
import {oakRate} from './consort-yu.js'
import {assistThunder,thunderEngage} from './thunder-assist.js'
import {assistMoon} from './moon-assist.js'
import {assistCloud} from './cloud-assist.js'
import {assistStrike} from './gao-assist.js'
import {assistRam} from './ram-assist.js'
import {ramDistance,ramDepth} from './lian-po-timing.js'
import {judgmentPush} from './devara.js'
import {judgmentPlan} from './judgment-aim.js'
import {judgmentRadius,judgmentBlastTime} from './judgment.js'
import {firstCamp,pursuitMargin,wouldReset,wakesCamp,displacedFromHome} from './jungle.js'

// The same skill can refresh an unspent basic attack. Take the attack first
// when it is ready, especially between Wukong's three staff strikes.
export function primedAttack(u,t){
  return u.charge>t||u.empowered>t||u.hammer>t||u.nextBolt>t||
    u.hero.id===112&&barrageReady(u,t)||u.hero.id===169&&u.multi>t
}

const rotations={
  142:[1,0,2],153:[1,2,0],114:[0,1,2],184:[1],118:[2,0],109:[1,2,0],106:[1,0,2],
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
    const path=retreatRoute(g,u,goal)
    if(!path?.length){u.repathAt=g.time+.5;break}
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
    const safe=(v,turning=false)=>{
      const p={x:u.x,y:u.y}
      travel(p,v,Math.min(limit,dt*g.walkSpeed(u,v)))
      if(dist(p,d)<=d.range)return false
      // An escape can end in the narrow space between two firing
      // circles. A tangent to one must not step back into the other.
      return !turning||!g.defenses.some(other=>other!==d&&other.hp&&other.team!==u.team&&
        !(other.stun>g.time)&&dist(p,other)<=other.range&&dist(u,other)>other.range&&!covered(g,other))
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
    return safe(tangent,true)?tangent:null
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

// The follow-up picks its own destination, even when the cast was safe.
// A strike in place does not cross a tower boundary.
export function unsafeCharge(g,u,v){
  const id=u.hero.id
  let end
  if(id===166&&dist(u,v)<=attackBoundary(chargeReach))end=chargeLanding(u,v)
  if(id===167&&dist(u,v)<=attackBoundary(staffReach))end=staffLanding(u,v)
  if(id===193&&dist(u,v)<=attackBoundary(tempestReach))end=tempestLanding(u,v,null,u.armorUntil>g.time)
  return !!end&&(end.x!==u.x||end.y!==u.y)&&unsafeLanding(g,u,end,v)
}

function unsafeLanding(g,u,end,opponent){
  if(!end)return false
  // An optional gap closer can undo a rescue in a single step. The
  // movement checks for dodging and running home remain independent.
  if(u.link&&linked(u)&&opponentLevel(g,u)!=='Easy'){
    const h=u.link.ally
    if(h.hp<h.max*.5&&!h.recall&&!h.teleport&&dist(end,h)>linkRange+1e-8)return true
  }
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
      const power=defenseAttack(d,at)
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

// Outside ordinary fighting distance, start a fight only if the
// center can reach the hero. In combat, a hit on the rim counts too.
export function botCastRange(u,v,d,i){
  if(d<(u.hero.id===184&&v.hero?14:u.range>5?12:7))return true
  if(!v.hero)return false
  const spec=shape(u.hero,i)
  return spec.kind==='area'&&d<=spec.reach
}

export function inPosition(u,v,d,i,reach=u.range,t=Infinity){
  const id=u.hero.id
  const spec=shape(u.hero,i)
  if(spec.kind==='area'&&d>spec.reach+spec.width)return false
  if(id===537&&i===1&&d>shape(u.hero,i).reach+judgmentRadius)return false
  if(id===537&&i===1&&v.sector){
    // Divine Judgment can knock an entire pack out of its pursuit
    // area. Simulate the push against the same terrain before casting.
    for(const member of v.wild?.pack??[v]){
      if(!member.hp||member.returning||Math.hypot(member.x-v.x,member.y-v.y)>judgmentRadius)continue
      const point={x:member.x,y:member.y}
      judgmentPush(u,point,u.face)
      if(!member.aggro&&!wakesCamp(member,u)&&displacedFromHome(member,point))return false
      if(pursuitMargin(member.sector,point)<.2)return false
    }
  }
  // Keep long cooldowns for fights, major objectives and mech sieges.
  if(i===2&&!v.hero&&!v.boss&&!(id===114&&(v.kind==='tower'||v.kind==='base')))return false
  if(targetedLeap(id,i))return d<=spec.reach&&(id===129||!!v.hero)
  if(id===538&&i!==1)return d<=(i===2?ultimateShape(u,t):shape(u.hero,0)).reach
  if(id===153&&(!i&&d>splitRadius||i===2&&(!v.hero||d<4)))return false
  if(id===105&&!i)return d<=ramDistance+ramDepth
  if(id===114&&i&&d>shape(u.hero,i).reach)return false
  if(id===117){
    if(i===2)return !!v.hero&&d<=shape(u.hero,i).reach
    if(!i&&d<4)return false
  }
  if(id===193&&i<2){
    const form=Number(u.armorUntil>t)
    return d<=(i?tempestZones[form].reach:brandDistance+brandBoxes[form].front)
  }
  if(id===109){
    if(d>(i?spec.reach:soulDistance+soulFront))return false
    if(!v.halberd||!Number.isFinite(t))return true
    // A committed leap holds still until lift. Save the spell if even
    // the first heart or the front of the wave would arrive too late.
    const flight=i?heartTravel(i,d):Math.max(0,d-soulFront)/soulSpeed
    if(impactTime(t,dajiRelease(i)+flight)<takeoffTick(v,t))return true
    return !i&&!!soulTouchdown(t,t+dajiRelease(0),u,strikeFacing(u,{x:(v.x-u.x)/(d||1),y:(v.y-u.y)/(d||1)}),v)
  }
  if(id!==106&&groundCast(id,i)&&v.halberd&&Number.isFinite(t)){
    const p=leapPlacement(v,u.hero,i,t)
    return !!p&&dist(u,p)<=spec.reach+spec.width
  }
  if(id===106&&i===1&&v.halberd&&Number.isFinite(t)&&impactTime(t,windHit)>=takeoffTick(v,t))return false
  if(id===106&&!i)return d<=fanDistance+fanFront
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
  let nearest,waiting,range=6.9
  for(const e of g.heroes){
    if(!e.hp||e.team===u.team)continue
    const d=Math.hypot(e.x-u.x,e.y-u.y)
    if(d>range||g.concealed(e,u.team)||unsupported(g,u,e.x,e.y))continue
    if(u.returningToCamp&&d>u.range&&Math.hypot(c.x-e.x,c.y-e.y)>6.9)continue
    // Stay for nearby immunity to end between camps. A live fight with a
    // monster or another invader takes precedence.
    if(!g.canPressure(u,e)){
      if((e.moonUntil>g.time||e.immune>g.time)&&c?.aggro!==u&&d<=g.attackReach(u))waiting=e
      continue
    }
    range=d
    nearest=e
  }
  return nearest??waiting
}

// These attacks and spells can hit lane units along their flight path.
const trackedProjectiles=new Set([106,110,112,118,142,152,153,166,167,169,184,193,537])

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
      // Keep the last public position briefly for area reveals. Never
      // extend this timestamp with samples taken after sight is lost.
      const last=old??u.lostSight
      u.lostSight=last&&u.hp&&last.life===u.life&&g.time-last.at<=.9&&dt>0&&dt<=.15?last:null
      u.observed=null
      if(u.moonSeenAt!=null)u.moonSeenAt=null
      if(u.skySeenAt!=null)u.skySeenAt=null
      if(u.counterSeenAt!=null)u.counterSeenAt=null
      continue
    }
    u.lostSight=null
    u.observed=sampleStride(g,u,dt,old)
  }
  // Friendly tracks must never depend on an opponent's vision. Start
  // sampling during the windup so even the first launched wave can
  // account for a teammate stepping into or out of the lane.
  const healing=g.settings?.leadAim&&g.heroes.some(u=>u.hero.id===118||u.hero.id===184||u.link||u.roam?.skill?.name==='Starburst')
  const cover=g.heroes.some(u=>u.volley)||g.feathers?.some(p=>!p.seen)
  const friendly=healing||cover?g.healingTracks??g.coverTracks??new WeakMap():null
  g.healingTracks=healing?friendly:null
  g.coverTracks=cover?friendly:null
  if(friendly){
    for(const h of g.heroes){
      if(!h.hp||dt<=0||dt>.15){friendly.delete(h);continue}
      const old=friendly.get(h),sample=sampleStride(g,h,dt,old)
      // Two measured steps can include a reversal. Keep the new
      // heading for cover without changing when healing leads a walk.
      if(cover&&old?.dx!=null&&sample.dx!=null&&!sample.speed)
        sample.turn={dx:sample.dx,dy:sample.dy,speed:Math.hypot(sample.x-old.x,sample.y-old.y)/dt}
      friendly.set(h,sample)
    }
  }
  // Visible lane units can intercept a projectile or take a Volley
  // slot. Keep these samples private to the player's team.
  const p=g.player
  if(!g.settings?.leadAim||!p||g.botPlayer||!trackedProjectiles.has(p.hero.id)&&!piercingSkill(p,0)){
    if(g.projectileTracks)g.projectileTracks=null
    return
  }
  const tracks=g.projectileTracks??=new WeakMap()
  for(const e of g.units){
    if(e.hero||e.team===p.team||e.kind==='base'||e.kind==='tower')continue
    if(!e.hp||dt<=0||dt>.15||g.concealed(e,p.team,views[p.team]))tracks.delete(e)
    else tracks.set(e,sampleStride(g,e,dt,tracks.get(e)))
  }
}

// Release delay in seconds, ground speed and optional leading edge.
// Homing spells, lunges and instant casts use the current target position.
const timing={
  110:[[formationStart]],
  106:[[fanRelease,fanSpeed,fanFront],[windHit]],
  109:[[dajiRelease(0),soulSpeed,soulFront]],
  112:[[blowfish.delay],[rocketWindup,rocketContact,rocketBox.front]],
  114:[null,[clawContact]],
  117:[null,[shockAndAwe.delay]],
  118:[[timeBomb.release,timeBomb.speed,timeBomb.front],null,[timeLapse.release,timeLapse.speed,timeLapse.front]],
  142:[[flameRelease(0),fireContact,firePath.front+firePath.forward],[flameRelease(1),cinderPath.speed,cinderPath.front]],
  123:[[slashContact],null,[landing]],
  152:iceContact.map(time=>[time]),
  153:[null,[slingRelease,daggerSpeed,slingBox.front]],
  169:[null,[afterglow.delay],[sunRelease,sunSpeed,sunBox.front]],
  174:[[oakRelease,oakPath.speed,oakPath.spawn+oakPath.front]],
  184:[null,[noteRelease,noteSpeed,noteBox.front]],
  193:[[brandRelease,brandSpeed]],
  537:[null,[0,judgmentBlastTime]],
  538:[[moonslash.hits[0]],null,[sweep.hit]]
}
// Also allow the magic and true damage components applied by individual
// kits. A halberd sweep enchants itself on contact with a hero. Shark
// Cannon needs missing health for its magic follow-up.
export function throughWinds(u,v,i,t){
  const id=u.hero.id
  if(magicSkill(u.hero,i))return true
  if(id===123)return i!==1||u.enchant>t
  if(id===112)return i===1&&v.hp<v.max
  if(id===166&&i===1)return v.holyMark?.owner===u&&v.holyMark.until>t
  return i===2&&(id===166||id===129||id===193)
}

// A short immunity window is a chance to hit a different opponent
// already in reach. Never start a new pursuit or redirect a player's ping.
export function openRival(g,u){
  const reach=g.attackReach(u)
  let choice,nearest=Infinity
  for(const e of g.heroes){
    if(e.team===u.team||!targetable(e,g.time))continue
    const d=dist(u,e)
    if(d>=nearest||d>reach||g.concealed(e,u.team)||basicBlocked(u,e,g.time))continue
    choice=e
    nearest=d
  }
  return choice
}

// A visible Moonguard fixes the opponent's position. Only anticipate the
// exit after seeing the activation and keeping vision of that same pose.
// Other immunities allow movement, so wait for the visible tag to vanish.
export function timeMoonExit(g,u,v,d,reach){
  const t=g.time,start=v.moonSeenAt
  if(start==null||opponentLevel(g,u)==='Easy'||t-start<reactionTime(g,u)||
    !(v.moonUntil>t)||g.concealed(v,u.team))return false
  const remaining=start+moonDuration-t
  // A shot can resolve on the same simulation step as its release. Allow
  // one extra step for that ordering and for sub-frame contact rounding.
  const margin=1/tickRate
  const id=u.hero.id
  if(t>u.busy&&warningTime[id]){
    for(const i of rotation(g,u,v,d)){
      const delay=Math.ceil(timing[id]?.[i]?.[0]*tickRate-1e-8)/tickRate
      if(!delay||delay<remaining+margin-1e-8||delay>remaining+3*margin||
        !u.ranks[i]||u.cd[i]>t)continue
      const spec=shape(u.hero,i)
      if(!groundSpell(u.hero,spec)||v.immune>t&&!throughWinds(u,v,i,t))continue
      const aim={x:(v.x-u.x)/(d||1),y:(v.y-u.y)/(d||1),distance:d}
      if(dist(areaLanding(u,spec,aim),v)>spec.width-.15)continue
      if(g.cast(u,i,aim))return true
    }
  }
  // Winds can outlast a simultaneous Moonguard. The end of the gold
  // pose alone is no guarantee that a physical shot will land.
  if(d<=reach&&basicReady(u,t)&&!windsBlocksBasic(u,v,t)){
    let first=laneContacts(g,u,v,d)?.at[0]/tickRate
    // A random twin shot can lead Yu's regular shot. Plan for the
    // earlier bolt without drawing or inspecting the next random roll.
    if(id===174)first=Math.min(first,yuImpact('left',0,d))
    if(first>=remaining+margin-1e-8){
      g.attack(u,v)
      return true
    }
  }
  return false
}

export function leadAim(g,u,v,i,d,maxLead=9){
  if(opponentLevel(g,u)==='Easy')return
  const id=u.hero.id,shot=timing[id]?.[i]
  if(id===538&&i===2&&ultimateShape(u,g.time)!==sweepShape)return
  if(!shot||!d||id===106&&v.halberd)return
  if(groundCast(id,i)){
    const p=v.halberd?leapPlacement(v,u.hero,i,g.time):blastPoint(g,u,v,shot[0])
    if(!p||p===v)return
    const distance=dist(p,u)
    if(distance>=.01)return {x:(p.x-u.x)/distance,y:(p.y-u.y)/distance,distance}
    if(p===v.halberd?.to)return {...u.face,distance:0}
    return
  }
  const track=trackedStride(g,u,v)
  if(!track)return
  if(id===112&&i===1&&d<=4)return // point-blank knockback
  const delay=id===174?shot[0]/oakRate(u,g.time)+oakPath.delay:shot[0]
  const speed=shot[1],front=id===193?brandBoxes[Number(u.armorUntil>g.time)].front:shot[2]??0
  // A cross-map shot needs more refinement than a short cast. Stop
  // once the predicted contact tick stabilizes, including acceleration.
  const global=id===169&&i===2||id===112&&i===1
  let distance=d,point,last
  for(let step=0;step<(global?5:speed?2:1);step++){
    const gap=Math.max(0,distance-front)
    const seconds=global?shotArrival(g.time,id===112,gap)-g.time:
      delay+(speed===judgmentBlastTime?judgmentBlastTime(distance):
        speed===fireContact?fireContact(null,gap):speed?gap/speed:0)
    if(seconds===last)break
    last=seconds
    point=stridePoint(v,track,seconds,maxLead)
    distance=Math.hypot(point.x-u.x,point.y-u.y)
  }
  if(distance<.01)return
  return {x:(point.x-u.x)/distance,y:(point.y-u.y)/distance,distance}
}

// Time between the visible field and the first hit. Allow a normal
// reaction and a sidestep, even for a hero standing still at cast time.
// A long warning can let a free opponent escape any placement.
const warningTime={
  106:[0,windHit-windWarning],110:[formationStart-formationWarning],
  112:[blowfish.flight],117:[0,shockAndAwe.delay],
  152:[0,prisonWarning,0],169:[0,afterglow.warning]
}
// A group turn can break a rescue link even when the direct dash
// would keep it. Check the turn here, then let the normal cast checks
// decide whether the original heading is safe.
const dashAssists={
  105:[assistRam],
  153:[null,null,assistStrike],
  537:[assistThunder],
  538:[null,assistCloud]
}

// Only trust Xiao Qiao's own released bolt. The fan sweeps before
// basic attacks, so a bolt due on the release tick is too late.
function finishesBeforeFan(g,u,v){
  const t=g.time
  if(!g.shots.length||v.teleportGuards||g.practice?.guard.has(v)||v.halberd||v.nimbus||
     v.moving&&!v.tempestDash||g.concealed(v,u.team))return false
  for(const s of g.shots){
    if(s.u!==u||s.v!==v||s.life!==v.life||s.done||s.launch||s.handX==null||
       !(s.speed>0)||!inSight(g,s,u.team,u))continue
    const dash=v.tempestDash,route=dash?time=>projectilePoint(g,v,time):undefined
    const at=homingArrival(s,t,v,s.flyAt,route)
    if(at>=impactTime(t,fanRelease)||s.expires<at||dash&&at>dash.end||
       curtainReady(v,at)||sanctuaryReady(v,at))continue
    const hit={u,at,power:s.damage,source:s,magic:!!(s.ice||s.spark),secondary:s.secondary}
    if(projectSequence(g,v,[hit],v,u.team)[0]?.hp===0)return true
  }
  return false
}

// Predict all visible heroes at the same impact time. Keep the original
// aim when a second hit would cost the selected opponent or center damage.
export function combatAim(g,u,v,i,d){
  const id=u.hero.id
  if(id===106&&!i&&v.hero&&opponentLevel(g,u)!=='Easy'&&finishesBeforeFan(g,u,v)){
    let other,nearest=Infinity
    for(const e of g.heroes){
      if(e===v||e.team===u.team||!targetable(e,g.time)||e.invulnerable>g.time||
         e.teleportGuards||g.practice?.guard.has(e)||g.concealed(e,u.team))continue
      const gap=dist(u,e)
      if(gap>=nearest||gap>fanDistance+fanFront||finishesBeforeFan(g,u,e))continue
      other=e
      nearest=gap
    }
    if(!other)return null
    v=other
    d=nearest
  }
  if(v.hero&&opponentLevel(g,u)!=='Easy'&&
     (i===0&&(id===538||id===123)||i===1&&id===114)){
    const direct=strikeFacing(u,{x:(v.x-u.x)/(d||1),y:(v.y-u.y)/(d||1)})
    if(id===538)return assistMoon(g,u,v,direct,{lead:true,group:true})??direct
    return botStrike(g,u,id===123?slashArea:clawArea,v,direct)??direct
  }
  if(id!==106&&groundCast(id,i)&&v.halberd&&!inPosition(u,v,d,i,u.range,g.time))return null
  const spec=u.hero.id===538&&i===2?ultimateShape(u,g.time):shape(u.hero,i)
  const direct={x:(v.x-u.x)/(d||1),y:(v.y-u.y)/(d||1),distance:d}
  if(v.tempestDash&&opponentLevel(g,u)!=='Easy'){
    // Use the committed steps instead of extending the previous walk.
    const facing=strikeFacing(u,direct)
    if(id===106&&i===0)return botFan(g,u,v,facing)
    if(id===193&&i===0)return botBrand(g,u,v,facing)
    if(id===153&&i===1)return botSling(g,u,v,facing)
    if(piercingSkill(u,i))return botPiercing(g,u,v,facing)
    if(id===118&&i!==1){
      // A blocked smart tap falls back to the direct line. Save the spell
      // unless that line can still catch a visible hero.
      const turn=tapTime(g,u,i,v,facing,true)
      return timeLanding(g,u,turn,spec).victims.length?turn:null
    }
  }
  const lead=leadAim(g,u,v,i,d)
  const aim=lead||direct
  if(v.halberd&&id===537&&i===0&&!thunderEngage(g,u,aim))return null
  if(v.halberd&&(globalSkill(u,i)||id===118&&i!==1||id===537&&i===1)){
    // A second hero behind the leap can still be hit. Only redirect
    // to the landing if the new line will catch the intended hero.
    const hidden={has:e=>g.concealed(e,u.team)}
    const plan=globalSkill(u,i)&&globalMotion(g,u,id===112,hidden.has)
    function check(dir,turn=false){
      if(plan){
        const {x,y}=dir
        const hit=globalSweep(plan,u,x,y,flightRange(u,x,y,spec.reach))
        return turn?hit?.target===v:!!hit
      }
      if(id===537)return judgmentPlan(g,u,dir,hidden).victims.some(e=>e.hero&&(!turn||e===v))
      return timeLanding(g,u,dir,spec).victims.some(h=>!turn||h.target===v)
    }
    if(check(aim))return aim
    const p=v.halberd.to,distance=dist(p,u)
    if(!distance||opponentLevel(g,u)==='Easy')return null
    const turn={x:(p.x-u.x)/distance,y:(p.y-u.y)/distance,distance}
    return check(turn,true)?turn:null
  }
  if(v.hero&&opponentLevel(g,u)!=='Easy'){
    const dash=dashAssists[u.hero.id]?.[i]
    if(dash){
      const turn=dash(g,u,v,aim,{lead:true,group:true})
      return turn&&!unsafeEngage(g,u,i,turn,v)?turn:aim
    }
    if(piercingSkill(u,i)){
      const facing=strikeFacing(u,aim)
      return piercingAim(g,u,v,facing,predict)||facing
    }
    const area=strikeArea(u,spec)
    if(area){
      const facing=strikeFacing(u,aim)
      return strikeAim(g,u,area,v,facing,spec===souleaterBox?null:predict)||facing
    }
  }
  if(id===106&&!i&&v.hero&&!lead){
    const face=opponentLevel(g,u)==='Easy'?aim:assistedFan(g,u,v,aim)
    if(v.halberd&&!fanAim(g,u,face,e=>g.concealed(e,u.team)).contacts.size)return null
    return face
  }
  if(u.hero.id===142&&i<2&&v.hero&&!lead&&opponentLevel(g,u)!=='Easy'){
    const assist=i?assistedCinders:assistedBarrage
    return assist(g,u,v,aim)
  }
  if(u.hero.id===184&&i===1){
    const direct=aim.distance<=noteDistance+noteBox.front
    // Preserve a moving lead inside the launch box. Outside it, only
    // spend the cooldown when a visible unit can carry the note onward.
    if(lead&&direct)return aim
    if(v.hero&&opponentLevel(g,u)!=='Easy'&&(!lead||d>spec.reach)){
      const original=lead?{x:(v.x-u.x)/d,y:(v.y-u.y)/d,distance:d}:aim
      const route=earwormAim(g,u,v,original)
      if(route)return route
    }
    return direct?aim:null
  }
  if(!v.hero||!groundSpell(u.hero,spec)||opponentLevel(g,u)==='Easy')return aim
  const delay=timing[u.hero.id][i][0],warning=warningTime[u.hero.id][i]
  const free=Math.min(warning-.15,delay-Math.max(0,(v.stun||0)-g.time))
  // Include permanent movement bonuses such as boots. Do not assume
  // the victim keeps the same heading through an advance warning.
  const drift=Math.max(0,free)*(v.speed||v.hero.move/movementScale)
  return groupAim(g,u,spec,v,aim,predict,{drift})||aim

  function predict(enemy){
    const a=enemy===v?lead:leadAim(g,u,enemy,i,dist(u,enemy))
    return a?{x:u.x+a.x*a.distance,y:u.y+a.y*a.distance}:enemy
  }
}

// Only react to an opposing warning visible on the ground. Measure the
// reaction delay from first sight, including for late arrivals at the fight.
export function evadeSpell(g,u,dt){
  if(!g.warnings.length||g.practice?.guard.has(u)||u.teleportGuards)return false
  let first=Infinity,exit,hold=false
  for(const w of g.warnings){
    if(w.team===u.team||w.struck?.has(u)||!(w.at>g.time+1e-8))continue
    if(w.tremor&&w.tremor.stage!==w.index)continue
    const distance=dist(w,u)
    if(distance>w.radius+3||!visibleWarning(g,w,u)){w.seen.delete(u);continue}
    if(!w.seen.has(u))w.seen.set(u,g.time)
    if(g.time-w.seen.get(u)+1e-8<reactionTime(g,u)||!insideWarning(w,u,.5)||!imminent(g,u,w))continue
    const at=w.kind==='breeze'?windContact(g.time,w,u):impactTime(g.time,w.at-g.time)
    if(at==null||at>=first||u.invulnerable>at||u.untargetableUntil>at||u.recall&&u.recall<at-1e-8)continue
    // Never let a near miss prevent escape from a second, direct hit.
    if(groundProtected(g,u,w,at)||w.kind==='dread'&&dreadProtected(g,u,at))continue
    if(!insideWarning(w,u)){hold=true;continue}
    const heading=groundExit(g,u,w,at,dt)
    if((!heading||heading.partial)&&dodgeFlash(g,u,w,at,dt,heading))return true
    if(!heading){
      if(distance>w.inner)hold=true
      continue
    }
    first=at
    exit=heading
  }
  if(exit)g.walk(u,exit,dt,exit.d)
  return !!exit||hold
}

// Check before selecting a distant target as well as when aiming.
// Otherwise a newly revealed hero can start a chase during the delay.
export function readyToTrack(g,u,v){
  const track=v.observed
  return track&&track.life===v.life&&g.time-track.at<=.15&&g.time-track.since>=reactionTime(g,u)
}

// Beyond normal acquisition range, only follow visible targets already
// in the firing lane or within one short sidestep of its edge.
export function barrageTarget(g,u){
  if(opponentLevel(g,u)==='Easy')return
  const {x,y}=u.volley.direction,reach=shape(u.hero,2).reach
  let best,gap=Infinity
  for(const v of g.heroes){
    if(v.team===u.team||!targetable(v,g.time)||v.invulnerable>g.time)continue
    const dx=v.x-u.x,dy=v.y-u.y,ahead=x*dx+y*dy,side=Math.abs(x*dy-y*dx)
    if(ahead<=0||ahead>reach||side>volleyWidth(ahead)+3||!readyToTrack(g,u,v)||g.concealed(v,u.team))continue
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
    !readyToTrack(g,u,v)||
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
    g.warnings.some(w=>w.team!==u.team&&imminent(g,u,w)&&insideWarning(w,probe)&&visibleWarning(g,w,u)))return false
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
    const heading={x:-dy*sign,y:dx*sign},needed=width+dodgeClearance-side*sign
    if(g.walkSpeed(u,heading)*(until-g.time)>=needed)exits.push({heading,needed,sign})
  }
  if(exits.length)return {dx,dy,side,width,exits}
}

// Respect the fractional flight time that remains after reaction.
// Count each speed change without rounding up the final partial step.
function canSidestep(g,u,heading,needed,contact,dt){
  let distance=0
  for(let i=0;i<contact*tickRate-1e-8;i++){
    const at=advanceTime(g.time,i/tickRate)
    const step=Math.min(i?1/tickRate:dt,contact-i/tickRate)
    distance+=walkStep(g,u,heading,at,step)
    if(distance+1e-8>=needed)return true
  }
  return false
}

// Try the shortest radial exit, then paths around walls. The same
// tower, terrain and active spell checks below apply to every route.
function splashExit(g,u,hit,gap,dt){
  const {center,radius,wait}=hit
  const escapes=[],angle=Math.atan2(u.y-center.y,u.x-center.x)
  for(const offset of [0,1,-1,2,-2]){
    const a=angle+offset*Math.PI/4
    const heading={x:Math.cos(a),y:Math.sin(a)}
    const along=gap*Math.cos(offset*Math.PI/4)
    const needed=Math.sqrt(along*along+(radius+dodgeClearance)**2-gap*gap)-along
    if(canSidestep(g,u,heading,needed,wait,dt))escapes.push({heading,needed})
  }
  if(escapes.length)return {contact:wait,exits:escapes,splash:hit}
}

function entersShot(p,{shot,shape,first,point=first}){
  const {dx,dy}=shot
  const across=(p.x-shot.x)*dy-(p.y-shot.y)*dx
  return Math.abs(across)<=shape.radius&&(p.x-point.x)*dx+(p.y-point.y)*dy<0
}

// A step can cross a hitbox before reaching the planned clearance.
// Remember only the dodge we actually chose, never a competing route.
const sidesteps=new WeakMap()

export function evadeProjectile(g,u,dt){
  let caster,dashing=false,queued=false,strafing=false
  const heroes=g.heroes
  for(let i=0;i<heroes.length;i++){
    const h=heroes[i]
    if(h.team===u.team)continue
    if(h.fan?.x!=null)caster??=h
    if(h.swingMotion?.strafe!=null&&h.swingMotion.pulse<2)strafing=true
    if(h.star?.hit||h.strike||h.cloudStrike||h.lightningDash||h.sweepDash?.depth||h.sweepDash?.kind==='advance')dashing=true
    if(queuedDashHero(h.hero?.id))queued=true
  }
  if(queued&&!dashing)dashing=g.queue.some(job=>job.fn.field&&job.u.team!==u.team)
  if(!dashing&&!strafing&&!caster&&!g.strafes.length&&!g.feathers.length&&!g.sunArrows.length&&!g.rockets.length&&!g.oakBolts.length&&!g.daggers.length&&
    !g.fireballs.length&&!g.notes.length&&!g.timeShots.length&&!g.dajiShots.length)return false
  let danger,hold=false
  function consider(dx,dy,side,width,contact,at=g.time+contact){
    // Plan walking distance from the remaining flight, but check
    // immunity and Recall on the tick that actually resolves the hit.
    if(contact<=0||contact>.48||u.invulnerable>at||u.recall&&u.recall<at)return
    // Keep the safety margin without letting a near miss mask a direct hit.
    if(Math.abs(side)>=width+.15){hold=true;return}
    if(danger&&contact>=danger.contact)return
    const exits=[]
    for(const sign of side<0?[-1,1]:[1,-1]){
      const needed=width+dodgeClearance-side*sign
      const heading={x:-dy*sign,y:dx*sign}
      if(canSidestep(g,u,heading,needed,contact,dt))exits.push({sign,heading,needed})
    }
    if(exits.length)danger={dx,dy,side,width,contact,exits}
  }
  function watchGlobal(p,rocket){
    if(p.drawing||p.u.retired||p.u.team===u.team)return
    const {dx,dy}=p,x=u.x-p.x,y=u.y-p.y
    const along=x*dx+y*dy,side=y*dx-x*dy
    if(along<0||along>24||Math.abs(side)>6||!inSight(g,p,u.team)||!reacted(g,u,p,dt))return
    const hit=shotContact(g,p,rocket)
    const width=(rocket?rocketBox:sunBox).radius
    if(hit&&hit.first!==u){
      // An earlier interception ends the line. A nearby blast can still
      // reach someone outside it, including a hero behind the blocker.
      if(hit.wait>.48||danger&&danger.contact<=hit.wait)return
      const gap=dist(u,hit.center)
      if(gap>hit.radius){
        if(gap<hit.radius+.25)hold=true
        return
      }
      if(!exposedToShot(u,hit))return
      const splash=splashExit(g,u,hit,gap,dt)
      if(splash)danger=splash
      return
    }
    if(hit){
      if(exposedToShot(u,hit))consider(dx,dy,side,width,hit.wait,hit.at)
    }else if(Math.abs(side)<=width+.45){
      // Once clear, don't immediately walk back across a passing shot.
      const distance=along-(rocket?rocketBox:sunBox).front
      if(distance>0)consider(dx,dy,side,width,rocket?rocketContact(p,distance):distance/sunSpeed)
    }
  }
  for(const p of g.sunArrows)watchGlobal(p,false)
  for(const p of g.rockets)watchGlobal(p,true)
  const fan=caster?.fan
  if(fan&&inSight(g,fan,u.team)&&reacted(g,u,fan,dt)){
    const catcher=g.concealed(caster,u.team)?null:caster
    for(const leg of fanPath(g.time,caster,fan,catcher)){
      if(leg.seen?.has(u))continue
      const {x,y,dx,dy,length,wait,width}=leg
      const along=(u.x-x)*dx+(u.y-y)*dy,side=(u.y-y)*dx-(u.x-x)*dy
      if(along>=-fanFront&&along<=length+fanFront&&Math.abs(side)<=width+.45)
        consider(dx,dy,side,width,wait+Math.max(0,along-fanFront)/fanSpeed)
    }
  }
  const prior=sidesteps.get(u)
  const continuing=prior&&prior.life===u.life&&g.time>prior.time&&g.time-prior.time<=1/tickRate+1e-8
  const pierce=piercingDanger(g,u,dt,null,continuing&&prior.shot)
  const dash=dashing&&dashDanger(g,u,dt)
  const dodge=dash?.exit&&(!pierce?.exit||dash.hits[0].at<pierce.hits[0].at)?dash:pierce
  if(dodge?.exit&&(!danger||dodge.hits[0].at-g.time<danger.contact)){
    g.walk(u,dodge.exit,dt,dodge.exit.d)
    if(dodge===pierce)sidesteps.set(u,{time:g.time,life:u.life,shot:pierce.hits[0].f.p})
    return true
  }
  if(pierce?.hold)hold=true
  if(!danger&&g.fireballs.length&&evadeBarrage(g,u,dt))return true
  if(!danger&&g.feathers.length)danger=barrageExit(g,u,dt)
  if(!danger&&pierce?.finish){
    g.walk(u,pierce.finish,dt,pierce.finish.d)
    prior.time=g.time
  }
  if(!danger)return hold&&!u.recall
  const {dx,dy,side,width,exits,splash}=danger
  for(const {sign,heading,needed} of exits){
    const probe={x:u.x,y:u.y}
    let safe=true
    for(let moved=0;moved<needed;moved+=.3){
      travel(probe,heading,Math.min(.3,needed-moved))
      if(splash&&entersShot(probe,splash)||unsupported(g,u,probe.x,probe.y)||g.warnings.some(w=>w.team!==u.team&&
        imminent(g,u,w)&&insideWarning(w,probe)&&visibleWarning(g,w,u))){
        safe=false
        break
      }
    }
    if(!safe)continue
    if(splash?dist(probe,splash.center)<splash.radius+.15:sign*((probe.y-u.y)*dx-(probe.x-u.x)*dy+side)<width+.15)continue
    g.walk(u,heading,dt,needed)
    return true
  }
  return false
}

// Step out of melee reach during a ranged attack's recovery. swingMotion
// records the LAST release, including both hands and all three strafe pulses.
export function kite(g,u,v,d,dt,wave){
  const t=g.time,level=opponentLevel(g,u)
  if(level==='Easy')return
  // While physical attacks are blocked, marksmen can make space for
  // their next shot. Never interrupt a windup or move into a warning.
  const waiting=!wave&&v.immune>t&&u.hero.ranged&&t>=u.busy&&basicBlocked(u,v,t)
  if(!waiting&&(u.hero.id===537||!u.action?.startsWith('Atk')||t>=Math.max(u.next,u.busy)))return
  const motion=u.swingMotion
  if(t<u.busy&&(!motion||motion.action!==u.action||motion.start!==u.attackAt||t<motion.contact))return
  if(!u.hero.ranged){
    // Follow a retreating opponent between swings. Reserve the distance
    // they can move during the next windup, without stepping into danger.
    const track=v.observed
    if(!d||!track?.speed||track.life!==v.life||t-track.at>.15||g.concealed(v,u.team))return
    const dir={x:(v.x-u.x)/d,y:(v.y-u.y)/d}
    const speed=track.speed*(track.dx*dir.x+track.dy*dir.y)
    if(speed<=0)return
    const windup=meleeActions.timings[u.hero.id].contact/(1000*attackRate(u,t))
    const distance=Math.min(d-1.25,d+speed*(Math.max(0,u.next-t)+windup)-g.attackReach(u,Math.max(t,u.next||0)))
    if(distance<=0)return
    const step=Math.min(distance,g.walkSpeed(u,dir)*dt)
    const x=u.x+dir.x*step,y=u.y+dir.y*step
    if(unsupported(g,u,x,y)||g.warnings.some(w=>w.team!==u.team&&imminent(g,u,w)&&
      insideWarning(w,{x,y},.15)&&visibleWarning(g,w,u)))return
    g.walk(u,dir,dt,distance)
    return
  }
  const reach=g.attackReach(u,t)
  const gap=(wave||waiting?reach-.5:reach*(level==='Hard'?.72:.62))-d
  makeSpace(g,u,v,d,dt,gap,wave)
}

// Spikemail can make the next ready swing lethal. Keep the target in
// reach while opening the gap, even if there is no prior attack animation.
export function waitOutCounter(g,u,v,d,dt){
  if(opponentLevel(g,u)==='Easy')return
  makeSpace(g,u,v,d,dt,g.attackReach(u)-.5-d)
}

// Kiting uses direct steps, bypassing the field checks in walkTo.
// Keep the usual sight and reaction window. From inside a field allow
// an outward or tangential step, even if one step won't clear it.
function kiteFields(g,u,dt){
  let rings
  for(const f of g.pulseFields){
    const gap=dist(u,f)
    if(gap>f.radius+3||!visibleField(g,u,f)||!reacted(g,u,f,dt)||fieldContact(u,f)==null)continue
    const range=Math.min(f.radius+.15,gap-1e-7)
    if(range>0)(rings??=[]).push({x:f.x,y:f.y,range})
  }
  return rings
}

function makeSpace(g,u,v,d,dt,gap,wave){
  if(gap<=0)return
  const others=g.heroes.filter(e=>e!==v&&e.hp&&e.team!==u.team&&
    Math.hypot(e.x-u.x,e.y-u.y)<e.range+3&&!g.concealed(e,u.team))
  const away=Math.atan2(u.y-v.y,u.x-v.x)
  let best=.05,heading
  const length=wave?Math.min(1.2,gap,g.attackReach(u)-dist(u,wave)):Math.min(1.2,gap)
  if(length<=0)return
  const fields=kiteFields(g,u,dt)
  for(const turn of fields?[0,1,-1,2,-2,3,-3]:[0,1,-1,2,-2]){
    const angle=away+turn*Math.PI/6
    const dir={x:Math.cos(angle),y:Math.sin(angle)}
    const probe={x:u.x,y:u.y}
    let safe=true
    for(let i=0;i<3;i++){
      travel(probe,dir,length/3)
      if(fields?.some(f=>crossesRing(u,probe,f))||unsupported(g,u,probe.x,probe.y)||g.warnings.some(w=>w.team!==u.team&&
        imminent(g,u,w)&&insideWarning(w,probe,.15)&&visibleWarning(g,w,u))){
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
    // Equal sideways steps should keep the same direction around a field.
    if(score>best+1e-8){best=score;heading=dir}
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
  // A quill can outrange a marksman. Stay inside basic attack reach
  // instead of repeatedly stepping out and chasing back in.
  const gap=Math.min(v.range+.35,g.attackReach(u)-.1)-d
  if(gap<=0)return
  const step=Math.min(gap,g.walkSpeed(u,heading)*dt)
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
