import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {clearLine} from '../web/nav.js'
import {devaraActions} from '../web/assets/devara-actions.js'
import {zhaojunActions} from '../web/assets/zhaojun-actions.js'
import {luBuActions} from '../web/assets/lu-bu-actions.js'
import {tickRate} from '../web/match-clock.js'
import {blastLabel} from '../web/blast-danger.js'
import {flashLanding} from '../web/common.js'
import {flashThreat} from '../web/flash-danger.js'
import {judgmentImpact} from '../web/judgment.js'
import {incomingHits,incomingFire} from '../web/team-aid.js'
import {purifyForecast} from '../web/purify-forecast.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {groundWarning,spellLanding} from '../web/ground-danger.js'
import {evadeSpell} from '../web/bot-combat.js'

const hero=id=>heroes.find(h=>h.id===id)
function scene(id=152,slot=1,defender=166){
  const g=new Match(hero(defender),{auto:false},null,heroes,null,'Standard',null,hero(id))
  const [u,a]=g.heroes
  const distance=id===117?2.5:6
  Object.assign(a,{x:50-distance,y:50,revealed:30})
  Object.assign(u,{x:50,y:50})
  g.bot=g.defend=()=>{}
  if(slot>=0)assert.ok(g.cast(a,slot,{x:1,y:0,distance}))
  function step(n=1){while(n-->0)g.tick(1/30)}
  return {g,u,a,step}
}

// First visible tick and first contact tick, starting from the cast.
// Time Lapse hits immediately on creation. Only its delayed blast remains.
for(const [id,slot,kind,start,end] of [
  [152,1,'prison',9,36],[106,1,'breeze',2,17],[117,1,'slam',0,22],
  [169,1,'afterglow',8,23],[112,0,'grenade',3,18],[112,2,'air',1,22],
  [123,2,'landing',0,45],[537,1,'judgment',7,15],[118,2,'timeLapse',17,167]
]){
  test(kind+' counts down from the ground tell to the real impact',()=>{
    const {g,u,step}=scene(id,slot)
    for(let i=0;i<start;i++){
      assert.equal(groundWarning(g),undefined)
      step()
    }
    const taken=u.taken
    for(let i=start;i<end;i++){
      const seed=g.seed
      const warning=groundWarning(g)
      assert.equal(warning.zone.kind,kind)
      assert.equal(warning.at,end/30)
      assert.equal(warning.zone.seen.size,0)
      assert.equal(g.seed,seed)
      assert.equal(u.taken,taken)
      if(i===end-1||kind==='timeLapse'&&i===start)assert.ok(!warning.exit)
      step()
    }
    if(kind==='landing'){
      assert.ok(u.stun>g.time)
      assert.equal(u.taken,taken)
      assert.equal(groundWarning(g).zone.kind,'halberdSweep')
      step(18)
    }
    assert.ok(u.taken>taken)
    assert.equal(groundWarning(g),undefined)
  })
}

test('walking along the guide clears a freeze and a delayed blast, even after the opening slow',()=>{
  for(const [id,slot,wait] of [[152,1,9],[118,2,117],[112,2,1],[537,1,7],[123,2,0]]){
    const {g,u,step}=scene(id,slot)
    step(wait)
    const {exit,at,zone}=groundWarning(g)
    assert.ok(exit&&!exit.partial,id)
    const taken=u.taken
    g.input.move=exit
    step(Math.round((at-g.time)*30))
    assert.ok(dist(u,zone)>zone.radius,id)
    assert.equal(u.taken,taken,id)
    assert.ok(!(u.stun>at))
  }
})

test('a partial exit actually reduces center damage and disappears at the bonus boundary',()=>{
  for(const [id,start,end,factor] of [[169,8,23,.5],[117,0,22,1/1.5]]){
    const stationary=scene(id)
    stationary.step(end)
    const {g,u,step}=scene(id)
    step(start)
    const {exit,zone}=groundWarning(g)
    assert.ok(exit.partial)
    assert.equal(zone.inner,1.5)
    g.input.move=exit
    step(end-start-1)
    assert.ok(dist(u,zone)>zone.inner&&dist(u,zone)<zone.radius)
    assert.ok(!groundWarning(g).exit)
    step()
    assert.ok(Math.abs(u.taken-stationary.u.taken*factor)<1e-6)
  }
})

test('the impact tick cannot be used to escape, and a swing, stun or expiring speed boost changes reach',()=>{
  const {g,u,step}=scene()
  step(9)
  const {at,zone}=groundWarning(g)
  u.speed=zone.radius/(at-g.time-.02)
  assert.ok(!groundWarning(g).exit)
  u.sprintUntil=at
  assert.ok(groundWarning(g).exit)
  u.sprintUntil=g.time+.02
  assert.ok(!groundWarning(g).exit)
  u.speed=4
  u.stun=g.time+.45
  assert.ok(!groundWarning(g).exit)
  u.stun=0
  u.swingMotion={start:u.attackAt,action:u.action,melee:true,contact:at-.3}
  assert.ok(!groundWarning(g).exit)
  u.swingMotion=null
  assert.ok(groundWarning(g).exit)
  u.teleport={}
  assert.ok(!groundWarning(g).exit)
})

test('visible ground is enough for a route, independently of caster visibility and bot reaction memory',()=>{
  const {g,u,a,step}=scene()
  step(9)
  a.revealed=0
  a.hiddenUntil=10
  assert.ok(g.concealed(a,u.team))
  const {at,zone}=groundWarning(g)
  assert.equal(zone.seen.size,0)
  u.recall=at
  assert.ok(groundWarning(g))
  u.recall=at-.01
  assert.equal(groundWarning(g),undefined)
  u.recall=0
  for(const key of ['invulnerable','untargetableUntil']){
    u[key]=at+.01
    assert.equal(groundWarning(g),undefined)
    u[key]=0
  }
  g.practice.guard.add(u)
  assert.equal(groundWarning(g),undefined)
  g.practice.guard.delete(u)
  g.settings.shotWarnings=false
  assert.equal(groundWarning(g),undefined)
  g.settings.shotWarnings=true
  g.replay=true
  assert.equal(groundWarning(g),undefined)
  g.replay=false
  zone.team=u.team
  assert.equal(groundWarning(g),undefined)
})

