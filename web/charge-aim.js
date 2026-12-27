import {chargeCandidate,chargeLanding,chargeReach} from './arthur.js'
import {chargeDistance,chargeWindow,chargeContact} from './arthur-timing.js'
import {arthurPosition,arthurRelease} from './arthur-release.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {skillDelay} from './skill-buffer.js'
import {directionalAttack,enemyDistance} from './targeting.js'
import {actionBlocked,basicDeadline,swingBlocked} from './attack-speed.js'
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
     u.moonUntil>t||u.stun>t||actionBlocked(g,u,t)||swingBlocked(u,t)||
     i.bufferedSkill||i.preview||i.aiming||i.cancel||i.precision||i.movePreview)return
  const at=impactTime(t,basicDeadline(u)-t)
  if(!(u.charge>at))return
  const target=directionalAttack(g,chargeReach,hidden)?.target
  if(!target)return
  const origin=tapPosition(g,target,at)
  if(!origin)return
  const landing=chargeLanding(origin,target)??origin
  const mode=i.bufferedAttack?.mode??i.attackMode
  const description='Charged strike · '+(target.hero?.name??target.kind)+' · '+chargeContact+'s windup'
  return {origin,target,landing,mode,description}
}
