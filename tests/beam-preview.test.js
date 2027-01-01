import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {flamePreview} from '../web/flame-preview.js'
import {brillianceForecast} from '../web/shot-forecast.js'
import {requestSkill} from '../web/skill-buffer.js'
import {incomingHits} from '../web/team-aid.js'
import {beamContacts} from '../web/beam-forecast.js'
import {placeTargets} from '../web/practice.js'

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

test('Lead on tap covers the first pulse for both a runner and a sudden stop',()=>{
  for(const stop of [false,true]){
    const {g,u,v,step,times}=scene()
    g.settings.portraits=true
    g.practice.ai=true
    g.bot=(e,dt)=>{if(e===v)g.walk(v,{x:0,y:-1},dt)}
    step(6)
    g.settings.leadAim=false
    const direct=g.resolveCast(u,2).v
    g.settings.leadAim=true
    g.input.preview=direct
    assert.deepEqual(times(),[])
    const lead=g.resolveCast(u,2).v
    assert.ok(lead.y<direct.y)
    g.input.preview=lead
    assert.deepEqual(times().map(tick),[15])
    assert.ok(g.lockHero(v))
    assert.deepEqual(g.resolveCast(u,2).v,lead)
    assert.deepEqual(g.resolveCast(u,2,direct).v,direct)
    const portrait=g.resolveCast(u,2,null,v).v
    assert.equal(portrait.x,direct.x)
    assert.equal(portrait.y,direct.y)
    if(stop)g.bot=()=>{}
    g.input.preview=null
    assert.ok(g.cast(u,2))
    step(9)
    assert.equal(g.practice.combo.hits,1)
  }
})

test('Lead on tap allows for an extra walk before a queued beam starts',()=>{
  const {g,u,v,step,times}=scene()
  g.practice.ai=true
  g.bot=(e,dt)=>{if(e===v)g.walk(v,{x:0,y:-1},dt)}
  step(6)
  const immediate=g.resolveCast(u,2).v
  u.silence=g.time+.4
  g.input.preview=g.resolveCast(u,2).v
  assert.ok(g.input.preview.y<immediate.y)
  assert.equal(tick(times()[0]),27)
  g.input.preview=null
  assert.ok(requestSkill(g,2))
  assert.ok(g.input.bufferedSkill)
  step(21)
  assert.equal(g.practice.combo.hits,1)
})

test('Group aim shares the opening beam with visible heroes and respects locks and manual aim',()=>{
  const {g,u,v,step}=scene()
  assert.ok(placeTargets(g,'pair'))
  const other=g.heroes[2]
  Object.assign(u,{x:49.5,y:50})
  Object.assign(v,{x:55.5,y:50,hp:2000,revealed:5})
  Object.assign(other,{x:56.5,y:51.6,revealed:5})
  g.settings.target='weak'
  g.settings.leadAim=false
  const plain=g.resolveCast(u,2)
  assert.equal(plain.target===v,true)
  assert.equal(plain.v.y,0)
  g.settings.groupAim=true
  const together=g.resolveCast(u,2).v
  assert.ok(together.y>0)
  assert.equal(g.resolveCast(u,2,east).v.y,0)
  assert.ok(g.lockHero(v))
  assert.equal(g.resolveCast(u,2).v.y,0)
  g.input.lock=null
  const concealed=g.concealed.bind(g)
  g.concealed=(e,...args)=>e===other||concealed(e,...args)
  assert.equal(g.resolveCast(u,2).v.y,0)
  g.concealed=concealed
  other.invulnerable=1
  assert.equal(g.resolveCast(u,2).v.y,0)
  other.invulnerable=0
  assert.ok(g.cast(u,2))
  step(9)
  assert.equal(g.practice.combo.hits,2)
})

test('A runner crossing behind Angela during a silence stays in the first pulse preview',()=>{
  for(const angle of [14,15,16,17,18]){
    const {g,u,v,step,times}=scene()
    v.x=u.x+1
    g.practice.ai=true
    const theta=angle*Math.PI/16,walk={x:Math.cos(theta),y:Math.sin(theta)}
    g.bot=(e,dt)=>{if(e===v)g.walk(v,walk,dt)}
    step(6)
    assert.ok(v.x>u.x)
    u.silence=g.time+.4
    g.input.preview=g.resolveCast(u,2).v
    assert.ok(g.input.preview.x<0)
    assert.equal(tick(times()[0]),27)
    g.input.preview=null
    assert.ok(requestSkill(g,2))
    step(21)
    assert.ok(v.x<u.x)
    assert.equal(g.practice.combo.hits,1)
  }
})

test('held beam follows the steering cap through its first pulse, including the queued casting tick',()=>{
  for(const wait of [0,12])for(const lead of [true,false])for(const catchFirst of [true,false]){
    const {g,u,v,step,view,times,cast}=scene()
    delete g.playerActions
    g.settings.leadAim=lead
    Object.assign(u,{x:46,y:44,silence:wait/30})
    g.input.move.y=1
    const angle=(wait?9:8)*Math.PI/30
    if(catchFirst)Object.assign(v,{x:u.x+6*Math.cos(angle),y:u.y+(wait?1.32:0)+6*Math.sin(angle)})
    else Object.assign(v,{x:u.x+6,y:u.y})
    const before=[u.x,u.y,u.face,g.input.preview,g.queue.length]
    const held=view()
    assert.ok(Math.abs(held.aim.y-Math.sin(angle))<1e-8)
    assert.deepEqual(times(held).map(tick),catchFirst?[wait+9]:[])
    assert.deepEqual([u.x,u.y,u.face,g.input.preview,g.queue.length],before)
    cast()
    step(wait+8)
    assert.ok(Math.abs(u.y-held.origin.y)<1e-8)
    assert.ok(Math.abs(u.face.y-held.aim.y)<1e-8)
    assert.deepEqual(times().map(tick),times(held).map(tick))
    step(90)
    assert.equal(g.practice.combo?.hits??0,times(held).length)
  }
})

