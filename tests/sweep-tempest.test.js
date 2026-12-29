import test from 'node:test'
import assert from 'node:assert/strict'
import {skillPath} from '../web/movement-preview.js'
import {gaoActions} from '../web/assets/gao-actions.js'
import {yingActions} from '../web/assets/ying-actions.js'
import {devaraActions} from '../web/assets/devara-actions.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {dashGuide} from '../web/dash.js'
import {requestSkill} from '../web/skill-buffer.js'
import {gaoGuide} from '../web/gao-aim.js'
import {cloudGuide} from '../web/cloud-aim.js'
import {thunderGuide} from '../web/thunder-aim.js'
const hero=id=>heroes.find(h=>h.id===id),east={x:1,y:0},south={x:0,y:1}
const skills=[[153,2,gaoGuide],[538,1,cloudGuide],[537,0,thunderGuide]]
function setup([id,i,guide],{x=6,y=0,leadAim=false,reverse=false,delay=0,opponent=193}={}){
  const g=new Match(hero(id),{leadAim,autoAttack:false,groupAim:false},null,heroes,null,'Standard',null,hero(opponent))
  g.time=17/30; g.bot=g.defend=()=>{}
  const [u,v]=g.heroes
  if(reverse)g.heroes.reverse()
  Object.assign(u,{x:46,y:50,revealed:100,ranks:[1,1,1],silence:g.time+delay/30})
  Object.assign(v,{x:46+x,y:50+y,hp:10000,max:10000,revealed:100})
  if(opponent===117)v.earth=100
  assert.ok(g.cast(v,opponent===117?0:1,south))
  const view=(hidden=new Set())=>guide(g,hidden)
  const hold=aim=>{
    const cast=g.resolveCast(u,i,aim)
    Object.assign(g.input,{preview:cast.v,castTarget:cast.target,shape:shape(u.hero,i),dashPath:dashGuide(g,u,i,cast.v,!!cast.aim)})
    return view()
  }
  const release=aim=>{
    g.input.preview=null
    assert.ok(requestSkill(g,i,aim))
    return view()
  }
  const step=n=>{while(n-->0)g.tick(1/30)}
  return {g,u,v,step,view,hold,release}
}

const ticks=ms=>Math.ceil(ms*30/1000)
const landing=ticks(gaoActions.strike.dash+gaoActions.strike.travel)

test('Strike scans twice on landing, with the stationary box after Tempest movement',()=>{
  for(const reverse of [false,true])for(const [y,n] of [[-4,landing-1],[-6.1,landing],[-6.4,landing+1]]){
    const {g,v,step,hold,release,view}=setup(skills[0],{x:7,y,reverse})
    const hit=hold(east).contacts.get(v)
    assert.equal(Math.round((hit.at-g.time)*30),n)
    assert.equal(release(east).contacts.get(v).at,hit.at)
    step(n-1)
    assert.equal(view().contacts.get(v).at,hit.at)
    assert.equal(v.hp,v.max)
    const before=v.y
    step(1)
    assert.equal(v.hp,hit.remaining)
    assert.equal(hit.position.y,n<landing?before:v.y)
    step(3)
    assert.equal(v.hp,hit.remaining)
  }
})

test('a visible launch interrupts Strike after the same-tick sweep and shortens the tower path',()=>{
  for(const y of [-4,-6])for(const guarded of [false,true]){
    const {g,u,v,hold,release,view,step}=setup(skills[0],{y})
    if(guarded)u.indomitable=g.time+1
    const held=hold(east)
    assert.equal(!!held.interrupted,!guarded)
    assert.equal(held.contacts.has(v),guarded||y===-4)
    assert.deepEqual(skillPath(g).end,held.plan.to)
    assert.doesNotMatch(view(new Set([v])).description,/Kaizer/)
    assert.equal(!!release(east).interrupted,!guarded)
    step(landing)
    assert.equal(u.x,held.plan.to.x)
    assert.equal(v.hp,held.contacts.get(v)?.remaining??v.max)
    assert.equal(u.stun>g.time,!guarded)
  }
})

