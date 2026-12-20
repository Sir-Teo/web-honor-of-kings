import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {stacks} from '../web/hou-yi.js'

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
    assert.ok(Math.abs(p.next-g.time-.76/(1.1+.02*i))<1e-6)
    step(24)
    assert.equal(stacks(p,g.time),i+1)
  }
  const hp=e.hp
  g.attack(p,e)
  assert.equal(p.action,'Atk2')
  assert.equal(g.shots.length,1)
  assert.equal(g.shots[0].enhanced,true)
  step(10)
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
  step(25)
  Object.assign(p,{chastise:3,chastiseUntil:4,crimson:10})
  g.attack(p,e)
  assert.equal(g.shots.length,3)
  step(10)
  for(const m of [a,b]){
    assert.ok(Math.abs(2000-m.hp-(125+.8*p.atk)*.6)<1e-6)
    assert.ok(!m.burn)
  }
  assert.ok(e.burn)
  assert.equal(rear.hp,2000)
  assert.equal(p.multi,4)
})

test('Afterglow scouts immediately and applies delayed magic damage with a weaker rim',()=>{
  const {g,p,e,step,sounds}=duel()
  const edge=g.add(1,'minion',{x:27,y:53},2000,5,2)
  e.bonus={armor:600}
  g.cast(p,1,{...east,distance:7})
  assert.equal(g.scouts[0].x,27)
  step(10)
  assert.equal(e.hp,10000)
  step(4)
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
  step(10)
  assert.equal(g.sunArrows.length,1)
  assert.equal(m.hp,1000)
  guard.y=50
  step(7)
  assert.equal(g.sunArrows.length,0)
  assert.equal(guard.hp,3200)
  assert.deepEqual(g.fx.find(f=>f.solar==='sun').mapHit,{team:p.team,x:38,y:50})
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
  step(52)
  assert.equal(e.hp,10000)
  assert.equal(far.hp,3200)
  assert.ok(far.stun-g.time>3.4&&far.stun-g.time<=3.5)
})

test('tapping the ultimate aims at a visible hero instead of the nearest minion',()=>{
  const {g,p,e,step}=duel()
  g.add(1,'minion',{x:p.x,y:p.y+1},500,5,1)
  g.cast(p,2)
  assert.equal(g.sunArrows[0].dx,1)
  step(6)
  assert.equal(e.hp,9200)
})

test('a spell shield blocks the arrow and interrupts its flight',()=>{
  const {g,p,e,step}=duel()
  e.shroud=1
  g.cast(p,2,east)
  step(6)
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
  const warning=g.fx.find(f=>f.solar==='aim')
  assert.deepEqual(warning.p,{x:25,y:50})
  assert.equal(warning.duration,spec.delay)
  step(13)
  assert.deepEqual(targets.map(v=>v.max-v.hp),[480,240,240,0])
  assert.deepEqual(g.fx.find(f=>f.solar==='strike').p,warning.p)
})