test('a cancelled prison stops warning, while detached Afterglow survives its caster',()=>{
  for(const id of [152,169]){
    const {g,u,a,step}=scene(id)
    step(9)
    assert.ok(groundWarning(g))
    g.hurt(u,a,1e6,false,true)
    assert.ok(!a.hp)
    step()
    assert.equal(!!groundWarning(g),id===169)
    assert.equal(g.warnings.length,id===169?1:0)
    assert.ok(!g.fx.some(f=>f.kind==='prison'))
    step(26)
    assert.equal(u.taken>0,id===169)
  }
})

test('the route does not cut through another impact or an enemy tower to reach clear ground',()=>{
  const {g,u,a,step}=scene()
  step(9)
  const first=groundWarning(g).exit
  const point={x:u.x+first.x*1.4,y:u.y+first.y*1.4}
  const hazard=g.warn(a,point,.6,1,'air')
  for(const obstruction of [hazard,{...point,range:.6,team:a.team,hp:1}]){
    if(obstruction!==hazard){
      g.warnings.pop()
      g.defenses.push(obstruction)
    }
    const {exit}=groundWarning(g)
    assert.ok(exit)
    const end={x:u.x+exit.x*exit.d,y:u.y+exit.y*exit.d}
    assert.ok(clearLine(u,end))
    assert.ok(exit.x*first.x+exit.y*first.y<.91)
  }
})

test('after reacting, a bot can leave Afterglow’s center without running back before the strike',()=>{
  const {g,u,step}=scene(169)
  step(8)
  u.x+=.8
  u.speed=4
  const zone=g.warnings[0]
  for(let i=8;i<23;i++){
    assert.equal(evadeSpell(g,u,1/30),i>=13)
    step()
  }
  assert.ok(dist(u,zone)>zone.inner&&dist(u,zone)<zone.radius)
  const stationary=scene(169)
  stationary.step(23)
  assert.equal(u.taken,stationary.u.taken/2)
})

const {prison}=zhaojunActions
const release=Math.ceil(prison.release*tickRate/1000)
const contact=Math.ceil((prison.release+prison.delay)*tickRate/1000)
const east={x:1,y:0},west={x:-1,y:0}

test('Prison gives the whole warning window to a late entrant, clearing on a stop or turn',()=>{
  const {g,u,step}=scene()
  u.x+=5.5
  g.input.move=west
  step(release-1)
  assert.equal(groundWarning(g),undefined)
  step()
  u.x=55.5
  const [zone]=g.warnings
  const before=[g.seed,u.x,u.y,u.runDistance,u.hp,zone.seen.size]
  const w=groundWarning(g)
  assert.ok(w.entering&&!w.exit)
  assert.equal(w.at,contact/tickRate)
  assert.equal(blastLabel(u,w),'Prison · Entering')
  for(const [obj,key,value] of [[g.input,'move',east],[g.input,'move',{x:0,y:0}],
    [g.input,'attack',true],[u,'windup',true],[u,'stun',2],[u,'fearUntil',2],
    [u,'staffDash',{}],[g,'botPlayer',true],[g.settings,'shotWarnings',false],[g,'replay',true]]){
    const old=obj[key]
    obj[key]=value
    assert.equal(groundWarning(g),undefined,key)
    obj[key]=old
  }
  assert.deepEqual([g.seed,u.x,u.y,u.runDistance,u.hp,zone.seen.size],before)
  step(contact-release-1)
  assert.ok(dist(w.route,u)<1e-8)
  assert.equal(blastLabel(u,groundWarning(g)),'Prison · Freeze')
  step()
  assert.equal(u.frozen-g.time,2.5)
  assert.equal(groundWarning(g),undefined)
})

test('Prison respects spell protection on its exact tick and distinguishes control immunity from magic immunity',()=>{
  for(const [patch,label] of [[{shroud:1.21},null],[{shroud:1.2},'Freeze'],
    [{invulnerable:1.21},null],[{untargetableUntil:1.21},null],[{immune:2},'Freeze'],
    [{indomitable:1.2},'Freeze'],[{indomitable:1.21},'Damage'],[{boots:1422},'Freeze'],
    [{magicItems:new Set([1227]),hp:1100,magic:100},'Damage']]){
    const {g,u,step}=scene()
    step(release)
    Object.assign(u,patch)
    const w=groundWarning(g),hp=u.hp
    if(label)assert.equal(blastLabel(u,w),'Prison · '+label)
    else assert.equal(w,undefined)
    assert.equal(u.hp,hp)
    assert.ok(!u.manaShield)
    step(contact-release)
    assert.equal(u.hp<hp,!!label)
    assert.equal(u.frozen>g.time,label==='Freeze')
    if(patch.boots)assert.ok(Math.abs(u.frozen-g.time-1.875)<1e-8)
    if(patch.magicItems)assert.ok(u.manaShield)
  }
})

test('Prison tracks defense buttons on entry and drops them while moving clear',()=>{
  for(const id of [166,167,174]){
    const {g,u,step}=scene(152,1,id)
    const remain=id===174?7:15
    step(contact-remain)
    if(id===166)u.common='cleanse'
    const hint=()=>id===166?purifyForecast(g):id===167?shroudThreat(g,u):windsThreat(g,u)?.hit
    u.x=52.9
    g.input.move=west
    assert.equal(hint()?.at,contact/tickRate)
    assert.equal(incomingHits(g,u)[0].at,contact/tickRate)
    u.x=52.1
    g.input.move=east
    assert.equal(blastLabel(u,groundWarning(g)),'Prison · Moving clear')
    assert.equal(hint(),undefined)
    assert.equal(incomingHits(g,u),undefined)
    step(remain)
    assert.ok(!u.taken&&!u.frozen)
  }
})

