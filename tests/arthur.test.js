import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {markedSpeed} from '../web/arthur.js'

function setup(){
  const g=new Match(heroes[0]),u=g.player,v=g.heroes[5]
  g.wave=Infinity;g.bot=()=>{};g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:56,y:50,hp:5000,max:5000,shield:0,hero:heroes[1]})
  return {g,u,v}
}
test('Holy Vanguard ticks every two seconds with extra health and slow modifiers',()=>{
  const {g,u}=setup()
  u.hp=1000;u.bonus={health:400}
  g.tick(1.9)
  assert.equal(u.hp,1000)
  g.tick(.1)
  assert.equal(u.hp,1110)
  u.slow=5;g.tick(2)
  assert.equal(u.hp,1330)
})
test('Valiant Charge primes a gap closer and one silence, then rewards follow-up hits',()=>{
  const {g,u,v}=setup()
  assert.ok(g.cast(u,0,{x:1,y:0}))
  assert.equal(u.x,50)
  assert.equal(g.attackTarget(),v)
  g.input.attack=true;g.tick(.2)
  assert.ok(dist(u,v)<1.3)
  g.input.attack=false;g.tick(.1)
  assert.equal(v.hp,5000)
  g.tick(.01)
  assert.equal(v.hp,4675)
  assert.equal(v.silence,g.time+1.25)
  const ally=g.heroes.find(a=>a!==u&&!a.team)
  Object.assign(ally,{x:v.x,y:v.y})
  assert.equal(markedSpeed(g,ally),1.1)
  g.tick(1)
  g.attack(u,v);g.tick(.11)
  assert.equal(v.hp,4675-u.atk-50)
  g.tick(4)
  assert.equal(markedSpeed(g,ally),1)
})
test('directional charge crosses empty ground while a tap only primes the strike',()=>{
  const {g,u,v}=setup()
  v.x=80
  g.cast(u,0)
  assert.equal(u.x,50)
  u.cd[0]=0
  g.cast(u,0,{x:1,y:0})
  assert.ok(u.x>50)
  const [dash]=g.fx.filter(f=>f.arthur==='rush')
  assert.deepEqual(dash.p,{x:50,y:50})
  assert.deepEqual(dash.end,{x:u.x,y:u.y})
})
test('orbit applies exactly five physical hits',()=>{
  const {g,u,v}=setup()
  u.x=54
  g.cast(u,1)
  for(let i=0;i<5;i++)g.tick(i?1:.01)
  assert.equal(v.hp,5000-5*(145+.8*u.atk))
  g.tick(1)
  assert.equal(v.hp,5000-5*(145+.8*u.atk))
})
test('Excalibur needs a visible hero, locks by aim and leaves its seal behind',()=>{
  const {g,u,v}=setup()
  v.x=70
  const m=g.add(1,'minion',{x:45,y:50},2000,0,1)
  assert.equal(g.cast(u,2),false)
  assert.equal(u.cd[2],0)
  v.x=52
  const other=g.heroes[6]
  Object.assign(other,{x:44,y:50,hp:5000,max:5000,shield:0,hero:heroes[1]})
  assert.ok(g.cast(u,2,{x:-1,y:0}))
  assert.equal(u.x,50)
  g.tick(6/30)
  assert.ok(u.x<49&&u.x>45.25)
  assert.equal(g.cast(u,1),false)
  assert.equal(g.useCommon(u,{x:-1,y:0}),false)
  g.tick(4/30)
  assert.equal(other.hp,5000)
  assert.ok(!g.fx.some(f=>f.arthur==='seal'))
  g.tick(1/30)
  assert.equal(other.hp,4200)
  assert.equal(v.hp,5000)
  assert.equal(m.stun,g.time+.5)
  assert.equal(other.launchedUntil,m.stun)
  assert.ok(dist(u,other)<1.3)
  u.x=70
  const seal=g.fx.find(f=>f.arthur==='seal')
  assert.deepEqual(seal.p,{x:44,y:50})
  assert.equal(seal.duration,5)
  for(let i=0;i<5;i++)g.tick(1)
  assert.ok(!g.fx.includes(seal))
  assert.equal(other.hp,4200-5*85)
  assert.equal(m.hp,2000-5*85)
})
test('Excalibur tracks its chosen hero through movement until the sword lands',()=>{
  const {g,u,v}=setup()
  assert.ok(g.cast(u,2))
  g.tick(.2)
  v.y+=2
  g.input.move={x:-1,y:0}
  g.tick(.1)
  assert.ok(u.x>53&&u.y>50)
  g.input.move={x:0,y:0}
  g.tick(2/30)
  assert.equal(v.hp,4200)
  assert.ok(Math.abs(dist(u,v)-1.25)<1e-6)
  assert.deepEqual(g.fx.find(f=>f.arthur==='seal').p,{x:56,y:52})
})
test('Excalibur never follows a concealed or replaced target and cannot finish after interruption',()=>{
  for(const reason of ['hidden','new life','stun','death']){
    const {g,u,v}=setup()
    g.cast(u,2)
    g.tick(.15)
    if(reason==='hidden')v.hiddenUntil=5
    if(reason==='new life')v.life++
    if(reason==='stun')u.stun=2
    if(reason==='death')g.hurt(v,u,10000)
    v.y+=4
    g.tick(.25)
    assert.ok(!u.excalibur)
    const seal=g.fx.find(f=>f.arthur==='seal')
    if(reason==='hidden'||reason==='new life')assert.deepEqual(seal.p,{x:56,y:50})
    else assert.ok(!seal)
    assert.equal(v.hp,v.max)
  }
})
test('Excalibur cannot lock onto a hidden hero until revealed',()=>{
  const {g,u,v}=setup()
  v.hiddenUntil=10
  assert.equal(g.cast(u,2),false)
  assert.equal(u.cd[2],0)
  v.revealed=2
  assert.ok(g.cast(u,2))
})
test('shields move with Arthur and stop hitting after he dies',()=>{
  const {g,u,v}=setup()
  g.cast(u,1)
  g.tick(.01)
  assert.equal(v.hp,5000)
  u.x=54
  g.tick(1)
  const after=v.hp
  assert.ok(after<5000)
  u.x=50
  g.tick(1)
  assert.equal(v.hp,after)
  u.x=54
  v.level=15 // Keep the fixed 5000 HP target from leveling on the kill.
  g.hurt(v,u,10000)
  g.tick(1)
  assert.equal(v.max-v.hp,5000-after)
})

