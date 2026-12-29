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
import {projectSequence} from './team-aid.js'
import {minionMagicDamage} from './strikes.js'

// A fall already in flight can fill the last slot, defeat the target,
// or trigger Shroud's immunity before the next search. Only the newest
// storm can spend its own slots. Never mutate the cast's live hit map.
function unavailable(g,u,e,storm,at){
  if(e.teleportGuards||g.practice?.guard.has(e))return false
  if(!(u.meteorUntil>g.time))return e.recall>g.time&&e.recall<at-1e-8
  const hits=[]
  for(const f of g.fx){
    if(f.owner!==u||f.target!==e||!fallingMeteor(f,g.time))continue
    const land=impactTime(g.time,f.start+f.duration-g.time)
    if(land>=at||e.invulnerable>land||e.untargetableUntil>land||dodgesMeteor(e,g.time,land))continue
    hits.push({at:land,u,power:f.power,source:f,magic:true,spell:true})
  }
  if(!hits.length)return e.recall>g.time&&e.recall<at-1e-8
  const fourth=f=>storm&&f.stormEnd===storm.end&&f.ordinal>=stormLimit
  if(!e.hero){
    let hp=e.hp
    for(const hit of hits){
      if(fourth(hit.source))return true
      hp-=minionMagicDamage(g,u,e,hit.power,hit.at,hp)
    }
    return hp<=0
  }
  for(const event of projectSequence(g,e,hits)){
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
  const candidates=[],trails=[]
  for(const e of g.units){
    // The search resolves after committed dashes but before the next
    // walk. A dash can enter from beyond the walking search radius.
    const landing=halberdLandingPoint(e,at),dash=strikeDash(e)
    if(!stormEligible(e,at,storm?.hits)||dodgesMeteor(e,t,at)||
      !dash&&enemyDistance(u,e,origin,reach,at,landing)<0||g.concealed(e,u.team))continue
    const p=e.halberd?landing??e:dash?strikeDashPoint(g,e,at):position?position(e,at):e
    const inside=enemyDistance(u,e,origin,stormRadius,at,p)>=0
    const here=enemyDistance(u,e,u,stormRadius,t)>=0
    if(!inside&&!here||unavailable(g,u,e,storm,at))continue
    if(inside)candidates.push(e)
    if(e.hero&&(here!==inside||(opening||dash)&&p!==e))trails.push({target:e,p,inside})
  }
  const pool=stormPool(candidates)
  const n=pool.length,hero=pool[0]?.hero
  const odds=!n?'No target':n>1?'1 in '+n+(hero?' heroes':' units'):hero?.name||'1 unit'
  const dodge=n===1&&hero&&dodgesMeteor(pool[0],t,impactTime(at,meteorHit))
  const index=(storm?.index??0)+1
  return {at,origin,pool,trails,index,hint:'Search '+index+'/'+stormSearches+' · '+odds+(dodge?' dodges':'')}
}
