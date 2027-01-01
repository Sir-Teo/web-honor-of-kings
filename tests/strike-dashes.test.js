import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {requestSkill} from '../web/skill-buffer.js'
import {shape} from '../web/aim.js'
import {soulGuide,thrustGuide} from '../web/thrust-aim.js'
import {mechGuide} from '../web/mech-spin-aim.js'
import {arenaGuide} from '../web/arena-aim.js'
import {landing,slashContact,sweepContact} from '../web/lu-bu.js'
import {clawContact,spinStart} from '../web/mech-timing.js'
import {tickRate} from '../web/match-clock.js'
import {wuyanActions} from '../web/assets/wuyan-actions.js'

const hero=id=>heroes.find(h=>h.id===id),east={x:1,y:0},south={x:0,y:1}
const ticks=t=>Math.ceil(t*tickRate-1e-8)
const skills={
  Thrust:[123,0,thrustGuide,slashContact,4.5],
  Souleater:[123,1,soulGuide,0,3],
  Smash:[114,1,mechGuide,clawContact,3],
  Spin:[114,2,mechGuide,spinStart,3.3],
  Sweep:[123,2,arenaGuide,sweepContact-landing,4.5]
}

function scene(skill,id,y,{delay=0,leadAim=false,x,reverse=false,spin=false}={}){
  const [pick,slot,guide,contact,offset]=skills[skill]
  const g=new Match(hero(pick),{leadAim,autoAttack:false,groupAim:false},null,heroes,null,'Standard',null,hero(id))
  g.time=17/tickRate;g.bot=g.defend=()=>{}
  const [u,v]=g.heroes
  if(reverse)g.heroes.reverse()
  Object.assign(u,{x:46,y:50,revealed:100,ranks:[1,1,1]})
  Object.assign(v,{x:60,y:50,hp:10000,max:10000,revealed:100})
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  if(skill==='Sweep'){
    assert.ok(g.cast(u,2,{...east,distance:0}))
    step(ticks(landing))
  }
  Object.assign(v,{x:u.x+(x??offset),y:u.y+y})
  let target
  if(id===117){
    Object.assign(v,{ranks:[1,1,1],earth:100,shield:120})
    if(spin)assert.ok(g.cast(v,2))
    assert.ok(g.cast(v,0,south))
    assert.ok(v.hammerDash)
  }else if(id===537){
    assert.ok(g.cast(v,0,south))
    assert.ok(v.lightningDash)
  }else{
    target=g.add(0,'minion',{x:v.x,y:v.y+(id===167?4.6:5.5)},5000,1,1)
    if(id===167)v.empowered=g.time+4
    else v.charge=g.time+4
    g.attack(v,target)
    assert.ok(v.staffDash||v.chargeDash)
  }
  u.silence=g.time+delay/tickRate
  const view=(hidden=new Set())=>guide(g,hidden)
  const hold=aim=>{
    if(skill==='Sweep')return view()
    const cast=g.resolveCast(u,slot,aim)
    Object.assign(g.input,{preview:cast.v,castTarget:cast.target,shape:shape(u.hero,slot)})
    return view()
  }
  const release=aim=>{
    g.input.preview=null
    if(skill!=='Sweep')assert.ok(requestSkill(g,slot,aim))
    return view()
  }
  return {g,u,v,step,view,hold,release,target,n:delay+ticks(contact)}
}