test('Cloudchaser sees Tempest enter at slash opening and later stationary scans in either roster order',()=>{
  const slash=ticks(yingActions.cloud.finish)
  for(const reverse of [false,true])for(const [y,n] of [[-4,slash],[-5.1,slash+2],[-6,slash+5]]){
    const {g,v,step,hold,release,view}=setup(skills[1],{y,reverse})
    const hit=hold(east).contacts.get(v)
    assert.equal(Math.round((hit.at-g.time)*30),n)
    assert.match(release(east).description,/Dash path/)
    step(n-1)
    assert.equal(v.hp,v.max)
    assert.equal(view().contacts.get(v).at,hit.at)
    step(1)
    assert.equal(v.hp,hit.remaining)
    assert.equal(v.y,hit.position.y)
    assert.ok(v.featherSlow>g.time)
  }
})

test('Thunderblaze uses the side of the tick on which Devara actually moves',()=>{
  for(const reverse of [false,true]){
    const {g,v,step,hold,release}=setup(skills[2],{y:-2,reverse})
    const hit=hold(east).contacts.get(v)
    const n=ticks(devaraActions.dash.duration)-(reverse?2:1)
    assert.equal(Math.round((hit.at-g.time)*30),n)
    release(east)
    step(n-1)
    assert.equal(v.hp,v.max)
    const before=v.y
    step(1)
    assert.equal(v.hp,hit.remaining)
    assert.equal(hit.position.y,reverse?v.y:before)
  }
})

test('all three drags warn of an exit while Lead taps can still catch the same visible dash',()=>{
  for(const skill of skills)for(const tap of [false,true]){
    const {g,v,step,hold,release,view}=setup(skill,{delay:3,leadAim:true})
    const manual=hold(east)
    assert.match(manual.hint,/Kaizer dashes clear/)
    assert.equal(manual.contacts.size,0)
    assert.doesNotMatch(view(new Set([v])).description,/Kaizer/)
    const aim=tap?null:east
    const held=hold(aim),hit=held.contacts.get(v)
    assert.equal(!!hit,tap)
    assert.equal(v.y,50)
    const queued=release(aim)
    assert.ok(g.input.bufferedSkill)
    assert.equal(queued.contacts.get(v)?.at,hit?.at)
    if(!tap){
      step(held.frames.at(-1).n)
      assert.equal(v.hp,v.max)
      continue
    }
    const n=Math.round((hit.at-g.time)*30)
    step(3)
    const live=view().contacts.get(v)
    assert.equal(live.at,hit.at)
    assert.deepEqual(live.position,hit.position)
    step(n-4)
    assert.equal(v.hp,v.max)
    step(1)
    assert.equal(v.hp,hit.remaining)
  }
})

test('with Lead off a smart queue tracks the release pose and leaves hidden motion out of selection',()=>{
  for(const skill of skills){
    const {g,u,v,step,hold,release,view}=setup(skill,{y:-3,delay:6})
    const held=hold(null)
    const queued=release(null)
    assert.deepEqual(queued.plan.to,held.plan.to)
    const request=g.input.bufferedSkill
    step(5)
    assert.ok(Math.abs(view().plan.to.y-held.plan.to.y)<1e-8)
    assert.equal(g.input.bufferedSkill,request)
    v.revealed=0
    v.hiddenUntil=g.time+1
    assert.ok(g.concealed(v,u.team))
    assert.doesNotMatch(view(new Set([v])).description,/Kaizer/)
    assert.notEqual(g.resolveCast(u,skill[1]).target,v)
  }
})

test('a Tempest crossing can spend Shroud before a queued second Thunderblaze',()=>{
  const {g,u,v,step,hold,release,view}=setup(skills[2],{y:-2})
  const shield=v.shroud=g.time+1
  assert.ok(g.cast(u,0,east))
  u.resolve=6
  assert.equal(hold(east).contacts.get(v).blocked,'Immune')
  assert.equal(release(east).contacts.get(v).blocked,'Immune')
  assert.equal(v.shroud,shield)
  step(ticks(devaraActions.dash.duration))
  assert.equal(v.shroud,0)
  assert.equal(view().contacts.get(v).blocked,'Immune')
  step(1)
  assert.equal(v.hp,v.max)
})

test('Thunderblaze scans before the hammer slide in either roster order',()=>{
  for(const reverse of [false,true]){
    const {g,v,step,hold,release}=setup(skills[2],{x:5,y:-2,reverse,opponent:117})
    const hit=hold(east).contacts.get(v)
    const n=Math.round((hit.at-g.time)*30)
    release(east)
    step(n-1)
    assert.equal(v.hp,v.max)
    assert.ok(v.hammerDash)
    assert.ok(Math.abs(v.y-hit.position.y)<1e-8)
    step(1)
    assert.equal(v.hp,hit.remaining)
    assert.ok(v.y>hit.position.y)
  }
})
