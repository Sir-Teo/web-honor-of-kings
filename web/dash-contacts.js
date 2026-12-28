import {advanceTime,tickRate} from './match-clock.js'
import {inSight} from './vision.js'
import {advanceFrames,advanceContact,shroudGuardEnd} from './wukong.js'
import {dashLanding} from './nav.js'
import {leapBox,stompRadius,cleaveRadius,dianPoint} from './dian-motion.js'
import {tempestPathWarning} from './tempest-contacts.js'
import {splitPath} from './split-danger.js'
import {strikePoint,strikeBox,strikeStep,advanceCursor} from './gao-motion.js'
import {coversStrike} from './strike-shapes.js'
import {sweepPoint,sweepStrip} from './dash-sweep.js'
import {chase,cloudStrips,moonslash} from './ying-timing.js'
import {defenseMotion} from './homing-arrival.js'
import {controlDuration} from './boots.js'
import {starPass,starburn,starLaunch} from './starburn.js'
import {ramPower} from './lian-po.js'
import {dashDuration,dashTravel,thunderPoint} from './devara-motion.js'
import {thunderBox} from './devara.js'

// Forecast only released, visible moves. Cloudchaser's slash outlives
// its movement, but retains the dash's one-hit history and original aim.
export function dashPath(g,u,h,position){
  if(u.strike)return gaoPath(g,u.strike,h,false)
  const cloud=u.cloudStrike,thunder=u.lightningDash
  const d=cloud||thunder||((u.hero?.id===105||u.sweepDash?.kind==='advance')&&u.sweepDash)
  if(!d||!u.hp||u.team===h.team||u.retired||d.seen.has(h))return
  if(!thunder&&(d.life!==u.life||(d===u.sweepDash?d.action!==u.action:u.walkFrom!==d.end)))return
  if(g.concealed(u,h.team)||!inSight(g,u,h.team,h))return
  if(d.kind==='advance'){
    const frames=advanceFrames(g,u,h,d)
    if(frames.length)return {u,slot:1,power:d.power,secondary:true,source:d,frames,name:u.hero.skills[1][0]}
    return
  }
  const frames=[],t=g.time
  const start=thunder?d.at:d.wave.start
  const end=cloud?start+chase.active:thunder?start+dashDuration:d.end
  let from=thunder?Math.hypot(u.x-d.start.x,u.y-d.start.y):cloud?d.previous:d.wave.end
  for(let n=1;n<=Math.ceil((end-t)*tickRate-1e-8);n++){
    const at=advanceTime(t,n/tickRate)
    if(u.stun>at||cloud&&at>=end-1e-8)break
    const age=at-start
    if(thunder){
      const [back,front,width]=thunderBox,to=dashTravel(d.length,age)
      const point=thunderPoint(d.start,d.end,d.length,age,{})
      frames.push({at,n,point,origin:d.start,v:d.dir,lo:from+back,hi:to+front,width})
      from=to
    }else if(cloud){
      const next=d===u.sweepDash?sweepPoint(d,at):d.wave.end
      const {travel,trail,slash}=cloudStrips(d,from,next,age)
      if(trail)frames.push({at,n,point:next,...trail})
      if(slash)frames.push({at,n,point:next,...slash})
      from=travel
    }else{
      const next=sweepPoint(d,at)
      if(next===d.wave.p)continue
      frames.push({at,n,point:next,...sweepStrip(d,from,next)})
      from=next
    }
  }
  if(!frames.length)return
  const slot=cloud?1:0,stun=u.hero.id===105
  const path={u,slot,stun,magic:!!thunder,power:stun?ramPower(d.base,u,h):d.power,
    source:d,frames,name:u.hero.skills[slot][0]}
  // Each dash can hit once. Sample the target before each movement tick,
  // including late entry into Cloudchaser’s wider closing slash.
  const walk=position||defenseMotion(g,h)
  if(walk){
    path.tracked=true
    path.contact=dashContact(path,h,walk)
  }
  return path
}

