import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match,dist} from '../web/game.js'
import {popularLoadouts} from '../web/popular-loadouts.js'
import {open} from '../web/nav.js'
import {beginPortal,botTeleport,cancelTeleport,portalTick,portalProgress,safeOrigin} from '../web/portal.js'
import {inSight} from '../web/vision.js'
import {sunSpeed} from '../web/hou-yi.js'
import {sunBox} from '../web/projectiles.js'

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

function incomingArrow(){
  const g=new Match(heroes.find(h=>h.id===169)),u=g.heroes[5]
  const bot=g.bot.bind(g)
  g.wave=Infinity
  g.time=80
  g.settings.shotWarnings=false
  g.bot=()=>{}
  Object.assign(g.player,{x:31,y:50,ranks:[1,1,1]})
  Object.assign(u,{x:50,y:51,common:'teleport'})
  assert.ok(g.cast(g.player,2,{x:1,y:0}))
  const arrow=g.sunArrows[0]
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  step(25)
  assert.ok(inSight(g,arrow,u.team)&&g.concealed(g.player,u.team))
  const tower=g.defenses.find(d=>d.team===u.team&&d.lane===2&&d.tier===1)
  Object.assign(g.heroes[1],{x:tower.x+1,y:tower.y})
  g.bot=(v,dt)=>{if(v===u)bot(v,dt)}
  return {g,u,tower,arrow,step}
}

test('a defender sidesteps a visible stun before spending Teleport on a distant tower',()=>{
  const {u,tower,step}=incomingArrow()
  const hp=u.hp
  step(1)
  assert.equal(u.commonReady,0)
  step(20)
  assert.equal(u.teleport?.v,tower)
  assert.equal(tower.teleportGuards,1)
  step(60)
  assert.ok(dist(u,tower)<2)
  assert.equal(u.hp,hp)
  assert.equal(u.commonDuration,75)
})

test('a hidden, blocked or resisted arrow does not prevent a defensive Teleport',()=>{
  const {g,u,tower,arrow,step}=incomingArrow()
  const x=arrow.x
  arrow.x=32
  assert.equal(inSight(g,arrow,u.team),false)
  assert.ok(safeOrigin(g,u))
  arrow.x=x
  for(const key of ['indomitable','shroud']){
    u[key]=g.time+1
    assert.ok(safeOrigin(g,u))
    u[key]=g.time+.1
    assert.equal(safeOrigin(g,u),false)
    u[key]=0
  }
  // Only the first hero is stunned. Splash damage does not stop Teleport.
  Object.assign(g.heroes[6],{x:49,y:50})
  assert.ok(botTeleport(g,u))
  step(60)
  assert.ok(u.hp<u.max&&!u.stun&&dist(u,tower)<2)
})

test('a visible direct stun matters through the final Teleport tick only',()=>{
  for(const ticks of [60,61]){
    const {g,u,tower,arrow,step}=incomingArrow()
    arrow.x=u.x-sunBox.front-sunSpeed*ticks/30
    Object.assign(g.heroes[6],{x:arrow.x,y:55})
    assert.equal(safeOrigin(g,u),ticks>60)
    // Use the spell unconditionally to verify the prediction against live resolution.
    assert.ok(g.useCommon(u,{destination:tower}))
    step(60)
    assert.equal(dist(u,tower)<2,ticks>60)
    assert.equal(u.commonDuration,ticks>60?75:50)
  }
})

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

const dt=1/30

function finalTick(spell){
  const {g,p,tower,enemy}=setup()
  g.defend=()=>{}
  g.time=120
  g.tick(dt)
  Object.assign(p,spell?{x:50,y:50}:g.sprite.spawn)
  Object.assign(enemy,{x:p.x+1,y:p.y,revealed:200})
  const start=g.time
  if(spell)assert.ok(g.useCommon(p,{destination:tower}))
  else{
    g.hurt(p,g.sprite,1e6,false,true)
    portalTick(g)
    assert.ok(beginPortal(g,p,tower))
  }
  const end=(p.teleport||g.portal.channel).end
  while(g.time+dt<end-1e-8)g.tick(dt)
  assert.ok(p.teleport||g.portal.channel)
  return {g,p,tower,enemy,start,end}
}

test('the final travel tick runs a one-tick Attack, stick step or ground order exactly once',()=>{
  for(const spell of [true,false])for(const command of ['attack','move','order']){
    const {g,p,tower,enemy,start,end}=finalTick(spell)
    const x=p.x,hp=enemy.hp,speed=g.walkSpeed(p)
    if(command==='attack')Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic',hover:enemy})
    if(command==='move')g.input.move.x=1
    if(command==='order')g.order({x:p.x+2,y:p.y})
    g.tick(dt)
    assert.equal(g.time,end)
    assert.ok(!p.teleport&&!g.portal.channel)
    assert.equal(p.teleportedAt,undefined)
    assert.equal(g.travelHint.reason,command==='attack'?'Attack':'Moved')
    assert.equal(g.portal.ready,0)
    if(spell){
      assert.equal(tower.teleportGuards,0)
      assert.equal(p.commonReady,start+50)
    }
    if(command==='attack'){
      assert.equal(p.attackAt,end)
      assert.ok(p.lastStrike?.target===enemy)
      g.input.attack=false
      for(let i=0;i<35;i++)g.tick(dt)
      assert.ok(enemy.hp<hp)
      assert.equal(p.attackAt,end)
      assert.equal(p.x,x)
    }else{
      assert.ok(Math.abs(p.x-x-speed*dt)<1e-8,command)
      assert.equal(p.attackAt,undefined)
    }
  }
})

test('a simultaneous control break takes priority over manual travel cancellation',()=>{
  for(const spell of [true,false])for(const effect of ['stun','busy','silence']){
    const {g,p,tower,end}=finalTick(spell)
    const x=p.x
    p[effect]=end+1
    g.input.move.x=1
    g.tick(dt)
    const reason=effect==='stun'?'Stunned':effect==='busy'?'Interrupted':spell?'Silenced':'Moved'
    assert.equal(g.travelHint.reason,reason)
    assert.equal(p.teleportedAt,undefined)
    assert.ok(!p.teleport&&!g.portal.channel)
    if(spell)assert.equal(tower.teleportGuards,0)
    if(reason==='Moved')assert.ok(p.x>x)
    else assert.equal(p.x,x)
  }
})

test('a hit before portal movement keeps its reason and spends only one step',()=>{
  const {g,p,enemy}=finalTick(false)
  const x=p.x,speed=g.walkSpeed(p)
  g.later(enemy,dt,()=>g.hurt(enemy,p,10))
  g.input.move.x=1
  g.tick(dt)
  assert.equal(g.travelHint.reason,'Hit')
  assert.equal(g.portal.channel,null)
  assert.ok(Math.abs(p.x-x-speed*dt)<1e-8)
  assert.equal(p.teleportedAt,undefined)
})
