import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

const away={x:-1,y:0,distance:6}
function setup(id){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player,v=g.heroes[5]
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.sample=()=>false
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:u.range>4?56:52,y:50,hp:30000,max:30000})
  return {g,u,v}
}

test('a skill takes over an ordinary swing only before contact or release',()=>{
  for(const id of [166,142,110])for(const after of [false,true]){
    const {g,u,v}=setup(id)
    g.attack(u,v)
    const at=u.swingMotion.contact
    g.tick(at+(after ? .001 : -.001))
    const hit=v.hp<v.max
    assert.equal(hit,id===166&&after)
    assert.ok(g.cast(u,0,away))
    for(let n=0;n<20;n++)g.tick(1/30)
    assert.equal(v.hp<v.max,after,u.hero.name+' after='+after)
  }
})

test('rejected casts leave the basic attack and its interval intact',()=>{
  const {g,u,v}=setup(142)
  g.attack(u,v)
  const next=u.next
  u.mana=0
  assert.equal(g.cast(u,0,away),false)
  for(let n=0;n<20;n++)g.tick(1/30)
  assert.ok(v.hp<v.max)
  assert.equal(u.next,next)
})

test('a cast between Consort Yu’s two releases only cancels the second bolt',()=>{
  const {g,u,v}=setup(174)
  u.nextBolt=1
  g.attack(u,v)
  const primary=g.shots.find(s=>!s.dryad)
  g.tick(u.swingMotion.first+.001)
  assert.equal(primary.launch,null)
  assert.ok(g.shots.find(s=>s.dryad)?.launch)
  assert.ok(g.cast(u,1))
  assert.deepEqual(g.shots,[primary])
  for(let n=0;n<20;n++)g.tick(1/30)
  assert.ok(v.hp<v.max)
  assert.ok(!v.dryadStacks)
})

test('cancelled ordinary shots do not advance the next barrage or triple icicle',()=>{
  for(const id of [112,152]){
    const {g,u,v}=setup(id)
    g.attack(u,v)
    assert.equal(u.hits,1)
    assert.ok(g.cast(u,0,away))
    assert.equal(u.hits,0)
    assert.equal(g.shots.length,0)
  }
})

test('a cast leaves the windup of a different hero targeting the same enemy intact',()=>{
  const {g,u,v}=setup(142)
  const ally=g.heroes.find(h=>h.team===u.team&&h.hero.id===166)
  Object.assign(ally,{x:55,y:50})
  g.attack(ally,v)
  g.attack(u,v)
  assert.equal(g.shots.length,2)
  assert.ok(g.cast(u,0,away))
  assert.equal(g.shots.length,1)
  assert.equal(g.shots[0].u,ally)
  for(let n=0;n<6;n++)g.tick(1/30)
  assert.ok(v.hp<v.max)
})

test('charged icicles still fire when a spell takes over the pose',()=>{
  const {g,u,v}=setup(152)
  u.hits=2
  g.attack(u,v)
  assert.equal(g.shots.length,3)
  assert.ok(g.cast(u,0,away))
  assert.equal(g.shots.length,3)
  for(let n=0;n<17;n++)g.tick(1/30)
  assert.ok(v.hp<v.max)
  assert.equal(g.shots.length,0)
})
