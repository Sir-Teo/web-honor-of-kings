import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {ramPreview} from '../web/lian-po-release.js'
import {placeTargets} from '../web/practice.js'
import {ramGuide} from '../web/ram-aim.js'
import {combatAim} from '../web/bot-combat.js'
import {lianPoActions} from '../web/assets/lian-po-actions.js'
import {placeBars} from '../web/health.js'
import {dist} from '../web/kits.js'
import {travel,open,clearLine} from '../web/nav.js'
import {enemyRanges} from '../web/tower-route.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0}
const ticks=Math.ceil(lianPoActions.ram.duration*30/1000)
const close=(a,b)=>assert.ok(dist(a,b)<1e-7,JSON.stringify([a.x,a.y,b.x,b.y]))
function scene(){
  const g=new Match(hero(105),{groupAim:true,leadAim:true,portraits:true,autoAttack:false},null,heroes,null,'Standard',null,hero(166))
  assert.ok(placeTargets(g,'arc'))
  const [u,a,b,c]=g.heroes
  const step=n=>{while(n-->0)g.tick(1/30)}
  const preview=aim=>{
    const cast=g.resolveCast(u,0,aim)
    Object.assign(g.input,{preview:cast.v,castTarget:cast.target,shape:shape(u.hero,0)})
    return ramGuide(g,new Set())
  }
  const tap=()=>{
    g.input.preview=g.input.castTarget=null
    assert.ok(requestSkill(g,0))
  }
  return {g,u,a,b,c,step,preview,tap}
}
function runner(speed=8){
  const s=scene(),{g,u,a}=s
  placeTargets(g,'solo')
  Object.assign(u,{x:50,y:48})
  Object.assign(a,{x:55.5,y:48})
  a.observed={x:a.x,y:a.y,life:a.life,at:g.time,speed,dx:0,dy:1}
  return s
}

test('an unlocked Arc tap keeps the selected hero, previews both hits and launches both on schedule',()=>{
  for(const groupAim of [false,true]){
    const {g,u,a,b,c,step,preview,tap}=scene()
    g.settings.groupAim=groupAim
    const seed=g.seed,view=preview()
    assert.equal(g.input.castTarget,a)
    assert.equal(g.seed,seed)
    assert.equal(view.contacts.size,groupAim?2:1)
    assert.equal(view.contacts.get(a).color,'#ffda72')
    if(groupAim){
      assert.equal(view.contacts.get(c).color,'#9ffff7')
      assert.match(view.hint,/\+1 hero/)
    }
    tap()
    close(u.sweepDash.to,view.plan.dash.to)
    const launches=new Map()
    for(let i=1;i<=ticks;i++){
      step(1)
      for(const e of [a,b,c])if(e.launchedUntil>g.time&&!launches.has(e))launches.set(e,g.time)
    }
    assert.equal(launches.size,view.contacts.size)
    for(const [e,hit] of view.contacts){
      assert.equal(launches.get(e),hit.at)
      assert.equal(e.hp,hit.remaining)
    }
  }
})

test('Lead saves the hit against a crossing runner and still catches a sudden stop',()=>{
  for(const lead of [false,true])for(const stop of [false,true]){
    const {g,u,a,preview,tap,step}=runner()
    g.settings.leadAim=lead
    const view=preview()
    assert.equal(view.plan.aim.y>0,lead)
    const y=a.y
    tap()
    close(u.sweepDash.to,view.plan.dash.to)
    for(let n=1;n<=ticks;n++){
      step(1)
      if(a.stun>g.time)break
      if(!stop)travel(a,{x:0,y:1},8/30)
    }
    assert.equal(a.launchedUntil>g.time,lead||stop)
    if(stop)assert.equal(a.y,y)
    if(lead&&!stop)close(a,view.contacts.get(a).point)
  }
})

test('explicit gestures, movement taps, a stale track and a lock each keep their targeting rules',()=>{
  const {g,u,a}=runner()
  assert.ok(g.lockHero(a))
  assert.ok(g.resolveCast(u,0).v.y>0)
  close(g.resolveCast(u,0,null,a).v,east)
  close(g.resolveCast(u,0,east).v,east)
  g.settings.dashAim='move'
  g.input.move={x:-1,y:0}
  close(g.resolveCast(u,0).v,g.input.move)
  g.settings.dashAim='target'
  a.observed.at-=.2
  close(g.resolveCast(u,0).v,east)
  const s=scene()
  assert.ok(s.g.lockHero(s.a))
  assert.equal(s.preview().contacts.size,1)
})

test('hidden, recalled, protected or unselectable bystanders cannot rotate a tap',()=>{
  for(const key of ['hidden','recall','shroud','invulnerable','untargetableUntil','retired','immune']){
    const {g,u,c}=scene()
    g.settings.groupAim=false
    const before=g.resolveCast(u,0).v
    g.settings.groupAim=true
    if(key==='hidden'){
      const concealed=g.concealed.bind(g)
      g.concealed=(e,...args)=>e===c||concealed(e,...args)
    }else if(key==='immune')c.immune=c.indomitable=2
    else c[key]=key==='recall'?.01:2
    close(g.resolveCast(u,0).v,before)
  }
})

