import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {inPosition} from '../web/bot-combat.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {dist} from '../web/kits.js'
import {clearLine} from '../web/nav.js'
import {heartTargets} from '../web/daji.js'
import {shape} from '../web/aim.js'
import {dajiForecast,heartCaption,heartDraws,heartOrigin,queuedHearts} from '../web/heart-forecast.js'
import {requestSkill} from '../web/skill-buffer.js'
import {heartStep,isolateHearts} from '../web/heart-step.js'
import {piercingTrace} from '../web/piercing-aim.js'
import {piercingForecast} from '../web/shot-forecast.js'

const hero=id=>heroes.find(h=>h.id===id)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
function scene(id=166){
  const g=new Match(hero(109),{portraits:true},null,heroes,null,'Standard',null,hero(id))
  g.bot=g.defend=()=>{}
  const [u,v]=g.heroes
  const step=n=>{while(n-->0)g.tick(1/30)}
  const pool=()=>heartTargets(g,u,2)
  const plan=focus=>heartStep(g,u,pool(),focus)
  return {g,u,v,step,pool,plan}
}

test('a hero in the outer search ring cannot start Heartbreaker but can take every draw',()=>{
  const {g,u,v,pool,step}=scene()
  Object.assign(u,{x:46,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:54.001,y:50,revealed:10,hp:9000,max:9000})
  assert.equal(shape(u.hero,1).reach,7.5)
  assert.equal(shape(u.hero,2).reach,8)
  const before=[u.mana,u.cd[2],g.seed]
  assert.deepEqual(pool(),[v])
  assert.ok(heartDraws(g,u,pool()).canceled)
  assert.equal(g.cast(u,2),false)
  assert.deepEqual([u.mana,u.cd[2],g.seed],before)
  const soldier=g.add(1,'minion',{x:54,y:50},5000,0,1)
  v.x=55
  const plan=heartDraws(g,u,pool())
  assert.equal(heartCaption(g,u,v,2,2,plan).text,'1 in 2 per heart')
  const draws=[]
  g.sample=list=>{draws.push(list);return list.find(e=>e===v)}
  assert.ok(g.cast(u,2))
  step(15)
  assert.equal(draws.length,5)
  for(const [i,list] of draws.entries()){
    assert.ok(list.includes(soldier)&&list.includes(v))
    assert.deepEqual(list,plan.draws[i].pool)
  }
  step(32)
  assert.equal(soldier.hp,5000)
  assert.ok(v.hp<v.max)
})

test('a queued Heartbreaker needs an enemy inside eight units when the lock ends',()=>{
  for(const gap of [8,8.001]){
    const {g,u,v,step}=scene()
    Object.assign(u,{x:46,y:50,silence:g.time+.2,ranks:[1,1,1]})
    Object.assign(v,{x:54,y:50,revealed:10})
    assert.ok(requestSkill(g,2))
    v.x=46+gap
    const preview=queuedHearts(g).volley
    assert.equal(!!preview.canceled,gap>8)
    const mana=u.mana
    step(6)
    assert.equal(u.cd[2]>g.time,gap===8)
    assert.equal(u.mana<mana,gap===8)
    assert.ok(!g.input.bufferedSkill)
  }
})

test('Charm, five hearts and a wave spend shared shields and Captivate once per hit',()=>{
  const {g,u,v,step}=scene()
  Object.assign(v,{x:53,y:47})
  v.baseDefense={resist:410}
  v.shield=95
  v.shieldUntil=3
  const expected=[]
  expected.push(dajiForecast(g,u,v,1))
  assert.equal(expected[0].control,'Charm 1.5s')
  assert.ok(g.cast(u,1))
  step(12)
  assert.equal(v.hp,v.max)
  const seed=g.seed
  expected.push(dajiForecast(g,u,v,2))
  assert.equal(v.shield,95)
  assert.ok(!v.stacksMagic)
  assert.equal(g.seed,seed)
  assert.ok(g.cast(u,2))
  step(15)
  assert.equal(g.dajiShots.filter(p=>p.i===2).length,5)
  const direction={x:Math.SQRT1_2,y:-Math.SQRT1_2}
  const wave=()=>piercingForecast(g,u,piercingTrace(g,u,u,direction,()=>false)[0])
  expected.push(wave())
  assert.equal(v.stacksMagic,1)
  assert.ok(g.dajiShots.every(p=>!p.struck.size))
  assert.ok(g.cast(u,0,direction))
  step(4)
  assert.equal(v.stacksMagic,2)
  step(23)
  assert.equal(v.stacksMagic,3)
  const log=g.practice.recentHits
  assert.equal(log.length,7)
  for(const [n,i] of [1,2,0].entries()){
    const actual=log.filter(h=>h.cause===u.hero.skills[i][0]).reduce((sum,h)=>sum+h.hp,0)
    close(expected[n].hpLoss,actual)
  }
})

