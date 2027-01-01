import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {placeTargets} from '../web/practice.js'
import {brandAim} from '../web/brand-aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {dist} from '../web/kits.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0}
function scene(opponent=129){
  const g=new Match(hero(193),{autoAttack:false,groupAim:true,leadAim:true,portraits:true,arcana:{}},null,heroes,null,'Standard',null,hero(opponent))
  const [u,a]=g.heroes
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:44,y:50,face:east})
  Object.assign(a,{x:51,y:50,revealed:20})
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const aim=(v,portrait)=>g.resolveCast(u,0,v,portrait)
  const view=v=>{
    Object.assign(g.input,{shape:shape(u.hero,0),preview:v})
    const p=brandAim(g,new Set(g.units.filter(e=>g.concealed(e,u.team))))
    g.input.preview=null
    return p
  }
  const add=(x,y)=>g.add(1,'minion',{x,y},5000,0,0)
  return {g,u,a,step,aim,view,add}
}

test('a stationary hold and hero lock lead a strafing hero, while a drag and portrait preserve their bearings',()=>{
  for(const lead of [false,true]){
    const {g,u,a,step,aim,view}=scene()
    assert.ok(placeTargets(g,'solo','strafe'))
    step(20)
    g.settings.groupAim=g.settings.leadAim=false
    const direct=aim().v
    g.settings.leadAim=lead
    const {seed}=g,v=aim().v
    if(lead){
      assert.ok(dist(v,direct)>.08)
      const miss=view(direct)
      assert.equal(miss.path.length,0)
      assert.equal(miss.miss.target,a)
      assert.ok(dist(miss.miss.p,a)>1)
    }else assert.deepEqual(v,direct)
    assert.ok(g.lockHero(a))
    assert.ok(dist(aim().v,v)<1e-8)
    assert.ok(dist(aim(null,a).v,direct)<1e-8)
    assert.equal(aim(direct).v,direct)
    assert.equal(g.seed,seed)
    const plan=view(v)
    assert.equal(plan.path[0].target,a)
    assert.ok(g.cast(u,0))
    assert.equal(u.blade.dx,v.x)
    step(12)
    assert.equal(a.taken,0)
    step()
    if(lead){
      assert.equal(g.time,plan.path[0].at)
      assert.ok(Math.abs(a.taken-plan.path[0].hpLoss)<1e-6)
    }else assert.equal(a.taken,0)
  }
})

test('Group aim clears a soldier to preserve the stronger opening slow on the selected hero',()=>{
  const {g,u,a,step,aim,view,add}=scene()
  const m=add(48,51)
  g.settings.leadAim=false
  const {v,target}=aim()
  assert.equal(target,a)
  assert.ok(v.y<-.1)
  assert.deepEqual(view(v).path.map(h=>h.target),[a,m])
  assert.deepEqual(view(east).path.map(h=>h.target),[m,a])
  assert.equal(aim(east).v,east)
  assert.deepEqual(aim(null,a).v,{...east,distance:7})
  g.settings.groupAim=false
  assert.deepEqual(aim().v,east)
  g.settings.groupAim=true
  assert.ok(g.lockHero(a))
  assert.equal(aim().v.y,0)
  g.lockHero(null)
  assert.ok(g.cast(u,0))
  step(32)
  assert.equal(a.brandPenalty,.9)
  assert.ok(m.brandPenalty<.8)
})

test('a minion outside the original ray can carry a bounce beyond direct reach, without changing nearest priority',()=>{
  const {g,u,a,step,aim,view,add}=scene()
  a.x=54
  const m=add(51,52)
  const route=aim()
  assert.equal(route.target,a)
  assert.deepEqual(view(route.v).path.map(h=>h.target),[m,a])
  g.settings.target='near'
  assert.equal(aim().target,m)
  g.settings.target='absolute'
  for(const key of ['immune','shroud','untargetableUntil','invulnerable']){
    m[key]=2
    assert.notEqual(aim().target,a)
    m[key]=0
  }
  m.returning=true
  assert.notEqual(aim().target,a)
  m.returning=false
  g.settings.groupAim=false
  assert.equal(aim().target,m)
  g.settings.groupAim=true
  assert.ok(g.cast(u,0))
  step(36)
  assert.ok(a.taken>0&&a.brandPenalty<.8)
})

