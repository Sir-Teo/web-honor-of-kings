import {linearFlight} from './flight-fixture.js'
import {directAttackRisk} from '../web/attack-hints.js'
import {chargeStrikeGuide,chargeStrikeTimer} from '../web/charge-aim.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,indexOf} from '../web/equipment.js'
import {targetMarker} from '../web/target-rings.js'
import {incomingHits} from '../web/team-aid.js'
import {thunderHits} from '../web/thunder-preview.js'
import {heroDashGuide,swingGuide} from '../web/swing-preview.js'
import {advanceFeathers} from '../web/garuda.js'
import {rideNimbus,staffGuide} from '../web/wukong.js'
import {tempestGuide} from '../web/kaizer.js'
import {observeMovement} from '../web/bot-combat.js'
import {travel} from '../web/nav.js'
import {counterRisk,counterWarning,unsafeCounter} from '../web/counter-risk.js'
import {startCountersiege} from '../web/countersiege.js'
import {siege} from '../web/structures.js'

const hero=id=>heroes.find(h=>h.id===id)
const enhanced={
  105:{ramHits:2},114:{slam:5},117:{hammer:5},123:{enchant:5},129:{empowered:5},
  166:{charge:4},167:{empowered:5},193:{empowered:5},537:{thunderHit:5},538:{willUntil:4,stacks:2}
}

function setup(id){
  const g=new Match(hero(id),{autoAttack:false}),u=g.player,[v,a,b]=g.heroes.slice(5)
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.sample=()=>false
  Object.assign(u,{x:50,y:50,gold:50000,roamClock:1200,ranks:[1,1,1]})
  for(const [i,e] of [v,a,b].entries())
    Object.assign(e,{hero:hero(109),x:52,y:50+i,hp:6000,max:6000,revealed:10,shield:0})
  g.input.hover=v
  return {g,u,v,a,b}
}

test('queued staff and sword arrows follow a runner until windup and disappear on escape',()=>{
  for(const [id,guide,reach] of [[167,staffGuide,5],[193,tempestGuide,4]]){
    for(const escape of [false,true]){
      const {g,u,v}=setup(id)
      g.time=1
      g.settings.leadAim=true
      Object.assign(u,{empowered:5,next:1+4/30})
      v.x=u.x+reach-(escape ? .15 : .8)
      v.observed={at:g.time,life:v.life,x:v.x,y:v.y,dx:1,dy:0,speed:3}
      g.bot=e=>{if(e===v)v.x+=.1}
      g.lockTarget(v)
      const initial=guide(g)
      assert.equal(initial.target,v)
      const arrow=hidden=>heroDashGuide(g,initial,hidden)
      assert.equal(arrow(new Set([v])),undefined)
      const predicted=arrow()
      g.settings.leadAim=false
      assert.deepEqual(arrow().landing,initial.landing)
      g.settings.leadAim=true
      Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic'})
      g.tick(1/30)
      assert.equal(g.input.bufferedAttack?.target,v)
      g.input.attack=false
      for(let i=1;i<4;i++)g.tick(1/30)
      const dash=u.staffDash??u.tempestDash
      if(escape){
        assert.equal(predicted,undefined)
        assert.ok(!dash)
      }else{
        assert.ok(predicted.landing.x>initial.landing.x)
        assert.ok(Math.abs(predicted.landing.x-dash.to.x)<1e-8)
        assert.equal(predicted.landing.y,dash.to.y)
      }
    }
  }
})

// Count only actual HP returned by the item. Level-ups, regeneration,
// life steal and passive shields all run in the live match.
function fire(g,u,v,tap=false){
  const hurt=g.hurt.bind(g)
  let returned=0
  g.hurt=(actor,target,...args)=>{
    const before=target.hp
    const result=hurt(actor,target,...args)
    if(args[4]==='Countersiege'&&target===u)returned+=before-u.hp
    return result
  }
  if(tap){
    g.lockTarget(v)
    Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic'})
    g.tick(1/30)
    Object.assign(g.input,{attack:false,attackPressed:false,attackMode:null})
  }else g.attack(u,v)
  for(let i=0;i<45;i++)g.tick(1/30)
  return returned
}

const marked=(g,e,hidden)=>!!targetMarker(g,null,null,hidden)?.sweep?.targets.includes(e)
const guide=g=>swingGuide(g,targetMarker(g),v=>v)?.[0]

for(const {id,name} of heroes.filter(h=>!h.ranged||h.id===537)){
  test(name+' sweep predicts live returns across critical steps, item hits and charged attacks',()=>{
    for(let i=0;i<48;i++){
      const {g,u,v,a,b}=setup(id)
      if(i>=24){
        Object.assign(u,enhanced[id])
        if(id===538)u.stacks=1+i%3
      }
      const item=[null,1159,1135,1155,1353,13310][i%6]
      if(item)assert.ok(purchase(u,indexOf(item)))
      if(item===1135)u.sparks=2
      if(item===13310)u.master={scar:true,until:3}
      u.critCharge=i%3*35
      u.bonus.crit=40
      const d=Math.min(id===537?2.5:6,g.attackReach(u)-.4)
      v.x=50+d
      Object.assign(a,{x:v.x-.1,y:50.8})
      Object.assign(b,{x:v.x+.05,y:49.2})
      if(i%2===0)startCountersiege(g,v)
      if(i%4===0)startCountersiege(g,b)
      if(i%3===0)Object.assign(a,{shield:30,shieldUntil:3})
      if(i%4===0)Object.assign(u,{shield:50,shieldUntil:3})
      if(i%7===0)a.hp=25
      if(i%5===0)b.baseDefense={armor:150}
      startCountersiege(g,a)
      const state=()=>[u.hp,u.shield,u.critCharge,u.sparks,u.hits,u.master,u.ramHits,u.empowered,u.stacks,
        g.seed,g.time,v.hp,a.hp,b.hp,g.shots.length,g.fx.length]
      const before=state()
      const predicted=counterRisk(g,u,v)?.loss||0
      const side=[a,b].map(e=>marked(g,e))
      assert.deepEqual(state(),before)
      const health=[a.hp,b.hp]
      const actual=fire(g,u,v)
      assert.ok(Math.abs(predicted-actual)<1e-6,'trial '+i+' predicted '+predicted+' got '+actual)
      if(!item||item===1155)assert.deepEqual(side,[a,b].map((e,n)=>e.hp<health[n]),'trial '+i)
    }
  })
}

test('the visible next fist and staff thrust follow the next action and retain their original facing',()=>{
  for(const [id,x,y,first] of [[105,54,50,false],[167,52,51.6,true]]){
    const {g,u,v,a}=setup(id)
    Object.assign(a,{x,y})
    assert.equal(marked(g,a),first)
    if(id===105)u.ramHits=2
    else Object.assign(u,{swing:1,attackAt:-1})
    assert.equal(marked(g,a),!first)
    g.attack(u,v)
    u.face={x:0,y:-1}
    v.y+=.5
    assert.equal(marked(g,a),!first)
    a.y=51
    assert.ok(marked(g,a))
    assert.ok(!marked(g,a,new Set([a])))
    a.y=55
    assert.ok(!marked(g,a))
    a.y=51
    u.stun=1
    assert.ok(!marked(g,a))
  }
})

test('rings yield to skills, cancellation, recall, replay, fog and a lost primary',()=>{
  const {g,u,v,a}=setup(166)
  assert.ok(marked(g,a))
  assert.equal(guide(g),undefined)
  g.input.attack=true
  const area=guide(g)
  assert.equal(area.name,'line')
  assert.equal(area.radius,1.5)
  assert.equal(area.depth,2)
  for(const field of ['preview','cancel','aiming']){
    g.input[field]=true
    assert.ok(!marked(g,a))
    g.input[field]=false
  }
  g.replay=true
  assert.ok(!marked(g,a))
  g.replay=false
  u.recall=1
  assert.ok(!marked(g,a))
  u.recall=0
  g.attack(u,v)
  v.x=55
  assert.ok(!marked(g,a))
  v.x=52
  assert.ok(marked(g,a))
  g.tick(.2)
  assert.ok(!marked(g,a))
})

