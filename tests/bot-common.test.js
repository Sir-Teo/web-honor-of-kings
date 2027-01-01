import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes,swapBotLanes} from '../web/heroes.js'
import {purchase,indexOf} from '../web/equipment.js'
import {open} from '../web/nav.js'
import {activeCall,sendSignal} from '../web/signals.js'
import {intimidateForecast} from '../web/intimidate-forecast.js'

function fight(common){
  const g=new Match(heroes[0])
  g.time=90
  const [ally,u,other,,,enemy]=g.heroes
  Object.assign(u,{common,x:50,y:50,gold:0,lastFight:90})
  Object.assign(enemy,{x:52,y:50,range:4,revealed:100})
  Object.assign(ally,{x:49,y:50,lastFight:90})
  return {g,u,ally,other,enemy,act:()=>g.bot(u,1/30)}
}

test('a healthy bot uses Heal for an endangered nearby ally and earns healing credit',()=>{
  const {u,ally,act}=fight('heal')
  ally.hp=ally.max*.25
  act()
  assert.ok(Math.abs(ally.hp-ally.max*.4)<1e-6)
  assert.ok(Math.abs(u.healing-ally.max*.15)<1e-6)
  assert.equal(ally.healSpeed,92)
  assert.equal(u.commonReady,210)
})

test('a roamer can heal several moderately wounded allies together',()=>{
  const {u,ally,other,act}=fight('heal')
  ally.hp=ally.max*.55
  act()
  assert.equal(u.commonReady,0)
  Object.assign(other,{x:50,y:51,hp:other.max*.6,lastFight:90})
  act()
  assert.equal(other.healSpeed,92)
  assert.equal(ally.healSpeed,92)
})

test('bots save Heal for reachable teammates under pressure',()=>{
  for(const reason of ['range','safe','hidden','recalling','fountain']){
    const {u,ally,enemy,act}=fight('heal')
    ally.hp=ally.max*.25
    if(reason==='range')ally.x=60
    if(reason==='safe')ally.lastFight=80
    if(reason==='hidden')Object.assign(enemy,{revealed:0,hiddenUntil:100})
    if(reason==='recalling')u.recall=94
    if(reason==='fountain')Object.assign(u,{x:10,y:90,hp:u.max*.1})
    act()
    assert.equal(u.commonReady,0,reason)
  }
})

test('a low health bot uses Flash to open distance, then retreats',()=>{
  const {g,u,enemy,act}=fight('flash')
  u.hp=u.max*.2
  const before=dist(u,enemy)
  act()
  assert.ok(dist(u,enemy)>=before+2&&open(u.x,u.y))
  assert.ok(u.retreat)
  assert.equal(u.commonReady,210)
  assert.equal(g.fx.filter(f=>f.kind==='flash').length,2)
  act()
  assert.equal(g.fx.filter(f=>f.kind==='flash').length,2)
})

test('Flash avoids hostile warnings and tower range even while fleeing',()=>{
  const {g,u,enemy,act}=fight('flash')
  u.hp=u.max*.2
  g.warn(enemy,{x:45,y:52},2.5,.7)
  act()
  assert.equal(u.commonReady,210)
  assert.ok(dist(u,g.warnings[0])>2.5)
  assert.ok(g.defenses.every(d=>d.team===u.team||dist(u,d)>d.range))
})

test('a tower target can escape without an enemy hero nearby',()=>{
  const {g,u,enemy,act}=fight('flash')
  const tower=g.defenses.find(d=>d.team&&d.lane===1&&d.tier===3)
  Object.assign(u,{x:54,y:46,hp:u.max*.2})
  Object.assign(enemy,{x:90,y:10})
  tower.focus=u
  act()
  assert.equal(u.commonReady,210)
  assert.ok(dist(u,tower)>tower.range)
})

test('a bot saves Flash if four units cannot get it out of tower range',()=>{
  const {g,u,enemy,act}=fight('flash')
  const tower=g.defenses.find(d=>d.team&&d.lane===1&&d.tier===3)
  Object.assign(u,{x:58,y:45,hp:u.max*.2})
  Object.assign(enemy,{x:90,y:10})
  tower.focus=u
  assert.ok(dist(u,tower)+4<tower.range)
  act()
  assert.equal(u.commonReady,0)
})

