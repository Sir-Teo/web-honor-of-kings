import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {placeTargets} from '../web/practice.js'
import {globalGuide,aimWindow} from '../web/global-aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {shotArrival} from '../web/shot-forecast.js'
import {flashLanding} from '../web/common.js'
import {dist} from '../web/kits.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},north={x:0,y:-1}
const tick=t=>Math.round(t*30)
function scene(id,formation){
  const g=new Match(hero(id),{leadAim:true,flashAim:'smart',portraits:true},null,heroes,null,'Standard',null,hero(166))
  const [u,a]=g.heroes
  const slot=id===112?1:2
  u.common='flash'
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  if(formation){
    assert.ok(placeTargets(g,formation,'strafe'))
    step(6)
  }else{
    Object.assign(u,{x:45,y:50,face:east})
    Object.assign(a,{x:53,y:50,revealed:10})
    g.practice.ai=true
    g.bot=g.defend=()=>{}
  }
  const aim=()=>g.resolveCast(u,slot).v
  const hidden=new Set()
  const view=(v,flash=false)=>{
    Object.assign(g.input,{shape:flash?shape(u.hero,3,'flash'):shape(u.hero,slot),preview:v})
    return globalGuide(g,hidden)
  }
  const shots=()=>id===112?g.rockets:g.sunArrows
  function impact(){
    for(let n=0;n<200;n++){
      step()
      const fx=g.fx.find(f=>f.mapHit)
      if(fx)return fx
      if(!shots().length)return
    }
  }
  return {g,u,a,slot,step,aim,view,hidden,shots,impact}
}

function checkImpact(s,hit){
  const fx=s.impact()
  assert.equal(!!fx,!!hit)
  if(!hit)return
  assert.equal(hit.at,s.g.time)
  assert.ok(dist(fx.p,hit.center)<1e-7)
  assert.ok(Math.abs(hit.forecast.remaining-hit.target.hp)<1e-6)
  assert.ok(Math.abs(hit.forecast.stun-Math.max(0,hit.target.stun-hit.at))<1e-6)
  for(const [target,forecast] of hit.splash??[]){
    assert.ok(Math.abs(target.hp-forecast.remaining)<1e-6)
    assert.equal(forecast.stun,0)
    assert.ok(!(target.stun>hit.at))
  }
}

function strafe(id){
  const s=scene(id),{g,u,a,step}=s
  u.x=41
  g.bot=(e,dt)=>{if(e===a)g.walk(e,north,dt)}
  step(4)
  return s
}