test('queued taps include the wait, then recheck visible motion without spending the reservation',()=>{
  const {g,u,a,preview,tap,step}=runner(5)
  u.stun=g.time+.2
  const held=preview()
  assert.ok(held.plan.aim.y>0)
  tap()
  const q=g.input.bufferedSkill
  close(ramPreview(g).dash.to,held.plan.dash.to)
  assert.equal(q.aim,null)
  assert.equal(g.input.bufferedSkill,q)
  a.observed=null
  close(ramPreview(g).aim,east)
  step(6)
  close(u.sweepDash.dir,east)
})

test('unlimited Practice casts can queue another Ram from the landing of the first',()=>{
  const {g,u,step}=scene()
  assert.ok(g.cast(u,0,east))
  step(3)
  u.cd[0]=0
  const origin=u.sweepDash.to
  assert.ok(requestSkill(g,0,{x:0,y:1}))
  const view=ramPreview(g)
  close(view.origin,origin)
  step(ticks-3)
  close(u.sweepDash.wave.p,origin)
  close(u.sweepDash.to,view.dash.to)
})

test('a better shot cannot add a tick of exposure to a defense',()=>{
  const {g,u,a}=runner()
  g.defenses=[{team:1,kind:'tower',x:55,y:48.85,range:.8,hp:1000}]
  close(g.resolveCast(u,0).v,east)
  close(combatAim(g,u,a,0,5.5),east)
  g.defenses[0].hp=0
  assert.ok(g.resolveCast(u,0).v.y>0)
  assert.ok(combatAim(g,u,a,0,5.5).y>0)
})

test('crowded control icons separate without moving HP bars and return to full captions after separation',()=>{
  const {g,u,a,c}=scene()
  u.indomitable=1
  a.launchedUntil=c.launchedUntil=1
  const bars=[u,a,c].map((v,i)=>({u:v,x:152+8*i,y:180,width:74}))
  const centers=bars.map(b=>[b.x,b.y])
  const boxes=[]
  placeBars([...bars],u,g.time,boxes,null,null,320)
  assert.deepEqual(bars.map(b=>[b.x,b.y]),centers)
  const positions=bars.map(b=>b.x+b.controlShift)
  for(const [i,b] of bars.entries()){
    assert.ok(b.smallControl)
    assert.ok(boxes.some(r=>r.left<=positions[i]-10&&r.right>=positions[i]+10))
    for(let j=0;j<i;j++)assert.ok(Math.abs(positions[i]-positions[j])>=24)
    b.y+=i*65
  }
  placeBars(bars,u,g.time,[],null,null,320)
  assert.ok(bars.every(b=>!b.smallControl&&!b.controlShift))
})

if(process.env.RAM_SWEEP==='1')test('assisted turns across terrain gain a predicted hit without changing banks or adding tower exposure',()=>{
  let turns=0
  for(const [x,y] of [[50,48],[43,41],[46,41],[48,52]]){
    for(let i=0;i<36;i++)for(const side of [-1,1])for(const speed of [0,8]){
      const {g,u,a,b,c,preview,tap,step}=scene()
      Object.assign(u,{x,y})
      const angle=i*Math.PI/18,dx=Math.cos(angle),dy=Math.sin(angle)
      const d=speed?5.5:4
      Object.assign(a,{x:x+dx*d,y:y+dy*d,revealed:30})
      Object.assign(b,{x:x+dx*d-dy*2.6*side,y:y+dy*d+dx*2.6*side,revealed:30})
      Object.assign(c,{x:70,y:70})
      if(!open(a.x,a.y)||!open(b.x,b.y))continue
      a.observed=speed?{x:a.x,y:a.y,life:a.life,at:g.time,speed,dx:-dy*side,dy:dx*side}:null
      const before=preview({x:dx,y:dy}),after=preview()
      if(g.input.castTarget!==a||dist(before.plan.aim,after.plan.aim)<1e-8)continue
      turns++
      assert.ok(after.contacts.has(a)&&after.contacts.size>before.contacts.size)
      assert.ok(clearLine(before.plan.dash.to,after.plan.dash.to))
      for(const defense of enemyRanges(g))for(let n=1;n<=ticks;n++){
        const gap=dist(after.frames[n].p,defense)
        assert.ok(gap>defense.range||gap+1e-8>=dist(before.frames[n].p,defense))
      }
      tap()
      const landed=new Map()
      for(let n=1;n<=ticks;n++){
        step(1)
        for(const e of [a,b])if(!landed.has(e)&&e.launchedUntil>g.time)landed.set(e,g.time)
        if(speed&&!landed.has(a))travel(a,{x:-dy*side,y:dx*side},speed/30)
      }
      close(u,after.plan.dash.to)
      for(const e of [a,b])assert.equal(landed.get(e),after.contacts.get(e)?.at,JSON.stringify({x,y,i,side,speed}))
    }
  }
  assert.ok(turns>40)
})
