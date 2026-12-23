import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match,dist} from '../web/game.js'
import {popularLoadouts} from '../web/popular-loadouts.js'
import {open} from '../web/nav.js'
import {beginPortal,botTeleport,cancelTeleport,portalTick,portalProgress} from '../web/portal.js'

function setup(){
  const h=heroes.find(hero=>hero.id===106)
  const g=new Match(h),p=g.player
  p.common=popularLoadouts(h)[1].spells[h.id]
  assert.equal(p.common,'teleport')
  g.wave=Infinity
  g.bot=()=>{}
  g.time=710
  const tower=g.defenses.find(v=>!v.team&&v.kind==='tower'&&v.tier===3&&v.lane===2)
  return {g,p,tower,enemy:g.heroes[5],ally:g.heroes[1]}
}

test('Teleport releases its target after 60 ticks and the portal discount lasts exactly 900 ticks',()=>{
  for(const [start,elapsed] of [[3785,899],[2702,900]]){
    const {g,p,tower}=setup()
    p.portalUsedAt=(start-elapsed)/30
    g.time=start/30
    assert.ok(g.useCommon(p,{destination:tower}))
    assert.equal(p.commonDuration,elapsed===899?50:75)
    g.time=(start+59)/30
    portalTick(g)
    assert.equal(tower.teleportGuards,1)
    g.time=(start+60)/30
    portalTick(g)
    assert.equal(tower.teleportGuards,0)
    assert.ok(dist(p,tower)<1.1)
  }
})

test('Teleport checks the destination and action locks before consuming a cast',()=>{
  const {g,p,tower,enemy,ally}=setup()
  for(const destination of [null,enemy,ally,g.sprite,g.bases[1],{...tower}]){
    assert.equal(g.useCommon(p,{destination}),false)
  }
  for(const key of ['stun','silence','busy','beam','moonUntil']){
    p[key]=g.time+1
    assert.equal(g.useCommon(p,{destination:tower}),false)
    p[key]=0
  }
  assert.equal(p.commonReady,0)
  assert.ok(g.toggleRecall(p))
  assert.ok(g.useCommon(p,{destination:tower}))
  assert.equal(p.recall,0)
  assert.equal(g.toggleRecall(p),false)
  assert.equal(g.useCommon(p,{destination:g.bases[0]}),false)
  assert.equal(g.cast(p,0),false)
  assert.equal(tower.teleportGuards,1)
  assert.equal(p.commonReady,g.time+75)
})

test('Teleport works after the portal has closed, including rubble and crystal targets',()=>{
  for(const kind of ['tower','ruin','base']){
    const {g,p,tower}=setup()
    const v=kind==='base'?g.bases[0]:tower
    if(kind==='ruin')v.hp=0
    const hp=v.hp,start={...p}
    assert.ok(g.useCommon(p,{destination:v}))
    g.tick(1)
    assert.equal(portalProgress(p.teleport,g.time),.5)
    assert.equal(dist(start,p),0)
    g.tick(1)
    assert.equal(p.teleport,null)
    assert.ok(open(p.x,p.y)&&dist(p,v)<=1.01)
    assert.equal(v.hp,hp)
    assert.equal(v.teleportGuards,0)
    assert.equal(g.portal.ready,0)
  }
})

test('two simultaneous channels independently guard and follow a moving minion',()=>{
  const {g,p,enemy,ally}=setup()
  ally.common='teleport'
  const v=g.add(0,'minion',{x:50,y:50},900,100,2)
  assert.ok(g.useCommon(p,{destination:v}))
  assert.ok(g.useCommon(ally,{destination:v}))
  assert.equal(v.teleportGuards,2)
  g.hurt(enemy,v,500,false,true)
  assert.equal(v.hp,900)
  cancelTeleport(ally)
  assert.equal(v.teleportGuards,1)
  g.hurt(enemy,v,500,false,true)
  assert.equal(v.hp,900)
  v.x+=3
  g.time+=2
  portalTick(g)
  assert.ok(dist(p,v)<=1.01)
  assert.equal(v.teleportGuards,0)
  g.hurt(enemy,v,500,false,true)
  assert.ok(v.hp<900)
})

test('interruption clears only Teleport protection and shortens cooldown once',()=>{
  for(const action of ['move','order','attack','stun','silence','death','cancel']){
    const {g,p,tower,enemy}=setup()
    tower.invulnerable=g.time+5
    const start=g.time
    assert.ok(g.useCommon(p,{destination:tower}))
    g.time+=1
    if(action==='move')g.input.move.x=1
    if(action==='order')g.order({x:50,y:50})
    if(action==='attack')g.input.attack=true
    if(action==='stun'||action==='silence')p[action]=g.time+1
    if(action==='death')g.hurt(enemy,p,99999,false,true)
    if(action==='cancel')cancelTeleport(p)
    portalTick(g)
    assert.equal(tower.teleportGuards,0,action)
    assert.equal(p.teleport,null,action)
    assert.equal(p.commonReady,start+50)
    assert.equal(tower.invulnerable,start+5)
  }
})

test('lane portal travel discounts only the caster for 30s and preserves boot scaling',()=>{
  for(const delay of [29.99,30]){
    const {g,p,tower,ally}=setup()
    g.time=120
    Object.assign(p,g.sprite.spawn)
    Object.assign(g.portal,{open:true,owner:p})
    assert.ok(beginPortal(g,p,tower))
    assert.equal(g.useCommon(p,{destination:tower}),false)
    ally.common='teleport'
    assert.ok(g.useCommon(ally,{destination:tower}))
    g.time+=3
    portalTick(g)
    assert.equal(ally.commonDuration,75)
    g.time+=delay
    p.boots=1423
    assert.ok(g.useCommon(p,{destination:g.bases[0]}))
    assert.equal(p.commonDuration,delay<30?45:67.5)
    cancelTeleport(p)
    assert.equal(p.commonDuration,45)
  }
})

test('a bot answers a threatened distant tower with Teleport and rotates to its lane',()=>{
  const {g,tower,ally,enemy}=setup()
  ally.common='teleport'
  assert.equal(botTeleport(g,ally),false)
  g.time+=1
  Object.assign(enemy,{x:tower.x+2,y:tower.y})
  assert.ok(botTeleport(g,ally,{type:'gather',objective:tower}))
  const old=ally.lane
  g.time+=2
  portalTick(g)
  assert.equal(ally.portalRotation.lane,old)
  assert.equal(ally.lane,tower.lane)
  assert.ok(dist(ally,tower)<=1.01)
})

test('an enemy arrival outside allied vision does not announce the hidden caster',()=>{
  const {g,enemy}=setup()
  enemy.common='teleport'
  const initial=g.message
  assert.ok(g.useCommon(enemy,{destination:g.bases[1]}))
  g.time+=2
  portalTick(g)
  assert.equal(enemy.teleport,null)
  assert.equal(g.concealed(enemy,0),true)
  assert.equal(g.message,initial)
})

test('a live bot defends a remote tower without consuming the portal or interrupting another cast',()=>{
  const {g,p,ally,tower,enemy}=setup()
  ally.common='teleport'
  Object.assign(enemy,{x:tower.x+2,y:tower.y})
  assert.ok(g.useCommon(p,{destination:tower}))
  Match.prototype.bot.call(g,ally,1/30)
  assert.equal(ally.teleport?.v,tower)
  assert.equal(tower.teleportGuards,2)
  for(let n=0;n<62;n++)g.tick(1/30)
  assert.equal(tower.teleportGuards,0)
  assert.ok(dist(p,tower)<1.01&&dist(ally,tower)<1.01)
  assert.equal(g.portal.ready,0)
})
