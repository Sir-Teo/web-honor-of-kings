import {lateFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {statusList} from '../web/status-list.js'
import {rideNimbus} from '../web/wukong.js'
import {protectingWinds} from '../web/traits.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {clawArea,spinRadius} from '../web/mech-timing.js'
import {coversStrike} from '../web/strike-shapes.js'
import {castAreas} from '../web/ground-aim.js'
import {mechGuide,mechSpinGuide} from '../web/mech-spin-aim.js'
import {clawStart,clawContact,mechSpeed,repairAmount,mechTargets,slamDuration,spinPulseDuration} from '../web/liu-shan.js'

const skills=JSON.parse(readFileSync(new URL('../web/assets/liu-shan.json',import.meta.url)))

function scene(){
  const g=new Match(heroes.find(h=>h.id===114)),u=g.player,e=g.heroes[5]
  g.wave=Infinity;g.defend=g.bot=()=>{}
  Object.assign(u,{x:50,y:50,level:15,ranks:[6,6,3],bonus:{attack:100,health:250},atk:380})
  Object.assign(e,{x:53,y:50,hp:14000,max:14000})
  const frames=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,e,frames}
}

test('Overcharge speed falls over three seconds and the slam hits on tick fifteen',()=>{
  const {g,u,e,frames}=scene()
  assert.equal(g.cooldown(u,0),7)
  g.cast(u,0)
  assert.equal(u.shield,1340)
  assert.equal(u.slam,5.5)
  assert.equal(u.busy,0)
  assert.equal(mechSpeed(u,0),1)
  assert.equal(mechSpeed(u,1.5),.5)
  assert.equal(mechSpeed(u,3),0)
  frames(30)
  g.attack(u,e)
  assert.equal(u.action,'Spell1_atk')
  assert.equal(u.slam,0)
  frames(14)
  assert.equal(e.hp,e.max)
  frames(1)
  assert.ok(Math.abs(e.max-e.hp-(600+1.22*u.atk))<.001)
  assert.equal(e.launchedUntil,g.time+1)
  assert.equal(e.stun,e.launchedUntil)
  assert.equal(u.mechJump,null)
  const impact=g.fx.find(f=>f.mech&&f.kind==='hammer')
  assert.equal(impact.duration,slamDuration)
  const {rate,layers}=skills.ground
  assert.equal(rate,60)
  assert.equal((layers.cracks.frames.length-1)/rate,impact.duration)
  assert.equal(layers.cracks.frames.at(-1)[5],1)
  assert.ok(layers.cracks.frames[10][5]<layers.cracks.frames[0][5])
  assert.equal(layers.dome.frames.at(-1)[4],0)
})

test('Robo Smash uses a forward box, checks positions on impact and respects spell blocks',()=>{
  const {g,u,e,frames}=scene()
  const side=g.add(1,'minion',{x:51,y:54},2000,10,2)
  const inside=g.add(1,'minion',{x:53,y:51.4},2000,10,2)
  const rear=g.add(1,'minion',{x:49,y:50},2000,10,2)
  e.shroud=1
  g.cast(u,1,{x:1,y:0})
  frames(8)
  assert.equal(e.shroud,1)
  frames(1)
  assert.equal(e.shroud,0)
  assert.deepEqual(g.fx.filter(f=>f.target===e&&f.kind==='number').map(f=>f.text),['Immune'])
  assert.equal(e.stun,0)
  assert.equal(inside.max-inside.hp,1180)
  assert.equal(inside.stun,g.time+1)
  assert.equal(rear.hp,rear.max)
  assert.equal(side.hp,side.max)
})

test('Robo Smash rotates its 3 by 5 box around the cast point two units ahead',()=>{
  const {g,u,e}=scene()
  for(const face of [{x:1,y:0},{x:0,y:-1},{x:.6,y:.8}])for(const sign of [-1,1]){
    for(const [forward,side,hit] of [[4.5,1.5,true],[4.49,1.49,true],[4.51,0,false],[3,1.51,false],[-.49,0,true],[-.51,0,false]]){
      e.x=u.x+face.x*forward-face.y*sign*side
      e.y=u.y+face.y*forward+face.x*sign*side
      assert.equal(mechTargets(g,u,1,face).includes(e),hit)
    }
  }
})

test('Overcharge outlasts the speed boost and slams 1.5 units ahead, independent of target motion',()=>{
  const {g,u,e,frames}=scene()
  g.cast(u,0)
  frames(150)
  assert.equal(mechSpeed(u,g.time),0)
  g.attack(u,e)
  assert.equal(u.mechJump.x,51.5)
  const edge=g.add(1,'minion',{x:54.49,y:50},3000,0,1)
  e.x=54.51
  frames(15)
  assert.ok(edge.hp<edge.max)
  assert.equal(e.hp,e.max)
})