test('the guide follows a projected leap, boosted axe length and circular Overcharge',()=>{
  for(const id of [167,193,129,114]){
    const {g,u,v,a}=setup(id)
    if(id===129)u.range+=1
    else Object.assign(u,enhanced[id])
    const dash=id===167||id===193
    if(dash)v.x=u.x+g.attackReach()
    a.x=v.x
    g.input.movePreview={target:v}
    const area=guide(g)
    assert.ok(marked(g,a))
    assert.equal(area.name,id===114?'zone':'line')
    if(id===129)assert.equal(area.depth,3)
    if(dash){
      assert.ok(area.point.x>53)
      a.x=51
      assert.ok(!marked(g,a))
    }
  }
})

test('a lethal shared swing respects the weakest lifesteal target and a direct player command',()=>{
  const {g,u,v,a,b}=setup(114)
  b.hp=0
  Object.assign(u,{hp:15,drain:.5})
  v.baseDefense={armor:18000}
  startCountersiege(g,a)
  g.lockHero(v)
  assert.equal(counterWarning(g,v),'Reflect · Self KO · Swing')
  assert.equal(g.canAutoAttack(u,v),false)
  assert.ok(g.attackTarget()===v)
  fire(g,u,v)
  assert.equal(u.hp,0)
})

test('a credited assist can delay a level-up past the return hit without consuming assist history',()=>{
  const {g,u,v,a,b}=setup(114)
  b.hp=0
  Object.assign(u,{hp:15,drain:.5,xp:112})
  g.hurt(g.heroes[1],v,5,false,true)
  v.hp=5
  startCountersiege(g,a)
  const risk=counterRisk(g,u,v)
  assert.equal(risk.lethal,true)
  assert.equal(g.canAutoAttack(u,v),false)
  assert.equal(v.attackers.get(g.heroes[1]).length,1)
  assert.ok(Math.abs(fire(g,u,v)-risk.loss)<1e-6)
  assert.equal(u.level,1)
  assert.equal(u.xp,146)
  assert.equal(u.hp,0)
})

test('a last hit can level the attacker before reflected damage lands',()=>{
  for(const kind of ['hero','minion','revive']){
    const {g,u,v,a,b}=setup(114)
    b.hp=0
    Object.assign(u,{hp:15,drain:.5,xp:112})
    v.hp=5
    let target=v
    if(kind==='minion'){
      v.hp=0
      target=g.add(1,'minion',{x:52,y:50},5,1,1)
      u.xp=130
    }
    if(kind==='revive')v.defenseItems=new Set([1337])
    startCountersiege(g,a)
    const before=[u.level,u.max,u.xp,u.hp]
    const risk=counterRisk(g,u,target)
    assert.equal(risk.lethal,kind==='revive',kind)
    assert.equal(g.canAutoAttack(u,target),!risk.lethal,kind)
    assert.deepEqual([u.level,u.max,u.xp,u.hp],before)
    const returned=fire(g,u,target)
    assert.ok(Math.abs(returned-risk.loss)<1e-6,kind)
    assert.equal(u.level,kind==='revive'?1:2,kind)
    assert.equal(!u.hp,risk.lethal,kind)
  }
})

test('Devara can hit the same enemy with both the wave and a later Legacy bounce',()=>{
  for(const legacy of [false,true]){
    const {g,u,v,a,b}=setup(537)
    u.thunderHit=4
    if(legacy)u.legacyUntil=4
    v.x=56
    Object.assign(a,{x:55,y:51})
    Object.assign(b,{x:58,y:53})
    startCountersiege(g,a)
    startCountersiege(g,b)
    assert.ok(marked(g,a))
    assert.equal(marked(g,b),legacy)
    const predicted=counterRisk(g,u,v).loss
    assert.ok(Math.abs(fire(g,u,v)-predicted)<1e-6)
  }
})

test('a bot under friendly cover aims at the tower if an empowered slam would provoke it',()=>{
  const {g,u,v,a,b}=setup(114)
  a.hp=b.hp=0
  const tower=g.defenses.find(d=>d.team===1&&d.tier===3&&d.lane===1)
  Object.assign(tower,{x:55,y:50})
  const minion=g.add(1,'minion',{x:52,y:50},1000,1,1)
  tower.focus=g.add(0,'minion',{x:51,y:50},10000,1,1)
  u.slam=2
  assert.ok(siege(g,u,minion)===tower)
  v.y=56
  assert.equal(siege(g,u,minion),null)
})

test('a defender beside a moving minion stays marked only while the committed splash can draw tower fire',()=>{
  const attacks=[
    [117,{hammer:5},5.2],[537,{},3.6],[537,{thunderHit:5},4.6],[193,{empowered:5},4]
  ]
  for(const [id,buff,reach] of attacks)for(const inside of [false,true]){
    const {g,u,v,a,b}=setup(id)
    a.hp=b.hp=0
    Object.assign(u,buff)
    const tower=g.defenses.find(d=>d.team===1&&d.tier===3&&d.lane===1)
    Object.assign(tower,{x:55,y:50})
    tower.focus=g.add(0,'minion',{x:51,y:50},10000,1,1)
    const target=g.add(1,'minion',{x:id===193?56:52,y:50},1000,1,1)
    Object.assign(v,{x:target.x,y:51})
    g.input.hover=target
    g.attack(u,target)
    assert.ok(marked(g,v))
    // Only the primary moves. Kaizer checks from the landing point.
    const origin=u.tempestDash?.to??u
    target.x=origin.x+reach+(inside?-.01:.01)
    const label=u.hero.name+' reach '+reach
    assert.equal(marked(g,v),inside,label)
    for(let i=0;i<16;i++)g.tick(1/30)
    assert.equal(v.hp<v.max,inside,label)
    assert.equal(tower.focus===u,inside,label)
  }
})

test('the held cleave shows its fixed circle and marks only unhit bystanders until the last scan',()=>{
  const {g,u,v,a,b}=setup(129)
  u.empowered=1
  g.input.attack=true
  b.y=55
  g.attack(u,v)
  const first=guide(g)
  assert.equal(first.radius,4)
  assert.ok(marked(g,a)&&!marked(g,b))
  for(let j=0;j<10;j++)g.tick(1/30)
  assert.ok(a.hp<a.max&&!marked(g,a))
  b.y=51
  assert.deepEqual(guide(g),first)
  assert.ok(marked(g,b)&&!marked(g,b,new Set([b])))
  g.tick(1/30)
  assert.ok(b.hp<b.max)
  // Holding Attack now previews the next ordinary axe swing.
  assert.equal(guide(g).name,'line')
})

function feathers(){
  const scene=setup(110),{g,u,v,a,b}=scene
  g.settings.leadAim=true
  Object.assign(g.input,{attack:true,attackMode:'basic'})
  Object.assign(u,{baseSpeed:0,attackAt:null})
  Object.assign(v,{x:54,y:50})
  Object.assign(a,{x:55,y:52})
  Object.assign(b,{x:55,y:50})
  return scene
}

function runAcross(e,speed){
  e.observed={x:e.x,y:e.y,dx:0,dy:-1,speed,life:e.life,at:0}
}

test('Garuda forecasts each offset hand through release and flight without changing the shot',()=>{
  for(let i=0;i<3;i++){
    const {g,u,v,a,b}=feathers()
    Object.assign(u,{swing:(i+2)%3,attackAt:-.1})
    runAcross(v,6)
    runAcross(a,4)
    runAcross(b,6)
    g.attack(u,v)
    const shot=g.feathers[0],hits=new Map()
    assert.equal(u.swing,i)
    shot.strike=e=>hits.set(e,{x:e.x,y:e.y})
    // A speed buff after windup cannot move the release to an earlier tick.
    u.baseSpeed=100
    const {plan,targets,trails}=targetMarker(g).sweep
    assert.equal(plan.warning,i===1?undefined:'Likely miss')
    assert.equal(shot.seen.size,0)
    assert.equal(shot.left,plan.hi)
    assert.equal(plan.dir,shot.v)
    for(let n=1;n<=20;n++){
      g.time=n/30
      advanceFeathers(g,1/30)
      for(const e of [v,a,b])travel(e,{x:0,y:-1},e.observed.speed/30)
    }
    assert.equal(!!plan.primary,hits.has(v))
    for(const e of [a,b])assert.equal(targets.includes(e),hits.has(e))
    for(const e of [v,a,b]){
      const mark=trails.find(t=>t.target===e)
      assert.equal(!!mark?.inside,hits.has(e))
      if(mark?.inside)assert.deepEqual(mark.p,hits.get(e))
    }
  }
})