for(const id of [112,169]){
  const name=id===112?'Shark Cannon':'Burning Sun Arrow'
  const windup=id===112?6:9
  test(name+' counts a held disable once in stationary and motion-assisted forecasts',()=>{
    for(const lead of [false,true]){
      const s=scene(id),{g,u,a,slot,step,view}=s
      g.settings.leadAim=lead
      const direct=view(east).hit.forecast
      u.stun=.11
      u.silence=.26
      const hit=view(east).hit
      assert.equal(tick(hit.forecast.at),tick(direct.at)+8)
      assert.equal(hit.forecast.delay,hit.forecast.at)
      step(3)
      assert.equal(view(east).hit.forecast.at,hit.forecast.at)
      g.input.preview=null
      assert.ok(requestSkill(g,slot,east))
      step(5)
      if(lead)assert.equal(view().hit.at,hit.forecast.at)
      const hp=a.hp
      step(tick(hit.forecast.at)-9)
      assert.equal(a.hp,hp)
      step()
      assert.equal(g.time,hit.forecast.at)
      assert.ok(Math.abs(a.hp-hit.forecast.remaining)<1e-6)
    }
  })

  test(name+' preserves the swipe while a queued turn changes interception and the inset',()=>{
    for(const lead of [false,true]){
      const s=scene(id),{g,u,a,slot,view,hidden,shots,step}=s
      Object.assign(u,{x:46,y:50,silence:.5})
      Object.assign(a,{x:55,y:50.3,hp:10000,max:10000})
      g.settings.leadAim=lead
      g.input.move=north
      const held=view(east)
      assert.ok(held.origin.y<49)
      assert.equal(held.hit,undefined)
      g.input.preview=null
      assert.ok(requestSkill(g,slot,east))
      const queued=view()
      assert.deepEqual(queued.origin,held.origin)
      assert.equal(queued.hit,undefined)
      g.input.move={x:0,y:1}
      const before=[u.x,u.y,u.mana,g.seed,a.hp,g.input.bufferedSkill]
      const turn=view()
      assert.ok(turn.origin.y>51)
      assert.equal(turn.dy,0)
      assert.equal(turn.hit.target,a)
      assert.equal(aimWindow(g,hidden,turn.hit,()=>false,turn).y,turn.origin.y)
      assert.deepEqual([u.x,u.y,u.mana,g.seed,a.hp,g.input.bufferedSkill],before)
      hidden.add(a)
      assert.equal(view().hit,undefined)
      hidden.clear()
      step(15)
      const [shot]=shots()
      assert.equal(shot.y,turn.origin.y)
      assert.equal(shot.dy,turn.dy)
      checkImpact(s,turn.hit)
    }
  })

  test(name+' leads a delayed tap from the future origin and clears stale reservations',()=>{
    const s=strafe(id),{g,u,a,slot,view,shots,step}=s
    u.silence=g.time+.5
    Object.assign(g.input,{move:{x:0,y:1},castTarget:a,autoAim:true})
    const held=view(g.resolveCast(u,slot).v)
    g.input.preview=g.input.castTarget=null
    assert.ok(requestSkill(g,slot))
    const q=g.input.bufferedSkill
    assert.ok(held.hit)
    assert.equal(view().hit.at,held.hit.at)
    for(const [key,value] of [['life',q.life-1],['until',g.time+.1],['i',0]]){
      g.input.bufferedSkill={...q,[key]:value}
      assert.equal(view(),undefined)
    }
    g.input.bufferedSkill=q
    step(15)
    const [shot]=shots()
    assert.ok(Math.hypot(shot.dx-held.dx,shot.dy-held.dy)<1e-7)
    checkImpact(s,held.hit)
  })

  test(name+' projects a visible runner through a queued launch without moving the manual bearing',()=>{
    const s=strafe(id),{g,u,slot,step,view,aim}=s
    u.silence=g.time+.2
    const v=aim(),hit=view(v).hit
    assert.ok(hit)
    g.input.preview=null
    assert.ok(requestSkill(g,slot,v))
    step(6)
    assert.equal(view().hit.at,hit.at)
    checkImpact(s,hit)
  })

  test(name+' leads taps and locks while keeping drag and portrait angles exact',()=>{
    const s=strafe(id),{g,u,a,aim,slot,view,step,shots}=s
    const v=aim()
    g.settings.leadAim=false
    const direct=aim()
    assert.equal(view(direct).hit.target,a)
    g.settings.leadAim=true
    assert.ok(dist(v,direct)>.05)
    assert.equal(view(direct).hit,undefined)
    assert.equal(view(direct).trails[0].inside,false)
    assert.ok(g.lockHero(a))
    assert.deepEqual(aim(),v)
    assert.deepEqual(g.resolveCast(u,slot,direct).v,direct)
    assert.ok(dist(g.resolveCast(u,slot,null,a).v,direct)<1e-8)
    const {hit,trails}=view(v)
    assert.ok(trails[0].inside)
    assert.equal(hit.target,a)
    view()
    assert.ok(g.cast(u,slot))
    const state=()=>[g.seed,u.mana,u.x,u.y,a.hp,a.x,a.y,shots()[0].dx,shots()[0].dy,shots()[0].release]
    for(let n=0;n<windup;n++){
      const before=state()
      const guide=view()
      assert.deepEqual(state(),before)
      assert.equal(guide.hit.at,hit.at)
      assert.equal(guide.hit.forecast.remaining,hit.forecast.remaining)
      assert.ok(dist(guide.hit.center,hit.center)<1e-7)
      step()
    }
    assert.equal(view(),undefined)
    checkImpact(s,hit)
  })

  test(name+' Smart Flash keeps the launch deadline and uses the reachable landing',()=>{
    const s=strafe(id),{g,u,a,slot,shots,step,view}=s
    assert.ok(g.cast(u,slot,north))
    step()
    const before={...shots()[0]}
    const v=g.flashAim(u)
    g.settings.leadAim=false
    const direct=g.flashAim(u)
    g.settings.leadAim=true
    assert.equal(view(direct,true).hit,undefined)
    assert.deepEqual(g.flashAim(u,north),north)
    const {origin,hit}=view(v,true)
    assert.ok(Math.abs(dist(u,origin)-dist(u,flashLanding(u,direct)))<1e-8)
    assert.equal(hit.target,a)
    assert.deepEqual(shots()[0],before)
    view()
    assert.ok(g.useCommon(u))
    assert.equal(shots()[0].release,before.release)
    assert.ok(dist(u,origin)<1e-8)
    assert.equal(view().hit.at,hit.at)
    checkImpact(s,hit)
  })

  test(name+' updates the inset for a visible crossing and never reveals a hidden blocker',()=>{
    const s=scene(id),{g,u,a,slot,hidden,step,view}=s
    const b=g.makeHero(hero(167),1,1)
    Object.assign(b,{x:53,y:id===112?53.5:55,revealed:10})
    a.x=62
    g.units.push(b)
    g.heroes.push(b)
    g.bot=(e,dt)=>{if(e===b)g.walk(e,north,dt)}
    step(4)
    const inset=ray=>aimWindow(g,hidden,ray.hit,()=>false,ray)
    const guide=view(east)
    assert.equal(guide.hit.target,b)
    assert.equal(inset(guide).target,b)
    assert.equal(inset(guide).trails[0].target,b)
    // A late side entry can first be hit after the nose has passed.
    if(id===169)assert.ok(guide.hit.at>shotArrival(g.time,false,guide.distance))
    hidden.add(b)
    const clear=view(east)
    assert.equal(clear.hit.target,a)
    assert.equal(inset(clear).target,a)
    assert.deepEqual(clear.trails,[])
    hidden.add(a)
    assert.equal(inset(view(east)),undefined)
    // The real collision sweep still sees the hidden interceptor.
    b.hiddenUntil=10
    b.revealed=0
    view()
    assert.ok(g.cast(u,slot,east))
    checkImpact(s,guide.hit)
  })

  test(name+' clears windup and target guides on cancellation, interruption or lost sight',()=>{
    const {g,u,a,aim,view,slot,step}=strafe(id)
    const v=aim()
    g.input.cancel=true
    assert.equal(view(v),undefined)
    g.input.cancel=false
    a.hiddenUntil=10
    a.revealed=0
    step()
    assert.equal(a.observed,null)
    a.hiddenUntil=0
    assert.deepEqual(view(v).trails,[])
    view()
    assert.ok(g.cast(u,slot,v))
    u.silence=g.time+1
    step()
    assert.equal(view(),undefined)
  })

  test(name+' matches live flight on moving targets at close, lane and map distances',()=>{
    let late=0,hits=0,misses=0
    for(const d of [1,3,6,10,15,21,30,41,59])for(let i=0;i<12;i++)for(const tap of [true,false]){
      const s=scene(id),{g,u,a,aim,view,slot,step}=s
      const angle=i*Math.PI/6,dir={x:Math.cos(angle),y:Math.sin(angle)}
      if(d>12)u.x=5
      a.x=u.x+d
      g.bot=(e,dt)=>{if(e===a)g.walk(e,dir,dt)}
      step(4)
      if(!a.observed?.speed||tap&&g.resolveCast(u,slot).target!==a)continue
      const {hit}=view(tap?aim():east)
      if(hit){
        hits++
        if(hit.at>shotArrival(g.time,id===112,hit.distance)+1e-8)late++
      }else misses++
      view()
      assert.ok(g.cast(u,slot,tap?null:east))
      checkImpact(s,hit)
    }
    assert.ok(late>0&&hits>85&&misses>25,[late,hits,misses].join())
  })
}

