import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {flashLanding} from '../web/common.js'
import {slingPreview} from '../web/sling-aim.js'
import {piercingForecast,piercingCaption} from '../web/shot-forecast.js'
import {requestSkill} from '../web/skill-buffer.js'

const east={x:1,y:0},north={x:0,y:-1}
const ticks=t=>Math.round(30*t)
function scene(){
  const g=new Match(heroes.find(h=>h.id===153),{leadAim:true,autoAttack:false,portraits:true})
  g.wave=Infinity
  g.bot=g.defend=g.playerActions=()=>{}
  const u=g.player,[a,b]=g.heroes.slice(5)
  Object.assign(u,{x:50,y:50,face:east,ranks:[0,1,0]})
  Object.assign(a,{x:56,y:50,revealed:20})
  Object.assign(b,{x:58,y:50,revealed:20})
  const hold=(v=east)=>Object.assign(g.input,{preview:v,shape:shape(u.hero,1)})
  hold()
  const step=n=>{while(n-->0)g.tick(1/30)}
  const preview=(flash,hidden=e=>g.concealed(e,u.team))=>slingPreview(g,flash,hidden)
  const fire=(v=east)=>{
    g.input.preview=null
    assert.ok(g.cast(u,1,v))
  }
  return {g,u,a,b,preview,hold,step,fire}
}

test('Sling keeps the first hero, skips spent minions and freezes power at cast',()=>{
  const {g,u,a,b,preview,step,fire}=scene()
  const m={kind:'minion',team:a.team,hp:2000,max:2000,x:52,y:50}
  g.units.push(m)
  const seed=g.seed,hp=a.hp
  const {contacts,guide}=preview()
  assert.equal(guide.reach,6)
  assert.deepEqual(contacts.map(h=>[h.target.x,ticks(h.at)]),[[52,4],[56,11]])
  const hit=piercingForecast(g,u,contacts[1])
  assert.equal(g.seed,seed)
  assert.ok(!m.dagger&&!a.dagger)
  fire()
  u.bonus={...u.bonus,attack:300}
  for(let i=0;i<11;i++){
    const p=preview(),h=p.contacts.at(-1)
    assert.equal(!!p.draw,i<3)
    assert.equal(p.contacts.length,i<4?2:1)
    assert.equal(h.target,a)
    assert.equal(ticks(h.at),11)
    assert.equal(piercingForecast(g,u,h).hpLoss,hit.hpLoss)
    step(1)
  }
  assert.equal(preview(),undefined)
  assert.ok(m.dagger&&a.dagger&&!b.dagger)
  assert.equal(Math.round(hp-a.hp),Math.round(hit.hpLoss))
})

test('Sling only shortens the guide for visible heroes present at impact',()=>{
  const {g,u,a,b,preview,fire,step}=scene()
  assert.equal(preview(null,e=>e===a).guide.reach,8)
  assert.equal(preview(null,e=>e===a||e===b).contacts.length,0)
  a.recall=.3
  assert.equal(preview().contacts[0].target,b)
  a.recall=0
  a.untargetableUntil=12/30
  const hit=preview().contacts[0]
  assert.equal(hit.target,a)
  assert.equal(ticks(hit.at),12)
  g.input.cancel=true
  assert.equal(preview(),undefined)
  g.input.cancel=false
  fire()
  step(11)
  assert.ok(!a.dagger)
  step(1)
  assert.ok(a.dagger&&!b.dagger)
})

test('Sling reports protection and direct KOs without counting the delayed burst',()=>{
  for(const [key,caption] of [['immune','Physical'],['invulnerable','Immune'],['shroud','Shroud'],['shield','Shielded'],['hp','0.37s · KO']]){
    const {g,u,a,b,preview,fire,step}=scene()
    a[key]=key==='shield'?1000:1
    if(key==='shield')a.shieldUntil=1
    const hp=a.hp
    const [h]=preview().contacts
    assert.equal(h.target,a)
    assert.equal(piercingCaption(h,piercingForecast(g,u,h),g.time),'Sling · '+caption)
    fire()
    step(17)
    assert.equal(a.hp,key==='hp'?0:hp,key)
    assert.ok(!b.dagger)
  }
})

