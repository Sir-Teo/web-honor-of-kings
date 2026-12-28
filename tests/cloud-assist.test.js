import test from 'node:test'
import assert from 'node:assert/strict'
import {dist} from '../web/kits.js'
import {shape} from '../web/aim.js'
import {dashGuide} from '../web/dash.js'
import {skillPath} from '../web/movement-preview.js'
import {enemyRanges} from '../web/tower-route.js'
import {crossesRing} from '../web/ground-route.js'
import {travel,open,clearLine} from '../web/nav.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {cloudGuide} from '../web/cloud-aim.js'
import {requestSkill} from '../web/skill-buffer.js'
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
  const guide=(hidden=new Set())=>cloudGuide(g,hidden)
  const preview=aim=>{
    const {v,target}=g.resolveCast(u,1,aim)
    Object.assign(g.input,{preview:v,castTarget:target,shape:shape(u.hero,1),dashPath:dashGuide(g,u,1,v,!!aim)})
    return guide()
  }
  return {g,u,e,step,guide,preview}
}

function runner(g,e,dx,dy,speed){
  e.observed={life:e.life,x:e.x,y:e.y,at:g.time,speed,dx,dy}
}

test('the wide Cloudchaser slash catches the runner even if they suddenly stop',()=>{
  for(const stop of [false,true])for(const full of [false,true]){
    const {g,u,e,guide,step}=setup(6)
    if(full)u.chargingAt=g.time-1.5
    runner(g,e,0,1,10)
    const {v}=g.resolveCast(u,1)
    assert.ok(v.y>0)
    assert.deepEqual(g.resolveCast(u,1,east).v,east)
    assert.ok(g.cast(u,1))
    const b=guide().contacts.get(e)
    assert.equal(b.at,30+11/30)
    assert.equal(b.slow,15)
    for(let i=1;i<=19;i++){
      step()
      if(!stop)travel(e,{x:0,y:1},10/30)
    }
    assert.equal(e.hp,b.remaining)
    assert.ok(e.featherSlow>g.time)
  }
})

test('lead respects direct hits, low confidence, joystick input and tower danger',()=>{
  for(const mode of ['enough','stale','off','move','tower']){
    const {g,u,e}=setup(6)
    runner(g,e,0,1,mode==='enough'?5:10)
    if(mode==='stale')e.observed.at-=.2
    if(mode==='off')g.settings.leadAim=false
    if(mode==='move'){g.settings.dashAim='move';g.input.move=east}
    if(mode==='tower')g.defenses.push({x:54,y:51,team:1,hp:100,range:3})
    assert.deepEqual(g.resolveCast(u,1).v,east,mode)
  }
})

test('group taps can catch an additional visible hero but keep the locked direction',()=>{
  for(const mode of ['open','lock','retired','hidden','shroud','disabled']){
    const {g,u,e,guide,step}=setup(5)
    const other=g.heroes[6]
    g.settings.groupAim=mode!=='disabled'
    Object.assign(other,{x:56,y:51,hp:5000,max:5000,nextShop:100,revealed:100})
    if(mode==='hidden')g.concealed=v=>v===other
    if(mode==='retired')other.retired=true
    if(mode==='shroud')other.shroud=31
    if(mode==='lock')assert.ok(g.lockTarget(e))
    const {v,target}=g.resolveCast(u,1)
    assert.equal(target,e)
    assert.equal(v.y>0,mode==='open',mode)
    if(mode!=='open')continue
    assert.ok(g.cast(u,1))
    const w=guide()
    assert.equal(w.contacts.size,2)
    step(19)
    for(const hero of [e,other])assert.equal(hero.hp,w.contacts.get(hero).remaining)
  }
})

test('a delayed tap includes the wait in its lead, then rechecks the runner at release',()=>{
  const {g,u,e,guide,step}=setup(6)
  u.silence=30.2
  runner(g,e,0,1,7)
  const {v}=g.resolveCast(u,1)
  assert.ok(v.y>0)
  assert.ok(requestSkill(g,1))
  const w=guide()
  assert.ok(w.plan.queued)
  assert.ok(Math.abs(w.plan.dash.v.y-v.y)<1e-6)
  assert.equal(w.contacts.get(e).at,30+17/30)
  e.observed=null
  assert.equal(guide().plan.dash.v.y,0)
  step(6)
  assert.equal(u.cloudStrike.v.y,0)
})

test('portrait picks and explicit drags override Lead even with a lock and a full charge',()=>{
  const {g,u,e}=setup(6)
  u.chargingAt=27
  runner(g,e,0,1,10)
  assert.ok(g.lockHero(e))
  const lock=g.input.lock
  assert.ok(g.resolveCast(u,1).v.y>0)
  assert.equal(g.resolveCast(u,1,null,e).v.y,0)
  assert.deepEqual(g.resolveCast(u,1,east).v,east)
  assert.equal(lock,g.input.lock)
  assert.ok(g.cast(u,1,null,e))
  assert.equal(u.cloudStrike.to.x,55)
  assert.equal(u.cloudStrike.to.y,48)
})