test('bots never blink on a hidden threat, through control or into an unsafe area',()=>{
  for(const reason of ['hidden','silenced','safe','blocked','shielded','recalling']){
    const {g,u,enemy,act}=fight('flash')
    u.hp=u.max*.2
    if(reason==='hidden')Object.assign(enemy,{revealed:0,hiddenUntil:100})
    if(reason==='silenced')u.silence=93
    if(reason==='safe')u.lastFight=80
    if(reason==='blocked')g.warn(enemy,u,6,.7)
    if(reason==='shielded')u.shield=u.max*.2
    if(reason==='recalling')u.recall=95
    act()
    assert.equal(u.commonReady,0,reason)
  }
})

test('combat spells wait for a visible enemy and apply their actual effects',()=>{
  for(const [spell,check] of [
    ['execute',(u,e)=>!e.hp],
    ['stun',(u,e)=>e.stun>90],
    ['intimidate',(u,e)=>e.weakenedUntil>90],
    ['frenzy',u=>u.rageUntil>90],
    ['sprint',u=>u.sprintUntil>90]
  ]){
    const {u,enemy,act}=fight(spell)
    Object.assign(enemy,{hp:100,hiddenUntil:100,revealed:0})
    Object.assign(u,{hp:u.max*.5,slow:95})
    act()
    assert.equal(u.commonReady,0,spell)
    enemy.revealed=100
    act()
    assert.ok(u.commonReady>90&&check(u,enemy),spell)
  }
})

function rangedVolley(hp){
  const {g,u,enemy}=fight('intimidate')
  Object.assign(u,{hp,retreat:true})
  Object.assign(enemy,{x:u.x+8,range:enemy.hero.range,nextBolt:100})
  g.wave=Infinity
  const bot=g.bot.bind(g)
  g.bot=(h,dt)=>{if(h===u)bot(h,dt)}
  g.attack(enemy,u)
  assert.equal(g.shots.length,2)
  return {g,u,enemy}
}

test('Intimidate can save a retreating bot from a visible volley outside its debuff radius',()=>{
  for(const mode of ['visible','hidden','shielded','safe','fatal']){
    const {g,u,enemy}=rangedVolley(mode==='fatal'?145:mode==='safe'?300:265)
    g.settings.shotWarnings=false
    if(mode==='hidden')Object.assign(enemy,{revealed:0,hiddenUntil:100})
    if(mode==='shielded')Object.assign(u,{shield:30,shieldUntil:100})
    for(let i=0;i<18;i++){
      g.tick(1/30)
      if(i<5)assert.equal(u.commonReady,0)
    }
    assert.equal(u.commonReady>g.time,mode==='visible',mode)
    assert.equal(u.hp>0,mode!=='hidden'&&mode!=='fatal',mode)
    assert.ok(!enemy.weakenedUntil)
  }
})

test('the Intimidate forecast covers both arrows before the first one arrives',()=>{
  const {g,u}=rangedVolley(240)
  g.bot=()=>{}
  for(let i=0;i<5;i++)g.tick(1/30)
  const plan=intimidateForecast(g,u)
  assert.ok(plan.at<plan.hit.at&&plan.hp>0)
  assert.ok(!u.guardUntil&&!u.commonReady)
  assert.ok(g.useCommon(u))
  while(g.time<plan.at-1e-8)g.tick(1/30)
  assert.ok(u.hp<240&&u.hp>plan.hp)
  while(g.time<plan.hit.at-1e-8)g.tick(1/30)
  assert.ok(Math.abs(u.hp-plan.hp)<1e-6)
})