test('a sideways rocket shove against the riverbank can catch a runner who would dodge a direct shot',()=>{
  const s=scene(112),{g,u,a,step,aim,view,slot}=s
  Object.assign(a,{x:u.x-Math.SQRT1_2,y:u.y-Math.SQRT1_2})
  g.bot=(e,dt)=>{if(e===a)g.walk(e,{x:0,y:1},dt)}
  step(4)
  const direct=g.resolveCast(u,slot,null,a).v
  assert.equal(view(direct).hit,undefined)
  const {hit}=view(aim())
  assert.ok(hit.victims[0].pushed)
  view()
  assert.ok(g.cast(u,slot))
  checkImpact(s,hit)
})

test('the phoenix blast shows damage to moving neighbors with stun only on the interceptor',()=>{
  const s=scene(169,'line'),{g,u,slot,aim,view}=s
  g.settings.groupAim=true
  const {hit,trails}=view(aim())
  assert.equal(hit.splash.size,1)
  assert.equal(trails.filter(t=>t.inside).length,2)
  assert.ok(hit.forecast.stun>0)
  view()
  assert.ok(g.cast(u,slot))
  checkImpact(s,hit)
})

test('a small turn of the rocket catches a crossing neighbor in the blast without losing the primary hit',()=>{
  const s=scene(112),{g,u,a,step,view,aim,slot}=s
  const b=g.makeHero(hero(167),1,1)
  Object.assign(b,{x:53,y:50,revealed:10,hp:9900,max:9900})
  g.units.push(b)
  g.heroes.push(b)
  g.settings.target='absolute'
  g.bot=(e,dt)=>{if(e===b)g.walk(e,north,dt)}
  step(4)
  assert.equal(view(aim()).hit.victims.length,1)
  g.settings.groupAim=true
  const {hit}=view(aim())
  assert.equal(hit.target,a)
  assert.ok(hit.splash.has(b))
  assert.ok(g.lockHero(a))
  assert.equal(view(aim()).hit.victims.length,1)
  g.lockHero(null)
  view()
  assert.ok(g.cast(u,slot))
  checkImpact(s,hit)
})