test('a first heart blocked by Shroud leaves full power for the first unblocked heart',()=>{
  const {g,u,v,step}=scene(167)
  u.magic=640
  assert.ok(g.cast(v,0))
  const until=v.shroud
  assert.equal(dajiForecast(g,u,v,1).protection,'Shroud')
  const forecast=dajiForecast(g,u,v,2)
  assert.ok(forecast.hpLoss>0)
  assert.equal(v.shroud,until)
  assert.ok(g.cast(u,2))
  step(32)
  close(v.max-v.hp,forecast.hpLoss)
  assert.equal(v.stacksMagic,3)
})

test('Charm separates stun resistance, shortened control, Mana Shield and immunity',()=>{
  const {g,u,v,step}=scene()
  const read=()=>dajiForecast(g,u,v,1)
  g.practice.guard.add(v)
  assert.equal(read().protection,'Immune')
  g.practice.guard.clear()
  v.recall=.3
  assert.equal(read().protection,'Recall')
  v.recall=0
  v.boots=1422
  assert.equal(read().control,'Charm 1.13s')
  v.indomitable=1
  assert.equal(read().control,'Resist')
  v.indomitable=0
  v.hp=.31*v.max
  v.magicItems=new Set([1227])
  assert.equal(read().control,'Cleanse')
  assert.ok(!v.manaShield)
  assert.ok(g.cast(u,1))
  step(20)
  assert.ok(v.manaShield>0&&!(v.stun>g.time))
})

test('lethal and shield labels use the impact tick and skip obsolete target lives',()=>{
  const {g,u,v,step}=scene()
  const text=()=>heartCaption(g,u,v,2,1).text
  v.hp=500
  assert.equal(text(),'5 hearts · KO')
  v.weapons=new Set([1127])
  assert.equal(text(),'5 hearts · Destiny')
  v.curtainReady=2
  v.defenseItems=new Set([1337])
  assert.equal(text(),'5 hearts · Revive')
  v.shield=2000
  v.shieldUntil=2
  assert.equal(text(),'5 hearts · Shielded')
  v.shieldUntil=.6
  assert.equal(text(),'5 hearts · Revive')
  v.shieldUntil=0
  v.hp=v.max
  v.baseDefense={resist:300}
  const before=text()
  assert.ok(g.cast(u,1))
  step(12)
  assert.notEqual(text(),before)
  v.life++
  assert.equal(text(),before)
})

test('one shared draw pool includes soldiers and monsters but never reveals a concealed rival',()=>{
  const {g,u,v,pool,plan}=scene()
  assert.ok(placeTargets(g,'pair'))
  const other=g.heroes[2]
  const enemy=kind=>g.add(1,kind,{x:50,y:50},100,1,1)
  const soldier=enemy('minion'),monster=enemy('monster')
  monster.team=2
  monster.buff='blue'
  enemy('tower')
  enemy('base')
  other.hiddenUntil=1
  assert.deepEqual(pool(),[v,soldier,monster])
  assert.ok(g.lockHero(v))
  assert.equal(heartCaption(g,u,v,2,pool().length).text,'1 in 3 per heart')
  assert.ok(!plan(v))
  monster.returning=true
  soldier.hp=0
  assert.deepEqual(pool(),[v])
  other.hiddenUntil=0
  other.untargetableUntil=1
  assert.deepEqual(pool(),[v])
  other.untargetableUntil=0
  other.invulnerable=1
  assert.deepEqual(pool(),[v])
  other.invulnerable=0
  assert.deepEqual(pool(),[v,other])
})

test('a step in Mid Lane isolates only the selected life and leaves movement to the player',()=>{
  const {g,u,v,pool,plan,step}=scene()
  assert.ok(placeTargets(g,'line'))
  const before={x:u.x,y:u.y,seed:g.seed}
  assert.equal(pool().length,3)
  assert.ok(!plan(g.heroes[2]))
  const p=plan(v)
  assert.equal(p.target,v)
  assert.ok(p.d<=4&&clearLine(u,p.end))
  assert.deepEqual({x:u.x,y:u.y,seed:g.seed},before)
  for(let i=0;i<40&&dist(u,p.end)>.001;i++)g.walk(u,p.v,1/30,dist(u,p.end))
  close(dist(u,p.end),0)
  assert.deepEqual(pool(),[v])
  const expected=dajiForecast(g,u,v,2)
  assert.ok(g.cast(u,2))
  step(40)
  close(v.max-v.hp,expected.hpLoss)
  for(const other of g.heroes.slice(2))assert.equal(other.hp,other.max)
})

