import test from 'node:test'
import assert from 'node:assert/strict'
import {yingActions} from '../web/assets/ying-actions.js'
import {luBuActions} from '../web/assets/lu-bu-actions.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {dashGuide} from '../web/dash.js'
import {requestSkill} from '../web/skill-buffer.js'
import {moonGuide} from '../web/moon-aim.js'
import {starGuide} from '../web/star-aim.js'
const hero=id=>heroes.find(h=>h.id===id),east={x:1,y:0},south={x:0,y:1,distance:4}
function setup(slot,x,y,{leadAim=false,reverse=false,pre=0,delay=0,other=193}={}){
  const g=new Match(hero(538),{leadAim,autoAttack:false,groupAim:false},null,heroes,null,'Standard',null,hero(other))
  g.time=17/30;g.bot=g.defend=()=>{}
  const [u,v]=g.heroes
  if(reverse)g.heroes.reverse()
  Object.assign(u,{x:46,y:50,revealed:100,ranks:[1,1,1]})
  Object.assign(v,{x:46+x,y:50+y,hp:10000,max:10000,revealed:100})
  assert.ok(g.cast(v,other===193?1:2,south))
  const step=n=>{while(n-->0)g.tick(1/30)}
  step(pre)
  u.silence=g.time+delay/30
  const view=(hidden=new Set())=>(slot?starGuide:moonGuide)(g,hidden)
  const hold=aim=>{
    const cast=g.resolveCast(u,slot,aim)
    Object.assign(g.input,{preview:cast.v,castTarget:cast.target,shape:shape(u.hero,slot),dashPath:dashGuide(g,u,slot,cast.v,!!cast.aim)})
    return view()
  }
  const release=aim=>{
    g.input.preview=null
    assert.ok(requestSkill(g,slot,aim))
    return view()
  }
  return {g,u,v,step,view,hold,release}
}

const ticks=ms=>Math.ceil(ms*30/1000)
const second=ticks(yingActions.moon.hits[1])
const outward=ticks(yingActions.star.windup)
const returning=ticks(yingActions.star.back)
const lift=ticks(luBuActions.leap.windup)
const landing=ticks(luBuActions.leap.landing)

test('Moonslash catches a late entrant after Tempest moves and holds the launched target through cut two',()=>{
  for(const reverse of [false,true])for(const leadAim of [false,true]){
    const {g,v,step,view,hold,release}=setup(0,4,-4,{leadAim,reverse})
    const hit=hold(east).contacts.get(v)
    assert.equal(hit.count,2)
    assert.equal(Math.round((hit.at-g.time)*30),8)
    assert.equal(view(new Set([v])).contacts.size,0)
    assert.equal(v.y,46)
    assert.deepEqual(release(east).contacts.get(v).position,hit.position)
    step(7)
    assert.equal(v.hp,v.max)
    step(1)
    assert.equal(v.y,hit.position.y)
    assert.equal(v.hp,hit.events[0].hp)
    assert.ok(v.launchedUntil>g.time)
    step(second-8)
    assert.equal(v.y,hit.position.y)
    assert.equal(v.hp,hit.remaining)
  }
})

test('control immunity lets Tempest leave after the first Moonslash cut',()=>{
  const {g,v,hold,release,step}=setup(0,4,0)
  v.indomitable=g.time+1
  const hit=hold(east).contacts.get(v)
  assert.equal(hit.count,1)
  assert.equal(hit.launch,false)
  release(east)
  step(18)
  assert.equal(v.y,54)
  assert.equal(v.hp,hit.remaining)
})

test('a queued Moonslash drag misses while a tap with the same delay can still launch',()=>{
  for(const tap of [false,true]){
    const {g,v,hold,release,view,step}=setup(0,5,0,{delay:6,leadAim:true})
    const drag=hold(east)
    assert.match(drag.hint,/Kaizer dashes clear/)
    assert.doesNotMatch(view(new Set([v])).description,/Kaizer/)
    const aim=tap?null:east
    const hit=hold(aim).contacts.get(v)
    assert.equal(!!hit,tap)
    const queued=release(aim)
    assert.ok(g.input.bufferedSkill)
    assert.equal(queued.contacts.get(v)?.at,hit?.at)
    step(6)
    assert.equal(view()?.contacts.get(v)?.at,hit?.at)
    step(second+5)
    assert.equal(v.hp,hit?.remaining??v.max)
  }
})

test('Starburn scans before Tempest moves and cancels the dash on launch',()=>{
  for(const reverse of [false,true])for(const y of [-5.1,0]){
    const {g,v,hold,release,view,step}=setup(2,7,y,{reverse})
    const guide=hold(east),hit=guide.contacts.get(v)
    assert.equal(view(new Set([v])).trails.length,0)
    release(east)
    if(!y){
      assert.match(guide.description,/Kaizer dashes clear/)
      assert.equal(hit,undefined)
      step(returning)
      assert.equal(v.hp,v.max)
      continue
    }
    assert.equal(Math.round((hit.at-g.time)*30),outward+1)
    assert.equal(hit.count,2+yingActions.star.hits)
    step(outward)
    assert.equal(v.hp,v.max)
    assert.equal(v.y,hit.position.y)
    step(1)
    assert.equal(v.y,hit.position.y)
    assert.equal(v.hp,hit.events[0].hp)
    step(returning-outward-1)
    assert.equal(v.hp,hit.remaining)
  }
})

test('a queued tap aims both skills from the release pose without requiring Lead',()=>{
  for(const slot of [0,2]){
    const {u,v,hold,release,view,step}=setup(slot,slot?7:4,0,{delay:6})
    const heading=guide=>{
      const {x,y}=slot?guide.plan.star.dir:guide.plan.v
      return Math.atan2(y,x)
    }
    const held=hold(null)
    assert.ok(heading(held)>0)
    const queued=release(null)
    assert.equal(heading(queued),heading(held))
    assert.equal(queued.contacts.has(v),!slot)
    step(6)
    const live=view()
    assert.equal(heading(live),heading(held))
    const atRelease=Math.atan2(v.y-u.y,v.x-u.x)
    assert.ok(Math.abs(atRelease-heading(held))<1e-8)
    step(slot?returning:second)
    assert.equal(v.hp,held.contacts.get(v)?.remaining??v.max)
  }
})

test('takeoff can evade just the follow-up or all of either Ying skill',()=>{
  for(const slot of [0,2])for(const early of [true,false]){
    const first=slot?outward:ticks(yingActions.moon.hits[0])
    const pre=lift-first-(early?1:0)
    const {v,hold,release,step,view}=setup(slot,slot?7:4,0,{pre,other:123})
    const guide=hold(east)
    assert.doesNotMatch(view(new Set([v])).description,/Lu Bu/)
    const hit=guide.contacts.get(v)
    if(early)assert.equal(hit.count,1)
    else{
      assert.equal(hit,undefined)
      assert.match(guide.hint,/Lu Bu dodges/)
    }
    release(east)
    step(slot?returning:second)
    assert.equal(v.hp,hit?.remaining??v.max)
  }
})

test('Starburn accounts for arena rim and sweep recovery, including heals on a strike tick',()=>{
  for(const pre of [landing-outward,landing-9,landing-3]){
    const {v,hold,release,step}=setup(2,7,-4,{pre,other:123})
    const guide=hold(east),hit=guide.contacts.get(v)
    assert.match(guide.description,/Landing/)
    assert.equal(hit.count,2+yingActions.star.hits)
    assert.equal(v.hp,v.max)
    release(east)
    step(returning)
    assert.equal(v.hp,hit.remaining)
    assert.equal(v.y,hit.position.y)
  }
})