test('spin hits six times and slows once per second while Overcharge remains usable',()=>{
  const {g,u,e,frames}=scene()
  g.cast(u,2)
  const outside=g.add(1,'minion',{x:54.01,y:50},9000,0,1)
  frames(17)
  assert.equal(e.hp,e.max)
  frames(1)
  assert.equal(e.max-e.hp,870)
  assert.equal(e.mechRate,.3)
  assert.equal(e.mechSlow,g.time+.5)
  assert.ok(g.cast(u,0))
  frames(15)
  assert.equal(u.mechSpin.count,2)
  assert.ok(e.mechSlow<=g.time)
  frames(15)
  assert.ok(e.mechSlow>g.time)
  e.common='cleanse'
  assert.ok(g.useCommon(e))
  assert.equal(e.mechSlow,0)
  frames(45)
  assert.equal(e.max-e.hp,6*870)
  assert.equal(outside.hp,outside.max)
  assert.equal(u.mechSpin.count,6)
  frames(15)
  assert.equal(u.mechSpin,null)
  assert.equal(e.max-e.hp,6*870)
})

test('Robo Smash keeps both sweeps through contact and lets the wind finish after the hit',()=>{
  const {g,u,frames}=scene()
  const {rate,layers}=skills.claw
  g.cast(u,1,{x:1,y:0})
  frames(8)
  assert.ok(u.claw)
  frames(1)
  const hit=g.fx.find(f=>f.mech&&f.kind==='sector')
  assert.ok(Math.abs(hit.start-clawContact)<1e-6)
  const elapsed=clawContact-clawStart
  const contact=Math.floor(elapsed*rate)
  for(const layer of Object.values(layers)){
    assert.ok(layer.frames[contact][7]>0)
    assert.equal(layer.frames.at(-1)[7],0)
  }
  assert.equal(Math.round((elapsed+hit.duration)*rate),layers.wind.frames.length-1)
})

test('each spinning hit starts one full APK pulse, with no seventh hit during recovery',()=>{
  const {g,u,frames}=scene()
  const {rotor:{pulse}}=skills
  assert.equal(spinPulseDuration,(pulse.frames.length-1)/pulse.rate)
  assert.ok(pulse.glow.delay+pulse.glow.life<spinPulseDuration)
  const rings=()=>g.fx.filter(f=>f.kind==='ring'&&f.mech)
  g.cast(u,2)
  for(let i=1;i<=6;i++){
    frames(i===1?17:14)
    assert.equal(rings().length,0)
    frames(1)
    assert.equal(rings().length,1)
    assert.ok(Math.abs(rings()[0].start-(.6+(i-1)*.5))<1e-6)
    assert.equal(rings()[0].duration,spinPulseDuration)
  }
  frames(15)
  assert.equal(u.mechSpin,null)
  assert.equal(rings().length,0)
})

test('structure repairs scale with level and lethal damage still recovers parts',()=>{
  const {g,u,frames}=scene()
  const tower=g.defenses.find(v=>v.team&&v.tier===3)
  Object.assign(tower,{x:53,y:50,hp:1})
  u.hp-=900
  g.cast(u,1,{x:1,y:0})
  frames(14)
  assert.equal(tower.hp,0)
  assert.equal(repairAmount(u),672)
  assert.equal(u.hp,u.max-228)
})

test('death clears pending mech attacks, movement bonuses and spin',()=>{
  const {g,u,e,frames}=scene()
  g.cast(u,2);g.cast(u,0);g.cast(u,1)
  g.hurt(e,u,1e6)
  frames(90)
  assert.equal(e.hp,e.max)
  assert.ok(!u.overcharge&&!u.slam&&!u.claw&&!u.mechSpin)
})

test('mech aiming excludes protected towers and rechecks the box at contact',()=>{
  const {g,u,e,frames}=scene(),face={x:1,y:0}
  const outer=g.defenses.find(v=>v.team&&v.tier===3)
  const inner=g.defenses.find(v=>v.team&&v.lane===outer.lane&&v.tier===2)
  Object.assign(outer,{x:54,y:50})
  Object.assign(inner,{x:55,y:50})
  e.shroud=1
  assert.deepEqual(new Set(mechTargets(g,u,1,face)),new Set([outer,e]))
  assert.equal(e.shroud,1)
  g.cast(u,1,face)
  e.x=47
  frames(14)
  assert.equal(e.shroud,1)
  assert.ok(outer.stun>g.time)
  assert.equal(inner.hp,inner.max)
  assert.ok(mechTargets(g,u,2).includes(e))
  e.immune=g.time+1
  assert.ok(!mechTargets(g,u,2).includes(e))
})

test('a protected hero inside Robo Smash gets one block in the recap and none during aim',()=>{
  for(const [defense,reason] of [['immune','winds'],['shroud','shroud']]){
    const {g,u,e,frames}=scene()
    g.player=e
    if(defense==='immune')protectingWinds(g,e)
    else e.shroud=1
    assert.equal(mechTargets(g,u,1,{x:1,y:0}).includes(e),defense==='shroud')
    assert.ok(!g.protectionLog?.length)
    g.cast(u,1,{x:1,y:0})
    frames(10)
    assert.equal(e.hp,e.max)
    assert.equal(e.stun,0)
    assert.deepEqual(g.protectionLog.map(h=>[h.result,h.cause]),[[reason,u.hero.skills[1][0]]])
    assert.deepEqual(g.fx.filter(f=>f.target===e&&f.kind==='number').map(f=>f.text),['Immune'])
  }
})