test('a close Shroud blocks the shove on launch and the preview leaves it intact',()=>{
  const s=scene(112),{g,u,a,step,view,slot}=s
  const b=g.makeHero(hero(167),1,1)
  Object.assign(b,{x:47,y:50,shroud:2,revealed:10})
  g.units.push(b)
  g.heroes.push(b)
  g.bot=(e,dt)=>{if(e===a)g.walk(e,east,dt)}
  step(4)
  const {hit}=view(east)
  assert.equal(hit.target,a)
  assert.equal(b.shroud,2)
  assert.equal(b.x,47)
  view()
  assert.ok(g.cast(u,slot,east))
  checkImpact(s,hit)
  assert.equal(b.shroud,0)
  assert.equal(b.x,47)
})

test('Smart Flash does not trade a shortened riverbank landing for a longer shot',()=>{
  for(const id of [112,169]){
    const {g,u,slot,step}=strafe(id)
    u.x=38
    assert.ok(g.cast(u,slot,north))
    step()
    g.settings.leadAim=false
    const direct=g.flashAim(u)
    const landing=flashLanding(u,direct)
    assert.ok(dist(u,landing)<4)
    g.settings.leadAim=true
    assert.ok(g.useCommon(u))
    assert.ok(dist(landing,u)<1e-8)
  }
})
