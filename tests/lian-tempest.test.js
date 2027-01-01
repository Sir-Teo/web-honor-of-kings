import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {ramGuide} from '../web/ram-aim.js'
import {magmaGuide,magmaPreview} from '../web/magma-aim.js'
import {tremorGuide} from '../web/tremor-aim.js'
import {tremorPreview} from '../web/lian-po-release.js'
import {requestSkill} from '../web/skill-buffer.js'
import {dist} from '../web/kits.js'
import {luBuActions} from '../web/assets/lu-bu-actions.js'
import {lianPoActions} from '../web/assets/lian-po-actions.js'
import {staffShield} from '../web/wukong.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0,distance:4},south={x:0,y:1,distance:4}
const {ram,magma,tremor}=lianPoActions
const ticks=[ram.duration,magma.contact,tremor.contacts[0]].map(ms=>Math.ceil(ms*30/1000))

function setup(slot,x,y,{other=193,leadAim=false,reverse=false}={}){
  const g=new Match(hero(105),{leadAim,groupAim:false,autoAttack:false},null,heroes,null,'Standard',null,hero(other))
  g.bot=g.defend=()=>{}
  g.time=17/30
  const [u,v]=g.heroes
  if(reverse)g.heroes.reverse()
  Object.assign(u,{x:46,y:50,revealed:10,bonus:{attack:100}})
  Object.assign(v,{x:46+x,y:50+y,hp:10000,max:10000,revealed:10})
  assert.ok(g.cast(v,other===193?1:2,south))
  const step=n=>{while(n-->0)g.tick(1/30)}
  const view=(hidden=new Set())=>!slot?ramGuide(g,hidden):slot===1?magmaGuide(g,hidden,magmaPreview(g)):tremorGuide(g,hidden,tremorPreview(g))
  const hold=(aim=east)=>{
    Object.assign(g.input,{preview:aim,shape:shape(u.hero,slot)})
    return view()
  }
  const release=(aim=east)=>{
    g.input.preview=null
    assert.ok(requestSkill(g,slot,aim))
    return view()
  }
  return {g,u,v,step,view,hold,release}
}

test('Burst Ram samples Tempest in hero order with either Lead preference',()=>{
  for(const leadAim of [false,true])for(const reverse of [false,true]){
    const {g,v,hold,release,view,step}=setup(0,5,-4,{leadAim,reverse})
    const start=g.time,n=reverse?8:9
    const guide=hold(),hit=guide.contacts.get(v)
    assert.match(guide.description,/Dash path/)
    assert.equal(Math.round((hit.at-start)*30),n)
    assert.equal(view(new Set([v])).trails.length,0)
    assert.equal(v.y,46)
    assert.deepEqual(release().contacts.get(v).position,hit.position)
    step(n-1)
    assert.equal(v.hp,v.max)
    step(1)
    assert.equal(v.hp,hit.remaining)
    assert.equal(v.y,hit.position.y)
    assert.ok(v.launchedUntil>g.time)
  }
})

test('a visible Tempest exit removes the hit from each held and live Lian Po guide',()=>{
  for(const [slot,x] of [[0,5],[1,4],[2,8]]){
    const {v,hold,release,view,step}=setup(slot,x,0)
    const guide=hold()
    assert.match(guide.description,/Kaizer dashes clear/)
    assert.equal(guide.misses[0].target,v)
    assert.doesNotMatch(view(new Set([v])).description,/Kaizer/)
    assert.match(release().description,/Kaizer dashes clear/)
    step(ticks[slot])
    assert.equal(v.hp,v.max)
  }
})

test('Lead can save a smart Ram tap without bending an eastward drag',()=>{
  const {g,u,v,hold,release,step}=setup(0,5,0,{leadAim:true})
  assert.equal(hold().contacts.size,0)
  const cast=g.resolveCast(u,0)
  assert.ok(cast.v.y>0)
  const hit=hold(cast.v).contacts.get(v)
  release(null)
  step(ticks[0])
  assert.equal(v.hp,hit.remaining)
  assert.equal(v.y,hit.position.y)
})

test('queued Ram tap uses the release pose even with Lead off',()=>{
  const {g,u,v,hold,release,view,step}=setup(0,5,-3)
  u.silence=g.time+.2
  const cast=g.resolveCast(u,0)
  const held=hold(cast.v)
  const queued=release(null),hit=queued.contacts.get(v)
  assert.deepEqual(queued.plan.dash.to,held.plan.dash.to)
  step(3)
  assert.deepEqual(view().contacts.get(v).position,hit.position)
  step(3)
  assert.deepEqual(u.sweepDash.to,held.plan.dash.to)
  step(ticks[0])
  assert.equal(v.hp,hit.remaining)
  assert.equal(v.y,hit.position.y)
})

