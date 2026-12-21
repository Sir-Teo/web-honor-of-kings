import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {enhancedDamage,thunderFist} from '../web/devara.js'
import {rangedPoint} from '../web/ranged.js'

function setup(distance,{enhanced=false,legacy=false}={}){
  const g=new Match(heroes.find(h=>h.id===537),{arcana:{}}),u=g.player
  g.bot=g.defend=g.playerActions=()=>{}
  g.sample=()=>false
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,legacyUntil:legacy?10:0,thunderHit:enhanced?5:0})
  const add=(dx,dy=0)=>g.add(1,'minion',{x:50+dx,y:50+dy},10000,0,0)
  const v=add(distance)
  g.attack(u,v)
  return {g,u,v,add,at:u.thunderWindup.at}
}

test('Devara uses the close branch through the exact range threshold in both forms',()=>{
  for(const legacy of [true,false])for(const enhanced of [true,false]){
    const d=enhanced?4:3
    for(const extra of [0,.001]){
      const {u}=setup(d+extra,{enhanced,legacy})
      assert.equal(u.thunderWindup.melee,!extra)
      assert.equal(u.action,'Atk'+((extra?5:1)+(enhanced?3:0)))
    }
  }
})

test('punches hit each unit in the original direction once, even if the primary moves',()=>{
  for(const enhanced of [false,true]){
    const {g,v,add,at}=setup(2,{enhanced})
    const front=enhanced?6.5:3.5,width=enhanced?1.75:1.5
    const corner=add(front,width),behind=add(-.501),wide=add(1,-width-.001),far=add(front+.001)
    v.y++
    g.tick(at)
    assert.ok(v.hp<v.max)
    assert.equal(corner.max-corner.hp,v.max-v.hp)
    for(const e of [behind,wide,far])assert.equal(e.hp,e.max)
    const hp=corner.hp
    g.tick(.2)
    assert.equal(corner.hp,hp)
  }
})

test('stunning Devara stops the windup but cannot recall a released bolt',()=>{
  for(const released of [false,true]){
    const {g,u,v,at}=setup(6,{enhanced:true})
    g.tick(at+(released?.001:-.001))
    u.stun=2
    g.tick(.3)
    assert.equal(v.hp<v.max,released)
    assert.equal(u.thunderHit>g.time,!released)
    assert.equal(g.shots.length,0)
  }
})

test('lightning follows a moving target from the fixed hand, preserving flight speed',()=>{
  const {g,u,v,at}=setup(6)
  g.tick(at)
  const bolt=g.shots.find(s=>s.thunder)
  const start=rangedPoint(bolt)
  u.y-=3
  v.y+=8
  g.tick(.2)
  assert.ok(Math.abs(bolt.travel-5)<1e-8)
  const p=rangedPoint(bolt)
  assert.ok(Math.abs(p.x-(start.x+v.x)/2)<1e-8)
  assert.ok(Math.abs(p.y-(start.y+v.y)/2)<1e-8)
  g.tick(.199)
  assert.equal(v.hp,v.max)
  g.tick(.001)
  assert.ok(v.hp<v.max)
})

test('a bolt from a previous life deals damage without granting healing or Resolve',()=>{
  const {g,u,v,at}=setup(6,{legacy:true,enhanced:true})
  g.tick(at)
  u.life++
  u.hp=1000
  g.tick(.25)
  assert.ok(v.hp<v.max)
  assert.equal(u.hp,1000)
  assert.ok(!u.resolve)
})

test('the empowered wave advances separately from the homing bolt and widens only in Legacy',()=>{
  for(const legacy of [false,true])for(const split of [false,true]){
    const {g,u,v,add,at}=setup(6,{legacy,enhanced:true})
    const near=add(2,1.4),wide=add(2,2),late=add(8,2),tip=add(9,2.45),far=add(9.51)
    const hits=[]
    g.hurt=(_,e,damage,magic,crit,secondary,cause)=>{
      if(cause==='Wish of the Living')hits.push([e,damage])
    }
    g.tick(at+.065)
    const fist=g.fx.find(f=>f.waveForm!=null)
    assert.equal(thunderFist(fist,g.time),undefined)
    assert.equal(hits.length,0)
    if(split){
      g.tick(.002)
      assert.equal(hits.length,1)
      assert.equal(hits[0][0],near)
      const point=thunderFist(fist,g.time)
      assert.ok(Math.abs(point.x-(legacy?53.78:53.03))<1e-8)
      assert.equal(point.y,50)
      for(let i=0;i<6;i++)g.tick(1/30)
    }else g.tick(.21)
    const damage=e=>hits.filter(([victim])=>victim===e).map(([,value])=>value)
    const splash=[.75*enhancedDamage(u)]
    assert.deepEqual(damage(v),[enhancedDamage(u)])
    assert.deepEqual(damage(near),splash)
    assert.deepEqual(damage(wide),[])
    assert.deepEqual(damage(late),legacy?splash:[])
    assert.deepEqual(damage(tip),legacy?splash:[])
    assert.deepEqual(damage(far),[])
    assert.equal(g.thunderWaves.length,0)
  }
})