test('a step checks outer blockers, movement locks, enemy tower chords and ground warnings',()=>{
  const {g,u,v,plan}=scene()
  Object.assign(u,{x:50,y:50})
  Object.assign(v,{x:54,y:50})
  g.add(1,'minion',{x:56,y:50},100,1,1)
  assert.ok(plan())
  u.recall=1
  assert.ok(!plan())
  u.recall=0
  u.stun=1
  assert.ok(!plan())
  u.stun=0
  const outer=g.add(1,'minion',{x:40,y:50},100,1,1)
  outer.revealed=1
  assert.ok(!plan())
  outer.hp=0
  const tower={x:44,y:50,team:1,hp:100,range:5.8}
  g.defenses.push(tower)
  assert.ok(!plan())
  tower.hp=0
  assert.ok(plan())
  g.warn(v,tower,5.8,1,'prison')
  assert.ok(!plan())
})

test('an acquired heart still lands after concealment without marking the hidden impact point',()=>{
  const {g,u,v,step}=scene()
  assert.ok(g.cast(u,1))
  step(12)
  v.hiddenUntil=4
  assert.ok(g.concealed(v,u.team))
  step(9)
  assert.ok(v.hp<v.max)
  assert.ok(!g.fx.some(f=>f.kind==='heartHit'))
})

test('Standard and Hard Daji step during Charm to keep all five rolls on the hero',()=>{
  for(const level of ['Standard','Hard','Easy']){
    const g=new Match(hero(109)),u=g.player,v=g.heroes[5]
    g.player=v
    g.difficulty=level
    g.time=80
    g.wave=Infinity
    Object.assign(u,{x:50,y:50,ranks:[1,1,1],gold:0})
    Object.assign(v,{x:54,y:50,hp:30000,max:30000,hero:hero(166)})
    const m=g.add(1,'minion',{x:58,y:50},2000,1,1)
    const act=g.bot.bind(g),rolls=[],sample=g.sample.bind(g)
    g.bot=(bot,dt)=>{if(bot===u)act(bot,dt)}
    g.sample=list=>{
      if(list.includes(v))rolls.push(list.length)
      return sample(list)
    }
    act(u,1/30)
    assert.equal(u.action,'Spell2')
    for(let i=0;i<42;i++){
      Object.assign(m,{x:58,y:50})
      g.tick(1/30)
    }
    assert.deepEqual(rolls,Array(5).fill(level==='Easy'?2:1))
    assert.ok(u.cd[2]>g.time)
  }
})

test('a bot never stalls for an unaffordable cast or a step longer than the control window',()=>{
  const {g,u,v}=scene()
  g.add(1,'minion',{x:56.5,y:52},2000,1,1)
  const steer=()=>isolateHearts(g,u,v,1/30)
  assert.ok(!steer())
  Object.assign(v,{charmAt:0,charmEnd:1,stun:.53})
  assert.ok(!steer())
  v.stun=1
  u.mana=0
  assert.ok(!steer())
  u.mana=u.maxMana
  assert.ok(steer())
})

test('outside Charm range a bot can close on one hero without following a moving screen indefinitely',()=>{
  const {g,u,v,pool}=scene()
  Object.assign(u,{x:46,y:50})
  Object.assign(v,{x:54.9,y:50})
  const m=g.add(1,'minion',{x:43,y:58.2},100,1,1)
  m.revealed=1
  const start=dist(u,v)
  const steer=()=>isolateHearts(g,u,v,1/30)
  for(let i=0;i<12&&pool().length>1;i++){
    assert.ok(steer())
    g.time+=1/30
  }
  assert.deepEqual(pool(),[v])
  assert.ok(dist(u,v)<start)
  // Repeat the same relative positions each tick. The deadline must
  // stay tied to the first move, even if more steps would be possible.
  g.time=2
  for(let n=0;n<=12;n++){
    Object.assign(u,{x:46,y:50})
    g.time=2+n/30
    if(n===0)assert.ok(steer())
    else if(n===12)assert.ok(!steer())
    else steer()
    assert.equal(u.heartApproachUntil,2.4)
  }
})

test('five Heartbreaker releases check a strafing group before each walk without rolling',()=>{
  const {g,u,v,pool,step}=scene()
  g.settings.leadAim=true
  assert.ok(placeTargets(g,'line','strafe'))
  step(15)
  const seed=g.seed,rolls=[]
  const sample=g.sample.bind(g)
  g.sample=list=>{rolls.push(list.slice());return sample(list)}
  const plan=heartDraws(g,u,pool())
  assert.deepEqual(plan.draws.map(d=>d.pool.length),[3,3,3,2,2])
  assert.equal(heartCaption(g,u,v,2,3,plan).text,'1 in 3 → 1 in 2')
  assert.equal(heartCaption(g,u,g.heroes[3],2,3,plan).text,'3 shared · 2 out')
  assert.equal(g.seed,seed)
  assert.equal(rolls.length,0)
  assert.ok(g.cast(u,2))
  step(15)
  assert.equal(rolls.length,5)
  for(const [i,list] of rolls.entries())assert.deepEqual(list,plan.draws[i].pool)
})

