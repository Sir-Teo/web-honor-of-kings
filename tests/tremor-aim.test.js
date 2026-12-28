import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape,areaLanding} from '../web/aim.js'
import {castAreas} from '../web/ground-aim.js'
import {skillRing} from '../web/skill-indicators.js'
import {skillPath} from '../web/movement-preview.js'
import {requestSkill,cancelCastRequest} from '../web/skill-buffer.js'
import {landingWarning} from '../web/dash.js'
import {flashLanding} from '../web/common.js'
import {tremorPreview} from '../web/lian-po-release.js'
import {tremorGuide} from '../web/tremor-aim.js'
import {lianPoActions} from '../web/assets/lian-po-actions.js'

const east={x:1,y:0},north={x:0,y:-1},still={...east,distance:0}
const data=lianPoActions.tremor
const [first,second,last]=data.contacts.map(ms=>Math.ceil(ms*30/1000))
const ramTicks=lianPoActions.ram.duration*30/1000
const close=(p,q)=>assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<1e-7,JSON.stringify([p.x,p.y,q.x,q.y]))

function setup(){
  const g=new Match(heroes.find(h=>h.id===105),{leadAim:true,autoAttack:false})
  const u=g.player,e=g.heroes[5]
  g.time=30
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  Object.assign(u,{x:50,y:48,ranks:[1,1,1],common:'flash',nextShop:100})
  Object.assign(e,{x:52,y:48,hp:5000,max:5000,shield:0,revealed:100,nextShop:100,hero:heroes[1],baseDefense:null,bonus:{}})
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const hold=aim=>Object.assign(g.input,{shape:shape(u.hero,2),preview:aim})
  const release=(aim=g.input.preview)=>{
    g.input.preview=null
    assert.ok(requestSkill(g,2,aim))
  }
  const guide=(hidden=new Set(),flash)=>tremorGuide(g,hidden,tremorPreview(g),flash)
  return {g,u,e,step,hold,release,guide}
}

test('held range, wall cue, jump path and both queued rings use the landing of Burst Ram',()=>{
  for(const [x,y] of [[50,48],[43,41],[46,41]]){
    const {g,u,hold,release,step,guide}=setup()
    Object.assign(u,{x,y})
    assert.ok(g.cast(u,0,east))
    const aim={x:0,y:1,distance:4}
    const origin={...u.sweepDash.to}
    hold(aim)
    const goal=areaLanding(origin,g.input.shape,aim)
    assert.deepEqual(skillRing(g).origin,origin)
    const path=skillPath(g)
    assert.deepEqual(path.end,goal)
    assert.ok(path.steps.some(p=>p.x===origin.x&&p.y===origin.y))
    const warning=landingWarning(u,2,g.input,true,g.time)
    if(Math.hypot(goal.x-origin.x,goal.y-origin.y-4)>.1)
      assert.deepEqual(warning.point,{x:origin.x,y:origin.y+4})
    else assert.equal(warning,undefined)
    for(let n=0;n<ramTicks;n++){
      if(n===3)release()
      assert.deepEqual(skillPath(g).end,goal)
      const areas=castAreas(g)
      assert.deepEqual(areas.map(a=>a.point),[goal,goal])
      assert.deepEqual(areas.map(a=>a.radius),[data.radius/1000,data.center/1000])
      assert.deepEqual(guide().center,goal)
      assert.equal(guide().at,30+(ramTicks+first)/30)
      step()
    }
    assert.deepEqual(u.tremor.goal,goal)
    assert.equal(castAreas(g),undefined)
    step(first)
    close(u,goal)
  }
})

test('a queued tap rechecks a visible target and cancel removes both rings without modifying the reservation',()=>{
  const {g,u,e,release,guide}=setup()
  e.x=58
  assert.ok(g.cast(u,0,east))
  release(null)
  const q=g.input.bufferedSkill
  const seed=g.seed
  close(guide().center,e)
  e.x=57
  close(guide().center,e)
  assert.equal(g.input.bufferedSkill,q)
  assert.equal(g.seed,seed)
  assert.ok(cancelCastRequest(g,q))
  assert.equal(guide(),undefined)
  assert.equal(skillRing(g),undefined)
  assert.equal(castAreas(g),undefined)
})

test('all three hit clocks and damage estimates match a steered cast, without moving the live hero',()=>{
  const {g,u,e,hold,guide,release,step}=setup()
  u.bonus={attack:100}
  hold(still)
  assert.deepEqual(guide().contacts.map(h=>h.loss),[310])
  release()
  g.input.move=north
  let tick=0
  for(const [index,end] of [first,second,last].entries()){
    const hp=e.hp
    const predicted=guide()
    for(;tick<end;tick++){
      const before=[u.x,u.y,u.face,u.tremor.landed,e.hp,e.stun,g.seed]
      const frame=guide()
      assert.deepEqual([u.x,u.y,u.face,u.tremor.landed,e.hp,e.stun,g.seed],before)
      assert.equal(frame.index,index)
      assert.equal(frame.at,30+end/30)
      assert.equal(frame.steer,data.steer.some(([a,b])=>tick>=a*30/1000&&tick<b*30/1000))
      close(frame.center,predicted.center)
      assert.equal(e.hp,hp)
      step()
    }
    close(u,predicted.center)
    assert.equal(hp-e.hp,predicted.contacts[0].loss)
    assert.equal(predicted.contacts[0].launch,index===2)
  }
  assert.ok(e.launchedUntil>g.time)
  assert.equal(guide(),undefined)
})

