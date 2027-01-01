import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {hymnSpeed,tuneTarget,earwormTarget} from '../web/cai-yan.js'

const east={x:1,y:0}
function setup(){
  const g=new Match(heroes.find(h=>h.id===184)),[p,a,b]=g.heroes
  g.wave=Infinity
  g.defend=()=>{}
  for(const u of [p,a,b])Object.assign(u,{x:40,y:50,ranks:[1,1,1]})
  a.hero=b.hero=heroes.find(h=>h.id===169)
  const enemy=x=>g.add(1,'minion',{x,y:50},3000,0,0)
  return {g,p,a,b,enemy}
}

test('Earworm can miss and a late interceptor starts a six-hit chain with two hits per unit',()=>{
  const {g,p,enemy}=setup()
  g.bot=()=>{}
  const m=enemy(50)
  g.cast(p,1,east)
  g.tick(.2)
  m.y+=4
  g.tick(.6)
  assert.equal(m.hp,3000)
  assert.equal(g.notes.length,0)
  m.y=50
  p.cd[1]=0;p.ranks[1]=6
  g.cast(p,1,east)
  g.tick(.2)
  g.tick(.1)
  assert.equal(m.hp,3000)
  const front=enemy(47),back=enemy(52),extra=enemy(56)
  g.tick(.24)
  assert.equal(front.hp,2460)
  assert.equal(front.stun,g.time+.75)
  assert.equal(g.notes[0].target,m)
  for(let i=0;i<9;i++)g.tick(.25)
  assert.equal(g.notes.length,0)
  for(const e of [m,back])assert.equal(e.hp,2325)
  for(const e of [front,extra])assert.equal(e.hp,2460)
})

test('Earworm uses its own repeat stun clock after a round trip, even at max rank',()=>{
  const {g,p,enemy}=setup()
  g.bot=()=>{}
  p.ranks[1]=6
  p.magic=200
  const first=enemy(44),second=enemy(47)
  assert.ok(g.cast(p,1,east))
  for(let i=0;i<65&&g.notes[0]?.contacts<3;i++)g.tick(1/30)
  assert.equal(g.notes[0]?.contacts,3)
  assert.equal(second.hp,3000-636)
  assert.equal(first.hp,3000-636-159)
  assert.ok(Math.abs(first.stun-g.time-.187)<1e-8)
})

test('Earworm ends on a blocked impact and cannot follow a target into another life',()=>{
  const {g,p,enemy}=setup()
  g.bot=()=>{}
  const m=enemy(47),next=enemy(52)
  m.shroud=1;m.ranks=[1,1,1]
  g.cast(p,1,east)
  g.tick(.2)
  g.tick(.34)
  assert.equal(m.hp,3000)
  assert.equal(g.notes.length,0)
  g.tick(.4)
  p.cd[1]=0
  g.cast(p,1,east)
  g.tick(.2)
  g.tick(.34)
  assert.equal(g.notes[0].target,next)
  next.life++
  g.tick(.25)
  assert.equal(next.hp,3000)
  assert.equal(g.notes.length,0)
})

test('Healing Hymn pulses six times, follows Cai Yan and ends on death',()=>{
  const {g,p,a,b}=setup()
  g.bot=()=>{}
  a.hp=b.hp=500;b.x=59
  g.cast(p,0)
  assert.equal(hymnSpeed(p,0),1.4)
  g.tick(.01)
  p.x=59
  for(let i=0;i<6;i++)g.tick(.5)
  assert.equal(a.hp,560)
  assert.equal(b.hp,800)
  assert.equal(hymnSpeed(p,g.time),1)
  p.cd[0]=0
  g.cast(p,0)
  g.hurt(g.heroes[5],p,1e6)
  g.tick(1)
  assert.equal(b.hp,800)
})

test('Passive speed scales to 70%, decays over two seconds and respects its cooldown',()=>{
  const {g,p,enemy}=setup()
  g.bot=()=>{}
  p.level=15
  const m=enemy(43)
  g.hurt(m,p,1500)
  assert.equal(hymnSpeed(p,0),1.7)
  g.tick(1)
  assert.equal(hymnSpeed(p,1),1.35)
  g.hurt(m,p,100)
  assert.equal(p.hymnReady,10)
  g.tick(1)
  assert.equal(p.hp,p.max-540)
  assert.equal(hymnSpeed(p,2),1)
})

test('Support AI conserves healing at full health and protects a wounded teammate without enemies',()=>{
  const {g,p,a}=setup()
  g.time=10
  g.bot(p,.01)
  assert.equal(p.cd[2],0)
  a.hp=100
  g.bot(p,.01)
  assert.equal(p.tuneEnd,15)
  g.bot=()=>{}
  g.tick(.05)
  assert.equal(p.recipient,a)
  assert.equal(a.ward,200)
})

