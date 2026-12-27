import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {stacks,phoenixPoint,sunRelease,sunSpeed,sunStun} from '../web/hou-yi.js'
import {lastHitDamage} from '../web/strikes.js'
import {skillDetails} from '../web/skill-details.js'
import {requestSkill} from '../web/skill-buffer.js'
import {targetMarker} from '../web/target-rings.js'
import {useActive} from '../web/active-items.js'

const east={x:1,y:0}
function duel(){
  const sounds=[]
  const g=new Match(heroes.find(h=>h.id===169),{},key=>sounds.push(key))
  const p=g.player,e=g.heroes[5]
  g.bot=()=>{};g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:20,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:27,y:50,hp:10000,max:10000})
  const step=n=>{for(let j=0;j<n;j++)g.tick(1/30)}
  return {g,p,e,step,sounds}
}
test('Chastising Shot stacks on impact, accelerates attacks and expires after three seconds',()=>{
  const {g,p,e,step,sounds}=duel()
  for(let i=0;i<3;i++){
    g.attack(p,e)
    assert.equal(stacks(p,g.time),i)
    assert.ok(Math.abs(p.next-g.time-.95/(1.1+.02*i))<1e-6)
    step(27)
    assert.equal(stacks(p,g.time),i+1)
  }
  const hp=e.hp
  g.attack(p,e)
  assert.equal(p.action,'Atk2')
  assert.equal(g.shots.length,1)
  assert.equal(g.shots[0].enhanced,true)
  step(13)
  assert.equal(e.hp,hp)
  step(1)
  assert.ok(Math.abs(hp-e.hp-1.2*p.atk)<1e-6)
  assert.equal(sounds.filter(k=>k==='169-hit').length,4)
  step(91)
  assert.equal(stacks(p,g.time),0)
})

test('Arrow Volley fans out only at max stacks, hits forward targets and applies Crimson once',()=>{
  const {g,p,e,step}=duel()
  const a=g.add(1,'minion',{x:24,y:48},2000,10,2)
  const b=g.add(1,'minion',{x:24,y:52},2000,10,2)
  const rear=g.add(1,'minion',{x:18,y:50},2000,10,2)
  g.cast(p,0)
  step(6)
  g.attack(p,e)
  assert.equal(g.shots.length,1)
  step(27)
  Object.assign(p,{chastise:3,chastiseUntil:4,crimson:10})
  g.attack(p,e)
  assert.equal(g.shots.length,3)
  step(16)
  for(const m of [a,b]){
    assert.ok(Math.abs(2000-m.hp-(125+.8*p.atk)*.6)<1e-6)
    assert.ok(!m.burn)
  }
  assert.ok(e.burn)
  assert.equal(rear.hp,2000)
  assert.equal(p.multi,4)
})

test('Afterglow releases after 250 ms and applies damage 500 ms later with a weaker rim',()=>{
  const {g,p,e,step,sounds}=duel()
  const edge=g.add(1,'minion',{x:27,y:53},2000,5,2)
  e.bonus={armor:600}
  g.cast(p,1,{...east,distance:7})
  assert.equal(g.canRecall(p),false)
  step(7)
  assert.equal(g.scouts.length,0)
  assert.equal(g.warnings.length,0)
  step(1)
  assert.equal(g.scouts[0].x,27)
  assert.equal(g.warnings[0].at,.75)
  assert.equal(g.warnings[0].radius,3)
  step(14)
  assert.equal(e.hp,10000)
  step(1)
  assert.equal(e.hp,9520)
  assert.equal(edge.hp,1760)
  assert.equal(e.sunRate,.25)
  assert.equal(edge.sunRate,.125)
  assert.ok(sounds.includes('169-afterglow'))
})

