import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {advanceTime,tickRate} from '../web/match-clock.js'
import {botTeleport,botPortal,portalTick,cancelTeleport,beginPortal} from '../web/portal.js'
import {activeCall,defenseStatus,sendSignal,trackCall} from '../web/signals.js'

const dt=1/tickRate
function scene(t=100,home=false){
  const g=new Match(heroes.find(h=>h.id===166))
  g.time=t
  g.wave=Infinity
  g.defend=()=>{}
  const [,a,b,,,enemy]=g.heroes
  const tower=lane=>g.defenses.find(d=>d.team===0&&d.lane===lane&&d.tier===1)
  const d=home?g.bases[0]:tower(2)
  if(home)for(const v of g.defenses)if(!v.team&&v.lane===1)v.hp=0
  for(const u of g.heroes)if(!u.team)Object.assign(u,{x:50,y:50,common:'flash',nextShop:Infinity})
  // Keep the attackers stationary while the defenders make normal decisions.
  const bot=g.bot.bind(g)
  g.bot=(u,dt)=>{if(!u.team)bot(u,dt)}
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  function portal(offset=0){
    g.sprite.deadUntil=605
    g.portal.open=true
    Object.assign(a,g.sprite.spawn,{y:g.sprite.spawn.y+offset,lane:0})
    portalTick(g)
  }
  const pressure=()=>Object.assign(enemy,{x:d.x+1,y:d.y,revealed:t+10})
  function call(){
    assert.ok(sendSignal(g,'objective',d))
    return g.call
  }
  return {g,a,b,enemy,d,tower,step,portal,pressure,call}
}

test('the portal estimate includes walking, claiming the circle and waiting out a busy turn',()=>{
  for(const mode of ['walk','claim','busy']){
    const {g,a,portal,call,step}=scene()
    portal(mode==='walk'?6:0)
    if(mode==='claim')g.portal.owner=null
    if(mode==='busy')a.busy=g.time+.5
    const c=call(),at=c.defenseArrivals.get(a)
    assert.ok(c.portalHelper===a)
    const ticks=Math.round((at-g.time)*tickRate)
    step(ticks-1)
    assert.equal(a.teleportedAt,undefined)
    assert.equal(g.portal.channel?.end,at)
    assert.equal(defenseStatus(g,c,a),'Portal ~1s')
    step()
    assert.equal(a.teleportedAt,at)
    assert.equal(defenseStatus(g,c,a),'nearby')
    assert.ok(!c.portalHelper&&activeCall(g,a)===c)
  }
})

test('the final legal portal starts one tick before a tied closure or Sprite return',()=>{
  for(const deadline of [160,600])for(const early of [false,true]){
    const {g,a,portal,call,step}=scene(deadline-3-(early?2:1)*dt)
    portal()
    if(deadline===160)g.sprite.deadUntil=deadline
    const c=call()
    assert.equal(c.responders.has(a),early)
    if(early)assert.equal(c.defenseArrivals.get(a),advanceTime(deadline,-dt))
    step(91)
    assert.equal(a.teleportedAt,early?advanceTime(deadline,-dt):undefined)
  }
})

test('a portal interruption hands the post to one remote backup without a duplicate cast',()=>{
  const {g,a,b,enemy,d,portal,pressure,call,step}=scene()
  portal()
  pressure()
  a.common=b.common='teleport'
  const c=call()
  assert.equal(defenseStatus(g,c,a),'Portal ~3s')
  step()
  assert.ok(g.portal.channel?.u===a&&!b.teleport&&!a.teleport)
  g.hurt(enemy,a,50)
  assert.equal(g.portal.channel,null)
  step()
  assert.ok(!activeCall(g,a)&&c.teleportHelper===b&&b.teleport?.v===d)
  assert.equal(c.defenseArrivals.get(b),b.teleport.end)
  assert.ok(!c.defenseArrivals.has(a)&&!g.portal.channel)
  step(60)
  assert.equal(defenseStatus(g,c,b),'nearby')
  assert.ok(!d.teleportGuards&&!a.commonReady&&!a.teleportedAt&&!g.portal.channel)
})

test('an interrupted crystal spell can be replaced only by an original willing ally on the same life',()=>{
  for(const reason of ['safe','new life','threat','other post']){
    const {g,a,b,d,pressure,call,step,tower}=scene(100,true)
    a.common=b.common='teleport'
    pressure()
    const c=call(),at=c.defenseArrivals.get(a)
    assert.equal(at,advanceTime(g.time,2+dt))
    assert.equal(defenseStatus(g,c,a),'Teleport ~2s')
    step()
    assert.equal(a.teleport.end,at)
    if(reason==='new life')b.life++
    if(reason==='threat')Object.assign(g.heroes[6],{x:b.x+1,y:b.y,revealed:110})
    if(reason==='other post')g.defenders.set(b,{life:b.life,order:{objective:tower(2)}})
    cancelTeleport(a)
    trackCall(g)
    assert.ok(!c.responders.has(a)&&!c.defenseArrivals.has(a))
    assert.equal(c.responders.has(b),reason==='safe')
    if(reason==='safe'){
      step()
      assert.equal(d.teleportGuards,1)
      assert.equal(c.defenseArrivals.get(b),b.teleport.end)
      step(60)
      assert.ok(!d.teleportGuards&&!a.teleport)
      assert.equal(defenseStatus(g,c,b),'nearby')
    }
  }
})