test('Flash moves a drawing Sling without turning it and cannot move a released dagger',()=>{
  const {g,u,a,preview,fire,step}=scene()
  u.common='flash'
  const landing=flashLanding(u,north)
  a.y=landing.y
  fire()
  step(1)
  const p=preview(landing)
  assert.equal(p.contacts[0].target,a)
  assert.deepEqual(p.v,east)
  assert.ok(g.useCommon(u,north))
  step(2)
  assert.equal(preview(flashLanding(u,east)).origin.x,50)
  step(8)
  assert.ok(a.dagger)
})

test('an interrupted Sling drops its marker and a buffered one includes the remaining lock',()=>{
  const {g,u,preview,step}=scene()
  u.stun=.2
  const [hit]=preview().contacts
  assert.equal(ticks(hit.at),17)
  g.input.preview=null
  assert.ok(requestSkill(g,1,east))
  step(6)
  assert.equal(ticks(preview().contacts[0].at),17)
  u.silence=g.time+1/30
  assert.ok(preview()?.draw)
  u.silence=1
  assert.equal(preview(),undefined)
  step(1)
  assert.equal(g.daggers.length,0)
})

test('Sling leads a visible runner on taps and locks while leaving drags and portraits alone',()=>{
  const {g,u,a,b,preview,hold,fire,step}=scene()
  b.x=70
  a.x=55
  a.observed={life:a.life,x:a.x,y:a.y,dx:0,dy:1,speed:7,at:g.time}
  assert.equal(preview().contacts.length,0)
  const aim=()=>g.resolveCast(u,1).v
  const v=aim()
  assert.ok(v.y>.2)
  assert.ok(g.lockHero(a))
  assert.deepEqual(aim(),v)
  assert.deepEqual(g.resolveCast(u,1,east).v,east)
  assert.equal(g.resolveCast(u,1,null,a).v.y,0)
  g.settings.leadAim=false
  assert.equal(aim().y,0)
  g.settings.leadAim=true
  hold(v)
  const p=preview(),n=ticks(p.contacts[0].at)
  assert.equal(p.trails[0].target,a)
  fire(null)
  for(let i=1;i<=n;i++){
    step(1)
    if(i<n){
      assert.ok(!a.dagger)
      a.y+=7/30
    }
  }
  assert.ok(a.dagger)
})

test('a tap on an overlapping hero preserves a real direction',()=>{
  const {g,u,a}=scene()
  a.x=u.x
  assert.deepEqual(g.resolveCast(u,1).v,east)
  assert.deepEqual(g.resolveCast(u,1,{x:0,y:0}).v,east)
})

test('a visible hero can block the led throw and a hidden one cannot steer it',()=>{
  const {g,u,a,b}=scene()
  a.x=55
  a.observed={life:a.life,x:a.x,y:a.y,dx:0,dy:1,speed:7,at:g.time}
  assert.ok(g.lockHero(a))
  const aim=()=>g.resolveCast(u,1).v
  const free=aim()
  assert.ok(free.y>.2)
  Object.assign(b,{x:52,y:51,invulnerable:1})
  assert.equal(aim().y,0)
  const concealed=g.concealed.bind(g)
  g.concealed=(e,team)=>e===b||concealed(e,team)
  assert.deepEqual(aim(),free)
})

test('an airborne Sling shows the last rear contact and resolves a diagonal tie in unit order',()=>{
  const {a,b,preview,step,fire}=scene()
  const v={x:.6,y:.8}
  a.x=b.x=70
  fire(v)
  step(8)
  for(const [e,side] of [[a,1.5],[b,-1.5]]){
    e.x=50+1.5*v.x-side*v.y
    e.y=50+1.5*v.y+side*v.x
  }
  const [h]=preview().contacts
  assert.ok(h.target===a)
  assert.equal(ticks(h.at),9)
  step(1)
  assert.ok(a.dagger&&!b.dagger)
})