test('Tune selects by health percentage and restarts the note at every pulse',()=>{
  const {g,p,a,b}=setup()
  g.bot=()=>{}
  Object.assign(a,{hp:600,max:4000})
  Object.assign(b,{hp:500,max:2000})
  g.time=.17
  assert.equal(tuneTarget(g,p),a)
  g.cast(p,2)
  g.tick(.03)
  assert.equal(p.recipient,a)
  assert.equal(p.tunePulse,g.time)
  a.x+=10
  assert.equal(tuneTarget(g,p),b)
  g.tick(.48)
  assert.equal(p.recipient,b)
  assert.equal(p.tunePulse,g.time)
  assert.equal(b.wardEnd,g.time+.5)
})

test('Earworm aiming omits concealed heroes without removing them from flight collision',()=>{
  const {g,p,enemy}=setup()
  g.bot=()=>{}
  const e=g.heroes[5],m=enemy(51)
  g.heroes[1].x=44
  Object.assign(e,{x:50,y:50,hiddenUntil:5})
  assert.equal(earwormTarget(g,p,east),m)
  g.cast(p,1,east)
  g.tick(.2)
  g.tick(.5)
  assert.ok(e.stun>g.time)
  assert.equal(g.notes[0].target,m)
})

test('Earworm carries partial ticks across each bounce',()=>{
  for(const steps of [1,25,50]){
    const {g,p,enemy}=setup()
    g.bot=()=>{}
    enemy(47);enemy(51);enemy(56)
    g.cast(p,1,east)
    g.tick(.2)
    for(let i=0;i<steps;i++)g.tick(2/steps)
    const n=g.notes[0]
    assert.equal(n.contacts,3)
    const impacts=g.fx.filter(f=>f.kind==='earworm')
    assert.ok(Math.abs(impacts.at(-1).start-(.2+6/18+2*4/6))<1e-7)
    assert.ok(Math.abs(n.remaining-(6/18+3*4/6-2))<1e-7)
  }
})

test('Hymn reaches four units and Tune reaches five, including their exact boundaries',()=>{
  const {g,p,a,b}=setup()
  g.bot=()=>{}
  Object.assign(a,{hp:500,x:44})
  Object.assign(b,{hp:100,x:45})
  const m=g.add(0,'minion',{x:44,y:50},1000,0,0)
  m.hp=500
  g.cast(p,0)
  g.tick(.01)
  assert.deepEqual([a.hp,b.hp,m.hp],[560,100,530])
  a.x+=.01;m.x+=.01
  g.tick(.5)
  assert.deepEqual([a.hp,b.hp,m.hp],[560,100,530])
  assert.equal(tuneTarget(g,p),b)
  b.x+=.01
  assert.equal(tuneTarget(g,p),a)
})

test('Cai Yan saves Hymn for a teammate inside its own healing radius',()=>{
  const {g,p,a}=setup()
  g.time=10
  Object.assign(a,{hp:a.max*.6,x:44.5})
  g.bot(p,.01)
  assert.equal(p.cd[0],0)
  a.x=43
  g.bot(p,.01)
  assert.ok(p.cd[0]>0)
})

test('Earworm sweeps the leading corners at eleven units and stops beyond the box',()=>{
  for(const [x,y,hit] of [[51,51.25,true],[51,48.75,true],[51.01,50,false],[50,51.26,false]]){
    const {g,p,enemy}=setup()
    g.bot=()=>{}
    const target=enemy(x)
    target.y=y
    assert.equal(earwormTarget(g,p,east),hit?target:undefined)
    g.cast(p,1,east)
    assert.equal(p.busy,.8)
    g.tick(.2+10/18-.001)
    assert.equal(target.hp,3000)
    g.tick(.001)
    assert.equal(target.hp<3000,hit)
    assert.equal(g.notes.length,0)
  }
})

test('Earworm chooses a target within six, then follows at six units per second',()=>{
  const {g,p,enemy}=setup()
  g.bot=()=>{}
  const first=enemy(47),next=enemy(53)
  g.cast(p,1,east)
  g.tick(.2+6/18)
  const n=g.notes[0]
  assert.equal(n.target,next)
  assert.equal(n.legTime,1)
  g.tick(.5)
  assert.equal(n.x,50)
  next.x=56
  g.tick(.5)
  assert.equal(n.x,53)
  assert.equal(next.hp,3000)
  g.tick(.5)
  assert.equal(next.hp,2730)
  assert.equal(first.hp,2730)
  assert.equal(g.notes.length,0)
})

test('Earworm respects the acquisition radius and expires on a long chase',()=>{
  for(const gap of [6,6.01]){
    const {g,p,enemy}=setup()
    g.bot=()=>{}
    enemy(47)
    const next=enemy(47+gap)
    g.cast(p,1,east)
    g.tick(.2+6/18+.05)
    assert.equal(g.notes.length,gap===6?1:0)
    next.x=80
    g.tick(4.89)
    assert.equal(g.notes.length,gap===6?1:0)
    g.tick(.02)
    assert.equal(g.notes.length,0)
    assert.equal(next.hp,3000)
  }
})
