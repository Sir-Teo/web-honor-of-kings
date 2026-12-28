import test from 'node:test'
import assert from 'node:assert/strict'
import {travel} from '../web/nav.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {moonGuide} from '../web/moon-aim.js'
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
  const hold=(aim=east)=>Object.assign(g.input,{shape:shape(u.hero,0),preview:aim})
  const release=(aim=g.input.preview)=>{
    g.input.preview=null
    return requestSkill(g,0,aim)
  }
  const guide=(hidden=new Set())=>moonGuide(g,hidden)
  return {g,u,e,step,hold,release,guide}
}

test('Moonslash predicts both contact windows without spending them',()=>{
  for(const [x,y] of [[0,-1.5],[3,0],[5.5,1.5],[5.51,0],[3,1.51],[-.01,0]]){
    const {e,step,hold,release,guide}=setup(x)
    e.y+=y
    hold()
    const b=guide().contacts.get(e)
    assert.equal(!!b,x>=0&&x<=5.5&&Math.abs(y)<=1.5)
    assert.ok(release())
    if(!b){
      step(17)
      assert.equal(e.hp,5000)
      continue
    }
    assert.equal(b.count,2)
    assert.ok(b.launch)
    assert.equal(b.at,30.1)
    step(2)
    assert.equal(guide().contacts.get(e).at,b.at)
    step()
    assert.equal(e.hp,b.events[0].hp)
    const next=guide().contacts.get(e)
    assert.equal(next.at,30+11/30)
    assert.equal(next.count,1)
    assert.equal(next.launch,false)
    step(8)
    assert.equal(e.hp,b.remaining)
    assert.equal(guide(),undefined)
    step(6)
    assert.equal(e.hp,b.remaining)
  }
})

test('a launch holds a runner for the second strike and immunity lets them leave',()=>{
  for(const resist of [false,true]){
    const {g,e,step,hold,release,guide}=setup(3)
    e.y+=1.2
    e.observed={life:e.life,x:e.x,y:e.y,at:g.time,speed:3,dx:0,dy:1}
    if(resist)e.indomitable=31
    hold()
    const b=guide().contacts.get(e)
    assert.equal(b.count,resist?1:2)
    assert.ok(release())
    for(let n=1;n<=17;n++){
      step()
      if(!(e.stun>g.time))travel(e,{x:0,y:1},.1)
    }
    assert.equal(e.hp,b.remaining)
  }
})

test('a runner can enter on the last tick of either cut',()=>{
  for(const [y,n,count] of [[2.2,8,2],[2.3,11,1],[3,16,1],[3.1,0,0]]){
    const {g,e,step,hold,release,guide}=setup(3)
    e.y+=y
    e.observed={life:e.life,x:e.x,y:e.y,at:g.time,speed:3,dx:0,dy:-1}
    hold()
    const b=guide().contacts.get(e)
    assert.equal(b?.at,n?30+n/30:undefined)
    assert.equal(b?.count??0,count)
    assert.ok(release())
    for(let j=1;j<=17;j++){
      step()
      if(j<n||!n)assert.equal(e.hp,5000)
      if(!(e.stun>g.time))travel(e,{x:0,y:-1},.1)
    }
    assert.equal(e.hp,b?.remaining??5000)
  }
})

test('the first cut spends Shroud and the second hits the resulting shield',()=>{
  const {e,step,hold,release,guide}=setup(3)
  e.shroud=31
  hold()
  const hit=guide().contacts.get(e)
  assert.match(guide().hint,/Shroud · Hit in 0\.4s/)
  assert.equal(hit.events[0].blocked,'Shroud')
  assert.equal(hit.events[1].blocked,undefined)
  assert.equal(hit.events[1].hpLoss,0)
  assert.equal(hit.label,'Shielded')
  assert.equal(e.shroud,31)
  assert.ok(release())
  step(3)
  assert.ok(e.shield>0)
  const start=e.shield
  assert.equal(guide().contacts.get(e).label,'Shielded')
  step(8)
  assert.equal(e.hp,hit.remaining)
  assert.equal(start-e.shield,hit.events[1].damage)
})