test('Overcharge reports shield loss separately from speed, the slam window and the last spin pulse',()=>{
  const {g,u,e,frames}=scene()
  const status=key=>statusList(g).find(s=>s.key===key)
  assert.ok(g.cast(u,0))
  assert.deepEqual(status('overcharge').label,['Speed +100%','Shield 1340'])
  assert.ok(g.cast(u,2))
  assert.match(status('mechSpin').detail,/next pulse slows/)
  frames(18)
  g.hurt(e,u,1340,false,true)
  assert.equal(status('overcharge').label,'Speed +80%')
  assert.match(status('mechSpin').detail,/damage only/)
  frames(72)
  assert.equal(status('overcharge'),undefined)
  assert.equal(status('slam').end,5.5)
  frames(3)
  assert.match(status('mechSpin').detail,/All pulses sent/)
  frames(14)
  assert.equal(status('mechSpin').timer,'0.03s')
  frames(1)
  assert.equal(status('mechSpin'),undefined)
})

test('a slam and pulse landing together share one weapon hit across the visible group',()=>{
  const {g,u,e,frames}=scene(),second=g.heroes[6]
  u.weapons=new Set([1141])
  for(const v of [e,second])Object.assign(v,{x:52,y:50,hp:14000,max:14000})
  assert.ok(g.cast(u,2))
  frames(18)
  assert.ok(g.cast(u,0))
  g.attack(u,e)
  const roll=u.mechJump.roll
  const view=mechGuide(g,new Set())
  assert.equal(view.contacts.get(e).count,2)
  assert.equal(view.contacts.get(second).count,2)
  assert.equal(view.contacts.get(e).remaining,e.hp-1063.6-870-25)
  assert.ok(!roll.used)
  frames(15)
  assert.equal(roll.used,true)
  for(const v of [e,second])assert.equal(view.contacts.get(v).remaining,v.hp)
})

test('the spin guide follows six contacts and the slow ends exactly at the next pulse',()=>{
  // The first hit is on tick 25. Adding 0.5 directly leaves the slow
  // active on tick 40 because 25/30 + 0.5 rounds above 40/30.
  const {g,u,e,frames}=scene()
  frames(7)
  const guide=()=>mechSpinGuide(g,new Set())
  Object.assign(g.input,{preview:{x:1,y:0},shape:shape(u.hero,2)})
  const seed=g.seed,held=guide()
  assert.equal(held.plan.at,25/30)
  assert.equal(held.contacts.get(e).label,'30% slow · −870 HP')
  assert.equal(g.seed,seed)
  assert.ok(!u.mechSpin)
  g.input.preview=null
  assert.ok(g.cast(u,2))
  u.bonus.attack=1000
  for(let n=0;n<6;n++){
    const shown=guide(),hit=shown.contacts.get(e)
    assert.equal(shown.plan.at,(25+15*n)/30)
    assert.equal(hit.slow,n%2?0:.3)
    assert.equal(hit.remaining,e.hp-870)
    frames(n?14:17)
    assert.match(guide().hint,/Spin 0\.03s/)
    frames(1)
    assert.equal(e.hp,hit.remaining)
    if(n%2)assert.equal(e.mechSlow,g.time)
    else assert.equal(e.mechSlow,(40+15*n)/30)
  }
  assert.equal(u.mechSpin.count,6)
  assert.equal(guide(),undefined)
  frames(15)
  assert.equal(u.mechSpin,null)
})

test('spin checks physical immunity before Shroud and resolves both tied strikes',()=>{
  const {g,u,e,frames}=scene()
  const guide=()=>mechSpinGuide(g,new Set())
  Object.assign(e,{immune:1,shroud:2})
  assert.ok(g.cast(u,2))
  assert.equal(guide().contacts.get(e).label,'Pulse · Immune')
  assert.equal(e.shroud,2)
  frames(9)
  assert.ok(g.cast(u,1,{x:1,y:0}))
  assert.equal(guide().contacts.get(e).label,'Pulse · Immune')
  frames(9)
  assert.equal(e.shroud,2)
  assert.equal(guide().contacts.get(e).label,'Pulse · Shroud')
  frames(15)
  assert.equal(e.shroud,0)
  assert.equal(e.hp,e.max)
})

test('steering uses the last pre-impact position and Flash replaces the origin',()=>{
  const {g,u,e,frames}=scene()
  g.input.move={x:1,y:0}
  assert.ok(g.cast(u,2))
  const guide=()=>mechSpinGuide(g,new Set())
  const shown=guide()
  assert.ok(shown.plan.center.x>u.x)
  const landing=mechSpinGuide(g,new Set(),{x:45,y:50})
  assert.equal(landing.plan.slot,3)
  assert.ok(!landing.contacts.has(e))
  assert.equal(u.x,50)
  frames(17)
  assert.ok(Math.abs(u.x-shown.plan.center.x)<1e-8)
  assert.equal(u.y,shown.plan.center.y)
  assert.equal(guide().contacts.get(e).remaining,shown.contacts.get(e).remaining)
  frames(1)
  assert.equal(e.hp,shown.contacts.get(e).remaining)
})