test('a self-only guard prediction requires a usable spell and no other save or debuff target',()=>{
  for(const change of [{weapons:new Set([1127])},{defenseItems:new Set([1337])},
    {silence:95},{commonReady:95},{shield:60,shieldUntil:95}]){
    const {g,u}=rangedVolley(145)
    assert.ok(intimidateForecast(g,u))
    Object.assign(u,change)
    assert.equal(intimidateForecast(g,u),undefined)
  }
  const {g,u}=rangedVolley(145)
  g.settings.shotWarnings=false
  assert.equal(intimidateForecast(g,u),undefined)
  g.settings.shotWarnings=true
  assert.ok(intimidateForecast(g,u))
  g.botPlayer=true
  assert.equal(intimidateForecast(g,u),undefined)
  g.botPlayer=false
  Object.assign(g.heroes[6],{x:u.x+4.501,y:u.y,revealed:95,weakenedUntil:95,intimidatedUntil:95,weakness:.25})
  assert.ok(intimidateForecast(g,u))
  g.heroes[6].x=u.x+4.5
  assert.equal(intimidateForecast(g,u),undefined)
})

test('Execute waits until damage can overcome shielding',()=>{
  const {u,enemy,act}=fight('execute')
  Object.assign(enemy,{hp:100,shield:2000,shieldUntil:95})
  act()
  assert.equal(u.commonReady,0)
  enemy.shield=0
  act()
  assert.equal(enemy.hp,0)
  assert.equal(u.commonReady,96)
})

test('Purify bots can respond during stun without cleansing instantly',()=>{
  const {g,u}=fight('cleanse')
  u.stun=g.time+2
  g.tick(.05)
  assert.ok(u.stun>g.time)
  for(let i=0;i<5;i++)g.tick(.05)
  assert.equal(u.stun,0)
  assert.ok(u.indomitable>g.time&&u.commonReady>g.time)
})

test('Disrupt bots save their cast for an active siege on the closest tower',()=>{
  for(const team of [0,1]){
    const {g,u,enemy,act}=fight('disrupt')
    const d=g.defenses.find(d=>d.team===team&&d.tier===3&&d.lane===1)
    Object.assign(u,{x:d.x+1,y:d.y})
    Object.assign(enemy,{x:d.x-2,y:d.y})
    act()
    assert.equal(u.commonReady,0)
    d.focus=team?u:enemy
    act()
    assert.ok((team?d.stun:d.fortifiedUntil)>g.time)
  }
})

function auraFight(equipped=true){
  const state=fight('smite'),{g,u,enemy}=state
  if(equipped){
    u.gold=1000
    assert.ok(purchase(u,indexOf(1511)))
    u.gold=0
  }
  Object.assign(u,{heroCombat:g.time,hp:u.max*.14})
  enemy.hp=enemy.max
  return state
}

function azureFight(){
  const pool=swapBotLanes(heroes[0],heroes,0,'Farm Lane','Jungle')
  const g=new Match(heroes[0],{},null,pool),b=g.camps[0]
  const [u,enemy]=g.heroes.filter(h=>h.hero.lane==='Jungle')
  g.time=260
  g.wave=Infinity
  g.golem(b,0)
  const bot=g.bot.bind(g)
  g.bot=(h,dt)=>{if(h===u)bot(h,dt)}
  for(const h of [u,enemy]){
    Object.assign(h,b.spawn,{gold:1000,nextShop:Infinity})
    assert.ok(purchase(h,indexOf(1511)))
  }
  Object.assign(u,{camp:b,ranks:[1,1,1],level:4,spawnedAt:0})
  return {g,b,u,enemy}
}

test('a jungler can secure its current golem during a shot windup before a rival Hunter pulse',()=>{
  for(const mode of ['ready','silenced','range','unassigned','rally','reserve']){
    const {g,b,u,enemy}=azureFight()
    g.hurt(enemy,b,1)
    b.hp=10
    g.time+=14/30
    if(mode==='unassigned')u.camp=null
    if(mode==='range')u.x=b.x-7.1
    if(mode==='rally'){
      const boss=g.bosses[0]
      boss.hp=boss.max
      assert.ok(sendSignal(g,'objective',boss)&&activeCall(g,u))
    }
    if(mode==='reserve'){
      const boss=g.bosses[0]
      boss.hp=boss.max-1
      Object.assign(u,{x:30,y:41})
      assert.ok(dist(u,b)<=7&&!g.concealed(boss,u.team))
    }
    assert.ok(g.cast(u,2,{x:1,y:0,distance:12}))
    const release=u.shotReady
    if(mode==='silenced')u.silence=g.time+1
    g.tick(1/30)
    if(mode==='ready')assert.ok(release>g.time&&u.shotReady===release)
    assert.equal(b.hp,0,mode)
    assert.equal(u.commonReady>g.time,mode==='ready',mode)
    assert.equal(u.azure>g.time,mode==='ready',mode)
    assert.equal(enemy.azure>g.time,mode!=='ready',mode)
  }
})

