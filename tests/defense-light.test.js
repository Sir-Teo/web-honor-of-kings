import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {defenseLight} from '../web/structures.js'
import {readFileSync} from 'node:fs'
import {particleFrame} from '../web/particle-frame.js'
import {towerSparks,sparkFrame} from '../web/tower-hit.js'

test('defense charge follows the next release and cancels if the target leaves',()=>{
  const d={hp:1,x:0,y:0,range:10,next:2,focus:{hp:1,x:8,y:0}}
  assert.equal(defenseLight(d,1),0)
  assert.ok(defenseLight(d,1.95)>defenseLight(d,1.8))
  d.focus.x=11
  assert.equal(defenseLight(d,1.95),0)
  d.focus.x=8
  d.stun=2.2
  assert.equal(defenseLight(d,1.95),0)
  d.attackAt=2.3
  assert.equal(defenseLight(d,2.3),1)
  assert.equal(defenseLight(d,2.5),0)
  d.hp=0
  assert.equal(defenseLight(d,2.3),0)
})

for(const kind of ['tower','base'])test(kind+' flashes on contact only if a shot lands',()=>{
  for(const blocked of [true,false]){
    const g=new Match(heroes[0]),v=g.player,d=g.defenses.find(u=>u.kind===kind&&u.team===1)
    g.bot=g.defend=()=>{}
    Object.assign(v,{x:d.x-3,y:d.y,invulnerable:blocked?1:0})
    g.attack(d,v)
    if(kind==='tower'){
      assert.equal(defenseLight(d,.15),.5)
      assert.equal(defenseLight(d,.15,true),0)
      assert.equal(defenseLight(d,.3,true),1)
      assert.equal(defenseLight(d,.95),0)
    }else assert.equal(defenseLight(d,g.time),1)
    const hits=()=>g.fx.filter(f=>f.kind==='defenseImpact')
    g.tick(.05)
    assert.equal(hits().length,0)
    if(kind==='tower'){
      g.tick(.44)
      assert.equal(hits().length,0)
    }
    g.tick(.07)
    assert.equal(hits().length,blocked?0:1)
    if(!blocked){
      assert.equal(hits()[0].tower,kind==='tower')
      assert.equal(hits()[0].team,1)
      assert.equal(hits()[0].p.x,v.x)
      v.x-=1
      assert.notEqual(hits()[0].p.x,v.x)
    }
    g.tick(.21)
    assert.equal(hits().length,0)
  }
})

test('tower bursts sample all 16 tiles and the short second bolt overlaps the first',()=>{
  const {glow,lightning}=JSON.parse(readFileSync('web/assets/tower-hit.json'))
  const sparks=towerSparks(lightning)
  assert.deepEqual(sparks.map(p=>[p.delay,p.life]),[[0,.15],[.1,.1]])
  for(const p of sparks){
    for(let i=0;i<16;i++){
      const f=sparkFrame(p,p.delay+(i+.5)/16*p.life)
      assert.equal(f.tile,i)
      assert.equal(f.width,p.delay?.5:1.2)
    }
    assert.equal(sparkFrame(p,p.delay-.001),undefined)
    assert.equal(sparkFrame(p,p.delay+p.life),undefined)
  }
  assert.ok(particleFrame(glow,.02).width>2)
  assert.deepEqual(particleFrame(glow,.14).rgb,[255,216,113])
  assert.ok(particleFrame(glow,.14).alpha<.16)
  assert.equal(particleFrame(glow,.2),undefined)
})

test('a tower bolt that lands beyond team vision leaves no impact marker',()=>{
  const g=new Match(heroes[0]),v=g.heroes[5]
  const d=g.defenses.find(u=>u.kind==='tower'&&u.team===0)
  g.bot=g.defend=()=>{}
  Object.assign(v,{x:d.x+2,y:d.y})
  g.attack(d,v)
  Object.assign(v,{x:50,y:50,hiddenUntil:10})
  assert.ok(g.concealed(v,0))
  const shot=g.shots.at(-1)
  g.tick(.31)
  Object.assign(shot,{x:v.x,y:v.y})
  g.tick(.05)
  assert.ok(v.hp<v.max)
  assert.equal(g.fx.some(f=>f.kind==='defenseImpact'),false)
})
