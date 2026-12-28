import test from 'node:test'
import assert from 'node:assert/strict'
import {skillPath} from '../web/movement-preview.js'
import {dashGuide} from '../web/dash.js'
import {travel} from '../web/nav.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {cloudGuide} from '../web/cloud-aim.js'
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
  const hold=(aim=east)=>Object.assign(g.input,{shape:shape(u.hero,1),preview:aim,dashPath:dashGuide(g,u,1,aim,true)})
  const release=(aim=g.input.preview)=>{
    g.input.preview=null
    return requestSkill(g,1,aim)
  }
  const guide=(hidden=new Set())=>cloudGuide(g,hidden)
  return {g,u,e,step,hold,release,guide}
}

test('Cloudchaser trail, forward slash, corners and charge',()=>{
  for(const [charge,x,y,n] of [[0,-3,1.5,1],[0,1,2,0],[0,7,2.5,11],[0,9,2.5,12],[0,9.01,0,0],[1,10,2.5,12],[1,10.01,0,0],[1,3,0,7]]){
    const {g,u,e,step,hold,release,guide}=setup(x)
    e.y+=y
    if(charge)u.chargingAt=g.time-1.5
    hold()
    const view=guide(),target=view.contacts.get(e)
    assert.equal(view.frames.at(-1).n,17)
    assert.equal(target?.at,n?30+n/30:undefined)
    assert.equal(guide(new Set([e])).contacts.size,0)
    assert.ok(release())
    for(let tick=1;tick<=17;tick++){
      if(n&&tick<=n)assert.equal(guide().contacts.get(e).at,target.at)
      step()
      assert.equal(e.hp,n&&tick>=n?target.remaining:5000)
    }
    assert.equal(guide(),undefined)
    assert.equal(u.x,view.plan.to.x)
  }
})

test('forecast motion into the lingering slash, even after the caster stops',()=>{
  const {g,u,e,step,hold,release,guide}=setup(5)
  e.y+=4
  e.observed={life:e.life,x:e.x,y:e.y,at:g.time,speed:3,dx:0,dy:-1}
  hold()
  const b=guide().contacts.get(e)
  assert.equal(b.at,30+16/30)
  assert.ok(release())
  for(let n=1;n<=16;n++){
    assert.equal(e.hp,5000)
    step()
    if(n===12)assert.equal(u.sweepDash,null)
    travel(e,{x:0,y:-1},.1)
  }
  assert.equal(e.hp,b.remaining)
  assert.equal(guide(),undefined)
})

test('a queued tap can hit after silence, or be withdrawn without spending charge',()=>{
  const {g,u,e,step,hold,release,guide}=setup(7)
  g.input.move={x:0,y:1}
  u.silence=g.time+.3
  e.y+=3
  hold()
  const preview=guide()
  assert.ok(preview.plan.origin.y>48)
  assert.ok(release())
  assert.equal(guide().plan.origin.y,preview.plan.origin.y)
  assert.ok(cancelCastRequest(g,g.input.bufferedSkill))
  assert.equal(guide(),undefined)
  assert.ok(requestSkill(g,1))
  const b=guide().contacts.get(e)
  assert.equal(b.at,30+20/30)
  step(19)
  assert.equal(e.hp,5000)
  step()
  assert.equal(e.hp,b.remaining)
})

test('a Starburn return shares the same landing across the held reticle, queue, tower warning and live dash',()=>{
  const {g,u,e,step,hold,release,guide}=setup(7)
  assert.ok(g.cast(u,2,{x:-1,y:0}))
  step(34)
  assert.ok(u.star.returning)
  assert.ok(u.x<49)
  hold()
  const view=guide(),b=view.contacts.get(e)
  assert.equal(view.plan.wait,5)
  assert.equal(view.plan.origin.x,50)
  assert.equal(view.plan.to.x,54)
  assert.deepEqual(g.input.dashPath.origin,view.plan.origin)
  assert.equal(skillPath(g).steps[0].x,50)
  assert.ok(release())
  for(let i=0;i<5;i++){
    assert.equal(guide().contacts.get(e).at,b.at)
    assert.deepEqual(skillPath(g).end,view.plan.to)
    step()
  }
  assert.equal(u.cloudStrike.wave.p.x,50)
  step(10)
  assert.equal(e.hp,5000)
  step()
  assert.equal(e.hp,b.remaining)
})

test('a single contact at the transition reports physical immunity and slowing separately',()=>{
  for(const [effect,slowed,damaged] of [['immune',true,false],['indomitable',false,true],
    ['shroud',false,false],['invulnerable',false,false],['none',true,true]]){
    const {u,e,step,hold,release,guide}=setup(3.7)
    u.ranks[1]=3
    if(effect!=='none')e[effect]=31
    hold()
    const view=guide(),b=view.contacts.get(e)
    assert.equal(view.frames.filter(f=>f.n===11).length,2)
    assert.equal(b.at,30+11/30)
    assert.equal(b.slow,slowed?21:0,effect)
    assert.equal(view.description.includes('Slow 21%'),slowed)
    assert.equal(e.featherSlow>30,false)
    assert.ok(release())
    step(11)
    assert.equal(e.featherSlow>30,slowed,effect)
    assert.equal(e.hp<5000,damaged)
    assert.equal(e.hp,b.remaining)
    assert.equal(guide(),undefined)
    step(6)
    assert.equal(e.hp,b.remaining)
  }
})

test('a tap on a coincident target keeps the spear axis and ignores bystanders outside the trail',()=>{
  const {g,u,e,step,guide}=setup(0)
  const side=g.heroes[6]
  Object.assign(side,{x:50,y:51,hp:5000,max:5000,revealed:100,nextShop:100})
  u.face=east
  u.silence=g.time+.2
  assert.ok(requestSkill(g,1))
  const view=guide()
  assert.deepEqual(view.plan.dash.v,east)
  assert.ok(view.contacts.has(e))
  assert.ok(!view.contacts.has(side))
  step(6)
  assert.deepEqual(u.cloudStrike.v,east)
  step(17)
  assert.equal(side.hp,5000)
  assert.equal(e.hp,view.contacts.get(e).remaining)
})