test('Garuda excludes a late crossing behind the dart and honors hidden and stale samples',()=>{
  const {g,u,v,a,b}=feathers()
  runAcross(a,4)
  runAcross(b,6)
  g.attack(u,v)
  assert.ok(marked(g,a))
  assert.ok(!marked(g,b))
  const hidden=new Set([a])
  assert.ok(!marked(g,a,hidden))
  assert.ok(!targetMarker(g,null,null,hidden).sweep.trails.some(t=>t.target===a))
  // At two units per second the runner crosses behind the tip, but
  // inside the four-unit box. A slower crossing misses its rear edge.
  a.observed.speed=2
  assert.ok(marked(g,a))
  a.observed.speed=1.25
  assert.ok(!marked(g,a))
  b.observed.at=-1
  assert.ok(marked(g,b))
  runAcross(a,4)
  runAcross(b,6)
  g.settings.leadAim=false
  assert.ok(!marked(g,a))
  assert.ok(marked(g,b))
  assert.equal(targetMarker(g).sweep.trails.length,0)
})

test('a queued feather checks range and facing at attack start, then keeps the chosen bearing',()=>{
  const {g,u,v,a}=feathers()
  u.next=.4
  runAcross(v,3)
  const preview=targetMarker(g).sweep
  assert.ok(preview.plan.dir.y<-.2)
  v.observed={...v.observed,dx:1,dy:0,speed:4}
  // The east edge at y=50 runs into a bank before the range boundary.
  v.y=v.observed.y=49
  v.x=v.observed.x=u.x+g.attackReach()-.2
  const leaving=targetMarker(g).sweep
  assert.equal(leaving.plan.warning,'Leaving range')
  assert.equal(leaving.targets.length,0)
  u.next=0
  v.x=54;v.y=50
  g.attack(u,v)
  v.y=52
  assert.equal(targetMarker(g).sweep.plan.dir.y,0)
  assert.equal(targetMarker(g).sweep.plan.warning,'Likely miss')
  assert.ok(!marked(g,a))
})

test('Garuda samples visible lane units only while movement lead is on',()=>{
  const {g}=feathers()
  const e={kind:'minion',team:1-g.player.team,x:55,y:52.4,hp:100,moving:true,revealed:10}
  g.units.push(e)
  for(let n=0;n<3;n++){
    g.time=n/30
    e.y-=4/30
    observeMovement(g,1/30)
  }
  assert.ok(marked(g,e))
  g.settings.leadAim=false
  observeMovement(g,1/30)
  assert.ok(!g.projectileTracks)
  assert.ok(!marked(g,e))
})

function lightning(){
  const scene=setup(537),{g,u,v,a,b}=scene
  g.settings.leadAim=true
  Object.assign(u,{baseSpeed:0,thunderHit:4,legacyUntil:4})
  Object.assign(v,{x:56,y:50})
  Object.assign(a,{x:55,y:52.9})
  Object.assign(b,{x:55,y:49})
  return scene
}

function lightningHits({g,u,v,a,b}){
  const hits=[]
  const hurt=g.hurt.bind(g)
  g.hurt=(actor,e,power,magic,pure,secondary,cause,...rest)=>{
    if(actor===u&&(e===a||e===b))
      hits.push([e===a?'a':'b',cause==='Millennium Echo'?'Echo':'Wave',Math.round(g.time*30),e.y])
    return hurt(actor,e,power,magic,pure,secondary,cause,...rest)
  }
  const runners=[v,a,b].map(e=>[e,e.observed]).filter(([,track])=>track)
  for(let n=0;n<24;n++){
    g.tick(1/30)
    for(const [e,track] of runners)travel(e,{x:track.dx,y:track.dy},track.speed/30)
  }
  return hits
}

test('the Wish guide includes a runner reaching the stationary end but skips a crossing after expiry',()=>{
  const scene=lightning(),{g,u,v,a,b}=scene
  u.legacyUntil=0
  Object.assign(a,{x:57,y:53.9})
  Object.assign(b,{x:57,y:54.6})
  runAcross(a,4)
  runAcross(b,4)
  g.attack(u,v)
  const {targets,trails}=targetMarker(g).sweep
  assert.deepEqual(targets.map(e=>e===a?'a':'other'),['a'])
  const hits=lightningHits(scene)
  assert.deepEqual(hits.map(h=>h.slice(0,3)),[['a','Wave',20],['a','Wave',20]])
  assert.equal(trails[0].p.y,hits[0][3])
})

test('a moving wave target can also take the first Legacy bounce',()=>{
  const scene=lightning(),{g,u,v,a,b}=scene
  runAcross(a,4)
  runAcross(b,4)
  g.attack(u,v)
  const before=u.thunderWindup
  const {chain,targets,trails}=targetMarker(g).sweep
  assert.deepEqual(chain.map(p=>p.step),[1,'2 · Wave',3])
  assert.equal(chain[1].target,a)
  assert.equal(chain[2].target,b)
  assert.equal(targets.length,2)
  assert.equal(u.thunderWindup,before)
  assert.equal(g.queue.length,0)
  const hits=lightningHits(scene)
  assert.deepEqual(hits.map(h=>h.slice(0,3)),[['a','Wave',10],['a','Wave',10],['a','Echo',14],['b','Echo',16]])
  assert.equal(trails.find(t=>t.target===a).p.y,hits[0][3])
  assert.equal(trails.find(t=>t.target===b).p.y,hits[3][3])
})

test('Legacy waits for the steering bolt and measures distance from the moving primary',()=>{
  const scene=lightning(),{g,u,v,a,b}=scene
  v.x=55
  Object.assign(a,{x:54,y:51.5})
  Object.assign(b,{x:56,y:48.5})
  runAcross(v,4)
  g.attack(u,v)
  assert.equal(targetMarker(g).sweep.chain[1].target,b)
  g.settings.leadAim=false
  assert.equal(targetMarker(g).sweep.chain[1].target,a)
  const echoes=lightningHits(scene).filter(h=>h[1]==='Echo')
  assert.deepEqual(echoes.map(h=>[h[0],h[2]]),[['b',13],['a',15]])
})

test('hidden and stale runners cannot redirect the projected Legacy chain',()=>{
  const {g,u,v,a,b}=lightning()
  runAcross(a,4)
  runAcross(b,4)
  g.attack(u,v)
  const hidden=targetMarker(g,null,null,new Set([a])).sweep
  assert.equal(hidden.chain[1].target,b)
  assert.ok(!hidden.targets.includes(a)&&!hidden.trails.some(t=>t.target===a))
  a.observed.at=b.observed.at=-1
  const fixed=targetMarker(g).sweep
  assert.equal(fixed.chain[1].target,b)
  assert.equal(fixed.trails.length,0)
  u.action='Idle'
  assert.ok(!targetMarker(g)?.sweep)
})

test('Devara checks the next attack form after recovery and punch reach at contact',()=>{
  const {g,u,v}=lightning()
  u.next=.3
  v.x=54.5
  v.observed={x:v.x,y:v.y,dx:-1,dy:0,speed:4,life:v.life,at:0}
  assert.equal(targetMarker(g).sweep.plan.kind,'punch')
  v.x=v.observed.x=53.9
  v.observed.dx=1
  assert.equal(targetMarker(g).sweep.plan.kind,'thunder')
  u.next=0
  v.observed.speed=6
  g.attack(u,v)
  assert.ok(!targetMarker(g)?.sweep)
  v.observed.dx=-1
  assert.equal(targetMarker(g).sweep.plan.kind,'punch')
})

