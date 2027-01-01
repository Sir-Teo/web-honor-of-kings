import {activeStorm,stormPool,stormEligible} from './xiao-qiao.js'
import {meteorHit,stormLimit,stormRadius,stormRelease,stormSearches} from './qiao-timing.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {halberdLandingPoint} from './lu-bu.js'
import {fallingMeteor,dodgesMeteor} from './meteor-contacts.js'
import {impactTime} from './match-clock.js'
import {enemyDistance} from './targeting.js'
import {previewWait} from './skill-buffer.js'
import {steering,steerBefore} from './ground-steering.js'
import {stridePositions,maxStrideSpeed} from './stride.js'
import {shroudGuardEnd} from './wukong.js'
import {projectSpellSequence} from './team-aid.js'
import {breezePoint} from './area-aim.js'
import {fanPreview} from './fan-aim.js'
import {minionMagicDamage} from './strikes.js'

// Snapshot only committed attacks. Queue order breaks ties between a
// placed wind, a falling meteor and a search. Fan travel follows the queue.
// Share one fan sweep across every target, even when drawing the HP labels.
export function stormContacts(g,u,storm){
  let fan
  const winds=new Map(),falls=[],cache=new Map()
  let searchOrder=Infinity
  for(const [order,{fn}] of g.queue.entries()){
    if(storm&&fn.storm===storm)searchOrder=Math.min(searchOrder,order)
    const zone=fn.breeze,fall=fn.meteor
    if(fall?.owner===u&&fallingMeteor(fall,g.time)){
      const at=impactTime(g.time,fall.start+fall.duration-g.time)
      falls.push({at,u,order,power:fall.power,source:fall,magic:true,spell:true})
    }
    if(!zone||winds.has(zone))continue
    const cast=u.windCast
    if(cast?.zone===zone&&cast.life===u.life)winds.set(zone,{power:cast.power,order})
    else if(zone.strike?.u===u)winds.set(zone,{power:zone.strike.power(),order})
  }
  return (e,at,landing=false)=>{
    if(!cache.has(e)){
      const hits=falls.filter(h=>h.source.target===e&&!dodgesMeteor(e,g.time,h.at))
      for(const [zone,{power,order}] of winds){
        const scan=breezePoint(g,e,zone)
        if(scan.at!=null)hits.push({at:scan.at,u,order,power,source:zone,magic:true,spell:true,stun:true})
      }
      if(u.fan){
        fan??=fanPreview(g,u,null,v=>g.concealed(v,u.team))
        const entry=fan.contacts.get(e)
        if(entry)for(const h of entry.hits)hits.push({...h,order:Infinity})
      }
      cache.set(e,hits.sort((a,b)=>a.at-b.at||a.order-b.order))
    }
    const order=landing?Infinity:searchOrder
    return cache.get(e).filter(h=>h.at<at||h.at===at&&h.order<order)
  }
}

// A committed hit can spend Shroud, finish a target, interrupt Recall
// or fill the last storm slot. Keep the live target and hit map intact.
function unavailable(g,e,storm,at,contacts){
  if(e.teleportGuards||g.practice?.guard.has(e))return false
  const hits=contacts(e,at)
  if(!hits.length)return e.recall>g.time&&e.recall<at-1e-8
  const fourth=f=>storm&&f.stormEnd===storm.end&&f.ordinal>=stormLimit
  if(!e.hero){
    let hp=e.hp
    for(const hit of hits){
      if(e.invulnerable>hit.at||e.untargetableUntil>hit.at)continue
      if(fourth(hit.source))return true
      hp-=minionMagicDamage(g,hit.u,e,hit.power,hit.at,hp)
    }
    return hp<=0
  }
  const {events,curtainUntil}=projectSpellSequence(g,e,hits)
  if(curtainUntil>at)return true
  for(const event of events){
    if(event.blocked==='Recall'||event.hp===0)return true
    if(event.blocked==='Shroud'&&shroudGuardEnd(event.hit.at)>at)return true
    if(!event.blocked&&fourth(event.hit.source))return true
  }
  return false
}

// Show the next selection only. A future random choice cannot be used
// to predict the following search or raise a warning for its victim.
export function meteorAim(g,u,opening=false){
  if(!u.hp||g.winner!=null||g.botPlayer||g.replay||u!==g.player||u.hero.id!==106||!u.ranks[2])return
  const storm=opening?undefined:activeStorm(g,u)
  if(!opening&&!storm)return
  const t=g.time,wait=storm?storm.next-t:previewWait(g,2)+stormRelease
  const at=impactTime(t,wait),lead=g.settings.leadAim
  const origin=steering(g,u)?steerBefore(g,u,at):u
  const position=lead&&stridePositions(g,u)
  const reach=stormRadius+(lead?maxStrideSpeed*(at-t):0)+Math.hypot(origin.x-u.x,origin.y-u.y)
  const candidates=[],trails=[],contacts=stormContacts(g,u,storm)
  for(const e of g.units){
    // The search resolves after committed dashes but before the next
    // walk. A dash can enter from beyond the walking search radius.
    const landing=halberdLandingPoint(e,at),dash=strikeDash(e)
    if(!stormEligible(e,at,storm?.hits)||dodgesMeteor(e,t,at)||
      !dash&&enemyDistance(u,e,origin,reach,at,landing)<0||g.concealed(e,u.team))continue
    const p=e.halberd?landing??e:dash?strikeDashPoint(g,e,at):position?position(e,at):e
    const inside=enemyDistance(u,e,origin,stormRadius,at,p)>=0
    const here=enemyDistance(u,e,u,stormRadius,t)>=0
    if(!inside&&!here||unavailable(g,e,storm,at,contacts))continue
    if(inside)candidates.push(e)
    if(e.hero&&(here!==inside||(opening||dash)&&p!==e))trails.push({target:e,p,inside})
  }
  const pool=stormPool(candidates)
  const n=pool.length,hero=pool[0]?.hero
  const odds=!n?'No target':n>1?'1 in '+n+(hero?' heroes':' units'):hero?.name||'1 unit'
  const dodge=n===1&&hero&&dodgesMeteor(pool[0],t,impactTime(at,meteorHit))
  const index=(storm?.index??0)+1
  return {at,origin,pool,trails,index,contacts,hint:'Search '+index+'/'+stormSearches+' · '+odds+(dodge?' dodges':'')}
}