test('Lead drops a visible runner leaving the circle and never traces hidden targets',()=>{
  const {g,u,e}=scene()
  assert.ok(g.cast(u,2))
  e.observed={x:e.x,y:e.y,dx:1,dy:0,speed:3,life:e.life,at:g.time}
  e.revealed=10
  g.settings.leadAim=true
  const miss=mechSpinGuide(g,new Set())
  assert.ok(!miss.contacts.has(e))
  assert.equal(miss.trails.find(h=>h.target===e).inside,false)
  const hidden=mechSpinGuide(g,new Set([e]))
  assert.ok(!hidden.trails.some(h=>h.target===e))
  g.settings.leadAim=false
  assert.ok(mechSpinGuide(g,new Set()).contacts.has(e))
  g.replay=true
  assert.equal(mechSpinGuide(g,new Set()),undefined)
})

test('a queued spin rechecks expiry and separates shield loss from slow immunity',()=>{
  const {g,u,e}=scene()
  u.silence=.3
  Object.assign(e,{shield:100,shieldUntil:2,indomitable:1})
  const guide=()=>mechSpinGuide(g,new Set())
  g.input.bufferedSkill={i:2,life:u.life,until:.5}
  const shown=guide()
  assert.equal(shown.plan.at,.9)
  assert.equal(shown.contacts.get(e).label,'Pulse · −770 HP')
  assert.equal(shown.contacts.get(e).absorbed,100)
  assert.equal(e.shield,100)
  g.input.bufferedSkill.until=.2
  assert.equal(guide(),undefined)
  g.input.bufferedSkill.until=.5
  g.input.bufferedSkill.life++
  assert.equal(guide(),undefined)
})

test('Robo Smash tracks the last walk before contact and keeps cast damage',()=>{
  const {g,u,e,frames}=scene()
  const face={x:1,y:0}
  e.x=55
  Object.assign(g.input,{shape:shape(u.hero,1),preview:face,move:face})
  const guide=()=>mechGuide(g,new Set())
  const held=guide()
  assert.equal(held.hint,'Smash 0.3s')
  assert.equal(held.plan.slot,1)
  assert.equal(held.contacts.get(e).remaining,e.max-1180)
  assert.equal(u.x,50)
  g.input.preview=null
  assert.ok(g.cast(u,1,face))
  u.atk+=100
  const shown=guide()
  const [box]=castAreas(g,undefined,null,null,null,null,shown.plan)
  assert.equal(box.point.x,shown.plan.center.x+2)
  assert.equal(box.depth,2.5)
  assert.equal(box.radius,1.5)
  assert.equal(shown.contacts.get(e).label,'Stun 1s · −1180 HP')
  frames(8)
  assert.ok(Math.abs(u.x-shown.plan.center.x)<1e-8)
  assert.equal(guide().hint,'Smash 0.03s')
  frames(1)
  assert.equal(e.hp,shown.contacts.get(e).remaining)
  assert.equal(e.stun,g.time+1)
  assert.equal(guide(),undefined)
})

test('Smash turns at the Flash landing without rotating the live claw',()=>{
  const {g,u,e}=scene()
  const face={x:1,y:0},flash={x:50,y:54,face:{x:0,y:1}}
  Object.assign(e,{x:51.5,y:58.5,boots:1422})
  g.cast(u,1,face)
  assert.ok(!mechGuide(g,new Set()).contacts.has(e))
  const shown=mechGuide(g,new Set(),flash)
  assert.equal(shown.plan.slot,3)
  assert.equal(shown.contacts.get(e).stun,.75)
  assert.match(shown.description,/Smash 0\.3s .*Stun 0\.75s/)
  const [box]=castAreas(g,undefined,null,null,null,null,shown.plan)
  assert.equal(box.angle,0)
  assert.equal(box.point.y,56)
  assert.equal(u.claw.face.x,1)
  e.x+=.001
  assert.ok(!mechGuide(g,new Set(),flash).contacts.has(e))
})

test('Smash forecasts a runner crossing the side and drops the trail in fog',()=>{
  const {g,u,e}=scene()
  g.cast(u,1,{x:1,y:0})
  e.y=51.2
  e.observed={x:e.x,y:e.y,dx:0,dy:1,speed:3,life:e.life,at:g.time}
  e.revealed=10
  g.settings.leadAim=true
  const shown=mechGuide(g,new Set())
  assert.equal(shown.trails.find(h=>h.target===e).inside,false)
  assert.ok(!shown.contacts.has(e))
  const hidden=mechGuide(g,new Set([e]))
  assert.ok(!hidden.trails.some(h=>h.target===e))
  assert.ok(!hidden.contacts.has(e))
  g.settings.leadAim=false
  assert.ok(mechGuide(g,new Set()).contacts.has(e))
  g.input.cancel=true
  assert.equal(mechGuide(g,new Set()),undefined)
})

