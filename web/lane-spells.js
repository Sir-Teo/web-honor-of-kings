import {fork} from './unit.js'
import {stormForecast} from './storm-forecast.js'
import {stormDamage} from './awakening.js'
import {capeFrames} from './cape-contacts.js'
import {capePower,capeRadius} from './blazing-cape.js'
import {activeExcalibur,activeArthur,arthurFields} from './whirl-contacts.js'
import {releasedCudgel,cudgelFields} from './pulse-fields.js'
import {activeSweep,activeTremor,tremorFrames} from './tremor-farm.js'
import {activeMagma,magmaFields} from './magma-farm.js'
import {activeDian,dianFields} from './dian-farm.js'
import {activeHalberd,halberdFrames} from './halberd-farm.js'
import {activeHammer,hammerFrames} from './hammer-farm.js'
import {activeMech,mechFrames} from './mech-farm.js'
import {activeWarrior,warriorPulses} from './kaizer-farm.js'
import {pendingStar,starFarm} from './star-farm.js'
import {globalSplashes,pendingGlobal} from './global-splash.js'
import {slowArrow} from './hou-yi.js'
import {screenArrow,activeDread,dreadPulses} from './volley-impact.js'
import {beamForecast,channeling} from './beam-forecast.js'
import {releasedJudgment,judgmentZones,forecastJudgment} from './judgment-forecast.js'
import {activeEcho,echoFields,pendingThunder,legacyFlight,thunderZones,thunderFlight} from './thunder-flight.js'
import {inSight} from './vision.js'
import {sweepFeather,featherBack,fleeDirection,releasedArrow,arrowRadius,advanceArrow} from './garuda.js'
import {advanceStrafeRound,barrageShape,rocketBonus} from './luban.js'
import {advanceOakBolts,copyOakBolts} from './consort-yu.js'
import {oakPath} from './yu-timing.js'
import {advanceDaji,captivate,charmDuration,repeatHeart} from './daji.js'
import {soulFront} from './daji-timing.js'
import {pendingGao,laneGao} from './lane-gao.js'
import {advanceDaggers} from './gao.js'
import {slingBurst} from './contact-control.js'
import {freezePrison} from './zhaojun.js'
import {pendingPulses,lanePulses} from './lane-pulses.js'
import {frozenBonus} from './common.js'
import {pendingBlasts,laneBlasts} from './lane-blasts.js'
import {releasedNote,noteZones,noteFlight} from './lane-notes.js'
import {shotSchedule,advanceLaneItems,advanceLaneShots} from './lane-projectiles.js'
import {pendingTime,timeZones,timeFlight,projectileMotion,projectileMover,flameBlocker} from './lane-time.js'
import {advanceFire,copyFlames,addBurning,cinderPulses} from './angela.js'
import {cinderPath} from './angela-path.js'
import {controlDuration} from './boots.js'
import {advanceFan,sweepWind} from './xiao-qiao.js'
import {fanFront,fanSpeed,windLaunch} from './qiao-timing.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {enemyDistance} from './targeting.js'
import {marchPreview} from './march-preview.js'
import {copyFan} from './qiao-forecast.js'
import {maxMarchSpeed} from './waves.js'
import {flightSpeed} from './shadow.js'
import {minionSpellDamage} from './strikes.js'
import {advanceExecutes,shroudGuardEnd} from './wukong.js'
import {dist} from './kits.js'

const releasedFan=(a,team)=>a.team===team&&a.hp&&!a.retired&&a.fan?.x!=null
const releasedWind=(w,team)=>w.kind==='breeze'&&w.strike?.u.team===team&&!w.strike.u.retired
const friendly=(p,team)=>p.u.team===team&&!p.u.retired
const releasedFire=(p,team)=>p.launched&&friendly(p,team)
const activeVortex=(c,team)=>c.ticks<cinderPulses&&friendly(c,team)
const cacheKey=Symbol('Lane spell contacts')

