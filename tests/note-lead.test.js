import test from 'node:test'
import assert from 'node:assert/strict'
import {requestSkill} from '../web/skill-buffer.js'
import {Match} from '../web/game.js'
import {shape} from '../web/aim.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {flashLanding} from '../web/common.js'
import {noteGuide} from '../web/note-guide.js'
import {notePreview} from '../web/note-aim.js'
import {dist} from '../web/kits.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},north={x:0,y:-1}
function scene(formation){
  const g=new Match(hero(184),{leadAim:true,groupAim:true,portraits:true},null,heroes,null,'Standard',null,hero(166))
  const [u,a]=g.heroes
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  if(formation){
    assert.ok(placeTargets(g,formation,'strafe'))
    step(6)
  }else{
    Object.assign(u,{x:44,y:50,face:east})
    Object.assign(a,{x:53,y:50,revealed:10,hp:6000,max:6000})
    g.practice.ai=true
    g.bot=g.defend=()=>{}
  }
  const add=(x,y)=>g.add(1,'minion',{x,y},6000,0,0)
  const aim=()=>g.resolveCast(u,1).v
  const hidden=e=>g.concealed(e,u.team)
  const view=(v,flash)=>{
    Object.assign(g.input,{shape:shape(u.hero,1),preview:v})
    return notePreview(g,flash,hidden)
  }
  const actual=[],effect=g.effect.bind(g),hurt=g.hurt.bind(g)
  let loss
  g.hurt=(src,e,...args)=>{
    const hp=e.hp,result=hurt(src,e,...args)
    if(src===u)loss=hp-e.hp
    return result
  }
  g.effect=(kind,e,...args)=>{
    const fx=effect(kind,e,...args)
    if(kind==='earworm')actual.push({fx,e,x:e.x,y:e.y,loss})
    return fx
  }
  const cast=v=>{
    g.input.preview=null
    assert.ok(g.cast(u,1,v))
  }
  return {g,u,a,step,add,aim,view,actual,cast}
}

function verify(s,v){
  const {g,step,aim,view,actual,cast}=s
  const {path}=view(v||aim()),start=g.time
  cast(v)
  step(180)
  assert.equal(actual.length,path.length)
  for(const [i,h] of path.entries()){
    const hit=actual[i]
    assert.equal(h.target,hit.e)
    assert.ok(dist(hit,h.p)<1e-6)
    assert.ok(Math.abs(h.at+start-hit.fx.start)<1e-6)
    if(hit.e.hero)assert.ok(Math.abs(h.hpLoss-hit.loss)<1e-6)
  }
  return path
}

test('a tap and lock lead a runner while a drag and portrait retain their exact bearing',()=>{
  const s=scene('solo'),{g,u,a,aim,view}=s
  g.settings.groupAim=g.settings.leadAim=false
  const direct=aim()
  assert.equal(view(direct),undefined)
  g.settings.leadAim=true
  assert.equal(view(direct).trails[0].inside,false)
  const v=aim()
  assert.equal(view(v).trails[0].inside,true)
  assert.ok(g.lockHero(a))
  assert.deepEqual(aim(),v)
  assert.equal(g.resolveCast(u,1,direct).v,direct)
  assert.ok(dist(g.resolveCast(u,1,null,a).v,direct)<1e-8)
  assert.equal(verify(s)[0].target,a)
})

test('each strafing formation keeps the first forecast through release, up to the actual contact',()=>{
  for(const f of ['solo','pair','line','triangle','arc']){
    const {g,u,step,view,aim,cast,actual}=scene(f)
    const start=g.time,hit=view(aim()).path[0]
    assert.equal(hit.target,g.resolveCast(u,1).target)
    cast()
    u.magic=600
    for(let n=0;n<25&&!actual.length;n++){
      const shot=g.notes[0]
      const state=()=>[g.time,g.seed,u.mana,g.fx.length,shot.x,shot.y,shot.left,shot.contacts,
        shot.visits.size,shot.trail.length,...g.heroes.flatMap(e=>[e.hp,e.x,e.y,e.stun,e.observed?.at])]
      const before=state(),next=view().path[0]
      assert.deepEqual(state(),before)
      assert.equal(next.target,hit.target)
      assert.ok(Math.abs(g.time+next.at-start-hit.at)<1e-6)
      assert.ok(dist(next.p,hit.p)<1e-6)
      step()
    }
    assert.equal(actual[0].e,hit.target)
    assert.equal(actual[0].loss,hit.hpLoss)
    assert.ok(Math.abs(actual[0].fx.start-start-hit.at)<1e-6)
  }
})