test('Smash checks immunity, Shroud and the stun barrier in contact order',()=>{
  const {g,u,e,frames}=scene()
  Object.assign(e,{immune:.4,shroud:.4,iceArmor:true})
  g.cast(u,1,{x:1,y:0})
  const hit=()=>mechGuide(g,new Set()).contacts.get(e)
  assert.equal(hit().label,'Smash · Immune')
  e.immune=.3
  assert.equal(hit().label,'Smash · Shroud')
  assert.equal(e.shroud,.4)
  e.shroud=0
  e.indomitable=.4
  assert.equal(hit().stun,0)
  assert.equal(hit().remaining,e.max-1180)
  e.indomitable=0
  e.shield=300
  e.shieldUntil=1
  const shown=hit()
  assert.equal(shown.absorbed,0)
  assert.equal(shown.label,'Stun 0.9s · Shielded')
  assert.ok(!e.iceBarrier)
  frames(9)
  assert.equal(shown.remaining,e.hp)
  assert.ok(e.iceBarrier>0)
  assert.equal(e.shield,300)
})

test('a spinning claw spends the shield once and only counts pulses covering each visible hero',()=>{
  for(const start of [9,11,17]){
    const {g,u,e,frames}=scene()
    const edge=Object.assign(g.heroes[6],{x:54.25,y:50,hp:9000,max:9000})
    Object.assign(e,{shield:900,shieldUntil:10})
    assert.ok(g.cast(u,2))
    frames(start)
    const face={x:1,y:0}
    Object.assign(g.input,{shape:shape(u.hero,1),preview:face})
    const before=()=>[g.seed,g.time,e.shield,e.hp,e.stun,u.mechSpin.count,u.claw]
    const snapshot=before()
    const shown=mechGuide(g,new Set()),both=shown.contacts.get(e),single=shown.contacts.get(edge)
    assert.equal(both.label,'2 hits · Stun 1s · −1150 HP')
    assert.equal(both.absorbed,900)
    assert.equal(single.label,'Stun 1s · −1180 HP')
    assert.ok(!mechGuide(g,new Set([e])).contacts.has(e))
    assert.deepEqual(before(),snapshot)
    g.input.preview=null
    assert.ok(g.cast(u,1,face))
    assert.equal(mechGuide(g,new Set()).contacts.get(e).remaining,both.remaining)
    frames(9)
    assert.equal(e.hp,both.remaining)
    assert.equal(edge.hp,single.remaining)
    assert.equal(e.shield,0)
    assert.equal(u.mechSpin.count,1)
  }
})

test('a spin slow keeps a visible runner in the claw while an unstoppable runner escapes',()=>{
  for(const immune of [false,true]){
    const {g,u,e,frames}=scene()
    assert.ok(g.cast(u,2))
    frames(16)
    const move={x:0,y:1}
    g.settings.leadAim=true
    Object.assign(e,{y:50.73,revealed:5,indomitable:immune?2:0})
    e.observed={x:e.x,y:e.y,life:e.life,dx:0,dy:1,speed:g.walkSpeed(e,move),at:g.time}
    g.bot=(hero,dt)=>{if(hero===e)g.walk(e,move,dt)}
    assert.ok(g.cast(u,1,{x:1,y:0}))
    const shown=mechGuide(g,new Set()),path=shown.trails.find(r=>r.target===e)
    assert.equal(path.inside,!immune)
    assert.equal(shown.contacts.has(e),!immune)
    assert.ok(!e.mechSlow)
    frames(8)
    assert.ok(Math.abs(path.p.y-e.y)<1e-8)
    frames(1)
    assert.equal(e.hp,immune?e.max-870:shown.contacts.get(e).remaining)
    assert.equal(e.stun>g.time,!immune)
  }
})

test('the opening pulse spends Shroud before Smash and never slows through the block',()=>{
  for(const start of [9,10,15,17]){
    const {g,u,e,frames}=scene()
    Object.assign(e,{shroud:2,ranks:[1,1,1],atk:100})
    assert.ok(g.cast(u,2))
    frames(start)
    assert.ok(g.cast(u,1,{x:1,y:0}))
    const shown=mechGuide(g,new Set()).contacts.get(e)
    assert.equal(shown.remaining,start<15?e.max:e.max-530)
    assert.equal(shown.stun,start<15?0:1)
    assert.equal(shown.absorbed,0)
    assert.equal(e.shroud,2)
    frames(9)
    assert.equal(e.hp,shown.remaining)
    assert.equal(e.shroud,0)
    assert.equal(e.stun>g.time,!!shown.stun)
    assert.ok(!e.mechSlow)
  }
})

test('a queued Smash needs a live heading and includes both earlier and tied pulses',()=>{
  const {g,u,e}=scene()
  u.silence=.2
  const guide=()=>mechGuide(g,new Set())
  const q=g.input.bufferedSkill={i:1,life:u.life,until:.5}
  assert.equal(guide(),undefined)
  q.aim={x:1,y:0}
  assert.equal(guide().plan.at,.5)
  q.until=.1
  assert.equal(guide(),undefined)
  q.until=.5
  u.mechSpin={start:-.1,count:0,damage:870}
  assert.equal(guide().contacts.get(e).label,'2 hits · Stun 1s · −2050 HP')
  u.mechSpin.start=-.2
  assert.equal(guide().contacts.get(e).remaining,e.hp-2050)
})