test('Flash into Prison shows the landing clock even during Recall and keeps the real caster life',()=>{
  const {g,u,a,step}=scene()
  u.x=54
  u.common='flash'
  step(release)
  const point=flashLanding(u,west)
  u.recall=g.time+.1
  assert.ok(groundWarning(g,point).landingOnly)
  assert.equal(spellLanding(g,point).label,'In Prison · 0.9s')
  u.x=52
  assert.equal(spellLanding(g,flashLanding(u,east)),undefined)
  u.x=54
  u.recall=0
  a.life++
  assert.equal(groundWarning(g,point),undefined)
  assert.equal(spellLanding(g,point),undefined)
  a.life--
  step(contact-release-1)
  assert.equal(spellLanding(g,point).label,'In Prison · 0.03s')
  assert.ok(g.useCommon(u,west))
  step()
  assert.ok(u.frozen>g.time)
  assert.equal(spellLanding(g,point),undefined)
})

if(process.env.PRISON_SWEEP)test('Prison guide and defense prompts match 720 walks over open ground and river banks',()=>{
  let entries=0,escapes=0
  for(const [x,y] of [[50,50],[55,50],[57,48]])for(const d of [0,1,2.4,2.5,2.6,3.2,4,5,5.5,6])for(let k=0;k<24;k++){
    const {g,u,a,step}=scene(152,-1)
    Object.assign(a,{x:x-6,y})
    Object.assign(u,{x:x+d,y})
    assert.ok(g.cast(a,1,{...east,distance:6}))
    step(release)
    const [zone]=g.warnings,angle=k*Math.PI/12
    g.input.move={x:Math.cos(angle),y:Math.sin(angle)}
    const w=groundWarning(g)
    const predicted=!!w&&dist(w.route,zone)<=zone.radius
    const prompt=incomingHits(g,u)?.[0]
    step(contact-release-1)
    if(w)assert.ok(dist(u,w.route)<1e-7)
    step()
    const hit=u.frozen>g.time
    assert.equal(predicted,hit,JSON.stringify({x,y,d,k}))
    assert.equal(prompt?.at,hit?g.time:undefined)
    if(w?.entering)entries++
    if(w&&!hit)escapes++
  }
  assert.ok(entries>0&&escapes>0)
})

const launchTime=luBuActions.leap.landing/1000
const sweepTime=(luBuActions.leap.follow+luBuActions.sweep.contact)/1000
const launchTick=launchTime*tickRate,sweepTick=sweepTime*tickRate

test('the landing guide catches a runner outside the ring and switches to true damage while airborne',()=>{
  const {g,u,a,step}=scene(123,2)
  const d=7.8,dir={x:.5,y:Math.sqrt(.75)}
  Object.assign(u,{x:50+d*dir.x,y:50+d*dir.y,common:'flash',immune:3})
  step(18)
  g.input.move={x:-dir.x,y:-dir.y}
  const first=groundWarning(g)
  assert.equal(blastLabel(u,first),'Lu Bu · Entering')
  assert.equal(first.at,launchTime)
  assert.equal(incomingHits(g,u)[0].power,0)
  assert.equal(incomingFire(g,u).damage,0)
  g.input.move=dir
  assert.equal(groundWarning(g),undefined)
  assert.equal(incomingHits(g,u),undefined)
  g.input.move={x:-dir.x,y:-dir.y}
  step(launchTick-19)
  assert.ok(dist(u,first.route)<1e-8)
  assert.equal(blastLabel(u,groundWarning(g)),'Lu Bu · Launch')
  step()
  assert.equal(u.launchedUntil,launchTime+1)
  g.input.move=dir
  a.ranks[2]++
  const hp=u.hp
  for(let tick=launchTick;tick<sweepTick;tick++){
    const w=groundWarning(g)
    assert.equal(w.zone.follow,a)
    assert.equal(w.at,sweepTime)
    assert.equal(w.exit,undefined)
    assert.equal(blastLabel(u,w),'Sweep · True damage')
    assert.deepEqual(spellLanding(g,flashLanding(u,dir)),{clear:false,label:'Flash locked · Sweep'})
    const hits=incomingHits(g,u)
    // Holding outward through recovery reaches the rim at 2.8s.
    const rim=g.time>=1.9
    assert.deepEqual(hits.map(h=>h.at),rim?[sweepTime,2.8]:[sweepTime])
    assert.ok(hits.every(h=>h.pure&&!h.magic))
    assert.equal(incomingFire(g,u).damage,rim?800:650)
    step()
  }
  assert.equal(hp-u.hp,650)
  assert.equal(groundWarning(g),undefined)
  g.input.move={x:0,y:0}
  assert.equal(incomingHits(g,u),undefined)
  g.input.move=dir
  assert.equal(incomingHits(g,u)[0].at,2.8)
  step(21)
  assert.equal(hp-u.hp,800)
  assert.equal(incomingHits(g,u),undefined)
})

test('Lu Bu can move the danger with Flash in either direction without shifting the arena',()=>{
  for(const entering of [true,false]){
    const {g,u,a,step}=scene(123,2)
    u.x=entering?58:46
    a.common='flash'
    step(sweepTick-1)
    assert.equal(!!groundWarning(g),!entering)
    assert.equal(!!incomingHits(g,u),!entering)
    assert.ok(g.useCommon(a,east))
    assert.deepEqual(a.arena.center,{x:50,y:50})
    assert.equal(groundWarning(g)?.zone.x,entering?54:undefined)
    assert.equal(!!incomingHits(g,u),entering)
    const hp=u.hp
    step()
    assert.equal(hp-u.hp,entering?650:0)
  }
})

test('a mobile sweep never tracks a hidden, replaced or defeated caster',()=>{
  const {g,a,u,step}=scene(123,2)
  step(launchTick)
  const w=groundWarning(g)
  const absent=()=>{
    assert.equal(groundWarning(g),undefined)
    assert.equal(incomingHits(g,u),undefined)
    assert.equal(spellLanding(g,flashLanding(u,east)),undefined)
  }
  a.revealed=0
  a.hiddenUntil=10
  absent()
  a.hiddenUntil=0
  a.halberdSlash=null
  absent()
  a.halberdSlash=w.zone.swing
  assert.equal(groundWarning(g).zone,w.zone)
  g.hurt(u,a,1e6,false,true)
  absent()
  step(sweepTick-launchTick)
  assert.equal(u.taken,0)
})

