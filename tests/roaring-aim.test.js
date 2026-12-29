import test from 'node:test'
import assert from 'node:assert/strict'
import {yingActions} from '../web/assets/ying-actions.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {requestSkill} from '../web/skill-buffer.js'
import {ultimateShape} from '../web/ying-timing.js'
import {roaringGuide} from '../web/roaring-aim.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},west={x:-1,y:0},south={x:0,y:1}
const ticks=ms=>Math.ceil(ms*30/1000)
const {star,sweep,spin}=yingActions
const turn=ticks(star.back),back=ticks(star.returning),cut=ticks(sweep.hit),pulse=ticks(sweep.interval)

function setup(x,y,{leadAim=false,reverse=false,pre=turn}={}){
  const g=new Match(hero(538),{leadAim,autoAttack:false,groupAim:false},null,heroes,null,'Standard',null,hero(193))
  g.time=17/30;g.bot=g.defend=()=>{}
  const [u,v]=g.heroes
  if(reverse)g.heroes.reverse()
  Object.assign(u,{x:46,y:50,revealed:100,ranks:[1,1,1]})
  Object.assign(v,{x:60,y:50,hp:10000,max:10000,revealed:100})
  const step=n=>{while(n-->0)g.tick(1/30)}
  assert.ok(g.cast(u,2,west))
  step(pre)
  Object.assign(v,{x:46+x,y:50+y})
  assert.ok(g.cast(v,1,south))
  const view=(hidden=new Set())=>roaringGuide(g,hidden)
  const hold=aim=>{
    const cast=g.resolveCast(u,2,aim)
    Object.assign(g.input,{preview:cast.v,castTarget:cast.target,shape:ultimateShape(u,g.time)})
    return view()
  }
  const release=aim=>{
    g.input.preview=null
    assert.ok(requestSkill(g,2,aim))
    return view()
  }
  return {g,u,v,step,view,hold,release}
}

test('Sweep drops a visible exit through the return and never reveals hidden motion',()=>{
  for(const leadAim of [false,true]){
    const {g,u,v,step,view,hold,release}=setup(5,0,{leadAim})
    const held=hold(east)
    assert.equal(held.plan.origin.x,46)
    assert.match(held.hint,/Kaizer dashes clear/)
    assert.doesNotMatch(view(new Set([v])).description,/Kaizer/)
    assert.equal(v.y,50)
    const queued=release(east)
    assert.ok(queued.plan.queued)
    assert.equal(queued.hint,held.hint)
    step(back)
    assert.equal(u.x,46)
    assert.equal(g.input.bufferedSkill,null)
    step(cut+ticks(sweep.active))
    assert.equal(v.hp,v.max)
  }
})

test('Sweep catches an entrant at landing, then updates to just the remaining opening pulse',()=>{
  for(const reverse of [false,true]){
    const {g,v,hold,release,view,step}=setup(4,-5,{reverse})
    const hit=hold(east).contacts.get(v)
    assert.equal(Math.round((hit.at-g.time)*30),back+cut)
    assert.equal(hit.fire,2)
    assert.equal(hit.count,3)
    assert.equal(release(east).contacts.get(v).remaining,hit.remaining)
    step(back)
    assert.equal(view().contacts.get(v).remaining,hit.remaining)
    step(cut-1)
    assert.equal(v.hp,v.max)
    step(1)
    assert.equal(v.hp,hit.events[1].hp)
    assert.equal(v.y,hit.position.y)
    assert.match(view().hint,/Burn in/)
    step(pulse)
    assert.equal(v.hp,hit.remaining)
    step(pulse)
    assert.equal(view(),undefined)
    assert.ok(v.hp<hit.remaining,'later lingering fire is outside the opening estimate')
  }
})

test('Spin interrupts the dash and previews its opening strike and first burn',()=>{
  const {g,u,v,hold,release,view,step}=setup(-6,-5,{pre:ticks(star.windup+star.travel)-1})
  const held=hold(east),hit=held.contacts.get(v)
  assert.match(held.hint,/Spin in/)
  assert.equal(hit.fire,1)
  const mana=u.mana
  release(east)
  assert.equal(u.mana,mana)
  assert.equal(u.star,null)
  step(ticks(spin.hit)-1)
  assert.equal(v.hp,v.max)
  step(1)
  assert.equal(v.hp,hit.events[0].hp)
  assert.equal(v.y,hit.position.y)
  assert.match(view().hint,/Burn in/)
  step(ticks(spin.delay)-ticks(spin.hit))
  assert.equal(v.hp,hit.remaining)
})

test('Shroud can spend the opening and same-tick burn, without being consumed by a preview',()=>{
  const {g,v,hold,release,step}=setup(4,-5)
  const shield=v.shroud=g.time+1
  const hit=hold(east).contacts.get(v)
  assert.equal(hit.blocked,'Shroud')
  assert.equal(v.shroud,shield)
  assert.equal(release(east).contacts.get(v).remaining,hit.remaining)
  assert.equal(v.shroud,shield)
  step(back+cut)
  assert.equal(v.hp,v.max)
  assert.equal(v.shroud,0)
  step(pulse)
  assert.equal(v.hp,hit.remaining)
})

test('the replacement form expires rather than silently changing a queued Spin into a Sweep',()=>{
  const {g,u,hold}=setup(4,0,{pre:turn-2})
  u.silence=g.time+.2
  assert.equal(hold(east),undefined)
})

test('queued Sweep taps use the landing and release pose even with Lead off',()=>{
  const {u,v,hold,release,view,step}=setup(4,-5)
  const held=hold(null),hit=held.contacts.get(v)
  assert.ok(held.plan.v.y<0)
  const heading=({x,y})=>Math.atan2(y,x)
  assert.equal(heading(release(null).plan.v),heading(held.plan.v))
  step(back)
  assert.equal(heading(u.face),heading(held.plan.v))
  assert.equal(heading(view().plan.v),heading(held.plan.v))
  assert.equal(heading(u.face),Math.atan2(v.y-u.y,v.x-u.x))
  step(cut+pulse)
  assert.equal(v.hp,hit.remaining)
})

test('a final return scan can arrest Tempest before Sweep chooses the release bearing',()=>{
  for(const leadAim of [false,true]){
    const {u,v,hold,release,step}=setup(1,-2,{leadAim})
    const held=hold(null),hit=held.contacts.get(v)
    assert.equal(hit.count,3)
    assert.equal(hit.label,'−280 HP')
    const y=v.y
    assert.equal(release(null).plan.v.y,held.plan.v.y)
    step(1)
    assert.equal(v.hp,v.max-180)
    assert.equal(v.y,y)
    step(back-1)
    assert.equal(u.face.y,held.plan.v.y)
    step(cut+pulse)
    assert.equal(v.hp,hit.remaining)
  }
})