test('a runner entering after the feather tip must beat the trailing edge in both preview and combat',()=>{
  for(const speed of [2,1.25]){
    const {g,u,v,a}=feathers()
    runAcross(a,speed)
    g.attack(u,v)
    const predicted=targetMarker(g).sweep.hits.find(h=>h.target===a)
    const shot=g.feathers[0],contacts=[]
    shot.strike=e=>{if(e===a)contacts.push(g.time)}
    for(let tick=1;tick<=20;tick++){
      g.time=tick/30
      advanceFeathers(g,1/30)
      travel(a,{x:0,y:-1},speed/30)
    }
    assert.equal(contacts.length,speed===2?1:0)
    assert.deepEqual(predicted?.at??[],contacts)
  }
})

function piercingRide(id,d,y,elapsed,leadAim){
  const g=new Match(hero(id),{autoAttack:false,leadAim,arcana:{}},null,heroes,null,'Standard',null,hero(167))
  const [u,v]=g.heroes
  Object.assign(u,{x:50-d,y:50,baseSpeed:0,barrage:true,nextShop:Infinity})
  Object.assign(v,{x:50,y:50,hp:8000,max:8000,revealed:30,nextShop:Infinity})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  g.attack(u,v)
  step(3)
  Object.assign(v,{y,recall:g.time+6})
  linearFlight(v,g.time+.65-elapsed)
  return {g,u,v,step}
}

test('Keen Feathers and Strafe show Nimbus crossings and misses with either walking lead setting',()=>{
  for(const lead of [false,true])for(const [id,d,y,elapsed,expected] of [
    [110,4,52,.4,[13]],[110,4,50,.65,[]],[112,7,53,.65,[7,20,34]],[112,7,50,.65,[]]
  ]){
    const {g,v,step}=piercingRide(id,d,y,elapsed,lead)
    const snapshot=structuredClone(v.nimbus)
    const {plan,hits,trails}=targetMarker(g).sweep
    assert.deepEqual(hits.filter(h=>h.target===v).map(h=>Math.round(30*h.at[0])),expected)
    assert.equal(plan.count??0,expected.length)
    assert.equal(plan.warning,expected.length?undefined:'Likely miss')
    assert.equal(plan.dir.y,0)
    const trail=trails.find(t=>t.target===v)
    assert.equal(trail.inside,!!expected.length)
    assert.deepEqual(v.nimbus,snapshot)
    assert.ok(!targetMarker(g,null,null,new Set([v]))?.sweep)
    const actual=[]
    for(let n=4;n<=38;n++){
      if(n===expected[0])assert.deepEqual(trail.p,{x:v.x,y:v.y})
      const hp=v.hp
      step()
      if(hp>v.hp)actual.push(n)
    }
    assert.deepEqual(actual,expected)
    assert.equal(!!v.nimbus,!expected.length)
  }
})

test('a physically immune rider flies on after spending the first Strafe round',()=>{
  const {g,v,step}=piercingRide(112,7,53,.65,false)
  v.immune=.3
  const shot=g.strafes[0],{plan}=targetMarker(g).sweep
  assert.equal(plan.count,1)
  step(4)
  assert.ok(shot.seen.has(v)&&v.nimbus)
  step(30)
  assert.equal(v.hp,v.max)
  assert.ok(v.nimbus)
})

test('Strafe includes a visible bystander flying in from beyond the lane search radius',()=>{
  const {g,u,v,a}=setup(112)
  Object.assign(u,{x:49,baseSpeed:0,barrage:true})
  Object.assign(a,{x:50,y:61,hero:hero(167)})
  g.settings.leadAim=false
  g.attack(u,v)
  for(let n=0;n<3;n++)g.tick(1/30)
  a.recall=g.time+6
  linearFlight(a,g.time+.15)
  const snapshot=structuredClone(a.nimbus)
  const lane=targetMarker(g).sweep
  assert.ok(lane.targets.includes(a))
  const expected=lane.hits.filter(h=>h.target===a).map(h=>h.at[0])
  const hidden=targetMarker(g,null,null,new Set([a])).sweep
  assert.ok(!hidden.targets.includes(a)&&!hidden.trails.some(t=>t.target===a))
  assert.ok(!hidden.hits.some(h=>h.target===a))
  assert.deepEqual(a.nimbus,snapshot)
  const actual=[]
  for(let n=4;n<=40;n++){
    const hp=a.hp
    g.tick(1/30)
    if(a.hp<hp)actual.push(g.time)
  }
  assert.ok(!a.nimbus&&a.hp<a.max)
  assert.deepEqual(actual,expected)
})

test('a queued attack checks Nimbus at acquisition and drops a rider who has already returned',()=>{
  for(const id of [110,112]){
    const {g,u,v}=setup(id)
    Object.assign(u,{next:.2,barrage:true})
    Object.assign(v,{x:52,y:50,hero:hero(167),recall:6})
    Object.assign(g.input,{attack:true,attackMode:'basic'})
    g.settings.leadAim=false
    assert.ok(rideNimbus(v,-.65))
    const {plan}=targetMarker(g).sweep
    assert.ok(plan.dir.y<-.2)
    u.next=v.recall+.1
    const gone=targetMarker(g).sweep
    assert.equal(gone.plan.warning,'Leaving range')
    assert.deepEqual(gone.hits,[])
  }
})

function crossingSwing(id,kind,offset,speed=0,steer=0){
  const {g,u,v,a,b}=setup(id)
  Object.assign(u,{shield:0,earth:9,baseSpeed:speed,hammer:id===117?5:0})
  b.hp=0
  g.time=1
  g.settings.leadAim=kind!=='ride'
  g.walkSpeed=()=>4.5
  g.input.move.y=steer
  const runner=kind==='escape'?v:a
  if(runner===v)a.y=50
  Object.assign(runner,{x:runner===v?u.x+u.range-.05:kind==='ride'?50.6:52,y:50+offset})
  if(kind==='ride'){
    Object.assign(runner,{hero:hero(167),recall:7})
    linearFlight(runner,g.time+.65-(id===117?(speed?.49:.32):.58))
  }else{
    const dir=runner===v?{x:1,y:0}:{x:0,y:-1}
    runner.observed={x:runner.x,y:runner.y,life:runner.life,at:g.time,dx:dir.x,dy:dir.y,speed:5}
    g.bot=e=>{if(e===runner)travel(e,dir,5/30)}
  }
  startCountersiege(g,a)
  return {g,u,v,a}
}

test('ordinary melee uses the APK contact tick for moving bystanders, Nimbus and escaping locks',()=>{
  const full=process.env.MELEE_CROSSINGS
  for(const id of [117,166,193,105,123,129,153,167,114,538])for(const kind of ['walk','ride','escape']){
    for(const speed of full?[0,80]:[0])for(const steer of full?[-1,0,1]:[0]){
      for(const i of full?[0,1,2,3,4,5,6,7,8]:kind==='escape'?[0]:[0,4,7]){
        const {g,u,v,a}=crossingSwing(id,kind,kind==='escape'?0:i*.6,speed,steer)
        const label=[id,kind,speed,steer,i].join(' ')
        const saved=structuredClone([a.nimbus,a.observed,u.critCharge,u.hammer])
        const hp=a.hp,predicted=counterRisk(g,u,v,true)?.loss??0
        const marker=targetMarker(g).sweep
        assert.deepEqual([a.nimbus,a.observed,u.critCharge,u.hammer],saved)
        assert.ok(marker,label)
        const damage=fire(g,u,v,true)
        assert.equal(marker.targets.includes(a),a.hp<hp,label)
        assert.ok(Math.abs(damage-predicted)<1e-6,label+' expected '+predicted+' got '+damage)
        if(kind==='escape')assert.equal(marker.plan.warning==='Likely miss',v.hp===v.max,label)
      }
    }
  }
})

test('hammer holds its facing through windup and drops the moving ring when sight or lead is lost',()=>{
  const {g,u,v,a}=crossingSwing(117,'walk',4.2)
  g.attack(u,v)
  const sweep=()=>targetMarker(g).sweep
  const first=sweep()
  assert.equal(first.at,44/30)
  assert.ok(first.targets.includes(a))
  assert.equal(first.trails.find(p=>p.target===a).inside,true)
  assert.ok(!marked(g,a,new Set([a])))
  g.settings.leadAim=false
  assert.ok(!marked(g,a))
  g.settings.leadAim=true
  v.y+=.5
  u.face={x:0,y:-1}
  assert.deepEqual(sweep().plan.dir,{x:1,y:0})
  for(let i=0;i<13;i++)g.tick(1/30)
  assert.ok(marked(g,a))
  assert.equal(a.hp,a.max)
  g.tick(1/30)
  assert.ok(a.hp<a.max)
})