test('Slam and Tremor hit entrants in the band occupied at contact',()=>{
  for(const [slot,x,band,damage] of [[1,2,/Middle/,711.5],[2,8,/Edge/,250]]){
    const {v,hold,release,step}=setup(slot,x,-4)
    const hit=hold().contacts[0]
    assert.match(hit.label,band)
    assert.equal(release().contacts[0].label,hit.label)
    step(ticks[slot]-1)
    assert.equal(v.hp,v.max)
    step(1)
    assert.equal(v.y,hit.position.y)
    assert.equal(v.max-v.hp,damage)
  }
})

test('queued Slam and Tremor respect a Ram launch and a blocked Ram before release',()=>{
  for(const slot of [1,2])for(const blocked of [false,true]){
    const {g,u,v,hold,release,step}=setup(slot,5,-3)
    if(blocked)v.shroud=g.time+3
    assert.ok(g.cast(u,0,east))
    const drag=slot===2&&blocked?{x:0,y:1,distance:1}:null
    const held=hold(g.resolveCast(u,slot,drag).v),hit=held.contacts[0]
    assert.equal(hit.position.y>50,blocked)
    assert.equal(u.sweepDash.seen.size,0)
    const queued=release(drag)
    assert.deepEqual(queued.contacts[0].position,hit.position)
    if(slot===2)assert.deepEqual(queued.center,held.center)
    else assert.match(queued.hint,/Ram resets/)
    step(ticks[0])
    if(slot===2)assert.deepEqual(tremorGuide(g,new Set()).center,queued.center)
    step(ticks[slot]-1)
    const hp=v.hp
    step(1)
    assert.equal(v.y,hit.position.y)
    assert.equal(hp-v.hp,slot===2?hit.loss:948-(blocked?staffShield(v):0))
  }
})

test('Slam and Tremor distinguish an airborne dodge from Lu Bu landing in range',()=>{
  for(const [slot,x,delay] of [[1,3,15],[2,7,22]])for(const land of [false,true]){
    const {v,hold,release,view,step}=setup(slot,x,land?-4:0,{other:123})
    if(land)step(delay)
    const held=hold()
    assert.equal(held.contacts.length,Number(land))
    assert.doesNotMatch(view(new Set([v])).description,/Lu Bu/)
    assert.match(release().description,land?/Landing/:/Lu Bu dodges/)
    step(ticks[slot])
    assert.equal(v.hp<v.max,land)
    if(land)assert.equal(v.y,held.contacts[0].position.y)
  }
})

test('an automatic Tremor tap skips a target protected at release by a triggered Shroud',()=>{
  const {g,u,v,hold,release,step}=setup(2,5,-3)
  v.shroud=g.time+3
  assert.ok(g.cast(u,0,east))
  const cast=g.resolveCast(u,2)
  assert.ok(!cast.target)
  const held=hold(cast.v)
  const queued=release(null)
  assert.deepEqual(queued.center,held.center)
  // A straight leap still grazes the shield once Shroud expires.
  assert.equal(queued.contacts.length,1)
  assert.equal(queued.contacts[0].label,'Edge · Shielded')
  step(ticks[0])
  assert.deepEqual(u.tremor.goal,queued.center)
  const shield=v.shield
  step(ticks[2])
  assert.ok(v.shield<shield)
  assert.equal(v.hp,v.max)
})

test('Ram and Tremor smart taps check whether Lu Bu has taken off by the release tick',()=>{
  const lift=Math.ceil(luBuActions.leap.windup*30/1000)
  for(const slot of [0,2])for(const offset of [-1,0,1]){
    const {g,u,v,step,hold,release}=setup(slot,5,-3,{other:123})
    step(lift-2)
    const wait=2+offset
    u.silence=g.time+wait/30
    const cast=g.resolveCast(u,slot)
    assert.equal(cast.target===v,offset<0)
    const end=view=>slot?view.center:view.plan.dash.to
    const held=end(hold(cast.aim??{...cast.v,distance:cast.range}))
    const queued=end(release(null))
    assert.ok(dist(queued,held)<1e-8)
    step(wait)
    assert.ok(dist(slot?u.tremor.goal:u.sweepDash.to,queued)<1e-8)
  }
})

test('a queued smart tap can pick another visible hero when Lu Bu takes off',()=>{
  const {g,u,v,step,hold,release}=setup(2,5,-3,{other:123})
  const ally=g.makeHero(hero(167),v.team,1)
  g.heroes.push(ally)
  g.units.push(ally)
  step(Math.ceil(luBuActions.leap.windup*30/1000)-2)
  Object.assign(ally,{x:52,y:53,revealed:100})
  u.silence=g.time+.2
  const cast=g.resolveCast(u,2)
  assert.ok(cast.target===ally)
  const held=hold(cast.aim??{...cast.v,distance:cast.range})
  const queued=release(null)
  assert.ok(dist(queued.center,held.center)<1e-8)
  assert.ok(Math.abs(dist(queued.center,u)-5)<1e-8)
  assert.ok(Math.abs(dist(queued.center,ally)-(dist(u,ally)-5))<1e-8)
  step(6)
  assert.ok(dist(u.tremor.goal,queued.center)<1e-8)
})