test('a hero crossing out keeps the hearts that already launched, including repeat damage',()=>{
  const {g,u,v,pool,step}=scene()
  g.settings.leadAim=true
  assert.ok(placeTargets(g,'solo','strafe'))
  Object.assign(u,{x:48,y:52.3})
  step(40)
  const plan=heartDraws(g,u,pool())
  assert.deepEqual(plan.draws.map(d=>d.pool.length),[1,1,1,1,0])
  const expected=dajiForecast(g,u,v,2,null,plan)
  assert.equal(expected.contacts,4)
  assert.equal(heartCaption(g,u,v,2,1,plan).text,'4 hearts · −'+Math.round(expected.hpLoss)+' HP')
  g.settings.leadAim=false
  assert.ok(!heartDraws(g,u,pool()).changed)
  g.settings.leadAim=true
  assert.ok(g.cast(u,2))
  step(50)
  assert.equal(g.practice.recentHits.length,4)
  close(expected.hpLoss,g.practice.recentHits.reduce((sum,h)=>sum+h.hp,0))
})

test('Daji’s own steps move the draw circle between releases and never move a launched shot',()=>{
  const {g,u,v,pool,step}=scene()
  g.settings.leadAim=true
  Object.assign(v,{x:56,y:52,revealed:10})
  g.input.move={x:-1,y:0}
  const plan=heartDraws(g,u,pool())
  assert.equal(u.x,48)
  assert.deepEqual(plan.draws.map(d=>d.pool.length),[1,1,1,0,0])
  const expected=dajiForecast(g,u,v,2,null,plan)
  assert.ok(g.cast(u,2))
  for(const {pool,origin} of plan.draws){
    step(2)
    close(u.x,origin.x)
    close(u.y,origin.y)
    step(1)
    assert.equal(g.dajiShots.some(p=>p.start===g.time),!!pool.length)
  }
  step(30)
  close(expected.hpLoss,v.max-v.hp)
})

test('a visible soldier can enter the draw, while hidden or stale tracks never change the odds',()=>{
  const {g,u,v,pool}=scene()
  g.settings.leadAim=true
  u.y=53
  const m=g.add(1,'minion',{x:58,y:53},3000,1,1)
  m.revealed=5
  const track={at:g.time,x:m.x,y:m.y,life:m.life,speed:4,dx:-1,dy:0}
  g.projectileTracks=new WeakMap([[m,track]])
  const read=()=>heartDraws(g,u,pool())
  assert.equal(heartCaption(g,u,v,2,1,read()).text,'2 solo · 3 shared')
  track.at=-1
  assert.ok(!read().changed)
  track.at=0
  m.returning=true
  m.buff='red'
  assert.ok(!read().changed)
  m.returning=false
  m.untargetableUntil=.4
  assert.equal(heartCaption(g,u,v,2,1,read()).text,'3 solo · 2 shared')
  m.invulnerable=.5
  assert.equal(heartCaption(g,u,v,2,1,read()).text,'4 solo · 1 shared')
  m.hp=0
  assert.ok(placeTargets(g,'pair'))
  const other=g.heroes[2]
  other.hiddenUntil=2
  assert.deepEqual(read().targets,[v])
  other.hiddenUntil=0
  other.invulnerable=.3
  g.settings.leadAim=false
  assert.deepEqual(read().draws.map(d=>d.pool.length),[1,1,2,2,2])
  other.hp=v.hp=0
  assert.equal(read(),undefined)
})

test('Charm follows a strafing hero until impact, then holds the target for the follow-up hearts',()=>{
  const {g,u,v,pool,step}=scene()
  assert.ok(placeTargets(g,'solo','strafe'))
  g.settings.leadAim=true
  step(12)
  v.shield=120
  v.shieldUntil=g.time+.7
  v.baseDefense={resist:350}
  const charm=dajiForecast(g,u,v,1)
  assert.ok(charm.point&&dist(v,charm.point)>2)
  g.settings.leadAim=false
  assert.ok(dajiForecast(g,u,v,1).hpLoss<charm.hpLoss)
  g.settings.leadAim=true
  assert.ok(g.cast(u,1))
  step(12)
  const shot=g.dajiShots[0],before=[shot.x,shot.y]
  const plan=heartDraws(g,u,pool())
  const hearts=dajiForecast(g,u,v,2,null,plan)
  assert.deepEqual([shot.x,shot.y],before)
  close(dist(plan.position(v,plan.draws.at(-1).at),charm.point),0)
  assert.ok(g.cast(u,2))
  step(14)
  close(dist(v,charm.point),0)
  close(v.max-v.hp,charm.hpLoss)
  step(38)
  close(g.practice.recentHits.reduce((sum,h)=>sum+h.hp,0),charm.hpLoss+hearts.hpLoss)
})

