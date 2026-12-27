import {chargeCandidate,chargeDamage,chargeLanding,chargeReach} from './arthur.js'
import {chargeDistance,chargeWindow,chargeContact} from './arthur-timing.js'
import {arthurPosition,arthurRelease} from './arthur-release.js'
import {advanceTime,impactCountdown,impactTime,tickRate} from './match-clock.js'
import {skillDelay} from './skill-buffer.js'
import {directionalAttack,enemyDistance,targetable} from './targeting.js'
import {actionBlocked,attackTapWindow,basicDeadline,swingBlocked} from './attack-speed.js'
import {projectileStride,strideSamples} from './stride.js'
import {swingActive,swingInReach} from './melee.js'
import {attackParts} from './strikes.js'
import {tapPosition} from './attack-reach.js'
import {dashLanding} from './nav.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {curtainReady} from './weapons.js'

function removed(g,target,p,before){
  if(target.teleportGuards||g.practice?.guard.has(target))return false
  const hits=[]
  before(target,p,hit=>hits.push(hit))
  if(!hits.length)return false
  const events=target.hero?projectSequence(g,target,hits):farmHits(g,target,hits)
  return events.some(e=>e.blocked==='Recall'||e.hp===0&&!(target.hero&&curtainReady(target,e.hit.at)))
}

// Any eligible enemy inside the full attack circle suppresses the free
// dash, even behind the aim arrow. Resolve the circle at cast time.
export function chargeAim(g,v,manual){
  const {player:u,time:t}=g
  if(!u.hp||g.botPlayer||g.replay||g.winner!=null||u.teleport||!u.ranks[0]||
     u.cd[0]>t||u.mana<u.hero.cost[0])return
  const delay=skillDelay(g,0)
  if(delay&&(!delay.queue||!delay.ticks))return
  const n=delay?.ticks??0,at=advanceTime(t,n/tickRate)
  const {origin,before}=arthurRelease(g,at)
  const targets=[],trails=[]
  for(const target of g.units){
    if(!target.hp||target.team===u.team||target.retired)continue
    const p=arthurPosition(g,target,n)
    const inside=enemyDistance(u,target,origin,chargeReach,at,p)>=0
    if(!inside&&(p===target||enemyDistance(u,target,origin,chargeReach,at)<0))continue
    if(!chargeCandidate(g,u,target)||n&&removed(g,target,p,before))continue
    if(p!==target)trails.push({target,p,inside})
    if(inside)targets.push(target)
  }
  const path=manual&&!targets.length?{origin,end:dashLanding(origin,v,chargeDistance),distance:chargeDistance}:undefined
  const hint=targets.length?'No dash · Attack within '+chargeWindow+'s':
    path?'Dash · Attack within '+chargeWindow+'s':'Tap to prime · Drag to dash'
  const names=targets.map(e=>e.hero?.name??e.kind)
  const description=targets.length?'No dash · '+names.join(', ')+' in range · Attack within '+chargeWindow+'s':hint
  return {origin,targets,trails,path,hint,description}
}

// Charge is consumed at windup. The independent movement buff can
// outlive it, and the next playable attack tick can miss its deadline.
export function chargeStrikeGuide(g,hidden){
  const {player:u,input:i,time:t}=g
  if(!(u.charge>t)||!u.hp||g.botPlayer||g.replay||g.winner!=null||u.recall||
     u.moonUntil>t||u.stun>t||u.fearUntil>t||actionBlocked(g,u,t)||swingBlocked(u,t)||
     i.bufferedSkill||i.preview||i.aiming||i.cancel||i.precision||i.movePreview)return
  const at=impactTime(t,basicDeadline(u)-t)
  if(!(u.charge>at))return
  const target=directionalAttack(g,chargeReach,hidden)?.target
  if(!target)return
  // The endpoint locks at windup. During a short reservation the enemy
  // can move before that tick, or leave range before the attack starts.
  const available=basicDeadline(u)<=t+attackTapWindow+1e-8
  const n=Math.round((at-t)*tickRate)
  const track=available&&n>1&&g.settings.leadAim&&projectileStride(g,u,target)
  const steps=track?strideSamples(target,track,Array.from({length:n},(_,i)=>({n:i+1}))):undefined
  const point=steps?.at(-1)??target
  const origin=tapPosition(g,target,at,1,steps)
  if(!origin&&!track)return
  const leaving=!origin
  const landing=leaving?undefined:chargeLanding(origin,point)??origin
  const mode=i.bufferedAttack?.mode??i.attackMode
  const description='Charged strike · '+(target.hero?.name??target.kind)+' · '+chargeContact+'s windup'
  return {origin,target,landing,mode,description,available,windup:at,leaving,point}
}

// Silence is checked after damage and weapon effects. Breaking the beam
// shield can remove its immunity during this very swing.
function resistsSilence(g,target,landing,at,shot){
  if(!(target.indomitable>at))return false
  if(target.hero.id!==142||!target.shield||target.indomitable!==target.shieldUntil)return true
  const u=g.player,hits=[]
  attackParts({time:at},u,target,target.hp,(power,magic,secondary)=>{
    if(power)hits.push({u,at,power,magic,secondary,melee:!secondary,silence:true,attackPoint:landing})
  },()=>true,()=>{},!shot||!!shot.roll,shot?.damage??chargeDamage(u))
  return !!projectSequence(g,target,hits).at(-1)?.controlImmune
}

// Follow the committed shot independently of the buff, which was consumed
// at windup. Point-blank hits have a shot but no movement record.
export function chargeStrikeTimer(g,hidden,ready){
  const {player:u,input:i,time:t}=g
  if(g.settings.attackTiming===false||!u.hp||g.replay||g.botPlayer||g.winner!=null||
     i.preview||i.aiming||i.precision||i.cancel||i.movePreview)return
  let shot
  if(!ready){
    if(!(u.attackAt+chargeContact>t))return
    shot=u.chargeDash?.shot??g.shots.find(s=>s.u===u&&s.valiant&&!s.done)
    if(!shot||shot.done||!swingActive(shot,t)||!targetable(shot.v,t,shot.life))return
  }else if(!ready.available)return
  const target=shot?.v??ready.target
  if(!target.hero||hidden.has(target)||g.concealed(target,u.team))return
  const at=shot?impactTime(t,shot.meleeAt-t):advanceTime(ready.windup,chargeContact)
  const landing=shot?u.chargeDash?.to??u:ready.landing
  const point=ready?.leaving?ready.point:arthurPosition(g,target,Math.round((at-t)*tickRate))
  const miss=!landing||!swingInReach(shot??{reach:u.range},landing,point)
  const blocked=ready?.leaving?'Leaving range':miss?'Miss':
    target.recall&&target.recall<at-1e-8?'Recall':
    target.teleportGuards||g.practice?.guard.has(target)?'Guarded':
    target.immune>at||target.invulnerable>at?'Immune':undefined
  const control=!blocked&&resistsSilence(g,target,landing,at,shot)
  const title=blocked||(control?'No silence':'Strike')
  const label=ready?.leaving?title:title+' · '+(shot?impactCountdown(at,t):chargeContact+'s')
  const color=miss?'#ffab94':blocked||control?'#b5d9ec':'#ffda72'
  const detail=blocked||(control?'Control immune':'Silence on hit')
  const description=ready?ready.description+' · '+detail:'Charged strike · '+target.hero.name+' · '+label+(!blocked?' · '+detail:'')
  return {target,at,point,miss,label,color,description,mode:ready?.mode}
}