test('control immunity skips the launch and leaves time to block the sweep, Winds cannot absorb it',()=>{
  for(const id of [167,174]){
    const {g,u,step}=scene(123,2,id)
    u.indomitable=launchTime+.01
    assert.equal(groundWarning(g),undefined)
    step(launchTick)
    assert.ok(!u.launchedUntil)
    assert.equal(groundWarning(g).at,sweepTime)
    if(id===167){
      assert.equal(shroudThreat(g,u).at,sweepTime)
      assert.ok(g.cast(u,0))
      assert.equal(groundWarning(g),undefined)
    }else{
      assert.equal(windsThreat(g,u),undefined)
      assert.ok(g.cast(u,1))
      assert.equal(groundWarning(g).at,sweepTime)
    }
    const hp=u.hp
    step(sweepTick-launchTick)
    assert.equal(hp-u.hp,id===167?0:650)
  }
})

test('Flash predicts the first rim contact and respects the last available sweep escape tick',()=>{
  const {g,u,step}=scene(123,2)
  u.common='flash'
  u.x=57
  step(launchTick)
  const p=flashLanding(u,west)
  assert.ok(groundWarning(g,p).landingOnly)
  assert.equal(spellLanding(g,p).label,'Rim + Sweep · 0.10s')
  u.x=53
  u.stun=sweepTime
  assert.equal(spellLanding(g,flashLanding(u,east)).clear,false)
  u.stun=(sweepTick-1)/tickRate
  assert.equal(spellLanding(g,flashLanding(u,east)).clear,true)
  step(sweepTick-launchTick-1)
  assert.ok(g.useCommon(u,east))
  const hp=u.hp
  step()
  assert.equal(hp,u.hp)
})

if(process.env.LEAP_ROUTES)test('both warnings and defensive forecasts match 720 walks near the landing and sweep',()=>{
  for(const sweep of [false,true]){
    let entries=0,exits=0
    const begin=sweep?launchTick:18,end=sweep?sweepTick:launchTick
    for(const [x,y] of [[50,50],[55,50],[57,48]])for(const d of [3.5,5,5.3,5.4,6.5])for(let k=0;k<24;k++){
      const {g,u,a,step}=scene(123,-1)
      Object.assign(a,{x:x-6,y})
      Object.assign(u,{x:x+d,y,indomitable:sweep?3:0})
      assert.ok(g.cast(a,2,{...east,distance:6}))
      step(begin)
      const [zone]=g.warnings,angle=k*Math.PI/12
      g.input.move={x:Math.cos(angle),y:Math.sin(angle)}
      const w=groundWarning(g)
      const predicted=!!w&&dist(w.route,zone)<=zone.radius+1e-8
      const prompt=incomingHits(g,u)?.find(hit=>hit.source===zone.strike)
      step(end-begin-1)
      const hp=u.hp
      step()
      const hit=sweep?hp-u.hp>=650:u.launchedUntil>g.time
      assert.equal(predicted,hit,JSON.stringify({sweep,x,y,d,k}))
      assert.equal(prompt?.at,hit?g.time:undefined)
      if(w?.entering)entries++
      if(w&&!hit)exits++
    }
    assert.ok(entries>0&&exits>0)
  }
})

function arenaScene(outside,tick,defender=166){
  const s=scene(123,2,defender)
  const dir={x:.5,y:Math.sqrt(.75)},d=outside?6.5:3.6
  Object.assign(s.u,{x:50+d*dir.x,y:50+d*dir.y,common:'flash',indomitable:launchTime+.01})
  s.step(tick)
  const move=outside?{x:-dir.x,y:-dir.y}:dir
  return {...s,move,aim:()=>spellLanding(s.g,flashLanding(s.u,move))}
}

test('Flash can dodge the sweep and take the rim, or enter both on the same tick',()=>{
  for(const enter of [true,false]){
    const {g,u,a,aim,move,step}=arenaScene(enter,sweepTick-3)
    const hp=u.hp
    assert.deepEqual(aim(),enter?{clear:false,label:'Rim + Sweep · 0.10s'}:
      {clear:false,partial:true,label:'Sweep clear · Rim hit'})
    assert.ok(g.useCommon(u,move))
    const risk=incomingHits(g,u)
    assert.equal(risk.at(-1).source,a.arena)
    assert.equal(risk.at(-1).pure,enter)
    assert.equal(incomingFire(g,u).damage,enter?800:150)
    step(3)
    assert.equal(hp-u.hp,enter?800:150)
    assert.equal(u.halberdSlow,sweepTime+2)
    assert.equal(u.halberdRate,.3)
    assert.equal(spellLanding(g,flashLanding(u,{x:-move.x,y:-move.y})),undefined)
    assert.equal(incomingHits(g,u),undefined)
  }
})

test('the rim uses the last sampled side, not an intermediate position or hidden caster',()=>{
  const {g,u,a,step,aim,move}=arenaScene(false,sweepTick)
  const before={x:u.x,y:u.y}
  const p=flashLanding(u,move)
  assert.equal(aim().label,'Arena rim · 0.10s')
  Object.assign(u,{x:p.x,y:p.y})
  step()
  assert.equal(spellLanding(g,before),undefined)
  assert.equal(incomingHits(g,u)[0].at,2.2)
  a.revealed=0
  a.hiddenUntil=10
  assert.equal(incomingHits(g,u),undefined)
  assert.equal(spellLanding(g,p).label,'Arena rim · 0.07s')
  Object.assign(u,before)
  const hp=u.hp
  step(2)
  assert.equal(hp,u.hp)
  assert.equal(aim().label,'Arena rim · 0.10s')
})