function runner(){
  const fight=scene(),{g,e}=fight
  Object.assign(g.settings,{leadAim:true,groupAim:false,portraits:true,target:'weak'})
  e.revealed=10
  e.observed={x:e.x,y:e.y,at:g.time,life:e.life,dx:0,dy:1,speed:7}
  return fight
}

test('Robo Smash leads a crossing runner without losing a hit on a stop',()=>{
  for(const moving of [true,false]){
    const {g,u,e,frames}=runner()
    const next={x:e.x,y:e.y+8*7/30}
    const seed=g.seed
    const {v,target}=g.resolveCast(u,1)
    assert.equal(target,e)
    assert.ok(coversStrike(clawArea,u,v,e))
    assert.ok(coversStrike(clawArea,u,v,next))
    assert.equal(g.seed,seed)
    assert.ok(g.cast(u,1))
    assert.ok(mechGuide(g,new Set()).contacts.has(e))
    frames(8)
    if(moving)Object.assign(e,next)
    frames(1)
    assert.ok(e.hp<e.max)
  }
})

test('Robo Smash can use the last reachable corner on a lateral run',()=>{
  const {g,u,e}=runner()
  e.x=e.observed.x=54.5
  e.observed.speed=1.5*30/8
  const {v}=g.resolveCast(u,1)
  assert.ok(coversStrike(clawArea,u,v,e))
  assert.ok(coversStrike(clawArea,u,v,{x:e.x,y:e.y+1.5}))
  e.observed.speed=8
  assert.equal(g.resolveCast(u,1).v.y,0)
})

test('Robo Smash preserves direct gestures, and group turns respect locks and fog',()=>{
  const {g,u,e}=runner()
  const other=g.heroes[6]
  Object.assign(other,{x:53,y:52.7,hp:other.max,revealed:10})
  const resolve=(...args)=>g.resolveCast(u,1,...args).v
  const single=resolve()
  assert.ok(!coversStrike(clawArea,u,single,other))
  g.settings.groupAim=true
  const group=resolve()
  assert.ok(coversStrike(clawArea,u,group,other))
  assert.ok(coversStrike(clawArea,u,group,e))
  assert.ok(coversStrike(clawArea,u,group,{x:53,y:50+8*7/30}))
  other.revealed=0
  other.hiddenUntil=10
  assert.equal(resolve().y,single.y)
  other.hiddenUntil=0
  other.revealed=10
  assert.ok(g.lockHero(e))
  assert.equal(resolve().y,single.y)
  assert.equal(resolve(null,e).y,0)
  assert.equal(resolve({x:0,y:-1}).y,-1)
  g.settings.leadAim=false
  assert.equal(resolve().y,0)
  g.settings.leadAim=true
  e.observed.at=-1
  assert.equal(resolve().y,0)
})

test('a queued Smash includes the release tick walk when choosing its heading',()=>{
  const {g,u,e,frames}=runner()
  e.observed=null
  g.input.move={x:0,y:1}
  u.silence=.2
  assert.ok(requestSkill(g,1))
  assert.ok(g.input.bufferedSkill)
  frames(6)
  const {face}=u.claw
  assert.ok(face.y<0)
  frames(8)
  assert.ok(Math.abs((e.x-u.x)*face.y-(e.y-u.y)*face.x)<1e-7)
  frames(1)
  assert.ok(e.hp<e.max)
})

test('Smash and the next spin pulse follow Nimbus into and out of reach with either lead setting',()=>{
  for(const lead of [false,true])for(const [slot,x,y,inside] of [[1,52,48,false],[1,45,54,true],[2,40,60,true],[2,51,48,false]]){
    const {g,u,e,frames}=scene()
    g.settings.leadAim=lead
    u.y=48
    Object.assign(e,{x,y,recall:6,revealed:10})
    lateFlight(e,g.time,slot===1?7:16)
    const face={x:1,y:0}
    Object.assign(g.input,{shape:shape(u.hero,slot),preview:face})
    const view=mechGuide(g,new Set())
    assert.equal(view.contacts.has(e),inside)
    assert.equal(view.trails[0].inside,inside)
    assert.equal(mechGuide(g,new Set([e])).trails.length,0)
    g.input.preview=null
    assert.ok(g.cast(u,slot,face))
    const live=mechGuide(g,new Set())
    assert.equal(live.contacts.has(e),inside)
    frames(slot===1?8:17)
    const p=view.trails[0].p
    assert.ok(Math.hypot(e.x-p.x,e.y-p.y)<1e-7)
    frames(1)
    assert.equal(e.hp,view.contacts.get(e)?.remaining??e.max)
    assert.equal(!!e.nimbus,!inside)
  }
})

