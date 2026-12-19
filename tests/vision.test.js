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
test('blind skillshots can hit brush and scouting zones reveal later arrivals',()=>{
  const {g,p,e}=duel(152)
  Object.assign(p,{x:52,y:43})
  assert.equal(g.target(p,12).kind,'tower')
  assert.ok(g.cast(p,0,{x:-1,y:0}))
  assert.ok(e.hp<e.max)
  const second=g.heroes[6]
  Object.assign(second,{x:42,y:44})
  assert.equal(g.concealed(second,0),false)
  g.time=2.1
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
    g.tick(.4)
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