test('Burning Sun Arrow travels past minions, can be intercepted and splashes without a second stun',()=>{
  const {g,p,e,step,sounds}=duel()
  e.x=50
  const m=g.add(1,'minion',{x:25,y:50},1000,10,2)
  const guard=g.heroes[6]
  Object.assign(guard,{x:40,y:56,hp:4000,max:4000})
  const side=g.add(1,'minion',{x:40,y:53},2000,10,2)
  g.cast(p,2,east)
  step(9+31)
  assert.equal(g.sunArrows.length,1)
  assert.equal(m.hp,1000)
  guard.y=50
  step(1)
  assert.equal(g.sunArrows.length,0)
  assert.equal(guard.hp,3200)
  assert.deepEqual(g.fx.find(f=>f.solar==='sun').mapHit,{team:p.team,x:38.25,y:50})
  assert.ok(guard.stun-g.time>1.5)
  assert.equal(e.hp,10000)
  assert.equal(side.hp,1200)
  assert.equal(side.stun,0)
  assert.equal(side.sunRate,.3)
  assert.ok(sounds.includes('169-sun'))
})
test('a dodged ultimate continues across the map and reaches its stun cap',()=>{
  const {g,p,e,step}=duel()
  e.x=35
  const far=g.heroes[6]
  Object.assign(far,{x:84,y:50,hp:4000,max:4000})
  g.cast(p,2,east)
  step(4)
  e.y=55
  step(9+102)
  assert.equal(far.hp,4000)
  step(1)
  assert.equal(e.hp,10000)
  assert.equal(far.hp,3200)
  assert.ok(far.stun-g.time>3.4&&far.stun-g.time<=3.5+1e-8)
})

test('tapping the ultimate aims at a visible hero instead of the nearest minion',()=>{
  const {g,p,e,step}=duel()
  g.add(1,'minion',{x:p.x,y:p.y+1},500,5,1)
  g.cast(p,2)
  assert.equal(g.sunArrows[0].dx,1)
  step(9+10)
  assert.equal(e.hp,9200)
})

test('a spell shield blocks the arrow and interrupts its flight',()=>{
  const {g,p,e,step}=duel()
  e.shroud=1
  g.cast(p,2,east)
  step(9+10)
  assert.equal(e.hp,10000)
  assert.equal(e.stun,0)
  assert.ok(e.shield>0)
  assert.equal(g.sunArrows.length,0)
})

test('Afterglow preview boundaries match full damage, half damage and misses',()=>{
  const {g,p,step}=duel()
  const spec=shape(p.hero,1)
  const targets=[spec.inner,spec.inner+.001,spec.width,spec.width+.001].map(d=>
    g.add(1,'minion',{x:25,y:50+d},2000,0,1))
  g.cast(p,1,{...east,distance:5})
  assert.equal(spec.width,3)
  assert.equal(spec.inner,1.5)
  assert.equal(spec.delay,.75)
  step(8)
  const warning=g.fx.find(f=>f.solar==='aim')
  assert.deepEqual(warning.p,{x:25,y:50})
  assert.equal(warning.start,.25)
  assert.equal(warning.duration,.5)
  step(15)
  assert.deepEqual(targets.map(v=>v.max-v.hp),[480,240,240,0])
  assert.deepEqual(g.fx.find(f=>f.solar==='strike').p,warning.p)
})

test('Afterglow can be interrupted during the cast but persists once detached',()=>{
  for(const when of ['early','late']){
    const {g,p,e,step}=duel()
    assert.ok(g.cast(p,1,{...east,distance:7}))
    step(when==='early'?4:8)
    p.stun=1
    step(1)
    if(when==='early'){
      assert.equal(p.shotReady,0)
      assert.equal(p.busy,0)
    }else{
      p.life++
      p.x+=10
    }
    step(25)
    assert.equal(e.hp,when==='early'?10000:9520)
    assert.equal(g.scouts.length,when==='early'?0:1)
  }
})

test('Afterglow uses the cast timestamp across coarse and partial ticks',()=>{
  for(const increments of [[.249,.001,.499],[.375,.374],[.749]]){
    const {g,p,e}=duel()
    g.cast(p,1,{...east,distance:7})
    for(const dt of increments)g.tick(dt)
    assert.equal(g.warnings[0].at,.75)
    assert.equal(e.hp,10000)
    g.tick(.001)
    assert.equal(e.hp,9520)
  }
})

test('the draw holds the caster, accepts buffered skills, and releases along the selected bearing',()=>{
  const {g,p,e,step}=duel()
  assert.ok(g.cast(p,2,east))
  assert.equal(g.canRecall(p),false)
  assert.ok(requestSkill(g,0))
  g.input.move={x:0,y:1}
  step(8)
  const arrow=g.sunArrows[0]
  assert.equal(arrow.drawing,true)
  assert.equal(arrow.travel,0)
  assert.equal(p.y,50)
  assert.ok(!(p.multi>g.time))
  p.y+=1 // displacement during the draw
  step(1)
  assert.equal(arrow.drawing,false)
  assert.equal(arrow.travel,0)
  assert.equal(arrow.y,51)
  assert.equal(arrow.dx,1)
  assert.ok(p.multi>g.time)
  assert.equal(g.canRecall(p),true)
  assert.equal(e.hp,e.max)
  step(10)
  assert.ok(e.hp<e.max)
})