const releasedShot=(p,team)=>!p.drawing&&friendly(p,team)
const releasedFeather=(g,p,team)=>p.seen?!p.hand&&friendly(p,team):
  releasedArrow(p,team,g.time)&&inSight(g,p,team)
const releasedDaji=(p,team)=>releasedShot(p,team)&&(!p.target||p.target.kind==='minion')
const attached=(m,team)=>m?.dagger?.owner?.team===team&&!m.dagger.owner.retired

export function pendingLaneSpells(g,team,m){
  return pendingStar(g,team)||g.pulseFields.some(f=>releasedCudgel(f,team))||g.queue.some(job=>activeArthur(job,team)||activeEcho(job,team)||activeTremor(job,team)||activeMagma(job,team)||activeDian(job,team)||activeWarrior(job,team)||activeDread(job,team))||g.heroes.some(a=>a.team===team&&(a.capeAt!=null||a.stormUntil>g.time)||activeExcalibur(a,team)||activeSweep(a,team)||activeHalberd(a,team)||activeHammer(a,team)||activeMech(a,team)||releasedFan(a,team)||channeling(a,team,g.time))||g.warnings.some(w=>releasedWind(w,team))||
    g.fireballs.some(p=>releasedFire(p,team))||g.cinders.some(c=>activeVortex(c,team))||
    pendingThunder(g,team)||g.judgments.some(p=>releasedJudgment(p,team))||
    g.feathers.some(p=>releasedFeather(g,p,team))||g.strafes.some(p=>friendly(p,team))||
    g.dajiShots.some(p=>releasedDaji(p,team))||g.oakBolts.some(p=>friendly(p,team))||
    pendingGao(g,team)||attached(m,team)||g.daggers.some(p=>releasedShot(p,team))||
    g.notes.some(n=>releasedNote(g,n,team))||pendingGlobal(g,team)||pendingTime(g,team)||pendingBlasts(g,team)||pendingPulses(g,team)
}