test('a moving neighbor changes Kaizer’s isolation bonus before the primary reflects',()=>{
  for(const offset of [2.4,4]){
    const {g,u,v,a}=crossingSwing(193,'walk',offset)
    a.counterUntil=0
    startCountersiege(g,v)
    const risk=counterRisk(g,u,v,true)
    assert.equal(marked(g,a),offset===2.4)
    assert.ok(Math.abs(fire(g,u,v,true)-risk.loss)<1e-6)
  }
})

test('automatic melee respects a visible rider leaving the arc and does not read a hidden flight',()=>{
  for(const offset of [0,2.4]){
    const {g,u,v,a}=crossingSwing(166,'ride',offset)
    u.hp=1
    g.botPlayer=true
    assert.equal(unsafeCounter(g,u,v),offset!==0)
    Object.assign(a,{revealed:0,hiddenUntil:9})
    assert.equal(unsafeCounter(g,u,v),false)
  }
})

test('Overcharge checks the fixed slam circle on contact, even if the main target escapes',()=>{
  const full=process.env.MELEE_CROSSINGS
  for(const kind of ['walk','ride','escape'])for(const steer of full?[-1,0,1]:[0,1]){
    const offsets=kind==='escape'?[0]:full?Array.from({length:12},(_,i)=>i):[0,6,9,10]
    for(const i of offsets)for(const aim of kind==='escape'||!full?['hero']:['hero','tower','minion']){
      const {g,u,v,a}=crossingSwing(114,kind,i*.6,80,steer)
      u.slam=4
      let target=v
      if(aim!=='hero'){
        v.hp=0
        target=aim==='tower'?g.defenses.find(d=>d.team===1&&d.tier===3&&d.lane===1):
          g.add(1,'minion',{x:52,y:50},1000,0,0)
        Object.assign(target,{x:52,y:50})
        g.input.hover=target
      }
      const label=[aim,kind,steer,i].join(' ')
      const hp=a.hp,predicted=counterRisk(g,u,target,true)?.loss??0
      const marker=targetMarker(g).sweep
      assert.equal(marker.at,46/30)
      assert.equal(marker.plan.radius,3)
      const damage=fire(g,u,target,true)
      assert.equal(marker.targets.includes(a),a.hp<hp,label)
      assert.ok(Math.abs(damage-predicted)<1e-6,label+' expected '+predicted+' got '+damage)
      assert.equal(marker.plan.warning,target.hp===target.max?'Likely miss · +1 hero':undefined,label)
      if(kind==='escape')assert.ok(a.hp<hp)
    }
  }
})

test('Overcharge retains the original circle beyond the tap marker and respects visibility and Lead',()=>{
  const {g,u,v,a}=crossingSwing(114,'walk',4.2)
  u.slam=4
  g.attack(u,v)
  g.input.hover=null
  const sweep=()=>targetMarker(g)?.sweep
  assert.equal(sweep().at,1.5)
  assert.deepEqual(sweep().plan.center,{x:51.5,y:50})
  assert.equal(sweep().trails.find(p=>p.target===a).inside,true)
  assert.ok(!marked(g,a,new Set([a])))
  g.settings.leadAim=false
  assert.ok(!marked(g,a))
  g.settings.leadAim=true
  v.y+=4
  u.face={x:0,y:-1}
  for(let i=0;i<14;i++)g.tick(1/30)
  assert.deepEqual(sweep().plan.center,{x:51.5,y:50})
  assert.ok(marked(g,a))
  assert.equal(sweep().plan.warning,'Likely miss · +1 hero')
  assert.equal(targetMarker(g,null,null,new Set([a])).sweep.plan.warning,'Likely miss')
  assert.equal(a.hp,a.max)
  g.tick(1/30)
  assert.equal(v.hp,v.max)
  assert.ok(a.hp<a.max)
  assert.ok(!sweep())
})

test('Cleave predicts each crossing at first contact, including steering after the charge',()=>{
  const full=process.env.MELEE_CROSSINGS
  const offsets=full?Array.from({length:21},(_,i)=>i*.35):[3.5,4.9,5.6,6.3]
  for(const kind of ['walk','ride','out'])for(const steer of full?[-1,0,1]:[1]){
    for(const charge of [false,true])for(const offset of offsets){
      const {g,u,v,a}=crossingSwing(129,kind,offset,0,steer)
      u.empowered=4
      if(charge)v.x=u.x+g.attackReach()-.1
      if(kind==='out'){
        a.observed.dy=1
        g.bot=e=>{if(e===a)travel(a,{x:0,y:1},5/30)}
      }
      const label=[kind,steer,charge,offset].join(' ')
      const before=structuredClone([a.nimbus,a.observed,u.critCharge,u.empowered,u.x,u.y])
      const predicted=counterRisk(g,u,v,true)?.loss??0
      const marker=targetMarker(g).sweep
      const times=marker.hits.filter(h=>h.target===a).map(h=>h.at)
      assert.deepEqual([a.nimbus,a.observed,u.critCharge,u.empowered,u.x,u.y],before)
      const actual=[],hurt=g.hurt.bind(g)
      g.hurt=(source,target,...args)=>{
        if(source===u&&target===a)actual.push(g.time)
        return hurt(source,target,...args)
      }
      const damage=fire(g,u,v,true)
      assert.deepEqual(times,actual,label)
      assert.equal(marker.targets.includes(a),actual.length===1,label)
      assert.ok(Math.abs(damage-predicted)<1e-6,label+' expected '+predicted+' got '+damage)
    }
  }
})

test('Cleave keeps the last scan and drops an entrant on the expiry tick',()=>{
  for(const late of [false,true]){
    const {g,u,v,a}=crossingSwing(129,'walk',late?5.75:5.55)
    u.empowered=4
    g.attack(u,v)
    const sweep=()=>targetMarker(g).sweep
    const first=sweep()
    assert.equal(first.targets.includes(a),!late)
    assert.ok(!marked(g,a,new Set([a])))
    g.settings.leadAim=false
    assert.ok(!marked(g,a))
    g.settings.leadAim=true
    for(let i=0;i<10;i++)g.tick(1/30)
    assert.deepEqual(sweep().plan.center,first.plan.center)
    assert.equal(sweep().targets.includes(a),!late)
    assert.ok(!sweep().hits.some(h=>h.target===v))
    assert.ok(!sweep().plan.warning)
    assert.equal(a.hp,a.max)
    g.tick(1/30)
    assert.equal(a.hp<a.max,!late)
    assert.notEqual(targetMarker(g)?.sweep?.plan.kind,'cleave')
  }
})

test('Staff and Blade Tempest check the moving lock and bystanders from the committed landing',()=>{
  const full=process.env.MELEE_CROSSINGS
  for(const id of [167,193])for(const kind of ['walk','ride','out','arrive','escape','mark','primary']){
    if(kind==='mark'&&id!==167)continue
    const landing=['arrive','escape','mark','primary'].includes(kind)
    const edge=id===167?4.9:3.9
    const distances=full&&landing?[1.3,3,edge]:[2,edge]
    const offsets=full?Array.from({length:landing?6:13},(_,i)=>i):[2,4]
    for(const gap of distances)for(const steer of full?[-1,0,1]:[1])for(const i of offsets){
      const mode=kind==='ride'||kind==='escape'?kind:'walk'
      const offset=kind==='escape'?0:i*(landing ? .6 : .5)
      const {g,u,v,a}=crossingSwing(id,mode,offset,80,steer)
      u.empowered=4
      v.x=u.x+gap
      if(landing)a.x=v.x
      if(kind==='escape'){
        const pace=(i+1)*2.5
        Object.assign(v.observed,{x:v.x,speed:pace})
        g.bot=e=>{if(e===v)travel(e,{x:1,y:0},pace/30)}
      }else if(kind==='out'){
        a.observed.dy=1
        g.bot=e=>{if(e===a)travel(e,{x:0,y:1},5/30)}
      }else if(landing){
        a.observed.x=a.x
        if(kind==='mark')a.mark={owner:u,until:3,left:1,damage:150}
        if(kind==='primary'){
          a.counterUntil=0
          startCountersiege(g,v)
        }
      }
      const label=[id,kind,steer,gap,i].join(' ')
      const hp=a.hp,predicted=counterRisk(g,u,v,true)?.loss??0
      const marker=targetMarker(g).sweep
      assert.equal(marker.at,40/30,label)
      if(a.mark)assert.equal(a.mark.left,1)
      const damage=fire(g,u,v,true)
      assert.equal(marker.targets.includes(a),a.hp<hp,label)
      assert.equal(marker.plan.warning==='Likely miss',v.hp===v.max,label)
      assert.ok(Math.abs(damage-predicted)<1e-6,label+' expected '+predicted+' got '+damage)
    }
  }
})

