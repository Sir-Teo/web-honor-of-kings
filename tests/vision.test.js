import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {brush,brushEdge,visibleDouble} from '../web/vision.js'

function duel(id=109){
  const g=new Match(heroes.find(h=>h.id===id)),[p,ally,,,,e]=g.heroes
  Object.assign(p,{x:46,y:46,ranks:[1,1,1]})
  Object.assign(e,{x:43,y:43})
  return {g,p,ally,e}
}
test('brush blocks targeted attacks until a living ally enters the same patch',()=>{
  const {g,p,ally,e}=duel()
  assert.ok(brush(e))
  assert.equal(brush(p),0)
  assert.equal(g.target(p,10),null)
  assert.equal(g.cast(p,1),false)
  assert.equal(g.concealed(e,e.team),false)
  Object.assign(ally,{x:41,y:45})
  assert.equal(g.target(p,10),e)
  ally.hp=0
  assert.equal(g.target(p,10),null)
})
test('an attack from brush reveals the attacker for one second',()=>{
  const {g,p,e}=duel()
  assert.equal(g.concealed(e,0),true)
  g.attack(e,p)
  assert.equal(g.target(p,10),e)
  g.time=1
  assert.equal(g.target(p,10),null)
})
function ambush(id=169){
  const {g,p,e}=duel(id)
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(p,{x:43,y:43})
  Object.assign(e,{x:49,y:43,hp:10000,max:10000})
  const step=n=>{for(let j=0;j<n;j++)g.tick(1/30)}
  assert.ok(g.concealed(p,e.team))
  return {g,p,e,step}
}
test('healing, preparing a volley and raising a shield preserve brush cover',()=>{
  for(const [id,i] of [[184,0],[184,2],[169,0],[114,0],[167,0],[118,1],[174,1]]){
    const {g,p,e,step}=ambush(id)
    assert.ok(g.cast(p,i),id)
    step(10)
    assert.ok(g.concealed(p,e.team),p.hero.name)
    assert.equal(g.target(e,10),null,p.hero.name)
  }
})
test('a delayed skill breaks cover on contact and the victim can lose sight before it expires',()=>{
  const {g,p,e,step}=ambush()
  assert.ok(g.cast(p,1,{x:1,y:0,distance:6}))
  step(22)
  assert.ok(g.concealed(p,1))
  step(1)
  assert.ok(e.hp<e.max)
  assert.equal(g.target(e,10),p)
  e.x=75
  assert.ok(g.concealed(p,1))
  e.x=49
  assert.equal(g.target(e,10),p)
  g.time=p.exposed
  assert.ok(g.concealed(p,1))
})
test('missing or striking a neutral camp does not grant either team a target',()=>{
  const {g,p,e,step}=ambush()
  assert.ok(g.cast(p,1,{x:1,y:0,distance:6}))
  e.y=51
  step(24)
  assert.equal(e.hp,e.max)
  assert.ok(g.concealed(p,1))
  const camp=g.add(2,'monster',{x:45,y:43},900,60,2)
  g.time=1
  g.attack(p,camp)
  assert.ok(g.shots.some(s=>s.v===camp))
  assert.ok(g.concealed(p,1))
})
test('a released arrow cannot expose the next life of its caster',()=>{
  const {g,p,e,step}=ambush()
  e.x=76
  assert.ok(g.cast(p,2,{x:1,y:0}))
  for(let i=0;i<24&&g.sunArrows[0]?.drawing;i++)step(1)
  assert.equal(g.sunArrows[0].drawing,false)
  p.life++
  step(54)
  assert.ok(e.hp<e.max)
  assert.ok(!(p.exposed>g.time))
})
test('Liu Shan claw and a hostile common spell expose the caster on contact only',()=>{
  const {g,p,e,step}=ambush(114)
  e.x=46
  assert.ok(g.cast(p,1,{x:1,y:0}))
  step(13)
  assert.ok(g.concealed(p,1))
  step(1)
  assert.ok(e.stun>g.time)
  assert.equal(g.concealed(p,1),false)
  g.time=2
  p.common='stun'
  assert.ok(g.concealed(p,1))
  assert.ok(g.useCommon(p))
  assert.equal(g.concealed(p,1),false)
})
test('blind skillshots can hit brush and scouting zones reveal later arrivals',()=>{
  const {g,p,e}=duel(152)
  Object.assign(p,{x:52,y:43})
  assert.equal(g.target(p,12).kind,'tower')
  assert.ok(g.cast(p,0,{x:-1,y:0}))
  g.bot=g.defend=()=>{}
  for(let i=0;i<9;i++)g.tick(1/30)
  assert.ok(e.hp<e.max)
  const second=g.heroes[6]
  Object.assign(second,{x:42,y:44})
  assert.equal(g.concealed(second,0),false)
  g.time=2.31
  assert.equal(g.concealed(e,0),true)
  assert.equal(g.concealed(second,0),true)
})
test('allied waves share distant vision without revealing invisible enemies',()=>{
  const {g,p,e}=duel()
  Object.assign(p,{x:10,y:90})
  Object.assign(e,{x:50,y:50})
  assert.ok(g.concealed(e,0))
  const m=g.add(0,'minion',{x:50,y:49},800,100,3)
  assert.equal(g.concealed(e,0),false)
  e.hiddenUntil=10
  assert.ok(g.concealed(e,0))
  e.hiddenUntil=0;m.hp=0
  assert.ok(g.concealed(e,0))
  Object.assign(e,{x:40,y:60,hiddenUntil:10})
  assert.equal(g.concealed(e,0),false)
})