test('Robo Smash leads a locked Nimbus crossing without changing a direct drag',()=>{
  for(const manual of [true,false]){
    const {g,u,e,frames}=runner()
    Object.assign(e,{x:48,y:52,recall:6})
    assert.ok(rideNimbus(e,g.time-.55))
    assert.ok(g.lockHero(e))
    assert.ok(g.cast(u,1,manual?{x:-1,y:0}:undefined))
    const hit=mechGuide(g,new Set()).contacts.get(e)
    assert.equal(!!hit,!manual)
    frames(9)
    assert.equal(e.hp,hit?.remaining??e.max)
  }
})

test('a short step moves Robo Smash and the next spin pulse without projecting a held run',()=>{
  for(const slot of [1,2])for(const gap of [.05,.25]){
    const {g,u,e,frames}=scene()
    e.x=u.x+(slot===1?clawArea.hi:spinRadius)+gap
    const face={x:1,y:0}
    Object.assign(g.input,{shape:shape(u.hero,slot),preview:face,flick:face})
    const plan=mechGuide(g,new Set())
    assert.equal(plan.contacts.has(e),gap===.05)
    g.input.preview=null
    assert.ok(g.cast(u,slot,face))
    assert.deepEqual(mechGuide(g,new Set()).plan.center,plan.plan.center)
    g.input.flick=undefined
    g.input.move=face
    frames(1)
    g.input.move={x:0,y:0}
    assert.equal(u.x,plan.plan.center.x)
    frames(Math.round(plan.plan.at*30)-1)
    assert.equal(e.hp,plan.contacts.get(e)?.remaining??e.max)
  }
})

function tempestCrossing(slot,inward,leadAim){
  const fight=scene(),{g,u,e}=fight
  g.time=30
  Object.assign(u,{x:46,y:44,level:4,nextShop:99})
  Object.assign(g.settings,{leadAim,groupAim:false,portraits:true,autoAttack:false,target:'weak'})
  const y=slot===1?inward?3:0:inward?5.5:2
  Object.assign(e,g.makeHero(heroes.find(h=>h.id===193),1,0),
    {x:49,y:44+y,ranks:[1,1,1],hp:5000,max:5000,nextShop:99,revealed:99})
  assert.ok(g.cast(e,1,{x:0,y:inward?-1:1}))
  const guide=(hidden=new Set())=>mechGuide(g,hidden)
  const hold=(aim,portrait)=>{
    const {v,target}=g.resolveCast(u,slot,aim,portrait)
    Object.assign(g.input,{preview:v,shape:shape(u.hero,slot),castTarget:target})
    return guide()
  }
  return {...fight,guide,hold}
}

test('Robo Smash and Spin sample a visible Tempest after its contact-tick dash step',()=>{
  for(const slot of [1,2])for(const lead of [false,true])for(const inward of [false,true]){
    const {g,u,e,guide,hold,frames}=tempestCrossing(slot,inward,lead)
    const east={x:1,y:0}
    const before=[e.x,e.y,e.hp,g.seed]
    const shown=hold(east)
    assert.equal(shown.contacts.has(e),inward)
    assert.equal(shown.trails[0].inside,inward)
    assert.equal(guide(new Set([e])).trails.length,0)
    assert.deepEqual([e.x,e.y,e.hp,g.seed],before)
    g.input.preview=null
    assert.ok(g.cast(u,slot,east))
    const n=slot===1?9:18
    frames(n-1)
    assert.equal(e.hp,e.max)
    assert.equal(guide().contacts.has(e),inward)
    frames(1)
    assert.equal(e.hp,shown.contacts.get(e)?.remaining??e.max)
    assert.ok(Math.abs(e.y-shown.trails[0].p.y)<1e-7)
  }
})

test('a queued Smash keeps the release bearing for portraits, leads visible taps and drops lost locks',()=>{
  for(const lead of [true,false])for(const mode of ['tap','lock','portrait','drag','lost']){
    const {g,u,e,hold,guide,frames}=tempestCrossing(1,false,lead)
    u.silence=30.2
    const raw=mode==='drag'?{x:1,y:0}:null
    const portrait=mode==='portrait'?e:null
    if(mode==='lock'||mode==='lost')assert.ok(g.lockHero(e))
    const view=hold(raw,portrait)
    assert.equal(view.contacts.has(e),lead&&!raw&&!portrait)
    g.input.preview=g.input.castTarget=g.input.shape=null
    assert.ok(requestSkill(g,1,raw,portrait))
    const q=g.input.bufferedSkill
    assert.ok(q)
    if(mode==='lost'){
      e.hiddenUntil=32
      e.revealed=0
      assert.equal(guide(new Set([e])),undefined)
      assert.equal(g.input.bufferedSkill,q)
      continue
    }
    frames(3)
    const queued=guide()
    assert.deepEqual([queued.plan.face.x,queued.plan.face.y],[view.plan.face.x,view.plan.face.y])
    assert.equal(queued.contacts.has(e),view.contacts.has(e))
    frames(3)
    assert.deepEqual([u.claw.face.x,u.claw.face.y],[view.plan.face.x,view.plan.face.y])
    frames(9)
    assert.equal(e.hp,view.contacts.get(e)?.remaining??e.max)
  }
})

