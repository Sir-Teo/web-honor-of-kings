import {fork} from './unit.js'
import {attackPositions} from './attack-positions.js'
import {committedMove} from './strike-motion.js'
import {staffMark,nimbusLanding} from './wukong.js'
import {basicBlocked} from './strikes.js'
import {criticalStep,criticalMultiplier} from './attack-limits.js'
import {thrustSlow} from './ying-stats.js'
import {pendingFlurry,spearPower} from './ying.js'
import {wildfireSweep} from './ying-timing.js'
import {dist} from './kits.js'
import {blastPoint,projectileStride,strideSamples} from './stride.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {enemyDistance,targetable} from './targeting.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {arcPower,isolatedPower,swingActive,swingInReach} from './melee.js'
import {boxArea,axeExtension,swingBox} from './melee-area.js'
import {meleeActions} from './assets/melee-actions.js'
import {swingContact} from './swing-contact.js'
import {enhancedDamage,punchBox} from './devara.js'
import {punchContacts} from './thunder-preview.js'

// Threats use the same committed movement as the attack preview. Never
// inherit a dash on a substitute Flash landing or predict a future input.
// Devara releases inside the hero loop, so use the actual attacker's slot.
function contactMotion(g,u,h,body,viewer,punch=false){
  const moving=e=>e.team!==u.team&&e.hp&&!e.retired&&(e.nimbus||committedMove(e,g.time))
  if(!g.heroes.some(e=>moving(e)&&!g.concealed(e,viewer)))return
  const paths=attackPositions(g,u,false,{observer:viewer===u.team?u:h,attacker:u})
  const position=punch?paths.punch:paths.point
  return (e,at)=>e===body&&body!==h?body:position(e,at)
}

// A primary lock must survive until contact, even to hit somebody else
// beside it. Use only visible bodies to forecast isolation and crit order.
// Keep the actual target for life checks and attack ownership. A Flash
// preview can supply a different position for contact and vision checks.
export function swingThreat(g,h,s,add,body=h,viewer=h.team,positions){
  const {u,v}=s,t=g.time,primary=h===v
  const lock=primary?body:positions?.lock??v
  if(!primary&&s.arcYaw==null&&!s.hammer)return
  if(s.done||u.retired||u.team===h.team||
    !swingActive(s,t)||!targetable(v,t)||g.concealed(u,viewer)||g.concealed(lock,u.team)||g.concealed(v,viewer))return
  const dash=u.tempestDash,at=impactTime(t,s.meleeAt-t)
  // Ying can walk while an ordinary attack is still winding up.
  const origin=dash?.shot===s?dash.to:u.chargeDash?.shot===s?u.chargeDash.to:
    u.staffDash?.target===v?u.staffDash.to:positions?.walk??
      (u.hero.id===538&&viewer===h.team?blastPoint(g,h,u,at-t):u)
  const point=contactMotion(g,u,h,body,viewer)
  let power=s.damage,secondary=false
  if(primary&&u.hero.id===167)power+=staffMark(u,v,at)?.damage||0
  const yaw=s.hammer?.yaw??s.arcYaw
  let others
  if(yaw!=null){
    const box=s.hammer?meleeActions.boxes.hammer:s.arcBox??swingBox(u,u.action,s.empowered)
    const plan={origin,dir:{x:Math.sin(yaw),y:Math.cos(yaw)},reach:s.reach,
      tempest:dash?.shot===s,staff:u.staffDash?.target===v,...boxArea(box,axeExtension(u,s.reach))}
    const contact=swingContact(g,u,lock,plan,at,{viewer,start:u.attackAt,point})
    if(!contact.connects)return
    others=contact.targets
  }else if(!swingInReach(s,origin,point?point(lock,at):lock))return
  if(!primary&&s.hammer){
    if(!others?.includes(body))return
    power=s.hammer.damage
    secondary=true
  }else if(!primary||u.hero.id===193&&s.arcYaw!=null){
    if(primary)power=isolatedPower(s,others)
    else{
      if(!others.includes(body))return
      let charge=u.critCharge
      for(const e of others){
        const hit=arcPower(s,e,at,charge)
        if(e===body){power=hit.damage;break}
        charge=hit.charge
      }
    }
  }
  const pure=u.hero.id===123&&u.enchant>at
  add({at,u,power,source:s,melee:true,secondary,pure,silence:s.valiant,requiresContact:true,attackPoint:origin})
}