test('a buffered Heartbreaker waits for Charm to release without shifting Charm’s own flight',()=>{
  const {g,u,v,pool,step}=scene()
  g.settings.leadAim=true
  assert.ok(g.cast(u,1))
  const m=g.add(1,'minion',{x:52,y:51},3000,1,1)
  m.invulnerable=.55
  const plan=heartDraws(g,u,pool())
  assert.deepEqual(plan.draws.map(d=>d.pool.length),[1,1,2,2,2])
  assert.equal(heartCaption(g,u,v,2,1,plan).text,'2 solo · 3 shared')
  const rolls=[],sample=g.sample.bind(g)
  g.sample=list=>{rolls.push([g.time,list.length]);return sample(list)}
  assert.ok(requestSkill(g,2))
  step(23)
  assert.deepEqual(rolls,plan.draws.map(d=>[d.at,d.pool.length]))
  assert.equal(v.charmAt,19/30)
})

test('a queued cast can lose its last target before the first heart is picked',()=>{
  const {g,u,v,pool,step}=scene()
  g.settings.leadAim=true
  assert.ok(placeTargets(g,'solo','strafe'))
  Object.assign(u,{x:47,y:53})
  step(28)
  u.stun=g.time+.3
  const plan=heartDraws(g,u,pool())
  assert.equal(heartCaption(g,u,v,2,1,plan).text,'No target at cast')
  assert.ok(requestSkill(g,2))
  step(25)
  assert.ok(!g.input.bufferedSkill)
  assert.equal(g.dajiShots.length,0)
  assert.equal(v.hp,v.max)
})

test('a queued Charm warns when the runner will leave acquisition range before release',()=>{
  const {g,u,v,step}=scene()
  g.settings.leadAim=true
  assert.ok(placeTargets(g,'solo','strafe'))
  step(36)
  assert.ok(dist(u,v)<7.5)
  u.stun=g.time+.2
  assert.equal(heartCaption(g,u,v,1,1).text,'Leaving range')
  assert.ok(requestSkill(g,1))
  step(10)
  assert.ok(dist(u,v)>7.5)
  assert.equal(g.dajiShots.length,0)
  assert.ok(!g.input.bufferedSkill)
})

function jumping(gap,start=0){
  const setup=scene(123),{g,u,v}=setup
  g.time=start/30
  Object.assign(u,{x:46,y:50})
  Object.assign(v,{x:46+gap,y:50,hp:10000,max:10000})
  assert.ok(g.cast(v,2,{x:1,y:0,distance:5}))
  return setup
}

test('only hearts arriving strictly before lift count toward damage, Captivate and bot range',()=>{
  for(const lead of [false,true])for(const [gap,n] of [[1,5],[2,4],[4,3],[5,2],[6,1],[7,0]]){
    const {g,u,v,step,pool}=jumping(gap,7)
    g.settings.leadAim=lead
    v.observed={life:v.life,at:g.time,x:v.x,y:v.y,dx:1,dy:0,speed:6}
    v.baseDefense={resist:290}
    v.shield=80
    v.shieldUntil=g.time+2
    const plan=heartDraws(g,u,pool())
    const result=dajiForecast(g,u,v,2,null,plan)
    assert.equal(result.contacts,n)
    assert.equal(inPosition(u,v,gap,2,u.range,g.time),!!n)
    const label=heartCaption(g,u,v,2,1,plan)
    if(!n)assert.deepEqual(label,{text:'Takeoff dodges all',out:true})
    else assert.equal(label.text,n+(n===1?' heart':' hearts')+' · −'+Math.round(result.hpLoss)+' HP')
    assert.ok(g.cast(u,2))
    step(18)
    assert.equal(g.practice.recentHits.length,n)
    assert.equal(g.dajiShots.length,0)
    assert.equal(v.stacksMagic??0,Math.min(3,n))
    close(v.max-v.hp,result.hpLoss??0)
  }
})

test('a wave and Charm can punish the windup but miss on the takeoff tick',()=>{
  for(const [i,gap,lands] of [[1,4,true],[1,5,false],[0,5.9,true],[0,6.5,false]]){
    const {g,u,v,step}=jumping(gap,23)
    const face={x:1,y:0}
    const read=i?heartCaption(g,u,v,1,1):piercingForecast(g,u,piercingTrace(g,u,u,face,()=>false)[0])
    assert.equal(inPosition(u,v,gap,i,u.range,g.time),lands)
    if(!lands)assert.equal(i?read.text:read.protection,i?'Takeoff dodges Charm':'Takeoff dodges wave')
    else if(i)assert.match(read.text,/^Resist · −/)
    else assert.ok(read.hpLoss>0)
    assert.ok(g.cast(u,i,face))
    step(30)
    assert.equal(v.hp<v.max,lands)
    assert.ok(!(v.stun>g.time))
  }
})