test('Smash Lead acquires an incoming dash at contact only if the ordinary tap search is empty',()=>{
  for(const leadAim of [false,true])for(const soldier of [true,false]){
    const {g,u,e,frames}=scene()
    Object.assign(g.settings,{leadAim,groupAim:false,target:'weak',autoAttack:false})
    Object.assign(u,{x:46,y:44,face:{x:-1,y:0}})
    Object.assign(e,g.makeHero(heroes.find(h=>h.id===193),1,0),
      {x:49,y:48.5,ranks:[1,1,1],hp:5000,max:5000,revealed:99})
    const other=soldier?g.add(1,'minion',{x:43,y:44},5000,0,0):null
    assert.ok(g.cast(e,1,{x:0,y:-1}))
    const {target}=g.resolveCast(u,1)
    assert.equal(target,soldier?other:leadAim?e:null)
    assert.ok(g.cast(u,1))
    frames(9)
    assert.equal(e.hp<e.max,leadAim&&!soldier)
  }
})

function jumpingRival(age){
  const state=scene(),{g,u,e,frames}=state
  g.time=30
  Object.assign(u,{x:46,y:44,level:4,ranks:[1,1,1],nextShop:99})
  const moving=age>=18
  Object.assign(e,g.makeHero(heroes.find(h=>h.id===123),1,0),
    {x:moving?54:49,y:44,ranks:[1,1,1],hp:5000,max:5000,revealed:99,nextShop:99})
  assert.ok(g.cast(e,2,{x:-1,y:0,distance:moving?5:1}))
  frames(age)
  const east={x:1,y:0}
  const guide=(hidden=new Set())=>mechGuide(g,hidden)
  const hold=slot=>{
    Object.assign(g.input,{preview:east,shape:shape(u.hero,slot)})
    return guide()
  }
  return {...state,guide,hold,east}
}

test('Robo Smash and Spin miss on takeoff but connect on the exact landing tick',()=>{
  for(const slot of [1,2])for(const lead of [false,true])for(const frame of [18,44,45,46]){
    const ticks=slot===1?9:18
    const {g,u,e,guide,hold,east,frames}=jumpingRival(frame-ticks)
    g.settings.leadAim=lead
    const state=[u.y,e.x,e.hp,e.untargetableUntil,g.seed]
    const view=hold(slot),hit=view.contacts.get(e)
    assert.equal(!!hit,frame>=45)
    if(hit){
      assert.match(hit.label,/^Landing · /)
      assert.deepEqual(hit.landing,e.halberd.to)
    }else assert.equal(view.hint,'Lu Bu dodges')
    assert.ok(!guide(new Set([e])).description.includes('Lu Bu'))
    assert.deepEqual([u.y,e.x,e.hp,e.untargetableUntil,g.seed],state)
    g.input.preview=null
    assert.ok(g.cast(u,slot,east))
    frames(ticks-1)
    assert.equal(guide().contacts.has(e),!!hit)
    frames(1)
    assert.equal(e.hp,hit?.remaining??e.max)
    if(hit&&slot===1)assert.ok(e.stun>g.time)
  }
})

test('a launch stops a reserved Smash or Spin on release, but never erases a committed hit',()=>{
  for(const slot of [1,2])for(const mode of ['queue','tie','immune','committed']){
    const {g,u,e,east,guide,hold,frames}=jumpingRival(42)
    const wait=mode==='tie'?3:mode==='committed'?2:6
    u.silence=g.time+wait/30
    if(mode==='immune')u.indomitable=33
    g.input.move={x:0,y:1}
    const stopped=mode==='tie'||mode==='queue'
    const view=hold(slot)
    assert.equal(!!view.interrupted,stopped)
    assert.equal(guide(new Set([e])).interrupted,undefined)
    g.input.preview=null
    assert.ok(requestSkill(g,slot,east))
    const q=g.input.bufferedSkill
    assert.equal(guide().hint,view.hint)
    assert.equal(g.input.bufferedSkill,q)
    if(stopped)assert.match(view.hint,/^Lu Bu interrupts /)
    frames(wait+(slot===1?9:18))
    assert.equal(u.cd[slot]>g.time,!stopped)
    assert.equal(e.hp,view.contacts.get(e)?.remaining??e.max)
    if(mode==='committed')assert.ok(Math.abs(view.plan.center.y-u.y)<1e-7)
  }
})

test('a portrait or lock lost to takeoff cannot supply a queued bearing or consume the queue',()=>{
  for(const portrait of [false,true]){
    const {g,u,e,guide,frames}=jumpingRival(15)
    Object.assign(g.settings,{leadAim:true,portraits:true})
    u.silence=g.time+.2
    if(!portrait)assert.ok(g.lockHero(e))
    const picked=portrait?e:null
    assert.ok(g.resolveCast(u,1,null,picked).v)
    assert.ok(requestSkill(g,1,null,picked))
    const q=g.input.bufferedSkill
    assert.equal(guide(),undefined)
    assert.equal(g.input.bufferedSkill,q)
    frames(6)
    assert.equal(u.cd[1],0)
  }
})