// Each pass scans until its own closing tick. Keep the original spear
// heading, but advance the attacker along the last visible walking path.
function flurryThreat(g,u,h,f,add,body){
  const t=g.time,track=projectileStride(g,h,u)
  const tick=at=>Math.ceil((at-t-1e-8)*tickRate)
  const count=tick(f.end)-1
  if(count<1)return
  // A bot checking during the movement pass may still see Ying before
  // this tick's walk. Otherwise the first scan uses her current position.
  const pending=g.nextWalker!=null&&g.units.indexOf(u)>=g.nextWalker
  const walks=pending?count:count-1
  const radius=strikeRange(f.form)+1e-8
  const range=radius+(track?.speed??0)*walks/tickRate
  const point=contactMotion(g,u,h,body,h.team)
  const reach=e=>point&&e.hero?Infinity:range
  if(enemyDistance(u,body,u,reach(body),f.end)<0||!point&&!track&&!coversStrike(f.form,u,f.v,body))return
  const bodies=g.units.filter(e=>enemyDistance(u,e,u,reach(e),f.end)>=0&&!g.concealed(e,h.team))
  const points=track&&strideSamples(u,track,Array.from({length:count},(_,i)=>({n:i+(pending?2:1)})))
  let charge=u.critCharge,grounded
  for(const [j,pass] of f.windows.entries()){
    const first=Math.max(1,tick(pass.at)),end=tick(pass.end)
    if(first>=end)continue
    // A preview must not consume live hits. Flash moves a copy of h
    // into the same unit slot, preserving its history and crit order.
    const remaining=bodies.filter(e=>!pass.seen.has(e===body?h:e))
    let left=remaining.length
    for(let n=first;n<end&&left;n++){
      const at=advanceTime(t,n/tickRate),origin=points?points[n-1]:u
      let waiting=false
      for(let i=0;i<remaining.length;i++){
        const e=remaining[i]
        if(!e)continue
        if(e.untargetableUntil>at){waiting=true;continue}
        const p=grounded?.get(e)??(point?point(e,at):e)
        if(enemyDistance(u,e,origin,radius,at,p)<0||!coversStrike(f.form,origin,f.v,p))continue
        // A damaging pass interrupts Nimbus before the next walk. The
        // remaining passes can hit the rider again at the safe landing.
        if(e.nimbus&&e.recall&&!(grounded?.has(e)||g.practice?.guard.has(e)||basicBlocked(u,e,at)))
          (grounded??=new Map()).set(e,nimbusLanding(g,e,at))
        remaining[i]=null
        left--
        const step=criticalStep(u,e,charge)
        charge=step.charge
        if(e!==body)continue
        const power=spearPower(u,h,f.n,j)*(step.critical?criticalMultiplier(u):1)
        const slow=f.n===2&&j===2?thrustSlow:0
        add({u,at,power,source:pass,melee:true,flurry:f.form.name,attackPoint:origin,slow,slowAfterDamage:!!slow})
      }
      if(!points&&!point&&!waiting)break
    }
  }
}

// Wildfire rolls critical hits in contact order. A Flash copy occupies
// the same slot as the real hero and shares its one-hit history.
function wildfireThreat(g,u,h,fire,add,body){
  if(fire.seen.has(h)||!fire.origin&&!fire.uninterrupted())return
  const {form,v}=fire
  let at=impactTime(g.time,fire.launch-g.time)
  const origin=fire.origin??blastPoint(g,h,u,at-g.time)
  const area={lo:Math.max(0,fire.previous+form.lo),hi:form.reach,width:form.width}
  const point=contactMotion(g,u,h,body,h.team)
  if(!point&&!coversStrike(area,origin,v,body))return
  const range=strikeRange(area)+1e-8
  const bodies=g.units.filter(e=>e.team!==u.team&&e.hp&&!fire.seen.has(e)&&
    (point&&e.hero||coversStrike(area,origin,v,e))&&!g.concealed(e,h.team))
  let charge=u.critCharge,previous=fire.previous
  for(;;){
    const scan=wildfireSweep(fire,at,previous)
    for(let i=0;i<bodies.length;i++){
      const e=bodies[i]
      if(!e)continue
      const p=point?point(e,at):e
      if(enemyDistance(u,e,origin,range,at,p)<0||!coversStrike(scan,origin,v,p))continue
      const step=criticalStep(u,e,charge)
      charge=step.charge
      bodies[i]=null
      if(e!==body)continue
      // Apply missing-health scaling after earlier hits and healing.
      const power=spearPower(u,h,3,0,h.max)*(step.critical?criticalMultiplier(u):1)
      add({u,at,power,source:fire,melee:true,wildfire:true})
      return
    }
    if(scan.hi>=form.reach-1e-8)return
    previous=scan.travel
    at=advanceTime(at,1/tickRate)
  }
}