function windup(id,range=2){
  const {g,p,e,ally}=duel(id)
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:50+range,y:50})
  return {g,p,e,ally}
}

test('losing sight during a targeted windup cancels the attack even if the target returns',()=>{
  for(const id of [166,109,537,117,167,193,129]){
    const {g,p,e}=windup(id,[167,193,129].includes(id)?5:2)
    if([167,193,129].includes(id))p.empowered=5
    if(id===117)p.hammer=5
    p.crimson=5
    g.lockHero(e)
    g.attack(p,e)
    assert.ok(g.shots.length||p.thunderWindup||p.tempestDash||p.dianMotion)
    const hp=e.hp
    e.hiddenUntil=1
    g.tick(.02)
    assert.equal(g.lockedTarget(),null)
    assert.equal(p.lastStrike,null)
    e.hiddenUntil=0
    g.tick(.5)
    assert.equal(e.hp,hp,p.hero.name)
    assert.ok(!e.burn&&!e.hammerSlow)
    assert.equal(g.shots.length,0)
    if([167,193,129].includes(id))assert.ok(p.x>50,p.hero.name+' completes the committed dash')
  }
})

test('entering unscouted brush cancels the windup while allied sight keeps it valid',()=>{
  for(const sight of ['none','ally','scout','released']){
    const {g,p,e,ally}=duel(109)
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    Object.assign(e,{x:44,y:46})
    assert.ok(!g.concealed(e,0))
    g.attack(p,e)
    const hp=e.hp
    if(sight==='released')g.tick(g.shots[0].launch.at)
    Object.assign(e,{x:43,y:43})
    if(sight==='ally')Object.assign(ally,{x:41,y:45})
    if(sight==='scout')g.scout(p,e,3,1)
    g.tick(.5)
    assert.equal(e.hp<hp,sight!=='none',sight)
  }
})

test('Consort Yu loses only the unreleased bolt when her target vanishes between hand motions',()=>{
  const {g,p,e}=windup(174,8)
  p.nextBolt=5
  g.attack(p,e)
  const hp=e.hp
  assert.equal(g.shots.length,2)
  g.tick(.06)
  assert.equal(g.shots.filter(s=>s.launch).length,1)
  e.hiddenUntil=1
  g.tick(.05)
  assert.equal(g.shots.length,1)
  assert.ok(!g.shots[0].dryad)
  g.tick(.4)
  assert.ok(e.hp<hp&&!e.dryadSlow)
})