test('steering does not borrow another attacker’s staff mark',()=>{
  const {g,u,v,a}=crossingSwing(167,'walk',2.5,0,1)
  u.empowered=4
  const loss=()=>counterRisk(g,u,v,true).loss
  const base=loss()
  a.mark={owner:{...u},until:5,left:1,damage:150}
  assert.equal(loss(),base)
  a.mark.owner=u
  assert.ok(loss()>base)
  assert.equal(a.mark.left,1)
  a.mark.until=40/30
  assert.equal(loss(),base)
})

test('the committed dash keeps its landing and timing through the final approach',()=>{
  for(const id of [167,193]){
    const {g,u,v,a}=crossingSwing(id,'walk',2.5)
    u.empowered=4
    v.x=a.x=a.observed.x=u.x+g.attackReach()
    const sweep=()=>targetMarker(g).sweep
    const {origin}=sweep().plan
    assert.ok(origin.x>=53)
    g.attack(u,v)
    assert.equal(sweep().at,1.3)
    assert.ok(marked(g,a))
    assert.ok(!marked(g,a,new Set([a])))
    g.settings.leadAim=false
    assert.ok(!marked(g,a))
    g.settings.leadAim=true
    for(let i=0;i<8;i++)g.tick(1/30)
    assert.ok(u.x>52.8)
    assert.deepEqual(sweep().plan.origin,origin)
    assert.ok(marked(g,a))
    assert.equal(a.hp,a.max)
    g.tick(1/30)
    assert.ok(a.hp<a.max)
  }
})

test('Ying can steer the swing into a stationary enemy during windup without changing her aim',()=>{
  const {g,u,v,a}=crossingSwing(538,'walk',2.1,0,1)
  delete a.observed
  g.bot=()=>{}
  g.settings.leadAim=false
  const sweep=()=>targetMarker(g).sweep
  assert.ok(marked(g,a))
  assert.ok(counterRisk(g,u,v,true)?.loss>0)
  g.input.move.y=-1
  assert.ok(!marked(g,a))
  assert.ok(!counterRisk(g,u,v,true))
  g.input.move.y=1
  g.attack(u,v)
  const saved=structuredClone(u.lastStrike.sweep)
  assert.equal(sweep().at,1.2)
  assert.ok(Math.abs(sweep().plan.origin.y-50.75)<1e-8)
  g.tick(1/30)
  g.input.move.y=-1
  assert.ok(!marked(g,a))
  g.tick(1/30)
  g.input.move.y=1
  assert.ok(marked(g,a))
  assert.ok(!marked(g,a,new Set([a])))
  const plan=sweep().plan
  assert.deepEqual(plan.dir,saved.dir)
  assert.deepEqual(u.lastStrike.sweep,saved)
  for(let i=0;i<3;i++)g.tick(1/30)
  assert.equal(a.hp,a.max)
  assert.equal(u.y,plan.origin.y)
  g.tick(1/30)
  assert.ok(a.hp<a.max)
})

test('Ying stepping out of reach of a stationary lock cancels collateral damage',()=>{
  const {g,u,v,a}=crossingSwing(538,'walk',.4)
  g.bot=()=>{}
  g.walkSpeed=()=>8
  a.observed=null
  v.x=u.x+u.range-.02
  g.input.move.x=-1
  const marker=targetMarker(g).sweep
  assert.equal(marker.plan.warning,'Likely miss')
  assert.deepEqual(marker.targets,[])
  assert.ok(!counterRisk(g,u,v,true))
  assert.equal(fire(g,u,v,true),0)
  assert.equal(a.hp,a.max)
  assert.equal(v.hp,v.max)
})

test('Spear Will rings and reflected HP follow late entrants, steering and interrupted flights',()=>{
  const full=process.env.MELEE_CROSSINGS
  for(const n of [1,2,3])for(const kind of ['walk','ride'])for(const speed of full?[0,80]:[0]){
    for(const steer of full?[-1,0,1]:[0,1])for(const i of full?Array.from({length:11},(_,i)=>i):[2,8]){
      const {g,u,v,a}=crossingSwing(538,kind,i*.5,speed,steer)
      Object.assign(u,{stacks:n,willUntil:9})
      const saved=structuredClone([u.stacks,u.critCharge,a.nimbus,a.observed])
      const label=[n,kind,speed,steer,i].join(' ')
      const predicted=counterRisk(g,u,v,true)?.loss??0
      const {targets,counts,trails}=targetMarker(g).sweep
      assert.deepEqual([u.stacks,u.critCharge,a.nimbus,a.observed],saved)
      assert.ok(!marked(g,a,new Set([a])))
      assert.equal(targets.filter(e=>e===a).length,Number(counts.has(a)))
      assert.ok(trails.filter(t=>t.target===a).length<=1)
      const hurt=g.hurt.bind(g)
      let hits=0
      g.hurt=(actor,target,...args)=>{
        if(actor===u&&target===a&&args[4]==='Basic attack')hits++
        return hurt(actor,target,...args)
      }
      const damage=fire(g,u,v,true)
      assert.equal(counts.get(a)??0,hits,label)
      assert.ok(Math.abs(damage-predicted)<1e-6,label+' expected '+predicted+' got '+damage)
    }
  }
})

test('a committed flurry counts only remaining hits and cancels on interruption',()=>{
  for(const n of [1,2]){
    const {g,u,v,a}=crossingSwing(538,'walk',4.2)
    g.walkSpeed=()=>5
    g.bot=e=>{if(e===a)g.walk(a,{x:0,y:-1},1/30)}
    Object.assign(u,{stacks:n,willUntil:9})
    g.attack(u,v)
    g.input.hover=null
    for(let i=0;i<14;i++)g.tick(1/30)
    const sweep=()=>targetMarker(g)?.sweep
    const snapshot=()=>[...sweep().counts].map(([e,count])=>[e===v?'main':'extra',count]).sort()
    const hp=a.hp
    assert.deepEqual(snapshot(),[['extra',2],['main',n===1?2:1]])
    assert.ok(sweep().plan.draw)
    assert.deepEqual(snapshot(),[['extra',2],['main',n===1?2:1]])
    assert.equal(a.hp,hp)
    u.stun=g.time+2
    assert.ok(!sweep())
    for(let i=0;i<22;i++)g.tick(1/30)
    assert.equal(a.hp,hp)
  }
})

test('Wildfire fixes its origin at launch, keeps the remaining wave after stun and never hits twice',()=>{
  for(const interrupt of [true,false]){
    const {g,u,v,a}=crossingSwing(538,'walk',0)
    g.bot=()=>{}
    Object.assign(u,{stacks:3,willUntil:9})
    Object.assign(a,{x:58.5,observed:null})
    g.attack(u,v)
    g.input.hover=null
    const sweep=()=>targetMarker(g)?.sweep
    for(let i=0;i<29;i++)g.tick(1/30)
    assert.equal(sweep().counts.get(v),1)
    if(interrupt)u.stun=4
    g.tick(1/30)
    if(!interrupt){
      const launch={x:u.x,y:u.y}
      u.stun=4
      u.y+=3
      const remaining=sweep()
      assert.deepEqual(remaining.plan.origin,launch)
      assert.deepEqual(remaining.targets,[a])
      assert.ok(!remaining.counts.has(v)&&!remaining.plan.warning)
      assert.equal(remaining.counts.get(a),1)
    }else assert.ok(!sweep())
    const hp=v.hp
    for(let i=0;i<10;i++)g.tick(1/30)
    assert.equal(v.hp,hp)
    assert.equal(a.hp<a.max,!interrupt)
    assert.ok(!sweep())
  }
})