// A lane forecast supplies private positions for the soldier and its
// primary lock. Keep the original target for life and ownership checks.
export function punchThreat(g,u,h,add,body=h,viewer=h.team,lock){
  const a=u.thunderWindup
  lock??=a?.v===h?body:a?.v
  if(!a?.melee||!a.v?.hp||a.life!==a.v.life||u.stun>g.time||u.action!==a.action||
    g.concealed(u,viewer)||g.concealed(lock,u.team)||g.concealed(a.v,viewer))return
  const secondary=a.v!==h
  const plan={t:u.attackAt,release:a.at-u.attackAt,enhanced:a.enhanced,
    dir:{x:Math.sin(a.yaw),y:Math.cos(a.yaw)},...boxArea(punchBox(a.enhanced))}
  const point=contactMotion(g,u,h,body,viewer,true)
  const hit=punchContacts(g,u,lock,plan,{viewer,point})
  if(!hit||hit.interrupted||(secondary?!hit.targets.includes(body):hit.lost))return
  const {at}=hit
  if(a.enhanced)add({at,u,power:enhancedDamage(u),magic:true,source:a,melee:true,secondary})
  add({at,u,power:a.power,source:a,melee:true,secondary})
}

// These attacks stay on the actor until their own contact event. A
// Tempest strike only joins the shot list on its final simulation tick.
export function pendingMelee(g,h,add,body=h){
  for(const u of g.heroes){
    if(u.team===h.team||!u.hp||u.retired)continue
    if(u.hero.id===538){
      const f=pendingFlurry(u,g.time)
      if(f&&!g.concealed(u,h.team))flurryThreat(g,u,h,f,add,body)
      for(const job of g.queue??[]){
        if(job.u===u&&job.life===u.life&&job.fn?.wildfire&&!g.concealed(u,h.team))
          wildfireThreat(g,u,h,job.fn.wildfire,add,body)
      }
    }
    const dash=u.tempestDash
    if(dash?.shot&&dash.life===u.life&&u.action==='Spell2_1')swingThreat(g,h,dash.shot,add,body)
    if(u.thunderWindup?.melee)punchThreat(g,u,h,add,body)
  }
}

// An attack aimed at another unit can also cross a rider's route.
export function hasPendingMelee(g,h){
  return g.shots.some(s=>!s.done&&s.meleeAt!=null&&s.u.team!==h.team)||
    g.heroes.some(u=>u.team!==h.team&&(u.tempestDash?.shot||
      u.thunderWindup?.melee||u.hero.id===538&&(pendingFlurry(u,g.time)||
        g.queue?.some(job=>job.u===u&&job.fn?.wildfire))))
}

// Reuse the damage forecast's contact boxes, locks and release ticks.
// Only substitute the hero in area queries. Keep the real team vision
// when checking whether an attacker can be shown.
export function meleeLanding(g,h,point){
  if(!hasPendingMelee(g,h))return
  function first(scene,body){
    let earliest,count
    function add(hit){
      const {at}=hit
      if(!(hit.power>0)||h.invulnerable>at||h.untargetableUntil>at||
         !hit.magic&&!hit.pure&&h.immune>at)return
      if(!earliest||at<earliest.at){earliest=hit;count=1}
      else if(hit.flurry&&hit.u===earliest.u&&hit.flurry===earliest.flurry)count++
    }
    pendingMelee(scene,h,add,body)
    for(const s of g.shots)if(s.meleeAt!=null)swingThreat(scene,h,s,add,body)
    if(earliest)return {at:earliest.at,name:earliest.wildfire?'Wildfire':earliest.flurry,count}
  }
  const body=Object.assign(fork(h),{x:point.x,y:point.y,recall:0})
  const scene=Object.create(g)
  scene.units=g.units.map(e=>e===h?body:e)
  scene.concealed=g.concealed.bind(g)
  const after=first(scene,body)
  if(after){
    const label='In '+(after.name||'melee reach')+(after.count>1?' ×'+after.count:'')
    return {clear:false,at:after.at,label}
  }
  const stay=first(g,h)
  if(stay&&(!h.recall||h.recall>=stay.at-1e-8))
    return {clear:true,at:stay.at,label:'Clears '+(stay.name||'melee')}
}