test('the rim respects its last APK scan, protection and a single Shroud block',()=>{
  const last=launchTick+(luBuActions.leap.active-luBuActions.leap.interval)*tickRate/1000
  for(const tick of [last-1,last]){
    const {g,u,aim,step,move}=arenaScene(true,tick)
    const hp=u.hp
    assert.equal(aim()?.label,tick===last?undefined:'Arena rim · 0.03s')
    assert.ok(g.useCommon(u,move))
    step(3)
    assert.equal(hp-u.hp,tick===last?0:150)
  }
  for(const key of ['invulnerable','untargetableUntil','shroud']){
    const {u,aim}=arenaScene(true,sweepTick)
    u[key]=2.21
    assert.equal(aim(),undefined)
    u[key]=2.2
    assert.equal(aim().label,'Arena rim · 0.10s')
  }
  for(const early of [true,false]){
    const {g,u,aim,step,move}=arenaScene(true,early?launchTick:sweepTick-4,167)
    u.shroud=sweepTime+.1
    assert.equal(aim()?.label,early?'In Sweep · 0.6s':undefined)
    assert.ok(g.useCommon(u,move))
    const forecast=incomingFire(g,u)
    step(sweepTick-Math.round(g.time*tickRate))
    assert.equal(forecast.health,u.hp)
    assert.equal(u.shroud,0)
    assert.equal(!!u.halberdSlow,false)
  }
})

if(process.env.LEAP_ROUTES)test('the rim forecast matches 768 Flash and walking routes, including arena expiry',()=>{
  const last=launchTick+luBuActions.leap.active*tickRate/1000
  for(const flash of [true,false]){
    let contacts=0
    for(const start of [sweepTick+12,last-6])for(const d of [0,3.5,5.2,5.3,5.4,6.2,7,9])for(let k=0;k<24;k++){
      const {g,u,a,step}=scene(123,2)
      Object.assign(u,{x:50+d*.5,y:50+d*Math.sqrt(.75),common:'flash'})
      step(start)
      const angle=k*Math.PI/12,move={x:Math.cos(angle),y:Math.sin(angle)}
      let label
      if(flash){
        label=spellLanding(g,flashLanding(u,move))?.label
        assert.ok(g.useCommon(u,move))
      }else g.input.move=move
      const risk=incomingHits(g,u)?.find(hit=>hit.source===a.arena)
      const hp=u.hp
      let at
      for(let tick=0;tick<27;tick++){
        step()
        if(u.hp<hp){at=g.time;contacts++;break}
      }
      assert.equal(risk?.at,at,JSON.stringify({flash,start,d,k}))
      if(flash)assert.equal(!!label,!!at)
    }
    assert.ok(contacts>0)
  }
})

test('one released joystick step updates Prison entry, escape and the last safe tick',()=>{
  for(const [gap,left,label,hit] of [
    [.05,8,'Entering',true],[-.05,8,'Moving clear',false],
    [.25,8,null,false],[-.25,8,'Freeze',true],
    [.05,1,null,false],[-.05,1,'Freeze',true]
  ]){
    const {g,u,step}=scene()
    step(contact-left)
    const [zone]=g.warnings
    u.x=zone.x+zone.radius+gap
    const dir=gap>0?west:east
    g.input.flick=dir
    const before=[u.x,u.y,g.seed,u.hp]
    const warning=groundWarning(g)
    if(label)assert.equal(blastLabel(u,warning),'Prison · '+label)
    else assert.equal(warning,undefined)
    assert.deepEqual([u.x,u.y,g.seed,u.hp],before)
    g.input.flick=undefined
    g.input.move=dir
    step()
    g.input.move={x:0,y:0}
    if(warning?.route&&left>1)assert.ok(dist(warning.route,u)<1e-8)
    step(left-1)
    assert.equal(u.frozen>g.time,hit)
  }
})

test('Time Lapse closes through windup, misses in flight and checks the exact landing',()=>{
  const land=Math.ceil(luBuActions.leap.landing*tickRate/1000)
  for(const [left,offset,jump,exposed] of [[17,0,3,true],[18,0,3,false],[land-1,0,3,false],
    [land,6,-3,true],[land,0,6,false]]){
    const {g,u,a,step}=scene(118,2,123)
    step(18)
    const field=g.timeFields[0]
    step(Math.round((field.until-g.time)*tickRate)-left)
    Object.assign(u,{x:field.x+offset,y:field.y})
    assert.ok(g.cast(u,2,{x:Math.sign(jump),y:0,distance:Math.abs(jump)}))
    step(left-12)
    const warning=groundWarning(g)
    assert.equal(incomingHits(g,u)?.find(h=>h.u===a)?.at,exposed?field.until:undefined)
    if(exposed)assert.equal(warning?.at,field.until)
    else assert.ok(!warning||warning.route&&dist(warning.route,field)>field.radius)
    const hp=u.hp
    step(12)
    assert.equal(u.hp<hp,exposed)
    assert.equal(g.timeFields.length,0)
  }
})

for(const [id,slot,kind,start,end] of [
  [152,1,'prison',9,36],[117,1,'slam',0,22],[169,1,'afterglow',8,23],
  [112,0,'grenade',3,18],[112,2,'air',8,22]
])test(kind+' uses Blade Tempest contact positions for the warning, shield and HP forecast',()=>{
  for(const follow of [false,true])for(const entering of [true,false]){
    const {g,u,step}=scene(id,slot,193)
    step(start)
    const zone=g.warnings.find(w=>w.kind===kind)
    Object.assign(u,{x:zone.x,y:zone.y+(entering?zone.radius+.9:0),ranks:[1,1,1],shield:100,shieldUntil:2})
    const dir={x:0,y:entering?-1:1}
    if(follow){
      u.empowered=g.time+4
      g.attack(u,null,dir)
    }else assert.ok(g.cast(u,1,dir))
    assert.ok(u.tempestDash)
    const state=()=>[g.time,g.seed,u.x,u.y,u.shield,u.tempestDash.end,zone.seen.size]
    const before=state(),warning=groundWarning(g),fire=incomingFire(g,u)
    assert.equal(warning.at,end/tickRate)
    assert.equal(!!warning.entering,entering)
    const label=blastLabel(u,warning,false)
    if(entering)assert.match(label,/Entering/)
    else assert.match(label,kind==='slam'?/Center → Rim/:/clear/i)
    const landed=entering||kind==='slam'
    assert.equal(fire.hpLoss>0,landed)
    if(landed)assert.equal(fire.last,warning.at)
    assert.deepEqual(state(),before)
    const hp=u.hp
    step(end-start-1)
    assert.equal(u.hp,hp)
    assert.equal(u.shield,100)
    step()
    assert.deepEqual([u.x,u.y],[warning.route.x,warning.route.y])
    assert.equal(u.hp,hp-fire.hpLoss)
    assert.equal(!!u.shield,!landed)
  }
})