// Trace the whole visible group once per HUD draw. An earlier contact
// can stop a soldier in the wind, remove it from the return sweep or
// reduce the damage of a later hit on a different soldier.
export function laneSpellContacts(g,team,limit,previews,aim){
  const cached=previews?.get(cacheKey)
  if(cached?.team===team&&cached.limit>=limit)return cached.contacts
  const contacts=new Map()
  previews?.set(cacheKey,{team,limit,contacts})
  const fans=g.heroes.filter(a=>releasedFan(a,team))
  const winds=g.warnings.filter(w=>releasedWind(w,team)&&w.at<=g.time+limit/tickRate+1e-8)
  const flames=g.fireballs.filter(p=>releasedFire(p,team))
  const vortices=g.cinders.filter(c=>activeVortex(c,team))
  const seconds=limit/tickRate
  const drift=seconds*cinderPath.drift
  // Keep possible interceptors as well as soldiers in splash range.
  const zones=flames.map(p=>({center:p,radius:p.left+Math.hypot(p.front,p.width)+
    (p.slot?cinderPath.radius+drift:0)}))
  for(const c of vortices)zones.push({center:c,radius:c.radius+drift})
  const daggers=g.daggers.filter(p=>releasedShot(p,team))
  for(const p of daggers)zones.push({center:p,radius:Math.hypot(p.left+p.front,p.width)})
  const spells=g.dajiShots.filter(p=>releasedDaji(p,team)&&
    (!p.target||p.target.life===p.life&&!aim?.hidden.has(p.target)&&!g.concealed(p.target,team)))
  for(const p of spells)zones.push(p.target?{center:p.target,radius:0}:
    {center:p,radius:Math.hypot(p.left+soulFront,p.width)})
  const bolts=g.oakBolts.filter(p=>friendly(p,team)&&!p.done)
  for(const p of bolts)zones.push({center:p,radius:Math.hypot(p.reach-p.distance+oakPath.front,oakPath.radius)})
  const feathers=g.feathers.filter(p=>releasedFeather(g,p,team))
  for(const p of feathers)zones.push({center:p,
    radius:p.seen?Math.hypot(Math.max(p.left,featherBack(p)),p.width+Math.abs(p.side))+1e-7:arrowRadius(p)})
  const rounds=g.strafes.filter(p=>friendly(p,team))
  for(const p of rounds)zones.push({center:p.start,radius:Math.hypot(barrageShape.reach,barrageShape.width)})
  const due=e=>e.kind==='minion'&&attached(e,team)&&e.dagger.until<=g.time+seconds+1e-8
  const travel=e=>e.kind==='minion'?seconds*(e.flight?flightSpeed:maxMarchSpeed):0
  const lightning=thunderZones(g,team,zones,travel,seconds)
  const pulseAim=aim?.slot!=null
  const blessing=aim?.kind==='blessing'?aim:null
  if(blessing)zones.push(blessing)
  const splashes=globalSplashes(g,team,advanceTime(g.time,seconds),aim?.hidden)
  zones.push(...splashes)
  const gao=laneGao(g,team,seconds,zones,aim?.hidden)
  const blasts=laneBlasts(g,team,seconds,zones,pulseAim||blessing?undefined:aim)
  // Conflagration resolves after every homing shot, before lane movement.
  const storms=[]
  for(const u of g.heroes)if(u.team===team&&u.stormUntil>g.time){
    const storm=stormForecast(g,u,limit,zones)
    if(storm)storms.push(storm)
  }
  const capes=[]
  for(const u of g.heroes)if(u.team===team&&u.capeAt!=null)
    capeFrames(g,u,g.time+seconds,(at,center)=>{
      const pulse={u,at,center,radius:capeRadius}
      capes.push(pulse)
      zones.push(pulse)
    })
  capes.sort((a,b)=>a.at-b.at)
  const pulses=lanePulses(g,team,seconds,zones,pulseAim?aim:undefined)
  const include=(center,radius)=>zones.push({center,radius})
  const arthur=arthurFields(g,team,seconds,include)
  const cudgel=g.pulseFields.length?cudgelFields(g,team,seconds,include):null
  const echo=echoFields(g,team,seconds,include)
  const tremor=tremorFrames(g,team,seconds,include)
  const magma=magmaFields(g,team,include)
  const dian=dianFields(g,team,seconds,include)
  const halberd=halberdFrames(g,team,seconds,include)
  const hammer=hammerFrames(g,team,seconds,include)
  const mech=mechFrames(g,team,seconds,include)
  const warrior=warriorPulses(g,team,seconds,include)
  const dread=dreadPulses(g,team,seconds,include)
  const stars=starFarm(g,team,advanceTime(g.time,seconds),include)
  const beam=beamForecast(g,team,seconds,include)
  const orbs=judgmentZones(g,team,include)
  const notes=noteZones(g,team,seconds,include)
  const plan=timeZones(g,team,seconds,travel,include)
  const sweep=storms.length||tremor?.vault||echo||legacyFlight(lightning)||dian||halberd||stars?.waves||daggers.length||bolts.length||fans.length||
    notes.length||flames.length||feathers.some(p=>!p.seen)
  const motionNeeded=sweep||plan
  const visible=g.units.filter(e=>{
    if(!e.hp||e.team===team||e.retired||e.returning||e.kind==='base'||e.kind==='tower')return false
    const reach=travel(e)
    return (due(e)||(lightning||motionNeeded)&&e.halberd||motionNeeded&&projectileMover(e)||tremor?.vault&&e.nimbus||
      zones.some(z=>dist(e,z.center)<=z.radius+reach+1e-8)||
      winds.some(w=>dist(e,w)<=w.radius+reach+1e-8)||
      fans.some(a=>dist(e,a.fan)<=reach+fanSpeed*seconds+Math.hypot(fanFront,a.fan.width)+1e-8))&&
      !aim?.hidden.has(e)&&!g.concealed(e,team)
  })
  if(!visible.some(e=>e.kind==='minion'))return contacts
  const lead=g.laneCount>=0?0:1
  const moving=visible.filter(e=>e.kind==='minion'&&e.lane!=null&&(e.speed||e.flight||e.squad))
  const march=limit&&moving.length?marchPreview(g,moving,team,limit-lead):null
  const bodies=new Map()
  const units=visible.map(e=>{
    const body=e.kind==='minion'&&march?.copies.has(e)?march.copies.get(e):fork(e)
    body.original=e
    bodies.set(e,body)
    return body
  })
  const visits=seen=>new Set(Array.from(seen??[],e=>bodies.get(e)))
  const frame={time:g.time,units,effect:()=>({}),enemies(a,r,p){
    return units.filter(e=>enemyDistance(a,e,p,r,this.time)>=0)
  }}
  let tick
  function hit(a,b,power,kind,{advance=false,stun=0,burn=0,point=a,magic=true,pure=false,basic=false,secondary=false,burst=false,freeze=false,mark,spell,seq,rocketRank,landing,wildfire,roll}={}){
    const at=frame.time,m=b.original
    if(b.invulnerable>at)return false
    if(!burst&&!basic&&(!secondary||advance)&&b.shroud>at){
      b.shroud=0
      b.invulnerable=shroudGuardEnd(at)
      return false
    }
    // A physically immune soldier can still be launched and held in
    // the second cut. A blocked spell above spends the visit only.
    const soldier=m.kind==='minion'&&!m.teleportGuards&&!g.practice?.guard.has(m)
    if(stun&&soldier&&!(b.indomitable>at))
      b.stun=Math.max(b.stun,advanceTime(at,stun*controlDuration(b,at)))
    if(kind==='halberd'&&!power)return true
    // Physical immunity prevents grenade damage but leaves the slow.
    const immune=!magic&&!pure&&b.immune>at
    if(immune&&rocketRank==null&&!advance)return true
    if(m.hero&&(spell||!magic&&!burst&&(kind==='sling'||kind==='oak')))clock?.carrierHit(a,b,power,kind,spell)
    // A camp can intercept a bolt, but only soldiers need a Last Hit bar.
    if(soldier||echo&&m.buff&&!m.teleportGuards&&!g.practice?.guard.has(m)){
      if(burn)power+=addBurning(b,at,burn)
      const bonus=frozenBonus(a,b,at)
      const missing=b.max-b.hp
      if(advance&&advanceExecutes(b))b.hp=0
      else if(!immune)b.hp=Math.max(0,b.hp-(pure?power:minionSpellDamage(g,a,b,power,at,magic,b.hp,point,bonus)))
      if(rocketRank!=null&&missing>0&&b.hp)
        b.hp=Math.max(0,b.hp-minionSpellDamage(g,a,b,rocketBonus(rocketRank,missing),at,true,b.hp,point,bonus))
      if(spell&&b.hp)captivate(b,at,spell.reduction)
      if(freeze)freezePrison(frame,b)
      if(soldier){
        if(!contacts.has(m))contacts.set(m,[])
        contacts.get(m).push({a,tick,kind,power,point,magic,pure,basic,secondary,advance,mark,spell,seq,rocketRank,landing,wildfire,roll,freezeEnd:freeze?b.frozen:undefined})
      }
      if(!b.hp)clock?.explode(b,kind)
    }
    return true
  }
  function arthurHit({u,power,point,order,seal,land},b,launch){
    if(b.kind==='minion')hit(u,b,power,land?'excalibur':'pulse',{point,magic:seal,stun:launch,seq:order})
  }
  function splash(rocket){
    while(splashes[0]?.at<=frame.time+1e-8&&splashes[0].rocket===rocket){
      const z=splashes.shift()
      for(const b of frame.enemies(z.u,z.radius,z.center)){
        if(b.kind!=='minion')continue
        const landed=hit(z.u,b,z.power,rocket?'rocket':'sunArrow',{magic:false,rocketRank:rocket?z.rank:undefined})
        if(landed&&!rocket)slowArrow(frame,b,z.rank)
      }
    }
  }
  const marked=units.filter(due)
  // Only copy released throws. Keep seen units and strike callbacks
  // private so a forecast cannot mark, slow or spend a live target.
  frame.daggers=daggers.map(p=>({...p,seen:visits(p.seen),
    strike:b=>!(b.immune>frame.time)&&hit(p.u,b,p.damage,'sling',{magic:false})}))
  // A wave touches each body once. Hearts from the same cast share
  // only successful hits. A future launch can still pick another target.
  const hearts=new Map()
  frame.dajiShots=[]
  for(const p of spells){
    if(p.target&&!bodies.has(p.target))continue
    if(!hearts.has(p.struck))hearts.set(p.struck,visits(p.struck))
    const struck=hearts.get(p.struck)
    frame.dajiShots.push({...p,target:bodies.get(p.target),struck,impact(b){
      const power=p.i===2&&struck.has(b)?p.power*repeatHeart:p.power
      const landed=hit(p.u,b,power,'daji',{spell:p,stun:p.i===1?charmDuration:0})
      if(!p.i||landed)struck.add(b)
    }})
  }
  frame.oakBolts=copyOakBolts(bolts,bodies,(p,b,power)=>hit(p.u,b,power,'oak',{magic:false}))
  const thunder=lightning&&thunderFlight(g,lightning,frame,bodies,hit)
  // Preserve release order between piercing basics and the first-body
  // arrows. Only the private copy may advance or consume a contact.
  let darts=feathers.map(p=>p.seen?{...p,seen:visits(p.seen),flight:null,
    strike:b=>hit(p.u,b,p.damage,'feather',{basic:true})}:{...p})
  let strafes=rounds.map(p=>({...p,seen:visits(p.seen)}))
  const strafeHit=(_,a,b,roll,power)=>hit(a,b,power,'strafe',{basic:true,magic:false})
  const trackShots=storms.length||capes.length||arthur||cudgel||echo||tremor||magma||dian||halberd||hammer||mech||warrior||dread||stars||splashes.length||blessing||thunder||darts.length||strafes.length||bolts.length||frame.dajiShots.length||
    marked.length||daggers.length||gao||pulses||blasts||notes.length||orbs.length||plan?.shots.length||plan?.carriers.length
  const schedule=trackShots&&(g.shots.length||g.queue.length||thunder)?shotSchedule(g,team,bodies,null,null,plan):null
  const clock=plan&&timeFlight(g,plan,frame,bodies,hit,schedule)
  // Sling scans before all Tempest steps. Keep the previous pose until
  // this frame's dagger has crossed, then advance for fuses, Soul Impact and Oak Bolt.
  const motion=clock||(sweep?projectileMotion(g,frame,bodies):null)
  const chain=notes.length?noteFlight(g,notes,bodies,frame,hit,clock):null
  const fields=winds.map(w=>({w,seen:visits(w.struck),last:impactTime(g.time,w.lastScan-g.time)}))
  const lastField=Math.max(...storms.map(s=>s.last),capes.at(-1)?.at??0,arthur?.last??0,cudgel?.last??0,echo?.last??0,tremor?.last??0,magma?.last??0,dian?.last??0,halberd?.last??0,hammer?.last??0,mech?.last??0,warrior?.last??0,dread?.last??0,stars?.last??0,gao?.last??0,splashes.at(-1)?.at??0,blessing?.at??0,...marked.map(b=>b.dagger.until),pulses?.last??0,blasts?.last??0,...fields.map(f=>f.last))
  const throws=fans.map(a=>copyFan(g,frame,a,bodies,(caster,b,power)=>
    hit(a,b,power,'fan',{point:{x:caster.x,y:caster.y}}),clock))
  const fireHit=p=>(b,m,stun,slow,pure,power)=>b.hero&&p.struck?
    flameBlocker(g,b,power,p,frame.time,clock):hit(p.u,b,power,'fire',{stun,burn:p.burn})
  copyFlames(frame,flames,vortices,bodies,fireHit)
  function stormHits(){
    for(const storm of storms)storm.scan(tick,frame.time,units,(b,point)=>{
      if(b.kind!=='minion')return
      const a=storm.u
      if(!(b.indomitable>frame.time||b.invulnerable>frame.time||b.teleportGuards||g.practice?.guard.has(b.original)))
        b.slow=Math.max(b.slow,frame.time+1)
      hit(a,b,stormDamage(b)+frozenBonus(a,b,frame.time),'storm',{point,magic:false,pure:true,secondary:true})
    })
  }
  // A later teammate can still discharge before the pending march.
  if(storms.length&&g.nextWalker!=null){tick=0;stormHits()}
  // In a bot or player decision the current walk is still outstanding.
  // Match.tick resolves feathers before fire and Strafe between time shots and bombs.
  for(tick=1;tick<=limit;tick++){
    frame.time=advanceTime(g.time,tick/tickRate)
    if(!beam?.pending()&&!thunder?.pending()&&!frame.daggers.length&&!frame.dajiShots.length&&!frame.oakBolts.length&&!darts.length&&!strafes.length&&
      !orbs.length&&!chain?.flights.length&&!clock?.pending()&&frame.time>lastField&&
      !frame.fireballs.length&&!frame.cinders.length&&!throws.some(t=>t.caster.fan))break
    if(march&&tick>lead)march.step(tick-1)
    motion?.lift()
    stars?.advance(frame.time,bodies,({u,power,area,launch},b)=>{
      if(b.kind==='minion')hit(u,b,power,'star',{point:area.point,stun:launch,magic:false})
    })
    // Detonations run before new throws and before queued spells. An
    // intervening throw can replace the mark on the private body.
    for(const b of marked){
      const mark=b.dagger
      if(!b.hp||!mark||mark.until>frame.time)continue
      b.dagger=null
      hit(mark.owner,b,slingBurst(mark,b.max,b.hp),'sling',{burst:true,magic:false,mark})
    }
    if(frame.daggers.length)advanceDaggers(frame,1/tickRate)
    gao?.advance(frame,hit,bodies,tick)
    arthur?.land?.(frame,arthurHit)
    motion?.move()
    tremor?.sweep(frame,({u,point,power,launch,magic=false,advance},b)=>
      b.kind==='minion'&&hit(u,b,power,advance?'advance':magic?'blaze':'ram',
        {point,magic,stun:launch,advance:!!advance,secondary:!!advance}),units)
    mech?.advance(frame,({u,cast,point,stun},b,roll)=>{
      if(b.kind==='minion')hit(u,b,cast.damage,'mech',{magic:false,point,stun,roll})
    })
    hammer?.advance(frame,({u,power,point},b)=>{
      if(b.kind==='minion')hit(u,b,power,'hammer',{magic:false,point})
    })
    magma?.pull(frame)
    halberd?.advance(frame,({u,power,point,launch},b,pure)=>{
      if(b.kind==='minion'||launch)hit(u,b,power,'halberd',{magic:false,point,pure,stun:launch})
    })
    if(schedule)advanceLaneItems(g,schedule,frame.time,clock)
    tremor?.advance(frame,({u,order,point,power,launch},b)=>
      b.kind==='minion'&&hit(u,b,power,'pulse',{point,magic:false,stun:launch,seq:order}))
    magma?.resolve(frame,({u,order},b,power)=>{
      if(b.kind==='minion')hit(u,b,power,'pulse',{point:u,magic:false,seq:order})
    })
    dian?.advance(frame,({u,power,point,pure,secondary,order},b)=>
      hit(u,b,power,'pulse',{magic:false,point,pure,secondary,seq:order}),bodies)
    dread?.advance(frame,({u,power,center,order,direction},b)=>{
      if(b.kind!=='minion'||!hit(u,b,power,'pulse',{point:center,seq:order,stun:.5}))return
      if(b.hp&&!(b.indomitable>frame.time)){
        b.fearUntil=advanceTime(frame.time,.5*controlDuration(b,frame.time))
        b.fleeDir=fleeDirection(center,b,direction)
      }
    })
    warrior?.advance(frame,({u,power,center,order},b)=>{
      if(b.kind==='minion')hit(u,b,power,'pulse',{burst:true,point:center,seq:order})
    })
    stars?.queued(frame.time,bodies,({u,power,burn,order,wildfire,roll},b)=>{
      if(b.kind==='minion')hit(u,b,power,'pulse',{magic:!!burn,burst:burn,seq:order,basic:!!wildfire,wildfire,roll})
    })
    arthur?.advance(frame,arthurHit)
    cudgel?.advance(frame,({u,f,order},b)=>{
      if(b.kind==='minion')hit(u,b,f.power,'pulse',{magic:false,stun:1,seq:order})
    })
    echo?.advance(frame,units,({u,power,point,order},b)=>{
      hit(u,b,power,'pulse',{point,seq:order})
    },clock)
    thunder?.queued()
    clock?.fuses()
    beam?.advance(frame,hit)
    pulses?.resolve(frame,hit)
    blasts?.resolve(frame,hit,blasts.sun)
    for(const {w,seen,last} of fields){
      if(frame.time+1e-8<w.at||frame.time>last)continue
      const {u,power}=w.strike
      sweepWind(frame,u,w,w.radius,seen,b=>hit(u,b,power(),'wind',{stun:windLaunch}))
    }
    for(const {caster,walk} of throws){
      if(!caster.fan)continue
      if(walk)Object.assign(caster,walk(frame.time))
      advanceFan(frame,caster,1/tickRate)
    }
    thunder?.wave()
    if(orbs.length)forecastJudgment(frame,orbs,hit)
    if(darts.length)darts=darts.filter(p=>{
      if(p.seen)return sweepFeather(frame,p,1/tickRate)
      const b=advanceArrow(frame,p,1/tickRate)
      if(!b)return p.left>1e-7
      if(b.hero)screenArrow(g,p,b,frame.time,clock)
      hit(p.u,b,p.damage,p.scatter?'burst':'volley')
      return false
    })
    advanceFire(frame,1/tickRate)
    advanceDaji(frame,1/tickRate)
    chain?.advance()
    clock?.advance()
    if(strafes.length)strafes=strafes.filter(p=>advanceStrafeRound(frame,p,strafeHit))
    splash(true)
    blasts?.resolve(frame,hit,blasts.bombs)
    if(frame.oakBolts.length)advanceOakBolts(frame)
    splash(false)
    thunder?.fly(schedule,tick)
    if(schedule)advanceLaneShots(g,schedule,tick,frame.time,clock)
    dian?.cleaves(frame,({u,power,point,order,roll,fury},b)=>{
      const options={basic:true,point,magic:false,seq:order}
      if(b.teleportGuards||g.practice?.guard.has(b.original))return false
      if(!hit(u,b,power,'cleave',{...options,roll}))return false
      if(fury&&b.hp)hit(u,b,fury,'cleave',{...options,pure:true,secondary:true})
      return true
    })
    while(capes[0]?.at<=frame.time+1e-8){
      const {u,center}=capes.shift()
      for(const b of frame.enemies(u,capeRadius,center))if(b.kind==='minion')
        hit(u,b,capePower(u,b),'cape',{point:center,secondary:true})
    }
    if(storms.length)stormHits()
  }
  // A fresh cast has zero steps. A buffered cast follows the committed
  // impacts on its release tick, before soldiers take their next step.
  if(blessing){
    tick=limit
    const {u,center,radius,damage,mark}=blessing
    for(const b of frame.enemies(u,radius,center)){
      if(b.kind!=='minion')continue
      const hp=b.hp
      hit(u,b,damage,'blessing',{point:center})
      if(hp>b.hp)mark(b,hp)
    }
  }
  return contacts
}