test('a heart lost in flight still competes in the draw, while later draws drop the leaper',()=>{
  const {g,u,v,step,pool,plan}=jumping(3)
  step(6)
  const other=g.add(1,'minion',{x:54,y:50},3000,1,1)
  other.revealed=2
  const seed=g.seed,rolls=[]
  g.sample=list=>{rolls.push(list.slice());return list[0]}
  const preview=heartDraws(g,u,pool())
  assert.equal(heartCaption(g,u,v,2,2,preview).text,'2 shared · 3 out')
  assert.equal(heartCaption(g,u,other,2,2,preview).text,'2 solo · 3 shared')
  assert.equal(g.seed,seed)
  assert.equal(rolls.length,0)
  assert.ok(!plan(v))
  assert.ok(g.cast(u,2))
  step(15)
  assert.deepEqual(rolls.map(list=>list.length),[2,2,2,1,1])
  for(const [i,list] of rolls.entries())assert.deepEqual(list,preview.draws[i].pool)
  assert.equal(v.stacksMagic,2)
})

test('a buffered Heartbreaker with no target at takeoff spends no mana or cooldown',()=>{
  const {g,u,v,step,pool}=jumping(4)
  step(9)
  u.stun=g.time+.3
  const plan=heartDraws(g,u,pool())
  assert.equal(heartCaption(g,u,v,2,1,plan).text,'No target at cast')
  const before=[u.mana,u.cd[2]]
  assert.ok(requestSkill(g,2))
  step(12)
  assert.ok(!g.input.bufferedSkill)
  assert.deepEqual([u.mana,u.cd[2]],before)
  assert.equal(g.dajiShots.length,0)
})

test('the landing tick is eligible for new hearts with another target keeping the cast open',()=>{
  const {g,u,v,step,pool}=jumping(2)
  step(33)
  const m=g.add(1,'minion',{x:48,y:50},3000,1,1)
  m.revealed=3
  assert.deepEqual(pool(),[m])
  const plan=heartDraws(g,u,pool()),rolls=[]
  g.sample=list=>{rolls.push(list.includes(v));return list.includes(v)?v:list[0]}
  assert.ok(g.cast(u,2))
  step(15)
  assert.deepEqual(rolls,[false,false,false,true,true])
  assert.deepEqual(plan.draws.map(d=>d.pool.includes(v)),rolls)
  step(16)
  assert.equal(v.stacksMagic,2)
})

test('a queued volley spanning takeoff can reacquire at the destination with arena defense',()=>{
  for(const gap of [2,6]){
    const {g,u,v,step,pool}=jumping(gap)
    step(17)
    const m=g.add(1,'minion',{x:48,y:50},3000,1,1)
    m.revealed=4
    u.stun=g.time+.5
    const plan=heartDraws(g,u,pool()),rolls=[]
    const read=dajiForecast(g,u,v,2,null,plan)
    assert.equal(read.contacts,gap===2?1:0)
    if(gap===2)assert.equal(heartCaption(g,u,v,2,2,plan).text,'1 shared · 4 out')
    g.sample=list=>{rolls.push(list.includes(v));return list.includes(v)?v:list[0]}
    assert.ok(requestSkill(g,2))
    step(46)
    assert.deepEqual(rolls,[false,false,false,false,gap===2])
    assert.deepEqual(plan.draws.map(d=>d.pool.includes(v)),rolls)
    close(g.practice.recentHits.reduce((sum,h)=>sum+h.hp,0),read.hpLoss??0)
  }
})

test('Soul Impact catches a landing in its last sweep but misses beyond either edge',()=>{
  for(const [gap,ticks,lands] of [[1,16,false],[1,17,true],[4,17,true],[8,17,false]]){
    const {g,u,v,step}=jumping(gap)
    step(ticks)
    const face={x:1,y:0}
    const [contact]=piercingTrace(g,u,u,face,()=>false)
    const read=piercingForecast(g,u,contact)
    assert.equal(inPosition(u,v,gap,0,u.range,g.time),lands)
    if(lands)assert.equal(contact.at,1.5)
    else assert.equal(read.protection,'Takeoff dodges wave')
    assert.ok(g.cast(u,0,face))
    step(45-ticks)
    assert.equal(v.hp<v.max,lands)
    close(v.max-v.hp,read.hpLoss??0)
  }
})

test('a wave still in flight on landing applies Captivate before the newly acquired hearts',()=>{
  const {g,u,v,step,pool}=jumping(2)
  step(17)
  assert.ok(g.cast(u,0,{x:1,y:0}))
  step(16)
  const m=g.add(1,'minion',{x:45,y:50},3000,1,1)
  m.revealed=4
  const read=dajiForecast(g,u,v,2,null,heartDraws(g,u,pool()))
  assert.equal(read.contacts,2)
  g.sample=list=>list.includes(v)?v:list[0]
  assert.ok(g.cast(u,2))
  step(32)
  const [wave,...hearts]=g.practice.recentHits
  assert.equal(wave.at,1.5)
  assert.equal(v.stacksMagic,3)
  close(hearts.reduce((sum,h)=>sum+h.hp,0),read.hpLoss)
})

