import {fork} from './unit.js'
import {activeExcalibur,activeArthur,arthurFields} from './whirl-contacts.js'
import {releasedCudgel,cudgelFields} from './pulse-fields.js'
import {activeSweep,activeTremor,tremorFrames} from './tremor-farm.js'
import {activeMagma,magmaFields} from './magma-farm.js'
import {activeDian,dianFields} from './dian-farm.js'
import {activeHalberd,halberdFrames} from './halberd-farm.js'
import {activeHammer,hammerFrames} from './hammer-farm.js'
import {activeMech,mechFrames} from './mech-farm.js'
import {pendingStar,starFarm} from './star-farm.js'
import {globalSplashes} from './global-splash.js'
import {slowArrow} from './hou-yi.js'
import {rocketBonus} from './luban.js'
import {screenArrow,activeDread,dreadPulses} from './volley-impact.js'
import {releasedArrow,arrowRadius,advanceArrow} from './garuda.js'
import {beamForecast,channeling} from './beam-forecast.js'
import {judgmentZones,forecastJudgment} from './judgment-forecast.js'
import {activeTempest,campTempest,activeWarrior,warriorPulses,campBlades,campBladeFlight} from './kaizer-farm.js'
import {noteZones,noteFlight} from './lane-notes.js'
import {shotSchedule,advanceLaneItems,advanceLaneShots} from './lane-projectiles.js'
import {advanceOakBolts,copyOakBolts} from './consort-yu.js'
import {oakPath,oakScale} from './yu-timing.js'
import {timeZones,timeFlight,projectileMotion,projectileMover,flameBlocker} from './lane-time.js'
import {minionSpellDamage} from './strikes.js'
import {campQiao,qiaoFlight} from './qiao-forecast.js'
import {activeEcho,echoFields,pendingThunder,legacyFlight,thunderFlight,thunderZones} from './thunder-flight.js'
import {marchPreview} from './march-preview.js'
import {maxMarchSpeed} from './waves.js'
import {flightSpeed} from './shadow.js'
import {advanceFire,copyFlames,addBurning,cinderPulses} from './angela.js'
import {cinderPath} from './angela-path.js'
import {advanceDaggers} from './gao.js'
import {advanceDaji,captivate,charmDuration,repeatHeart} from './daji.js'
import {controlDuration} from './boots.js'
import {advanceTime,tickRate} from './match-clock.js'
import {dist} from './kits.js'
import {enemyDistance,targetable} from './targeting.js'
import {inSight} from './vision.js'
import {drawAggro,leashRemaining,selectCampTarget,campLocked} from './jungle.js'
import {advanceHit,shroudGuardEnd} from './wukong.js'

const dt=1/tickRate
const timeNames={bomb:'Time Bomb',burst:'Bomb burst',lapse:'Time Lapse',close:'Lapse burst'}

