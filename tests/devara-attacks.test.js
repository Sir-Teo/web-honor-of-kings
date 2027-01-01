import {test} from 'node:test'
import assert from 'node:assert/strict'
import {requestSkill} from '../web/skill-buffer.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {enhancedDamage,thunderFist} from '../web/devara.js'
import {skillForm} from '../web/skill-form.js'
import {swingPlan} from '../web/swing-preview.js'
import {laneContacts} from '../web/lane-impact.js'
import {rangedPoint} from '../web/ranged.js'

function setup(distance,{enhanced=false,legacy=false,legacyUntil=legacy?10:0}={}){
  const g=new Match(heroes.find(h=>h.id===537),{arcana:{}}),u=g.player
  g.bot=g.defend=g.playerActions=()=>{}
  g.sample=()=>false
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,legacyUntil,thunderHit:enhanced?5:0})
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

test('Legacy expiring during a ranged swing keeps the hand pose but switches to a traveling bolt',()=>{
  const {at}=setup(6,{legacy:true})
  for(const delta of [-.01,0,.01]){
    const {g,u,v,add}=setup(6,{legacyUntil:at+delta})
    const relay=add(6,2),direct=delta>0
    assert.equal(u.swingMotion.legacy,true)
    assert.equal(u.thunderWindup.legacy,direct)
    assert.equal(!!swingPlan(u,v,0),direct)
    assert.deepEqual(laneContacts(g,u,v,6).at,[Math.ceil((at+(direct?0:6/25))*30)])
    g.tick(at)
    assert.equal(g.shots.length,direct?0:1)
    assert.equal(v.hp<v.max,direct)
    assert.equal(relay.hp<relay.max,direct)
    if(!direct){
      g.tick(.25)
      assert.ok(v.hp<v.max)
      assert.equal(relay.hp,relay.max)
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

test('the two magic rows scale independently while wave physical damage snapshots at release',()=>{
  for(const level of [1,8,15]){
    const {g,u,add,at}=setup(7,{enhanced:true})
    const e=add(4)
    Object.assign(u,{level,magic:400})
    const power=u.thunderWindup.power
    g.tick(at)
    assert.equal(g.shots[0].bonus,85+85*(level-1)/14+140)
    u.magic=0
    u.atk=0
    const hits=[]
    g.hurt=(_,v,amount,magic,pure,secondary)=>{if(v===e)hits.push([amount,magic,secondary])}
    g.tick(.3)
    assert.deepEqual(hits,[[64+64*(level-1)/14+105,true,true],[power*.75,false,true]])
  }
})

test('Legacy includes the six-unit boundary and selects a fresh target for each link',()=>{
  for(const gap of [6,6.001]){
    const {g,u,add,at}=setup(5,{legacy:true})
    const first=add(5,gap),second=add(11,gap)
    const base=u.thunderWindup.power
    const hits=[]
    g.hurt=(a,e,power,magic,pure,secondary,cause)=>{
      if(cause==='Millennium Echo')hits.push([e===first?'first':e===second?'second':'other',power,magic,secondary])
    }
    g.tick(at)
    for(let i=0;i<20;i++)g.tick(1/30)
    assert.deepEqual(hits,gap>6?[]:[['first',base/2,false,true],['second',base/2,false,true]])
  }
})

test('Legacy selects each successive relay 66 ms after the previous contact',()=>{
  const {g,v,add,at}=setup(5,{legacy:true})
  const first=add(5,1),next=add(5,2),last=add(5,3)
  g.tick(at)
  const job=()=>g.queue.find(j=>j.fn.echo)
  assert.ok(v.hp<v.max&&first.hp<first.max)
  for(const target of [next,last]){
    assert.ok(Math.abs(job().at-g.time-.066)<1e-8)
    g.tick(1/30)
    assert.equal(target.hp,target.max)
    g.tick(1/30)
    assert.ok(target.hp<target.max)
  }
  assert.equal(job(),undefined)
})

test('one empowered wave heals on its first contact even if its locked target escapes',()=>{
  for(const loseLock of [true,false])for(const respawn of [true,false]){
    const {g,u,v,add,at}=setup(7,{enhanced:true})
    const near=add(2),far=add(6)
    u.hp=1000
    u.bonus={health:1000}
    g.tick(at)
    if(loseLock)v.life++
    if(respawn)u.life++
    assert.equal(u.hp,1000)
    g.tick(.07)
    assert.ok(near.hp<near.max&&far.hp===far.max)
    assert.equal(u.hp,respawn?1000:1087)
    g.tick(.3)
    assert.ok(far.hp<far.max)
    assert.equal(v.hp===v.max,loseLock)
    assert.equal(u.hp,respawn?1000:1087)
  }
})

test('Wish holds its last box after travel and grants a single heal for a late contact',()=>{
  for(const legacy of [false,true]){
    const {g,u,v,add,at}=setup(6,{legacy,enhanced:true})
    const edge=legacy?2.5:1.4,front=legacy?9.5:8.75,back=legacy?6:6.75
    const early=add(back,edge+.01),tip=add(front,edge+.01),late=add(front,edge+.01)
    const missed=add(back-.01,edge+.01),past=add(front+.01,edge+.01)
    u.hp=1000
    u.bonus={health:1000}
    g.tick(at)
    v.life++ // Drop the homing lock and any lightning that could follow it.
    g.tick(.31)
    const wave=g.thunderWaves[0],fist=g.fx.find(f=>f.waveForm!=null)
    assert.equal(wave.seen.size,1)
    assert.equal(thunderFist(fist,g.time).x,50+front)
    early.y=missed.y=past.y=50+edge
    g.tick(.1)
    assert.ok(early.hp<early.max)
    const hp=early.hp
    assert.equal(u.hp,1087)
    tip.y=50+edge
    g.tick(.155)
    assert.equal(thunderFist(fist,g.time).x,50+front)
    assert.equal(tip.hp,hp)
    assert.equal(early.hp,hp)
    assert.equal(u.hp,1087)
    late.y=50
    g.tick(.001)
    assert.equal(g.thunderWaves.length,0)
    for(const e of [late,missed,past])assert.equal(e.hp,e.max)
  }
})

test('the empowered wave advances separately from the homing bolt and widens only in Legacy',()=>{
  for(const legacy of [false,true])for(const split of [false,true]){
    const {g,u,v,add,at}=setup(6,{legacy,enhanced:true})
    const power=u.thunderWindup.power
    const near=add(2,1.4),wide=add(2,2),late=add(8,2),tip=add(9,2.45),far=add(9.51)
    const hits=[]
    g.hurt=(_,e,damage,magic,crit,secondary,cause)=>{
      if(cause==='Wish of the Living')hits.push([e,damage,magic,secondary])
    }
    g.tick(at+.065)
    const fist=g.fx.find(f=>f.waveForm!=null)
    assert.equal(thunderFist(fist,g.time),undefined)
    assert.equal(hits.length,0)
    if(split){
      g.tick(.002)
      assert.equal(hits.length,2)
      assert.equal(hits[0][0],near)
      const point=thunderFist(fist,g.time)
      assert.ok(Math.abs(point.x-(legacy?53.78:53.03))<1e-8)
      assert.equal(point.y,50)
      for(let i=0;i<6;i++)g.tick(1/30)
    }else g.tick(.21)
    const damage=e=>hits.filter(([victim])=>victim===e).map(([, ...values])=>values)
    const splash=[[64,true,true],[power*.75,false,true]]
    assert.deepEqual(damage(v),[[enhancedDamage(u),true,true]])
    assert.deepEqual(damage(near),splash)
    assert.deepEqual(damage(wide),[])
    assert.deepEqual(damage(late),legacy?splash:[])
    assert.deepEqual(damage(tip),legacy?splash:[])
    assert.deepEqual(damage(far),[])
    assert.equal(g.thunderWaves.length,1)
    assert.equal(fist.duration,legacy?1.316:1.366)
    g.tick(.31)
    assert.equal(g.thunderWaves.length,0)
    assert.deepEqual(damage(near),splash)
    assert.deepEqual(damage(tip),legacy?splash:[])
  }
})

test('both basic skills replace the normal combo with an empowered attack for exactly three seconds',()=>{
  for(const slot of [0,1])for(const delay of [2.999,3]){
    const g=new Match(heroes.find(h=>h.id===537)),u=g.player
    g.bot=g.defend=g.playerActions=()=>{}
    g.wave=Infinity
    // A nonzero cast tick exposes rounding across the three-second boundary.
    g.time=13/30
    Object.assign(u,{x:50,y:50,ranks:[1,1,1],thunderStep:2,thunderUntil:5})
    assert.ok(g.cast(u,slot,{x:1,y:0}))
    g.tick(delay)
    const v=g.add(1,'minion',{x:u.x+3.5,y:u.y},10000,0,0)
    g.attack(u,v)
    assert.equal(u.action,delay<3?'Atk4':'Atk5')
  }
})

test('Devara restarts the attack chain on the five-second expiry tick',()=>{
  const {g,u,v}=setup(3.5)
  g.tick(26/30)
  g.attack(u,v)
  assert.equal(u.action,'Atk6')
  g.tick(5)
  g.attack(u,v)
  assert.equal(u.action,'Atk5')
})

test('Echo drops immunity on landing and restores ordinary skills on Legacy expiry',()=>{
  for(const tick of [14,37]){
    const g=new Match(heroes.find(h=>h.id===537)),u=g.player
    g.bot=g.defend=g.playerActions=()=>{}
    g.wave=Infinity
    g.time=tick/30
    Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
    assert.ok(g.cast(u,2))
    g.tick(1.5)
    assert.equal(u.rising,g.time)
    assert.equal(u.indomitable,g.time)
    assert.ok(skillForm(u,0,g.time)?.legacy)
    g.tick(8)
    assert.equal(skillForm(u,0,g.time),undefined)
  }
})

test('Echo hits at seven units on landing, then finishes recovery before releasing buffered skills',()=>{
  const g=new Match(heroes.find(h=>h.id===537)),u=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:55,y:50})
  const edge=g.add(1,'minion',{x:57,y:50},10000,0,0)
  const outside=g.add(1,'minion',{x:57.01,y:50},10000,0,0)
  assert.ok(g.cast(u,2))
  g.tick(1.2)
  assert.equal(requestSkill(g,0,{x:1,y:0}),false)
  assert.ok(!g.input.bufferedSkill)
  g.tick(.29)
  assert.equal(edge.hp,edge.max)
  assert.ok(requestSkill(g,0,{x:1,y:0}))
  g.tick(.02)
  assert.equal(edge.max-edge.hp,200)
  assert.equal(outside.hp,outside.max)
  assert.equal(u.legacyUntil,9.5)
  g.tick(.28)
  assert.ok(g.input.bufferedSkill&&!u.lightningDash)
  g.tick(.01)
  assert.ok(!g.input.bufferedSkill&&u.lightningDash)
})