test('a mid-combo Ram can cross a target and spend Shroud before the second fist',()=>{
  const {g,u,e,release,step,guide}=setup()
  release(still)
  step(second-5)
  e.x=52
  e.shroud=g.time+1
  assert.ok(g.cast(u,0,east))
  const before=guide()
  assert.ok(before.center.x>u.x&&before.center.x<u.sweepDash.to.x)
  assert.equal(u.sweepDash.seen.size,0)
  assert.equal(e.shroud,g.time+1)
  assert.match(before.contacts[0].label,/Immune/)
  const hp=e.hp
  step(5)
  close(u,before.center)
  assert.equal(e.shroud,0)
  assert.equal(e.hp,hp)
})

test('Flash after landing moves the next ring without resetting the strike sequence',()=>{
  const {g,u,e,step,guide,release}=setup()
  e.x=56
  release(still)
  step(first)
  assert.equal(guide().contacts.length,0)
  const landing=flashLanding(u,east)
  const plan=guide(new Set(),landing)
  close(plan.center,landing)
  assert.equal(plan.index,1)
  assert.equal(plan.contacts.length,1)
  assert.equal(u.x,50)
  assert.ok(g.useCommon(u,east))
  close(guide().center,plan.center)
  const hp=e.hp
  step(second-first)
  assert.equal(hp-e.hp,plan.contacts[0].loss)
})

test('forecast respects Shroud, shield expiry, physical immunity and launch resistance',()=>{
  for(const [effects,label,loss] of [
    [{shroud:31},'Shroud',0],[{immune:31},'Immune',0],
    [{shield:120,shieldUntil:31},'−80 HP',80],[{shield:120,shieldUntil:30.5},'−200 HP',200]
  ]){
    const {e,release,guide,step}=setup()
    Object.assign(e,effects)
    release(still)
    const [hit]=guide().contacts
    assert.ok(hit.label.endsWith(label),hit.label)
    assert.equal(hit.loss,loss)
    const hp=e.hp
    step(first)
    assert.equal(hp-e.hp,loss)
  }
  const {g,e,release,guide,step}=setup()
  release(still)
  step(last-1)
  e.indomitable=g.time+1
  const [hit]=guide().contacts
  assert.equal(hit.launch,false)
  const hp=e.hp
  step()
  assert.ok(!(e.launchedUntil>g.time))
  assert.equal(hp-e.hp,hit.loss)
})

test('only a visible stride can lead the ring, hiding a runner removes its trail and name',()=>{
  const {g,e,hold,guide,release,step}=setup()
  e.x=54.9
  e.observed={x:e.x,y:e.y,at:g.time,life:e.life,speed:3,dx:1,dy:0}
  hold(still)
  assert.equal(guide().contacts.length,0)
  assert.equal(guide().trails[0].inside,false)
  const hidden=guide(new Set([e]))
  assert.equal(hidden.trails.length,0)
  assert.equal(hidden.description,hidden.hint)
  g.settings.leadAim=false
  assert.equal(guide().contacts[0].inner,false)
  release()
  step(first)
  assert.ok(e.hp<5000)
  g.replay=true
  assert.equal(guide(),undefined)
})

if(process.env.TREMOR_SWEEP==='1')test('every frame of a queued jump out of Ram across open ground and walls',()=>{
  for(const [x,y] of [[50,48],[43,41],[46,41],[51,43],[36,55]]){
    for(let i=0;i<8;i++)for(let frame=0;frame<ramTicks;frame++){
      const {g,u,step,hold,release,guide}=setup()
      Object.assign(u,{x,y})
      const angle=i*Math.PI/4
      assert.ok(g.cast(u,0,{x:Math.cos(angle),y:Math.sin(angle)}))
      step(frame)
      hold({x:-Math.sin(angle),y:Math.cos(angle),fraction:.85})
      const {center,at}=guide()
      release()
      close(guide().center,center)
      step(ramTicks-frame+first)
      assert.equal(g.time,at)
      close(u,center)
    }
  }
})

if(process.env.TREMOR_SWEEP==='1')test('Ram during the leap, steering windows and windups preserves the predicted impact',()=>{
  const starts=[0,7,13,16,21,24,26,28,32,35,40,46,52,58,64,67,69,71,74,76]
  for(const [x,y] of [[50,48],[43,41],[46,41],[51,43],[36,55]]){
    for(let i=0;i<8;i++)for(const tick of starts){
      const {g,u,e,step,release,guide}=setup()
      Object.assign(u,{x,y})
      e.x=90
      const heading={x:Math.cos(Math.PI*i/4),y:Math.sin(Math.PI*i/4)}
      release({...heading,distance:3})
      g.input.move={x:-heading.y,y:heading.x}
      step(tick)
      assert.ok(g.cast(u,0,{x:-heading.x,y:-heading.y}))
      const frame=guide()
      step(frame.ticks)
      close(u,frame.center)
      assert.equal(u.tremor?.stage??3,frame.index+1)
    }
  }
})

test('a stun during Ram drops the remaining charge from the queued Tremor path',()=>{
  const {g,u,hold,release,step}=setup()
  assert.ok(g.cast(u,0,east))
  step(2)
  u.stun=g.time+.2
  hold({x:0,y:1,distance:3})
  const preview=tremorPreview(g)
  assert.equal(preview.ticks,6)
  close(preview.origin,u)
  const path=skillPath(g)
  release()
  step(6)
  close(u.tremor.goal,path.end)
  // The canceled dash must not add any steps to the path through tower range.
  const normal=setup()
  Object.assign(normal.u,preview.origin)
  normal.hold({x:0,y:1,distance:3})
  const expected=skillPath(normal.g).steps
  assert.equal(path.steps.length,expected.length)
  path.steps.forEach((p,i)=>close(p,expected[i]))
})