// Spear hits scan before walking. Change only the private
// runner after a contact. A block preserves speed and a burn bypasses
// Shroud, but still respects the guard left behind by a blocked strike.
function spearMotion(g,h,position){
  const runner=!position&&h===g.player&&Object.create(h)
  const walk=position||runner&&defenseMotion(g,h,undefined,runner)
  if(!walk)return false
  return path=>{
    path.tracked=true
    path.contact=dashContact(path,h,walk)
    if(!runner||!path.contact)return
    const {at}=path.contact
    if(runner.invulnerable>at)return
    if(!path.burn&&runner.shroud>at){
      runner.shroud=0
      runner.invulnerable=shroudGuardEnd(at)
      return
    }
    if(path.launch&&!(runner.indomitable>at))
      runner.stun=Math.max(runner.stun||0,advanceTime(at,path.launch*controlDuration(h,at)))
    if(path.magic||!(runner.immune>at)){
      runner.lastFight=at
      runner.combatUntil=at+5
    }
  }
}

// A Starburn pass has its own one-hit history. Future scans disappear
// as soon as a Spin cuts the dash short. Never look ahead at drill inputs.
export function starPaths(g,u,h,include,position){
  const s=u.star
  if(!s?.hit||!u.hp||u.team===h.team||u.retired||s.life!==u.life||
     g.concealed(u,h.team)||!inSight(g,u,h.team,h))return
  const track=spearMotion(g,h,position)
  const step=age=>Math.max(1,Math.ceil((s.start+age-g.time)*tickRate-1e-8))
  function frame(n,origin,area){
    const at=advanceTime(g.time,n/tickRate)
    return {at,n,point:s.preview(s,at),origin,v:s.dir,...area}
  }
  function warn(frames,name,stun){
    if(!frames.length)return
    const path={u,source:s,star:true,spear:true,slot:2,frames,name,stun,launch:stun?starLaunch:0,
      power:stun?s.main:s.main/2}
    if(track)track(path)
    include(path)
  }
  function scan(returning,age){
    // The return clears the outward pass's seen set on launch.
    if((!returning||s.returning)&&s.seen.has(h))return
    const area=starPass(s,returning),frames=[]
    for(let n=step(age),end=step(age+starburn.active);n<end;n++)frames.push(frame(n,s.origin,area))
    warn(frames,returning?'Return':'Starburn',true)
  }
  if(!s.returning)scan(false,starburn.windup)
  for(let j=s.stabs;j<starburn.stabs.length;j++)
    warn([frame(step(starburn.stabs[j]),s.tip,starburn.stab)],'Stab',false)
  scan(true,starburn.back)
}

// Advance a private cursor from the last scanned point. After landing,
// the last box stays fixed even if the caster is moved or stunned.
function gaoPath(g,p,h,landed){
  const {u}=p
  if(!u.hp||u.team===h.team||u.retired||p.life!==u.life||p.seen.has(h)||
     g.concealed(u,h.team)||!inSight(g,u,h.team,h))return
  const frames=[],cursor={x:p.x,y:p.y,left:p.left,v:p.v,front:p.front,width:p.width}
  for(let n=1;;n++){
    const at=advanceTime(g.time,n/tickRate)
    if(at+1e-8>=p.until||!landed&&u.stun>at)break
    if(at+1e-8<p.launch)continue
    const point=landed?p.end:strikePoint(p,at)
    const length=landed?0:strikeStep(cursor,point)
    frames.push({at,n,point:landed&&!u.strike?u:point,...strikeBox(cursor,length)})
    if(at+1e-8>=p.finish){
      landed=true
      cursor.x=p.end.x;cursor.y=p.end.y
    }else advanceCursor(cursor,length)
  }
  if(frames.length)return {u,slot:2,power:p.power,source:p,frames,
    requiresContact:true,name:u.hero.skills[2][0]}
}

export const queuedDashHero=id=>id===129||id===153||id===193||id===538