test('Valiant Charge checks reflection and tower fire at the sword, including a runner sliding along a wall',()=>{
  for(const y of [47,50])for(const speed of [5,9]){
    const {g,u,v,a,b}=setup(166)
    a.hp=b.hp=0
    g.time=1
    g.walkSpeed=()=>speed
    Object.assign(u,{y,charge:5,nextShop:Infinity})
    Object.assign(v,{x:54.25,y,observed:{x:54.25,y,life:v.life,at:g.time,dx:1,dy:0,speed},nextShop:Infinity})
    g.bot=e=>{if(e===v)g.walk(e,{x:1,y:0},1/30)}
    startCountersiege(g,v)
    const d=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
    Object.assign(d,{x:56,y:50,focus:g.add(0,'minion',{x:54,y:48},4000,0,0)})
    g.lockTarget(v)
    const miss=y===47&&speed===9,hidden=new Set()
    g.settings.leadAim=false
    assert.ok(counterWarning(g,v))
    assert.equal(directAttackRisk(g,v),'tower')
    g.settings.leadAim=true
    const guide=chargeStrikeGuide(g,hidden)
    assert.equal(chargeStrikeTimer(g,hidden,guide).miss,miss)
    const predicted=counterRisk(g,u,v,true)?.loss??0
    assert.equal(!!counterWarning(g,v),!miss)
    assert.equal(directAttackRisk(g,v),miss?undefined:'tower')
    assert.equal(u.charge,5)
    assert.equal(u.x,50)
    const returned=fire(g,u,v,true)
    assert.equal(v.hp<v.max,!miss)
    assert.equal(d.focus===u,!miss)
    assert.ok(Math.abs(returned-predicted)<1e-6)
  }
})

function leapLightning(tick,lead=false,direction=1,x=55){
  const scene=lightning(),{g,u,v,a,b}=scene
  g.settings.leadAim=lead
  Object.assign(a,g.makeHero(hero(123),1,1),{x,y:51,hp:6000,max:6000,revealed:10,ranks:[1,1,1],nextShop:100})
  Object.assign(b,{x:58,y:53})
  assert.ok(g.cast(a,2,{x:direction,y:0,distance:2}))
  for(let n=0;n<tick;n++)g.tick(1/30)
  g.input.hover=v
  return scene
}

test('an empowered wave and each Legacy arc sample the visible leap separately',()=>{
  for(const lead of [true,false])for(const tick of [0,6,8,14,32,35]){
    const scene=leapLightning(tick,lead),{g,u,v,a}=scene
    g.attack(u,v)
    const before={...a.halberd},origin=[a.x,a.y]
    const sweep=targetMarker(g).sweep
    const predicted=thunderHits(g,u,v,sweep.plan,new Set()).flatMap(hit=>
      Array(hit.source==='Wave'?2:1).fill([hit.target===a?'a':'b',hit.source,Math.round(hit.at[0]*30)]))
    assert.deepEqual([a.x,a.y],origin)
    assert.deepEqual(a.halberd,before)
    assert.equal(sweep.targets.includes(a),tick<8||tick>=32)
    assert.equal(sweep.chain[1].target===a,tick===0||tick>=32)
    if(tick>=32){
      assert.equal(sweep.chain[1].position,a.halberd.to)
      assert.equal(sweep.chain[1].step,'2 · Wave')
      assert.equal(sweep.landings.get(a),a.halberd.to)
      assert.match(sweep.description,/Lu Bu · Wave and Echo 2 on landing/)
    }
    const hidden=thunderHits(g,u,v,sweep.plan,new Set([a]))
    assert.ok(!hidden.some(hit=>hit.target===a))
    assert.deepEqual(lightningHits(scene).map(hit=>hit.slice(0,3)),predicted)
  }
})

test('a previously struck relay carries the next Echo origin through takeoff',()=>{
  const scene=leapLightning(3),{g,u,v,a,b}=scene
  Object.assign(b,{x:61.5,y:51})
  g.attack(u,v)
  const sweep=targetMarker(g).sweep
  assert.deepEqual(sweep.chain.map(h=>[v,a,b].indexOf(h.target)),[0,1,2])
  for(let i=0;i<14;i++)g.tick(1/30)
  assert.equal(g.time,17/30)
  const hp=b.hp
  const arc=g.queue.find(job=>job.fn.echo)
  assert.equal(arc.fn.echo.from,a)
  const alert=incomingHits(g,b)?.find(hit=>hit.source===arc.fn.echo.shot)
  assert.equal(alert?.at,19/30)
  assert.ok(!arc.fn.echo.seen.has(b))
  g.tick(1/30)
  assert.equal(b.hp,hp)
  g.tick(1/30)
  assert.ok(b.hp<hp)
})

test('losing the primary bolt on takeoff removes all bounces but leaves the wave',()=>{
  for(const tick of [4,5,16]){
    const {g,u,v,a}=leapLightning(tick)
    g.input.hover=a
    g.attack(u,a)
    const sweep=targetMarker(g).sweep
    assert.ok(sweep.targets.includes(v))
    assert.equal(sweep.lost,tick>=5)
    assert.equal(sweep.chain.length>0,tick===4)
    const hp=a.hp
    for(let i=0;i<23;i++)g.tick(1/30)
    assert.equal(a.hp<hp,tick===4)
    assert.ok(v.hp<6000)
  }
})

test('a tied landing permits release, an earlier knockup cancels the entire attack',()=>{
  for(const tick of [37,38]){
    const scene=leapLightning(tick,false,-1),{g,u,v,a}=scene
    u.thunderHit=0
    g.attack(u,v)
    const sweep=targetMarker(g).sweep
    assert.equal(sweep.interrupted===a,tick===38)
    assert.equal(sweep.targets.includes(a),tick===37)
    const hits=lightningHits(scene)
    assert.equal(hits.length,tick===37?2:0)
  }
})

test('Countersiege prices only the wave and bounces that survive the leap',()=>{
  for(const tap of [true,false])for(const tick of [0,6,8,32,38]){
    const {g,u,v,a,b}=leapLightning(tick)
    startCountersiege(g,a)
    startCountersiege(g,b)
    const risk=counterRisk(g,u,v,tap)
    assert.ok(risk?.loss>0)
    assert.ok(Math.abs(fire(g,u,v,tap)-risk.loss)<1e-6)
  }
})

test('both punch sizes sample takeoff, touchdown and knockup at contact for both teams',()=>{
  for(const lead of [false,true])for(const enhanced of [false,true])for(const tick of [11,12,17,38,39,40]){
    const {g,u,v,a}=leapLightning(tick,lead,-1,53)
    v.x=52
    if(!enhanced)u.thunderHit=0
    g.attack(u,v)
    const sweep=targetMarker(g).sweep
    const landed=tick===39,hit=tick===11||landed
    assert.equal(sweep.plan.kind,'punch')
    assert.equal(sweep.targets.includes(a),hit)
    assert.equal(sweep.interrupted===a,tick===40)
    if(landed){
      assert.equal(sweep.landings.get(a),a.halberd.to)
      assert.match(sweep.description,/Lu Bu · Punch on landing/)
    }
    const hidden=targetMarker(g,null,null,new Set([a])).sweep
    assert.ok(!hidden.targets.includes(a)&&!hidden.interrupted&&!hidden.description?.includes('Lu Bu'))
    const warning=e=>(incomingHits(g,e)??[]).filter(h=>h.source===u.thunderWindup)
    assert.equal(warning(a).length,hit?enhanced?2:1:0)
    assert.equal(warning(v).length,tick===40?0:enhanced?2:1)
    for(let n=0;n<6;n++)g.tick(1/30)
    assert.equal(a.hp<6000,hit)
    assert.equal(v.hp<6000,tick!==40)
  }
})

