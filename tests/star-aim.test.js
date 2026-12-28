import test from 'node:test'
import assert from 'node:assert/strict'
import {travel} from '../web/nav.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dashGuide} from '../web/dash.js'
import {starGuide} from '../web/star-aim.js'
import {shape} from '../web/aim.js'
import {cancelCastRequest,requestSkill} from '../web/skill-buffer.js'
const east={x:1,y:0}
function setup(d=5){
  const g=new Match(heroes.find(h=>h.id===538),{leadAim:true,autoAttack:false})
  const u=g.player,e=g.heroes[5]
  g.time=30
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  Object.assign(u,{x:50,y:48,ranks:[1,1,1],common:'flash',nextShop:100})
  Object.assign(e,{x:50+d,y:48,hp:5000,max:5000,shield:0,revealed:100,nextShop:100,hero:heroes[1],baseDefense:null,bonus:{}})
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const hold=(aim=east)=>Object.assign(g.input,{shape:shape(u.hero,2),preview:aim,dashPath:dashGuide(g,u,2,aim,true)})
  const release=(aim=g.input.preview)=>{
    g.input.preview=null
    return requestSkill(g,2,aim)
  }
  const guide=(hidden=new Set())=>starGuide(g,hidden)
  return {g,u,e,step,hold,release,guide}
}

test('Starburn per-pass history, four stabs and actual landing',()=>{
  for(const [x,y,count] of [[-1,2,2],[-1.01,0,0],[2.99,0,2],[3,2,6],[5,0,6],[8,2,6],[8.01,0,0],[6,2.01,0]]){
    const {u,e,step,hold,release,guide}=setup(x)
    e.y+=y
    hold()
    const b=guide().contacts.get(e)
    assert.equal(b?.count??0,count)
    assert.equal(guide(new Set([e])).contacts.size,0)
    assert.ok(release())
    for(let n=1;n<=39;n++){
      const view=guide()?.contacts.get(e)
      step()
      if(view)assert.equal(view.remaining,b.remaining)
      if(view&&view.at<=30+n/30)assert.equal(e.hp,view.events[0].hp)
    }
    assert.equal(e.hp,b?.remaining??5000)
    assert.equal(guide(),undefined)
    assert.equal(u.x,50)
  }
})

test('a wall redirects the landing, all four stabs and the return together',()=>{
  const {u,e,hold,guide,release,step}=setup()
  Object.assign(u,{x:51,y:50})
  Object.assign(e,{x:53,y:50})
  hold()
  const w=guide(),{star}=w.plan
  assert.ok(star.length<5)
  assert.ok(star.dir.y>0)
  const b=w.contacts.get(e)
  assert.equal(b.count,6)
  assert.ok(release())
  assert.deepEqual(u.star.tip,star.tip)
  assert.deepEqual(u.star.dir,star.dir)
  step(40)
  assert.equal(e.hp,b.remaining)
})

test('queued Starburn uses Cloudchaser landing and counts only its own damage',()=>{
  for(const shield of [0,250]){
    const {g,u,e,step,hold,guide,release}=setup(8)
    Object.assign(e,{shield,shieldUntil:32})
    assert.ok(g.cast(u,1,east))
    hold()
    assert.equal(g.input.dashPath.origin.x,54)
    const w=guide(),b=w.contacts.get(e)
    assert.equal(w.plan.star.tip.x,61)
    assert.equal(b.at,30.9)
    assert.equal(b.count,6)
    assert.equal(b.absorbed,shield)
    assert.ok(!u.cloudStrike.seen.has(e))
    assert.ok(release())
    assert.ok(guide().plan.queued)
    for(let j=1;j<=27;j++){
      const current=guide().contacts.get(e)
      assert.equal(current.at,b.at)
      assert.equal(current.label,b.label)
      assert.equal(current.remaining,b.remaining)
      step()
      if(j===26)assert.equal(b.label,'×6 · −'+Math.round(e.hp-b.remaining)+' HP')
    }
    assert.equal(u.star.origin.x,54)
    step(26)
    assert.equal(e.hp,b.remaining)
  }
})

