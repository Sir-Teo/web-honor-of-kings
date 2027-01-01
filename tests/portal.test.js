import {sendSignal,activeCall,trackCall,liveCall} from '../web/signals.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginPortal,interruptTravel,portalTick,botPortal} from '../web/portal.js'
import {open} from '../web/nav.js'

function match(){
  const g=new Match(heroes[0])
  g.bot=()=>{};g.wave=Infinity
  return g
}
function unlocked(){
  const g=match(),p=g.player
  g.time=59.99;g.tick(.02)
  Object.assign(p,g.sprite.spawn)
  g.hurt(p,g.sprite,9999,false,true)
  g.tick(.01)
  assert.equal(g.portal.owner,p)
  return {g,p,tower:g.defenses.find(t=>!t.team&&t.kind==='tower'&&t.lane===2)}
}

test('Fire Falcon flees, awards the team once and fires no damaging shots',()=>{
  const g=match(),p=g.player,f=g.falcon
  g.time=29;g.tick(.5)
  assert.equal(f.hp,0)
  g.tick(.5)
  assert.ok(f.hp&&open(f.x,f.y))
  Object.assign(p,{x:f.x-1,y:f.y})
  g.hurt(p,f,50);g.tick(.1)
  assert.ok(f.x>f.spawn.x)
  assert.equal(g.shots.filter(s=>s.u===f).length,0)
  const before=g.heroes.map(h=>h.gold)
  g.hurt(p,f,5000)
  g.heroes.forEach((h,i)=>assert.equal(h.gold,before[i]+(h.team?0:h===p?74:20)))
  assert.deepEqual(g.fx.filter(f=>f.kind==='gold').map(f=>f.text),['+74g'])
  g.time=180;g.tick(.1)
  assert.equal(f.hp,0)
})

test('the Falcon team grant bypasses equipment, proximity and sharing',()=>{
  for(const distance of [6,10.25]){
    const g=match(),p=g.player,killer=g.heroes[1],fallen=g.heroes[2]
    g.time=31;g.tick(.01)
    Object.assign(killer,g.falcon.spawn)
    Object.assign(p,{x:g.falcon.x-distance,y:g.falcon.y,jungle:{tier:2}})
    fallen.hp=0
    const balances=g.heroes.map(h=>h.gold)
    g.hurt(killer,g.falcon,5000,false,true)
    const gold=g.heroes.map((h,i)=>h.gold-balances[i])
    // Nearby: 54 / 1.5 × .8 × 1.2 rounds to 35, plus the flat 20.
    assert.deepEqual(gold,distance===6?[55,67,20,20,20,0,0,0,0,0]:[20,74,20,20,20,0,0,0,0,0])
    assert.deepEqual(g.fx.filter(f=>f.kind==='gold').map(f=>f.text),distance===6?['+55g']:[])
  }
})

test('A free portal picks the closest visitor on either team and keeps the first claim',()=>{
  for(const team of [0,1]){
    const g=match(),s=g.sprite
    g.time=60;g.tick(1/30)
    const near=g.heroes.find(u=>u.team===team),far=g.heroes.find(u=>u.team!==team)
    Object.assign(near,s.spawn,{x:s.x+.5})
    Object.assign(far,s.spawn,{x:s.x-2.8})
    g.hurt(near,s,9999,false,true)
    g.tick(1/30)
    assert.equal(g.portal.owner?.team,team)
    const tower=u=>g.defenses.find(t=>t.team===u.team&&t.kind==='tower')
    assert.ok(!beginPortal(g,far,tower(far)))
    assert.ok(beginPortal(g,near,tower(near)))
    far.x=s.x
    g.tick(1/30)
    assert.ok(g.portal.owner===near&&g.portal.channel?.u===near)
    near.x=s.x+4
    g.tick(1/30)
    assert.ok(g.portal.owner===far&&!g.portal.channel)
  }
})

test('An exact portal tie resolves the same way if the roster order changes',()=>{
  const g=match(),s=g.sprite
  g.time=60;g.tick(1/30)
  const a=g.player,b=g.heroes.find(u=>u.team!==a.team)
  Object.assign(a,s.spawn,{x:s.x-3})
  Object.assign(b,s.spawn,{x:s.x+3})
  g.hurt(a,s,9999,false,true)
  for(let pass=0;pass<2;pass++){
    g.portal.owner=null
    portalTick(g)
    assert.equal(g.portal.owner?.hero.id,Math.min(a.hero.id,b.hero.id))
    g.heroes.reverse()
  }
})

