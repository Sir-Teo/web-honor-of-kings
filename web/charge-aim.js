import {skillCost} from './skill-mana.js'
import {minionReach} from './lane-impact.js'
import {chargeCandidate,chargeLanding,chargeReach} from './arthur.js'
import {chargeDistance,chargeWindow,chargeContact} from './arthur-timing.js'
import {arthurPosition,arthurRelease} from './arthur-release.js'
import {advanceTime,impactCountdown,impactTime,tickRate} from './match-clock.js'
import {skillDelay} from './skill-buffer.js'
import {directionalAttack,enemyDistance,targetable} from './targeting.js'
import {actionBlocked,attackTapWindow,basicDeadline,swingBlocked} from './attack-speed.js'
import {swingActive,swingInReach} from './melee.js'
import {strikeForecast} from './charge-forecast.js'
import {tapPosition,tapSteps} from './attack-reach.js'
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
     u.cd[0]>t||u.mana<skillCost(u,0))return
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
  // Reuse the Last Hit march so a doomed reservation cannot still
  // advertise a dash, or point at the soldier's old position.
  const wave=available&&target.kind==='minion'?minionReach(g,target,1,n):undefined
  if(wave?.escape)return
  const steps=available&&!wave?tapSteps(g,target,n):undefined
  const point=wave?.point??steps?.at(-1)??target
  const origin=wave?.origin??tapPosition(g,target,at,1,steps)
  if(!origin&&!steps)return
  const leaving=!origin
  const landing=leaving?undefined:chargeLanding(origin,point)??origin
  const mode=i.bufferedAttack?.mode??i.attackMode
  const description='Charged strike · '+(target.hero?.name??target.kind)+' · '+chargeContact+'s windup'
  return {origin,target,landing,mode,description,available,windup:at,leaving,point}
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
  const projected=ready?.leaving?ready.point:arthurPosition(g,target,Math.round((at-t)*tickRate))
  const guarded=target.teleportGuards||g.practice?.guard.has(target)
  const forecast=landing&&!guarded?strikeForecast(g,target,ready,shot,landing,at,projected):undefined
  const point=forecast?.point??projected
  const miss=forecast?.miss??(!landing||!swingInReach(shot??{reach:u.range},landing,point))
  const protection=guarded?'Guarded':target.immune>at||target.invulnerable>at?'Immune':undefined
  const blocked=ready?.leaving?'Leaving range':forecast?.finish??(miss?'Miss':forecast?.blocked??protection)
  const control=forecast?.control
  const title=blocked||(control?'No silence':'Strike')
  const total=forecast?.loss>0?'−'+Math.round(forecast.loss)+' HP':forecast?.absorbed?'Shielded':undefined
  const combo=ready&&forecast?.combined&&!blocked&&!control&&total
  const wait=forecast?.whirlFinish?impactCountdown(forecast.whirlFinish,t):shot?impactCountdown(at,t):chargeContact+'s'
  const label=combo?'Whirl + Strike · '+total:ready?.leaving?title:title+' · '+wait
  const color=miss||forecast?.finish?'#ffab94':blocked||control?'#b5d9ec':'#ffda72'
  const detail=blocked||(control?'Control immune':'Silence on hit')
  let description=ready?ready.description+' · '+detail:'Charged strike · '+target.hero.name+' · '+label+(!blocked?' · '+detail:'')
  if(total)description+=' · '+(forecast.combined?'Whirl + Strike · ':forecast.onlyWhirl?'Whirl · ':'')+total
  return {target,at,point,miss,label,color,description,mode:ready?.mode,forecast,committed:!!shot}
}
