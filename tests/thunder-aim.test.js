import test from 'node:test'
import assert from 'node:assert/strict'
import {dashGuide} from '../web/dash.js'
import {travel} from '../web/nav.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {thunderGuide} from '../web/thunder-aim.js'
import {shape} from '../web/aim.js'
import {cancelCastRequest,requestSkill} from '../web/skill-buffer.js'
const east={x:1,y:0}
function setup(d=5){
  const g=new Match(heroes.find(h=>h.id===537),{leadAim:true,autoAttack:false})
  const u=g.player,e=g.heroes[5]
  g.time=30
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  Object.assign(u,{x:50,y:48,ranks:[1,1,1],common:'flash',nextShop:100})
  Object.assign(e,{x:50+d,y:48,hp:5000,max:5000,shield:0,revealed:100,nextShop:100,hero:heroes[1],baseDefense:null,bonus:{}})
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const hold=(aim=east)=>Object.assign(g.input,{shape:shape(u.hero,0),preview:aim,dashPath:dashGuide(g,u,0,aim,true)})
  const release=(aim=g.input.preview)=>{
    g.input.preview=null
    return requestSkill(g,0,aim)
  }
  const guide=(hidden=new Set())=>thunderGuide(g,hidden)
  return {g,u,e,step,hold,release,guide}
}

test('Thunderblaze shows rear, side and front contacts beyond the dash endpoint',()=>{
  for(const [d,y,n] of [[-.5,-1.5,1],[-.501,0,0],[5,1.51,0],[5,1.5,3],[7.02,-1.5,6],[7.021,0,0]]){
    const {u,e,step,hold,release,guide}=setup(d)
    e.y+=y
    hold()
    const view=guide(),target=view.contacts.get(e)
    assert.equal(view.frames.at(-1).n,6)
    assert.equal(target?.at,n?30+n/30:undefined)
    assert.equal(guide(new Set([e])).contacts.size,0)
    assert.ok(release())
    step(n?n-1:6)
    assert.equal(e.hp,5000)
    if(!n)continue
    assert.equal(guide().contacts.get(e).at,target.at)
    step()
    assert.equal(e.hp,target.remaining)
    assert.equal(guide(),undefined)
    step(6-n)
    assert.equal(e.hp,target.remaining)
    assert.equal(u.x,view.plan.to.x)
  }
})

test('the same held, queued and active magic impact survives physical immunity and respects Shroud',()=>{
  for(const block of [true,false]){
    const {g,u,e,step,hold,release,guide}=setup()
    u.silence=g.time+.3
    if(block)e.shroud=31
    else e.immune=31
    hold()
    const b=guide().contacts.get(e)
    assert.equal(b.at,30.4)
    assert.equal(!!b.blocked,block)
    assert.ok(release())
    for(let j=0;j<12;j++){
      const active=guide().contacts.get(e)
      assert.equal(active.at,b.at)
      assert.equal(active.remaining,b.remaining)
      step()
    }
    assert.equal(e.hp,b.remaining)
    assert.equal(e.hp===5000,block)
  }
})

test('a free second Thunderblaze prices both tower penalties from their own contact positions',()=>{
  const {g,u,e,hold,release,step,guide}=setup()
  const v={x:Math.SQRT1_2,y:-Math.SQRT1_2}
  Object.assign(u,{x:52,y:50})
  Object.assign(e,{x:52+v.x*7.02,y:50+v.y*7.02})
  assert.ok(g.cast(u,0,v))
  u.resolve=6
  u.mana=0
  hold(v)
  const b=guide().contacts.get(e)
  assert.equal(b.at,30+7/30)
  assert.ok(release())
  assert.equal(guide().contacts.get(e).remaining,b.remaining)
  step(6)
  assert.equal(u.resolve,0)
  assert.equal(e.hp,4820)
  step()
  assert.equal(e.hp,b.remaining)
  assert.equal(e.hp,4640)
})