test('only the first visitor can teleport, and a channel follows a moving minion',()=>{
  const {g,p,tower}=unlocked(),other=g.heroes[1]
  Object.assign(other,g.sprite.spawn)
  assert.ok(open(p.x,p.y))
  assert.ok(!beginPortal(g,other,tower))
  assert.ok(!beginPortal(g,p,g.heroes[1]))
  assert.ok(!beginPortal(g,p,g.defenses.find(t=>t.team&&t.kind==='tower')))
  g.spawnWave()
  const minion=g.units.find(u=>u.kind==='minion'&&!u.team)
  assert.ok(beginPortal(g,p,minion))
  assert.ok(!beginPortal(g,p,tower))
  g.time+=2.9;portalTick(g)
  assert.equal(p.x,g.sprite.x)
  Object.assign(minion,{x:50,y:50})
  g.time+=.11;portalTick(g)
  assert.deepEqual([p.x,p.y],[50,50])
  assert.equal(g.portal.ready,g.time+30)
  assert.ok(!beginPortal(g,other,tower))
  g.time+=30;portalTick(g)
  assert.ok(beginPortal(g,other,tower))
})

test('damage, movement, stun and a destroyed target interrupt without spending the portal',()=>{
  for(const event of ['hit','move','stun','tower']){
    const {g,p,tower}=unlocked()
    assert.ok(beginPortal(g,p,tower))
    if(event==='hit')g.hurt(g.heroes[5],p,50)
    if(event==='move')g.input.move.x=1
    if(event==='stun')p.stun=g.time+1
    if(event==='tower')tower.hp=0
    const step=event==='move'?g.walkSpeed(p,g.input.move)*.1:0
    g.tick(.1)
    assert.equal(g.portal.channel,null,event)
    assert.equal(g.portal.ready,0)
    assert.equal(p.x,g.sprite.x+step,event)
  }
})

test('portrait and health-bar taps during portal travel only lock, even if interrupted before the next step',()=>{
  for(const source of ['portrait','bar'])for(const event of ['Hit','Moved','Canceled','continue']){
    const {g,p,tower}=unlocked()
    const enemy=Object.assign(g.heroes[5],{x:p.x+1,y:p.y,revealed:100})
    Object.assign(g.settings,{autoAttack:false,tapHealthBars:true})
    assert.ok(beginPortal(g,p,tower))
    assert.equal(g.tapLock(enemy,source),false)
    assert.ok(!g.input.bufferedAttack)
    if(event==='Hit')g.later(enemy,1/30,()=>g.hurt(enemy,p,5,false,true))
    if(event==='Moved')g.input.move.x=1
    if(event==='Canceled')interruptTravel(g,p,event)
    const x=p.x
    g.tick(1/30)
    assert.equal(g.lockedHero(),enemy)
    assert.equal(p.attackAt,undefined)
    assert.equal(!!g.portal.channel,event==='continue')
    if(event!=='continue')assert.equal(g.travelHint.reason,event)
    assert.equal(p.x>x,event==='Moved')
    // A subsequent Attack command still breaks travel and uses that lock.
    g.input.move.x=0
    Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic'})
    g.tick(1/30)
    assert.equal(g.portal.channel,null)
    assert.equal(p.lastStrike?.target,enemy)
  }
})

test('canceling the portal resumes automatic targeting without the previous tap’s follow-up',()=>{
  const {g,p,tower}=unlocked()
  const prior=Object.assign(g.heroes[5],{x:p.x+1,y:p.y,revealed:100})
  g.settings.autoAttack=true
  Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic',hover:prior})
  g.tick(1/30)
  const first=p.attackAt
  Object.assign(g.input,{attack:false,attackMode:null,hover:null})
  for(let n=0;n<18;n++)g.tick(1/30)
  assert.equal(g.input.autoTarget?.target,prior)
  assert.ok(beginPortal(g,p,tower))
  g.tick(1/30)
  prior.invulnerable=g.time+2
  const next=Object.assign(g.heroes[6],{x:p.x+2,y:p.y,revealed:100})
  interruptTravel(g,p,'Canceled')
  for(let n=0;n<30&&p.attackAt===first;n++)g.tick(1/30)
  assert.ok(p.attackAt>first)
  assert.equal(p.lastStrike.target,next)
  assert.equal(g.input.autoTarget,null)
})