test('an airborne punch lock can trigger a sweep only while it stays in reach',()=>{
  for(const tick of [11,12,13,14,17]){
    const {g,u,v,a}=leapLightning(tick,false,1,53)
    v.x=52
    g.input.hover=a
    g.attack(u,a)
    const sweep=targetMarker(g).sweep
    const close=tick<=14
    assert.equal(!!sweep?.targets.includes(v),close)
    if(close&&tick>=12)assert.match(sweep.description,/Lu Bu dodges punch/)
    for(let n=0;n<6;n++){
      assert.equal(!!incomingHits(g,v)?.some(h=>h.source===u.thunderWindup),close)
      g.tick(1/30)
    }
    assert.equal(a.hp<6000,tick===11)
    assert.equal(v.hp<6000,close)
  }
})

test('punch reflection follows the actual tap tick across takeoff and landing',()=>{
  for(const tap of [true,false])for(const tick of [10,11,12,38,39,40]){
    const {g,u,v,a}=leapLightning(tick,false,-1,53)
    v.x=52
    startCountersiege(g,a)
    const risk=counterRisk(g,u,v,tap)
    const returned=fire(g,u,v,tap)
    assert.equal(returned>0,tick+Number(tap)<12||tick+Number(tap)===39)
    assert.ok(Math.abs(returned-(risk?.loss??0))<1e-6)
  }
})

function leapSwing(id,tick,{enhanced=false,safe=false,lead=false}={}){
  const scene=setup(id),{g,u,v,a,b}=scene
  g.settings.leadAim=lead
  b.hp=0
  Object.assign(u,{baseSpeed:0,indomitable:safe?5:0,nextShop:Infinity})
  Object.assign(v,{x:enhanced?56:52,nextShop:Infinity})
  Object.assign(a,g.makeHero(hero(123),1,1),{x:v.x,y:51,hp:6000,max:6000,revealed:10,ranks:[1,1,1],nextShop:Infinity})
  assert.ok(g.cast(a,2,{x:-1,y:0,distance:1}))
  for(let i=0;i<tick;i++)g.tick(1/30)
  if(enhanced)u.empowered=5
  if(id===117)u.hammer=5
  return scene
}

test('Kaizer updates isolation at takeoff and landing even with movement lead disabled',()=>{
  for(const enhanced of [false,true])for(const lead of [false,true])for(const tick of [11,12,16,38,39,40]){
    const delay=enhanced?9:6
    const {g,u,v,a}=leapSwing(193,tick+6-delay,{enhanced,safe:true,lead})
    g.attack(u,v)
    const shot=u.tempestDash?.shot??g.shots.find(s=>s.u===u)
    const before=[a.x,a.y,a.halberd,u.critCharge,shot.damage]
    const sweep=targetMarker(g).sweep
    const isolated=tick>=12&&tick<39
    assert.equal(sweep.targets.includes(a),!isolated)
    assert.equal(sweep.bonus,isolated?'Isolated · ×1.5':undefined)
    if(tick>=39){
      assert.equal(sweep.landings.get(a),a.halberd.to)
      assert.match(sweep.description,/Lu Bu hit on landing/)
    }
    const warning=e=>incomingHits(g,e)?.find(h=>h.source===shot)
    assert.equal(!!warning(a),!isolated)
    const expected=warning(v).power
    assert.equal(expected,shot.swingPower*(isolated?1.5:1))
    assert.deepEqual([a.x,a.y,a.halberd,u.critCharge,shot.damage],before)
    for(let i=0;i<delay;i++)g.tick(1/30)
    assert.equal(shot.damage,expected)
    assert.equal(a.hp<6000,!isolated)
  }
})

test('a launch on the contact tick cancels the sword, staff or hammer before damage',()=>{
  for(const id of [193,117,167,166]){
    const {g,u,v,a}=leapSwing(id,id===117?31:39)
    g.attack(u,v)
    const sweep=targetMarker(g).sweep
    assert.equal(sweep.at,1.5)
    assert.equal(sweep.interrupted,a)
    assert.equal(sweep.plan.warning,'Attack interrupted')
    assert.ok(!sweep.targets.length&&!sweep.bonus)
    const hidden=targetMarker(g,null,null,new Set([a])).sweep
    assert.ok(!hidden.interrupted&&!hidden.description?.includes('Lu Bu'))
    assert.ok(!incomingHits(g,v)?.some(h=>h.u===u))
    for(let i=0;i<15;i++)g.tick(1/30)
    assert.equal(v.hp,6000)
  }
})

test('losing the locked hero on takeoff cancels the entire arc',()=>{
  for(const id of [193,117,167,105]){
    const {g,u,v,a}=leapSwing(id,16)
    g.input.hover=a
    g.attack(u,a)
    const sweep=targetMarker(g).sweep
    assert.equal(sweep.plan.warning,'Attack dodged')
    assert.equal(sweep.lost,true)
    assert.ok(!sweep.targets.length&&!sweep.bonus)
    assert.ok(!incomingHits(g,v)?.some(h=>h.u===u))
    for(let i=0;i<16;i++)g.tick(1/30)
    assert.equal(v.hp,6000)
  }
})

test('sword reflection prices the group at the tap or committed contact tick',()=>{
  for(const tap of [false,true])for(const safe of [false,true])for(const tick of [10,11,12,38,39,40]){
    const {g,u,v,a}=leapSwing(193,tick,{safe})
    startCountersiege(g,v)
    startCountersiege(g,a)
    const risk=counterRisk(g,u,v,tap)
    const expected=risk?.loss??0
    const actual=fire(g,u,v,tap)
    assert.equal(actual===0,!safe&&tick+Number(tap)>=39)
    assert.ok(Math.abs(actual-expected)<1e-6,JSON.stringify({tap,safe,tick,actual,expected}))
  }
})

for(const [id,slot,age] of [[117,0,0],[105,0,0],[538,1,0],[538,2,4],[129,2,4],[167,1,0],[537,0,0],[193,1,3]]){
  test('ordinary swing, tower switch and reflected HP during '+hero(id).name+' skill '+(slot+1),()=>{
    for(const [dx,gap,wait,leadAim] of [[1,2,1,false],[-1,1,1,true],[0,1,1,false],[1,2,4,true]]){
      const g=new Match(hero(166),{autoAttack:false,arcana:{},leadAim,tapHealthBars:true},null,heroes,null,'Standard',null,hero(id))
      const [u,v]=g.heroes
      g.sample=()=>false
      g.wave=Infinity
      g.bot=g.defend=()=>{}
      Object.assign(u,{x:43,y:44,indomitable:20,revealed:20,nextShop:100})
      Object.assign(v,{x:43+gap,y:44,hp:9000,max:9000,revealed:20,nextShop:100,ranks:[1,1,1]})
      g.add(0,'minion',{x:v.x+(id===167?3:5)*dx,y:v.y+(dx?0:3)},5000,1,1)
      assert.ok(g.cast(v,slot,{x:dx,y:dx?0:1,distance:5}))
      for(let i=0;i<age;i++)g.tick(1/30)
      Object.assign(u,{x:v.x-gap,y:v.y,next:wait===1?g.time:g.time+wait/30})
      const cover=g.add(0,'minion',{x:u.x,y:u.y+3},5000,1,1)
      const tower=g.add(1,'tower',{x:u.x+2,y:u.y+2},5000,1,1)
      Object.assign(tower,{range:11,focus:cover})
      g.defenses=[tower]
      startCountersiege(g,v)
      const guide=targetMarker(g,v)?.sweep
      const risk=directAttackRisk(g,v)
      const reflect=wait===1?counterRisk(g,u,v,true)?.loss:undefined
      const hurt=g.hurt.bind(g)
      let returned=0
      g.hurt=(actor,target,...args)=>{
        const hp=target.hp,result=hurt(actor,target,...args)
        if(args[4]==='Countersiege'&&target===u)returned+=hp-u.hp
        return result
      }
      assert.ok(g.tapLock(v,'bar'))
      for(let i=0;i<wait+17;i++)g.tick(1/30)
      const hit=tower.focus===u
      assert.equal(!!guide&&!guide.plan.warning,hit)
      assert.equal(risk,hit?'tower':undefined)
      if(wait===1)assert.ok(Math.abs((reflect||0)-returned)<1e-6)
    }
  })
}