for(const skill of ['Thrust','Smash','Spin','Sweep']){
  test(skill+' tracks visible Thunderblaze, charged sword, staff and hammer crossings before contact',()=>{
    for(const id of [537,166,167,117])for(const enters of [true,false]){
      const {g,u,v,hold,release,view,step,n}=scene(skill,id,enters?(id===117?-3.5:-5):0,{reverse:!enters})
      const state=()=>[g.seed,v.hp,v.shield,v.x,v.y,u.x,u.y]
      const before=state(),guide=hold(east),hit=guide.contacts.get(v)
      assert.equal(!!hit,enters)
      assert.equal(view(new Set([v])).trails.length,0)
      assert.equal(view(new Set([v])).contacts.size,0)
      assert.deepEqual(state(),before)
      assert.match(guide.description,enters?/Dash path/:/dashes clear/)
      const live=release(east)
      assert.deepEqual(live.contacts.get(v)?.position,hit?.position)
      step(n)
      if(enters){
        assert.equal(v.hp,hit.remaining)
        assert.equal(v.y,hit.position.y)
        if(id===537)assert.ok(hit.absorbed>0)
        if(skill==='Smash')assert.ok(v.stun>g.time)
      }else if(skill==='Sweep'){
        // A rim crossing still hurts the target, without enchanting.
        assert.ok(!(u.enchant>g.time))
      }else{
        assert.equal(v.hp,before[1])
        assert.equal(v.shield,before[2])
      }
    }
  })
}

test('queued Souleater uses the release tick, including the last Thunderblaze step',()=>{
  for(const id of [537,166,167])for(const delay of [5,6]){
    const {u,v,hold,release,step}=scene('Souleater',id,0,{delay})
    const held=hold(east)
    assert.equal(release(east).shield,held.shield)
    step(delay)
    assert.equal(v.y,held.trails[0].p.y)
    assert.equal(u.shield,held.shield)
    assert.equal(held.souls,Math.abs(v.y-u.y)<=3.5?1:0)
  }
})

test('a cancelled charge, staff, hammer or Thunderblaze cannot steer the guide past its stop',()=>{
  for(const id of [537,166,167,117]){
    const {g,v,target,hold,release,step,n}=scene('Smash',id,0)
    assert.equal(hold(east).contacts.size,0)
    if(target)target.life++
    else v.stun=g.time+.2
    const hit=hold(east).contacts.get(v)
    assert.equal(hit.position,undefined)
    release(east)
    step(n)
    assert.equal(v.hp,hit.remaining)
    assert.ok(v.stun>g.time)
  }
})

test('Lead reacquires a crossing or a claw corner after the dash ends, without turning a drag',()=>{
  for(const [id,x,delay] of [[537,3,6],[537,2.4,3],[166,2.4,6],[167,2.4,3],[117,2.4,6]]){
    const {u,v,hold,release,step,n}=scene('Smash',id,0,{delay,leadAim:true,x})
    assert.equal(hold(east).contacts.size,0)
    const held=hold(null),hit=held.contacts.get(v)
    assert.ok(hit)
    assert.deepEqual(release(null).plan.face,held.plan.face)
    step(delay)
    assert.deepEqual(u.claw.face,held.plan.face)
    step(n-delay)
    assert.equal(v.hp,hit.remaining)
    assert.ok(v.stun>0)
  }
})

test('buffered Souleater samples the completed hammer slide even with walking lead off',()=>{
  for(const [y,souls] of [[1,0],[-5.8,1]])for(const reverse of [false,true]){
    const {g,u,v,hold,release,step}=scene('Souleater',117,y,{delay:6,reverse})
    const held=hold(east),queued=release(east)
    assert.ok(g.input.bufferedSkill)
    assert.equal(held.souls,souls)
    assert.deepEqual(queued.trails,held.trails)
    step(6)
    assert.equal(v.y,held.trails[0].p.y)
    assert.equal(u.shield,held.shield)
  }
})

test('Smash checks a spinning hammer before its movement on the contact tick',()=>{
  const {spinDash}=wuyanActions
  for(const reverse of [false,true]){
    const {g,v,hold,release,step,n}=scene('Smash',117,-1,{reverse,spin:true})
    const hit=hold(east).contacts.get(v)
    assert.ok(hit)
    const progress=(n-1)/tickRate*1000/spinDash.travel
    assert.ok(Math.abs(hit.position.y-(49+spinDash.distance/1000*progress))<1e-8)
    release(east)
    step(n-1)
    assert.equal(v.hp,v.max)
    assert.ok(Math.abs(v.y-hit.position.y)<1e-8)
    step(1)
    assert.equal(v.hp,hit.remaining)
    assert.ok(v.stun>g.time)
    assert.equal(v.hammerDash,null)
  }
})
