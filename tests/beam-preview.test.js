import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {flamePreview} from '../web/flame-preview.js'
import {brillianceForecast} from '../web/shot-forecast.js'
import {requestSkill} from '../web/skill-buffer.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0,distance:6}
const tick=t=>Math.round(t*30)

function scene(){
  const g=new Match(hero(142),{leadAim:true},null,heroes,null,'Standard',null,hero(166))
  const [u,v]=g.heroes
  Object.assign(u,{x:49.5,y:50,face:east,ranks:[1,1,1]})
  Object.assign(v,{x:55.5,y:50,revealed:5,hp:10000,max:10000})
  g.bot=g.playerActions=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(g.input,{shape:shape(u.hero,2),preview:east})
  const step=n=>{while(n-->0)g.tick(1/30)}
  const view=(hidden=e=>g.concealed(e,u.team))=>flamePreview(g,null,hidden)
  const times=(hint=view())=>hint.plan.contacts.get(v)??[]
  const result=(hint=view())=>brillianceForecast(g,u,v,times(hint),hint.draw)
  const cast=()=>{
    g.input.preview=null
    assert.ok(requestSkill(g,2,east))
  }
  return {g,u,v,step,view,times,result,cast}
}

test('Blazing Brilliance counts only unspent pulses and keeps the power at release',()=>{
  const {g,u,step,view,times,result,cast}=scene()
  const held=result()
  assert.equal(held.count,12)
  assert.deepEqual(times().map(tick),[9,17,24,32,39,47,54,62,69,77,84,92])
  cast()
  u.magic=900
  u.ranks[2]=3
  assert.deepEqual(result(),held)
  step(9)
  assert.equal(result().count,11)
  assert.ok(Math.abs(g.practice.combo.total+result().hpLoss-held.hpLoss)<1e-6)
  step(82)
  assert.deepEqual(times().map(tick),[92])
  step(1)
  assert.ok(u.beam>g.time)
  assert.equal(view(),undefined)
  assert.equal(g.practice.combo.hits,held.count)
  assert.ok(Math.abs(g.practice.combo.total-held.hpLoss)<1e-6)
})

test('Held beam uses both ends and edges of the strip and skips hidden heroes',()=>{
  const {u,v,view,times}=scene()
  for(const [x,y,inside] of [[12.25,1,true],[12.251,0,false],[-.25,-1,true],[-.251,0,false],[6,1.001,false]]){
    Object.assign(v,{x:u.x+x,y:u.y+y})
    assert.equal(times(view(()=>false)).length,inside?12:0)
    assert.equal(times(view(()=>true)).length,0)
  }
})

test('Beam damage preview respects guards, timed immunity, shields and early defeat',()=>{
  const {v,result,g}=scene()
  g.practice.guard.add(v)
  assert.deepEqual(result(),{count:0,protection:'Immune'})
  g.practice.guard.delete(v)
  v.invulnerable=.4
  assert.equal(result().count,11)
  v.invulnerable=0
  v.shieldUntil=4
  v.shield=10000
  assert.equal(result().protection,'Shielded')
  v.shield=0
  v.hp=1
  assert.equal(result().lethal,true)
  assert.equal(result().count,1)
})

test('Steering keeps the current tick’s hit, turns subsequent pulses and clears on Stop',()=>{
  const {g,u,step,times,view,cast}=scene()
  cast()
  step(8)
  const face={...u.face}
  g.input.beamAim={x:0,y:1}
  assert.deepEqual(times().map(tick),[9])
  assert.deepEqual(u.face,face)
  assert.equal(g.practice.combo?.hits??0,0)
  step(10)
  assert.equal(g.practice.combo.hits,1)
  assert.equal(times().length,0)
  g.input.beamAim=east
  assert.ok(times().length>0)
  assert.ok(g.cast(u,2))
  assert.equal(view(),undefined)
})

test('A stun after the shield breaks interrupts only after the current pulse',()=>{
  const {g,u,step,cast,times,view}=scene()
  cast()
  step(8)
  u.shield=u.indomitable=0
  u.stun=g.time+.5
  assert.deepEqual(times().map(tick),[9])
  step(1)
  assert.equal(g.practice.combo.hits,1)
  assert.equal(view(),undefined)
  step(85)
  assert.equal(g.practice.combo.hits,1)
})

test('Canceled and invalid aim, replay and stale lives cannot display a beam forecast',()=>{
  const {u,g,view,cast}=scene()
  for(const key of ['cancel','castError']){
    g.input[key]=true
    assert.equal(view(),undefined)
    g.input[key]=false
  }
  u.ranks[2]=0
  assert.equal(view(),undefined)
  u.ranks[2]=1
  cast()
  g.replay=true
  assert.equal(view(),undefined)
  g.replay=false
  u.life++
  assert.equal(view(),undefined)
})

test('Visible runners crossing the beam match predicted impact ticks through a queued cast',()=>{
  for(const wait of [0,12]){
    const {g,u,v,view,times,step,cast,result}=scene()
    v.y=55
    g.practice.ai=true
    g.bot=(e,dt)=>{if(e===v)g.walk(v,{x:0,y:-1},dt)}
    step(6)
    u.silence=g.time+wait/30
    g.settings.leadAim=false
    assert.deepEqual(times(),[])
    g.settings.leadAim=true
    const hint=view(),predicted=times(hint).map(tick),actual=[]
    assert.equal(hint.plan.trails[0]?.inside,true)
    assert.ok(predicted.length>0&&predicted.length<12)
    const {hpLoss}=result(hint)
    const hurt=g.hurt.bind(g)
    g.hurt=(a,b,...args)=>{
      if(a===u&&b===v)actual.push(tick(g.time))
      return hurt(a,b,...args)
    }
    cast()
    if(wait)assert.ok(g.input.bufferedSkill)
    step(92+wait)
    assert.deepEqual(actual,predicted)
    assert.ok(Math.abs(g.practice.combo.total-hpLoss)<1e-6)
  }
})