test('Holy Vanguard recognizes item and hero slows once, even when a buff offsets the speed loss',()=>{
  for(const [timer,rate] of [
    ['cinderSlow','cinderRate'],['dianSlow','dianRate'],['brandSlow','brandPenalty'],
    ['hammerSlow','hammerRate'],['mechSlow','mechRate'],['daggerSlow',null],
    ['scarSlow','scarRate'],['maimSlow','maimRate'],['impactSlow','impactRate'],['freezeSlow','freezeRate']
  ]){
    const {g,u}=setup()
    Object.assign(u,{hp:1000,[timer]:2.1,valiantUntil:3})
    if(rate)u[rate]=.2
    g.tick(2)
    assert.equal(u.hp,1200,timer)
    assert.ok(g.walkSpeed(u)>u.speed,timer)
    assert.ok(g.walkSpeed(u)<u.speed*1.3,timer)
    g.tick(2)
    assert.equal(u.hp,1300,timer)
  }
})

test('overlapping control grants one extra heal and Purify clears the bonus before a tick',()=>{
  const {g,u}=setup()
  Object.assign(u,{hp:1000,common:'cleanse',stun:6,cinderSlow:8,cinderRate:.4,brandSlow:5,brandPenalty:.3})
  g.tick(2)
  assert.equal(u.hp,1200)
  assert.ok(g.useCommon(u))
  assert.equal(g.walkSpeed(u),u.speed)
  g.tick(2)
  assert.equal(u.hp,1300)
})

test('a rapid revival clears movement penalties before Holy Vanguard can sample a new life',()=>{
  const {g,u,v}=setup()
  Object.assign(u,{slow:4,chill:4,chillStacks:2})
  g.hurt(v,u,1e6,false,true)
  g.respawn(u)
  Object.assign(u,{x:50,y:50,hp:1000})
  g.tick(2)
  assert.equal(u.hp,1100)
  assert.equal(u.slow,0)
  assert.equal(u.chill,0)
})