test('the portal closes when the sprite returns and permanently at ten minutes',()=>{
  const {g,p,tower}=unlocked()
  g.time=g.sprite.deadUntil;g.tick(.01)
  assert.ok(g.sprite.hp&&!g.portal.open)
  g.time=598
  g.hurt(p,g.sprite,9999,false,true);g.tick(.01)
  assert.ok(beginPortal(g,p,tower))
  g.time=600;g.tick(.01)
  assert.ok(!g.portal.channel&&!g.portal.open&&!g.sprite.hp)
  assert.equal(p.x,g.sprite.x)
})

test('a bot can rotate to defend a tower in another lane',()=>{
  const {g,p,tower}=unlocked(),bot=g.heroes.find(h=>h.team===0&&h.lane!==2&&h!==p)
  Object.assign(p,p.spawn);Object.assign(bot,g.sprite.spawn)
  Object.assign(g.heroes[5],{x:tower.x,y:tower.y})
  portalTick(g)
  assert.ok(botPortal(g,bot))
  g.time+=3;portalTick(g)
  assert.equal(bot.x,tower.x)
  assert.equal(bot.lane,2)
})

function defender(){
  const {g,p,tower}=unlocked(),bot=g.heroes.find(h=>!h.team&&h.lane!==2&&h!==p)
  Object.assign(p,p.spawn)
  for(const ally of g.heroes)if(!ally.team&&ally!==bot&&ally!==p)Object.assign(ally,{x:10,y:50})
  Object.assign(bot,{x:12,y:6})
  portalTick(g)
  return {g,tower,bot,enemy:g.heroes[5]}
}

test('a defender walks into the circle, holds during combat and resumes its assigned lane',()=>{
  const {g,tower,bot,enemy}=defender(),lane=bot.lane
  Object.assign(enemy,{x:tower.x,y:tower.y})
  g.defend=()=>{}
  for(let i=0;i<120&&!g.portal.channel;i++){
    Match.prototype.bot.call(g,bot,1/30)
    g.tick(1/30)
  }
  assert.equal(g.portal.channel?.u.id,bot.id)
  g.time+=3;portalTick(g)
  assert.equal(bot.lane,2)
  g.time+=13;g.tick(.01)
  assert.equal(bot.lane,2)
  Object.assign(enemy,enemy.spawn)
  g.tick(.01)
  assert.equal(bot.lane,lane)
  assert.equal(bot.step,3)
  assert.equal(bot.portalRotation,null)
})

test('portal decisions respect vision at both ends and the channel deadline',()=>{
  const {g,tower,bot,enemy}=defender(),near=g.heroes[6]
  Object.assign(enemy,{x:tower.x,y:tower.y})
  Object.assign(near,g.sprite.spawn)
  g.concealed=v=>v===enemy
  assert.equal(botPortal(g,bot),false)
  g.concealed=()=>false
  assert.equal(botPortal(g,bot),false)
  g.concealed=v=>v===near
  assert.equal(botPortal(g,bot),true)
  g.concealed=()=>true
  assert.equal(botPortal(g,bot),false)
  g.concealed=v=>v===near
  g.time=g.sprite.deadUntil-3
  assert.equal(botPortal(g,bot),false)
})

test('a remote defender answers a tower ping and stays assigned through arrival',()=>{
  const {g,tower,bot}=defender()
  assert.ok(sendSignal(g,'auto',tower))
  assert.ok(activeCall(g,bot))
  for(let i=0;i<180&&!bot.portalRotation;i++){
    if(!g.portal.channel)Match.prototype.bot.call(g,bot,1/30)
    g.tick(1/30)
  }
  assert.equal(bot.x,tower.x)
  assert.ok(activeCall(g,bot))
})

test('losing the circle cancels the remote order even if the portal frees up',()=>{
  const {g,tower,bot}=defender()
  sendSignal(g,'auto',tower)
  assert.ok(activeCall(g,bot))
  Object.assign(g.player,g.sprite.spawn)
  portalTick(g);trackCall(g)
  Object.assign(g.player,g.player.spawn)
  portalTick(g);trackCall(g)
  assert.ok(!activeCall(g,bot))
})

test('side objective calls follow visible movement and end permanently in fog',()=>{
  for(const key of ['sprite','falcon']){
    const g=match(),unit=g[key],bot=g.heroes[1]
    g.time=61;g.tick(.01)
    Object.assign(bot,unit.spawn)
    assert.ok(sendSignal(g,'auto',unit))
    assert.equal(g.call.label,'Attack '+unit.wild.name)
    assert.ok(activeCall(g,bot))
    unit.x+=2;trackCall(g)
    assert.equal(g.call.x,unit.x)
    Object.assign(bot,bot.spawn)
    trackCall(g)
    Object.assign(bot,unit.spawn)
    assert.equal(liveCall(g),false)
  }
})