function steeringDuel(id,gap,lead,wait=0){
  const duel=scene(id),{g,u,v}=duel
  g.settings.leadAim=lead
  g.time=20
  g.wave=Infinity
  Object.assign(u,{x:46,y:44,level:4,ranks:[1,1,1],silence:g.time+wait/30})
  Object.assign(v,{x:46+gap,y:44,hp:10000,max:10000,ranks:[1,1,1],revealed:50})
  return duel
}

test('each heart uses the current steering step and the committed dash, even with walk lead off',()=>{
  for(const lead of [false,true])for(const wait of [0,9])for(const id of [166,193]){
    const {g,u,v,pool,step}=steeringDuel(id,8,lead,wait)
    if(id===193)assert.ok(g.cast(v,1,{x:1,y:0}))
    else g.input.move.x=-1
    const rolls=[],sample=g.sample.bind(g)
    g.sample=list=>{rolls.push(list.slice());return sample(list)}
    const before=[u.x,u.y,v.x,v.y,v.hp,v.tempestDash,g.seed]
    const plan=heartDraws(g,u,pool()),hit=heartCaption(g,u,v,2,1,plan)
    assert.deepEqual([u.x,u.y,v.x,v.y,v.hp,v.tempestDash,g.seed],before)
    assert.equal(rolls.length,0)
    const dash=id===193
    if(wait)assert.equal(hit.text,'No target at cast')
    else assert.equal(hit.text,dash?'1 heart · −325 HP':'3 hearts · −650 HP')
    assert.ok(requestSkill(g,2))
    step(60)
    assert.deepEqual(rolls,plan.canceled?[]:plan.draws.map(d=>d.pool))
    assert.equal(u.cd[2]>g.time,!plan.canceled)
    close(v.max-v.hp,wait?0:dash?325:650)
  }
})

test('both queued hearts anchor their ring to the pre-walk cast tick',()=>{
  for(const slot of [1,2]){
    const {g,u,step}=steeringDuel(166,5,false,9)
    g.input.shape=shape(u.hero,slot)
    assert.equal(heartOrigin(g),undefined)
    g.input.move.y=1
    const center=heartOrigin(g)
    assert.ok(center.y>u.y)
    assert.ok(requestSkill(g,slot))
    step(8)
    close(center.y,u.y)
    step(1)
    assert.ok(u.cd[slot]>g.time)
    assert.equal(heartOrigin(g),undefined)
  }
})

test('queued Charm loses a retreating or dashing target and rechecks both dragged indicators',()=>{
  for(const lead of [false,true])for(const mode of ['retreat','dash','precise','fan']){
    const aimed=mode==='precise'||mode==='fan'
    const {g,u,v,step}=steeringDuel(mode==='dash'?193:166,aimed?mode==='fan'?3.3:6:7.3,lead,9)
    const aim=aimed?{x:1,y:0,distance:6}:null
    if(aimed){
      g.settings.skillIndicator=mode
      v.y+=2.9
      g.input.move.y=-1
      g.input.skillIndicator=g.resolveCast(u,1,aim).indicator
    }else if(mode==='dash')assert.ok(g.cast(v,1,{x:1,y:0}))
    else g.input.move.x=-1
    assert.equal(heartCaption(g,u,v,1,1).text,aimed?'Aim lock breaks':'Leaving range')
    assert.ok(requestSkill(g,1,aim))
    step(30)
    assert.ok(!g.input.bufferedSkill&&u.cd[1]<=g.time)
    assert.equal(v.hp,v.max)
  }
})

test('a silenced draw neither holds back steering nor grants a phantom Captivate stack',()=>{
  for(const slot of [0,1])for(const move of [0,-1]){
    const {g,u,v,step,pool}=steeringDuel(166,7.4,true)
    v.baseDefense={resist:410}
    assert.ok(g.cast(u,slot,{x:1,y:0}))
    u.silence=g.time+.3
    g.input.move.x=move
    const plan=heartDraws(g,u,pool()),forecast=dajiForecast(g,u,v,2,null,plan)
    assert.equal(plan.draws.filter(d=>d.pool.length).length,move?0:5)
    assert.ok(requestSkill(g,2))
    step(60)
    close(v.max-v.hp,forecast.hpLoss??0)
  }
})

test('only an actual Soul Impact crossing primes Captivate for a queued Charm or volley',()=>{
  for(const lead of [true,false])for(const slot of [1,2])for(const offset of [0,-4]){
    const {g,u,v,step,pool}=steeringDuel(193,6,lead)
    v.y+=offset
    v.baseDefense={resist:410}
    assert.ok(g.cast(u,0,{x:1,y:0}))
    assert.ok(g.cast(v,1,{x:0,y:1}))
    const plan=slot===2?heartDraws(g,u,pool()):undefined
    const forecast=dajiForecast(g,u,v,slot,null,plan)
    assert.ok(requestSkill(g,slot))
    step(60)
    const hits=g.practice.recentHits
    assert.equal(hits.some(h=>h.cause===u.hero.skills[0][0]),offset!==0)
    close(forecast.hpLoss,hits.filter(h=>h.cause===u.hero.skills[slot][0]).reduce((sum,h)=>sum+h.hp,0))
  }
})