test('the return point sets the origin for both cuts on queued release',()=>{
  const {g,u,e,step,hold,release,guide}=setup(4)
  assert.ok(g.cast(u,2,{x:-1,y:0}))
  step(34)
  assert.ok(u.star.returning)
  hold()
  const hit=guide().contacts.get(e)
  assert.equal(hit.count,2)
  assert.equal(hit.at,30+42/30)
  assert.ok(release())
  for(let n=0;n<5;n++){
    assert.equal(guide().contacts.get(e).at,hit.at)
    step()
  }
  step(11)
  assert.equal(e.hp,hit.remaining)
})

test('queued casts can be cancelled and hide an unseen target',()=>{
  const {g,u,e,hold,guide,release}=setup()
  u.silence=g.time+.2
  hold()
  assert.equal(guide().contacts.size,1)
  assert.equal(guide(new Set([e])).contacts.size,0)
  assert.ok(release())
  assert.ok(guide().plan.queued)
  assert.ok(cancelCastRequest(g,g.input.bufferedSkill))
  assert.equal(guide(),undefined)
})

test('a queued Moonslash accounts for the pending Cloudchaser without counting dash damage in its own label',()=>{
  for(const [defense,label] of [['none','Launch · −360 HP'],['shield','Launch · −290 HP'],['shroud','Shielded'],['immune','Launch · Immune']]){
    const {g,u,e,step,hold,release,guide}=setup(6)
    if(defense==='shield')Object.assign(e,{shield:250,shieldUntil:31})
    if(defense==='shroud')e.shroud=31
    if(defense==='immune')e.immune=31
    assert.ok(g.cast(u,1,east))
    hold()
    const b=guide().contacts.get(e)
    assert.equal(b.label,label,defense)
    assert.equal(b.at,30.5)
    assert.equal(e.hp,5000)
    assert.ok(!u.cloudStrike.seen.has(e))
    if(defense==='shield')assert.equal(b.absorbed,250)
    assert.ok(release())
    for(let n=0;n<15;n++){
      const current=guide().contacts.get(e)
      assert.equal(current.at,b.at)
      assert.equal(current.remaining,b.remaining,defense+' tick '+n)
      step()
    }
    step(8)
    assert.equal(e.hp,b.remaining)
  }
})

test('the dash slow can keep a runner inside the first cut and the launch sets up the second',()=>{
  const {g,u,e,step,hold,release,guide}=setup(6)
  e.y+=.14
  e.observed={life:e.life,x:e.x,y:e.y,at:g.time,speed:3,dx:0,dy:1}
  assert.ok(g.cast(u,1,east))
  hold()
  const b=guide().contacts.get(e)
  assert.equal(b.count,2)
  assert.equal(b.launch,true)
  assert.ok(release())
  for(let n=1;n<=23;n++){
    step()
    if(!(e.stun>g.time))travel(e,{x:0,y:1},.1*(e.featherSlow>g.time?1-e.featherRate:1))
  }
  assert.equal(e.hp,b.remaining)
})

test('a dash that will already defeat the target leaves no Moonslash damage or launch marker',()=>{
  const {g,u,e,hold,guide}=setup(6)
  e.hp=50
  assert.ok(g.cast(u,1,east))
  hold()
  assert.equal(guide().contacts.size,0)
})

test('a queued tap in Group aim keeps the same arc at release and leaves a manual drag unchanged',()=>{
  for(const manual of [false,true]){
    const {g,u,e,step,guide}=setup(4)
    const other=g.heroes[6]
    Object.assign(other,{x:54,y:50,hp:5000,max:5000,nextShop:100,revealed:100})
    u.silence=30.2
    g.settings.groupAim=true
    assert.ok(requestSkill(g,0,manual?east:null))
    const view=guide()
    assert.ok(view.contacts.has(e))
    assert.equal(view.contacts.has(other),!manual)
    step(6)
    assert.deepEqual(guide().plan.v,view.plan.v)
    step(11)
    assert.equal(e.hp,view.contacts.get(e).remaining)
    assert.equal(other.hp<5000,!manual)
  }
})