test('Thunderblaze crosses a delayed ground strike before the next walk and keeps its shield on a miss',()=>{
  for(const [id,slot,kind,end] of [
    [152,1,'prison',36],[117,1,'slam',22],[169,1,'afterglow',23],
    [112,0,'grenade',18],[112,2,'air',22],[106,1,'breeze',17]
  ])for(const enter of [true,false]){
    const {g,u,step}=scene(id,slot,537)
    step(end-4)
    const zone=g.warnings.find(w=>w.kind===kind)
    Object.assign(u,{x:zone.x,y:zone.y+zone.radius+(enter?.9:-1)})
    assert.ok(g.cast(u,0,{x:0,y:enter?-1:1}))
    const state=()=>[u.x,u.y,u.hp,u.shield,u.lightningDash.at,g.time,g.seed]
    const before=state(),warning=groundWarning(g),fire=incomingFire(g,u)
    assert.equal(warning.at,end/tickRate)
    assert.equal(!!warning.entering,enter)
    assert.match(blastLabel(u,warning,false),enter?/Entering/:/clear/i)
    assert.equal(fire.damage>0,enter)
    assert.deepEqual(state(),before)
    const shield=u.shield,hp=u.hp
    step(3)
    assert.equal(u.shield,shield)
    step()
    assert.deepEqual([u.x,u.y],[warning.route.x,warning.route.y])
    assert.equal(u.hp,hp-fire.hpLoss)
    assert.equal(u.shield<shield,enter)
  }
})

test('a held walk resumes after a cancelled Thunderblaze while a spent flick cannot leave Prison',()=>{
  for(const held of [true,false]){
    const {g,u,step}=scene(152,1,537)
    step(9)
    const z=g.warnings.find(w=>w.kind==='prison')
    Object.assign(u,{x:z.x,y:z.y+z.radius-1})
    const v={x:0,y:1}
    assert.ok(g.cast(u,0,v))
    u.stun=g.time+.1
    if(held)g.input.move=v
    else g.input.flick=v
    const warning=groundWarning(g)
    assert.match(blastLabel(u,warning,false),held?/Moving clear/:/Freeze/)
    assert.equal(incomingFire(g,u).damage>0,!held)
    step(26)
    assert.equal(warning.route.y,u.y)
    step()
    assert.equal(u.stun>g.time,!held)
  }
})

test('Furious Advance and its vault cross the visible blast before Prison, Breeze or Afterglow',()=>{
  for(const [id,kind,end] of [[152,'prison',36],[106,'breeze',17],[169,'afterglow',23]]){
    for(const enter of [false,true])for(const vault of [false,true]){
      const {g,u,step}=scene(id,1,167)
      g.settings.autoAttack=false
      step(end-9)
      const zone=g.warnings.find(w=>w.kind===kind)
      Object.assign(u,{x:zone.x,y:zone.y+zone.radius+(enter?1:-1)})
      const v={x:0,y:enter?-1:1}
      if(vault)g.add(1,'minion',{x:u.x,y:u.y+v.y*1.7},5000,0,1)
      assert.ok(g.cast(u,1,v))
      const guide=groundWarning(g),fire=incomingFire(g,u)
      assert.equal(guide.at,end/tickRate)
      assert.equal(!!guide.entering,enter)
      assert.equal(fire.damage>0,enter)
      const hp=u.hp
      step(8)
      assert.equal(!!u.leap,vault)
      assert.equal(u.y,guide.route.y)
      step()
      assert.ok(Math.abs(hp-u.hp-fire.hpLoss)<1e-6)
    }
  }
})

test('a staff or charge crosses Prison only while the strike keeps its target',()=>{
  for(const id of [167,166])for(const enter of [true,false]){
    const {g,u,step}=scene(152,1,id)
    g.settings.autoAttack=false
    step(29)
    const z=g.warnings.find(w=>w.kind==='prison')
    Object.assign(u,{x:z.x+z.radius+(enter?1:-1),y:z.y})
    const target=g.add(1,'minion',{x:u.x+(enter?-4:4),y:u.y},5000,1,1)
    if(id===167)u.empowered=g.time+4
    else u.charge=g.time+4
    g.attack(u,target)
    assert.ok(u.staffDash||u.chargeDash)
    const caught=()=>!!incomingHits(g,u)?.some(h=>h.u===z.strike.u)
    assert.equal(caught(),enter)
    target.life++
    assert.equal(caught(),!enter)
    target.life--
    const warning=groundWarning(g)
    assert.match(blastLabel(u,warning,false),enter?/Entering/:/Moving clear/)
    step(7)
    assert.equal(u.stun>g.time,enter)
  }
})

test('Afterglow changes from rim to center on the second step, unless the dash is interrupted',()=>{
  for(const interrupted of [false,true]){
    const {g,u,step}=scene(169,1,193)
    step(8)
    u.y+=2
    u.ranks[1]=1
    const rim=incomingFire(g,u).hpLoss
    assert.ok(g.cast(u,1,{x:0,y:-1}))
    if(interrupted)u.stun=g.time+1
    const warning=groundWarning(g),hp=u.hp
    assert.equal(blastLabel(u,warning,false),interrupted?'Afterglow · Rim':'Afterglow · Rim → Center')
    const fire=incomingFire(g,u)
    assert.equal(fire.hpLoss,interrupted?rim:rim*2)
    step(15)
    assert.equal(u.hp,hp-fire.hpLoss)
  }
})