test('lead aim can catch a late sidestep or show an opponent moving clear',()=>{
  for(const [y,dy] of [[1.7,-1],[1.4,1]]){
    const {g,u,e,hold,step,release,guide}=setup()
    e.y+=y
    e.observed={life:e.life,x:e.x,y:e.y,at:g.time,speed:3,dx:0,dy}
    hold()
    const view=guide(),b=view.contacts.get(e)
    assert.equal(view.trails[0].inside,dy<0)
    assert.ok(release())
    for(let n=1;n<=6;n++){
      step()
      if(b&&g.time===b.at)assert.equal(e.hp,b.remaining)
      travel(e,{x:0,y:dy},.1)
    }
    assert.equal(e.hp<5000,dy<0)
  }
})

test('held and queued Thunderblaze start at the last walking step before silence ends',()=>{
  const {g,u,e,hold,step,release,guide}=setup()
  e.y+=2
  u.silence=g.time+.3
  g.input.move={x:0,y:1}
  hold()
  const {plan,contacts}=guide()
  assert.ok(plan.origin.y>u.y)
  assert.equal(u.y,48)
  const hit=contacts.get(e)
  assert.ok(release())
  for(let n=0;n<9;n++){
    assert.ok(Math.abs(guide().plan.origin.y-plan.origin.y)<1e-8)
    step()
  }
  assert.ok(Math.abs(u.lightningDash.start.y-plan.origin.y)<1e-8)
  assert.equal(guide().contacts.get(e).at,hit.at)
  step(3)
  assert.equal(e.hp,hit.remaining)
})

test('a spell shield spent in the first dash still protects against the free follow-up',()=>{
  const {g,u,e,hold,release,step,guide}=setup()
  e.shroud=31
  assert.ok(g.cast(u,0,east))
  u.resolve=6
  u.mana=0
  hold()
  assert.equal(guide().contacts.get(e).blocked,'Immune')
  assert.equal(e.shroud,31)
  assert.ok(release())
  step(6)
  assert.equal(e.shroud,0)
  assert.equal(guide().contacts.get(e).blocked,'Immune')
  step()
  assert.equal(e.hp,5000)
  assert.equal(guide(),undefined)
})

test('show only visible targets and drop cancelled, stale or expired queued previews',()=>{
  const {g,u,e,hold,release,guide}=setup()
  const second=g.heroes[6]
  Object.assign(second,{x:55,y:49,hp:5000,revealed:100})
  e.teleportGuards=1
  u.silence=g.time+.3
  hold()
  assert.match(guide().hint,/\+1 hero/)
  assert.equal(guide().contacts.get(e).label,'Guarded')
  const solo=guide(new Set([second]))
  assert.equal(solo.contacts.size,1)
  assert.doesNotMatch(solo.hint,/hero/)
  g.input.cancel=true
  assert.equal(guide(),undefined)
  g.input.cancel=false
  assert.ok(release())
  const q=g.input.bufferedSkill
  q.life--
  assert.equal(guide(),undefined)
  q.life++
  assert.ok(guide())
  q.until=g.time+.1
  assert.equal(guide(),undefined)
  assert.ok(cancelCastRequest(g,q))
  assert.equal(guide(),undefined)
})

test('a queued tap respects movement at release and falls back to facing on an overlapping target',()=>{
  for(const moving of [true,false]){
    const {g,u,e,step,guide}=setup(moving?5:0)
    const side=g.heroes[6]
    Object.assign(side,{x:50,y:51,hp:5000,max:5000,revealed:100,nextShop:100})
    u.silence=g.time+.2
    u.face=east
    g.settings.dashAim=moving?'move':'target'
    assert.ok(requestSkill(g,0,null,null,null,{x:.5,y:0}))
    const b=guide()
    assert.deepEqual(b.plan.dash.dir,east)
    assert.ok(b.contacts.has(e))
    assert.ok(!b.contacts.has(side))
    step(6)
    assert.deepEqual(u.lightningDash.dir,east)
    step(6)
    assert.equal(side.hp,5000)
    assert.equal(e.hp,b.contacts.get(e).remaining)
  }
})