test('the homing leg follows visible steps, partial stun recovery and repeat visits',()=>{
  for(const x of [47,49,50,51])for(const y of [50,52,53]){
    const s=scene(),{a,g,add,step}=s
    Object.assign(a,{x,y})
    add(48,50)
    g.bot=(e,dt)=>{if(e===a)g.walk(e,north,dt)}
    step(4)
    assert.ok(verify(s,east).length>=2)
  }
})

test('a soldier crossing the ray can be avoided on a tap or used for all four contacts',()=>{
  for(const manual of [false,true]){
    const s=scene(),{g,a,add,step,view,aim}=s
    const m=add(49.5,48.5)
    m.speed=4
    g.bot=(e,dt)=>{if(e===m)g.walk(m,{x:0,y:1},dt)}
    step(4)
    assert.equal(view(east).path[0].target,m)
    assert.equal(view(aim()).path[0].target,a)
    const concealed=g.concealed.bind(g)
    g.concealed=(e,...args)=>e===m||concealed(e,...args)
    assert.equal(view(east).path[0].target,a)
    g.concealed=concealed
    const path=verify(s,manual?east:null)
    if(manual)assert.deepEqual(path.map(h=>h.target===m),[true,false,true,false])
    else assert.equal(path[0].target,a)
  }
})

test('group aim can reach a distant hero through a moving soldier and respects nearest priority',()=>{
  const s=scene(),{g,u,a,add,step}=s
  a.x=57
  const m=add(52,47.6)
  m.speed=4
  g.bot=(e,dt)=>{if(e===m)g.walk(m,{x:0,y:1},dt)}
  step(4)
  g.settings.target='near'
  assert.equal(g.resolveCast(u,1).target,m)
  g.settings.target='absolute'
  assert.equal(g.resolveCast(u,1).target,a)
  assert.equal(verify(s)[1].target,a)
})

test('only remaining visits contribute to damage and no homing destination leaks through fog',()=>{
  const {g,a,add,step,cast,view,actual}=scene()
  const m=add(50,50)
  Object.assign(a,{shield:280,shieldUntil:4})
  const {marks}=noteGuide(view(east).path)
  assert.deepEqual(marks[1].steps,[2,4])
  assert.equal(a.shield,280)
  cast(east)
  step(16)
  const n=g.notes[0]
  assert.equal(n.target,a)
  const before=[...n.visits]
  const tail=view().path
  assert.deepEqual(tail.map(h=>h.step),[2,3,4])
  assert.equal(tail[0].hpLoss,0)
  assert.equal(tail[2].hpLoss,marks[1].loss)
  const concealed=g.concealed.bind(g)
  g.concealed=(e,...args)=>e===a||concealed(e,...args)
  assert.deepEqual(view(),{path:[],trails:[]})
  assert.deepEqual([...n.visits],before)
  assert.equal(n.visits.get(m),1)
  g.concealed=concealed
  step(16)
  assert.deepEqual(view().path.map(h=>h.step),[3,4])
  step(40)
  assert.equal(view(),undefined)
  const loss=actual.filter(hit=>hit.e===a).reduce((sum,h)=>sum+h.loss,0)
  assert.ok(Math.abs(loss-marks[1].loss)<1e-6,[loss,marks[1].loss])
})

test('a lethal first impact can bounce away but cannot revisit the same hero',()=>{
  const s=scene(),{a,add}=s
  a.x=48
  a.hp=80
  add(51,50)
  const path=verify(s,east)
  assert.equal(path.length,2)
  assert.equal(path[0].hpLoss,80)
})