test('a held turn after either Blade Tempest landing can still enter Prison before its freeze',()=>{
  for(const follow of [false,true]){
    const {g,u,step}=scene(152,1,193)
    step(9)
    Object.assign(u,{x:50,y:56.75,ranks:[1,1,1]})
    const dir={x:0,y:-1}
    if(follow){
      u.empowered=g.time+4
      g.attack(u,null,dir)
    }else assert.ok(g.cast(u,1,dir))
    assert.equal(groundWarning(g),undefined)
    g.input.move.y=1
    assert.equal(groundWarning(g),undefined)
    assert.equal(incomingFire(g,u).hpLoss,0)
    g.input.move.y=-1
    const warning=groundWarning(g),fire=incomingFire(g,u),hp=u.hp
    assert.equal(blastLabel(u,warning,false),'Prison · Entering')
    assert.equal(warning.at,fire.last)
    step(26)
    assert.deepEqual([u.x,u.y],[warning.route.x,warning.route.y])
    assert.equal(u.hp,hp)
    step()
    assert.equal(g.time,warning.at)
    assert.ok(u.hp<hp&&u.stun>g.time)
    assert.equal(hp-u.hp,fire.hpLoss)
  }
})

function breezeDash(start,follow,enter){
  const s=scene(106,1,193)
  const {g,u,step}=s
  g.settings.autoAttack=false
  // The last fraction of the dash enters the 2.4-unit launch circle.
  u.y=50+(enter?(follow?5.97:6.38):0)
  u.ranks[1]=1
  step(start)
  const v={x:0,y:enter?-1:1}
  if(follow){
    u.empowered=g.time+4
    g.attack(u,null,v)
  }else assert.ok(g.cast(u,1,v))
  assert.ok(u.tempestDash)
  return s
}

test('Breeze catches either Blade Tempest dash on the last scan but never a tick later',()=>{
  for(const follow of [false,true])for(const late of [false,true]){
    const start=(follow?16:4)+Number(late)
    const {g,u,step}=breezeDash(start,follow,true)
    const zone=g.warnings.find(w=>w.kind==='breeze')
    const hp=u.hp,at=22/tickRate
    if(!follow){
      // The ground tell is visible before the caster commits to the hit.
      assert.equal(groundWarning(g)?.at,late?undefined:at)
      assert.equal(incomingFire(g,u).damage,0)
      step(8-start)
    }
    const before=[g.time,g.seed,u.x,u.y,zone.at,zone.struck?.size]
    const warning=groundWarning(g),fire=incomingFire(g,u)
    assert.deepEqual([g.time,g.seed,u.x,u.y,zone.at,zone.struck?.size],before)
    assert.equal(warning?.at,late?undefined:at)
    if(!late){
      assert.equal(blastLabel(u,warning,false),'Breeze · Entering')
      assert.equal(fire.last,at)
    }
    while(g.time<at){
      assert.equal(groundWarning(g)?.at,late?undefined:at)
      assert.equal(u.hp,hp)
      step()
    }
    assert.equal(u.hp,hp-fire.hpLoss)
    assert.equal(u.hp<hp,!late)
    assert.equal(u.stun>g.time,!late)
    assert.equal(groundWarning(g),undefined)
  }
})

test('Breeze does not mark a launch on an escaping dash unless the dash is interrupted',()=>{
  for(const follow of [false,true])for(const cancel of [false,true]){
    const {g,u,step}=breezeDash(follow?13:8,follow,false)
    if(cancel)u.stun=g.time+.1
    const warning=groundWarning(g),fire=incomingFire(g,u),hp=u.hp
    assert.equal(blastLabel(u,warning,false),cancel?'Breeze · Launch':'Breeze · Moving clear')
    assert.equal(warning.at,17/tickRate)
    assert.equal(fire.hpLoss>0,cancel)
    step(17-Math.round(g.time*tickRate))
    assert.equal(u.hp,hp-fire.hpLoss)
    assert.equal(u.stun>g.time,cancel)
    step(5)
    assert.equal(u.hp,hp-fire.hpLoss)
  }
})

function judgmentDash(x,enter,follow,ally=false){
  const {g,u,a,step}=scene(537,-1,193)
  g.settings.autoAttack=false
  Object.assign(u,{x,y:enter?53.5:50,ranks:[1,1,1]})
  const v={x:0,y:enter?-1:1}
  if(follow){
    u.empowered=g.time+4
    g.attack(u,null,v)
  }else assert.ok(g.cast(u,1,v))
  assert.ok(u.tempestDash)
  if(ally){
    const h=g.player=Object.assign(g.makeHero(hero(167),0,1),{x:51,y:50,common:'flash'})
    g.heroes.push(h)
    g.units.push(h)
  }
  assert.ok(g.cast(a,1,{x:1,y:0}))
  step()
  const [shot]=g.judgments
  assert.ok(!shot.drawing&&!shot.center)
  return {g,u,h:g.player,step,shot}
}

test('a dashing teammate can catch Judgment or vacate its line before it reaches the Flash user',()=>{
  for(const follow of [false,true])for(const enter of [true,false]){
    const {g,u,h,step,shot}=judgmentDash(49,enter,follow,true)
    // The same launch can detonate at 300 ms on Kaizer or 500 ms on Wukong.
    const at=enter?undefined:.5
    const landing=flashLanding(h,{x:0,y:1})
    const state=()=>[g.time,g.seed,u.x,u.y,u.hp,h.hp,shot.age,shot.center,shot.detonate]
    const before=state()
    const concealed=g.concealed
    g.concealed=e=>e===u
    assert.equal(judgmentImpact(g,shot,h),.5)
    g.concealed=concealed
    assert.equal(judgmentImpact(g,shot,h),at)
    const fire=incomingFire(g,h),flash=flashThreat(g,landing),hp=h.hp
    assert.equal(fire.hpLoss>0,!enter)
    assert.equal(flash?.label,enter?undefined:'Clears Judgment')
    assert.equal(flash?.at,at)
    assert.deepEqual(state(),before)
    step(enter?7:13)
    assert.ok(shot.warning)
    assert.equal(shot.detonate,enter?.3:.5)
    assert.equal(groundWarning(g)?.at,at)
    assert.equal(h.hp,hp)
    step()
    assert.equal(h.hp,hp-fire.hpLoss)
    assert.equal(h.stun>g.time,!enter)
    assert.equal(u.stun>g.time,enter)
  }
})