test('a called golem saves Smite for a certain Hunter finish unless a rival can claim it',()=>{
  for(const mode of ['solo','nearby','pending','expired']){
    const {g,b,u,enemy}=azureFight()
    if(mode==='pending'||mode==='expired'){
      g.hurt(enemy,b,1)
      if(mode==='expired')b.hunters.get(enemy).left=0
    }
    g.hurt(u,b,1)
    if(mode!=='nearby')Object.assign(enemy,enemy.spawn)
    b.hp=10
    g.time+=14/30
    assert.ok(sendSignal(g,'objective',b)&&activeCall(g,u))
    g.tick(1/30)
    assert.ok(b.hp===0&&u.azure>g.time,mode)
    assert.equal(u.commonReady>g.time,mode==='nearby'||mode==='pending',mode)
  }
})

test('retreating bots steal movement speed from the nearest visible pursuer and keep moving',()=>{
  const {g,u,enemy,act}=auraFight()
  const other=g.heroes[6]
  Object.assign(other,{x:55,y:50,range:6,revealed:100})
  act()
  assert.ok(u.retreat)
  assert.equal(u.smiteSpeed,92)
  assert.equal(enemy.smiteSlow,92)
  assert.ok(!other.smiteSlow)
  assert.ok(dist(u,{x:50,y:50})>0)
})

test('retreat keeps Smite for hidden, immune, stunned or distant threats and stale fights',()=>{
  for(const key of ['hidden','immune','stunned','range','stale','base']){
    const {u,enemy,act}=auraFight(key!=='base')
    if(key==='hidden')Object.assign(enemy,{hiddenUntil:100,revealed:0})
    if(key==='immune')enemy.indomitable=100
    if(key==='stunned')enemy.stun=100
    if(key==='range')enemy.x=58
    if(key==='stale')u.heroCombat=85
    act()
    assert.equal(u.commonReady,0,key)
  }
})

test('Smite Aura slows a wounded chase target outside basic reach after a fight',()=>{
  const {u,enemy,act}=auraFight()
  Object.assign(u,{hp:u.max,range:3,busy:95,next:95})
  Object.assign(enemy,{x:56,hp:enemy.max*.35})
  act()
  assert.equal(u.smiteSpeed,92)
  assert.equal(enemy.smiteSlow,92)
})

test('healthy targets, basic range and a nearby objective prevent spending Smite Aura on pursuit',()=>{
  for(const reason of ['healthy','close','objective']){
    const {g,u,enemy,act}=auraFight()
    Object.assign(u,{hp:u.max,range:3,busy:95,next:95})
    Object.assign(enemy,{x:reason==='close'?52:56,hp:enemy.max*(reason==='healthy'?.75:.35)})
    if(reason==='objective')Object.assign(g.bosses[0],{x:50,y:56,hp:8000})
    act()
    assert.equal(u.commonReady,0,reason)
  }
})

test('Sprint reacts to hero and item slows and ignores expired timers',()=>{
  for(const key of ['cinderSlow','daggerSlow','frostEnd','scarSlow','mechSlow']){
    const {u,act}=fight('sprint')
    Object.assign(u,{cinderRate:.3,frostRate:.25,scarRate:.3,mechRate:.15})
    u[key]=90
    act()
    assert.equal(u.commonReady,0)
    u[key]=91
    act()
    assert.ok(u.sprintUntil>90,key)
    assert.equal(u[key],0)
  }
})