test('Hou Yi retains the visible targets of a split volley',()=>{
  const {g,p,e}=windup(169,7)
  Object.assign(p,{multi:3,chastise:3,chastiseUntil:3})
  const second=Object.assign(g.heroes[6],{x:56,y:49})
  g.attack(p,e)
  assert.equal(g.shots.length,2)
  const hp=second.hp,primary=e.hp
  e.hiddenUntil=1
  g.tick(.5)
  assert.equal(e.hp,primary)
  assert.ok(second.hp<hp)
})

test('brush edge cue follows the terrain cells without changing concealment',()=>{
  const {g,p,e}=duel()
  Object.assign(e,{x:50,y:50})
  p.y=43
  for(const [x,inside,edge] of [[43,true,false],[44,true,true],[44.25,true,true],[44.5,false,false]]){
    p.x=x
    assert.equal(!!brush(p),inside)
    assert.equal(brushEdge(p),edge)
    assert.equal(g.concealed(p,1),inside)
  }
  assert.equal(brushEdge({x:-1,y:0}),false)
  assert.equal(brushEdge({x:100,y:100}),false)
})

test('enemy doubles use sight at the strike, independent of caster concealment',()=>{
  const {g,p,e}=duel()
  Object.assign(p,{x:10,y:90})
  e.double={x:50,y:50,start:0}
  const m=g.add(0,'minion',{x:50,y:49},800,100,3)
  e.hiddenUntil=10
  assert.ok(g.concealed(e,0))
  assert.ok(visibleDouble(g,e,0))
  m.hp=0
  e.revealed=1
  assert.ok(!g.concealed(e,0))
  assert.ok(!visibleDouble(g,e,0))
  assert.ok(visibleDouble(g,e,1))
  g.scout(p,e.double,2,.25)
  assert.ok(visibleDouble(g,e,0))
  g.time=.25
  assert.ok(!visibleDouble(g,e,0))
  m.hp=800
  assert.ok(visibleDouble(g,e,0))
  g.time=.5
  assert.ok(!visibleDouble(g,e,0))
  assert.ok(!visibleDouble(g,e,1))
})

test('doubles cannot appear before creation or after caster death',()=>{
  const {g,p}=duel()
  assert.ok(!visibleDouble(g,p,0))
  p.double={x:p.x,y:p.y,start:.1}
  assert.ok(!visibleDouble(g,p,0))
  g.time=.1
  assert.ok(visibleDouble(g,p,0))
  p.hp=0
  assert.ok(!visibleDouble(g,p,0))
})

test('the ordinary sight of heroes, waves and outer towers has distinct boundaries',()=>{
  const {g,p,e}=duel()
  const m=g.add(0,'minion',p,800,50,2)
  const tower=g.defenses.find(t=>!t.team&&t.tier===3&&t.lane===1)
  for(const [observer,r] of [[p,12.5],[m,8],[tower,10]]){
    g.units=[observer,e]
    Object.assign(observer,{x:35,y:50})
    Object.assign(e,{x:35+r,y:50})
    assert.equal(brush(e),0)
    assert.equal(g.concealed(e,0),false,observer.kind)
    e.x+=.01
    assert.equal(g.concealed(e,0),true,observer.kind)
  }
})

test('the outer edge of tower vision neither reveals stealth nor attracts fire',()=>{
  const {g,e}=duel()
  const t=g.defenses.find(d=>!d.team&&d.tier===3&&d.lane===1)
  g.units=[t,e]
  Object.assign(t,{x:40,y:50})
  Object.assign(e,{x:49.5,y:50})
  assert.equal(g.concealed(e,0),false)
  g.defend(t)
  assert.ok(!t.focus)
  e.hiddenUntil=2
  assert.equal(g.concealed(e,0),true)
  e.x=48.8
  assert.equal(g.concealed(e,0),false)
  g.defend(t)
  assert.ok(t.focus===e)
  t.hp=0
  assert.equal(g.concealed(e,0),true)
})