test('a group tap queued during Starburn keeps the predicted landing and warning through release',()=>{
  const {g,u,e,step,guide,preview}=setup()
  g.settings.groupAim=true
  const other=g.heroes[6]
  Object.assign(other,{x:56,y:51,hp:5000,max:5000,nextShop:100,revealed:100})
  assert.ok(g.cast(u,2,{x:-1,y:0}))
  step(34)
  const view=preview()
  assert.equal(view.plan.target,e)
  assert.equal(view.plan.origin.x,50)
  assert.ok(view.plan.to.y>48)
  assert.equal(view.contacts.size,2)
  assert.equal(view.contacts.get(e).color,'#ffda72')
  assert.equal(view.contacts.get(other).color,'#a3ffb7')
  assert.deepEqual(skillPath(g).end,view.plan.to)
  g.input.preview=null
  assert.ok(requestSkill(g,1))
  const q=g.input.bufferedSkill
  for(let n=0;n<5;n++){
    assert.deepEqual(guide().plan.to,view.plan.to)
    assert.equal(g.input.bufferedSkill,q)
    assert.deepEqual(skillPath(g).end,view.plan.to)
    step()
  }
  assert.deepEqual(u.cloudStrike.to,view.plan.to)
  step(18)
  for(const hero of [e,other])assert.equal(hero.hp,view.contacts.get(hero).remaining)
})

if(process.env.CLOUD_SWEEP==='1')test('short and fully charged assisted turns gain a hit without switching banks or adding tower exposure',()=>{
  let turns=0
  for(const [x,y] of [[50,48],[43,41],[46,41],[48,52],[56,46]]){
    for(let i=0;i<36;i++)for(const side of [-1,1])for(const charged of [false,true])for(const speed of [0,9]){
      const {g,u,e,step,preview}=setup()
      Object.assign(u,{x,y})
      g.settings.groupAim=true
      const other=g.heroes[6]
      const angle=i*Math.PI/18,dx=Math.cos(angle),dy=Math.sin(angle)
      const d=charged?7:5
      if(charged)u.chargingAt=28.5
      Object.assign(e,{x:x+dx*d,y:y+dy*d})
      Object.assign(other,{x:e.x-dy*3*side,y:e.y+dx*3*side,hp:5000,max:5000,revealed:100,nextShop:100})
      if(!open(e.x,e.y)||!open(other.x,other.y))continue
      const dir={x:-dy*side,y:dx*side}
      if(speed)runner(g,e,dir.x,dir.y,speed)
      const before=preview({x:dx,y:dy}),after=preview()
      if(after.plan.target!==e||dist(before.plan.to,after.plan.to)<1e-8)continue
      turns++
      assert.ok(after.contacts.has(e)&&after.contacts.size>before.contacts.size)
      assert.ok(clearLine(before.plan.to,after.plan.to))
      if(clearLine(u,before.plan.to))assert.ok(clearLine(u,after.plan.to))
      for(const defense of enemyRanges(g))for(const [n,{p}] of after.frames.entries()){
        const prev=before.frames[n].p
        if(dist(p,defense)<=defense.range)assert.ok(dist(p,defense)+1e-8>=dist(prev,defense))
        if(crossesRing(n?after.frames[n-1].p:u,p,defense))assert.ok(crossesRing(n?before.frames[n-1].p:u,prev,defense))
      }
      g.input.preview=null
      assert.ok(requestSkill(g,1))
      const hits=new Map()
      for(let n=1;n<=18;n++){
        step()
        for(const v of [e,other])if(!hits.has(v)&&v.featherSlow>g.time)hits.set(v,g.time)
        if(speed&&!hits.has(e))travel(e,dir,speed/30)
      }
      assert.ok(dist(u,after.plan.to)<1e-7)
      for(const v of [e,other])assert.equal(hits.get(v),after.contacts.get(v)?.at,JSON.stringify({x,y,i,side,speed,charged}))
    }
  }
  assert.ok(turns>100)
})

test('a queued tap keeps the last facing when standing on the target',()=>{
  const {g,u,step,guide}=setup(0)
  g.settings.groupAim=true
  Object.assign(g.heroes[6],{x:56,y:51,hp:5000,max:5000,revealed:100,nextShop:100})
  u.face=east
  u.silence=30.2
  assert.ok(requestSkill(g,1))
  assert.deepEqual(guide().plan.dash.v,east)
  step(6)
  assert.deepEqual(u.cloudStrike.v,east)
})