test('project only the visible stride, pausing for the launch until walking resumes',()=>{
  for(const boots of [0,1422])for(const cloud of [true,false]){
    const {g,u,e,step,hold,guide,release}=setup(cloud?8:5)
    e.y-=4
    e.boots=boots
    e.observed={life:e.life,x:e.x,y:e.y,at:g.time,speed:5,dx:0,dy:1}
    if(cloud)assert.ok(g.cast(u,1,east))
    hold()
    const b=guide().contacts.get(e)
    assert.equal(b.launch,true)
    assert.equal(b.count,6)
    assert.deepEqual(guide(new Set([e])).trails,[])
    g.settings.leadAim=false
    assert.equal(guide().contacts.size,0)
    g.settings.leadAim=true
    assert.ok(release())
    let first
    for(let n=1;n<=52;n++){
      step()
      if(!first&&e.stun>g.time)first=g.time
      if(!(e.stun>g.time))travel(e,{x:0,y:1},5/30*(e.featherSlow>g.time?1-e.featherRate:1))
    }
    assert.equal(first,b.at)
    assert.equal(e.hp,b.remaining)
  }
})

test('late entry on the last open tick hits once, a step later misses the pass',()=>{
  for(const n of [20,21,38,39]){
    const {e,step,guide,release}=setup(1)
    e.y+=2.01
    assert.ok(release(east))
    step(n-1)
    e.y-=.01
    const b=guide()?.contacts.get(e)
    if(n===39)assert.equal(b,undefined)
    else{
      assert.equal(b.at,30+(n===21?33:n)/30)
      assert.equal(b.count,n===20?2:1)
    }
    step(40-n)
    assert.equal(e.hp,b?.remaining??5000)
  }
})

test('Shroud can block the opening and still leave stabs and the return',()=>{
  const {e,guide,hold,release,step}=setup()
  e.shroud=32
  hold()
  const b=guide().contacts.get(e)
  assert.match(guide().hint,/Shroud · Hit in/)
  assert.equal(b.count,5)
  assert.equal(e.shroud,32)
  assert.ok(release())
  step(40)
  assert.equal(e.hp,b.remaining)
})

test('early Spin immediately clears the outstanding Starburn contacts',()=>{
  const {u,g,e,step,guide,release}=setup()
  assert.ok(release(east))
  step(16)
  assert.equal(guide().contacts.get(e).count,5)
  assert.ok(g.cast(u,2,east))
  assert.equal(guide(),undefined)
})

test('hidden, unavailable, cancelled and expired casts leave no target hints',()=>{
  const {g,u,hold,guide,release}=setup()
  hold()
  g.input.cancel=true
  assert.equal(guide(),undefined)
  g.input.cancel=false
  u.silence=32
  assert.equal(guide(),undefined)
  u.silence=30.2
  assert.ok(release())
  const q=g.input.bufferedSkill
  assert.ok(guide().plan.queued)
  q.until=30.1
  assert.equal(guide(),undefined)
  assert.ok(cancelCastRequest(g,q))
  assert.equal(guide(),undefined)
})

test('Cloudchaser slow expires on schedule during a launch, letting a runner dodge the return',()=>{
  const {g,u,e,step,hold,guide,release}=setup(7)
  e.y-=.24
  const dir={x:Math.SQRT1_2,y:Math.SQRT1_2}
  e.observed={life:e.life,x:e.x,y:e.y,at:g.time,speed:3.3,dx:dir.x,dy:dir.y}
  assert.ok(g.cast(u,1,east))
  hold()
  const b=guide().contacts.get(e)
  assert.equal(b.count,5)
  assert.equal(b.events.at(-1).hit.name,'Stab')
  assert.ok(release())
  for(let n=1;n<=52;n++){
    step()
    if(!(e.stun>g.time))travel(e,dir,.11*(e.featherSlow>g.time?1-e.featherRate:1))
  }
  assert.equal(e.hp,b.remaining)
})