test('Flash can put the player ahead of the incoming Judgment interceptor',()=>{
  for(const enter of [false,true]){
    const {g,h,step,shot}=judgmentDash(49,enter,false,true)
    const v={x:enter?-1:1,y:0},hp=h.hp
    const flash=flashThreat(g,flashLanding(h,v))
    assert.equal(flash.label,enter?'In Judgment':'Clears Judgment')
    assert.equal(flash.at,enter?.3:.5)
    assert.ok(g.useCommon(h,v))
    step(enter?7:13)
    assert.equal(shot.detonate,flash.at)
    assert.equal(h.hp,hp)
    step()
    assert.equal(h.hp<hp,enter)
    assert.equal(h.stun>g.time,enter)
  }
})

test('Judgment checks the Tempest pose again after the blast center is fixed',()=>{
  for(const enter of [true,false]){
    const {g,u,step,shot}=judgmentDash(48,enter,false)
    const hp=u.hp,at=enter?.3:undefined
    assert.equal(judgmentImpact(g,shot,u),at)
    assert.equal(judgmentImpact(g,shot,u,()=>({x:48,y:50})),.3)
    const fire=incomingFire(g,u)
    assert.equal(fire.hpLoss>0,enter)
    step(enter?5:3)
    assert.equal(shot.detonate,.3)
    assert.equal(judgmentImpact(g,shot,u),at)
    assert.equal(incomingFire(g,u).hpLoss,fire.hpLoss)
    const warning=groundWarning(g)
    assert.equal(warning.at,.3)
    assert.equal(blastLabel(u,warning,false),enter?'Judgment · Knockback':'Judgment · Moving clear')
    step(enter?2:4)
    assert.equal(u.hp,hp)
    step()
    assert.equal(u.hp,hp-fire.hpLoss)
    assert.equal(u.stun>g.time,enter)
  }
})

function judgmentCrossing(id,gap,side){
  const {g,u,a,step}=scene(537,-1,id)
  g.settings.autoAttack=false
  Object.assign(u,{x:a.x+gap,y:a.y+side,ranks:[1,1,1],nextShop:Infinity})
  const h=g.player=Object.assign(g.makeHero(hero(167),u.team,1),{x:51,y:50,common:'flash',nextShop:Infinity})
  g.heroes.push(h)
  g.units.push(h)
  assert.ok(g.cast(a,1,{x:1,y:0}))
  step()
  const [shot]=g.judgments
  assert.ok(!shot.drawing&&!shot.center)
  const dir={x:0,y:side?-1:1}
  let target
  if(id===537)assert.ok(g.cast(u,0,dir))
  else{
    target=g.add(a.team,'minion',{x:u.x,y:u.y+(id===167?3.1:4)*dir.y},5000,0,1)
    if(id===166)u.charge=g.time+4
    else u.empowered=g.time+4
    g.attack(u,target)
    assert.ok(u.chargeDash||u.staffDash)
  }
  return {g,u,h,step,shot,target}
}

test('Judgment samples moving allies at the narrow search, expanded search and resulting blast',()=>{
  // A crossing can slow the orb even when the teammate is clear by
  // detonation. The late branch can reach just one or both defenders.
  for(const [id,gap,side,narrow,end,ally,self] of [
    [167,2.5,1.3,true,9,true,false],[537,2.5,1.3,true,9,false,false],
    [166,2.5,0,true,9,false,false],[537,4.5,3.4,false,9,true,false],
    [167,5,0,false,15,false,true],[166,6,0,false,15,false,true],
    [167,6,3.4,false,15,true,false],[166,6.8,3.4,false,15,true,true]
  ]){
    const {g,u,h,step,shot}=judgmentCrossing(id,gap,side)
    const guard=u.shield,before=[g.seed,shot.age,shot.center,shot.detonate,u.x,u.y,guard]
    const concealed=g.concealed.bind(g)
    g.concealed=(e,team)=>e===u||concealed(e,team)
    assert.equal(judgmentImpact(g,shot,h),.5)
    g.concealed=concealed
    const flash=flashThreat(g,flashLanding(h,{x:0,y:1}))
    assert.equal(flash?.label,self?'Clears Judgment':undefined)
    const at=end/tickRate
    const check=()=>{
      for(const [body,hit] of [[u,ally],[h,self]]){
        assert.equal(judgmentImpact(g,shot,body),hit?at:undefined)
        assert.equal(incomingHits(g,body)?.find(s=>s.source===shot)?.at,hit?at:undefined)
      }
    }
    check()
    const damage=incomingFire(g,h).damage,cover=incomingFire(g,u).damage
    assert.deepEqual([g.seed,shot.age,shot.center,shot.detonate,u.x,u.y,u.shield],before)
    step(end-2)
    assert.ok(shot.contact!=null)
    assert.equal(shot.contact<devaraActions.judgment.expand,narrow)
    assert.equal(shot.detonate,at)
    check()
    assert.equal(groundWarning(g)?.at,self?at:undefined)
    step()
    assert.equal(u.stun>g.time,ally)
    assert.equal(h.stun>g.time,self)
    assert.ok(Math.abs(u.taken+guard-u.shield-cover)<1e-6)
    assert.ok(Math.abs(h.taken-damage)<1e-6)
  }
})

test('a lost charge lock uncovers Judgment and Flash can replace the first interception',()=>{
  const {g,u,h,step,shot,target}=judgmentCrossing(166,4.5,3.4)
  assert.equal(judgmentImpact(g,shot,h),undefined)
  target.hp=0
  assert.equal(judgmentImpact(g,shot,h),.5)
  assert.equal(judgmentImpact(g,shot,u),undefined)
  const west={x:-1,y:0}
  assert.deepEqual(flashThreat(g,flashLanding(h,west)),{label:'In Judgment',clear:false,at:.3})
  assert.ok(g.useCommon(h,west))
  step(8)
  assert.ok(h.taken>0&&!u.taken)
  assert.equal(shot.detonate,.3)
})