test('a stun, silence, death, or a new life before recoil cancels only the unreleased shot',()=>{
  for(const field of ['stun','silence','hp','life']){
    const {g,p,e,step}=duel()
    g.cast(p,2,east)
    step(5)
    p[field]=field==='hp'?0:2
    step(10)
    assert.equal(g.sunArrows.length,0)
    assert.equal(e.hp,e.max)
    assert.ok(p.cd[2]>g.time)
  }
  const {g,p,e,step}=duel()
  g.cast(p,2,east)
  step(9)
  g.hurt(e,p,1e6)
  assert.equal(p.hp,0)
  const before=e.taken // the kill also raises the enemy's level and max HP
  step(10)
  assert.equal(e.taken-before,800)
})

test('a partial simulation tick spends only its post-draw time in flight',()=>{
  const {g,p}=duel()
  g.cast(p,2,{x:0,y:-1})
  g.time=sunRelease-.01
  g.tick(.03)
  const s=g.sunArrows[0]
  assert.ok(Math.abs(s.travel-.02*sunSpeed)<1e-8)
  const start=phoenixPoint({...s,travel:0,y:50})
  assert.ok(Math.abs(start.x-20.35437)<1e-6)
  assert.ok(Math.abs(start.y-49.45951)<1e-6)
  assert.ok(Math.abs(start.height-1.66411)<1e-6)
  assert.deepEqual(phoenixPoint({...s,travel:4}),{x:s.x,y:s.y,height:1.8})
})

test('a point-blank hero can intercept at frame nine, never before the draw completes',()=>{
  const {g,p,e,step}=duel()
  e.x=p.x+1
  g.cast(p,2,east)
  step(8)
  assert.equal(e.hp,e.max)
  step(1)
  assert.equal(g.sunArrows.length,0)
  assert.equal(e.hp,e.max-800)
  assert.equal(e.stun,g.time+.75)
})

test('the Daybreak boost extends all three Volley targets for its five-second duration',()=>{
  for(const id of [1141,1156]){
    const {g,p,e,step}=duel()
    const a=g.add(1,'minion',{x:29,y:50},2000,1,1)
    const b=g.add(1,'minion',{x:29.5,y:50},2000,1,1)
    const c=g.add(1,'minion',{x:29.51,y:50},2000,1,1)
    Object.assign(p,{chastise:3,chastiseUntil:3,activeItem:id,face:{x:-1,y:0}})
    g.input.hover=e
    assert.ok(g.cast(p,0))
    step(6)
    assert.equal(targetMarker(g).volley,undefined)
    assert.ok(useActive(g,p))
    assert.equal(g.attackReach(p),9.5)
    assert.deepEqual(targetMarker(g).volley,[a,b])
    g.attack(p,e)
    assert.deepEqual(g.shots.map(s=>s.v),[e,a,b])
    p.daybreakUntil=g.time
    c.x=23
    assert.deepEqual(targetMarker(g).volley,[a,b])
    step(19)
    assert.ok(a.hp<2000&&b.hp<2000)
    assert.equal(c.hp,2000)
    assert.deepEqual(targetMarker(g).volley,[c])
  }
})

test('volley rings respect precision, fog, death, protected buildings and exclusive targets',()=>{
  const {g,p,e}=duel()
  const a=g.add(1,'minion',{x:22,y:50},2000,1,1)
  const b=g.add(1,'minion',{x:23,y:51},2000,1,1)
  const rear=g.add(1,'minion',{x:18,y:50},2000,1,1)
  const hidden=g.add(1,'minion',{x:21,y:50},2000,1,1)
  Object.assign(g.bases[1],{x:21,y:51})
  g.concealed=v=>v===hidden
  Object.assign(p,{chastise:3,chastiseUntil:3,multi:4})
  g.input.precision={target:rear}
  assert.equal(targetMarker(g,e).volley,undefined)
  g.input.precision={target:e}
  assert.deepEqual(targetMarker(g).volley,[a,b])
  g.input.precision=null
  g.input.hover=e
  g.input.aiming=true
  assert.equal(targetMarker(g).volley,undefined)
  g.input.aiming=false
  g.attack(p,e)
  assert.deepEqual(g.shots.map(s=>s.v),[e,a,b])
  a.life++
  assert.deepEqual(targetMarker(g).volley,[b])
  b.hp=0
  assert.equal(targetMarker(g).volley,undefined)
})