function heartCrossing(id,gap,lead,wait,reverse=false){
  const setup=steeringDuel(id,gap,lead,wait),{g,u,v}=setup
  if(reverse)g.heroes.reverse()
  u.y=v.y=50
  g.settings.autoAttack=false
  const x=gap>9?-1:1
  if(id===537)assert.ok(g.cast(v,0,{x,y:0}))
  else{
    const m=g.add(0,'minion',{x:v.x+5.5*x,y:v.y},5000,1,1)
    v[id===166?'charge':'empowered']=g.time+4
    g.attack(v,m)
    assert.ok(v.staffDash||v.chargeDash)
  }
  const draws=[]
  g.sample=list=>{
    draws.push(list.includes(v))
    return list.includes(v)?v:list[0]
  }
  return {...setup,draws}
}

test('five Heartbreaker pools follow the lunge through each search without spending a draw',()=>{
  for(const id of [166,167,537])for(const lead of [true,false])for(const gap of [7.8,10])for(const wait of [0,6]){
    const {g,u,v,step,pool,draws}=heartCrossing(id,gap,lead,wait,!lead)
    if(gap===10)g.add(1,'minion',{x:47,y:50},5000,1,1).revealed=100
    const before=[g.time,g.seed,u.mana,v.x,v.y,v.hp]
    const plan=heartDraws(g,u,pool()),forecast=dajiForecast(g,u,v,2,null,plan)
    assert.deepEqual(before,[g.time,g.seed,u.mana,v.x,v.y,v.hp])
    assert.equal(draws.length,0)
    assert.ok(requestSkill(g,2))
    step(65)
    assert.deepEqual(draws,plan.canceled?[]:plan.draws.map(d=>d.pool.includes(v)))
    assert.equal(u.cd[2]>g.time,!plan.canceled)
    const hits=g.practice.recentHits.filter(h=>h.cause===u.hero.skills[2][0])
    close(forecast.hpLoss??0,hits.reduce((n,h)=>n+h.hp,0))
  }
})

test('Strike a Pose checks the cast range before homing onto a moving hero',()=>{
  for(const id of [166,167,537])for(const lead of [true,false])for(const wait of [0,6]){
    const {g,u,v,step}=heartCrossing(id,7.3,lead,wait)
    const expected=heartCaption(g,u,v,1,1)
    if(wait)assert.equal(expected.text,'Leaving range')
    else assert.ok(expected.point.x>v.x)
    assert.ok(requestSkill(g,1))
    step(65)
    assert.equal(u.cd[1]>g.time,!wait)
    const landed=g.practice.recentHits.some(h=>h.cause===u.hero.skills[1][0])
    assert.equal(landed,!wait)
  }
})

test('a hidden staff lunge never supplies a competing Heartbreaker target',()=>{
  const {g,u,v,step,pool,draws}=heartCrossing(167,10,true,0)
  const m=g.add(1,'minion',{x:47,y:50},5000,1,1)
  m.revealed=100
  v.revealed=0
  v.hiddenUntil=g.time+2
  const plan=heartDraws(g,u,pool())
  assert.ok(!plan.targets.includes(v)&&plan.draws.every(d=>d.pool.length===1&&d.pool[0]===m))
  assert.ok(requestSkill(g,2))
  step(20)
  assert.deepEqual(draws,[false,false,false,false,false])
})

test('queued heart guides preserve a marked Charm and read each Heartbreaker draw without retargeting',()=>{
  for(const slot of [1,2]){
    const {g,u,v,step,draws}=heartCrossing(167,7.3,false,6)
    if(slot===1)assert.ok(g.lockHero(v))
    assert.ok(requestSkill(g,slot))
    const q=g.input.bufferedSkill
    const plan=queuedHearts(g)
    assert.equal(plan.slot,slot)
    assert.equal(plan.origin,u)
    assert.ok(plan.targets.includes(v))
    assert.ok(plan.anchor(v).x>v.x)
    if(slot===1){
      assert.equal(plan.charmHit.text,'Leaving range')
      assert.equal(queuedHearts(g,new Set([v])),undefined)
    }else{
      assert.equal(plan.volley.canceled,true)
      step(3)
      assert.ok(queuedHearts(g).volley.canceled)
    }
    assert.equal(g.input.bufferedSkill,q)
    assert.equal(draws.length,0)
    step(9)
    assert.ok(!queuedHearts(g)&&!g.input.bufferedSkill)
    assert.ok(u.cd[slot]<=g.time)
  }
  const {g}=heartCrossing(167,7.3,false,6)
  assert.ok(requestSkill(g,1))
  assert.equal(queuedHearts(g),undefined)
})