test('an already active channel uses its remaining time and does not summon a second traveler',()=>{
  const {g,a,b,d,pressure,call,step}=scene()
  a.common=b.common='teleport'
  assert.ok(g.useCommon(a,{destination:d}))
  step(12)
  pressure()
  const c=call()
  assert.ok(c.teleportHelper===a)
  assert.equal(c.defenseArrivals.get(a),a.teleport.end)
  step(50)
  assert.equal(defenseStatus(g,c,a),'nearby')
  assert.ok(!c.teleportHelper&&!c.responders.has(b)&&!b.commonReady&&!b.teleport)
})

test('reserving a tower does not suppress autonomous defense elsewhere or after call expiry',()=>{
  for(const other of [false,true]){
    const {g,a,b,tower,d,pressure,call,portal}=scene()
    portal()
    pressure()
    b.common='teleport'
    const c=call()
    assert.ok(c.portalHelper===a)
    assert.equal(botTeleport(g,b),false)
    assert.equal(botPortal(g,b,dt,c),false)
    const target=other?tower(1):d
    if(other){
      Object.assign(g.heroes[6],{x:target.x+1,y:target.y,revealed:110})
      g.time+=.5
    }else g.time=c.until
    assert.ok(botTeleport(g,b))
    assert.ok(b.teleport.v===target)
  }
})

function siege(){
  const trial=scene(300),{g,d,portal,pressure}=trial
  for(const v of g.defenses)if(!v.team&&v.lane===d.lane&&v.tier>1)v.hp=0
  d.hp=200
  portal()
  pressure()
  const m=g.add(1,'minion',{x:d.x+6,y:d.y},600,400,6)
  Object.assign(m,{skin:'archer1',lane:d.lane,speed:3.5})
  return {...trial,m,draw:()=>g.attack(m,d)}
}

test('a visible lethal draw sends a bot by guarded Teleport even with shot prompts off',()=>{
  for(const ping of [false,true]){
    const {g,a,d,step,call,draw}=siege()
    a.common='teleport'
    g.settings.shotWarnings=false
    draw()
    const c=ping&&call()
    if(c)assert.equal(defenseStatus(g,c,a),'Teleport ~2s')
    step()
    assert.ok(!g.portal.channel&&a.teleport?.v===d)
    assert.equal(d.teleportGuards,1)
    step(60)
    assert.equal(d.hp,200)
    assert.equal(a.teleportedAt,g.time)
    assert.equal(g.portal.ready,0)
  }
})

test('a new lethal shot during a bot channel releases the portal for a single defending spell',()=>{
  for(const reserve of [false,true]){
    const {g,a,b,d,step,call,draw}=siege()
    const guard=reserve?b:a
    guard.common='teleport'
    const c=call()
    step(2)
    assert.ok(g.portal.channel?.u===a)
    draw()
    step(2)
    assert.ok(!g.portal.channel&&guard.teleport?.v===d)
    assert.equal(defenseStatus(g,c,guard),'Teleport ~2s')
    assert.equal(d.teleportGuards,1)
    step(60)
    assert.equal(guard.teleportedAt,g.time)
    assert.equal(d.hp,200)
    assert.equal(g.portal.ready,0)
  }
})

test('the portal skips a lethal target but keeps hidden draws, canceled attacks and manual travel private',()=>{
  for(const mode of ['fallback','fog','stun','manual']){
    const {g,a,d,m,tower,draw}=siege()
    const other=tower(1)
    Object.assign(g.heroes[6],{x:other.x+1,y:other.y,revealed:g.time+10})
    draw()
    if(mode==='manual'){
      Object.assign(g.player,g.sprite.spawn)
      g.portal.owner=g.player
      assert.ok(beginPortal(g,g.player,d))
      portalTick(g)
      assert.ok(g.portal.channel?.u===g.player)
      continue
    }
    if(mode==='fog')g.concealed=e=>e===m
    if(mode==='stun')m.stun=g.time+1
    assert.ok(botPortal(g,a))
    assert.ok(g.portal.channel?.v===(mode==='fallback'?other:d),mode)
  }
})

test('a lethal bolt on the portal arrival tick wins, but one tick later leaves time to arrive',()=>{
  for(const ticks of [91,92]){
    const {g,a,enemy,d,step,call}=siege()
    g.shots.push({u:enemy,v:d,life:d.life,x:d.x+1,y:d.y,speed:30,handX:1,handY:0,
      damage:1000,flyAt:advanceTime(g.time,(ticks-1)*dt)})
    const c=call()
    assert.equal(c.responders.has(a),ticks===92)
    step(91)
    assert.equal(a.teleportedAt,ticks===92?g.time:undefined)
    assert.equal(d.hp,ticks===92?200:0)
  }
})

test('an autonomous defender leaves a closing portal free if an attack lock would delay its start',()=>{
  const {g,a,pressure,portal}=scene(300)
  portal()
  pressure()
  g.sprite.deadUntil=304
  a.busy=301
  assert.equal(botPortal(g,a),false)
  assert.equal(g.portal.channel,null)
  a.busy=advanceTime(301,-dt)
  assert.ok(botPortal(g,a))
  assert.equal(g.portal.channel,null)
})

test('a volunteer cannot cast a defensive Teleport after the deciding missile has landed',()=>{
  for(const ticks of [1,2]){
    const {g,a,enemy,d,step,call}=siege()
    a.common='teleport'
    g.shots.push({u:enemy,v:d,life:d.life,x:d.x+ticks,y:d.y,speed:30,handX:0,handY:0,damage:1000})
    const c=call()
    assert.equal(c.teleportHelper===a,ticks===2)
    step(2)
    assert.equal(d.hp,ticks===1?0:200)
    assert.equal(!!a.teleport,ticks===2)
  }
})