test('a spell block is checked at the damage tick and forecasts never spend it',()=>{
  for(const shroud of [.65,.68]){
    const s=scene(),{a,view,cast,step,actual}=s
    a.shroud=shroud
    const hit=view(east).path[0]
    assert.equal(!!hit.blocked,shroud>.66)
    assert.equal(a.shroud,shroud)
    cast(east)
    step(25)
    assert.equal(actual.length,hit.blocked?0:1)
  }
})

test('cancellation, interruption and Flash during draw respect the launch boundary',()=>{
  for(const n of [3,9]){
    const {g,u,a,step,cast,view,actual}=scene()
    u.common='flash'
    Object.assign(a,{x:51,y:46})
    g.input.cancel=true
    assert.equal(view(east),undefined)
    g.input.cancel=false
    cast(east)
    step(n)
    const plan=view(null,flashLanding(u,north))
    assert.equal(plan.path.length,n===3?1:0)
    assert.ok(g.useCommon(u,north))
    assert.deepEqual(view().path,plan.path)
    step(36)
    assert.equal(actual.length,plan.path.length)
  }
  const {u,cast,view,step}=scene()
  cast(east)
  u.stun=1
  assert.equal(view(),undefined)
  step()
  assert.equal(view(),undefined)
})

test('the moving guide distinguishes a lethal soldier hit from a protected return or a blocked chain',()=>{
  for(const mode of ['ko','guard','shroud']){
    const {g,add,view,cast,step,actual}=scene()
    const m=add(50,50)
    m.hp=1
    if(mode==='guard')g.practice.guard.add(m)
    if(mode==='shroud')Object.assign(m,{shroud:1,ranks:[1,1,1]})
    const path=view(east).path
    const mark=noteGuide(path).marks[0]
    assert.equal(mark.target,m)
    assert.equal(!!mark.ko,mode==='ko')
    assert.equal(!!mark.blocked,mode==='shroud')
    assert.equal(mark.protection,mode==='guard'?'Immune':undefined)
    assert.deepEqual(mark.steps,mode==='guard'?[1,3]:[1])
    assert.equal(m.hp,1)
    assert.equal(g.notes.length,0)
    cast(east)
    step(90)
    assert.equal(m.hp,mode==='ko'?0:1)
    assert.deepEqual(actual.map(h=>h.e),path.filter(h=>!h.blocked).map(h=>h.target))
  }
})

test('a queued Earworm predicts the first catch and return visits from the delayed release',()=>{
  for(const wait of [3,12,15]){
    const {g,u,a,add,step,view,actual}=scene()
    Object.assign(a,{x:49,y:51})
    add(48,50)
    g.bot=(e,dt)=>{if(e===a)g.walk(e,north,dt)}
    step(4)
    const start=g.time
    u.silence=start+wait/30
    const {path}=view(east)
    assert.ok(path.length>=2)
    g.input.preview=null
    assert.ok(requestSkill(g,1,east))
    step(wait)
    const released=view().path
    assert.equal(released.length,path.length)
    step(120)
    assert.equal(actual.length,path.length)
    for(const [i,h] of path.entries()){
      assert.ok(Math.abs(h.at-released[i].at-wait/30)<1e-6)
      assert.equal(h.target,actual[i].e)
      assert.ok(Math.abs(start+h.at-actual[i].fx.start)<1e-6)
      assert.ok(dist(h.p,actual[i])<1e-6)
    }
  }
})

test('Earworm leads a moving hero through the wait for a tap or a released heading',()=>{
  for(const smart of [true,false]){
    const {g,u,a,step,view,aim,actual}=scene('solo')
    const start=g.time
    u.stun=start+.4
    const v=aim(),held=view(v).path[0]
    assert.equal(held?.target,a)
    g.input.preview=null
    assert.ok(requestSkill(g,1,smart?null:v))
    step(12)
    const released=view().path[0]
    assert.equal(released?.target,a)
    if(!smart)assert.ok(Math.abs(held.at-released.at-.4)<1e-6)
    step(40)
    assert.equal(actual[0].e,a)
    assert.ok(dist(actual[0],released.p)<1e-6)
    assert.ok(Math.abs(start+.4+released.at-actual[0].fx.start)<1e-6)
  }
})
