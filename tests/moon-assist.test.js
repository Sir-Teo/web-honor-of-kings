import test from 'node:test'
import assert from 'node:assert/strict'
import {travel} from '../web/nav.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {moonGuide} from '../web/moon-aim.js'
import {coversStrike} from '../web/strike-shapes.js'
import {moonslash} from '../web/ying-timing.js'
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
  const guide=(hidden=new Set())=>moonGuide(g,hidden)
  return {g,u,e,step,guide}
}

function runner(g,e,dx,dy,speed){
  e.observed={life:e.life,x:e.x,y:e.y,at:g.time,speed,dx,dy}
}

test('lead catches both cuts on a runner who resists launch or stops suddenly',()=>{
  for(const stop of [false,true]){
    const {g,u,e,step,guide}=setup(4)
    e.indomitable=31
    runner(g,e,0,1,6)
    const input=g.input.lock,seed=g.seed
    const {v}=g.resolveCast(u,0)
    assert.ok(v.y>0)
    assert.equal(g.input.lock,input)
    assert.equal(g.seed,seed)
    assert.ok(coversStrike(moonslash,u,v,e))
    assert.deepEqual(g.resolveCast(u,0,east).v,east)
    assert.ok(g.cast(u,0))
    const b=guide().contacts.get(e)
    assert.equal(b.count,2)
    for(let j=0;j<11;j++){
      step()
      if(!stop)travel(e,{x:0,y:1},.2)
    }
    assert.equal(e.hp,b.remaining)
  }
})

test('an initial launch needs no extra rotation, stale or disabled lead keeps the direct tap',()=>{
  for(const mode of ['launch','disabled','stale']){
    const {g,u,e}=setup(4)
    if(mode!=='launch')e.indomitable=31
    runner(g,e,0,1,6)
    if(mode==='stale')e.observed.at-=.2
    if(mode==='disabled')g.settings.leadAim=false
    assert.deepEqual(g.resolveCast(u,0).v,east)
  }
})

test('a queued tap includes pre-release movement without changing the lock or consuming the reservation',()=>{
  const {g,u,e,guide}=setup(4)
  u.silence=g.time+.4
  runner(g,e,0,1,5)
  assert.ok(requestSkill(g,0))
  const q=g.input.bufferedSkill
  const view=guide()
  assert.equal(view.contacts.get(e).count,2)
  assert.ok(view.plan.v.y>0)
  assert.equal(g.input.bufferedSkill,q)
  assert.ok(coversStrike(moonslash,u,view.plan.v,e))
})

test('a secondary runner entering the sweep can be included without giving up a launch',()=>{
  const {g,u,e,step,guide}=setup(4)
  g.settings.groupAim=true
  const v=g.heroes[6]
  Object.assign(v,{x:54,y:50.9,hp:5000,max:5000,revealed:100,bonus:{},nextShop:100})
  runner(g,v,0,-1,4)
  const {v:dir,target}=g.resolveCast(u,0)
  assert.equal(target,e)
  assert.ok(dir.y>0)
  assert.ok(g.cast(u,0))
  const view=guide()
  for(const body of [e,v])assert.equal(view.contacts.get(body)?.count,2)
  for(let n=0;n<16;n++){
    step()
    if(!(v.stun>g.time))travel(v,{x:0,y:-1},4/30)
  }
  for(const body of [e,v])assert.equal(body.hp,view.contacts.get(body).remaining)
})

test('a lock can lead the marked runner while a portrait or manual direction stays direct',()=>{
  const {g,u,e}=setup(4)
  g.settings.portraits=true
  e.indomitable=31
  runner(g,e,0,1,6)
  assert.ok(g.lockHero(e))
  const mark=g.input.lock
  const led=g.resolveCast(u,0)
  assert.equal(led.target,e)
  assert.ok(led.v.y>0)
  assert.equal(g.input.lock,mark)
  const portrait=g.resolveCast(u,0,null,e)
  assert.equal(portrait.target,e)
  assert.equal(portrait.v.x,1)
  assert.equal(portrait.v.y,0)
  const west={x:-1,y:0}
  assert.deepEqual(g.resolveCast(u,0,west).v,west)
  assert.equal(g.input.lock,mark)
})

test('a moving bystander cannot redirect a lock or disclose a protected or concealed target',()=>{
  for(const mode of ['lock','hiddenUntil','shroud','invulnerable','untargetableUntil','retired','dead','single']){
    const {g,u,e}=setup(4)
    g.settings.groupAim=mode!=='single'
    g.settings.portraits=true
    const v=g.heroes[6]
    Object.assign(v,{x:54,y:50.9,hp:5000,max:5000,nextShop:100})
    runner(g,v,0,-1,4)
    if(mode==='lock')assert.ok(g.lockHero(e))
    else if(mode==='dead')v.hp=0
    else if(mode==='retired')v.retired=true
    else if(mode!=='single')v[mode]=31
    const tap=g.resolveCast(u,0)
    assert.equal(tap.target,e,mode)
    assert.equal(tap.v.x,1,mode)
    assert.equal(tap.v.y,0,mode)
  }
})

test('the queued slow keeps the runner in the direct strip without turning the cast',()=>{
  const {g,u,e,guide}=setup(6)
  e.y+=.14
  runner(g,e,0,1,3)
  assert.ok(g.cast(u,1,east))
  assert.ok(requestSkill(g,0))
  const view=guide()
  assert.equal(view.plan.origin.x,54)
  assert.equal(view.contacts.get(e).count,2)
  assert.equal(view.contacts.get(e).launch,true)
  assert.equal(e.featherSlow>g.time,false)
  assert.ok(!u.cloudStrike.seen.has(e))
})

test('steering during silence gives the same angle while holding and immediately after queuing',()=>{
  const {g,u,e,guide}=setup(4)
  g.input.move={x:0,y:-1}
  u.silence=30.3
  runner(g,e,0,1,6)
  const held=g.resolveCast(u,0)
  assert.ok(requestSkill(g,0))
  const {plan}=guide()
  assert.ok(plan.origin.y<u.y)
  assert.deepEqual(held.v,plan.v)
})

test('Lead leaves a near-priority soldier selected even when a hero runs nearby',()=>{
  const {g,u,e}=setup(4)
  g.settings.target='near'
  g.settings.groupAim=true
  runner(g,e,0,1,6)
  const m=g.add(1,'minion',{x:50,y:49},1000,0,0)
  const {target,v}=g.resolveCast(u,0)
  assert.equal(target,m)
  assert.deepEqual(v,{x:0,y:1})
})