function spearPath(g,{u,life,at,fn},h,source){
  const burn=!!fn.spearBurn,cut=fn.cut??source
  if(u.team===h.team||!u.hp||u.retired||life!==u.life||!burn&&cut.seen.has(h))return
  // A visible caster gives away the aim of each weapon strike. Once
  // lit, the fire stays visible at either endpoint even if Ying leaves.
  if(source.lit){
    if(!inSight(g,source.origin,h.team,h)&&!inSight(g,source.end,h.team,h))return
  }else if(g.concealed(u,h.team)||!inSight(g,u,h.team,h))return
  const {origin,v,radius,cos}=source,frames=[]
  const area=fn.cut?{lo:moonslash.lo,hi:moonslash.hi,width:moonslash.width}:{radius,cos}
  for(let n=Math.max(1,Math.ceil((at-g.time)*tickRate-1e-8));;n++){
    const tick=advanceTime(g.time,n/tickRate)
    if(!burn&&tick+1e-8>=cut.until)break
    frames.push({n,at:tick,origin,v,...area,point:u})
    if(burn)break
  }
  if(!frames.length)return
  if(fn.cut)return {u,source,slot:0,frames,spear:true,stun:cut.first,launch:cut.first?moonslash.launch:0,
    power:source.power,name:u.hero.skills[0][0]}
  return {u,source,slot:2,frames,spear:true,power:burn?source.burn:source.power,magic:burn,
    burn,name:burn?'Burn':source.circle?'Spin':'Sweep'}
}

// These contacts run in the combat queue, including the delay between
// landing and striking. A second skill can start before the last scan.
export function queuedDashPaths(g,h,include,position){
  let track
  for(const job of g.queue){
    const path=queuedDashPath(g,job,h)
    if(!path)continue
    if(path.spear){
      track??=spearMotion(g,h,position)
      if(track)track(path)
    }
    include(path)
  }
}

function queuedDashPath(g,job,h){
  const source=job.fn.field
  if(source?.kind==='spearFire'||source?.kind==='moonslash')return spearPath(g,job,h,source)
  if(source?.kind==='tempest')return tempestPathWarning(g,job,h,source)
  if(source?.kind==='gao')return gaoPath(g,source.strike,h,true)
  if(source?.kind==='split'||source?.kind==='shadow')return splitPath(g,job,h,source)
  if(source?.kind!=='dian')return
  const {u}=job,{area,slot,power,seen,until}=source
  if(u.team===h.team||!u.hp||u.retired||job.life!==u.life||seen.has(h)||
     g.concealed(u,h.team)||!inSight(g,u,h.team,h))return
  const melee=slot===0
  let visibleLock
  if(source.lock){
    const {lostTarget,cleave}=source.lock,{shot}=cleave,v=shot.v
    if(lostTarget||u.stun>g.time||!v.hp||v.life!==shot.life||g.concealed(v,h.team))return
    // Flash into brush can break the primary lock. Bystanders moving
    // into cover cannot change the visibility of the marked unit.
    if(v===h)visibleLock=p=>!g.concealed(p===h?h:Object.assign(Object.create(h),p),u.team)
    else if(g.concealed(v,u.team))return
  }
  const first=Math.max(1,Math.ceil((job.at-g.time)*tickRate-1e-8))
  const frames=[]
  let origin=source.center||area?.center
  for(let n=first;;n++){
    const at=advanceTime(g.time,n/tickRate)
    if(at+1e-8>=until)break
    const m=u.dianMotion
    const point=m?dianPoint(m,at):u
    origin??=point
    // Physical immunity prevents a stomp contact entirely. On expiry
    // the same hero may still enter a later scan. Fury deals true damage.
    // A cleave spends its one contact even against a physical guard.
    if(slot===1&&h.immune>at)continue
    if(area)frames.push({at,n,origin,point,v:area.dir,...leapBox})
    else{
      const x=h.x-origin.x,y=h.y-origin.y,d=Math.hypot(x,y)
      const v=d?{x:y/d,y:-x/d}:{x:1,y:0}
      frames.push({at,n,origin,point,v,radius:melee?cleaveRadius:stompRadius,cos:-1})
    }
  }
  if(frames.length)return {u,slot,power,source,frames,melee,visibleLock,
    name:melee?'Cleave':u.hero.skills[slot][0],pure:!!area,requiresContact:!area}
}

// An untargetable body can still enter a later box. Immunity and spell
// shields instead consume the contact, even when no damage gets through.
export function dashContact(path,h,point=h){
  if(path.visibleLock&&!path.visibleLock(point))return
  for(const f of path.frames){
    if(h.untargetableUntil>f.at)continue
    if(path.source.kind==='advance'){
      const distance=advanceContact(f,point)
      if(distance!=null)return {...f,point:dashLanding(f.origin,f.v,distance)}
      continue
    }
    const target=typeof point==='function'?point(f.at):point
    if(!path.locked&&!coversStrike(f,f.origin,f.v,target))continue
    if(path.requiresContact&&h.immune>f.at)return
    return f
  }
}
