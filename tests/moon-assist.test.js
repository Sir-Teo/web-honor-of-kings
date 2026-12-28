import {combatAim,observeMovement} from '../web/bot-combat.js'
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

test('bot Moonslash keeps both cuts on a moving launch-resistant hero or a sudden stop',()=>{
  for(const level of ['Easy','Standard','Hard'])for(const team of [0,1])for(const stop of [false,true]){
    const g=new Match(heroes.find(h=>h.id===166),{leadAim:false,groupAim:false},null,heroes,null,level)
    const index=team?5:1
    const u=Object.assign(g.heroes[index],g.makeHero(heroes.find(h=>h.id===538),team,index%5))
    const e=team?g.player:g.heroes[5]
    Object.assign(u,{x:46,y:52,ranks:[1,1,1],cd:[0,90,90],level:4,nextShop:90})
    Object.assign(e,{x:50,y:51.2,nextShop:90,revealed:90,indomitable:90,moving:true})
    g.wave=Infinity
    g.time=50
    const walk=()=>{travel(e,{x:0,y:1},8/30);e.moving=true}
    for(let n=0;n<4;n++){
      if(n)walk()
      g.time+=1/30
      observeMovement(g,1/30)
    }
    const bot=g.bot
    g.bot=(h,dt)=>{
      if(h===u&&!u.cd[0])bot.call(g,h,dt)
      if(h===e&&!stop)walk()
    }
    g.playerActions=()=>{if(team&&!stop)walk()}
    const hits=[]
    for(let n=0;n<=16;n++){
      const hp=e.hp
      g.tick(1/30)
      if(hp>e.hp)hits.push(n)
    }
    assert.deepEqual(hits,team&&level==='Easy'&&!stop?[3]:[3,11],[team,level,stop].join(' '))
  }
})

test('an opposing Ying uses her own team vision to include a second runner',()=>{
  for(const mode of ['visible','hidden','shroud','stale']){
    const g=new Match(heroes[0],{},null,heroes,null,'Hard')
    const u=Object.assign(g.heroes[5],g.makeHero(heroes.find(h=>h.id===538),1,0))
    g.time=30
    g.wave=Infinity
    g.bot=g.defend=g.playerActions=()=>{}
    Object.assign(u,{x:50,y:48,ranks:[1,1,1],nextShop:90})
    const e=Object.assign(g.player,{x:54,y:48,revealed:90,nextShop:90})
    const v=Object.assign(g.heroes[1],{x:54,y:51.6,revealed:90,nextShop:90})
    runner(g,v,0,-1,5)
    if(mode==='hidden')g.concealed=(h,team)=>h===v&&team===u.team
    if(mode==='shroud')v.shroud=31
    if(mode==='stale')v.observed.at-=.3
    const aim=combatAim(g,u,e,0,4)
    assert.equal(aim.y>0,mode==='visible',mode)
    if(mode!=='visible')continue
    assert.ok(g.cast(u,0,aim))
    const hits=new Map([[e,0],[v,0]])
    for(let n=1;n<=16;n++){
      const hp=[e.hp,v.hp]
      g.tick(1/30)
      for(const [i,h] of [e,v].entries())if(h.hp<hp[i])hits.set(h,hits.get(h)+1)
      if(!(v.stun>g.time))travel(v,{x:0,y:-1},5/30)
    }
    assert.equal(hits.get(e),2)
    assert.ok(hits.get(v)>0)
  }
})