test('Arrow Volley rank previews give one attack total per target, before crit and defense',()=>{
  for(let rank=1;rank<=6;rank++){
    const {g,p,e}=duel()
    p.atk=175+30*(rank-1)
    p.ranks[0]=rank
    g.add(1,'minion',{x:24,y:52},2000,10,2)
    const details=skillDetails(p,0,0)
    const power=100+25*rank+.8*p.atk
    assert.ok(g.cast(p,0))
    assert.equal(details[0],p.multi+'s')
    Object.assign(p,{chastise:3,chastiseUntil:4})
    g.time=.25
    g.attack(p,e)
    assert.equal(g.shots.length,2)
    assert.equal(g.shots[0].damage,1.2*power)
    assert.equal(g.shots[1].damage,.6*power)
    assert.deepEqual(details.slice(1).map(parseFloat),[power,...g.shots.map(s=>s.damage)].map(Math.round))
  }
})

test('the three shafts share one release but independently advance critical charge',()=>{
  const {g,p,e,step,sounds}=duel()
  Object.assign(p,{atk:200,bonus:{crit:40},critCharge:25,chastise:3,chastiseUntil:.1,
    ripper:true,hp:1000,drain:.2})
  g.attack(p,e)
  assert.equal(p.critCharge,45)
  assert.equal(g.shots.length,1)
  assert.equal(g.shots[0].damage,320)
  // The passive expires before the arrow lands. Launch state still wins.
  p.bonus.crit=p.atk=0
  step(14)
  assert.equal(e.hp,9680)
  assert.equal(p.hp,1064)
  assert.equal(stacks(p,g.time),1)
  assert.ok(p.stormStrike>g.time)
  assert.equal(sounds.filter(key=>key==='169-hit').length,1)
  assert.equal(g.fx.filter(f=>f.kind==='bowHit').length,1)
  const numbers=g.fx.filter(f=>f.kind==='number'&&f.target===e)
  assert.deepEqual(numbers.map(f=>[f.key,f.amount]),[['physical',160],['physicalCrit',160]])
})

test('a lethal first arrow pays once and cannot earn Storm Strike from a later shaft',()=>{
  const {g,p,step}=duel()
  const m=g.add(1,'minion',{x:24,y:50},30,1,1)
  Object.assign(m,{lane:2,reward:{gold:42,xp:65}})
  Object.assign(p,{atk:200,bonus:{crit:40},critCharge:25,chastise:3,chastiseUntil:3,ripper:true})
  g.attack(p,m)
  step(14)
  assert.equal(m.hp,0)
  assert.equal(p.gold,363)
  assert.equal(g.fx.filter(f=>f.lastHit).length,1)
  assert.ok(!(p.stormStrike>g.time))
})

test('three arrow previews preserve charge, cross half HP and exclude tower crits',()=>{
  const {g,p,step}=duel()
  const m=g.add(1,'minion',{x:24,y:50},1000,1,1)
  m.hp=550
  Object.assign(p,{atk:200,bonus:{crit:40},critCharge:25,chastise:3,chastiseUntil:3,weapons:new Set([1138])})
  const expected=80+1.3*(160+80)
  assert.equal(lastHitDamage(g,m),expected)
  assert.equal(p.critCharge,25)
  g.attack(p,m)
  step(12)
  assert.equal(550-m.hp,expected)
  const tower=g.defenses.find(d=>d.team===1&&d.kind==='tower'&&d.tier===3)
  Object.assign(tower,{x:26,y:50})
  Object.assign(p,{next:0,busy:0,critCharge:80,multi:3})
  g.attack(p,m)
  const side=g.shots.find(s=>s.v===tower)
  assert.equal(side.damage,.6*(125+.8*200))
  assert.equal(side.critical,false)
})

test('phoenix flight advances 17.5 units per second through seven timed contact bands',()=>{
  const {g,p,e,step}=duel()
  e.y=60
  g.cast(p,2,east)
  step(9+30)
  assert.ok(Math.abs(g.sunArrows[0].travel-17.5)<1e-8)
  assert.equal(sunStun(0),.75)
  for(let i=1;i<=6;i++){
    const at=17.5*i/4
    assert.ok(sunStun(at)>sunStun(at-.001))
    assert.equal(sunStun(at),sunStun(at+4))
  }
  assert.equal(sunStun(26.25),3.5)
  assert.equal(sunStun(110),3.5)
})

function volleyScene(){
  const scene=duel(),{g,p,e}=scene
  const a=g.heroes[6],b=g.heroes[7]
  Object.assign(a,{x:22,y:50,revealed:5})
  Object.assign(b,{x:24,y:50,revealed:5})
  Object.assign(p,{chastise:3,chastiseUntil:3,multi:4})
  g.input.hover=e
  return {...scene,a,b}
}