test('a moving blocker can be avoided only while its observed route is current',()=>{
  const {g,u,a,aim,view,add}=scene()
  const m=add(48,52)
  const sample={x:m.x,y:m.y,life:m.life,at:g.time,dx:0,dy:-1,speed:4}
  g.projectileTracks=new Map([[m,sample]])
  assert.equal(view(east).path[0].target,m)
  const {v}=aim()
  assert.ok(v.y<-.1)
  assert.equal(view(v).path[0].target,a)
  assert.equal(m.y,52)
  sample.life++
  assert.deepEqual(aim().v,east)
  sample.life--
  sample.at-=.2
  assert.deepEqual(aim().v,east)
  assert.ok(!u.blade)
})

test('Lead alone ignores movement unrelated to a blocked shot',()=>{
  const {g,aim,add}=scene()
  g.settings.groupAim=false
  const blocker=add(48,51)
  const m=add(44,56)
  g.projectileTracks=new Map([[m,{x:m.x,y:m.y,life:m.life,at:g.time,dx:1,dy:0,speed:4}]])
  assert.deepEqual(aim().v,east)
  blocker.hp=0
  Object.assign(m,{x:48,y:52})
  Object.assign(g.projectileTracks.get(m),{x:m.x,y:m.y,dx:0,dy:-1,speed:4})
  assert.ok(aim().v.y<-.1)
})

test('hidden blockers and hidden relays cannot change the tap heading or reveal a target',()=>{
  const {g,a,add,aim}=scene()
  const concealed=g.concealed.bind(g)
  const m=add(48,51)
  assert.ok(aim().v.y<0)
  g.concealed=(e,...args)=>e===m||concealed(e,...args)
  assert.deepEqual(aim().v,east)
  a.x=54
  Object.assign(m,{x:51,y:52})
  assert.ok(!aim().target)
  g.concealed=concealed
  assert.equal(aim().target,a)
})

test('the armored tap search uses the cast tick including a transformation or expiry during recovery',()=>{
  const {a,u,aim,g}=scene()
  g.settings.groupAim=false
  a.x=52.25
  assert.ok(!aim().target)
  u.armorUntil=.1
  assert.equal(aim().target,a)
  u.shotReady=.1
  assert.ok(!aim().target)
  u.summoning=.1
  assert.equal(aim().target,a)
  a.x+=.001
  assert.ok(!aim().target)
})

test('a queued tap aims from the end of Blade Tempest and fires on the same heading',()=>{
  const {g,u,a,aim,step,view}=scene()
  assert.ok(g.cast(u,1,east))
  step(8)
  assert.ok(u.tempestDash)
  Object.assign(a,{x:u.tempestDash.to.x+7,y:u.tempestDash.to.y+2})
  assert.ok(dist(a,u)>8)
  const {target,v}=aim()
  assert.equal(target,a)
  const plan=view(v)
  assert.equal(plan.origin,u.tempestDash.to)
  assert.equal(plan.path[0].target,a)
  assert.ok(requestSkill(g,0))
  assert.ok(g.input.bufferedSkill)
  while(!u.blade&&g.time<1)step()
  assert.ok(Math.abs(u.blade.dx-v.x)<1e-8&&Math.abs(u.blade.dy-v.y)<1e-8)
  while(g.time<plan.path[0].at){assert.equal(a.taken,0);step()}
  assert.ok(a.taken>0)
})

test('a point-blank throw can finish the entire return in one tick of the search',()=>{
  const {g,u,a,aim,add,view}=scene()
  const m=add(44.1,50)
  g.units.splice(g.units.indexOf(m),1)
  g.units.unshift(m)
  a.x=44.11
  const {v}=aim()
  assert.ok(!u.blade)
  const plan=view(v)
  assert.equal(plan.path.length,2)
  assert.equal(plan.caught,4/30)
})

function duel(x,y,dashFirst){
  const s=scene(193),{g,a,u}=s
  Object.assign(u,{nextShop:100,ranks:[1,1,1]})
  Object.assign(a,{x,y,hp:6000,max:6000,nextShop:100,ranks:[1,1,1]})
  if(dashFirst)g.heroes.reverse()
  assert.ok(g.cast(a,1,{x:0,y:y===50?1:-1}))
  return s
}

test('Brand samples Blade Tempest on the caster’s turn and carries each bounce through the return',()=>{
  for(const dashFirst of [true,false])for(const relay of [true,false]){
    const {g,u,a,view,step,add}=duel(46.5,50,dashFirst)
    if(relay)add(46,50)
    g.settings.groupAim=g.settings.leadAim=false
    const state=()=>[g.time,g.seed,u.mana,u.cd[0],a.x,a.y,a.hp,a.brandSlow,a.tempestDash.end]
    const before=state(),plan=view(east)
    assert.deepEqual(state(),before)
    const hit=plan.path.find(h=>h.target===a)
    assert.equal(!!hit,relay||!dashFirst)
    if(hit){
      assert.match(plan.description,/Kaizer · Dash path/)
      assert.equal(hit.step,relay?2:1)
      assert.equal(hit.position,hit.p)
    }else{
      assert.match(plan.description,/Kaizer dashes clear/)
      assert.equal(plan.miss.target,a)
    }
    assert.ok(g.cast(u,0,east))
    let at
    for(let i=0;i<60&&u.blade;i++){
      step()
      if(a.taken)at??=g.time
    }
    assert.equal(at,hit?.at)
    assert.equal(u.brand>g.time,!!plan.caught)
    if(plan.caught)assert.equal(g.time,plan.caught)
  }
})