test('a brief flick steers the first beam tick or walks during the queue, never both',()=>{
  for(const wait of [0,1,6]){
    const {g,u,v,step,view,times,cast}=scene()
    delete g.playerActions
    Object.assign(u,{x:46,y:44,silence:wait/30})
    Object.assign(v,{x:56,y:44})
    g.input.flick={x:0,y:1}
    const held=view()
    assert.equal(held.aim.y>0,wait<2)
    assert.equal(held.origin.y>44,wait>1)
    assert.equal(times(held).length,wait>1?12:0)
    cast()
    g.input.move=g.input.flick
    delete g.input.flick
    step(1)
    g.input.move={x:0,y:0}
    step(wait+7)
    assert.ok(Math.abs(u.y-held.origin.y)<1e-8)
    assert.ok(Math.abs(u.face.y-held.aim.y)<1e-8)
    step(90)
    assert.equal(g.practice.combo?.hits??0,times(held).length)
  }
})

function crossingDash(id,side,{age=0,wait=0,lead=false,gap=6}={}){
  const g=new Match(hero(142),{leadAim:lead,groupAim:false,autoAttack:false},null,heroes,null,'Standard',null,hero(id))
  const [u,v]=g.heroes
  Object.assign(u,{x:46,y:44,face:east,ranks:[1,1,1],silence:wait/30,nextShop:Infinity})
  Object.assign(v,{x:u.x+gap,y:u.y+side,revealed:15,hp:10000,max:10000,ranks:[1,1,1],nextShop:Infinity})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  const step=n=>{while(n-->0)g.tick(1/30)}
  if(age){
    assert.ok(g.cast(u,2,east))
    step(age)
  }else Object.assign(g.input,{shape:shape(u.hero,2),preview:east})
  const dir=gap>6?{x:-1,y:0}:{x:0,y:1}
  if(id===537)assert.ok(g.cast(v,0,dir))
  else{
    const m=g.add(u.team,'minion',{x:v.x+dir.x*4,y:v.y+dir.y*4},5000,0,1)
    if(id===166)v.charge=4
    else v.empowered=4
    g.attack(v,m)
    assert.ok(v.chargeDash||v.staffDash)
  }
  const times=(hidden=()=>false)=>flamePreview(g,null,hidden).plan.contacts.get(v)?.map(tick)??[]
  const actual=[],hurt=g.hurt.bind(g)
  g.hurt=(a,b,...args)=>{
    if(a===u&&b===v)actual.push(tick(g.time))
    return hurt(a,b,...args)
  }
  return {g,u,v,times,step,actual}
}

test('held and live Brilliance count crossings without walk lead, including the first mid-dash pulse',()=>{
  for(const [id,side,age,count] of [
    [166,0,0,0],[167,-2.5,0,12],[537,-3.5,0,12],
    [166,0,8,1],[167,-2.5,8,11],[537,-3.5,5,12],[537,-3.5,8,11]
  ]){
    const {g,u,v,times,step,actual}=crossingDash(id,side,{age})
    const before=[g.time,g.seed,v.x,v.y,v.shield,g.queue.length]
    assert.deepEqual(times(()=>true),[])
    const expected=times()
    assert.equal(expected.length,count)
    assert.deepEqual([g.time,g.seed,v.x,v.y,v.shield,g.queue.length],before)
    if(!age){
      g.input.preview=null
      assert.ok(requestSkill(g,2,east))
    }
    assert.deepEqual(beamContacts(g,u,v,()=>({x:52,y:48})),[])
    assert.equal(beamContacts(g,u,v,()=>({x:52,y:44})).length,12)
    const incoming=incomingHits(g,v)?.filter(h=>h.source===u.beamShot).map(h=>tick(h.at))??[]
    assert.deepEqual(incoming,expected.filter(t=>t<=age+27))
    step(96-age)
    assert.deepEqual(actual,expected)
  }
})

test('tap Brilliance covers a visible incoming dash or delayed release without retargeting a drag',()=>{
  for(const [id,gap,wait] of [[166,6,0],[167,6,7],[537,13,0]]){
    const {g,u,v,times,step,actual}=crossingDash(id,gap>6?1:0,{lead:true,gap,wait})
    assert.equal(g.resolveCast(u,2,east).v.y,0)
    const tap=g.resolveCast(u,2)
    assert.ok(tap.target===v&&tap.v.y>0)
    g.input.preview=tap.v
    const expected=times()
    assert.equal(expected.length,12)
    g.input.preview=null
    assert.ok(requestSkill(g,2))
    step(96+wait)
    assert.deepEqual(actual,expected)
  }
})

test('the beam counts only damaging pulses when Destiny blocks the early ticks',()=>{
  const {u,v,result,cast,step}=scene()
  v.weapons=new Set([1127])
  v.hp=45
  const forecast=result()
  assert.equal(forecast.lethal,true)
  assert.equal(forecast.count,2)
  assert.equal(v.curtainUntil??0,0)
  assert.equal(v.hp,45)
  cast()
  step(9)
  assert.equal(v.hp,1)
  assert.ok(v.curtainUntil>0)
  step(29)
  assert.ok(v.hp>0)
  step(1)
  assert.equal(v.hp,0)
  assert.ok(u.beam>0)
})