// Follow only committed spells. The first hit can pull a pack into or out of the next sweep.
export function campWaves(g,u,v,horizon,waves,hits,homing,oak=[]){
  if(v===g.falcon)return
  const pack=v.wild?.pack??[v]
  const lightning=pendingThunder(g,u.team,pack)
  const hasQiao=g.heroes.some(a=>a.fan?.x!=null)||g.queue.some(j=>j.fn.breeze?.strike||j.fn.meteor)
  const hasTempest=!g.replay&&g.queue.some(j=>activeTempest(j,u.team))
  const hasArthur=g.queue.some(j=>activeArthur(j,u.team))||g.heroes.some(a=>activeExcalibur(a,u.team))
  const hasCudgel=g.pulseFields.some(f=>releasedCudgel(f,u.team))
  const hasEcho=g.queue.some(j=>activeEcho(j,u.team))
  const hasTremor=g.heroes.some(a=>activeSweep(a,u.team))||g.queue.some(j=>activeTremor(j,u.team))
  const hasMagma=g.queue.some(job=>activeMagma(job,u.team))
  const hasDian=g.queue.some(job=>activeDian(job,u.team))
  const hasHalberd=g.heroes.some(a=>activeHalberd(a,u.team))
  const hasHammer=g.heroes.some(a=>activeHammer(a,u.team))
  const hasMech=g.heroes.some(a=>activeMech(a,u.team))
  const hasDread=g.queue.some(job=>activeDread(job,u.team))
  const hasWarrior=g.queue.some(job=>activeWarrior(job,u.team))
  const hasStar=pendingStar(g,u.team)
  const hasBlade=!g.replay&&g.heroes.some(a=>a.blade?.x!=null&&a.blade.target!==a)
  const hasTime=g.timeShots.length||g.timeFields.length||g.bombUntil>g.time
  const hasBeam=g.heroes.some(a=>channeling(a,u.team,g.time))
  const hasArrows=g.feathers.some(p=>releasedArrow(p,u.team,g.time))
  let splashes=globalSplashes(g,u.team,horizon)
  if(!hasTempest&&!hasArthur&&!hasCudgel&&!hasEcho&&!hasTremor&&!hasMagma&&!hasDian&&!hasHalberd&&!hasHammer&&!hasMech&&!hasWarrior&&!hasDread&&!hasStar&&!oak.length&&!splashes.length&&!hasArrows&&!hasBlade&&!hasBeam&&!lightning&&!g.judgments.length&&!g.notes.length&&!hasTime&&!hasQiao&&!g.dajiShots.length&&!g.fireballs.length&&!g.cinders.length)return
  const zones=[],seconds=horizon-g.time
  const travel=e=>e.kind==='minion'?seconds*(e.flight?flightSpeed:maxMarchSpeed):e.buff?seconds*(e.speed||0):0
  let plan=lightning?thunderZones(g,u.team,zones,travel,seconds,pack):null
  const near=e=>zones.some(z=>dist(e,z.center)<=z.radius+travel(e)+1e-8)
  if(plan&&!pack.some(near))plan=null
  const drift=seconds*cinderPath.drift
  const include=(center,radius,a=center.u,source=center)=>{
    if(a.team!==u.team||a.retired||!pack.some(m=>dist(center,m)<=radius+travel(m)+1e-8)||
       !inSight(g,source,u.team,u))return false
    zones.push({center,radius})
    return true
  }
  splashes=splashes.filter(z=>pack.some(m=>dist(m,z.center)<=z.radius+travel(m)+1e-8))
  zones.push(...splashes)
  let arrows=hasArrows?g.feathers.filter(p=>releasedArrow(p,u.team,g.time)&&include(p,arrowRadius(p))).map(p=>({...p})):[]
  const bolts=oak.filter(p=>!p.done&&include(p,Math.hypot(p.reach-p.distance+oakPath.front,oakPath.radius)))
  const flames=g.fireballs.filter(p=>p.launched&&include(p,Math.hypot(p.left+p.front,p.width)+
    (p.slot?cinderPath.radius+drift:0)))
  const vortices=g.cinders.filter(c=>c.ticks<cinderPulses&&include(c,c.radius+drift))
  const qiaoPlan=hasQiao?campQiao(g,pack,horizon,include):null
  const timePlan=hasTime?timeZones(g,u.team,seconds,travel,include):null
  const relayHero=timePlan&&(timePlan.carriers.some(e=>e.hero)||timePlan.shots.some(s=>!s.ultimate))
  const daggers=relayHero?g.daggers.filter(p=>!p.drawing&&
    p.u.team===u.team&&!p.u.retired&&inSight(g,p,u.team,u)):[]
  const tempest=hasTempest?campTempest(g,u.team,horizon,include):null
  const arthur=hasArthur?arthurFields(g,u.team,seconds,include):null
  const cudgel=hasCudgel?cudgelFields(g,u.team,seconds,include):null
  const echo=hasEcho?echoFields(g,u.team,seconds,include):null
  const tremor=hasTremor?tremorFrames(g,u.team,seconds,include):null
  const magma=hasMagma?magmaFields(g,u.team,include):null
  const dian=hasDian?dianFields(g,u.team,seconds,include):null
  const halberd=hasHalberd?halberdFrames(g,u.team,seconds,include):null
  const hammer=hasHammer?hammerFrames(g,u.team,seconds,include):null
  const mech=hasMech?mechFrames(g,u.team,seconds,include):null
  const dread=hasDread?dreadPulses(g,u.team,seconds,include):null
  const warrior=hasWarrior?warriorPulses(g,u.team,seconds,include):null
  const stars=hasStar?starFarm(g,u.team,horizon,include):null
  const beam=hasBeam?beamForecast(g,u.team,seconds,include):null
  const orbs=judgmentZones(g,u.team,include)
  const blades=hasBlade?campBlades(g,u.team,seconds,include):[]
  const notes=noteZones(g,u.team,seconds,include)
  const relays=tempest||tremor?.vault||echo||stars?.waves||bolts.length>0||splashes.length>0||arrows.length>0||!!timePlan||blades.length>0||notes.length>0||orbs.length>0
  const shots=g.dajiShots.filter(p=>!p.drawing&&p.u.team===u.team&&!p.u.retired&&
    (relays||(p.target?pack.includes(p.target):!p.struck.has(v)))&&inSight(g,p,u.team,u))
  if(!arthur&&!cudgel&&!tremor&&!magma&&!dian&&!halberd&&!hammer&&!mech&&!warrior&&!dread&&!stars&&!beam&&!shots.length&&!plan&&!flames.length&&!vortices.length&&!qiaoPlan&&!relays)return
  let bodies=new Map()
  for(const m of pack){
    if(!m.hp||m.returning||g.concealed(m,u.team))continue
    const a=m.aggro
    if(a&&g.concealed(a,u.team))continue
    bodies.set(m,Object.assign(fork(m),{original:m,route:m.route?.slice()}))
  }
  const target=bodies.get(v)
  if(!target)return
  const members=[...bodies.values()]
  const trackAggro=tempest||arthur||cudgel||echo||tremor||magma||dian||halberd||hammer||mech||warrior||dread||stars||bolts.length>0||blades.length>0||splashes.length>0||!!beam||arrows.length>0||orbs.length>0
  // Ranged hits can reach past the leash. Keep the attack history
  // private, including the timestamps drawAggro updates in place.
  for(const [original,m] of bodies){
    m.threat=new Map()
    for(const [a,entry] of original.threat??[]){
      if(!g.concealed(a,u.team))m.threat.set(a,{...entry})
    }
  }
  const sim=Object.create(g)
  let march,thunder
  if(plan)plan.bolts=plan.bolts.filter(({s})=>inSight(g,s,u.team,u))
  // Preserve spawn order across relays and interceptors. Fireballs
  // stop at a hero, Cinders on the first body. A soldier can reduce
  // fan damage on both passes.
  const legacy=legacyFlight(plan)
  const sweep=tempest||tremor?.vault||echo||legacy||dian||halberd||stars?.waves||bolts.length||qiaoPlan?.fans.length||
    notes.length||flames.length||arrows.length
  const motionNeeded=sweep||timePlan||blades.length
  const includeMinions=tempest||tremor?.vault||echo||dian||stars?.waves||bolts.length||blades.length||arrows.length||orbs.length||notes.length||timePlan?.shots.length||timePlan?.carriers.length||qiaoPlan?.fans.length||
    flames.some(p=>p.slot)||legacy
  if(halberd||flames.length||includeMinions){
    const visible=g.units.filter(e=>bodies.has(e)||(includeMinions||e.hero)&&!pack.includes(e)&&e.team!==u.team&&e.hp&&
      !e.retired&&!e.returning&&e.kind!=='base'&&e.kind!=='tower'&&
      (near(e)||daggers.length&&e.hero||(plan||motionNeeded)&&e.halberd||motionNeeded&&projectileMover(e)||tremor?.vault&&e.nimbus)&&!g.concealed(e,u.team))
    const moving=visible.filter(e=>e.kind==='minion'&&e.lane!=null&&(e.speed||e.flight||e.squad))
    if(moving.length)march=marchPreview(g,moving,u.team,Math.ceil(seconds*tickRate))
    // March keeps heroes as live, read-only targets. Only its soldiers
    // can safely receive a projected stun, slow or Burning stack.
    bodies=new Map(visible.map(e=>{
      const soldier=e.kind==='minion'?march?.copies.get(e):null
      const body=bodies.get(e)??soldier??fork(e)
      body.original=e
      return [e,body]
    }))
  }
  // Only released, visible shots can remove a soldier before interception
  // or detonate a bomb on that soldier before its fuse runs out.
  const schedule=(relays||dian)&&(g.shots.length||g.queue.length)?shotSchedule(g,u.team,bodies,s=>
    s.u.windup!==s&&!s.launch&&inSight(g,s,u.team,u),null,timePlan):new Map()
  if(plan){
    thunder=thunderFlight(g,plan,sim,bodies,(a,b,power,kind,{seq,echo,magic=true,basic,order,shot})=>{
      if(relays&&b!==target)damageOther(a,b,power,seq==null?'wave':'timeShot',a,magic)
      if(!members.includes(b))return
      for(const m of members)drawAggro(m,a,sim.time)
      if(b!==target)return
      const at=sim.time
      if(seq!=null&&!echo){
        // The primary's two damage parts share one shot and one clock.
        if(basic)homing.push({at,seq,s:shot})
        return
      }
      const hit={u:a,at,magic,power,secondary:true,name:kind==='wave'?'Wish':'Echo',echo,seq,order}
      if(seq==null)waves.push(hit)
      else homing.push(hit)
    })
  }
  sim.effect=()=>({})
  const units=[...bodies.values()]
  sim.enemies=(a,r,origin)=>units.filter(m=>enemyDistance(a,m,origin,r,sim.time)>=0)
  function spellLands(m,a,stun,at,bypass=false,pull=true){
    if(!bypass&&m.shroud>at){
      m.shroud=0
      m.invulnerable=shroudGuardEnd(at)
      return false
    }
    if(stun&&!(m.indomitable>at))m.stun=Math.max(m.stun,advanceTime(at,stun*controlDuration(m,at)))
    if(pull&&members.includes(m))for(const member of members)drawAggro(member,a,at)
    return true
  }
  // An impact on a weak soldier or cub can trigger an immediate blast.
  // The selected monster's HP is resolved separately with Hunter and Smite.
  // A defeated neighboring camp cannot take a later Echo bolt.
  const guarded=g.practice&&new Set(Array.from(g.practice.guard,e=>bodies.get(e)))
  function damageOther(a,m,power,kind,point=a,magic=true,pure=false){
    const at=sim.time
    if(m===target||!m.hp||m.returning||m.invulnerable>at||!magic&&!pure&&m.immune>at||
       m.teleportGuards||guarded?.has(m)||m.kind!=='minion'&&!members.includes(m)&&!((echo||tempest)&&m.buff))return
    m.hp=Math.max(0,m.hp-(pure?power:minionSpellDamage(g,a,m,power,at,magic,m.hp,point)))
    if(!m.hp)clock?.explode(m,kind)
  }
  function timeHit(a,m,power,kind,{phase,center,bomb}){
    const at=sim.time
    if(m.invulnerable>at||!m.hp)return false
    const landed=spellLands(m,a,0,at)
    if(m.teleportGuards||guarded?.has(m))return landed
    if(m===target&&!(a.fury>at)){
      const queued=kind==='fuse'&&bomb.until<=at+1e-8
      const order=queued?g.queue.findIndex(job=>job.fn===bomb.explode):kind==='sling'?-1:undefined
      // Only a live fuse attached to the selected monster can justify
      // saving Smite. New shots and a nearby carrier can change course.
      const hit={u:a,at,power,magic:true,order,name:timeNames[phase],timeSpell:true,
        conditional:!queued||center!==target}
      if(kind==='oak')hit.phase=3
      if(kind==='fuse'||kind==='wave'||kind==='sling'||kind==='fan')waves.push(hit)
      else hits.push(hit)
    }else if(landed)damageOther(a,m,power,kind)
    return landed
  }
  function judgmentHit(a,m,power,kind,{stun,landing}){
    const at=sim.time
    if(m.invulnerable>at||!m.hp)return false
    const landed=spellLands(m,a,stun,at)
    if(m.teleportGuards||guarded?.has(m))return landed
    if(m===target&&!(a.fury>at)){
      waves.push({u:a,at,power,magic:true,judgment:landing,conditional:true,name:'Judgment'})
    }else if(landed)damageOther(a,m,power,kind)
    return landed
  }
  const clock=timePlan&&timeFlight(g,timePlan,sim,bodies,timeHit,schedule)
  const motion=clock||(sweep?projectileMotion(g,sim,bodies):null)
  sim.oakBolts=copyOakBolts(bolts,bodies,(p,m,power)=>{
    const at=sim.time,a=p.u
    if(m.invulnerable>at||!m.hp||m.returning)return
    const landed=spellLands(m,a,0,at)
    if(m.teleportGuards||guarded?.has(m)||m.immune>at)return
    if(m===target&&!(a.fury>at)){
      // A bot can bank a kill only at the maximum piercing penalty.
      hits.push({u:a,at,power,minimum:p.damage*oakScale(Infinity),magic:false,oak:true,phase:3,name:'Oak Bolt'})
    }else if(landed){
      if(m.hero)clock?.carrierHit(a,m,power,'oak')
      else damageOther(a,m,power,'oak',a,false)
    }
  })
  // Direct camp hits are traced separately. Only the first visible
  // hero can stop a dagger and detonate a carried bomb on this sweep.
  const sling=daggers.length?{enemies:(...args)=>sim.enemies(...args).filter(m=>m.hero),
    daggers:daggers.map(p=>({...p,seen:new Set(Array.from(p.seen,e=>bodies.get(e))),strike(m){
      if(!(m.invulnerable>sim.time||m.immune>sim.time)&&spellLands(m,p.u,0,sim.time))
        clock.carrierHit(p.u,m,p.damage,'sling')
    }}))}:null
  const blade=blades.length?campBladeFlight(g,blades,sim,bodies,(a,m,power,point)=>{
    const at=sim.time
    if(m.invulnerable>at||m.immune>at||!m.hp)return false
    const landed=spellLands(m,a,0,at)
    if(m.teleportGuards||guarded?.has(m))return landed
    if(m===target&&!(a.fury>at)){
      waves.push({u:a,at,power,point,magic:false,brand:true,conditional:true,order:-1,name:'Vortex Brand'})
    }else if(landed)damageOther(a,m,power,'brand',point,false)
    return landed
  }):null
  // A soldier or a cub can intercept the first leg and carry a
  // reduced repeat back to the chosen monster. Use the same visit
  // history, lock and leftover travel time as a live Earworm.
  const chain=notes.length?noteFlight(g,notes,bodies,sim,(a,m,power,kind,{stun,repeat,bounce}={})=>{
    const at=sim.time
    if(m.invulnerable>at||!m.hp)return false
    const landed=spellLands(m,a,stun,at)
    if(m.teleportGuards||guarded?.has(m))return landed
    // The camp can reset and start healing on this same contact tick.
    if(m===target&&!(a.fury>at)&&leashRemaining(m)>=0){
      hits.push({u:a,at,power,magic:true,note:true,conditional:true,
        name:repeat?'Earworm repeat':bounce?'Earworm bounce':'Earworm'})
    }else if(landed)damageOther(a,m,power,kind)
    return landed
  },clock,members):null
  const qiao=qiaoPlan&&qiaoFlight(g,qiaoPlan,sim,bodies,target,waves,spellLands,damageOther,clock)
  // Starburn moves before attached marks, queued cuts and shots. The
  // player can recast early, so a bot must not bank a future pass.
  function starHit({u:a,area:{at,point},power,launch,name,burn=false,order,wildfire,roll},m){
    if(m.invulnerable>at||wildfire&&m.immune>at)return
    const landed=spellLands(m,a,launch,at,burn||!!wildfire)
    if(m.teleportGuards||guarded?.has(m))return
    if(m===target&&!(a.fury>at)){
      if(roll&&!roll.used)return
      waves.push({u:a,at,power,point,name,magic:burn,spearBurn:burn,star:order==null,roar:order!=null&&!wildfire,
        basic:!!wildfire,wildfire,order,phase:order==null?-1:0,conditional:true})
    }else if(landed)damageOther(a,m,power,order==null?'star':'pulse',point,burn)
  }
  function mechHit({u:a,at,slot,cast,point,stun,name},m,roll){
    const landed=spellLands(m,a,stun,at)
    if(m.teleportGuards||guarded?.has(m))return
    if(m===target){
      if(a.fury>at||roll&&!roll.used)return
      // Resolve after Blade Tempest and Brand, before queued fields.
      waves.push({u:a,at,name,power:cast.damage,point,magic:false,order:-.5,mech:true,
        basic:slot===0,launch:stun,conditional:true})
    }else if(landed)damageOther(a,m,cast.damage,'mech',point,false)
  }
  function halberdHit({u:a,at,power,point,name,launch},m,pure){
    const landed=spellLands(m,a,launch,at,false,!launch)
    if(m.teleportGuards||guarded?.has(m))return
    if(m===target&&!(a.fury>at))
      waves.push({u:a,at,name,power,point,magic:false,pure,order:-.125,halberd:true,launch,conditional:true})
    else if(power&&landed)damageOther(a,m,power,'halberd',point,false,pure)
  }
  function hammerHit({u:a,at,power,point,name},m){
    const landed=spellLands(m,a,0,at)
    if(m.teleportGuards||guarded?.has(m))return
    if(m===target&&!(a.fury>at))
      waves.push({u:a,at,name,power,point,magic:false,order:-.25,hammer:true,conditional:true})
    else if(landed)damageOther(a,m,power,'hammer',point,false)
  }
  function tempestHit({u:a,order,launch},{at,point},m,power){
    if(m.invulnerable>at)return
    const landed=spellLands(m,a,launch,at)
    if(m.teleportGuards||guarded?.has(m))return
    if(m===target)waves.push({u:a,at,order,power,point,magic:false,launch,conditional:true,
      name:'Blade Tempest',tempestPose:{x:m.x,y:m.y}})
    else if(landed)damageOther(a,m,power,'pulse',point,false)
  }
  function arthurHit({u:a,at,order,power,point,seal},m,launch){
    const landed=spellLands(m,a,launch,at)
    if(m.teleportGuards||guarded?.has(m))return
    if(m===target)waves.push({u:a,at,order,power,point,magic:seal,launch,conditional:true,
      name:seal?'Seal':'Whirl',arthur:{x:m.x,y:m.y}})
    else if(landed)damageOther(a,m,power,'pulse',point,seal)
  }
  function cudgelHit({u:a,at,f,order},m){
    const landed=spellLands(m,a,1,at)
    if(m.teleportGuards||guarded?.has(m))return
    if(m===target)waves.push({u:a,at,order,power:f.power,magic:false,launch:1,conditional:true,
      name:'Golden Cudgel',cudgel:{x:m.x,y:m.y}})
    else if(landed)damageOther(a,m,f.power,'pulse',a,false)
  }
  function echoHit({u:a,at,power,point,order,blast},m){
    const landed=spellLands(m,a,0,at)
    if(m.teleportGuards||guarded?.has(m))return
    if(m===target)waves.push({u:a,at,order,point,power,magic:true,conditional:true,
      name:blast?'Echo landing':'Echo bolt',echoPose:{x:m.x,y:m.y}})
    else if(landed)damageOther(a,m,power,'pulse',point)
  }
  function tremorHit({u:a,at,order,point,power,launch,ram,magic=false,advance},m){
    const landed=spellLands(m,a,launch,at)
    if(m.teleportGuards||guarded?.has(m))return false
    if(advance){
      if(m===target)waves.push({u:a,at,order:-.75,point,power,magic:false,secondary:true,
        name:'Furious Advance',sweep:true,advance,conditional:true,tremor:{x:m.x,y:m.y}})
      else if(landed){
        const hit=advanceHit(m,advance.rank,power)
        damageOther(a,m,hit.power,'advance',point,false,hit.pure)
      }
      return landed
    }
    if(m===target)waves.push({u:a,at,order:ram||magic?-.75:order,point,power,launch,magic,
      name:ram?'Burst Ram':magic?'Thunderblaze':'Tremor Smash',sweep:ram||magic,
      tremor:{x:m.x,y:m.y},conditional:true})
    else if(landed)damageOther(a,m,power,'pulse',point,magic)
    return landed
  }
  function magmaHit({u:a,at,order},m,power){
    const landed=spellLands(m,a,0,at)
    if(m.teleportGuards||guarded?.has(m))return
    if(m===target)waves.push({u:a,at,power,order,magic:false,name:'Magma Slam',
      magma:{x:m.x,y:m.y},conditional:true})
    else if(landed)damageOther(a,m,power,'pulse',a,false)
  }
  function cleaveHit({u:a,at,power,point,order,roll,fury},m){
    if(m.teleportGuards||guarded?.has(m))return false
    spellLands(m,a,0,at,true)
    if(m===target){
      // The first body can spend a shared weapon roll. Never promise
      // a Smite release while the resulting extra damage is uncertain.
      if(!roll||roll.used)waves.push({u:a,at,power,point,fury,order,basic:true,magic:false,
        phase:5,cleave:true,conditional:true,name:'Cleave'})
    }else{
      damageOther(a,m,power,'cleave',point,false)
      if(fury&&m.hp)damageOther(a,m,fury,'cleave',point,false,true)
    }
    return true
  }
  function dianHit({u:a,at,power,point,name,order,pure,secondary},m){
    const landed=secondary||spellLands(m,a,0,at)
    if(m.teleportGuards||guarded?.has(m))return landed
    if(m===target)
      waves.push({u:a,at,power,point,name,order,pure,secondary,magic:false,dian:true,conditional:true})
    else if(landed)damageOther(a,m,power,'pulse',point,false,pure)
    return landed
  }
  function warriorHit({u:a,at,power,center,blast,order},m){
    if(m.invulnerable>at||m.teleportGuards||guarded?.has(m))return
    // Armor contact deals direct magic damage, even through Shroud.
    spellLands(m,a,0,at,true)
    if(m===target&&!(a.fury>at))waves.push({u:a,at,power,point:center,magic:true,order,warrior:true,
      name:blast?'Armor blast':'Armor burn',conditional:true})
    else damageOther(a,m,power,'pulse',center)
  }
  function beamHit(a,m,power,kind,{burn,order}){
    const at=sim.time
    if(m.invulnerable>at||!m.hp)return
    const landed=spellLands(m,a,0,at)
    if(landed)power+=addBurning(m,at,burn)
    if(m.teleportGuards||guarded?.has(m))return
    // The beam can turn or be canceled. Never bank a bot's Smite
    // on the assumption that a future pulse will stay on target.
    if(m===target&&!(a.fury>at))
      waves.push({u:a,at,power,magic:true,order,fire:true,conditional:true,name:'Beam'})
    else if(landed)damageOther(a,m,power,kind)
  }
  let opened
  const flameHit=p=>(m,mult,stun,slow,pure,power)=>{
    const at=sim.time
    if(m.hero&&p.struck){
      const landed=flameBlocker(g,m,power,p,at,clock)
      // Never let a bot surrender Smite on the assumption that an
      // earlier shaft will eliminate a hero screening this volley.
      if(landed&&!m.hp)(opened??=new Set()).add(p.struck)
      return landed
    }
    if(m.invulnerable>at)return false
    const landed=spellLands(m,p.u,stun,at)
    // Bots can rely on a single base hit from a released lane or an
    // existing field. A flying orb can still open on a different body.
    const minimum=power
    if(landed)power+=addBurning(m,at,p.burn)
    if(m===target&&!(p.u.fury>at))hits.push({u:p.u,at,fire:true,orb:p.slot===1,minimum,power,magic:true,
      conditional:opened?.has(p.struck),name:p.struck?'Fireballs':'Cinders'})
    else if(landed&&relays)damageOther(p.u,m,power,'fire')
    return landed
  }
  copyFlames(sim,flames,vortices,bodies,flameHit)
  sim.dajiShots=[]
  const volleys=new Map()
  for(const p of shots){
    if(p.target&&!bodies.has(p.target))continue
    if(!volleys.has(p.struck))volleys.set(p.struck,new Set(Array.from(p.struck,m=>bodies.get(m))))
    const struck=volleys.get(p.struck)
    sim.dajiShots.push({...p,target:bodies.get(p.target),struck,impact(m){
      if(!p.i)struck.add(m)
      const at=sim.time
      if(m.invulnerable>at||m.returning)return
      const power=p.i===2&&struck.has(m)?p.power*repeatHeart:p.power
      if(m===target&&!(p.u.fury>at))
        hits.push({u:p.u,at,daji:p,power:p.power,minimum:power,magic:true,name:p.u.hero.skills[p.i][0]})
      if(!spellLands(m,p.u,p.i===1?charmDuration:0,at))return
      if(p.i)struck.add(m)
      if(relays&&m!==target){
        if(m.hero)clock?.carrierHit(p.u,m,power,'daji',p)
        else damageOther(p.u,m,power,'daji')
        if(m.hp)captivate(m,at,p.reduction)
      }
    }})
  }
  // A released arrow stops even on a protected body. Earlier impacts
  // can remove a soldier before another arrow crosses the same point.
  const arrowFrame={time:g.time,units}
  function flyArrow(p){
    const m=advanceArrow(arrowFrame,p,dt)
    if(!m)return p.left>1e-7
    const a=p.u,at=sim.time
    if(m.hero)screenArrow(g,p,m,at,clock)
    if(m.invulnerable>at)return false
    const landed=spellLands(m,a,0,at)
    if(m===target){
      // A visible interceptor can still step into the line of fire.
      // Show the timing without making a bot bank a secure on it.
      if(!(a.fury>at)&&!m.teleportGuards&&!guarded?.has(m))
        hits.push({u:a,at,power:p.damage,magic:true,arrow:true,conditional:true,name:p.scatter?'Burst':'Volley'})
    }else if(landed)damageOther(a,m,p.damage,p.scatter?'burst':'volley')
    return false
  }
  function splash(z){
    const at=sim.time,a=z.u
    for(const m of units){
      if(m.invulnerable>at||enemyDistance(a,m,z.center,z.radius,at)<0)continue
      const missing=m.max-m.hp
      const landed=spellLands(m,a,0,at)
      if(m===target){
        if(!(a.fury>at)&&!m.teleportGuards&&!guarded?.has(m))
          hits.push({u:a,at,power:z.power,magic:false,conditional:true,global:z,
            phase:z.rocket?1:4,name:z.rocket?'Shark Cannon':'Sun Arrow'})
      }else if(landed){
        damageOther(a,m,z.power,'splash',a,false)
        if(missing>0&&z.rocket&&m.hp)damageOther(a,m,rocketBonus(z.rank,missing),'splash')
      }
      if(landed&&!z.rocket)slowArrow(sim,m,z.rank)
    }
  }
  const pending=()=>tempest&&sim.time<tempest.last||arthur&&sim.time<arthur.last||cudgel&&sim.time<cudgel.last||echo&&sim.time<echo.last||tremor&&sim.time<tremor.last||magma&&sim.time<magma.last||dian&&sim.time<dian.last||halberd&&sim.time<halberd.last||hammer&&sim.time<hammer.last||mech&&sim.time<mech.last||warrior&&sim.time<warrior.last||dread&&sim.time<dread.last||sim.oakBolts.length||sling?.daggers.length||blade?.shots.length||splashes.length||arrows.length||sim.dajiShots.length||sim.fireballs.length||sim.cinders.length||
    beam?.pending()||qiao?.pending()||orbs.length||chain?.flights.length||clock?.pending()||thunder?.pending()
  for(let n=1;pending()||stars&&sim.time<stars.last;n++){
    sim.time=advanceTime(g.time,n*dt)
    if(sim.time>horizon+1e-8)break
    if(march&&n>1)march.step(n-1)
    motion?.lift()
    stars?.advance(sim.time,bodies,starHit)
    if(sling?.daggers.length)advanceDaggers(sling,dt)
    arthur?.land?.(sim,arthurHit)
    if(blade?.shots.length)blade.advance()
    motion?.move()
    tremor?.sweep(sim,tremorHit,units)
    mech?.advance(sim,mechHit)
    hammer?.advance(sim,hammerHit)
    magma?.pull(sim)
    halberd?.advance(sim,halberdHit)
    if(schedule.size)advanceLaneItems(sim,schedule,sim.time,clock)
    tremor?.advance(sim,tremorHit)
    magma?.resolve(sim,magmaHit)
    dian?.advance(sim,dianHit,bodies)
    dread?.advance(sim,({u:a,at,power,center,order},m)=>{
      if(m.invulnerable>at||m.teleportGuards||guarded?.has(m)||!spellLands(m,a,.5,at))return
      if(m===target&&!(a.fury>at))waves.push({u:a,at,power,point:center,magic:true,order,
        name:'Dread',launch:.5,conditional:true})
      else damageOther(a,m,power,'pulse',center)
    })
    warrior?.advance(sim,warriorHit)
    stars?.queued(sim.time,bodies,starHit)
    tempest?.advance(sim,n,tempestHit)
    arthur?.advance(sim,arthurHit)
    cudgel?.advance(sim,cudgelHit)
    echo?.advance(sim,units,echoHit,clock)
    thunder?.queued()
    clock?.fuses()
    beam?.advance(sim,beamHit)
    qiao?.advance()
    thunder?.wave()
    if(orbs.length)forecastJudgment(sim,orbs,judgmentHit)
    if(arrows.length){
      arrowFrame.time=sim.time
      arrows=arrows.filter(flyArrow)
    }
    if(sim.fireballs.length||sim.cinders.length)advanceFire(sim,dt)
    if(sim.dajiShots.length)advanceDaji(sim,dt)
    chain?.advance()
    clock?.advance()
    while(splashes[0]?.rocket&&splashes[0].at<=sim.time+1e-8)splash(splashes.shift())
    if(sim.oakBolts.length)advanceOakBolts(sim)
    while(splashes[0]?.at<=sim.time+1e-8)splash(splashes.shift())
    thunder?.fly(schedule,n)
    if(schedule.size)advanceLaneShots(sim,schedule,n,sim.time,clock)
    dian?.cleaves(sim,cleaveHit)
    qiao?.walk(members)
    for(const m of members){
      if(!m.hp||m.returning||m.boss||m.sideObjective)continue
      // A distant Judgment can displace a Lizard without drawing aggro.
      if(!selectCampTarget(m,sim.time)||m.search){
        // A cub can reset while the adult stays inside the same vortex.
        if(m===target){
          // The hit can still kill. A pending retry leaves too little
          // time to promise a follow-up before the camp resets.
          if(trackAggro){
            for(const hit of waves)if(hit.at===sim.time)hit.campReset=true
            if(hits!==waves)for(const hit of hits)if(hit.at===sim.time)hit.campReset=true
          }
          return
        }
        if(!m.search)m.returning=true
        continue
      }
      const a=m.aggro
      if(!a)continue
      if(m.stun>sim.time){
        m.busy=0
        m.monsterStrike=null
        continue
      }
      if(m.holdsGround||campLocked(m,sim.time)||m.monsterStrike?.at>=sim.time)continue
      const goal=stars&&a.star?.hit?a.star.preview(a.star,sim.time):
        mech?.walk&&a===g.player?mech.walk(sim.time):(tempest?.paths.get(a)??arthur?.paths.get(a)??tremor?.paths.get(a)??dian?.paths.get(a)??hammer?.paths.get(a)??warrior?.paths.get(a))?.(sim.time)??a
      if(targetable(a,sim.time)&&dist(m,goal)>m.range)sim.walkTo(m,goal,dt,false,m.range)
    }
  }
}