test('Volley checks stack, skill and range deadlines on the first playable attack tick',()=>{
  const {g,p,e,a,b}=volleyScene()
  p.next=.19
  for(const key of ['chastiseUntil','multi']){
    p[key]=.2
    assert.equal(targetMarker(g).volley,undefined)
    p[key]=.201
    assert.deepEqual(targetMarker(g).volley,[a,b])
  }
  p.daybreakUntil=.2
  b.x=29
  assert.deepEqual(targetMarker(g).volley,[a])
  e.x=29
  const leaving=targetMarker(g)
  assert.equal(leaving.volley,undefined)
  assert.equal(leaving.bow.warning,'Leaving range')
  p.daybreakUntil=.201
  assert.deepEqual(targetMarker(g).volley,[a,b])
})

test('Arrow Volley can earn the third stack on the next attack tick but never a tick late',()=>{
  for(const [d,blocked,ready] of [[6.6,false,true],[6.61,false,false],[6.6,true,false]]){
    const {g,p,e,step}=volleyScene()
    e.x=p.x+d
    p.baseSpeed=200
    p.chastise=2
    if(blocked)e.immune=1
    g.attack(p,e)
    const shot=g.shots[0]
    assert.equal(shot.speed,18)
    assert.equal(shot.launch.at,2/30)
    g.input.precision={target:e}
    const charge=p.critCharge
    assert.equal(!!targetMarker(g).volley,ready)
    assert.equal(p.chastise,2)
    assert.equal(p.critCharge,charge)
    assert.ok(shot.launch)
    step(6)
    assert.ok(!shot.launch)
    const before=[shot.x,shot.y,shot.travel]
    g.input.precision=null
    g.reserveAttack(e,'basic',1/30)
    assert.equal(!!targetMarker(g).volley,ready)
    assert.deepEqual([shot.x,shot.y,shot.travel],before)
    step(4)
    assert.equal(p.attackAt,10/30)
    assert.equal(g.shots.filter(s=>s.u===p&&s.secondary).length,ready?2:0)
  }
})

test('a secondary arrow cannot refresh Chastising Shot before the next Volley',()=>{
  const {g,p,e,step}=volleyScene()
  p.baseSpeed=200
  p.chastiseUntil=.3
  e.immune=1
  g.attack(p,e)
  assert.equal(g.shots.filter(s=>s.secondary).length,2)
  g.input.precision={target:e}
  assert.equal(targetMarker(g).volley,undefined)
  step(10)
  assert.equal(stacks(p,g.time),0)
})

test('Volley projects the forward half-circle and ranks moving soldiers at windup',()=>{
  const {g,p,e,a,b}=volleyScene()
  const m=g.add(1,'minion',{x:25,y:50},2000,1,1)
  p.next=11/30
  Object.assign(a,{x:20.2,y:48})
  const track=(e,dx,dy)=>({x:e.x,y:e.y,life:e.life,at:g.time,dx,dy,speed:6})
  // This part of the lane is brush. Only a visible primary can lead a Volley.
  e.x=24
  assert.equal(targetMarker(g).volley,undefined)
  e.revealed=5
  e.observed=track(e,0,1)
  g.projectileTracks=new WeakMap([[m,track(m,-1,0)]])
  assert.deepEqual(targetMarker(g).volley,[a,b])
  g.settings.leadAim=true
  const preview=targetMarker(g)
  assert.deepEqual(preview.volley,[m,b])
  assert.ok(preview.bow.trails.some(t=>t.target===e&&Math.abs(t.p.y-52)<1e-6))
  assert.deepEqual(targetMarker(g,null,null,new Set([m])).volley,[b])
  assert.deepEqual([e.y,m.x],[50,25])
  e.y=52;m.x=23;g.time=p.next
  g.attack(p,e)
  assert.deepEqual(g.shots.slice(1).map(s=>s.v),preview.volley)
  m.x=15;b.x=32
  assert.deepEqual(targetMarker(g).volley,[m,b])
})

test('a lost Volley copy never reappears when vision returns before release',()=>{
  const {g,p,e,a,b,step}=volleyScene()
  g.attack(p,e)
  assert.deepEqual(targetMarker(g).volley,[a,b])
  const visible=g.concealed.bind(g)
  g.concealed=(unit,...args)=>unit===a||visible(unit,...args)
  step(1)
  g.concealed=visible
  assert.ok(!g.shots.some(s=>s.v===a))
  assert.deepEqual(targetMarker(g).volley,[b])
})