test('a visible dash ending at the last Brand sweep is eligible without overriding drags',()=>{
  for(const dashFirst of [false,true])for(const x of [51,52]){
    const {g,u,a,view,step,aim}=duel(x,54,dashFirst)
    u.face={x:0,y:-1}
    g.settings.groupAim=false
    const drag={x:0,y:1}
    assert.equal(aim(drag).v,drag)
    const concealed=g.concealed
    g.concealed=e=>e===a
    assert.equal(aim().target,null)
    assert.doesNotMatch(view(east).description,/Kaizer/)
    g.concealed=concealed
    const {v,target}=aim()
    assert.equal(target,a)
    const plan=view(v)
    assert.equal(plan.path[0]?.target,a)
    assert.ok(g.cast(u,0))
    step(Math.round(plan.caught*30))
    assert.ok(u.brand>g.time)
    assert.ok(Math.abs(a.taken-plan.path[0].hpLoss)<1e-6)
  }
})

function crossing(id,first,x,y){
  const s=scene(id),{u,g,a}=s
  Object.assign(u,{nextShop:100,ranks:[1,1,1]})
  Object.assign(a,{x,y,hp:6000,max:6000,nextShop:100,ranks:[1,1,1]})
  if(first)g.heroes.reverse()
  const v={x:0,y:y===50?1:-1}
  if(id===537||id===193)assert.ok(g.cast(a,id===193?1:0,v))
  else{
    a[id===166?'charge':'empowered']=4
    g.attack(a,g.add(0,'minion',{x,y:y+v.y*5.5},5000,1,1))
    assert.ok(a.staffDash||a.chargeDash)
  }
  g.settings.groupAim=false
  return s
}

test('a dragged Brand samples Staff, Charge and Thunderblaze through direct hits and bounces',()=>{
  for(const id of [167,166,537])for(const first of [true,false])for(const relay of [true,false]){
    const {g,u,a,step,view,add}=crossing(id,first,46.5,50)
    if(relay)add(46,50)
    g.settings.leadAim=false
    const snapshot=()=>[g.time,g.seed,u.cd[0],a.hp,a.x,a.y,a.brandSlow]
    const before=snapshot(),plan=view(east)
    assert.deepEqual(snapshot(),before)
    const hit=plan.path.find(h=>h.target===a)
    if(hit){
      assert.equal(hit.position,hit.p)
      assert.match(plan.description,/Dash path/)
    }else if(!relay)assert.match(plan.description,/dashes clear/)
    assert.ok(g.cast(u,0,east))
    let at
    for(let i=0;i<45&&u.blade;i++){
      step()
      if(a.taken||a.brandSlow)at??=g.time
    }
    assert.equal(at,hit?.at)
    assert.equal(u.brand>g.time?g.time:undefined,plan.caught)
  }
})

test('the queued Brand keeps its heading, first hit and catch when a visible dash crosses before release',()=>{
  for(const [id,x,y,wait] of [[167,49,50,3],[166,51,54,5],[537,46.5,54,5],[193,51,54,5]]){
    for(const first of [false,true]){
      const {g,u,a,step,view,aim}=crossing(id,first,x,y)
      u.silence=wait/30
      const {v,target}=aim()
      assert.equal(target,a)
      const held=view(v)
      assert.equal(held.path[0]?.target,a)
      assert.ok(requestSkill(g,0))
      assert.deepEqual(brandAim(g,new Set([a])).path,[])
      const queued=brandAim(g,new Set())
      assert.equal(queued.caught,held.caught)
      assert.equal(queued.path[0].at,held.path[0].at)
      step(wait)
      assert.ok(u.blade)
      assert.ok(Math.hypot(u.blade.dx-v.x,u.blade.dy-v.y)<1e-8)
      let at
      for(let i=0;i<45&&u.blade;i++){
        step()
        if(a.taken||a.brandSlow)at??=g.time
      }
      assert.equal(at,held.path[0].at)
      assert.equal(g.time,held.caught)
    }
  }
})
