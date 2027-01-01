import {lateFlight,linearFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {advanceTime} from '../web/match-clock.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase} from '../web/equipment.js'
import {campFinishes,hunterFinishes,smiteWindow} from '../web/hunt-forecast.js'
import {huntContacts} from '../web/hunt-fields.js'
import {idleSmiteWindow} from '../web/smite-aim.js'
import {smitePreview} from '../web/common.js'
import {awakenCamp,drawAggro} from '../web/jungle.js'
import {invading} from '../web/jungle-guard.js'
import {startHunt} from '../web/hunting.js'
import {crimsonHit} from '../web/crimson.js'
import {secureObjective} from '../web/bot-common.js'
import {inPosition} from '../web/bot-combat.js'
import {opening} from '../web/river-clock.js'
import {interruptBarrage} from '../web/luban.js'
import {lastHitHint} from '../web/lane-impact.js'
import {laneSpellContacts} from '../web/lane-spells.js'

function scene(id=167,gear=1511,buff='azure'){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player
  const v=[...g.camps,...g.bosses,g.sprite,g.falcon].find(m=>m.buff===buff)
  g.time=260
  g.wave=Infinity
  g.bot=g.playerActions=g.defend=()=>{}
  if(!v.boss&&!v.sideObjective)awakenCamp(v,g.time)
  Object.assign(u,v.spawn,{gold:10000,common:'smite'})
  assert.ok(purchase(u,indexOf(gear)))
  Object.assign(v,{hp:v.max,next:Infinity,aggro:u})
  const aim={smiteUnit:v}
  const preview=()=>smitePreview(g,u,aim)
  const cue=()=>smiteWindow(g,preview())
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  return {g,u,v,aim,preview,cue,step}
}

test('an uncontested bot saves Smite when its own Hunter tick finishes the camp on this frame',()=>{
  for(const contested of [false,true]){
    const g=new Match(heroes[0]),u=g.heroes.find(h=>!h.team&&h.hero.lane==='Jungle'),m=g.camps[0]
    g.time=50
    g.wave=Infinity
    g.defend=g.playerActions=()=>{}
    const bot=g.bot
    g.bot=function(a,dt){if(a===u)bot.call(this,a,dt)}
    Object.assign(u,m.spawn,{gold:1000,common:'smite',camp:m,next:Infinity,nextShop:Infinity,busy:Infinity})
    assert.ok(purchase(u,indexOf(1511)))
    awakenCamp(m,g.time)
    Object.assign(m,{hp:50,next:Infinity})
    g.hurt(u,m,1)
    Object.assign(g.heroes[5],{x:m.x+5,y:m.y,revealed:contested?60:0,hiddenUntil:60})
    g.time=50+14/30
    const hits=[],hurt=g.hurt
    g.hurt=function(...args){
      if(args[1]===m)hits.push(args[6])
      return hurt.apply(this,args)
    }
    g.tick(1/30)
    assert.deepEqual(hits,[contested?'Smite Aura':'Hunt'])
    assert.equal(u.commonReady,contested?80.5:0)
    assert.equal(m.hp,0)
    assert.ok(u.gold>750)
  }
})

test('a returning monster, broken leash, enemy contest, protection or expired Hunter never justifies holding',()=>{
  const {g,u,v,cue}=scene(167,1523)
  startHunt(g,u,v)
  v.hp=50
  assert.ok(hunterFinishes(g,u,v))
  assert.equal(cue().text,'Hunter KO · 0.5s')
  const h=v.hunters.get(u)
  for(const [obj,key,val] of [[v,'hp',120],[h,'life',v.life+1],[h,'left',0],[h,'next',261],[v,'immune',261],
    [v,'invulnerable',261],[v,'returning',true],[u,'x',v.spawn.x+14]]){
    const save=obj[key]
    obj[key]=val
    assert.equal(hunterFinishes(g,u,v),false,key)
    obj[key]=save
  }
  v.returning=true
  assert.equal(cue(),undefined)
})

test('the Hunter cue follows actual physical and magic mitigation, ranged scaling and every pulse',()=>{
  for(const id of [167,169])for(const gear of [1511,1521,1533])for(const buff of ['boar','azure']){
    const {g,u,v,preview,cue,step,aim}=scene(id,gear,buff)
    // First measure one tick through live mitigation, then start a fresh
    // effect just over the combined threshold of the first two contacts.
    startHunt(g,u,v)
    const before=v.hp
    step(15)
    const loss=before-v.hp
    assert.ok(loss>0)
    v.hp=preview().damage+loss*2+.1
    startHunt(g,u,v)
    const next=cue()
    assert.equal(next.text,'Hunter → Smite · 1.5s',id+' '+gear+' '+buff)
    assert.equal(v.hunters.get(u).left,4)
    assert.deepEqual(cue(),next)
    assert.equal(preview().lethal,false)
    step(44)
    assert.equal(preview().lethal,false)
    assert.equal(cue().at,next.at)
    step()
    assert.ok(preview().lethal)
    assert.equal(cue().text,'Smite now')
    assert.equal(g.time,next.at)
    assert.ok(g.useCommon(u,aim))
    assert.equal(v.hp,0)
  }
})

test('only allied Hunter contacts on the current monster life contribute, with simultaneous hits grouped',()=>{
  const {g,u,v,step,preview,cue}=scene()
  const ally=g.heroes[1],enemy=g.heroes[5]
  for(const h of [ally,enemy]){
    Object.assign(h,v.spawn,{common:'smite',gold:10000})
    assert.ok(purchase(h,indexOf(1511)))
    startHunt(g,h,v)
  }
  v.hp=1610.25
  assert.equal(cue().text,'Hunter → Smite · 0.5s')
  v.hunters.get(ally).life--
  assert.equal(cue().text,'11 HP to Smite')
  v.hunters.get(ally).life++
  v.hunters.delete(enemy)
  startHunt(g,u,v)
  v.hp=65
  assert.equal(cue().reason,'Hunter KO')
  assert.equal(hunterFinishes(g,u,v),false)
  assert.equal(preview().lethal,true)
  step(15)
  assert.equal(v.hp,0)
  assert.equal(cue(),undefined)
})

test('a retreat across Smite range changes the countdown before the Hunter tick lands',()=>{
  for(const buff of ['azure','overlord'])for(const heading of [-1,1]){
    const {g,u,v,aim,cue,step,preview}=scene(167,1511,buff)
    delete g.playerActions
    const ally=Object.assign(g.heroes[1],v.spawn,{gold:10000,common:'smite'})
    assert.ok(purchase(ally,indexOf(1511)))
    Object.assign(v,{hp:1601,aggro:ally})
    u.x+=6.7
    startHunt(g,ally,v)
    assert.ok(g.lockTarget(v,'objective'))
    g.input.move.x=heading
    const before=[u.x,u.y,v.x,v.y,v.hp,v.hunters.get(ally).left]
    const hint=cue(),retreat=heading>0
    assert.equal(hint.reason,retreat?'Stay in Smite range':'Hunter → Smite')
    assert.deepEqual(idleSmiteWindow(g,preview()),hint)
    assert.deepEqual([u.x,u.y,v.x,v.y,v.hp,v.hunters.get(ally).left],before)
    g.input.move.x=0
    assert.equal(cue().reason,'Hunter → Smite')
    g.input.move.x=heading
    step(15)
    assert.equal(g.time,hint.at)
    assert.ok(v.hp>0&&v.hp<=1600)
    assert.equal(hint.remaining,retreat?undefined:v.hp)
    assert.equal(g.useCommon(u,aim),!retreat)
  }
})

test('a held Attack allows a retreat while aiming Smite unless a new windup stops the walk',()=>{
  for(const id of [167,169]){
    const {g,u,v,aim,cue,step}=scene(id,1511,'overlord')
    delete g.playerActions
    g.settings.chaseWhenMove=true
    g.settings.chase='long'
    v.aggro=Object.assign(g.heroes[1],v.spawn)
    startHunt(g,u,v)
    v.hunters.get(u).next=advanceTime(g.time,.1)
    v.hp=1601
    u.x+=6.75
    assert.ok(g.lockTarget(v,'objective'))
    const lock=g.input.lock
    Object.assign(g.input,{attack:true,attackMode:'basic',aiming:true})
    g.input.move.x=1
    const retreat=id===167,hint=cue()
    assert.equal(hint.reason,retreat?'Stay in Smite range':'Hunter → Smite')
    assert.equal(g.input.lock,lock)
    step(3)
    assert.equal(g.time,hint.at)
    assert.equal(g.useCommon(u,aim),!retreat)
  }
})

test('Smite counts the opening tick’s step once and never hides an imminent KO',()=>{
  const {g,u,v,aim,cue,step}=scene(167,1511,'overlord')
  delete g.playerActions
  v.aggro=Object.assign(g.heroes[1],v.spawn)
  startHunt(g,u,v)
  v.hp=1601
  g.input.flick={x:1,y:0}
  u.x+=6.7
  assert.equal(cue().reason,'Hunter → Smite')
  u.x+=.25
  v.hunters.get(u).next=advanceTime(g.time,1/30)
  assert.equal(cue().reason,'Stay in Smite range')
  v.hp=1
  assert.equal(cue().reason,'Hunter KO')
  v.hp=1500
  assert.equal(cue().text,'Smite now')
  v.hp=1601
  g.input.move=g.input.flick
  g.input.flick=null
  step()
  assert.ok(v.hp<1600&&!g.useCommon(u,aim))
})

test('Primal Bond can expire before Hunter lands, without moving the current Smite threshold early',()=>{
  for(const early of [true,false]){
    const {g,u,v,preview,cue,step}=scene(167,1511,'overlord')
    Object.assign(u,{primalUntil:g.time+.3,primalEarly:early})
    v.hp=1100
    startHunt(g,u,v)
    assert.equal(preview().damage,early?800:640)
    assert.equal(cue().text,'Bond ends · 0.3s')
    step(8)
    assert.equal(preview().lethal,false)
    step()
    assert.equal(preview().damage,1600)
    assert.equal(cue().text,'Smite now')
  }
})

test('no future cue after a departure, in a resetting pit, without vision or on replay',()=>{
  for(const buff of ['sprite','overlord']){
    const {g,u,v,preview,cue}=scene(167,1511,buff)
    g.time=(v.boss?opening.until:600)-.5
    v.hp=1612
    startHunt(g,u,v)
    assert.equal(cue().text,'12 HP to Smite')
    g.settings.monsterHealth='hide'
    assert.equal(cue(),undefined)
    v.hunters.get(u).next-=.3
    assert.equal(cue().reason,'Hunter → Smite')
    if(v.boss){
      v.aggro=null
      assert.equal(cue(),undefined)
      v.aggro=u
    }
    const hit=preview()
    g.replay=true
    assert.equal(smiteWindow(g,hit),undefined)
    g.replay=false
    g.concealed=()=>true
    assert.equal(smiteWindow(g,hit),undefined)
  }
})

test('a landed Crimson burn opens Smite on the second Hunter tick, after the buff expires',()=>{
  const {g,u,v,preview,cue,step,aim}=scene(167,1511,'overlord')
  u.x++
  u.crimson=g.time+.4
  v.hp=1880
  g.attack(u,v)
  step(6)
  const afterHit=1880-173*600/810
  assert.equal(v.hp,afterHit)
  const next=cue(),hunt=v.hunters.get(u)
  assert.equal(next.text,'Crimson → Smite · 1.0s')
  assert.deepEqual(cue(),next)
  assert.equal(hunt.left,4)
  assert.equal(v.burn.left,2)
  step(29)
  assert.ok(g.time>u.crimson&&!preview().lethal)
  assert.equal(cue().at,next.at)
  step()
  assert.equal(g.time,next.at)
  assert.equal(v.hp,afterHit-2*56-60)
  assert.ok(preview().lethal&&g.useCommon(u,aim))
  assert.equal(v.hp,0)
})

test('Crimson bypasses armor and physical immunity but still respects Primal Bond',()=>{
  const {g,u,v,cue,preview,step}=scene(167,1511,'overlord')
  Object.assign(u,{primalEarly:true,primalUntil:g.time+4,crimson:g.time+2})
  Object.assign(v,{hp:831,baseDefense:{armor:600},immune:g.time+3})
  crimsonHit(u,v,g.time)
  assert.equal(cue().text,'Crimson → Smite · 2.0s')
  step(30)
  assert.equal(v.hp,801)
  assert.equal(preview().lethal,false)
  step(30)
  assert.equal(v.hp,771)
  assert.ok(preview().lethal)
})

test('a same-tick Crimson KO wins over the opening Hunter would have left',()=>{
  const {g,u,v,cue,step}=scene()
  u.crimson=g.time+2
  v.hp=100
  startHunt(g,u,v)
  crimsonHit(u,v,g.time-.5)
  assert.equal(cue().text,'Crimson KO · 0.5s')
  step(15)
  assert.equal(v.hp,0)
})

test('the Smite button and idle bar follow a melee swing through contact and the next Hunter tick',()=>{
  for(const [buff,id,extra,ticks] of [['overlord',167,50,6],['azure',193,50,6],['overlord',167,165,21]]){
    const {g,u,v,aim,preview,cue,step}=scene(id,1511,buff)
    u.x+=1
    v.hp=preview().damage+extra
    g.attack(u,v)
    const hint=cue(),before=[v.hp,u.critCharge,g.seed]
    assert.equal(hint.reason,ticks===6?'Swing → Smite':'Hunter → Smite')
    assert.deepEqual(idleSmiteWindow(g,preview()),hint)
    assert.deepEqual([v.hp,u.critCharge,g.seed],before)
    assert.ok(!v.hunters)
    step(ticks-1)
    assert.ok(!preview().lethal)
    step()
    assert.equal(g.time,hint.at)
    assert.equal(v.hp,hint.remaining)
    assert.ok(preview().lethal&&g.useCommon(u,aim))
    assert.equal(v.hp,0)
  }
})

test('Smite checks Kaizer isolation and Lu Bu enchantment at contact',()=>{
  for(const id of [193,123])for(const early of [true,false]){
    const {g,u,v,preview,cue,step}=scene(id)
    u.x+=1
    v.hp=preview().damage+160
    g.attack(u,v)
    if(id===193&&!early)Object.assign(g.heroes[5],v.spawn,{revealed:g.time+1})
    if(id===123&&early)u.enchant=g.time+1
    const hint=cue()
    assert.equal(hint.reason,early?'Swing → Smite':'Hunter → Smite')
    step(6)
    assert.equal(preview().lethal,early)
    if(!early)step(15)
    assert.equal(g.time,hint.at)
    assert.equal(v.hp,hint.remaining)
  }
})

test('a Wukong swing aimed at a rival only opens Smite inside the staff box',()=>{
  for(const offset of [1.749,1.751]){
    const {g,u,v,cue,preview,step}=scene(167,1511,'overlord')
    Object.assign(u,{x:v.x+2,y:v.y+offset})
    const rival=Object.assign(g.heroes[5],{x:v.x,y:u.y,revealed:g.time+1})
    v.hp=preview().damage+50
    g.attack(u,rival)
    const before=[v.hp,rival.hp,u.critCharge,g.seed]
    const hint=cue(),inside=offset<1.75
    assert.equal(hint.reason,inside?'Swing → Smite':undefined)
    assert.deepEqual(idleSmiteWindow(g,preview()),inside?hint:undefined)
    assert.deepEqual([v.hp,rival.hp,u.critCharge,g.seed],before)
    assert.ok(!v.hunters)
    step(6)
    assert.ok(rival.hp<before[1])
    assert.equal(preview().lethal,inside)
    assert.equal(!!v.hunters,inside)
    assert.equal(v.hp,inside?hint.remaining:before[0])
  }
})

test('a lost primary cancels the pending sweep but a hammer splash never starts Hunter',()=>{
  for(const lost of [true,false]){
    const {g,u,v,cue,preview,step}=scene(117)
    u.x+=2
    u.hammer=g.time+1
    u.ranks[0]=1
    const rival=Object.assign(g.heroes[5],v.spawn,{revealed:g.time+1})
    v.hp=preview().damage+200
    g.attack(u,rival)
    // The splash leaves less HP than a single Hunter tick would remove.
    assert.equal(cue().at,undefined)
    v.hp-=150
    const hint=cue()
    assert.equal(hint.reason,'Swing → Smite')
    if(lost){
      rival.revealed=0
      rival.hiddenUntil=g.time+1
      assert.equal(cue().at,undefined)
    }
    step(14)
    assert.equal(g.time,hint.at)
    assert.equal(v.hp,lost?1650:hint.remaining)
    assert.ok(!v.hunters)
  }
})

test('a friendly Blade Tempest follow-up predicts direct and splash damage from its landing',()=>{
  for(const direct of [true,false]){
    const {g,v,cue,preview,step}=scene(167,1511,'overlord')
    const a=Object.assign(g.makeHero(heroes.find(h=>h.id===193),0,1),v.spawn,
      {x:v.x+5,ranks:[1,1,1],empowered:g.time+1})
    g.heroes.push(a)
    g.units.push(a)
    const lock=direct?v:Object.assign(g.heroes[5],v.spawn,{revealed:g.time+1})
    v.hp=preview().damage+50
    g.attack(a,lock)
    const {shot}=a.tempestDash
    assert.ok(!g.shots.includes(shot))
    // Ignore an empty swing with no primary target.
    g.shots.push({...shot,v:null})
    const hint=cue()
    g.shots.pop()
    assert.equal(hint.reason,'Swing → Smite')
    for(const [obj,key,value] of [[shot,'v',undefined],[shot,'done',true],[a,'stun',g.time+1],[a,'action','Idle'],
      [a,'team',1],[a,'life',a.life+1],[lock,'life',lock.life+1]]){
      const before=obj[key]
      obj[key]=value
      assert.equal(cue().at,undefined,key)
      obj[key]=before
    }
    step(8)
    assert.ok(!preview().lethal)
    assert.equal(cue().at,hint.at)
    step()
    assert.equal(g.time,hint.at)
    assert.equal(v.hp,hint.remaining)
    assert.ok(Math.abs(v.hp-(1650-(direct?462:308)*600/810))<1e-8)
    assert.ok(preview().lethal)
  }
})

test('Ying can steer out of melee contact without leaving Smite range',()=>{
  const {g,u,v,cue,preview,step}=scene(538,1511,'overlord')
  delete g.playerActions
  Object.assign(v,{x:50,y:50,hp:1650})
  Object.assign(u,{x:v.x+u.range,y:v.y})
  g.walkSpeed=()=>8
  g.attack(u,v)
  assert.equal(cue().reason,'Swing → Smite')
  g.input.move.x=1
  assert.equal(cue().text,'50 HP to Smite')
  step(6)
  assert.equal(v.hp,1650)
  assert.equal(preview().lethal,false)
})

test('an interruptible swing can warn of a KO without reserving a bot’s Smite',()=>{
  const {g,u,v,cue,step}=scene()
  v.hp=100
  u.x+=1
  g.attack(u,v)
  const shot=g.shots.find(s=>s.u===u)
  assert.equal(cue().text,'Swing KO · 0.20s')
  assert.equal(campFinishes(g,u,v),false)
  for(const [obj,key,value] of [[shot,'sourceLife',u.life-1],[shot,'life',v.life-1],[shot,'done',true],
    [u,'x',v.x+5],[v,'moving',true],[u,'retired',true],[shot,'roll',{used:false}]]){
    const previous=obj[key]
    obj[key]=value
    assert.equal(cue().text,'Smite now',key)
    obj[key]=previous
  }
  step(6)
  assert.equal(v.hp,0)
})

test('allied melee countdowns clear on interruption and do not count enemy swings',()=>{
  const {g,u,v,cue,step}=scene(169,1511,'overlord')
  const a=g.heroes.find(h=>h!==u&&h.team===u.team&&!h.hero.ranged)
  Object.assign(a,v.spawn,{x:v.x+1})
  v.hp=100
  g.attack(a,v)
  assert.equal(cue().reason,'Swing KO')
  a.team=1
  assert.equal(cue().text,'Smite now')
  a.team=0
  a.stun=g.time+.1
  assert.equal(cue().text,'Smite now')
  step(9)
  assert.equal(v.hp,100)
  assert.equal(cue().text,'Smite now')
})

test('a visible released arrow predicts the exact first winning Smite tick and its refreshed Hunter',()=>{
  for(const after of [false,true]){
    const {g,u,v,cue,step,preview,aim}=scene(169,1511,'overlord')
    u.x+=5
    v.hp=preview().damage+(after?140:18)
    g.attack(u,v)
    assert.equal(cue().at,undefined,'an unreleased bow can be interrupted')
    step(6)
    const next=cue()
    assert.equal(next.reason,after?'Hunter → Smite':'Shot → Smite')
    assert.deepEqual(cue(),next)
    assert.ok(!v.hunters)
    step(after?19:4)
    assert.equal(preview().lethal,false)
    step()
    assert.equal(g.time,next.at)
    assert.ok(preview().lethal&&g.useCommon(u,aim))
    assert.equal(v.hp,0)
  }
})

test('an allied shot must be visible, released and on the current life before departure',()=>{
  const {g,u,v,cue,step}=scene(169,1511,'overlord')
  u.x+=5
  g.attack(u,v)
  step(6)
  const s=g.shots.find(s=>s.u===u)
  v.hp=100
  assert.equal(cue().reason,'Shot KO')
  for(const [obj,key,value] of [[s,'life',s.life-1],[s,'done',true],[s,'expires',g.time],
    [s,'u',g.heroes[5]],[u,'retired',true],[v,'moving',true]]){
    const previous=obj[key]
    obj[key]=value
    assert.equal(cue().text,'Smite now',key)
    obj[key]=previous
  }
  const point={x:s.x,y:s.y}
  Object.assign(s,{x:50,y:50,speed:500})
  assert.equal(cue().text,'Smite now')
  Object.assign(s,point,{speed:20})
  g.time=opening.until-1/30
  assert.equal(cue().text,'Smite now')
})

test('an allied arrow lands before the same-tick Hunter KO on a stationary Sprite',()=>{
  const {g,u,v,cue,step}=scene(167,1511,'sprite')
  const ally=g.heroes[1]
  Object.assign(ally,g.makeHero(heroes.find(h=>h.id===169),u.team,1),v.spawn)
  ally.x+=5
  v.hp=200
  startHunt(g,u,v)
  v.hunters.get(u).next=g.time+11/30
  g.attack(ally,v)
  step(6)
  const next=cue()
  assert.equal(next.reason,'Hunter KO')
  step(4)
  assert.equal(v.hp,200)
  step()
  assert.equal(g.time,next.at)
  assert.equal(v.hp,0)
  assert.equal(g.objectives.at(-1).by,u.hero.name)
})

test('an enemy or retired burn never supplies an allied Smite countdown',()=>{
  const {g,u,v,cue}=scene()
  v.hp=1620
  for(const owner of [g.heroes[5],g.heroes[1]]){
    owner.crimson=g.time+2
    if(owner.team===u.team)owner.retired=true
    crimsonHit(owner,v,g.time)
    assert.equal(cue().text,'20 HP to Smite')
  }
})

test('a competing Hunter mark can contest a finish away from its attacker',()=>{
  const {g,u,v}=scene(),enemy=g.heroes[5]
  enemy.jungle=u.jungle
  v.hp=50
  startHunt(g,enemy,v)
  startHunt(g,u,v)
  const h=v.hunters.get(enemy)
  assert.equal(hunterFinishes(g,u,v),false)
  for(const [obj,key,val] of [[h,'left',0],[h,'life',h.life-1],[h,'next',h.next+1/30],[enemy,'retired',true]]){
    const old=obj[key]
    obj[key]=val
    assert.ok(hunterFinishes(g,u,v),key)
    obj[key]=old
  }
})

function castField(state,id,slot,ally=false){
  const {g,u,v}=state
  const a=ally?Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===id),u.team,1)):u
  Object.assign(a,{ranks:[1,1,1],shield:0,combatUntil:g.time+5,x:v.x-1,y:v.y})
  g.sample=values=>values.includes(v)?v:values.at(-1)
  assert.ok(g.cast(a,slot,{x:1,y:0,distance:1}))
  return a
}

const spells=[[169,1,8,23,'Afterglow'],[112,0,3,18,'Grenade'],[112,2,1,22,'Air Support'],
  [110,0,0,24,'Arrows'],[152,1,9,36,'Prison'],[152,2,6,21,'Storm'],[153,0,0,6,'Split']]
for(const [id,slot,release,impact,name] of spells){
  test(name+' predicts the allied opening at the first lethal Smite tick without touching the match',()=>{
    const state=scene(),{g,u,v,preview,cue,step,aim}=state
    v.hp=1680
    const a=castField(state,id,slot,true)
    if(release){
      step(release-1)
      assert.equal(cue().text,'80 HP to Smite')
      step()
    }
    const seed=g.seed,queue=g.queue.length,field=g.pulseFields[0]
    g.sample=()=>assert.fail('the HUD cannot roll an impact')
    const next=cue()
    assert.equal(next.reason,name+' → Smite')
    assert.deepEqual(cue(),next)
    assert.equal(g.seed,seed)
    assert.equal(g.queue.length,queue)
    assert.ok(!v.hunters&&!v.burn&&!v.frozen)
    assert.equal(field?.visits.has(v)??false,false)
    assert.equal(v.hp,1680)
    g.sample=values=>values.at(-1)
    a.ranks[slot]++
    step(impact-release-1)
    assert.ok(!preview().lethal)
    assert.equal(cue().at,next.at)
    step()
    assert.equal(g.time,next.at)
    assert.equal(v.hp,next.remaining)
    assert.ok(preview().lethal&&g.useCommon(u,aim))
    assert.equal(v.hp,0)
  })

  test(name+' ignores a chase, a hidden camp, enemy casts, retired casters and a closing pit',()=>{
    const state=scene(),{g,v,cue,step}=state
    const a=castField(state,id,slot,true)
    step(release)
    v.hp=1650
    assert.equal(cue().reason,name+' → Smite')
    for(const [o,key,value] of [[a,'team',1],[a,'retired',true],[v,'moving',true],[v,'x',v.x+5]]){
      const old=o[key]
      o[key]=value
      assert.equal(cue()?.at,undefined,key)
      o[key]=old
    }
    const concealed=g.concealed
    g.concealed=e=>e===v
    assert.equal(cue(),undefined)
    g.concealed=concealed
    const pit=scene(167,1511,'overlord')
    pit.g.time=opening.until-impact/30
    pit.v.hp=1610
    castField(pit,id,slot,true)
    pit.step(release)
    assert.equal(pit.cue().text,'10 HP to Smite')
  })
}

test('a repeat field uses the remaining scans and the Hunter clock started by its first pulse',()=>{
  const state=scene(110),{g,v,cue,step,preview}=state
  v.hp=1860
  castField(state,110,0)
  const next=cue()
  assert.equal(next.text,'Hunter → Smite · 1.3s')
  assert.ok(!v.hunters)
  step(24)
  const field=g.pulseFields[0],visit=field.visits.get(v)
  assert.equal(v.hp,1740)
  assert.equal(cue().at,next.at)
  assert.equal(field.visits.get(v),visit)
  step(14)
  assert.equal(preview().lethal,false)
  step()
  assert.equal(g.time,next.at)
  assert.equal(v.hp,next.remaining)
  assert.ok(preview().lethal)
})

test('a prison can open Smite via its freeze bonus even when its raw damage is insufficient',()=>{
  const state=scene(152),{g,u,v,cue,step,preview,aim}=state
  v.hp=1900
  castField(state,152,1)
  step(9)
  const next=cue()
  assert.equal(next.reason,'Prison → Smite')
  assert.equal(next.remaining,1700)
  assert.equal(preview().damage,1600)
  assert.ok(!v.frozen)
  v.indomitable=Infinity
  assert.equal(cue().reason,undefined)
  v.indomitable=0
  step(27)
  assert.equal(g.time,next.at)
  assert.equal(v.hp,next.remaining)
  assert.ok(preview().lethal&&g.useCommon(u,aim))
  assert.equal(v.hp,0)
})

test('an incoming grenade refreshes Hunter before its tied pulse and a KO supersedes the opening',()=>{
  const state=scene(112),{g,u,v,cue,step}=state
  castField(state,112,0)
  step(3)
  startHunt(g,u,v)
  v.hp=400
  const before={...v.hunters.get(u)}
  assert.equal(cue().text,'Hunter KO · 0.5s')
  assert.deepEqual(v.hunters.get(u),before)
  v.immune=g.time+1
  assert.equal(cue().text,'Smite now')
  v.immune=0
  step(15)
  assert.equal(v.hp,0)
})

test('a safe, committed solo finish saves bot Smite while visible contest forces an immediate secure',()=>{
  for(const contested of [false,true]){
    const state=scene(169),{g,u,v,cue,step}=state
    castField(state,169,1)
    u.camp=v
    v.hp=95
    step(7)
    assert.ok(!campFinishes(g,u,v))
    step()
    assert.equal(cue().text,'Afterglow KO · 0.5s')
    assert.ok(campFinishes(g,u,v))
    const rival=g.heroes[5]
    Object.assign(rival,{x:v.x+5,y:v.y,hiddenUntil:g.time+2,revealed:contested?g.time+2:0})
    assert.equal(campFinishes(g,u,v),!contested)
    assert.equal(!!secureObjective(g,u,true),contested)
    assert.equal(v.hp,contested?0:95)
    step(15)
    assert.equal(v.hp,0)
    assert.equal(u.commonReady>g.time,contested)
  }
})

test('a ranged attacker drawing a golem out of reach invalidates later ground hits',()=>{
  const state=scene(),{v,cue,step}=state
  const ally=castField(state,110,0,true)
  v.hp=1800
  assert.equal(cue().reason,'Arrows → Smite')
  ally.x=v.x-6
  assert.equal(cue().text,'200 HP to Smite')
  step(24)
  assert.equal(v.aggro,ally)
  assert.ok(v.moving)
  assert.equal(cue().at,undefined)
})

test('a teammate’s KO is useful on the HUD but cannot make the jungler hold Smite',()=>{
  const state=scene(),{g,u,v,cue,step}=state
  castField(state,112,0,true)
  v.hp=90
  step(3)
  assert.equal(cue().text,'Grenade KO · 0.5s')
  assert.ok(!campFinishes(g,u,v))
})

test('an indomitable boss keeps its threshold and a departing storm cannot promise another pulse',()=>{
  const state=scene(152,1511,'overlord'),{g,u,v,cue,step,preview}=state
  castField(state,152,2)
  v.hp=preview().damage+60
  step(6)
  const next=cue()
  assert.equal(next.reason,'Storm → Smite')
  u.life++
  assert.equal(cue().at,undefined)
  u.life--
  step(15)
  assert.equal(g.time,next.at)
  assert.equal(v.hp,next.remaining)
  assert.ok(!v.frozen)
  assert.equal(preview().damage,1600)
})

test('Air Support updates on the next random mark without revealing the selection early',()=>{
  const state=scene(),{g,v,cue,step}=state
  castField(state,112,2,true)
  v.hp=2050
  step()
  assert.equal(g.bombs.length,1)
  assert.equal(cue().reason,undefined)
  step(43)
  assert.ok(v.hp>1600)
  assert.equal(g.bombs.length,0)
  assert.equal(cue().reason,undefined)
  step()
  const next=cue()
  assert.equal(next.text,'Air Support → Smite · 0.7s')
  step(21)
  assert.equal(g.time,next.at)
  assert.equal(v.hp,next.remaining)
  assert.equal(cue().text,'Smite now')
})

function pierce(state,id,d=6,ally=true){
  const {g,u,v}=state
  const a=ally?Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===id),u.team,1)):u
  Object.assign(a,{x:v.x-d,y:v.y,barrage:id===112,ranks:[1,1,1]})
  if(id===174||id===153)assert.ok(g.cast(a,id===153?1:0,{x:1,y:0,distance:d}))
  else g.attack(a,v)
  const flying=()=>g.strafes[0]||g.feathers.find(p=>p.seen&&!p.hand)||g.oakBolts[0]||g.daggers[0]
  return {a,flying}
}

for(const [id,name,release,travel] of [[110,'Feathers',6,4],[112,'Strafe',3,2],[174,'Oak Bolt',20,5],[153,'Sling',3,8]]){
  const basic=id===110||id===112
  test(name+' opens Smite only after release and keeps the exact landing tick after interruption',()=>{
    const state=scene(),{g,u,v,cue,preview,step,aim}=state
    v.hp=1650
    const {a,flying}=pierce(state,id)
    step(release-1)
    assert.equal(cue().text,'50 HP to Smite')
    step()
    const p=flying(),next=cue()
    assert.equal(next.reason,name+' → Smite')
    assert.ok(p&&!p.seen.has(v))
    if(id===112)interruptBarrage(g,a)
    a.stun=g.time+1
    a.atk+=300
    const seed=g.seed
    for(let n=travel;n>0;n--){
      const current=cue()
      assert.equal(current.text,name+' → Smite · '+(n/30).toFixed(n<8?2:1)+'s')
      assert.equal(current.at,next.at)
      assert.equal(current.remaining,next.remaining)
      assert.ok(!preview().lethal&&!p.seen.has(v))
      assert.equal(v.hp,1650)
      assert.equal(g.seed,seed)
      step()
    }
    assert.ok(p.seen.has(v))
    assert.equal(g.time,next.at)
    assert.equal(v.hp,next.remaining)
    assert.ok(preview().lethal&&g.useCommon(u,aim))
    assert.equal(v.hp,0)
  })

  test(name+' drops a spent, missed, hostile or uncertain hit without changing the projectile',()=>{
    const state=scene(),{g,u,v,cue,step}=state
    const {a,flying}=pierce(state,id)
    step(release)
    const p=flying()
    v.hp=50
    assert.equal(cue().reason,name+' KO')
    assert.ok(!campFinishes(g,u,v))
    for(const [obj,key,val] of [[a,'team',1-u.team],[a,'retired',true],[v,'moving',true],
      [v,'y',v.y+3],[a,'fury',g.time+1]]){
      const old=obj[key]
      obj[key]=val
      assert.equal(cue().text,'Smite now',key)
      obj[key]=old
    }
    if(basic){
      p.roll={life:a.life}
      assert.equal(cue().text,'Smite now')
      assert.ok(!p.roll.used)
      p.roll.used=true
      assert.equal(cue().reason,name+' KO')
    }
    p.seen.add(v)
    assert.equal(cue().text,'Smite now')
  })

  test(name+' lets a bot hold for its own guaranteed kill, unless a visible rival arrives',()=>{
    const state=scene(id),{g,u,v,step,cue}=state
    u.camp=v
    v.hp=50
    pierce(state,id,3,false)
    step(release-1)
    assert.ok(!campFinishes(g,u,v))
    step()
    assert.equal(cue().reason,name+' KO')
    assert.ok(campFinishes(g,u,v))
    assert.ok(!secureObjective(g,u,true))
    if(id===174){
      v.hp=400
      assert.equal(cue().reason,'Oak Bolt KO')
      assert.ok(!campFinishes(g,u,v),'another interception could lower the damage')
      v.hp=50
    }
    Object.assign(g.heroes[5],{x:v.x+4,y:v.y,revealed:g.time+1})
    assert.ok(!campFinishes(g,u,v))
    assert.ok(secureObjective(g,u,true))
    assert.equal(v.hp,0)
  })

  test(name+' predicts Hunter after impact and applies Crimson only on a basic attack',()=>{
    const state=scene(id,1511,'overlord'),{g,u,v,cue,step,preview}=state
    const {a}=pierce(state,id,6,false)
    a.crimson=g.time+4
    step(release)
    if(id===112)interruptBarrage(g,a)
    v.hp=1650
    const loss=v.hp-cue().remaining
    v.hp=preview().damage+loss+1
    assert.equal(cue().reason,'Hunter → Smite')
    v.hp+=74
    const next=cue()
    assert.equal(next.reason,basic?'Crimson → Smite':'Hunter → Smite')
    assert.ok(!v.hunters&&!v.burn)
    step(travel)
    assert.ok(v.hunters.has(a))
    assert.equal(!!v.burn,basic)
    assert.equal(cue().at,next.at)
    // The melee Hunter tick has twice the ranged strength.
    step(id===174?45:30)
    assert.equal(g.time,next.at)
    assert.equal(v.hp,next.remaining)
    assert.ok(preview().lethal)
  })
}

test('a recovering boar stays planted when piercing the piglet changes its target',()=>{
  const state=scene(167,1511,'boar'),{g,v,cue,step}=state
  v.next=g.time
  g.golem(v,0)
  step(15)
  assert.ok(!v.monsterStrike&&v.busy>g.time)
  const {a,flying}=pierce(state,110,8.6)
  v.hp=1650
  step(6)
  const next=cue(),p=flying(),x=v.x
  assert.equal(next.text,'Feathers → Smite · 0.3s')
  step(5)
  assert.ok(p.seen.has(v.wild.pack[1])&&!p.seen.has(v))
  assert.equal(v.aggro,a)
  assert.equal(cue().at,next.at)
  step(3)
  assert.equal(g.time,next.at)
  assert.equal(v.hp,next.remaining)
  assert.equal(v.x,x)
})

test('piercing the piglet pulls its partner into the feather one tick early without moving the live pack',()=>{
  const state=scene(167,1511,'boar'),{g,v,cue,step}=state
  const {a,flying}=pierce(state,110,8.6)
  v.hp=1650
  step(6)
  const p=flying(),mate=v.wild.pack[1],x=v.x
  const next=cue()
  assert.equal(next.text,'Feathers → Smite · 0.23s')
  assert.deepEqual(cue(),next)
  assert.equal(v.x,x)
  assert.ok(!v.moving&&!p.seen.size)
  step(5)
  assert.ok(v.moving&&v.x<x&&p.seen.has(mate)&&!p.seen.has(v))
  assert.equal(v.aggro,a)
  assert.equal(cue().text,'Feathers → Smite · 0.07s')
  step()
  assert.equal(cue().at,next.at)
  step()
  assert.equal(g.time,next.at)
  assert.equal(v.hp,next.remaining)
})

test('Oak Bolt counts a visible body before and after piercing it without double attenuation',()=>{
  const state=scene(),{g,u,v,cue,step}=state
  const {a,flying}=pierce(state,174)
  step(20)
  v.hp=1650
  const full=v.hp-cue().remaining
  const front=g.add(1-u.team,'minion',{x:a.x+3,y:a.y},4000,1,1)
  front.speed=0
  const next=cue()
  assert.ok(Math.abs(v.hp-next.remaining-full*.85)<1e-7)
  assert.ok(!flying().seen.size)
  step(3)
  assert.ok(flying().seen.has(front))
  assert.equal(cue().remaining,next.remaining)
  step(2)
  assert.equal(g.time,next.at)
  assert.equal(v.hp,next.remaining)
})

test('Feathers and Strafe arriving together leave no window to Smite between them',()=>{
  const state=scene(110,1511,'overlord'),{g,v,cue,step}=state
  v.hp=320
  pierce(state,110,6,false)
  step(5)
  const {a}=pierce(state,112)
  step(3)
  interruptBarrage(g,a)
  assert.equal(cue().text,'Strafe KO · 0.07s')
  step()
  assert.equal(v.hp,320)
  step()
  assert.equal(v.hp,0)
  assert.equal(g.objectives.at(-1).by,a.hero.name)
})

test('a grazing feather retains its hand offset and magic damage through physical immunity and Shroud',()=>{
  const state=scene(),{g,v,cue,step}=state
  const {flying}=pierce(state,110)
  step(6)
  const p=flying()
  Object.assign(v,{hp:1650,shroud:g.time+1,immune:g.time+1,y:p.y-p.side+p.width})
  const next=cue()
  assert.equal(next.reason,'Feathers → Smite')
  v.y+=.001
  assert.equal(cue().at,undefined)
  v.y-=.001
  step(4)
  assert.equal(v.hp,next.remaining)
  assert.ok(v.shroud>g.time)
})

test('a shared weapon roll is tied to the released feather and a later swing cannot spend it',()=>{
  const state=scene(110,1511,'overlord'),{g,u,v,cue,step}=state
  u.weapons=new Set([1155])
  v.hp=1650
  const {flying}=pierce(state,110,6,false)
  step(6)
  const p=flying()
  assert.ok(p.roll&&!p.roll.used)
  u.weaponRoll={life:u.life,used:true}
  assert.equal(cue().at,undefined)
  assert.ok(!p.roll.used)
  p.roll.used=true
  const next=cue()
  assert.equal(next.reason,'Feathers → Smite')
  step(4)
  assert.equal(v.hp,next.remaining)
})

test('a boar that walks past the leading edge stays inside the feather until the following tick',()=>{
  const state=scene(167,1511,'boar'),{g,v,cue,step}=state
  const {flying}=pierce(state,110,8.74)
  v.hp=1650
  step(6)
  const next=cue(),p=flying()
  step(7)
  assert.ok(p.x>v.x&&p.seen.has(v.wild.pack[1])&&!p.seen.has(v))
  assert.equal(cue().text,'Feathers → Smite · 0.03s')
  step()
  assert.equal(g.time,next.at)
  assert.equal(v.hp,next.remaining)
  assert.ok(p.seen.has(v))
})

test('a hero can intercept Sling even while immune, but fog cannot reveal the stop',()=>{
  for(const [offset,until,hidden,expected,lands=expected] of [
    [-1,0,false,false],[0,0,false,false],[.01,0,false,true],
    [-2,11,false,false],[-2,12,false,true],[-1,0,true,true,false]
  ]){
    const state=scene(),{g,v,step,cue}=state
    pierce(state,153)
    v.hp=1650
    const e=g.heroes[5]
    Object.assign(e,{x:v.x+offset,y:v.y,immune:270,untargetableUntil:g.time+until/30,
      hiddenUntil:hidden?270:0,revealed:hidden?0:270})
    step(3)
    const next=cue()
    assert.equal(next.reason,expected?'Sling → Smite':undefined,JSON.stringify([offset,until,hidden]))
    step(8)
    assert.equal(!!v.dagger,lands)
    assert.equal(v.hp,lands?next.remaining:1650)
    assert.ok(!e.dagger)
  }
})

test('Sling counts a target that becomes vulnerable behind the blade before the last edge passes',()=>{
  for(const [until,hit] of [[14,true],[15,false]]){
    const state=scene(),{g,v,step,cue}=state
    pierce(state,153,5)
    v.hp=1650
    v.untargetableUntil=g.time+until/30
    step(3)
    assert.equal(cue(),undefined,'Smite cannot currently target the camp')
    const [contact]=huntContacts(g,g.player,v,g.time+1)
    assert.equal(contact?.name,hit?'Sling':undefined)
    step(until-3)
    assert.equal(!!v.dagger,hit)
    if(hit)assert.equal(g.time,contact.at)
  }
})

test('Sling follows a pulled boar and leaves its current route and the live dagger alone',()=>{
  const state=scene(167,1511,'boar'),{g,v,step,cue}=state
  const {flying}=pierce(state,153,8.5)
  v.hp=1650
  step(3)
  const p=flying(),x=v.x,next=cue()
  assert.equal(next.reason,'Sling → Smite')
  assert.deepEqual(cue(),next)
  assert.ok(!p.seen.size&&v.x===x)
  for(let i=0;i<14&&!v.dagger;i++){
    assert.equal(cue().at,next.at)
    step()
  }
  assert.ok(v.x<x&&p.seen.has(v.wild.pack[1]))
  assert.equal(g.time,next.at)
  assert.equal(v.hp,next.remaining)
})

function markedCamp(){
  const state=scene(),{v,step}=state
  const {a}=pierce(state,153,1)
  step(3)
  assert.ok(v.dagger)
  return {...state,a}
}

test('the attached burst follows a moving camp, ignores Shroud and only appears inside the forecast window',()=>{
  const {g,v,step,cue}=markedCamp()
  v.hp=1700
  step(29)
  assert.equal(cue().text,'100 HP to Smite')
  step()
  v.moving=true
  v.shroud=g.time+3
  const next=cue()
  assert.equal(next.text,'Sling burst → Smite · 2.0s')
  step(59)
  assert.equal(cue().text,'Sling burst → Smite · 0.03s')
  step()
  assert.equal(g.time,next.at)
  assert.equal(v.hp,next.remaining)
  assert.ok(!v.dagger&&v.shroud>g.time)
})

test('Sling burst uses health after earlier Hunter damage and resolves before an equal-tick pulse',()=>{
  const {g,u,v,step,cue}=markedCamp()
  step(60)
  v.hp=2100
  startHunt(g,u,v)
  const before=v.hp,mark=v.dagger,seed=g.seed
  const next=cue()
  assert.equal(next.text,'Sling burst → Smite · 1.0s')
  assert.deepEqual(cue(),next)
  assert.equal(v.hp,before)
  assert.equal(g.seed,seed)
  assert.ok(v.dagger===mark&&!mark.triggered)
  step(15)
  assert.ok(v.hp<before)
  assert.equal(cue().remaining,next.remaining)
  step(15)
  assert.equal(g.time,next.at)
  assert.equal(v.hp,next.remaining)
})

test('an allied mark can secure the camp, while a retired or hostile mark cannot advise Smite',()=>{
  const {g,v,a,step,cue}=markedCamp()
  v.hp=50
  step(74)
  assert.equal(cue().text,'Smite now')
  step()
  assert.equal(cue().text,'Sling burst KO · 0.5s')
  a.retired=true
  assert.equal(cue().text,'Smite now')
  a.retired=false
  const owner=v.dagger.owner
  v.dagger.owner=g.heroes[5]
  assert.equal(cue().text,'Smite now')
  v.dagger.owner=owner
  v.immune=g.time+1
  assert.equal(cue().text,'Smite now')
  v.immune=0
  step(15)
  assert.equal(v.hp,0)
})

test('a reset at home clears Sling and Hunter, but handing aggro to another attacker keeps both',()=>{
  for(const handoff of [true,false]){
    const state=scene(153),{g,u,v,step}=state
    const ally=g.heroes[1]
    if(handoff){
      Object.assign(ally,v.spawn)
      g.hurt(ally,v,1)
    }
    pierce(state,153,0,false)
    step(3)
    assert.ok(v.dagger&&v.hunters&&v.daggerSlow>g.time)
    u.x+=14
    step()
    assert.ok(handoff||v.search&&v.dagger&&v.hunters)
    step()
    assert.equal(!!v.dagger,handoff)
    assert.equal(!!v.hunters,handoff)
    assert.equal(v.daggerSlow>g.time,handoff)
    if(handoff){
      assert.ok(v.aggro===ally)
    }else{
      assert.ok(!v.aggro&&!v.returning)
      step(88)
      Object.assign(u,v.spawn)
      step()
      assert.equal(v.hp,v.max)
      assert.ok(!v.aggro)
    }
  }
})

test('the cub pulls the cheetah along a bank, delaying Sling or taking it beyond the last sweep',()=>{
  const v={x:Math.cos(7*Math.PI/8),y:Math.sin(7*Math.PI/8)}
  for(const d of [7.5,9.5]){
    const {g,u,v:camp,step,cue}=scene(167,1511,'cheetah')
    const a=Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===153),u.team,1))
    Object.assign(a,{x:camp.x-v.x*d,y:camp.y-v.y*d,ranks:[1,1,1]})
    assert.ok(g.cast(a,1,v))
    step(3)
    camp.hp=1650
    const next=cue()
    if(d===7.5){
      assert.equal(next.reason,'Sling → Smite')
      assert.equal(Math.round((next.at-g.time)*30),11)
    }else assert.equal(next.text,'50 HP to Smite')
    while(g.daggers.length){
      if(!camp.dagger)assert.equal(cue().at,next.at)
      step()
    }
    assert.equal(!!camp.dagger,d===7.5)
    assert.equal(camp.hp,next.remaining??1650)
  }
})

test('a jungler saves Smite for its own imminent burst only while the camp stays safe',()=>{
  const state=scene(153),{g,u,v,step,cue}=state
  pierce(state,153,1,false)
  step(78)
  v.hp=95
  assert.equal(cue().text,'Sling burst KO · 0.5s')
  assert.ok(campFinishes(g,u,v))
  Object.assign(g.heroes[5],{x:v.x+3,y:v.y,revealed:g.time+1})
  assert.ok(!campFinishes(g,u,v))
  step(15)
  assert.equal(v.hp,0)
})

function dajiCast(i,{buff='azure',distance=6,own=false,angle=0}={}){
  const state=scene(own?109:167,1511,buff),{g,u,v}=state
  const a=own?u:Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===109),u.team,1))
  const aim={x:Math.cos(angle),y:Math.sin(angle),distance}
  Object.assign(a,{x:v.x-distance*aim.x,y:v.y-distance*aim.y,ranks:[1,1,1]})
  g.sample=arr=>arr.includes(v)?v:arr.at(-1)
  v.hp=1700
  assert.ok(g.cast(a,i,aim))
  return {...state,a}
}

for(const [i,name,release,travel] of [[0,'Soul Impact',11,7],[1,'Strike a Pose',8,12]]){
  test(name+' gives the first Smite opening on release and preserves its power after interruption',()=>{
    const {g,a,v,cue,step,preview}=dajiCast(i)
    step(release-1)
    assert.equal(cue().text,'100 HP to Smite')
    step()
    const next=cue()
    assert.equal(next.reason,name+' → Smite')
    assert.equal(Math.round((next.at-g.time)*30),travel)
    a.stun=g.time+1
    a.magic=999
    const shot=g.dajiShots[0]
    for(let n=travel;n>0;n--){
      assert.ok(!shot.struck.size&&!v.captivated&&!preview().lethal)
      assert.equal(cue().remaining,next.remaining)
      assert.equal(cue().at,next.at)
      step()
    }
    assert.equal(g.time,next.at)
    assert.equal(v.hp,next.remaining)
    assert.ok(preview().lethal&&shot.struck.has(v))
    assert.equal(v.stacksMagic,1)
    assert.equal(v.stun>g.time,i===1)
    assert.equal(cue().text,'Smite now')
  })

  test(name+' loses an interrupted draw and never calls enemy, retired or spent hits',()=>{
    const first=dajiCast(i)
    first.step(release-1)
    first.a.silence=first.g.time+1
    first.step()
    assert.equal(first.cue().text,'100 HP to Smite')
    const {g,a,v,step,cue}=dajiCast(i)
    step(release)
    const p=g.dajiShots[0]
    v.hp=50
    assert.equal(cue().reason,name+' KO')
    for(const [obj,key,value] of [[a,'team',1-a.team],[a,'retired',true],[a,'fury',g.time+1],
      [v,'invulnerable',g.time+1],[v,'shroud',g.time+1],[p,'x',p.x-90]]){
      const old=obj[key]
      obj[key]=value
      if(key==='invulnerable')assert.equal(cue(),undefined)
      else assert.equal(cue().text,'Smite now',key)
      obj[key]=old
    }
    if(i)p.life--
    else p.struck.add(v)
    assert.equal(cue().text,'Smite now')
  })

  test(name+' lets the bot hold its own guaranteed finish until a visible rival contests it',()=>{
    const {g,u,v,step}=dajiCast(i,{own:true,distance:3})
    v.hp=50
    step(release-1)
    assert.ok(!campFinishes(g,u,v))
    step()
    assert.ok(campFinishes(g,u,v))
    Object.assign(g.heroes[5],{x:v.x+3,y:v.y,revealed:g.time+1})
    assert.ok(!campFinishes(g,u,v))
  })
}

test('only launched hearts affect Smite, including the camp walk between volleys and the repeat penalty',()=>{
  const {g,u,a,v,cue,step,preview,aim}=dajiCast(2)
  v.hp=2120
  step(8)
  assert.equal(g.dajiShots.length,2)
  assert.equal(cue().text,'520 HP to Smite')
  step()
  const next=cue()
  assert.equal(next.text,'Heartbreaker → Smite · 0.4s')
  const seed=g.seed,x=v.x,shot=g.dajiShots[0],at=shot.x
  assert.deepEqual(cue(),next)
  assert.ok(!shot.struck.size&&!v.stacksMagic&&shot.x===at&&v.x===x&&g.seed===seed)
  step(7)
  assert.ok(v.x<x&&v.aggro===a&&shot.struck.has(v))
  assert.equal(v.stacksMagic,1)
  assert.equal(cue().text,'Heartbreaker → Smite · 0.17s')
  step(2)
  assert.equal(v.stacksMagic,2)
  assert.equal(cue().remaining,next.remaining)
  step(2)
  assert.equal(cue().text,'Heartbreaker → Smite · 0.03s')
  assert.ok(!preview().lethal)
  step()
  assert.equal(v.stacksMagic,3)
  assert.equal(g.time,next.at)
  assert.equal(v.hp,next.remaining)
  assert.ok(g.useCommon(u,aim))
  assert.equal(v.hp,0)
})

test('an immune first heart neither applies Captivate nor spends full damage for the next heart',()=>{
  const {g,v,cue,step}=dajiCast(2)
  v.hp=1800
  step(15)
  const p=g.dajiShots[0]
  v.invulnerable=advanceTime(g.time,2/30)
  assert.equal(cue(),undefined)
  step(2)
  assert.ok(!p.struck.size&&!v.captivated)
  const next=cue()
  assert.equal(next.text,'Heartbreaker → Smite · 0.07s')
  step(2)
  assert.equal(g.time,next.at)
  assert.equal(v.hp,next.remaining)
  assert.equal(v.stacksMagic,1)
})

test('the Soul Impact preview follows a pack pull without spending the real wave or walking the partner',()=>{
  for(const angle of [0,Math.PI*.75,Math.PI]){
    const {g,v,cue,step}=dajiCast(0,{buff:'boar',distance:8,angle})
    step(11)
    const wave=g.dajiShots[0],mate=v.wild.pack[1],x=v.x,y=v.y,hp=mate.hp
    const next=cue()
    assert.equal(next.reason,'Soul Impact → Smite')
    assert.ok(v.x===x&&v.y===y&&!wave.struck.size&&mate.hp===hp)
    while(g.time<next.at){
      assert.equal(cue().at,next.at)
      step()
    }
    assert.equal(v.hp,next.remaining)
    assert.ok(wave.struck.has(v))
  }
})

test('a full camp reset clears charm and Captivate while a threat handoff keeps them',()=>{
  for(const handoff of [false,true]){
    const {g,u,a,v,step}=dajiCast(1,{distance:1})
    if(handoff)g.hurt(u,v,1)
    step(8)
    assert.ok(v.captivator===a&&v.charmEnd>g.time)
    a.x+=15
    step()
    assert.ok(handoff||v.search&&v.captivator===a)
    step()
    assert.equal(v.captivated>g.time,handoff)
    assert.equal(v.stun>g.time,handoff)
    assert.equal(v.charmEnd>g.time,handoff)
    assert.equal(v.stacksMagic,Number(handoff))
    if(handoff)assert.ok(v.aggro===u)
    else assert.ok(!v.captivator&&!v.aggro&&v.hp===v.max)
  }
})

function wish({buff='azure',hp=1630,legacy=false,enhanced=true,angle=0,offset=0,d=6,lock=false,own=false,relay=false}={}){
  const state=scene(own?537:167,1511,buff)
  const {g,u,v}=state
  const a=own?u:Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===537),u.team,1))
  const point=(along,side)=>({x:v.x+along*Math.cos(angle)-side*Math.sin(angle),y:v.y+along*Math.sin(angle)+side*Math.cos(angle)})
  Object.assign(a,point(-d,offset),{thunderHit:enhanced?g.time+3:0,legacyUntil:legacy?g.time+3:0})
  const minion=(x,y)=>g.add(1,'minion',point(x,y),5000,0,1)
  const primary=lock?v:minion(0,offset)
  const middle=relay?minion(0,offset/2):null
  v.hp=hp
  g.attack(a,primary)
  const launch=()=>{for(let i=0;i<20&&a.thunderWindup;i++)state.step()}
  return {...state,primary,middle,a,launch}
}

test('Devara’s direct and sweeping punches open Smite with each damage part counted once',()=>{
  for(const enhanced of [false,true])for(const lock of [true,false]){
    const {g,u,v,a,cue,step,preview,aim}=wish({own:true,d:2,lock,enhanced,legacy:true,hp:enhanced?1740:1650})
    const pending=a.thunderWindup
    assert.ok(pending.melee)
    const hint=cue()
    assert.equal(hint.reason,'Punch → Smite')
    assert.deepEqual(idleSmiteWindow(g,preview()),hint)
    assert.ok(!v.hunters&&a.thunderWindup===pending)
    step(5)
    assert.equal(cue().at,hint.at)
    assert.ok(!preview().lethal)
    step()
    assert.equal(g.time,hint.at)
    assert.equal(v.hp,hint.remaining)
    assert.equal(!!v.hunters?.has(a),lock)
    assert.ok(!a.thunderWindup&&!g.thunderWaves.length&&!g.shots.some(s=>s.thunder))
    assert.ok(preview().lethal&&g.useCommon(u,aim))
    assert.equal(v.hp,0)
  }
})

test('an allied punch precedes a released shot landing on the same tick',()=>{
  const {g,v,cue,step}=wish({d:2,enhanced:false,lock:true,hp:160})
  g.shots.push({u:g.heroes[2],v,life:v.life,x:v.x-5.5,y:v.y,speed:30,handX:0,secondary:true,damage:80})
  const hint=cue()
  assert.equal(hint.reason,'Shot KO')
  step(5)
  assert.equal(v.hp,160)
  step(1)
  assert.equal(g.time,hint.at)
  assert.equal(v.hp,0)
})

test('only a direct punch starts Hunter and an interruptible punch cannot reserve a bot Smite',()=>{
  for(const lock of [true,false]){
    const {g,u,v,cue,step}=wish({own:true,d:2,lock,hp:1810})
    const hint=cue()
    assert.equal(hint.reason,lock?'Hunter → Smite':undefined)
    v.hp=100
    assert.equal(cue().reason,'Punch KO')
    assert.equal(campFinishes(g,u,v),false)
    v.hp=1810
    step(21)
    assert.equal(v.hp<=1600,lock)
    if(lock)assert.equal(v.hp,hint.remaining)
  }
})

test('an interrupted or hidden punch and a ranged windup cannot promise melee damage',()=>{
  const {g,v,a,cue,step,primary}=wish({d:2,offset:1.6})
  assert.equal(cue().reason,'Punch → Smite')
  for(const [obj,key,value] of [[a,'retired',true],[a,'action','Idle'],[a,'team',1],
    [primary,'life',primary.life+1],[primary,'x',a.x+5],[v,'moving',true]]){
    const before=obj[key]
    obj[key]=value
    assert.equal(cue().at,undefined,key)
    obj[key]=before
  }
  const concealed=g.concealed
  g.concealed=(e,...args)=>e===primary||concealed.call(g,e,...args)
  assert.equal(cue().at,undefined)
  g.concealed=concealed
  a.stun=g.time+1
  assert.equal(cue().at,undefined)
  step(6)
  assert.equal(v.hp,1630)
  const ranged=wish({d:6,lock:true})
  assert.equal(ranged.cue().at,undefined)
  ranged.launch()
  const hit=ranged.cue()
  assert.equal(hit.reason,'Shot → Smite')
  while(ranged.g.time<hit.at)ranged.step()
  assert.equal(ranged.v.hp,hit.remaining)
})

test('Wish opens Smite after the primary lock is lost, without consuming the wave, Shroud or Hunter',()=>{
  const {g,v,a,primary,step,cue,launch,preview}=wish()
  step(5)
  assert.equal(cue().text,'30 HP to Smite')
  launch()
  primary.life++
  Object.assign(a,{stun:g.time+1,magic:700,jungle:1511})
  v.shroud=g.time+1
  const wave=g.thunderWaves[0],end=v.shroud
  const first=cue()
  assert.equal(first.text,'Wish → Smite · 0.17s')
  assert.equal(first.remaining,1630-64*.8-172*.75*20/27)
  while(g.time<first.at){
    const age=wave.age
    assert.equal(cue().at,first.at)
    assert.equal(wave.age,age)
    assert.deepEqual([...wave.seen],[primary])
    assert.ok(!preview().lethal)
    step()
  }
  assert.ok(wave.seen.has(v))
  assert.equal(v.hp,first.remaining)
  assert.equal(cue().text,'Smite now')
  assert.equal(v.shroud,end)
  assert.ok(!v.hunters?.size)
})

test('Legacy opens the outer strip only at the wider sweep and never counts a spent or hostile wave',()=>{
  for(const [legacy,d,offset,hit] of [[false,6,1.9,false],[true,6,1.9,true],[true,8,2.4,true],[true,4.3,2.4,false]]){
    const {g,v,a,primary,launch,step,cue}=wish({legacy,d,offset})
    launch()
    primary.life++
    const wave=g.thunderWaves[0]
    const gap=()=>assert.equal(cue().text,'30 HP to Smite')
    a.team=1
    gap()
    a.team=0
    a.retired=true
    gap()
    a.retired=false
    wave.seen.add(v)
    gap()
    wave.seen.delete(v)
    v.invulnerable=g.time+1
    assert.equal(cue(),undefined)
    v.invulnerable=0
    const next=cue()
    assert.equal(next.reason,hit?'Wish → Smite':undefined)
    step(9)
    assert.equal(v.hp,hit?next.remaining:1630)
  }
})

test('Smite sees a monster enter the final Wish box after the wave stops moving',()=>{
  for(const legacy of [false,true]){
    const {g,v,a,primary,step,cue,launch}=wish({legacy,d:7.75,offset:3})
    launch()
    primary.life++
    step(10)
    const wave=g.thunderWaves[0]
    assert.ok(wave.age>266)
    assert.equal(cue().text,'30 HP to Smite')
    v.y=a.y-(legacy?2.5:1.4)
    const forecast=cue()
    assert.equal(forecast.reason,'Wish → Smite')
    assert.equal(wave.seen.size,1)
    step()
    assert.equal(g.time,forecast.at)
    assert.equal(v.hp,forecast.remaining)
    assert.ok(v.hp<=1600&&wave.seen.has(v))
  }
})

test('Smite tracks an ordinary camp bolt in flight and a direct Legacy strike during windup',()=>{
  for(const legacy of [false,true]){
    const {g,v,a,launch,step,cue}=wish({enhanced:false,lock:true,legacy})
    if(!legacy)launch()
    assert.equal(!!a.thunderWindup,legacy)
    assert.equal(g.shots.some(s=>s.thunder),!legacy)
    const first=cue()
    assert.equal(first.reason,'Shot → Smite')
    while(g.time<first.at){
      assert.equal(cue().at,first.at)
      assert.equal(v.hp,1630)
      step()
    }
    assert.equal(v.hp,first.remaining)
    assert.ok(v.hp<=1600)
    assert.ok(!a.thunderWindup&&!g.shots.some(s=>s.thunder))
  }
})

test('a primary drawn by a boar pack is only hit by the bolt and takes both damage parts exactly once',()=>{
  for(const angle of [0,Math.PI*.75,Math.PI]){
    const {g,v,launch,step,cue}=wish({buff:'boar',lock:true,angle})
    launch()
    const first=cue(),shot=g.shots.find(s=>s.thunder)
    assert.equal(first.reason,'Shot → Smite')
    while(g.time<first.at){
      const {x,y}=shot,route=v.route?.slice()
      assert.equal(cue().at,first.at)
      assert.deepEqual(v.route,route)
      assert.deepEqual([shot.x,shot.y],[x,y])
      step()
    }
    assert.equal(v.hp,first.remaining)
    assert.ok(v.hp<=1600&&!v.hunters?.size)
  }
})

test('Smite follows a released Legacy bolt as its target dashes into or out of jump range',()=>{
  for(const enhanced of [false,true])for(const toward of [false,true]){
    const {g,u,v,step,cue}=scene()
    Object.assign(v,{hp:1630,aggro:null,moving:false})
    const hero=id=>heroes.find(h=>h.id===id)
    const e=Object.assign(g.makeHero(hero(193),1,1),{
      x:v.x,y:v.y+(toward?5.3:4.7),ranks:[1,1,1],revealed:300,nextShop:300
    })
    g.heroes.push(e)
    g.units.push(e)
    const a=Object.assign(g.heroes[1],g.makeHero(hero(537),u.team,1),{
      x:e.x-6,y:e.y,legacyUntil:300,thunderHit:enhanced?300:0
    })
    g.attack(a,e)
    for(let i=0;i<20&&a.thunderWindup;i++)step()
    const bolt=g.shots.find(s=>s.thunder)
    assert.ok(g.cast(e,1,{x:0,y:toward?-1:1}))
    if(!enhanced){
      assert.ok(!bolt&&g.fx.some(f=>f.legacyLink))
      const hp=v.hp
      assert.ok(hp<1600)
      assert.equal(cue().text,'Smite now')
      step(10)
      assert.equal(v.hp,hp)
      continue
    }
    const snapshot=()=>[e.x,e.y,e.hp,bolt.x,bolt.y,g.seed,g.queue.length]
    const before=snapshot(),hint=cue()
    assert.equal(hint.text,toward?'Echo → Smite · 0.23s':'30 HP to Smite')
    assert.equal(campFinishes(g,u,v),false)
    const visible=g.concealed.bind(g)
    g.concealed=(m,t)=>m===e||visible(m,t)
    assert.equal(cue().text,'30 HP to Smite')
    g.concealed=visible
    assert.deepEqual(snapshot(),before)
    step(6)
    assert.equal(v.hp,1630)
    step()
    assert.equal(v.hp,toward?hint.remaining:1630)
    if(toward)assert.equal(cue().text,'Smite now')
    step(3)
    assert.ok(bolt.done)
    assert.equal(v.hp,toward?hint.remaining:1630)
  }
})

test('the wave can pull a monster before an immediate Legacy arc opens Smite',()=>{
  const {g,v,cue,step,launch}=wish({legacy:true,offset:1,hp:1790})
  launch()
  const next=cue()
  assert.equal(next.text,'Echo → Smite · 0.23s')
  v.hp=50
  assert.equal(cue().text,'Wish KO · 0.13s')
  v.hp=1790
  step(4)
  assert.equal(v.hp,1790-64*.8-172*.75*20/27)
  assert.equal(cue().at,next.at)
  assert.equal(cue().remaining,next.remaining)
  step(3)
  assert.equal(v.hp,next.remaining)
  assert.equal(cue().text,'Smite now')
  assert.ok(g.queue.some(j=>j.fn.echo))
})

test('a queued Echo follows a defeated relay but cannot reveal a hidden relay or survive a canceled job',()=>{
  const {g,v,cue,step,launch,middle,a}=wish({legacy:true,offset:7,enhanced:false,relay:true})
  launch()
  const next=cue()
  assert.equal(next.text,'Echo → Smite · 0.07s')
  const concealed=g.concealed
  g.concealed=(e,team)=>e===middle||concealed.call(g,e,team)
  assert.equal(cue().text,'30 HP to Smite')
  g.concealed=concealed
  const job=g.queue.find(j=>j.fn.echo)
  middle.hp=0
  a.life++
  assert.equal(cue().text,'30 HP to Smite')
  a.life--
  v.immune=g.time+1
  assert.equal(cue().text,'30 HP to Smite')
  v.immune=0
  assert.equal(cue().at,next.at)
  assert.ok(!job.fn.echo.seen.has(v))
  step()
  assert.equal(v.hp,1630)
  step()
  assert.equal(g.time,next.at)
  assert.ok(job.fn.echo.seen.has(v))
  assert.equal(v.hp,next.remaining)
})

test('only a committed solo Wish can save a bot Smite, never a teammate or a predicted bounce',()=>{
  for(const own of [true,false]){
    const {g,v,u,launch,cue}=wish({hp:25,own})
    launch()
    assert.equal(cue().reason,'Wish KO')
    assert.equal(campFinishes(g,u,v),own)
  }
  const {g,v,u,launch,cue}=wish({hp:25,own:true,legacy:true,offset:6,enhanced:false,relay:true})
  launch()
  Object.assign(u,v.spawn)
  assert.equal(cue().reason,'Echo KO')
  assert.equal(campFinishes(g,u,v),false)
})

test('a queued Echo and a ground hit on the same tick name the actual finisher in queue order',()=>{
  for(const early of [false,true]){
    const {g,u,v,cue,step,launch}=wish({legacy:true,offset:6,enhanced:false,relay:true})
    launch()
    const link=g.queue.find(j=>j.fn.echo)
    const strike={u,power:()=>200}
    const blast=()=>g.hurt(u,v,strike.power(),true)
    blast.zone={kind:'afterglow',x:v.x,y:v.y,radius:2,strike}
    const field={at:link.at,u,life:u.life,fn:blast}
    if(early)g.queue.unshift(field)
    else g.queue.push(field)
    v.hp=40
    const next=cue()
    assert.equal(next.reason,early?'Afterglow KO':'Echo KO')
    step()
    assert.equal(v.hp,40)
    step()
    assert.equal(g.time,next.at)
    assert.equal(v.hp,0)
  }
})

function castFire(i,{buff='azure',own=false,distance=6,hp=i?1840:2000}={}){
  const state=scene(own?142:167,1511,buff)
  const {g,u,v}=state
  const a=own?u:Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===142),u.team,1))
  Object.assign(a,{x:v.x-distance,y:v.y,ranks:[1,1,1]})
  v.hp=hp
  assert.ok(g.cast(a,i,{x:1,y:0,distance}))
  return {...state,a}
}

test('Smite waits for Fireballs to launch and counts all five contacts on the same tick',()=>{
  const {g,v,a,step,cue}=castFire(0)
  step(5)
  assert.equal(cue().text,'400 HP to Smite')
  step()
  const volley=g.fireballs.slice()
  Object.assign(a,{magic:999,stun:g.time+1})
  const hint=cue()
  assert.equal(hint.text,'Fireballs → Smite · 0.5s')
  assert.deepEqual(cue(),hint)
  assert.equal(volley.length,5)
  assert.ok(volley.every(p=>p.launched&&!p.seen.size&&!p.struck.size))
  assert.equal(v.hp,2000)
  assert.ok(!v.burning)
  v.hp=50
  assert.equal(cue().text,'Fireballs KO · 0.5s')
  v.hp=2000
  step(13)
  assert.equal(cue().text,'Fireballs → Smite · 0.03s')
  step()
  assert.equal(g.time,hint.at)
  assert.equal(v.hp,hint.remaining)
  assert.equal(Math.round(v.hp),1427)
  assert.equal(v.burning,5)
  assert.equal(cue().text,'Smite now')
})

test('Burning expires exactly at contact and caps at ten across casts',()=>{
  for(const [ticks,stacks,hp] of [[20,5,1527],[21,10,1215]]){
    const {g,v,step,cue}=castFire(0,{hp:2100})
    Object.assign(v,{burning:9,burningUntil:advanceTime(g.time,ticks/30)})
    step(6)
    const hint=cue()
    assert.equal(v.burning,9)
    assert.equal(Math.round(hint.remaining),hp)
    step(14)
    assert.equal(v.hp,hint.remaining)
    assert.equal(v.burning,stacks)
  }
})

test('Cinders keeps the same opening through impact, stun, drift and the cub returning home',()=>{
  for(const [buff,hp,ticks,remaining] of [['azure',1840,47,1516],['cheetah',2020,62,1572]]){
    const {g,v,step,cue}=castFire(1,{buff,hp})
    const at=advanceTime(g.time,ticks/30)
    step(6)
    for(let n=6;n<ticks;n++){
      const field=g.cinders[0],before=field&&{...field}
      const hint=cue()
      assert.equal(hint.reason,'Cinders → Smite')
      assert.equal(hint.at,at)
      assert.equal(hint.remaining,remaining)
      if(field)assert.deepEqual(field,before)
      assert.ok(v.hp>1600)
      step()
    }
    assert.equal(v.hp,remaining)
    assert.equal(cue().text,'Smite now')
    if(buff==='cheetah'){
      const cub=v.wild.pack[1]
      assert.ok(cub.moving&&!cub.returning)
      step(10)
      assert.ok(cub.returning)
    }
  }
})

test('visible immune heroes intercept fire, hidden bodies and enemy or retired casts give no extra information',()=>{
  for(const slot of [0,1]){
    const {g,u,v,a,step,cue}=castFire(slot,{hp:1650})
    const e=Object.assign(g.heroes.find(h=>h.team!==u.team),{x:a.x+3,y:a.y,invulnerable:g.time+10})
    step(6)
    assert.equal(cue().text,'50 HP to Smite')
    const visible=g.concealed
    g.concealed=(m,t)=>m===e||visible.call(g,m,t)
    assert.ok(cue().remaining<1600)
    a.retired=true
    assert.equal(cue().text,'50 HP to Smite')
    a.retired=false
    a.team=e.team
    assert.equal(cue().text,'50 HP to Smite')
    a.team=u.team
    g.concealed=visible
    step(60)
    assert.equal(v.hp,1650)
  }
})

test('bots hold Smite only for one lethal fireball or an established Cinders pulse',()=>{
  for(const slot of [0,1]){
    const {g,u,v,step}=castFire(slot,{own:true,hp:50})
    step(6)
    assert.equal(campFinishes(g,u,v),!slot)
    if(slot){
      v.hp=180
      step(10)
      assert.equal(g.cinders[0].ticks,1)
      assert.equal(campFinishes(g,u,v),true)
    }
    v.hp=slot?105:300
    assert.equal(campFinishes(g,u,v),false)
    v.hp=50
    Object.assign(g.heroes.find(h=>h.team!==u.team),v.spawn)
    assert.equal(campFinishes(g,u,v),false)
  }
})

test('checking an orb beside a marching soldier never stuns, slows or burns a live hero',()=>{
  const {g,u,v,a,step,cue}=castFire(1,{hp:1650})
  step(6)
  const e=Object.assign(g.heroes.find(h=>h.team!==u.team),{x:a.x+4,y:a.y})
  const soldier=g.add(e.team,'minion',{x:e.x,y:e.y+3},5000,0,1)
  Object.assign(soldier,{lane:1,speed:3,skin:'warrior1'})
  const status=m=>[m.x,m.y,m.burning,m.burningUntil,m.cinderSlow,m.cinderRate,m.stun,m.hp]
  const before=[e,soldier,v].map(status)
  assert.equal(cue().reason,'Cinders → Smite')
  assert.deepEqual([e,soldier,v].map(status),before)
})

function qiaoCast(slot,{distance=6,own=false,hp=2100}={}){
  const state=scene(own?106:167)
  const {g,u,v}=state
  const a=own?u:Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===106),u.team,1))
  Object.assign(a,{x:v.x-distance,y:v.y,ranks:[1,1,1]})
  v.hp=hp
  assert.ok(g.cast(a,slot,{x:1,y:0,distance}))
  return {...state,a}
}

test('Fan counts each leg once and retains its penalty through the turn and the golem chase',()=>{
  const {a,g,v,step,cue}=qiaoCast(0)
  step(7)
  assert.equal(cue().text,'500 HP to Smite')
  step()
  const original={...a.fan,seen:new Set()}
  const hint=cue()
  assert.equal(hint.text,'Fan return → Smite · 1.3s')
  assert.equal(hint.remaining,1257.6)
  v.hp=1900
  assert.equal(cue().text,'Fan → Smite · 0.4s')
  v.hp=50
  assert.equal(cue().text,'Fan KO · 0.4s')
  assert.deepEqual(a.fan,original)
  assert.ok(!a.breeze)
  v.hp=2100
  a.magic=999
  for(let n=8;n<46;n++){
    if(n===19){
      assert.equal(v.hp,1632)
      assert.equal(a.fan.hits,1)
      assert.ok(a.fan.seen.has(v))
    }
    assert.equal(cue().at,hint.at)
    step()
  }
  assert.equal(g.time,hint.at)
  assert.equal(v.hp,hint.remaining)
  assert.equal(a.fan.hits,2)
  assert.equal(cue().text,'Smite now')
})

test('the fan keeps successful pierces but skips fallen soldiers, blocked contacts and concealed penalties',()=>{
  for(const kind of ['fallen','alive','immune','hidden']){
    const {g,u,v,step,cue}=qiaoCast(0,{hp:2080})
    const m=g.add(1,'minion',{x:v.x-2,y:v.y},kind==='fallen'?1:5000,0,1)
    if(kind==='immune')m.invulnerable=g.time+5
    if(kind==='hidden'){
      const concealed=g.concealed.bind(g)
      g.concealed=(e,t)=>e===m||concealed(e,t)
    }
    step(8)
    const hp=m.hp
    const powers=huntContacts(g,u,v,g.time+2).map(h=>h.power)
    assert.deepEqual(powers,kind==='fallen'?[468,351]:kind==='alive'?[468,292.5]:[585,468])
    const hint=cue()
    assert.equal(m.hp,hp)
    if(kind==='hidden')continue
    step(38)
    assert.equal(v.hp,hint.remaining)
    assert.equal(g.time,hint.at)
  }
})

test('the fan aims before each walk while the pursuing golem follows the faster caster after contact',()=>{
  const {g,a,v,step,cue}=qiaoCast(0,{own:true,hp:2340,distance:5.4})
  step(8)
  const start=[a.x,a.y,v.x,v.y]
  const move=g.input.move={x:1,y:0}
  g.playerActions=()=>g.walk(a,move,1/30)
  const hint=cue()
  assert.equal(hint.reason,'Fan return → Smite')
  assert.deepEqual([a.x,a.y,v.x,v.y],start)
  assert.ok(!a.breeze&&!v.hunters)
  step(35)
  assert.ok(v.hp>1600&&a.breeze>g.time&&v.hunters.has(a))
  assert.equal(cue().text,'Fan return → Smite · 0.03s')
  step()
  assert.equal(g.time,hint.at)
  assert.equal(v.hp,hint.remaining)
})

test('Breeze waits for release and can catch a late arrival on its last scan, once',()=>{
  for(const tick of [17,22,23]){
    const {a,g,v,u,cue,step}=qiaoCast(1,{hp:1750})
    v.untargetableUntil=advanceTime(g.time,tick/30)
    step(7)
    assert.deepEqual(huntContacts(g,u,v,g.time+2),[])
    step()
    const hits=()=>huntContacts(g,u,v,g.time+2)
    const projected=hits()
    assert.equal(projected.length,tick===23?0:1)
    assert.equal(a.windCast.zone.struck.size,0)
    assert.ok(!v.stun)
    if(tick<=22){
      assert.equal(projected[0].name,'Breeze')
      step(tick-8)
      assert.equal(g.time,projected[0].at)
      assert.ok(v.stun>g.time)
      assert.equal(v.hp,1510)
      assert.equal(cue().text,'Smite now')
    }else{
      step(15)
      assert.equal(v.hp,1750)
    }
    assert.deepEqual(hits(),[])
  }
})

test('Smite reads only a selected meteor on its original target life, including repeat damage',()=>{
  const {a,g,v,step,cue}=qiaoCast(2,{hp:2020})
  g.sample=arr=>arr.includes(v)?v:arr[0]
  step(2)
  assert.equal(cue().text,'420 HP to Smite')
  step(12)
  assert.equal(v.hp,1700)
  assert.equal(cue().text,'100 HP to Smite')
  step(3)
  g.sample=()=>assert.fail('preview must not pick a future meteor')
  const hint=cue()
  assert.equal(hint.text,'Meteor → Smite · 0.4s')
  assert.equal(hint.remaining,1540)
  const hp=a.hp
  a.hp=0
  assert.equal(cue().text,'100 HP to Smite')
  a.hp=hp
  for(const actor of [v,a]){
    actor.life++
    assert.equal(cue().text,'100 HP to Smite')
    actor.life--
  }
  step(12)
  assert.equal(g.time,hint.at)
  assert.equal(v.hp,hint.remaining)
})

test('a bot can save Smite for a lethal minimum outward hit but never relies on the return',()=>{
  const {g,u,v,step}=qiaoCast(0,{own:true,hp:2340})
  step(8)
  v.hp=234
  assert.equal(campFinishes(g,u,v),true)
  v.hp=235
  assert.equal(campFinishes(g,u,v),false)
  v.hp=2340
  step(26)
  v.hp=200
  assert.ok(huntContacts(g,u,v,g.time+.5).some(h=>h.name==='Fan return'))
  assert.equal(campFinishes(g,u,v),false)
})

function sunBinCast(slot,{hp=2100,own=false}={}){
  const state=scene(own?118:167)
  const {g,u,v}=state
  const a=own?u:Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===118),u.team,1))
  Object.assign(a,{x:v.x-6,y:v.y,ranks:[1,1,1]})
  v.hp=hp
  assert.ok(g.cast(a,slot,{x:1,y:0,distance:6}))
  return {...state,a}
}

for(const [slot,name,hp,tick,remaining] of [[0,'Time Bomb',1700,15,1540],[2,'Time Lapse',1800,17,1400]]){
  test(name+' enters the guide on release and preserves its launch damage and flight',()=>{
    const {a,g,v,step,cue}=sunBinCast(slot,{hp})
    step(7)
    assert.equal(cue().text,(hp-1600)+' HP to Smite')
    step()
    const shot={...g.timeShots[0]}
    a.magic=999
    const hint=cue()
    assert.equal(hint.reason,name+' → Smite')
    assert.equal(hint.remaining,remaining)
    assert.deepEqual(cue(),hint)
    assert.deepEqual(g.timeShots[0],shot)
    assert.ok(!v.bomb&&!v.lapseSlow&&!g.timeFields.length)
    a.retired=true
    assert.equal(cue().at,undefined)
    a.retired=false
    step(tick-9)
    assert.equal(cue().text,name+' → Smite · 0.03s')
    step()
    assert.equal(g.time,hint.at)
    assert.equal(v.hp,remaining)
    assert.equal(cue().text,'Smite now')
  })
}

test('a replacement bomb cancels the first countdown only once its shot has launched',()=>{
  const {g,a,v,step,cue}=sunBinCast(0)
  step(44)
  assert.equal(cue().text,'340 HP to Smite')
  step()
  assert.equal(cue().text,'Bomb burst → Smite · 2.0s')
  const original=v.bomb
  step(25)
  a.cd[0]=g.time
  assert.ok(g.cast(a,0,{x:1,y:0,distance:6}))
  step(7)
  assert.equal(cue().at,original.until)
  step()
  assert.equal(cue().text,'340 HP to Smite')
  assert.equal(v.bomb,original)
  step(27)
  assert.notEqual(v.bomb,original)
  assert.equal(v.hp,1780)
  assert.equal(cue().text,'180 HP to Smite')
  step(50)
  const hint=cue()
  assert.equal(hint.text,'Bomb burst → Smite · 0.5s')
  assert.equal(hint.remaining,1320)
  v.hp=50
  assert.equal(cue().text,'Bomb burst KO · 0.5s')
  v.hp=1780
  step(15)
  assert.equal(g.time,hint.at)
  assert.equal(v.hp,hint.remaining)
  assert.equal(v.bomb,null)
})

test('the closing field stays at the original point and checks the moving monster at collapse',()=>{
  const {g,v,step,cue}=sunBinCast(2,{hp:2450})
  step(106)
  assert.equal(cue().text,'450 HP to Smite')
  step()
  const f=g.timeFields[0],hint=cue()
  assert.equal(hint.text,'Lapse burst → Smite · 2.0s')
  assert.equal(hint.remaining,850)
  const pos={x:v.x,y:v.y,aggro:v.aggro}
  Object.assign(v,{x:f.x+f.radius+.01,y:f.y,aggro:null})
  assert.equal(cue().text,'450 HP to Smite')
  v.x=f.x+f.radius
  assert.equal(cue().at,hint.at)
  Object.assign(v,pos)
  assert.equal(g.timeFields[0],f)
  step(60)
  assert.equal(g.time,hint.at)
  assert.equal(v.hp,hint.remaining)
  assert.equal(g.timeFields.length,0)
})

test('a soldier can intercept Time Bomb, trigger its blast, or carry the fuse out of sight',()=>{
  for(const hp of [100,5000]){
    const {g,v,step,cue}=sunBinCast(0,{hp:1850})
    const m=g.add(1,'minion',{x:v.x-2,y:v.y},hp,0,1)
    step(8)
    const hint=cue()
    assert.equal(m.hp,hp)
    assert.ok(!m.bomb)
    if(hp===100){
      assert.equal(hint.text,'Bomb burst → Smite · 0.13s')
      step(4)
      assert.equal(m.hp,0)
      assert.equal(g.time,hint.at)
      assert.equal(v.hp,hint.remaining)
      continue
    }
    assert.equal(hint.text,'250 HP to Smite')
    step(49)
    const at=m.bomb.until
    assert.equal(cue().at,at)
    const visible=g.concealed.bind(g)
    g.concealed=(e,t)=>e===m||visible(e,t)
    assert.equal(cue().text,'250 HP to Smite')
    g.concealed=visible
    m.y+=3
    assert.equal(cue().text,'250 HP to Smite')
    step(45)
    assert.equal(g.time,at)
    assert.equal(v.hp,1850)
  }
})

test('Smite follows a moving bomb carrier until a tower bolt actually reaches it',()=>{
  for(const side of [-1,1]){
    const {g,u,v,step,cue}=sunBinCast(0,{hp:1850})
    const m=g.add(1,'minion',{x:v.x-2,y:v.y},220,0,1)
    step(16)
    Object.assign(m,{speed:3.5,lane:1,skin:'warrior1',moving:true})
    Object.assign(g.add(0,'minion',{x:v.x+3,y:v.y},800,0,1),{speed:0,lane:1,skin:'warrior0',next:Infinity})
    g.bot=(unit,dt)=>{if(unit.kind==='minion')Match.prototype.bot.call(g,unit,dt)}
    const tower=g.defenses.find(a=>a.team===u.team&&a.kind==='tower')
    const bolt={u:tower,v:m,life:m.life,x:m.x+side*6.75,y:m.y,speed:30,damage:800}
    g.shots.push(bolt)
    const state=()=>[g.time,m.x,m.hp,m.bomb?.until,v.hp,bolt.x,bolt.done]
    const before=state(),hint=cue()
    assert.deepEqual(state(),before)
    assert.equal(hint.reason,'Bomb burst → Smite')
    const ticks=side===-1?8:7
    step(ticks-1)
    assert.equal(m.hp,20)
    assert.equal(v.hp,1850)
    assert.equal(cue().at,hint.at)
    step()
    assert.equal(g.time,hint.at)
    assert.equal(m.hp,0)
    assert.equal(v.hp,1390)
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
  }
})

test('a released allied spell or shot can detonate a bomb before its fuse without changing live HP',()=>{
  for(const [id,release] of [[109,11],[106,8],[142,6],[169,6]]){
    const {g,u,a,v,step,cue}=sunBinCast(0,{hp:1850})
    const m=g.add(1,'minion',{x:v.x-2,y:v.y},220,0,1)
    step(16)
    const bomb=m.bomb
    const ally=Object.assign(g.heroes[2],g.makeHero(heroes.find(h=>h.id===id),u.team,2),
      {x:a.x,y:a.y,ranks:[1,1,1]})
    if(id===169)g.attack(ally,m)
    else assert.ok(g.cast(ally,0,{x:1,y:0,distance:6}))
    step(release-1)
    assert.equal(cue().text,'250 HP to Smite')
    step()
    const hint=cue()
    assert.equal(hint.reason,'Bomb burst → Smite')
    assert.equal(hint.remaining,1390)
    assert.equal(m.bomb,bomb)
    assert.equal(m.hp,20)
    assert.equal(v.hp,1850)
    step(Math.round((hint.at-g.time)*30))
    assert.equal(m.hp,0)
    assert.equal(v.hp,hint.remaining)
  }
})

test('a bot saves Smite for its own attached fuse only inside the safe half second',()=>{
  const {g,u,v,step,cue}=sunBinCast(0,{own:true,hp:100})
  step(8)
  assert.equal(campFinishes(g,u,v),false)
  v.hp=2100
  step(79)
  v.hp=300
  assert.equal(campFinishes(g,u,v),false)
  step()
  assert.equal(cue().text,'Bomb burst KO · 0.5s')
  assert.equal(campFinishes(g,u,v),true)
  Object.assign(g.heroes.find(h=>h.team!==u.team),v.spawn)
  assert.equal(campFinishes(g,u,v),false)
})

function noteCast({buff='azure',hp=1750,angle=0,distance=6,side=0,own=false}={}){
  const state=scene(own?184:167,1511,buff)
  const {g,u,v}=state
  const a=own?u:Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===184),u.team,1))
  const x=Math.cos(angle),y=Math.sin(angle)
  Object.assign(a,{x:v.x-distance*x-side*y,y:v.y-distance*y+side*x,ranks:[1,1,1]})
  v.hp=hp
  assert.ok(g.cast(a,1,{x,y,distance}))
  return {...state,a}
}

test('Earworm forecasts the released note without advancing the real chain or changing launch damage',()=>{
  const {g,a,v,step,cue}=noteCast()
  step(5)
  assert.equal(cue().text,'150 HP to Smite')
  step()
  const n=g.notes[0],before={...n,trail:n.trail.slice(),visits:new Map(n.visits)}
  a.magic=1000
  const hint=cue()
  assert.equal(hint.text,'Earworm → Smite · 0.3s')
  assert.equal(hint.remaining,1534)
  assert.deepEqual(cue(),hint)
  assert.deepEqual(n,before)
  assert.equal(v.hp,1750)
  a.retired=true
  assert.equal(cue().at,undefined)
  a.retired=false
  step(9)
  assert.equal(v.hp,hint.remaining)
  assert.equal(g.time,hint.at)
  assert.equal(cue().text,'Smite now')
})

test('a soldier can intercept Earworm and a locked bounce cannot follow a replacement life',()=>{
  const {g,v,step,cue}=noteCast()
  const soldier=g.add(1,'minion',{x:v.x-3,y:v.y},1500,0,0)
  step(6)
  const hint=cue()
  assert.equal(hint.reason,'Earworm bounce → Smite')
  step(4)
  assert.equal(g.notes[0].visits.get(soldier),1)
  assert.equal(g.notes[0].target,v)
  assert.equal(cue().at,hint.at)
  v.life++
  assert.equal(cue().at,undefined)
  step(15)
  assert.equal(v.hp,1750)
  assert.equal(g.notes.length,0)
})

test('an Earworm return keeps its quarter damage and disappears if the relay is hidden',()=>{
  const {g,v,step,cue}=noteCast({hp:1850})
  const soldier=g.add(1,'minion',{x:v.x,y:v.y+2},1500,0,0)
  step(6)
  const hint=cue()
  assert.equal(hint.reason,'Earworm repeat → Smite')
  assert.equal(hint.remaining,1580)
  step(9)
  assert.equal(v.hp,1634)
  assert.equal(cue().at,hint.at)
  const visible=g.concealed.bind(g)
  g.concealed=(e,t)=>e===soldier||visible(e,t)
  assert.equal(cue().text,'34 HP to Smite')
  g.concealed=visible
  step(10)
  assert.equal(g.notes[0].visits.get(v),1)
  assert.equal(cue().remaining,1580)
  step(10)
  assert.equal(g.time,hint.at)
  assert.equal(v.hp,hint.remaining)
  assert.equal(cue().text,'Smite now')
})

test('no Earworm window when a chasing cheetah crosses the leash on the return tick',()=>{
  const {g,u,a,v,step,cue}=noteCast({buff:'cheetah',angle:7*Math.PI/4,distance:8.5,side:1.375,hp:1850})
  // Start nearer the sector boundary so the return and reset still coincide.
  for(const actor of [u,v,a]){actor.x-=.425;actor.y+=.425}
  step(6)
  for(let i=6;i<65;i++){
    assert.equal(cue()?.at,undefined)
    step()
  }
  assert.equal(g.notes.length,0)
  assert.ok(v.returning&&v.hp>1600&&v.hp<1850)
})

test('a lethal Earworm warns the player but a bot will not depend on a possible interception',()=>{
  const {g,u,v,step,cue}=noteCast({hp:100,own:true})
  step(6)
  assert.equal(cue().reason,'Earworm KO')
  assert.equal(campFinishes(g,u,v),false)
  step(9)
  assert.equal(v.hp,0)
})

function judgmentCast({distance=6,hp=1750,buff='azure',angle=0,side=0,own=false}={}){
  const state=scene(own?537:167,1511,buff)
  const {g,u,v}=state
  const a=own?u:Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===537),u.team,1))
  const x=Math.cos(angle),y=Math.sin(angle)
  Object.assign(a,{x:v.x-distance*x-side*y,y:v.y-distance*y+side*x,ranks:[1,1,1]})
  v.hp=hp
  assert.ok(g.cast(a,1,{x,y,distance}))
  return {...state,a}
}

test('Judgment follows both release branches without locking the live orb or moving its victim',()=>{
  for(const [distance,ticks] of [[4,9],[6,15]]){
    const {g,a,v,step,cue}=judgmentCast({distance})
    assert.equal(cue().text,'150 HP to Smite')
    step()
    a.magic=999
    const p=g.judgments[0],before={...p}
    const state=()=>[v.hp,v.x,v.y,v.stun,g.fx.length,g.warnings.length,g.seed,a.thunderCast.follow]
    const live=state()
    const hint=cue()
    assert.equal(hint.reason,'Judgment → Smite')
    assert.equal(hint.remaining,1558)
    assert.deepEqual(cue(),hint)
    assert.deepEqual(p,before)
    assert.deepEqual(state(),live)
    step(ticks-2)
    assert.equal(cue().text,'Judgment → Smite · 0.03s')
    assert.equal(p.detonate,hint.at)
    step()
    assert.equal(g.time,hint.at)
    assert.equal(v.hp,hint.remaining)
    assert.ok(v.stun>g.time&&v.x>v.spawn.x)
    assert.equal(cue().text,'Smite now')
  }
})

test('Judgment loses a replaced caster life, respects a locked blast and excludes a hidden blocker',()=>{
  const {g,a,v,step,cue}=judgmentCast()
  const m=g.add(1,'minion',{x:v.x-3,y:v.y},600,0,1)
  step()
  assert.equal(cue().at,undefined)
  const hidden=g.concealed.bind(g)
  g.concealed=(e,t)=>e===m||hidden(e,t)
  assert.equal(cue().reason,'Judgment → Smite')
  a.life++
  assert.equal(cue().at,undefined)
  a.life--
  g.concealed=hidden
  step(4)
  const p=g.judgments[0]
  assert.ok(p.detonate)
  const point={...p.center}
  m.y+=5
  assert.equal(cue().at,undefined)
  assert.deepEqual(p.center,point)
  step(4)
  assert.equal(v.hp,1750)
  assert.equal(m.hp,600)
})

test('Judgment from outside venom range can reset an idle Lizard inside its sector',()=>{
  for(const distance of [4,6]){
    const {a,v,step,cue}=judgmentCast({buff:'lizard',distance,angle:Math.PI*.6})
    v.aggro=null
    const close=distance===4
    assert.equal(inPosition(a,v,distance,1),close)
    step()
    assert.equal(cue().reason,close?'Judgment → Smite':undefined)
    v.hp=70
    assert.equal(cue().reason,'Judgment KO')
    v.hp=1750
    assert.ok(!v.returning&&!v.aggro&&v.x===v.spawn.x&&v.y===v.spawn.y)
    step(close?8:14)
    assert.equal(v.returning,!close)
    if(close){
      assert.equal(v.hp,1558)
      assert.equal(cue().text,'Smite now')
    }else{
      for(let i=0;i<15&&v.action!=='Burrow';i++)step()
      assert.equal(v.action,'Burrow')
      step(48)
      assert.ok(!v.returning&&v.hp===v.max&&v.action==='Idle')
    }
  }
})

test('Judgment warns about a knockback beyond Smite reach but keeps lethal hits and resets distinct',()=>{
  const {v,u,step,cue}=judgmentCast({distance:4})
  v.aggro=null
  u.x=v.x-6
  step()
  const warning=cue()
  assert.equal(warning.reason,'Close in for Smite')
  assert.equal(warning.remaining,undefined)
  v.hp=70
  assert.equal(cue().reason,'Judgment KO')
  v.hp=1750
  u.x+=2
  assert.equal(cue().reason,'Judgment → Smite')
  u.x-=2
  step(8)
  assert.equal(v.hp,1558)
  assert.ok(!v.returning)
  assert.equal(cue(),undefined)

  const c=judgmentCast({buff:'cheetah',distance:3.5,side:-1,angle:Math.PI/2})
  c.step()
  assert.equal(c.cue().at,undefined)
  c.step(8)
  assert.ok(c.v.returning)
})

test('an orb that misses the camp or can still be intercepted never makes a bot bank Smite',()=>{
  const miss=judgmentCast({distance:9})
  miss.step()
  assert.equal(miss.cue().at,undefined)
  miss.step(14)
  assert.equal(miss.v.hp,1750)
  const {g,u,v,step,cue}=judgmentCast({hp:70,distance:4,own:true})
  step()
  assert.equal(cue().reason,'Judgment KO')
  assert.equal(campFinishes(g,u,v),false)
  step(8)
  assert.equal(v.hp,0)
})

test('the third Beam pulse opens Smite at 800 ms with the launch stats and two prior Burning stacks',()=>{
  const {g,v,a,step,cue}=castFire(2,{hp:1950})
  const state=()=>[g.seed,g.queue.length,v.hp,v.burning,v.burningUntil,v.aggro,v.threat,a.blaze,a.face]
  const before=state(),hint=cue()
  assert.equal(hint.text,'Beam → Smite · 0.8s')
  assert.equal(hint.remaining,1566)
  a.magic=900
  a.ranks[2]=3
  assert.deepEqual(cue(),hint)
  assert.deepEqual(state(),before)
  for(const [ticks,hp,burning] of [[9,1830,1],[8,1702,2],[7,1566,3]]){
    assert.equal(cue().at,hint.at)
    step(ticks)
    assert.equal(v.hp,hp)
    assert.equal(v.burning,burning)
  }
  assert.equal(g.time,hint.at)
  assert.equal(cue().text,'Smite now')
})

test('turning, channel cancellation and lost caster life retire pending Beam contacts',()=>{
  const {g,a,v,step,cue}=castFire(2,{hp:1950})
  step(15)
  assert.equal(cue().reason,'Beam → Smite')
  a.face={x:0,y:1}
  assert.equal(cue().text,'230 HP to Smite')
  a.face={x:1,y:0}
  for(const key of ['life','retired','silence','stun']){
    const prev=a[key]
    a[key]=key==='life'?prev+1:key==='retired'?true:g.time+1
    assert.equal(cue().at,undefined)
    a[key]=prev
  }
  assert.equal(cue().reason,'Beam → Smite')
  assert.ok(g.cast(a,2))
  assert.ok(g.queue.some(job=>job.fn.beamShot))
  assert.equal(cue().at,undefined)
  step(24)
  assert.equal(v.hp,1830)
})

test('a Beam beyond the leash cannot promise Smite unless another live attacker holds the camp',()=>{
  for(const hold of [false,true]){
    const {g,a,u,v,step,cue}=castFire(2,{distance:12.25,hp:1680})
    if(hold)drawAggro(v,u,g.time)
    const threat=v.threat&&new Map(Array.from(v.threat,([k,r])=>[k,{...r}]))
    const hint=cue()
    assert.equal(hint.text,hold?'Beam → Smite · 0.3s':'80 HP to Smite')
    assert.deepEqual(v.threat,threat)
    assert.ok(!v.threat?.has(a))
    step(9)
    assert.equal(v.hp,1560)
    if(!hold)step()
    assert.equal(v.hp,hold?1560:v.max)
    if(hold)assert.equal(v.aggro,u)
  }
  const kill=castFire(2,{distance:12.25,hp:70})
  assert.equal(kill.cue().reason,'Beam KO')
  kill.step(9)
  assert.equal(kill.v.hp,0)
})

test('Beam and a second Angela share Burning in actual contact order',()=>{
  for(const [slot,hp,tick] of [[0,3000,39],[1,2100,24]]){
    const {g,u,v,a,step,cue}=castFire(2,{hp})
    const ally=Object.assign(g.heroes[2],g.makeHero(a.hero,u.team,2),{x:a.x,y:a.y,ranks:[1,1,1]})
    assert.ok(g.cast(ally,slot,{x:1,y:0,distance:6}))
    step(6)
    const hint=cue()
    assert.equal(hint.reason,'Beam → Smite')
    assert.ok(!v.burning)
    step(tick-6)
    assert.equal(g.time,hint.at)
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
  }
})

test('a channel blocks Smite and a bot never holds the spell for a steerable finish',()=>{
  const {g,u,v,step,cue}=castFire(2,{own:true,hp:100})
  assert.equal(cue(),undefined)
  assert.equal(huntContacts(g,u,v,g.time+.5)[0].name,'Beam')
  assert.equal(campFinishes(g,u,v),false)
  step(9)
  assert.equal(v.hp,0)
})

function castVolley({own=false,burst=false,distance=6,hp=1630}={}){
  const state=scene(own?110:167)
  const {g,u,v,step}=state
  const a=own?u:Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===110),u.team,1))
  Object.assign(a,{x:v.x-distance,y:v.y,ranks:[1,1,1]})
  Object.assign(v,{hp,aggro:null})
  assert.ok(g.cast(a,2,burst?{x:0,y:-1}:{x:1,y:0}))
  if(burst){
    step(30)
    assert.ok(g.cast(a,2))
    step(14)
  }else step(25)
  return {...state,a}
}

for(const burst of [false,true]){
  const name=burst?'Burst':'Volley',ticks=burst?5:6
  test(name+' counts only released arrows and opens Smite at the actual first impact',()=>{
    const {g,u,a,v,step,cue,preview}=castVolley({burst})
    assert.equal(cue().text,'30 HP to Smite')
    step()
    const state=()=>[g.seed,v.hp,v.aggro,v.hunters,a.volley?.left,g.feathers.map(p=>[p.x,p.y,p.left])]
    const before=state(),hint=cue()
    const contacts=huntContacts(g,u,v,g.time+1)
    assert.equal(contacts.length,burst?3:1)
    assert.ok(contacts.every(h=>h.name===name&&h.magic&&!h.basic&&h.conditional))
    assert.equal(hint.reason,name+' → Smite')
    assert.equal(hint.at,advanceTime(g.time,ticks/30))
    assert.deepEqual(cue(),hint)
    assert.deepEqual(state(),before)
    step(ticks-1)
    assert.equal(preview().lethal,false)
    assert.equal(cue().text,name+' → Smite · 0.03s')
    step()
    assert.ok(Math.abs(v.hp-hint.remaining)<1e-7)
    assert.ok(preview().lethal)
  })

  test(name+' keeps the second release when the first hit pulls the camp toward Garuda',()=>{
    const {v,step,cue}=castVolley({burst,hp:burst?1780:1675})
    step(3)
    const x=v.x,hint=cue()
    assert.equal(hint.text,name+' → Smite · 0.17s')
    step(4)
    assert.ok(v.x<x&&v.hp>1600)
    assert.equal(cue().at,hint.at)
    step()
    assert.ok(v.hp<=1600&&Math.abs(v.hp-hint.remaining)<1e-7)
  })

  test(name+' warns of a KO without making a bot rely on an interceptible arrow',()=>{
    const {g,u,v,cue,step}=castVolley({own:true,burst,distance:burst?6:3,hp:20})
    step()
    assert.equal(cue().reason,name+' KO')
    assert.equal(campFinishes(g,u,v),false)
    v.invulnerable=g.time+1
    assert.notEqual(cue()?.reason,name+' KO')
    v.invulnerable=0
    step(burst?5:3)
    assert.equal(v.hp,0)
  })
}

test('Burst can finish a nearby camp before any radial arrow leaves Garuda',()=>{
  const {g,u,v,cue,step}=castVolley({own:true,burst:true,distance:3,hp:20})
  const hint=cue()
  assert.equal(hint.reason,'Dread KO')
  assert.equal(hint.at,advanceTime(g.time,1/30))
  assert.equal(campFinishes(g,u,v),false)
  assert.equal(v.hp,20)
  step()
  assert.equal(v.hp,0)
})

test('a visible blocker can absorb Volley before the camp, even under protection',()=>{
  const {g,u,v,a,step,cue}=castVolley()
  const front=Object.assign(g.add(1,'minion',{x:v.x-3,y:v.y},600,1,1),{
    speed:0,lane:u.lane,invulnerable:g.time+1
  })
  step()
  assert.equal(cue().text,'30 HP to Smite')
  front.untargetableUntil=g.time+1
  assert.equal(cue().reason,'Volley → Smite')
  a.retired=true
  assert.equal(cue().text,'30 HP to Smite')
  a.retired=false
  front.untargetableUntil=0
  step(6)
  assert.equal(v.hp,1630)
})

test('a distant Volley can kill but cannot promise Smite through a camp reset',()=>{
  for(const hold of [false,true]){
    const {g,u,v,step,cue}=castVolley({distance:12.25})
    step(3)
    if(hold)drawAggro(v,u,g.time)
    const threat=v.threat&&new Map(Array.from(v.threat,([k,r])=>[k,{...r}]))
    assert.equal(cue().text,hold?'Volley → Smite · 0.4s':'30 HP to Smite')
    assert.deepEqual(v.threat,threat)
    v.hp=20
    assert.equal(cue().reason,'Volley KO')
    v.hp=1630
    step(12)
    assert.equal(v.hp,1586.8)
    if(!hold)step()
    assert.equal(v.hp,hold?1586.8:v.max)
  }
})

test('a hero who falls to the first Volley arrow exposes the camp to the next one',()=>{
  for(const shield of [0,500]){
    const {g,u,v,step,cue}=castVolley()
    step(3)
    const front=Object.assign(g.heroes[5],g.makeHero(heroes.find(h=>h.id===167),1,0),{
      x:v.x-3,y:v.y,hp:1,shield,shieldUntil:g.time+1,ranks:[1,1,1]
    })
    assert.equal(cue().text,shield?'30 HP to Smite':'Volley → Smite · 0.17s')
    assert.equal(huntContacts(g,u,v,g.time+1).length,shield?0:1)
    assert.deepEqual([front.hp,front.shield],[1,shield])
    step(5)
    assert.equal(!!front.hp,!!shield)
    assert.equal(v.hp,shield?1630:1586.8)
  }
})

test('simultaneous Burst arrows spend a hero shield only once before reaching the monster',()=>{
  for(const shield of [0,60,500]){
    const {g,u,v,step,cue}=castVolley({burst:true})
    step()
    const front=Object.assign(g.heroes[5],g.makeHero(heroes.find(h=>h.id===167),1,0),{
      x:v.x-3,y:v.y,hp:1,shield,shieldUntil:g.time+1,ranks:[1,1,1]
    })
    const count=shield===500?0:shield?1:2
    assert.equal(huntContacts(g,u,v,g.time+1).length,count)
    const hint=cue()
    assert.equal(hint.text,count?'Burst → Smite · 0.17s':'30 HP to Smite')
    assert.deepEqual([front.hp,front.shield],[1,shield])
    step(5)
    assert.ok(Math.abs(v.hp-(hint.remaining??1630))<1e-7)
  }
})

function castGlobal(id,distance=6){
  const setup=scene(),{g,u,v,step}=setup
  const a=Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===id),u.team,1),
    {x:v.x-distance,y:v.y,ranks:[1,1,1]})
  Object.assign(v,{hp:1630,aggro:null})
  const blocker=Object.assign(g.heroes[5],{x:v.x,y:v.y,hp:5000,revealed:270})
  assert.ok(g.cast(a,id===112?1:2,{x:1,y:0}))
  step(id===112?5:8)
  return {...setup,a,blocker}
}

test('Smite follows a second projectile when a physically immune blocker resists the first arrow’s stun and returns',()=>{
  for(const resist of [true,false]){
    const {g,u,v,step,cue}=scene()
    function shooter(id,i,d){
      return Object.assign(g.heroes[i],g.makeHero(heroes.find(h=>h.id===id),u.team,i),
        {x:v.x-d,y:v.y,ranks:[1,1,1]})
    }
    Object.assign(v,{hp:1630,aggro:null})
    const arrow=shooter(169,1,6),cannon=shooter(112,2,10)
    Object.assign(g.heroes[5],{x:v.x,y:v.y,hp:5000,revealed:270})
    assert.ok(g.cast(arrow,2,{x:1,y:0}))
    step(3)
    assert.ok(g.cast(cannon,1,{x:1,y:0}))
    step(6)
    const front=Object.assign(g.heroes[6],{x:v.x-4,y:v.y,hp:5000,max:5000,revealed:270,
      immune:270,indomitable:resist?270:0,recall:advanceTime(g.time,2/30)})
    const before=[front.hp,front.stun,front.recall,v.hp,g.seed]
    const hint=cue()
    assert.deepEqual([front.hp,front.stun,front.recall,v.hp,g.seed],before)
    if(resist){
      assert.equal(hint.reason,'Shark Cannon → Smite')
      assert.equal(hint.at,advanceTime(g.time,10/30))
    }else assert.equal(hint.text,'30 HP to Smite')
    step()
    assert.equal(front.stun>g.time,!resist)
    step(9)
    assert.equal(front.x===front.spawn.x,resist)
    assert.ok(Math.abs(v.hp-(hint.remaining??1630))<1e-7)
    assert.equal(cue().text,resist?'Smite now':'30 HP to Smite')
  }
})

for(const [id,name,ticks] of [[112,'Shark Cannon',5],[169,'Sun Arrow',8]]){
  test(name+' opens Smite on the visible hero impact, with no change to the flight or camp',()=>{
    const {g,u,v,blocker,step,cue,preview}=castGlobal(id)
    assert.equal(cue().text,'30 HP to Smite')
    step()
    const state=()=>[g.seed,v.hp,v.aggro,v.hunters,v.sunSlow,blocker.hp,
      [...g.rockets,...g.sunArrows].map(p=>[p.x,p.y,p.travel])]
    const before=state(),hint=cue()
    assert.equal(hint.reason,name+' → Smite')
    assert.equal(hint.at,advanceTime(g.time,ticks/30))
    assert.equal(huntContacts(g,u,v,hint.at-.001).length,0)
    const hits=huntContacts(g,u,v,hint.at)
    assert.equal(hits.length,1)
    assert.ok(hits[0].conditional)
    assert.deepEqual(cue(),hint)
    assert.deepEqual(state(),before)
    v.hp=10
    assert.equal(cue().reason,name+' KO')
    v.hp=1630
    step(ticks-1)
    assert.equal(preview().lethal,false)
    assert.equal(cue().text,name+' → Smite · 0.03s')
    step()
    assert.ok(Math.abs(v.hp-hint.remaining)<1e-7)
    assert.equal(cue().text,'Smite now')
  })

  test(name+' needs a visible intercept and respects independent protection on the monster',()=>{
    const {g,v,step,cue,blocker}=castGlobal(id)
    step()
    const concealed=g.concealed.bind(g)
    g.concealed=(e,t)=>e===blocker||concealed(e,t)
    assert.equal(cue().text,'30 HP to Smite')
    g.concealed=concealed
    blocker.y+=4
    assert.equal(cue().text,'30 HP to Smite')
    blocker.y=v.y
    blocker.invulnerable=g.time+1
    assert.equal(cue().text,'30 HP to Smite')
    blocker.invulnerable=0
    blocker.shroud=g.time+1
    v.shroud=g.time+1
    assert.equal(cue().text,'30 HP to Smite')
    assert.equal(v.shroud,g.time+1)
    v.shroud=0
    const hint=cue()
    assert.equal(hint.reason,name+' → Smite')
    assert.equal(blocker.shroud,g.time+1)
    step(ticks)
    assert.equal(blocker.shroud,0)
    assert.ok(Math.abs(v.hp-hint.remaining)<1e-7)
  })

  test(name+' cannot promise a secure after a leash reset but can predict a killing blow',()=>{
    for(const hold of [false,true]){
      const {g,u,v,step,cue}=castGlobal(id,12.25)
      step(6) // Inside the half-second KO warning window for either projectile.
      if(hold)drawAggro(v,u,g.time)
      const threat=v.threat&&new Map(Array.from(v.threat,([a,r])=>[a,{...r}]))
      v.hp=10
      const ko=cue()
      assert.equal(ko.reason,name+' KO')
      v.hp=1630
      if(hold)assert.equal(cue().reason,name+' → Smite')
      else assert.equal(cue().text,'30 HP to Smite')
      assert.deepEqual(v.threat,threat)
      step(Math.round((ko.at-g.time)*30))
      if(!hold){assert.ok(v.search&&v.hp<v.max);step()}
      assert.equal(v.hp===v.max,!hold)
    }
  })
}

test('Smite sees the opening cut only once and waits for a real shadow lock',()=>{
  for(const extra of [150,500]){
    const {g,u,v,preview,cue,step}=scene(153)
    u.ranks[0]=1
    v.hp=preview().damage+extra
    assert.ok(g.cast(u,0,{x:1,y:0}))
    const queue=g.queue.slice(),hp=v.hp
    const first=cue()
    assert.equal(first.text,extra===150?'Split → Smite · 0.20s':'500 HP to Smite')
    assert.deepEqual(cue(),first)
    assert.deepEqual(g.queue,queue)
    assert.equal(v.hp,hp)
    step(5)
    if(extra===150)assert.equal(cue().text,'Split → Smite · 0.03s')
    step()
    if(extra===150){
      assert.equal(cue().text,'Smite now')
      assert.equal(v.hp,first.remaining)
    }
    assert.ok(!huntContacts(g,u,v,261).some(h=>h.shadow||h.name==='Split'))
    step(2)
    const shadow=cue()
    if(extra===500){
      assert.equal(shadow.text,'Shadow → Smite · 0.17s')
      step(4)
      assert.equal(cue().text,'Shadow → Smite · 0.03s')
      step()
      assert.equal(v.hp,shadow.remaining)
      assert.equal(cue().text,'Smite now')
    }
  }
})

test('a real shadow follows its camp, while resets, immunity and stale lives clear the cue',()=>{
  const {g,u,v,preview,cue,step}=scene(153)
  u.ranks[0]=1
  v.hp=preview().damage+500
  assert.ok(g.cast(u,0,{x:1,y:0}))
  const hits=()=>huntContacts(g,u,v,261)
  v.moving=true
  assert.equal(hits().length,0)
  v.moving=false
  step(8)
  const job=g.queue.find(j=>j.fn.field?.kind==='shadow')
  const hit=cue()
  v.moving=true
  u.x=v.x+4.5
  assert.equal(hits().filter(h=>h.shadow).length,1)
  for(const [obj,key,value] of [[u,'life',u.life+1],[v,'life',v.life+1],[v,'immune',261],[u,'retired',true],[u,'fury',261],[job.fn.field,'target',g.heroes[5]]]){
    const old=obj[key]
    obj[key]=value
    assert.ok(!hits().some(h=>h.shadow),key)
    obj[key]=old
  }
  v.returning=true
  assert.equal(smiteWindow(g,{target:v}),undefined)
  v.returning=false
  // Following the pull around the bank adds one tick to the chase.
  const arrival=advanceTime(hit.at,1/30)
  const before=[v.x,v.y,v.route?.slice(),{...job.fn.field.flight}]
  assert.equal(cue().at,arrival)
  assert.deepEqual([v.x,v.y,v.route,job.fn.field.flight],before)
  v.hp=50
  assert.equal(cue().text,'Shadow KO · 0.20s')
  for(let i=0;i<6;i++){
    assert.equal(cue().at,arrival)
    assert.equal(v.hp,50)
    step()
  }
  assert.equal(g.time,arrival)
  assert.equal(v.hp,0)
})

test('Split checks late availability until the last scan and consumes a physically blocked visit',()=>{
  for(const n of [6,7,11,12]){
    const state=scene(153),{g,u,v,step}=state
    v.untargetableUntil=260+n/30
    castField(state,153,0)
    const contact=()=>huntContacts(g,u,v,261).find(h=>h.name==='Split')
    assert.equal(contact()?.at,n<12?v.untargetableUntil:undefined)
    const before=v.hp
    step(n-1)
    assert.equal(v.hp,before)
    step()
    assert.equal(v.hp<before,n<12)
    assert.ok(!contact())
  }
  const state=scene(153),{g,u,v,step}=state
  v.immune=260.21
  castField(state,153,0)
  const hp=v.hp
  assert.deepEqual(huntContacts(g,u,v,261),[])
  step(7)
  assert.deepEqual(huntContacts(g,u,v,261),[])
  assert.equal(v.hp,hp)
})

test('a nearby hero can take the shadow and an unassigned pack hit never reserves Smite',()=>{
  for(const hero of [false,true]){
    const state=scene(153,1511,'boar'),{g,u,v,step}=state
    const mate=v.wild.pack.find(m=>m!==v)
    awakenCamp(mate,g.time)
    Object.assign(mate,v.spawn,{next:Infinity})
    if(hero)Object.assign(g.heroes[5],v.spawn,{hp:5000,revealed:270})
    castField(state,153,0)
    step(6)
    v.hp=130 // A single Hunter pulse cannot finish this camp.
    assert.equal(campFinishes(g,u,v),false)
    g.sample=values=>values.includes(mate)?mate:values.at(-1)
    step(2)
    const locked=g.queue.find(j=>j.fn.field?.kind==='shadow').fn.field
    assert.equal(locked.target,hero?g.heroes[5]:mate)
    assert.equal(campFinishes(g,u,v),false)
    assert.ok(!huntContacts(g,u,v,261).some(h=>h.shadow))
    assert.equal(huntContacts(g,u,mate,261).some(h=>h.shadow),!hero)
  }
})

test('only a guaranteed personal Split finish can save Smite at a safe ordinary camp',()=>{
  for(const ally of [false,true])for(const locked of [false,true]){
    const state=scene(153),{g,u,v,step,cue}=state
    castField(state,153,0,ally)
    if(locked)step(8)
    v.hp=50
    assert.equal(cue().reason,locked?'Shadow KO':'Split KO')
    assert.equal(campFinishes(g,u,v),!ally)
    Object.assign(g.heroes[5],v.spawn,{revealed:270})
    assert.equal(campFinishes(g,u,v),false)
    step(locked?5:6)
    assert.equal(v.hp,0)
  }
})

if(process.env.SPLIT_SWEEP==='1')test('Gao’s Smite predictions match both golems and both river bosses at the promised tick',()=>{
  let checks=0,count=0
  for(const buff of ['azure','crimson','tyrant','overlord'])for(const ally of [false,true])for(const rank of [1,3,6]){
    for(const offset of [-40,50,80,150,180,275,320,370,480,600])for(const mode of ['plain','late','block']){
      const {g,u,v,step,cue,preview}=scene(153,1511,buff)
      const a=ally?Object.assign(g.heroes[1],g.makeHero(u.hero,u.team,1)):u
      Object.assign(a,{...v.spawn,ranks:[rank,1,1],nextShop:999})
      v.hp=preview().damage+offset
      if(mode==='late')v.untargetableUntil=260+7/30
      if(mode==='block')v.immune=260.21
      assert.ok(g.cast(a,0,{x:1,y:0}))
      const hits=[]
      for(let i=0;i<=13;i++){
        for(const h of hits)if(h.at===g.time){
          checks++
          assert.ok(Math.abs(v.hp-(h.remaining??0))<1e-6,
            [buff,ally,rank,offset,mode,g.time,h.text,h.remaining,v.hp].join(' '))
        }
        if(!v.hp)break
        const next=cue()
        if(/^(Split|Shadow)/.test(next?.text))hits.push(next)
        step()
      }
      count++
    }
  }
  assert.equal(count,720)
  assert.ok(checks>1500)
})

function strikeCamp(distance=6,buff='azure',side=0,rank=1){
  const state=scene(167,1511,buff),{g,u,v,preview}=state
  const a=Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===153),u.team,1))
  Object.assign(a,{x:v.x-distance,y:v.y+side,ranks:[1,1,rank]})
  v.hp=preview().damage+100
  assert.ok(g.cast(a,2,{x:1,y:0}))
  const hits=()=>huntContacts(g,u,v,261).filter(h=>h.name==='Strike')
  return {...state,a,dash:a.strike,hits}
}

test('Smite counts Strike once, at the first sweep across the golem, without advancing its cursor',()=>{
  const {g,u,v,cue,step,dash,hits}=strikeCamp()
  const saved={...dash,seen:new Set(dash.seen)},hp=v.hp
  const first=cue()
  assert.equal(first.text,'Strike → Smite · 0.6s')
  assert.deepEqual(cue(),first)
  assert.deepEqual(dash,saved)
  step(15)
  assert.equal(cue().text,'Strike → Smite · 0.03s')
  assert.equal(hits().length,1)
  v.hp=50
  assert.equal(cue().reason,'Strike KO')
  assert.equal(campFinishes(g,u,v),false)
  v.hp=hp
  step()
  assert.equal(v.hp,first.remaining)
  assert.equal(g.time,first.at)
  assert.equal(cue().text,'Smite now')
  assert.ok(dash.seen.has(v))
  step()
  assert.equal(hits().length,0)
})

test('Strike drops an interrupted approach but keeps a committed landing until the last active scan',()=>{
  for(const mode of ['interrupt','immune','late','expired']){
    const {g,a,v,step,dash,hits,cue}=strikeCamp()
    if(mode==='interrupt')a.stun=261
    if(mode==='immune')v.immune=260.54
    if(mode==='late'||mode==='expired')v.untargetableUntil=260+(mode==='late'?20:21)/30
    const hit=hits()[0],hp=v.hp
    assert.equal(!!hit,mode==='late',mode)
    step(17)
    a.stun=261
    assert.equal(a.strike,null)
    assert.equal(dash.seen.has(v),mode==='immune')
    assert.equal(v.hp,hp)
    if(hit){
      assert.equal(hits()[0].at,hit.at)
      assert.equal(hit.conditional,true)
      assert.equal(hits()[0].conditional,false)
      assert.equal(g.queue.find(j=>j.fn.field?.kind==='gao').fn.field.strike,dash)
    }
    step(2)
    if(hit)assert.equal(cue(),undefined)
    step()
    assert.equal(v.hp<hp,!!hit)
    if(hit)assert.equal(cue().text,'Smite now')
    assert.equal(hits().length,0)
    step()
    assert.equal(dash.seen.has(v),mode==='immune'||mode==='late')
  }
})

test('Smite omits Strike for hidden or chasing camps, hostile casters and stale casts',()=>{
  const {u,g,v,a,cue,hits}=strikeCamp()
  for(const [actor,key,value] of [[v,'moving',true],[v,'returning',true],[a,'team',1-u.team],
    [a,'retired',true],[a,'life',a.life+1],[a,'hp',0],[v,'y',v.y+2.51]]){
    const old=actor[key]
    actor[key]=value
    assert.equal(hits().length,0,key)
    actor[key]=old
  }
  assert.equal(hits().length,1)
  g.concealed=e=>e===v
  assert.equal(cue(),undefined)
})

test('Strike uses the invasion penalty where Gao reaches the camp, even when he starts outside',()=>{
  const {g,u,step}=scene()
  g.time=120
  const v=g.camps.find(c=>c.side!==u.team&&c.buff==='lizard')
  awakenCamp(v,g.time)
  Object.assign(u,v.spawn)
  Object.assign(v,{hp:1700,next:Infinity,aggro:u})
  const a=Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===153),u.team,1))
  Object.assign(a,{x:v.x+6,y:v.y,ranks:[1,1,1]})
  assert.equal(invading(a,g.time),false)
  assert.ok(g.cast(a,2,{x:-1,y:0}))
  const first=smiteWindow(g,smitePreview(g,u,{smiteUnit:v}))
  assert.equal(first.reason,'Strike → Smite')
  step(Math.round((first.at-g.time)*30))
  assert.equal(invading(a,g.time),true)
  assert.equal(v.hp,first.remaining)
})

if(process.env.STRIKE_SWEEP==='1')test('Smite forecasts match Strike across both golems and river pits on each scan',()=>{
  let checks=0
  for(const buff of ['azure','crimson','tyrant','overlord'])for(const rank of [1,3]){
    for(const distance of [1,4,6,8,8.26])for(const side of [0,2.5,2.51])for(const mode of ['plain','late','immune','stun']){
      const {g,v,a,step,cue,hits}=strikeCamp(distance,buff,side,rank)
      if(mode==='late')v.untargetableUntil=260.62
      if(mode==='immune')v.immune=260.55
      if(mode==='stun')a.stun=260.25
      const pending=[]
      for(let n=0;n<21;n++){
        const next=cue()
        if(next?.reason==='Strike → Smite')pending.push(next)
        const hp=v.hp,contact=hits()[0]
        step()
        const detail=[buff,rank,distance,side,mode,n].join(' ')
        assert.equal(v.hp<hp,contact?.at===g.time,detail)
        if(next&&contact)assert.equal(next.at,contact.at,detail)
        for(const h of pending)if(h.at===g.time){
          checks++
          assert.ok(Math.abs(v.hp-h.remaining)<1e-6,detail)
        }
      }
    }
  }
  assert.ok(checks>1000)
})

test('Smite keeps a carrier explosion on the same tick as a delayed allied Frostbite',()=>{
  const {g,u,a,v,step,cue}=sunBinCast(0,{hp:1850})
  const m=g.add(1,'minion',{x:v.x-2,y:v.y},500,0,1)
  step(16)
  assert.ok(m.bomb)
  const ally=Object.assign(g.heroes[2],g.makeHero(heroes.find(h=>h.id===169),u.team,2),
    {x:a.x,y:a.y,gold:5000})
  assert.ok(purchase(ally,indexOf(1128)))
  g.attack(ally,m)
  const shot=g.shots.find(s=>s.u===ally)
  m.hp=shot.damage+10
  assert.equal(cue().text,'250 HP to Smite')
  for(let n=0;n<12&&shot.launch;n++)step()
  assert.ok(!shot.launch)
  const hint=cue()
  assert.equal(hint.reason,'Bomb burst → Smite')
  assert.ok(!shot.roll.used)
  assert.equal(hint.remaining,1390)
  step(Math.round((hint.at-g.time)*30)-1)
  assert.ok(m.hp>0&&m.hp<20&&shot.roll.used)
  assert.equal(v.hp,1850)
  assert.equal(cue().at,hint.at)
  step()
  assert.equal(m.hp,0)
  assert.equal(v.hp,hint.remaining)
})

test('Earworm offers a repeat Smite window only if the leaping relay can receive the bounce',()=>{
  for(const delay of [0,3,15,29,30,31]){
    const {g,u,v,step,cue}=scene()
    // Keep Smite available through the launch. The second note arrives
    // before Lu Bu’s follow-up sweep can damage the monster.
    u.indomitable=Infinity
    const a=Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===184),u.team,1))
    const e=Object.assign(g.heroes[5],g.makeHero(heroes.find(h=>h.id===123),1,1))
    Object.assign(a,{x:v.x-6,y:v.y,ranks:[1,1,1],nextShop:Infinity})
    Object.assign(e,{x:v.x,y:v.y+2.5,ranks:[1,1,1],revealed:Infinity,nextShop:Infinity})
    assert.ok(g.cast(e,2,{x:0,y:-1,distance:1}))
    step(delay)
    v.hp=1850
    assert.ok(g.cast(a,1,{x:1,y:0,distance:6}))
    step(6)
    const n=g.notes[0]
    const state=()=>[v.hp,n.contacts,n.visits.size,n.target,e.x,e.y,e.untargetableUntil,e.invulnerable]
    const before=state(),hint=cue()
    assert.deepEqual(state(),before)
    assert.equal(hint.reason==='Earworm repeat → Smite',delay>=30,JSON.stringify({delay,hint:hint.text}))
    if(delay>=30){
      const visible=g.concealed.bind(g)
      g.concealed=(unit,t)=>unit===e||visible(unit,t)
      assert.equal(cue().at,undefined)
      g.concealed=visible
    }
    step(9)
    assert.equal(v.hp,1634)
    if(delay===0){
      assert.equal(n.target,e)
      assert.equal(cue().at,undefined)
      assert.equal(n.target,e)
    }
    if(delay>=30){
      assert.equal(hint.at,cue().at)
      step(Math.round((hint.at-g.time)*30)-1)
      assert.equal(v.hp,1634)
      step()
      assert.equal(v.hp,hint.remaining)
      assert.equal(cue().text,'Smite now')
    }else{
      step(3)
      assert.equal(g.notes.length,0)
      assert.equal(v.hp,1634)
    }
  }
})

test('a Blade Tempest crossing redirects the visible Earworm Smite window through Kaizer',()=>{
  for(const y of [0,2.5]){
    const {g,v,step,cue}=noteCast()
    const e=Object.assign(g.heroes[5],g.makeHero(heroes.find(h=>h.id===193),1,1))
    Object.assign(e,{x:v.x-4.5,y:v.y+y,ranks:[1,1,1],revealed:Infinity,nextShop:Infinity})
    assert.ok(g.cast(e,1,{x:0,y:-1}))
    step(6)
    const before=[e.x,e.y,e.stun,g.notes[0].contacts]
    const hint=cue()
    assert.deepEqual([e.x,e.y,e.stun,g.notes[0].contacts],before)
    assert.equal(hint.reason,y?'Earworm bounce → Smite':'Earworm → Smite')
    step(Math.round((hint.at-g.time)*30)-1)
    assert.equal(v.hp,1750)
    step()
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
  }
})

function timeCamp(crosses=false){
  const s=scene(),{g,u,v}=s
  const a=Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===118),u.team,1))
  Object.assign(a,{x:v.x-10,y:v.y,ranks:[1,1,1]})
  v.hp=1700
  const k=g.makeHero(heroes.find(h=>h.id===193),1,1)
  Object.assign(k,{x:a.x+6,y:v.y+(crosses?4:0),ranks:[1,1,1],revealed:300,nextShop:300})
  g.units.push(k)
  g.heroes.push(k)
  return {...s,a,k}
}

test('Smite timing follows a visible Blade Tempest blocking Time Bomb or opening Time Lapse by the camp',()=>{
  for(const slot of [0,2])for(const crosses of [false,true]){
    const {g,v,a,k,step,cue}=timeCamp(crosses)
    assert.ok(g.cast(k,1,{x:0,y:crosses?-1:1}))
    assert.ok(g.cast(a,slot,{x:1,y:0}))
    step(8)
    const before=[k.x,k.y,k.bomb,k.silence,v.hp,g.timeShots[0].left]
    const hint=cue()
    const ticks=slot?(crosses?9:19):crosses?undefined:14
    if(ticks)assert.equal(hint.at,advanceTime(g.time,ticks/30))
    else assert.equal(hint.text,'100 HP to Smite')
    assert.deepEqual(cue(),hint)
    assert.deepEqual([k.x,k.y,k.bomb,k.silence,v.hp,g.timeShots[0].left],before)
    step((ticks??30)-1)
    assert.equal(v.hp,1700)
    step()
    assert.equal(v.hp,ticks?hint.remaining:1700)
    if(!ticks)assert.equal(k.bomb.owner,a)
  }
})

test('a visible carrier can bring a bomb into Smite range on the fuse tick before the first cut',()=>{
  for(const x of [-1,1]){
    const {g,u,v,a,k,step,cue}=timeCamp()
    assert.ok(g.cast(a,0,{x:1,y:0}))
    step(20)
    const bomb=k.bomb
    assert.equal(bomb.owner,a)
    step(Math.round((bomb.until-g.time)*30)-5)
    assert.ok(g.cast(k,1,{x,y:0}))
    const hits=huntContacts(g,u,v,bomb.until)
    assert.equal(hits.some(h=>h.name==='Bomb burst'),x>0)
    const hint=cue()
    assert.equal(hint.at,x>0?bomb.until:undefined)
    const concealed=g.concealed.bind(g)
    g.concealed=(e,...rest)=>e===k||concealed(e,...rest)
    assert.equal(cue().at,undefined)
    g.concealed=concealed
    assert.equal(k.bomb,bomb)
    step(4)
    assert.equal(v.hp,1700)
    step()
    assert.equal(v.hp,x>0?hint.remaining:1700)
  }
})

function brandCamp(own=false){
  const state=scene(own?193:167),{g,u,v}=state
  const a=own?u:g.makeHero(heroes.find(h=>h.id===193),u.team,1)
  if(!own){g.units.push(a);g.heroes.push(a)}
  Object.assign(a,{x:v.x-(own?2:8),y:v.y,ranks:[1,1,1],nextShop:Infinity})
  v.hp=1700
  assert.ok(g.cast(a,0,{x:1,y:0}))
  return {...state,a}
}

test('Vortex Brand opens a Smite window only after release and a clear path past Blade Tempest',()=>{
  for(const offset of [0,3])for(const first of [false,true]){
    const {g,v,a,step,cue}=brandCamp()
    const e=g.makeHero(heroes.find(h=>h.id===193),1,1)
    Object.assign(e,{x:a.x+3,y:v.y+offset,revealed:300,nextShop:300,ranks:[1,1,1]})
    g.units.push(e)
    g.heroes.splice(g.heroes.indexOf(a)+Number(!first),0,e)
    assert.ok(g.cast(e,1,{x:0,y:offset?-1:1}))
    step(2)
    assert.equal(cue().text,'100 HP to Smite')
    step()
    const before=[a.blade.x,a.blade.seen.size,a.cd[0],e.x,e.y,e.brandSlow,v.hp,v.threat?.size]
    const hint=cue(),clear=first&&offset===0
    assert.equal(hint.text,clear?'Vortex Brand → Smite · 0.4s':'100 HP to Smite')
    const visible=g.concealed.bind(g)
    g.concealed=(unit,t)=>unit===e||visible(unit,t)
    assert.equal(cue().reason,'Vortex Brand → Smite')
    g.concealed=visible
    assert.deepEqual(cue(),hint)
    assert.deepEqual([a.blade.x,a.blade.seen.size,a.cd[0],e.x,e.y,e.brandSlow,v.hp,v.threat?.size],before)
    step(10)
    assert.equal(v.hp,1700)
    step()
    assert.equal(v.hp,clear?hint.remaining:1700)
    if(clear)assert.equal(g.time,hint.at)
  }
})

test('Vortex Brand keeps a bounce lock on a visible camp life and never spends live visits',()=>{
  const {g,v,a,step,cue}=brandCamp()
  const relay=g.add(1,'minion',{x:v.x-3,y:v.y},1500,0,0)
  step(3)
  const hint=cue()
  assert.equal(hint.reason,'Vortex Brand → Smite')
  assert.ok(hint.at>advanceTime(g.time,11/30))
  step(6)
  assert.equal(a.blade.target,v)
  assert.equal(cue().at,hint.at)
  assert.deepEqual([...a.blade.seen],[relay])
  v.life++
  assert.equal(cue().at,undefined)
  step(18)
  assert.equal(v.hp,1700)
})

test('a lethal Vortex Brand never makes a bot rely on a projectile for a Smite secure',()=>{
  const {g,u,v,step,cue}=brandCamp(true)
  v.hp=100
  step(3)
  assert.equal(cue().reason,'Vortex Brand KO')
  assert.equal(campFinishes(g,u,v),false)
  step(2)
  assert.equal(v.hp,0)
})

test('Smite ignores retired or opposing throws and physical protection can end the chain',()=>{
  const {g,v,a,step,cue}=brandCamp()
  step(3)
  assert.equal(cue().reason,'Vortex Brand → Smite')
  a.retired=true
  assert.equal(cue().at,undefined)
  a.retired=false
  a.team=1
  assert.equal(cue().at,undefined)
  a.team=g.player.team
  v.teleportGuards=1
  assert.equal(huntContacts(g,g.player,v,g.time+1).length,0)
  v.teleportGuards=0
  const relay=Object.assign(g.heroes[5],g.makeHero(heroes.find(h=>h.id===167),1,0),{
    x:v.x-3,y:v.y,revealed:300,nextShop:300,ranks:[1,1,1]
  })
  assert.ok(cue().at)
  relay.immune=300
  assert.equal(cue().at,undefined)
  relay.immune=0
  relay.shroud=300
  assert.equal(cue().at,undefined)
  assert.equal(relay.shroud,300)
  step(16)
  assert.equal(v.hp,1700)
  assert.equal(relay.shroud,0)
})

test('Sling sees Blade Tempest before its movement tick when estimating a Smite opening',()=>{
  for(const [x,offset,lands] of [[3,0,false],[4,0,true],[4,3,false]]){
    const state=scene(),{g,v,cue,step}=state
    v.hp=1650
    const {a,flying}=pierce(state,153,8)
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===193),1,1),{
      x:a.x+x,y:v.y+offset,ranks:[1,1,1],revealed:300,nextShop:300
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(e,1,{x:0,y:offset?-1:1}))
    step(3)
    const shot=flying(),before=[e.x,e.y,e.hp,e.dagger,shot.left,shot.seen.size]
    const hint=cue()
    assert.equal(hint.reason,lands?'Sling → Smite':undefined)
    const visible=g.concealed.bind(g)
    g.concealed=(unit,t)=>unit===e||visible(unit,t)
    assert.equal(cue().reason,'Sling → Smite')
    g.concealed=visible
    assert.deepEqual([e.x,e.y,e.hp,e.dagger,shot.left,shot.seen.size],before)
    step(10)
    assert.equal(v.hp,1650)
    step()
    assert.equal(v.hp,lands?hint.remaining:1650)
    assert.equal(!!v.dagger,lands)
  }
})

test('a lethal Soul Impact, Sling, Oak Bolt or Fan opens Smite on a visible carrier’s burst unless a defense saves them',()=>{
  for(const [id,draw,at,direct] of [[109,8,6,10],[153,0,7,0],[174,17,5,7],[106,5,10,16]])for(const save of ['none','shield','curtain']){
    const {g,u,v,step,cue}=scene()
    v.hp=1650
    function caster(id,team,x,y){
      const a=Object.assign(g.makeHero(heroes.find(h=>h.id===id),team,1),{
        x,y,ranks:[1,1,1],revealed:300,nextShop:300
      })
      g.heroes.push(a)
      g.units.push(a)
      return a
    }
    const a=caster(id,u.team,v.x-8,v.y)
    const e=caster(193,1,v.x-2.5,v.y+3)
    const sun=caster(118,u.team,e.x-3,e.y)
    assert.ok(g.cast(sun,0,{x:1,y:0}))
    step(16)
    const bomb=e.bomb
    assert.ok(bomb)
    e.hp=100
    if(save==='shield')Object.assign(e,{shield:1000,shieldUntil:300})
    if(save==='curtain')e.weapons=new Set([1127])
    assert.ok(g.cast(a,id===153?1:0,{x:1,y:0}))
    step(draw)
    assert.ok(g.cast(e,1,{x:0,y:-1}))
    step(3)
    const dies=save==='none'
    const opening=id===106?'Fan → Smite':id===174?'Oak Bolt → Smite':id===109?'Soul Impact → Smite':undefined
    const before=[e.x,e.y,e.hp,e.shield,e.curtainReady,bomb.until,v.hp]
    const hint=cue()
    assert.equal(hint.reason,dies?'Bomb burst → Smite':opening)
    if(dies)assert.equal(hint.at,advanceTime(g.time,at/30))
    const visible=g.concealed.bind(g)
    g.concealed=(unit,t)=>unit===e||visible(unit,t)
    assert.equal(cue().reason,opening??'Sling → Smite')
    g.concealed=visible
    assert.deepEqual(cue(),hint)
    assert.equal(e.bomb,bomb)
    assert.deepEqual([e.x,e.y,e.hp,e.shield,e.curtainReady,bomb.until,v.hp],before)
    step(at-1)
    assert.equal(v.hp,1650)
    step()
    assert.equal(v.hp,dies?hint.remaining:1650)
    assert.equal(e.hp===0,dies)
    if(direct&&!dies){
      step(direct-at)
      assert.equal(v.hp,hint.remaining)
    }
  }
})

test('Oak Bolt forecasts Smite after a visible Tempest crossing in either hero order',()=>{
  for(const enters of [false,true])for(const first of [false,true]){
    const state=scene(),{g,u,v,step,cue}=state
    const {a,flying}=pierce(state,174,8)
    v.hp=1650
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===193),1,1),{
      x:a.x+3,y:v.y+(enters?3:0),ranks:[1,1,1],revealed:300,nextShop:300
    })
    g.units.push(e)
    g.heroes.splice(g.heroes.indexOf(a)+Number(!first),0,e)
    step(17)
    assert.ok(g.cast(e,1,{x:0,y:enters?-1:1}))
    step(3)
    const bolt=flying(),before=[bolt.x,bolt.distance,bolt.seen.size,e.hp,e.x,e.y,v.hp]
    const hint=cue()
    assert.equal(hint.reason,'Oak Bolt → Smite')
    assert.equal(hint.at,advanceTime(g.time,7/30))
    const hit=huntContacts(g,u,v,g.time+.5).find(h=>h.u===a)
    assert.equal(hit.power,bolt.damage*(enters?.85:1))
    assert.equal(hit.minimum,bolt.damage*.4)
    const visible=g.concealed.bind(g)
    g.concealed=(unit,t)=>unit===e||visible(unit,t)
    const clear=cue()
    assert.equal(clear.remaining<hint.remaining,enters)
    g.concealed=visible
    assert.deepEqual([bolt.x,bolt.distance,bolt.seen.size,e.hp,e.x,e.y,v.hp],before)
    step(4)
    assert.equal(bolt.seen.has(e),enters)
    assert.equal(cue().remaining,hint.remaining)
    step(3)
    assert.equal(g.time,hint.at)
    assert.equal(v.hp,hint.remaining)
  }
})

test('a visible Tempest crossing can shift Smite from the first fan pass to the return',()=>{
  for(const enters of [false,true]){
    const {g,a,v,step,cue}=qiaoCast(0,{distance:8,hp:2000})
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===193),1,1),{
      x:a.x+4,y:a.y+(enters?3:0),ranks:[1,1,1],revealed:300,nextShop:300
    })
    g.heroes.push(e)
    g.units.push(e)
    step(5)
    assert.ok(g.cast(e,1,{x:0,y:enters?-1:1}))
    step(3)
    const f=a.fan,before=[e.x,e.y,e.hp,f.x,f.hits,f.seen.size,a.breeze,v.hp]
    const hint=cue()
    assert.equal(hint.reason,enters?'Fan return → Smite':'Fan → Smite')
    const visible=g.concealed.bind(g)
    g.concealed=(unit,t)=>unit===e||visible(unit,t)
    assert.equal(cue().reason,'Fan → Smite')
    g.concealed=visible
    assert.deepEqual(cue(),hint)
    assert.deepEqual([e.x,e.y,e.hp,f.x,f.hits,f.seen.size,a.breeze,v.hp],before)
    step(Math.round((hint.at-g.time)*30)-1)
    assert.ok(v.hp>1600)
    step()
    assert.equal(v.hp,hint.remaining)
    assert.equal(g.time,hint.at)
  }
})

test('Moonslash holds a pulled golem for its second cut and advances the Hunter opening',()=>{
  for(const [hp,tick,reason] of [[1650,3,'Moonslash'],[1800,11,'Moonslash'],[1900,18,'Hunter']]){
    const {g,u,v,cue,step}=scene(538)
    Object.assign(u,{x:v.x-4,ranks:[1,1,1]})
    Object.assign(v,{hp,aggro:null})
    assert.ok(g.cast(u,0,{x:1,y:0}))
    const hint=cue()
    assert.equal(hint.reason,reason+' → Smite')
    assert.equal(hint.at,advanceTime(g.time,tick/30))
    assert.deepEqual(cue(),hint)
    assert.equal(v.hp,hp)
    assert.ok(!v.stun&&!v.hunters)
    assert.ok(g.queue.filter(job=>job.fn.cut).every(job=>!job.fn.cut.seen.size))
    step(3)
    assert.ok(v.stun>g.time)
    if(tick>3){
      assert.equal(cue().at,hint.at)
      step(tick-4)
      assert.equal(cue().text,reason+' → Smite · 0.03s')
      step()
    }
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
  }
})

test('Moonslash follows the original strip, closing ticks, spent visits and caster life',()=>{
  for(const [tick,expected] of [[8,[8,11]],[9,[11]],[16,[16]],[17,[]]]){
    const {g,u,v,step}=scene(538)
    Object.assign(u,{x:v.x-1,ranks:[1,1,1]})
    v.untargetableUntil=advanceTime(g.time,tick/30)
    assert.ok(g.cast(u,0,{x:1,y:0}))
    Object.assign(u,{y:v.y+2,stun:261})
    const read=()=>huntContacts(g,u,v,261).filter(h=>h.name==='Moonslash').map(h=>Math.round((h.at-260)*30))
    assert.deepEqual(read(),expected)
    for(const key of ['life','retired','hp']){
      const before=u[key]
      u[key]=key==='life'?u.life+1:key==='retired'?true:0
      assert.deepEqual(read(),[])
      u[key]=before
    }
    step(tick)
    assert.deepEqual(read(),expected.filter(n=>n>tick))
    assert.equal(v.hp<v.max,expected.includes(tick))
    step(17-tick)
    assert.deepEqual(read(),[])
  }
})

function cloudCamp(dx=-6,dy=2){
  const setup=scene(),{g,u,v}=setup
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===538),u.team,1),
    {ranks:[1,1,1],x:v.x+dx,y:v.y+dy})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,{hp:1650,aggro:null})
  u.x=v.x-4
  assert.ok(g.cast(a,1,{x:dx>0?-1:1,y:0}))
  return {...setup,a,dash:a.cloudStrike}
}

test('Smite tracks Cloudchaser’s actual dash, terrain deflection and wider closing slash',()=>{
  for(const [dx,dy,tick] of [[2,0,6],[-2,0,7],[-6,2,11],[-6,-2,0]]){
    const {g,u,v,cue,step,a,dash}=cloudCamp(dx,dy)
    const before=[a.x,a.y,dash.previous,dash.seen.size,v.hp,v.featherSlow]
    const hits=huntContacts(g,u,v,g.time+1)
    const hint=cue()
    assert.deepEqual(cue(),hint)
    assert.deepEqual([a.x,a.y,dash.previous,dash.seen.size,v.hp,v.featherSlow],before)
    if(!tick){
      assert.ok(dash.length<2)
      assert.equal(hint.text,'50 HP to Smite')
      assert.deepEqual(hits,[])
      step(18)
      assert.equal(v.hp,1650)
      continue
    }
    assert.equal(hits.length,1)
    assert.equal(hits[0].conditional,true)
    assert.equal(hint.reason,'Cloudchaser → Smite')
    assert.equal(hint.at,advanceTime(g.time,tick/30))
    step(tick-1)
    assert.equal(cue().text,'Cloudchaser → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
    assert.ok(v.featherSlow>g.time&&dash.seen.has(v))
    assert.deepEqual(huntContacts(g,u,v,g.time+1),[])
  }
})

test('a broken, expired, opposing or already spent Cloudchaser never promises a Smite opening',()=>{
  for(const mode of ['life','action','team','dead','late','expired','stun','immune','return']){
    const {g,u,v,a,dash,step}=cloudCamp()
    const hits=()=>huntContacts(g,u,v,g.time+1).filter(h=>h.name==='Cloudchaser')
    if(mode==='life')a.life++
    if(mode==='action')a.action='Idle'
    if(mode==='team')a.team=1-u.team
    if(mode==='dead')a.hp=0
    if(mode==='late'||mode==='expired'||mode==='stun'){
      v.untargetableUntil=advanceTime(g.time,(mode==='expired'?18:17)/30)
      step(12)
      if(mode==='stun')a.stun=g.time+1
    }
    if(mode==='immune')v.immune=g.time+.4
    if(mode==='return')v.returning=true
    if(mode==='late'){
      assert.equal(hits()[0].at,advanceTime(g.time,5/30))
      step(5)
      assert.ok(v.hp<1650)
    }
    assert.deepEqual(hits(),[],mode)
    if(mode==='immune'||mode==='stun'){
      step(18)
      assert.equal(v.hp,1650)
      assert.equal(dash.seen.has(v),mode==='immune')
    }
  }
})

test('a bot never gives up Smite for its own interruptible Cloudchaser',()=>{
  const {g,u,v,cue}=scene(538)
  Object.assign(u,{x:v.x+2,ranks:[1,1,1]})
  v.hp=80
  assert.ok(g.cast(u,1,{x:-1,y:0}))
  assert.equal(cue(),undefined) // Smite is locked during the dash.
  assert.ok(huntContacts(g,u,v,g.time+.5).some(hit=>hit.name==='Cloudchaser'&&hit.conditional))
  assert.equal(campFinishes(g,u,v),false)
})

function starCamp(x,y=0){
  const state=scene(),{g,u,v}=state
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===538),u.team,1),
    {x:v.x+x,y:v.y+y,ranks:[1,1,1]})
  g.heroes.push(a)
  g.units.push(a)
  u.x=v.x-4
  Object.assign(v,{hp:1990,aggro:null})
  assert.ok(g.cast(a,2,{x:1,y:0}))
  return {...state,a}
}

test('Starburn follows a pulled golem through the stabs and the return, even on a shortened dash',()=>{
  for(const x of [-6,-4,-3]){
    const {g,u,a,v,cue,step}=starCamp(x),star=a.star
    const expected=[15,21,24,26,28,33]
    const tick=expected[4],name='Starburn stab'
    if(x===-4)assert.ok(star.length<6)
    const before=()=>[a.x,a.y,star.stabs,star.seen.size,v.hp,v.x,v.y,v.stun,v.aggro,v.threat?.size,g.fx.length]
    const state=before()
    const hits=huntContacts(g,u,v,g.time+2)
    assert.deepEqual(hits.map(h=>Math.round((h.at-g.time)*30)),expected)
    assert.ok(hits.every(h=>h.conditional))
    const hint=cue()
    assert.equal(hint.at,advanceTime(g.time,tick/30))
    assert.equal(hint.reason,name+' → Smite')
    assert.deepEqual(before(),state)
    const actual=[]
    for(let i=1;i<=39;i++){
      const hp=v.hp
      if(i<=tick)assert.deepEqual([cue().at,cue().remaining],[hint.at,hint.remaining])
      if(i===tick)assert.equal(cue().text,name+' → Smite · 0.03s')
      step()
      if(v.hp<hp)actual.push(i)
      if(i===tick){
        assert.equal(v.hp,hint.remaining)
        assert.equal(cue().text,'Smite now')
      }
    }
    assert.deepEqual(actual,expected)
  }
})

test('Starburn drops canceled, retired, stale or obstructed passes from the Smite cue',()=>{
  const {g,u,a,v,cue,step}=starCamp(-6)
  const read=()=>huntContacts(g,u,v,g.time+2).filter(h=>h.star)
  for(const [key,value] of [['team',1-u.team],['life',a.life+1],['retired',true],['hp',0]]){
    const old=a[key]
    a[key]=value
    assert.deepEqual(read(),[])
    a[key]=old
  }
  v.hp=100
  assert.equal(cue().text,'Starburn KO · 0.5s')
  v.hp=1990
  step(15)
  assert.equal(read().length,5)
  assert.ok(g.cast(a,2,{x:1,y:0}))
  assert.deepEqual(read(),[])
  const miss=starCamp(-6,-2)
  assert.equal(miss.cue().text,'390 HP to Smite')
  miss.step(39)
  assert.equal(miss.v.hp,1990)
})

function roaringCamp(spin,x=-2){
  const state=scene(),{g,u,v,step}=state
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===538),u.team,1),{ranks:[1,1,1],x:50,y:48})
  g.heroes.push(a)
  g.units.push(a)
  v.aggro=null
  u.x=v.x-4
  assert.ok(g.cast(a,2,{x:1,y:0}))
  step(spin?15:42)
  Object.assign(a,v.spawn,{x:v.spawn.x+x})
  Object.assign(v,v.spawn,{hp:1850,moving:false,aggro:null,next:Infinity})
  assert.ok(g.cast(a,2,{x:1,y:0}))
  return {...state,a,field:g.queue.find(j=>j.fn.spearBurn).fn.field}
}

test('Smite follows Roaring Sun’s physical strike and every separate burn as the camp advances',()=>{
  for(const [spin,x] of [[true,-2],[false,-2],[false,-5]]){
    const {g,u,a,v,cue,step,field}=roaringCamp(spin,x)
    const state=()=>[v.hp,v.x,v.y,v.aggro,v.threat?.size,field.lit,field.seen.size,g.queue.length]
    const before=state(),hint=cue()
    assert.equal(hint.reason,'Spear burn → Smite')
    const tick=spin?33:18
    assert.equal(hint.at,advanceTime(g.time,tick/30))
    const hits=huntContacts(g,u,v,g.time+2)
    assert.equal(hits[0].name,spin?'Spin':'Sweep')
    assert.equal(hits[0].magic,false)
    assert.ok(hits.slice(1).every(h=>h.spearBurn&&h.magic))
    if(!spin)assert.equal(hits[1].at,hits[0].at)
    assert.deepEqual(state(),before)
    for(let n=1;n<=tick;n++){
      const current=cue()
      assert.equal(current.at,hint.at)
      assert.equal(current.remaining,hint.remaining)
      if(n===tick)assert.equal(current.text,'Spear burn → Smite · 0.03s')
      step()
    }
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
    if(x===-5)assert.ok(v.x<v.spawn.x&&v.aggro===a)
  }
})

test('fixed spear fire ignores Shroud, but respects a spent cast life, a dead owner and the final burn',()=>{
  for(const spin of [true,false]){
    const {g,u,a,v,cue,step}=roaringCamp(spin)
    const last=spin?87:90
    step(last-1)
    Object.assign(v,{hp:1630,shroud:g.time+1})
    const hits=()=>huntContacts(g,u,v,g.time+2)
    for(const [key,value] of [['life',a.life+1],['retired',true],['team',1-u.team],['hp',0]]){
      const prev=a[key]
      a[key]=value
      assert.deepEqual(hits(),[])
      a[key]=prev
    }
    assert.equal(hits().length,1)
    const hint=cue()
    assert.equal(hint.text,'Spear burn → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint.remaining)
    assert.ok(v.shroud>g.time)
    assert.deepEqual(hits(),[])
  }
})

function wildfireCamp(distance=10,weapons){
  const state=scene(),{g,u,v,step}=state
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===538),u.team,1),v.spawn,
    {x:v.x-distance,stacks:3,willUntil:g.time+5,weapons})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,{aggro:null,hp:1850})
  u.x=v.x-4
  g.attack(a,v)
  const fire=g.queue.find(job=>job.fn.wildfire).fn.wildfire
  assert.deepEqual(huntContacts(g,u,v,g.time+2),[])
  for(let n=0;n<=30&&!fire.origin;n++)step()
  assert.ok(fire.origin&&!fire.seen.has(v))
  return {...state,fire,a}
}

test('Smite tracks a released Wildfire through stun and a preceding Hunter tick',()=>{
  for(const [distance,n] of [[7,2],[10,6],[11.5,8]]){
    const {g,u,v,a,step,cue,fire}=wildfireCamp(distance)
    a.stun=g.time+2
    if(distance===10){
      u.x=v.x-1
      startHunt(g,u,v)
      v.hunters.get(u).next=advanceTime(g.time,1/30)
    }
    const before=[fire.previous,fire.seen.size,a.critCharge,v.hp,v.aggro]
    const hint=cue()
    assert.equal(hint.at,advanceTime(g.time,n/30))
    assert.equal(hint.reason,'Wildfire → Smite')
    assert.deepEqual([fire.previous,fire.seen.size,a.critCharge,v.hp,v.aggro],before)
    step(n-1)
    if(distance===10)assert.ok(v.hp<1850)
    assert.equal(cue().text,'Wildfire → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint.remaining)
    assert.ok(fire.seen.has(v))
    assert.equal(cue().text,'Smite now')
    assert.deepEqual(huntContacts(g,u,v,g.time+2),[])
  }
})

test('Wildfire keeps visited camps and stale waves out of the Smite countdown',()=>{
  const {g,u,v,a,cue,fire,step}=wildfireCamp()
  for(const [key,value] of [['life',a.life+1],['retired',true],['team',1-u.team],['hp',0]]){
    const prev=a[key]
    a[key]=value
    assert.equal(cue().text,'250 HP to Smite')
    a[key]=prev
  }
  v.immune=g.time+1
  assert.equal(cue().text,'250 HP to Smite')
  step(6)
  v.immune=0
  assert.ok(fire.seen.has(v))
  assert.equal(cue().text,'250 HP to Smite')
  step(4)
  assert.equal(v.hp,1850)
})

test('a later swing cannot spend the weapon roll that Wildfire is still carrying',()=>{
  const {a,fire,v,cue,step}=wildfireCamp(10,new Set([1155]))
  assert.ok(fire.roll&&!fire.roll.used)
  a.weaponRoll={life:a.life,used:true}
  assert.equal(cue().text,'250 HP to Smite')
  assert.ok(!fire.roll.used)
  fire.roll.used=true
  const hint=cue()
  assert.equal(hint.reason,'Wildfire → Smite')
  step(6)
  assert.equal(v.hp,hint.remaining)
})

function warriorCamp(distance=2){
  const state=scene(),{g,u,v}=state
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===193),u.team,1),v.spawn,
    {x:v.x-distance,ranks:[1,1,1]})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,{aggro:null,hp:1840})
  u.x=v.x-4
  assert.ok(g.cast(a,2))
  return {...state,a}
}

test('Invincible Warrior predicts Smite after the armor blast or a later 500 ms burn, even through Shroud',()=>{
  for(const blast of [true,false]){
    const {g,u,a,v,step,cue}=warriorCamp(blast?4:2)
    if(blast)v.hp=1650
    a.stun=v.shroud=v.immune=g.time+2
    const before=[a.warrior.count,a.armorUntil,v.hp,v.shroud,g.queue.length]
    const hint=cue(),n=blast?30:45
    assert.deepEqual([a.warrior.count,a.armorUntil,v.hp,v.shroud,g.queue.length],before)
    assert.equal(hint.at,advanceTime(g.time,n/30))
    const label=blast?'Armor blast':'Armor burn'
    assert.equal(hint.reason,label+' → Smite')
    assert.deepEqual(huntContacts(g,u,v,g.time+2).map(h=>h.name),['Armor blast','Armor burn','Armor burn'])
    step(n-1)
    assert.equal(cue().text,label+' → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint.remaining)
    assert.ok(v.shroud>g.time)
    assert.equal(cue().text,'Smite now')
  }
})

test('Invincible Warrior drops stale armor, recast timers and the spent final burn',()=>{
  const {g,u,a,v,step,cue}=warriorCamp()
  step(30)
  const contacts=()=>huntContacts(g,u,v,g.time+2)
  for(const [key,value] of [['life',a.life+1],['retired',true],['team',1-u.team],['hp',0],['summoning',a.summoning-.5]]){
    const prev=a[key]
    a[key]=value
    assert.deepEqual(contacts(),[])
    a[key]=prev
  }
  a.cd[2]=0
  assert.ok(g.cast(a,2))
  assert.deepEqual(contacts().map(h=>h.name),['Armor blast','Armor burn','Armor burn'])
  step(269)
  v.hp=1620
  const hint=cue()
  assert.equal(hint.text,'Armor burn → Smite · 0.03s')
  step()
  assert.equal(v.hp,hint.remaining)
  assert.deepEqual(contacts(),[])
})

test('Invincible Warrior respects the player steering out of blast range before release',()=>{
  for(const leave of [false,true]){
    const {g,u,v,step,cue}=scene(193)
    delete g.playerActions
    Object.assign(v,{aggro:null,hp:1650})
    Object.assign(u,{x:v.x-4.9,ranks:[1,1,1]})
    assert.ok(g.cast(u,2))
    step(27)
    g.input.move.x=leave?-1:1
    const hint=cue()
    assert.equal(hint.reason,leave?undefined:'Armor blast → Smite')
    step(3)
    assert.equal(v.hp,leave?1650:hint.remaining)
  }
})

function mechCamp(i){
  const state=scene(),{g,u,v}=state
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===114),u.team,1),v.spawn,
    {x:v.x-2,ranks:[1,1,1]})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,{aggro:null,hp:i===2?2000:1850})
  u.x=v.x-4
  assert.ok(g.cast(a,i,{x:1,y:0}))
  if(!i)g.attack(a,v)
  return {...state,a}
}

test('Smite counts the Liu Shan slam, Robo Smash or second spin pulse at the live damage tick',()=>{
  for(const [i,n,name] of [[0,15,'Slam'],[1,9,'Robo Smash'],[2,33,'Mech spin']]){
    const {g,u,a,v,step,cue}=mechCamp(i)
    const state=()=>[v.hp,v.stun,v.mechSlow,v.aggro,a.mechSpin?.count]
    const before=state()
    const hint=cue()
    assert.equal(hint.at,advanceTime(g.time,n/30))
    assert.equal(hint.reason,name+' → Smite')
    assert.ok(huntContacts(g,u,v,g.time+2).every(h=>h.conditional))
    assert.deepEqual(state(),before)
    step(n-1)
    assert.equal(cue().text,name+' → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
    if(i!==2)assert.ok(v.stun>g.time)
  }
})

test('Liu Shan respects physical immunity before Shroud, and stops after the last spin',()=>{
  const {g,u,a,v,step,cue}=mechCamp(2)
  v.hp=1650
  v.immune=g.time+.7
  v.shroud=g.time+2
  assert.equal(cue().at,advanceTime(g.time,48/30))
  // A golem has no Staff shield. Let the synthetic Shroud expire
  // after checking that physical immunity left it untouched.
  v.shroud=g.time+.7
  const hint=cue()
  assert.equal(hint.at,advanceTime(g.time,33/30))
  step(18)
  assert.ok(v.shroud>g.time)
  assert.equal(v.hp,1650)
  step(15)
  assert.equal(v.hp,hint.remaining)
  step(60)
  assert.equal(a.mechSpin.count,6)
  assert.deepEqual(huntContacts(g,u,v,g.time+2),[])
})

test('Liu Shan never spends an uncertain slam roll or reveals retired and opposing casts',()=>{
  const {u,a,v,cue}=mechCamp(0)
  const roll=a.mechJump.roll={life:a.life}
  assert.equal(cue().text,'250 HP to Smite')
  assert.equal(roll.used,undefined)
  roll.used=true
  for(const [key,value] of [['retired',true],['team',1-u.team],['hp',0]]){
    const prev=a[key]
    a[key]=value
    assert.equal(cue().text,'250 HP to Smite')
    a[key]=prev
  }
  assert.equal(cue().reason,'Slam → Smite')
  assert.equal(v.hp,1850)
})

function hammerCamp(i,d){
  const state=scene(),{g,u,v}=state
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===117),u.team,1),v.spawn,
    {x:v.x-d,ranks:[1,1,1]})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,{aggro:null,hp:i===2?1900:2050})
  u.x=v.x-4
  assert.ok(g.cast(a,i,{x:1,y:0}))
  return {...state,a}
}

test('Wuyan opens Smite with Shock and Awe, an edge hit or two interior Hurricane pulses',()=>{
  for(const [i,d,n,name] of [[1,2.5,22,'Shock and Awe'],[1,6.5,22,'Shock and Awe'],
    [2,2,24,'Hurricane'],[2,3.25,12,'Hurricane edge'],[2,6.75,12,'Hurricane edge']]){
    const {g,u,a,v,step,cue}=hammerCamp(i,d)
    if(d===6.75)assert.ok(g.cast(a,0,{x:1,y:0}))
    const state=()=>[g.seed,v.hp,v.stoneUntil,v.aggro,a.x,a.y,a.hurricane?.count,a.hurricane?.speed]
    const before=state(),hint=cue()
    assert.equal(hint.at,advanceTime(g.time,n/30))
    assert.equal(hint.reason,name+' → Smite')
    assert.ok(huntContacts(g,u,v,g.time+2).every(h=>h.conditional))
    assert.deepEqual(state(),before)
    step(n-1)
    assert.equal(cue().text,name+' → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint.remaining)
    assert.ok(!v.stoneUntil&&!v.petrifiedUntil)
    assert.equal(cue().text,'Smite now')
  }
})

test('Wuyan drops interrupted dashes, stale quakes and exhausted spins from Smite',()=>{
  const stopped=hammerCamp(2,6.75)
  assert.ok(stopped.g.cast(stopped.a,0,{x:1,y:0}))
  stopped.a.stun=stopped.g.time+1
  assert.equal(stopped.cue().text,'300 HP to Smite')
  stopped.step(12)
  assert.equal(stopped.v.hp,1900)
  const quake=hammerCamp(1,2.5)
  quake.a.life++
  assert.equal(quake.cue().text,'450 HP to Smite')
  const {g,u,a,v,cue,step}=hammerCamp(2,2)
  v.hp=v.max
  step(95)
  v.hp=1650
  assert.equal(cue().text,'Hurricane → Smite · 0.03s')
  step()
  assert.equal(a.hurricane,null)
  assert.deepEqual(huntContacts(g,u,v,g.time+2),[])
})

test('Wuyan can steer into or away from the next Hurricane pulse with Smite held',()=>{
  for(const leave of [false,true]){
    const {g,u,v,step,cue}=scene(117)
    delete g.playerActions
    Object.assign(v,{aggro:null,hp:1650})
    Object.assign(u,{x:v.x-3.5,ranks:[1,1,1]})
    assert.ok(g.cast(u,2))
    step(9)
    g.input.move.x=leave?-1:1
    const hint=cue()
    assert.equal(hint.reason,leave?undefined:'Hurricane edge → Smite')
    step(3)
    assert.equal(v.hp,leave?1650:hint.remaining)
  }
})

function halberdCamp(i=0,d=3){
  const state=scene(),{g,u,v}=state
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===123),u.team,1),v.spawn,
    {x:v.x-d,ranks:[1,1,1]})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,{aggro:null,hp:2050})
  u.x=v.x-4
  assert.ok(g.cast(a,i,{x:1,y:0,distance:d}))
  return {...state,a}
}

test('Lu Bu opens Smite at Thrust or sweep damage, never at the launch',()=>{
  for(const [i,d] of [[0,3],[0,5.25],[2,3.4],[2,5]]){
    const {g,u,a,v,step,cue}=halberdCamp(i,d)
    if(i)step(35)
    const n=i?28:20,label=i?'Halberd sweep':'Thrust'
    const state=()=>[v.hp,v.shroud,v.stun,v.aggro,a.x,a.y,a.enchant,g.seed]
    const before=state(),hint=cue()
    assert.equal(hint.at,advanceTime(g.time,n/30))
    assert.equal(hint.reason,label+' → Smite')
    assert.ok(huntContacts(g,u,v,g.time+2).every(h=>h.conditional))
    assert.deepEqual(state(),before)
    step(n-1)
    assert.equal(v.hp,2050)
    assert.equal(cue().text,label+' → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
  }
})

test('Lu Bu preserves enchant on the sweep and spends Shroud only on the landing',()=>{
  const {g,u,a,v,step,cue}=halberdCamp(2)
  step(39)
  v.ranks=[1,1,1]
  v.immune=v.shroud=a.enchant=g.time+2
  const hint=cue()
  assert.equal(hint.reason,'Halberd sweep → Smite')
  assert.equal(hint.remaining,1400)
  assert.equal(v.shroud,g.time+2)
  step(6)
  assert.ok(v.shroud<=g.time)
  assert.equal(v.hp,2050)
  assert.equal(v.aggro,null)
  assert.equal(cue(),undefined)
  step(6)
  assert.equal(cue().remaining,1400)
  step(12)
  assert.equal(v.hp,hint.remaining)
})

test('Lu Bu only forecasts true Thrust damage through a visible hero and drops missing casts',()=>{
  const {g,u,a,v,cue,step}=halberdCamp()
  const e=Object.assign(g.heroes.find(e=>e.team!==u.team),v.spawn,{y:v.y+1,revealed:g.time+2})
  v.immune=a.enchant=g.time+2
  const future=()=>huntContacts(g,u,v,g.time+2)
  assert.equal(cue().remaining,1450)
  e.shroud=g.time+2
  assert.equal(cue().text,'450 HP to Smite')
  const concealed=g.concealed
  e.shroud=0
  g.concealed=actor=>actor===e
  assert.equal(cue().text,'450 HP to Smite')
  g.concealed=concealed
  for(const [key,value] of [['retired',true],['team',1],['hp',0],['halberdSlash',null]]){
    const saved=a[key]
    a[key]=value
    assert.deepEqual(future(),[])
    a[key]=saved
  }
  step(20)
  assert.equal(v.hp,1450)
})

test('an enchanted Thrust does not start Hunter pulses for an allied jungler',()=>{
  const {g,u,a,v,cue,step}=halberdCamp()
  Object.assign(a,{gold:10000,common:'smite'})
  assert.ok(purchase(a,indexOf(1511)))
  Object.assign(g.heroes.find(e=>e.team!==u.team),v.spawn,{y:v.y+1,revealed:g.time+2})
  v.hp=2210
  assert.equal(cue().text,'610 HP to Smite')
  step(20)
  assert.equal(v.hp,1610)
  assert.ok(!v.hunters?.has(a))
  step(15)
  assert.equal(v.hp,1610)
  assert.equal(cue().text,'10 HP to Smite')
})

test('Lu Bu can steer the edge of a committed Thrust into or away from a Smite target',()=>{
  for(const leave of [false,true]){
    const {g,u,v,cue,step}=scene(123)
    delete g.playerActions
    Object.assign(v,{aggro:null,hp:1950})
    Object.assign(u,{x:v.x-5.25,ranks:[1,1,1]})
    assert.ok(g.cast(u,0,{x:1,y:0}))
    step(17)
    g.input.move.x=leave?-1:1
    const hint=cue()
    assert.equal(hint.reason,leave?undefined:'Thrust → Smite')
    step(3)
    assert.equal(v.hp,leave?1950:hint.remaining)
  }
})

function dianCamp(slot,d=4){
  const state=scene(),{g,u,v}=state
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===129),u.team,1),v.spawn,
    {x:v.x-d,ranks:[1,1,1]})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,{hp:1850,aggro:null,moving:false})
  u.x=v.x-4
  assert.ok(g.cast(a,slot,{x:1,y:0,distance:d}))
  const field=g.queue.find(job=>job.fn.field?.kind==='dian').fn.field
  return {...state,a,field}
}

test('Dian Wei opens Smite on Outburst, its true follow-up or the Leap of Fury contact',()=>{
  for(const [slot,d,name] of [[1,3,'Outburst'],[1,3,'Fury'],[2,5,'Leap of Fury']]){
    const {g,u,a,v,step,cue,field}=dianCamp(slot,d)
    const n=slot===1?8:18
    if(name==='Fury'){a.fury=g.time+1;v.hp=2000}
    const state=()=>[a.x,a.y,a.fury,v.hp,v.aggro,v.dianSlow,g.seed,field.seen.size,g.queue.length]
    const before=state(),hint=cue()
    assert.equal(hint.at,advanceTime(g.time,n/30))
    assert.equal(hint.reason,name+' → Smite')
    assert.ok(huntContacts(g,u,v,g.time+2).every(h=>h.conditional))
    assert.deepEqual(state(),before)
    step(n-1)
    assert.equal(cue().text,name+' → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
    assert.ok(field.seen.has(v))
    assert.deepEqual(huntContacts(g,u,v,g.time+2),[])
  }
})

test('Dian Wei waits out physical immunity during Outburst but never repeats a blocked visit',()=>{
  for(const key of ['immune','invulnerable','shroud']){
    const {g,u,a,v,step,cue}=dianCamp(1,3)
    Object.assign(v,{ranks:[1,1,1],[key]:advanceTime(g.time,12/30)})
    const planned=cue()
    if(key==='immune')assert.equal(planned.at,v.immune)
    else if(key==='invulnerable')assert.equal(planned,undefined)
    else assert.equal(planned.text,'250 HP to Smite')
    for(const [key,value] of [['life',a.life+1],['team',1],['retired',true],['hp',0]]){
      const saved=a[key]
      a[key]=value
      assert.deepEqual(huntContacts(g,u,v,g.time+2),[])
      a[key]=saved
    }
    step(11)
    assert.equal(v.hp,1850)
    step(3)
    assert.equal(v.hp,key==='immune'?planned.remaining:1850)
  }
})

test('Dian Wei only adds 2% true damage after a successful leap, including before Fury activates',()=>{
  for(const blocked of [false,true]){
    const {g,u,a,v,step}=dianCamp(2)
    if(blocked)Object.assign(v,{shroud:g.time+1,ranks:[1,1,1]})
    step(16)
    assert.ok(g.cast(a,1))
    const hits=huntContacts(g,u,v,g.time+2)
    assert.equal(hits.filter(h=>h.name==='Fury').length,blocked?0:1)
    assert.ok(!a.fury)
    step(2)
    assert.equal(a.fury>g.time,!blocked)
    step(6)
    assert.ok(v.hp<1850)
  }
})

test('Dian Wei follows held movement until the first stomp scan with Smite held',()=>{
  for(const leave of [false,true]){
    const {g,u,v,step,cue}=scene(129)
    delete g.playerActions
    Object.assign(v,{aggro:null,hp:1800})
    Object.assign(u,{x:v.x-4.2,ranks:[1,1,1]})
    assert.ok(g.cast(u,1))
    step(5)
    g.input.move.x=leave?-1:1
    const hint=cue()
    assert.equal(hint.reason,leave?undefined:'Outburst → Smite')
    step(3)
    assert.equal(v.hp,leave?1800:hint.remaining)
  }
})

function cleaveCamp(d=3,fury=false){
  const state=scene(),{g,u,v}=state
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===129),u.team,1),v.spawn,
    {x:v.x-d,ranks:[1,1,1],fury:fury?g.time+1:0})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,{hp:fury?2050:1850,aggro:null,moving:false})
  u.x=v.x-4
  assert.ok(g.cast(a,0))
  g.attack(a,v)
  const field=g.queue.find(job=>job.fn.field?.kind==='dian').fn.field
  return {...state,a,field}
}

test('Dian Wei opens Smite on the third Cleave tick, including a charging hit and Fury',()=>{
  for(const [d,fury] of [[2,false],[5,false],[3,true]]){
    const {g,u,a,v,step,cue,field}=cleaveCamp(d,fury)
    const state=()=>[a.x,a.y,a.fury,v.hp,v.aggro,g.seed,field.seen.size,field.lock,g.shots.length]
    const before=state(),hint=cue()
    assert.equal(hint.text,'Cleave → Smite · 0.10s')
    const [hit]=huntContacts(g,u,v,g.time+2)
    assert.ok(hit.basic&&hit.conditional)
    assert.equal(hit.fury,fury?v.max*.02:0)
    assert.deepEqual(state(),before)
    step(2)
    assert.equal(cue().text,'Cleave → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
    assert.ok(field.seen.has(v))
    assert.deepEqual(huntContacts(g,u,v,g.time+2),[])
  }
})

test('Dian Wei rejects broken Cleave locks and unresolved weapon rolls in Smite',()=>{
  const {g,u,a,v,field,cue}=cleaveCamp(5)
  const current=g.concealed
  const values=[[field.lock,'lostTarget',true],[a,'stun',g.time+.05],[v,'life',v.life+1],
    [a,'life',a.life+1],[a,'retired',true],[a,'team',1],[a,'hp',0],[field,'roll',{life:a.life}],
    [g,'concealed',e=>e===v]]
  for(const [unit,key,value] of values){
    const old=unit[key]
    unit[key]=value
    assert.deepEqual(huntContacts(g,u,v,g.time+2),[])
    unit[key]=old
  }
  assert.equal(g.concealed,current)
  assert.equal(cue().reason,'Cleave → Smite')
  a.stun=advanceTime(g.time,1/30)
  assert.equal(cue().reason,'Cleave → Smite')
  v.aggro=a
  v.hp=10
  assert.equal(campFinishes(g,a,v),false)
})

test('Dian Wei checks Cleave after shots already released on the same tick',()=>{
  const {g,u,v,step,cue}=cleaveCamp()
  v.hp=1700
  g.shots.push({u,v,life:v.life,handX:v.x,x:v.x-3,y:v.y,speed:30,damage:200})
  assert.equal(cue().reason,'Shot → Smite')
  const remaining=cue().remaining
  step(3)
  assert.ok(Math.abs(v.hp-remaining)<1e-6)
})

function magmaCamp(d){
  const state=scene(),{g,u,v}=state
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===105),u.team,1),v.spawn,
    {x:v.x-d,ranks:[1,1,1]})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,{hp:1850,aggro:null,moving:false})
  u.x=v.x-4
  assert.ok(g.cast(a,1))
  return {...state,a}
}

test('Magma Slam opens Smite only when the golem reaches the inner rings through terrain',()=>{
  for(const [d,fixed,opens] of [[2,false,true],[5,false,true],[5,true,false],[-5,false,false]]){
    const {g,u,a,v,step,cue}=magmaCamp(d)
    if(fixed)v.indomitable=g.time+2
    const state=()=>[v.x,v.y,v.hp,v.slamSlow,v.slamRate,v.aggro,a.magma,g.seed,g.queue.length]
    const before=state(),hint=cue(),hits=huntContacts(g,u,v,g.time+2)
    assert.equal(hits.length,1)
    assert.ok(hits[0].conditional)
    assert.equal(hint.text,opens?'Magma Slam → Smite · 1.0s':'250 HP to Smite')
    assert.deepEqual(state(),before)
    step(29)
    assert.equal(v.hp,1850)
    assert.equal(cue().text,opens?'Magma Slam → Smite · 0.03s':'250 HP to Smite')
    step()
    assert.equal(v.hp<=1600,opens)
    if(opens){
      assert.equal(hint.remaining,v.hp)
      assert.equal(cue().text,'Smite now')
    }else assert.equal(cue().text,'10 HP to Smite')
    assert.deepEqual(huntContacts(g,u,v,g.time+2),[])
  }
})

test('Magma Slam warns before the golem is pulled beyond Smite reach',()=>{
  const {u,v,cue,step}=magmaCamp(5)
  u.x=v.x+5
  assert.equal(cue().text,'Close in for Smite · 1.0s')
  step(30)
  assert.ok(v.hp<1600&&u.x-v.x>7)
  assert.equal(cue(),undefined)
})

test('Magma Slam ignores inactive charges, protected bodies and lost ownership',()=>{
  const {g,u,a,v,cue}=magmaCamp(4)
  for(const [unit,key,value] of [[a,'magma',null],[a,'life',a.life+1],[a,'hp',0],
    [a,'team',1],[a,'retired',true],[v,'immune',g.time+2],[v,'shroud',g.time+2]]){
    const old=unit[key]
    unit[key]=value
    assert.equal(cue().text,'250 HP to Smite')
    unit[key]=old
  }
  assert.equal(cue().reason,'Magma Slam → Smite')
})

function tremorCamp(hp){
  const state=scene(),{g,u,v}=state
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===105),u.team,1),v.spawn,
    {x:v.x-4,ranks:[1,1,1]})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,{hp,aggro:null,moving:false})
  u.x=v.x-4
  assert.ok(g.cast(a,2,{x:1,y:0,distance:4}))
  return {...state,a}
}

test('Tremor Smash opens Smite on the first, second or third hit without double counting earlier fists',()=>{
  for(const [hp,tick,label] of [[1700,23,'0.8s'],[1960,36,'1.2s'],[2350,77,'2.0s']]){
    const {g,u,v,a,step,cue}=tremorCamp(hp)
    const state=()=>[a.x,a.y,a.tremor.stage,a.tremor.landed,v.hp,v.aggro,v.slamSlow,v.stun,g.seed]
    const before=state()
    const hits=huntContacts(g,u,v,g.time+2)
    assert.deepEqual(hits.map(h=>[h.name,h.power,h.conditional]),[['Tremor Smash',200,true],['Tremor Smash',400,true]])
    assert.deepEqual(state(),before)
    const wait=Math.max(0,tick-60)
    if(wait){
      assert.equal(cue().text,'750 HP to Smite')
      step(wait)
    }
    const hint=cue()
    assert.equal(hint.text,'Tremor Smash → Smite · '+label)
    step(tick-wait-1)
    assert.ok(v.hp>1600)
    assert.equal(cue().text,'Tremor Smash → Smite · 0.03s')
    step()
    assert.equal(hint.remaining,v.hp)
    assert.equal(cue().text,'Smite now')
    assert.equal(v.launchedUntil>g.time,tick===77)
    assert.equal(huntContacts(g,u,v,g.time+2).length,tick===23?2:tick===36?1:0)
  }
})

test('Tremor Smash respects physical immunity, cancelled attacks and expired ownership',()=>{
  const {g,u,v,a,step,cue}=tremorCamp(1960)
  step(21)
  for(const [unit,key,value] of [[a,'tremor',null],[a,'life',a.life+1],[a,'hp',0],
    [a,'team',1],[a,'retired',true],[v,'immune',g.time+2]]){
    const old=unit[key]
    unit[key]=value
    assert.equal(cue().text,'360 HP to Smite')
    unit[key]=old
  }
  assert.equal(huntContacts(g,u,v,g.time+2).length,3)
  assert.equal(cue().reason,'Tremor Smash → Smite')
})

function ramCamp(gap){
  const state=scene(),{g,u,v}=state
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===105),u.team,1),v.spawn,
    {x:v.x-gap,ranks:[1,1,1]})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,{hp:1750,aggro:null,moving:false})
  u.x=v.x-4
  assert.ok(g.cast(a,0,{x:1,y:0}))
  return {...state,a,dash:a.sweepDash}
}

test('Burst Ram forecasts one Smite opening at the swept contact before the dash ends',()=>{
  for(const [gap,tick,label] of [[4,6,'0.20s'],[5,8,'0.3s'],[6.5,11,'0.4s'],[6.51,0]]){
    const {g,u,v,a,dash,cue,step}=ramCamp(gap)
    const state=()=>[a.x,a.y,dash.seen.size,dash.wave.end.x,v.hp,v.aggro,v.stun,g.seed]
    const before=state(),hint=cue()
    assert.equal(hint.text,tick?'Burst Ram → Smite · '+label:'150 HP to Smite')
    const contacts=huntContacts(g,u,v,g.time+1)
    assert.deepEqual(contacts.map(h=>[h.power,h.conditional]),tick?[[dash.base+.05*a.max,true]]:[])
    assert.deepEqual(state(),before)
    step(tick?tick-1:12)
    assert.equal(v.hp,1750)
    if(!tick)continue
    assert.equal(cue().text,'Burst Ram → Smite · 0.03s')
    step()
    assert.equal(hint.remaining,v.hp)
    assert.ok(v.launchedUntil>g.time)
    assert.equal(cue().text,'Smite now')
    assert.deepEqual(huntContacts(g,u,v,g.time+1),[])
    assert.ok(dash.seen.has(v))
  }
})

test('Burst Ram drops interrupted and spent strikes from the Smite window',()=>{
  const {g,v,a,dash,cue,step}=ramCamp(4)
  for(const [unit,key,value] of [[a,'life',a.life+1],[a,'hp',0],[a,'team',1],[a,'retired',true],
    [a,'action','Idle'],[a,'stun',g.time+.05],[v,'immune',g.time+1],[v,'shroud',g.time+1]]){
    const old=unit[key]
    unit[key]=value
    assert.equal(cue().text,'150 HP to Smite')
    unit[key]=old
  }
  dash.seen.add(v)
  assert.equal(cue().text,'150 HP to Smite')
  dash.seen.delete(v)
  a.stun=advanceTime(g.time,1/30)
  assert.equal(cue().reason,'Burst Ram → Smite')
  step(6)
  assert.equal(cue().text,'Smite now')
})

function blazeCamp(gap){
  const state=scene(),{g,u,v}=state
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===537),u.team,1),v.spawn,
    {x:v.x-gap,ranks:[1,1,1]})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,{hp:1750,aggro:null,moving:false})
  u.x=v.x-4
  assert.ok(g.cast(a,0,{x:1,y:0}))
  return {...state,a,dash:a.lightningDash}
}

test('Thunderblaze opens Smite on the first visible magic contact, including the sixth scan',()=>{
  for(const [gap,tick] of [[4,1],[5,3],[6,4],[7.02,6],[7.021,0]]){
    const {g,u,v,a,dash,cue,step}=blazeCamp(gap)
    const state=()=>[a.x,a.y,dash.seen.size,v.hp,v.aggro,g.seed]
    const before=state(),hint=cue()
    assert.equal(hint.text,tick?'Thunderblaze → Smite · '+(tick/30).toFixed(2)+'s':'150 HP to Smite')
    const contacts=huntContacts(g,u,v,g.time+1)
    assert.deepEqual(contacts.map(h=>[h.magic,h.power,h.conditional]),tick?[[true,dash.power,true]]:[])
    assert.deepEqual(state(),before)
    step(tick?tick-1:6)
    assert.equal(v.hp,1750)
    if(!tick)continue
    assert.equal(cue().text,'Thunderblaze → Smite · 0.03s')
    step()
    assert.equal(hint.remaining,v.hp)
    assert.equal(cue().text,'Smite now')
    assert.deepEqual(huntContacts(g,u,v,g.time+1),[])
    assert.ok(dash.seen.has(v))
  }
})

test('Thunderblaze drops a broken or blocked sweep and never counts a visited camp twice',()=>{
  const {g,u,v,a,dash,cue,step}=blazeCamp(6)
  for(const [unit,key,value] of [[a,'life',a.life+1],[a,'hp',0],[a,'team',1],[a,'retired',true],
    [a,'stun',g.time+.05],[v,'shroud',g.time+1]]){
    const old=unit[key]
    unit[key]=value
    assert.equal(cue().text,'150 HP to Smite')
    unit[key]=old
  }
  dash.seen.add(v)
  assert.equal(cue().text,'150 HP to Smite')
  dash.seen.delete(v)
  a.stun=advanceTime(g.time,1/30)
  assert.equal(cue().reason,'Thunderblaze → Smite')
  v.invulnerable=g.time+.15
  assert.equal(cue(),undefined)
  assert.deepEqual(huntContacts(g,u,v,g.time+1),[])
  v.invulnerable=0
  v.untargetableUntil=advanceTime(g.time,6/30)
  assert.equal(cue(),undefined)
  assert.deepEqual(huntContacts(g,u,v,g.time+1).map(h=>h.at),[v.untargetableUntil])
  step(5)
  assert.equal(v.hp,1750)
  step()
  assert.equal(cue().text,'Smite now')
})

test('Thunderblaze and Burst Ram share a Smite tick in hero order and include both hits before release',()=>{
  for(const ramFirst of [false,true]){
    const {g,u,v,a,dash,cue,step}=blazeCamp(7.02)
    const ram=Object.assign(g.makeHero(heroes.find(h=>h.id===105),u.team,1),v.spawn,
      {x:v.x-4,ranks:[1,1,1]})
    g.heroes.splice(g.heroes.indexOf(a)+Number(!ramFirst),0,ram)
    g.units.push(ram)
    assert.ok(g.cast(ram,0,{x:1,y:0}))
    const hits=huntContacts(g,u,v,g.time+1).map(h=>h.name)
    assert.deepEqual(hits,ramFirst?['Burst Ram','Thunderblaze']:['Thunderblaze','Burst Ram'])
    const hint=cue()
    assert.equal(hint.text,hits[0]+' → Smite · 0.20s')
    step(5)
    assert.equal(v.hp,1750)
    assert.ok(!dash.seen.has(v)&&!ram.sweepDash.seen.has(v))
    step()
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
  }
})

function millenniumCamp(gap=1){
  const s=scene(),{g,u,v,step}=s
  // Awaken the adjacent Lizard before it competes for a bolt.
  step()
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===537),u.team,1),v.spawn,
    {x:v.x-gap,ranks:[1,1,1]})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,v.spawn,{hp:1750,aggro:null,moving:false})
  u.x=v.x-4
  assert.ok(g.cast(a,2,{x:1,y:0}))
  const hits=()=>huntContacts(g,u,v,g.time+2)
  return {...s,a,hits,cast:a.thunderCast}
}

test('Millennium Echo predicts Smite through competing camps and the moving golem’s landing contact',()=>{
  for(const [gap,ticks,opening] of [[1,[1,8,15,23,30,45],8],[4,[1,15,23,30,45],15],
    [7,[8,45],45],[8,[8,45],45],[8.001,[],0]]){
    const {g,v,a,step,cue,hits,cast}=millenniumCamp(gap)
    const state=()=>[cast.fired,cast.struck.size,g.queue.length,g.seed,a.resolve,a.shield,v.hp,v.aggro,v.x]
    const before=state(),hint=cue()
    assert.deepEqual(hits().map(h=>[Math.round((h.at-g.time)*30),h.magic,h.conditional,h.power]),
      ticks.map(t=>[t,true,true,t===45?cast.blast:cast.bolt]))
    const name=opening===45?'Echo landing':'Echo bolt'
    assert.equal(hint.text,opening?name+' → Smite · '+(Math.ceil(opening/3)/10).toFixed(1)+'s':'150 HP to Smite')
    assert.deepEqual(state(),before)
    const live=[]
    for(let n=1;n<=45;n++){
      const hp=v.hp
      if(n===opening)assert.equal(cue()?.text,name+' → Smite · 0.03s')
      step()
      if(v.hp!==hp)live.push(n)
      if(n===opening){
        assert.equal(v.hp,hint.remaining)
        assert.equal(cue()?.text,'Smite now')
      }
    }
    assert.deepEqual(live,ticks)
    assert.deepEqual(hits(),[])
  }
})

test('Millennium Echo drops stale, rival and retired casts and cannot bank a conditional Smite kill',()=>{
  const {g,v,a,cue,hits,step}=millenniumCamp()
  for(const [key,value] of [['life',a.life+1],['team',1],['retired',true],['hp',0]]){
    const old=a[key]
    a[key]=value
    assert.deepEqual(hits(),[])
    assert.equal(cue().text,'150 HP to Smite')
    a[key]=old
  }
  v.hp=60
  assert.equal(cue().text,'Echo bolt KO · 0.03s')
  v.aggro=a
  assert.ok(!campFinishes(g,a,v))
  step()
  assert.equal(v.hp,0)
})

test('Millennium Echo removes a defeated neighboring camp from later bolt choices without spending its live HP',()=>{
  const {g,v,cue,hits,step}=millenniumCamp(8)
  const lizard=g.camps.find(e=>e.buff==='lizard'&&Math.hypot(e.x-v.x,e.y-v.y)<13)
  lizard.hp=1
  assert.deepEqual(hits().map(h=>Math.round((h.at-g.time)*30)),[8,15,23,30,45])
  assert.equal(cue().text,'Echo bolt → Smite · 0.5s')
  assert.equal(lizard.hp,1)
  step()
  assert.equal(lizard.hp,0)
  step(13)
  assert.equal(cue().text,'Echo bolt → Smite · 0.03s')
  step()
  assert.equal(cue().text,'Smite now')
})

function vaultCamp(gap=5,buff='azure'){
  const s=scene(538,1511,buff),{g,u,v}=s
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===167),u.team,1),v.spawn,
    {x:v.x-gap,ranks:[1,1,1]})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,{hp:1750,aggro:v.boss?u:null,moving:false})
  if(!v.boss)u.x=v.x-4
  assert.ok(g.cast(a,1,{x:1,y:0}))
  return {...s,a,dash:a.sweepDash,hits:()=>huntContacts(g,u,v,g.time+1)}
}

test('Furious Advance opens Smite through the inclusive vault tip and never spends its sweep cursor early',()=>{
  for(const [gap,tick] of [[1,2],[3,4],[5,7],[5.9,8],[5.901,0]]){
    const {g,v,a,step,cue,dash,hits}=vaultCamp(gap)
    const state=()=>[dash.covered,dash.wave.end.x,a.x,a.y,v.hp,v.aggro,g.seed]
    const before=state(),hint=cue()
    assert.equal(hint.text,tick?'Furious Advance → Smite · '+(tick===8?'0.3':(tick/30).toFixed(2))+'s':'150 HP to Smite')
    assert.deepEqual(hits().map(h=>[h.power,h.secondary,h.conditional]),tick?[[dash.power,true,true]]:[])
    assert.deepEqual(state(),before)
    step(tick?tick-1:8)
    assert.equal(v.hp,1750)
    if(!tick)continue
    assert.equal(cue().text,'Furious Advance → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
    assert.deepEqual(hits(),[])
  }
})

test('Furious Advance checks 15% HP strictly, bypasses only physical immunity and never executes a boss',()=>{
  for(const [buff,hp,immune,execute] of [['azure',1499,true,true],['azure',1500,true,false],
    ['azure',1500,false,false],['overlord',1499,false,false]]){
    const {g,a,v,cue,step}=vaultCamp(3,buff)
    Object.assign(v,{hp,max:10000,immune:immune?g.time+1:0})
    const hint=cue()
    assert.equal(hint.text,execute?'Furious Advance KO · 0.13s':'Smite now')
    assert.ok(!campFinishes(g,a,v))
    step(4)
    assert.equal(a.double.execute,execute)
    assert.equal(v.hp===0,execute)
    assert.equal(v.hp===hp,immune&&!execute)
  }
})

test('Furious Advance respects the first visible interceptor, shield and interrupted dash',()=>{
  const {g,v,a,cue,step}=vaultCamp()
  const blocker=g.add(1,'minion',{x:v.x-2,y:v.y},4000,0,0)
  blocker.invulnerable=g.time+1
  assert.equal(cue().text,'150 HP to Smite')
  blocker.untargetableUntil=g.time+1
  assert.equal(cue().reason,'Furious Advance → Smite')
  for(const [unit,key,value] of [[a,'life',a.life+1],[a,'hp',0],[a,'retired',true],[a,'action','Idle'],
    [a,'stun',g.time+.05],[v,'shroud',g.time+1]]){
    const old=unit[key]
    unit[key]=value
    assert.equal(cue().text,'150 HP to Smite')
    unit[key]=old
  }
  a.stun=advanceTime(g.time,1/30)
  blocker.untargetableUntil=0
  step(8)
  assert.ok(a.leap)
  assert.equal(v.hp,1750)
})

function cudgelCamp(gap=3){
  const s=scene(538),{g,u,v,step}=s
  step()
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===167),u.team,1),v.spawn,
    {x:v.x-gap,ranks:[1,1,1]})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,v.spawn,{hp:1750,aggro:null,moving:false})
  u.x=v.x-4
  assert.ok(g.cast(a,2,{x:1,y:0}))
  return {...s,a,field:g.pulseFields.find(f=>f.u===a),hits:()=>huntContacts(g,u,v,g.time+1)}
}

test('Golden Cudgel opens Smite only after release, through the inclusive radius and final entry scan',()=>{
  for(const [gap,chasing,tick] of [[4,false,3],[4.001,false,0],[4.2,true,3],[4.4,true,5],[4.5,true,6],[4.8,true,0]]){
    const {g,u,v,field,hits,cue,step}=cudgelCamp(gap)
    step()
    assert.equal(cue().text,'150 HP to Smite')
    step()
    if(chasing){u.x=v.x-6;v.aggro=u}
    const state=()=>[field.next,field.seen.size,v.hp,v.aggro,v.stun,v.x,g.seed]
    const before=state(),hint=cue()
    assert.equal(hint.text,tick?'Golden Cudgel → Smite · '+(tick/30).toFixed(2)+'s':'150 HP to Smite')
    assert.deepEqual(hits().map(h=>[h.power,h.magic,h.launch,h.conditional]),tick?[[field.power,false,1,true]]:[])
    assert.deepEqual(state(),before)
    step(tick?tick-1:6)
    assert.equal(v.hp,1750)
    if(!tick)continue
    assert.equal(cue().text,'Golden Cudgel → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
    assert.ok(v.launchedUntil>g.time&&field.seen.has(v))
    assert.deepEqual(hits(),[])
  }
})

test('Golden Cudgel retains its detached center and spends one visit through a block but skips untargetability',()=>{
  for(const state of ['invulnerable','untargetableUntil','shroud','immune']){
    const {g,v,a,field,cue,step}=cudgelCamp()
    step(2)
    a.x-=8
    a.stun=g.time+1
    if(state==='shroud')v.ranks=[1,1,1]
    v[state]=advanceTime(g.time,4/30)
    if(state==='untargetableUntil'){
      assert.equal(cue(),undefined)
      step(4)
      assert.equal(cue().text,'Golden Cudgel → Smite · 0.03s')
    }else if(state!=='invulnerable')assert.equal(cue().text,'150 HP to Smite')
    step(state==='untargetableUntil'?2:6)
    assert.equal(v.hp<1750,state==='untargetableUntil')
    assert.equal(v.launchedUntil>g.time,state==='untargetableUntil'||state==='immune')
    assert.ok(field.seen.has(v))
  }
})

function arthurCamp(seal,gap=3,airborne=false){
  const s=scene(),{g,u,v,step}=s
  step()
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===166),u.team,1),v.spawn,
    {x:v.x-gap,ranks:[1,1,1]})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,v.spawn,{hp:seal?1650:1750,aggro:null,moving:false,invulnerable:g.time+(seal ? .37 : .01)})
  u.x=v.x-4
  if(seal){
    const e=g.heroes.find(e=>e.team===1)
    Object.assign(e,{x:a.x,y:a.y,revealed:g.time+5})
    a.x-=3
  }
  assert.ok(g.cast(a,seal?2:1,{x:1,y:0}))
  if(seal&&!airborne)step(11)
  v.invulnerable=0
  const field=seal?g.pulseFields.find(f=>f.u===a):a.whirls[0]
  return {...s,a,field,hits:()=>huntContacts(g,u,v,g.time+2)}
}

for(const seal of [false,true])test((seal?'Seal':'Whirl')+' opens Smite at the inclusive radius or on the golem’s first approaching scan',()=>{
  for(const [gap,chasing,tick] of [[3.5,false,3],[3.501,false,0],[3.7,true,3],[4.1,true,9]]){
    const {g,u,v,a,field,hits,cue,step}=arthurCamp(seal,gap)
    if(chasing){u.x=v.x-5;v.aggro=u}
    const before=v.hp,name=seal?'Seal':'Whirl'
    const state=()=>[field.next,field.visits.get(v),a.x,v.hp,v.x,v.stun,v.aggro,g.seed]
    const original=state(),hint=cue()
    assert.equal(hint.text,tick?name+' → Smite · '+(tick/30).toFixed(tick<8?2:1)+'s':(before-1600)+' HP to Smite')
    const [first]=hits()
    if(tick)assert.deepEqual([first.magic,first.launch,first.conditional],[seal,seal ? .5 : 0,true])
    assert.deepEqual(state(),original)
    step(tick?tick-1:9)
    assert.equal(v.hp,before)
    if(!tick)continue
    assert.equal(cue().text,name+' → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
    assert.equal(v.launchedUntil>g.time,seal)
    assert.equal(field.visits.get(v).count,1)
  }
})

test('Whirl and Seal defer an invulnerable visit but spend a blocked one, and the seal stays behind',()=>{
  for(const seal of [false,true])for(const shield of [false,true]){
    const {g,v,a,field,hits,step}=arthurCamp(seal)
    if(seal)a.x-=7
    a.stun=g.time+1
    const before=v.hp
    if(shield)Object.assign(v,{shroud:g.time+.2,ranks:[1,1,1]})
    else v.invulnerable=g.time+.15
    const expected=shield?[3,30,57]:[6,33,60]
    assert.deepEqual(hits().map(h=>Math.round((h.at-g.time)*30)),expected)
    step(6)
    assert.equal(field.visits.get(v).count,1)
    assert.equal(v.hp<before,!shield)
    const hp=v.hp
    step(expected[1]-7)
    assert.equal(v.hp,hp)
    step()
    assert.ok(v.hp<hp)
    assert.equal(field.visits.get(v).count,2)
  }
})

test('Whirl follows held steering before each scan without moving the player during the Smite preview',()=>{
  for(const [gap,direction,tick] of [[3.7,1,3],[3.95,1,6],[3.4,-1,0],[3.2,-1,3]]){
    const {g,u,v,cue,step}=scene(166)
    Object.assign(u,{x:v.x-gap,ranks:[1,1,1]})
    Object.assign(v,{hp:1750,aggro:null,moving:false,invulnerable:g.time+.001})
    g.playerActions=Match.prototype.playerActions
    g.settings.autoAttack=false
    g.input.move={x:direction,y:0}
    assert.ok(g.cast(u,1))
    v.invulnerable=0
    const x=u.x,hint=cue()
    assert.equal(hint.text,tick?'Whirl → Smite · '+(tick/30).toFixed(2)+'s':'150 HP to Smite')
    assert.equal(u.x,x)
    step(tick?tick-1:9)
    assert.equal(v.hp,1750)
    if(!tick)continue
    step()
    assert.equal(v.hp,hint.remaining)
    assert.equal(cue().text,'Smite now')
  }
})

function tempestCamp(distance=3,armored=false){
  const state=scene(),{g,u,v}=state
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===193),u.team,1),v.spawn,
    {x:v.x-distance,ranks:[1,1,1],armorUntil:armored?g.time+1:0})
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(v,{aggro:null,hp:1920})
  u.x=v.x+3
  assert.ok(g.cast(a,1,{x:1,y:0}))
  return {...state,a,contacts:()=>huntContacts(g,u,v,g.time+2)}
}

test('Blade Tempest forecasts each golem cut once and the launch only on the second',()=>{
  for(const [distance,hp,n,launch,chase=false] of [
    [3,1750,6,false],[4,1750,7,false],[5,1920,15,true],[6,1750,16,true],[8,1750,18,true,true]
  ]){
    const {g,a,v,step,cue,contacts}=tempestCamp(distance)
    v.hp=hp
    if(chase)v.aggro=a
    const hint=cue()
    assert.equal(hint.at,advanceTime(g.time,n/30))
    assert.equal(hint.reason,'Blade Tempest → Smite')
    assert.equal(contacts().length,distance>=6?1:2)
    assert.equal(v.aggro,chase?a:null)
    assert.ok(a.tempestDash&&g.queue.every(j=>!j.fn.field?.seen.size))
    step(n-1)
    assert.equal(cue().text,'Blade Tempest → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint.remaining)
    assert.equal(v.launchedUntil>g.time,launch)
    assert.equal(cue().text,'Smite now')
  }
})

test('Blade Tempest Smite uses the armored box, repeating scans and live isolation',()=>{
  for(const armored of [false,true]){
    const {g,a,v,step,cue}=tempestCamp(7,armored)
    v.hp=1680
    const hint=cue()
    assert.equal(!!hint.at,armored)
    step(21)
    assert.equal(v.hp,hint.remaining??1680)
    assert.ok(!a.tempestDash)
  }
  for(const hp of [1,1000]){
    const {g,a,v,step,cue,contacts}=tempestCamp(3)
    const m=g.add(1,'minion',v.spawn,hp,1,1)
    v.hp=1880
    const hint=cue()
    assert.deepEqual(contacts().map(h=>h.power),[160,hp===1?240:160])
    assert.equal(!!hint.at,hp===1)
    step(15)
    assert.equal(!m.hp,hp===1)
    assert.equal(cue().text==='Smite now',hp===1)
    if(hint.at)assert.equal(v.hp,hint.remaining)
  }
})

test('Blade Tempest omits cancelled and opposing slashes without promising a bot an interruptible KO',()=>{
  const {g,a,v,contacts,cue,step}=tempestCamp(3)
  v.hp=100
  assert.equal(cue().reason,'Blade Tempest KO')
  assert.equal(campFinishes(g,a,v),false)
  for(const [key,value] of [['life',a.life+1],['retired',true],['team',1],['hp',0],['stun',g.time+1],['action','Idle']]){
    const prev=a[key]
    a[key]=value
    assert.deepEqual(contacts(),[])
    a[key]=prev
  }
  step(5)
  a.stun=g.time+.25
  assert.equal(cue().text,'Smite now')
  step(16)
  assert.equal(v.hp,100)
})

test('Excalibur predicts the first Seal before landing and hands off to its own repeat timer',()=>{
  for(const [gap,wait,n] of [[3.5,0,11],[3.501,0,0],[3,.4,14]]){
    const {g,a,v,step,cue,hits}=arthurCamp(true,gap,true)
    v.invulnerable=g.time+wait
    const leap=a.excalibur,state=()=>[a.x,v.x,v.hp,v.stun,g.seed,g.queue.length,leap.center.x]
    const before=state(),hint=cue()
    assert.equal(!!hint?.at,!!n&&!wait)
    if(n){
      if(!wait)assert.equal(hint.reason,'Seal → Smite')
      assert.deepEqual(hits().map(h=>Math.round((h.at-g.time)*30)),[n,n+27])
    }
    assert.deepEqual(state(),before)
    step((n||11)-1)
    assert.equal(v.hp,1650)
    const final=cue()
    if(n)assert.equal(final.text,'Seal → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint?.remaining??final.remaining??1650)
    assert.equal(v.launchedUntil>g.time,!!n)
    if(n){
      assert.equal(cue().text,'Smite now')
      assert.equal(g.pulseFields.find(f=>f.u===a).visits.get(v).count,1)
    }
  }
})

test('Excalibur follows sight and freezes the Seal after a lost lock, but cannot finish through a stun',()=>{
  for(const reason of ['tracked','hidden','new life','stun']){
    const {g,a,v,step,cue}=arthurCamp(true,3,true)
    const e=a.excalibur.target
    step(7)
    e.x-=2
    if(reason==='hidden'){e.revealed=0;e.hiddenUntil=g.time+1}
    if(reason==='new life')e.life++
    if(reason==='stun')a.stun=g.time+.2
    const land=reason==='hidden'||reason==='new life',hint=cue()
    assert.equal(!!hint.at,land,reason)
    step(4)
    assert.equal(v.hp<1650,land,reason)
    if(land)assert.equal(v.hp,hint.remaining)
  }
})

test('Excalibur’s moving target brings the Seal into Smite range before landing',()=>{
  for(const id of [537,166,167])for(const early of [false,true]){
    const {g,a,v,step,cue}=arthurCamp(true,4,true)
    const e=a.excalibur.target
    Object.assign(e,g.makeHero(heroes.find(h=>h.id===id),1,1),{x:v.x-4,y:v.y+2.2,ranks:[1,1,1],revealed:g.time+5})
    if(early)g.heroes.reverse()
    assert.equal(cue().text,'50 HP to Smite')
    step(5)
    if(id===537)assert.ok(g.cast(e,0,{x:1,y:0}))
    else{
      if(id===167)e.empowered=g.time+4
      else e.charge=g.time+4
      g.attack(e,g.add(0,'minion',{x:e.x+5.5,y:e.y},5000,1,1))
    }
    const hint=cue()
    assert.equal(hint.text,'Seal → Smite · 0.20s')
    step(5)
    assert.equal(cue().text,'Seal → Smite · 0.03s')
    step()
    assert.equal(v.hp,hint.remaining)
    assert.ok(v.launchedUntil>g.time)
    assert.equal(cue().text,'Smite now')
  }
})

test('Vortex Brand Smite timing follows a visible staff, charge or Thunderblaze on Kaizer’s turn',()=>{
  for(const [id,offset] of [[166,3],[167,.5],[537,0]])for(const first of [false,true]){
    const {g,v,a,step,cue}=brandCamp()
    step(3)
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===id),1,1),{
      x:a.x+3,y:v.y+offset,ranks:[1,1,1],revealed:300
    })
    g.units.push(e)
    g.heroes.splice(g.heroes.indexOf(a)+Number(!first),0,e)
    if(id===537)assert.ok(g.cast(e,0,{x:0,y:1}))
    else{
      const lock=g.add(0,'minion',{x:e.x,y:e.y+(id===166?-5.5:5.5)},5000,1,1)
      if(id===167)e.empowered=g.time+4
      else e.charge=g.time+4
      g.attack(e,lock)
      assert.ok(e.staffDash||e.chargeDash)
    }
    const before=[e.x,e.y,e.hp,a.blade.x,a.blade.seen.size,v.hp,v.threat?.size]
    const hint=cue(),clear=first!==(id===166)
    assert.equal(hint.text,clear?'Vortex Brand → Smite · 0.4s':'100 HP to Smite')
    assert.deepEqual([e.x,e.y,e.hp,a.blade.x,a.blade.seen.size,v.hp,v.threat?.size],before)
    step(10)
    assert.equal(v.hp,1700)
    step()
    assert.equal(v.hp,clear?hint.remaining:1700)
    if(clear)assert.equal(g.time,hint.at)
  }
})

test('Blade Tempest Smite recomputes isolation when a staff dash crosses the camp',()=>{
  for(const offset of [0,3]){
    const {g,v,step,cue,contacts}=tempestCamp()
    v.hp=1880
    step(3)
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===167),1,1),{
      x:v.x,y:v.y+offset,ranks:[1,1,1],empowered:g.time+4,revealed:300
    })
    g.units.push(e);g.heroes.push(e)
    g.attack(e,g.add(0,'minion',{x:e.x,y:e.y+(offset?-4.6:4.6)},5000,1,1))
    assert.ok(e.staffDash)
    const hint=cue()
    assert.deepEqual(contacts().map(h=>h.power),[160,offset?160:240])
    assert.equal(!!hint.at,!offset)
    step(12)
    assert.equal(v.hp<=1600,!offset)
    if(!offset)assert.equal(v.hp,hint.remaining)
  }
})

test('Smite follows first contact, partial fireball spreads and delayed Cinders around moving heroes',()=>{
  for(const [name,id,offset,ticks,count] of [
    ['Volley',167,0,6,1],['Volley',166,1.5,6,0],['Burst',537,0,5,3],['Burst',193,1.5,5,0],
    ['Fireballs',167,3.5,12,2],['Fireballs',193,2.5,12,0],['Cinders',193,2.5,37,1],['Cinders',537,3.5,11,0]
  ]){
    const arrow=name==='Volley'||name==='Burst',orb=name==='Cinders'
    const {g,u,v,a,step,cue}=arrow?castVolley({burst:name==='Burst'}):castFire(Number(orb),{hp:1630})
    step(arrow?1:orb?6:8)
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===id),1,1),{
      x:a.x+3,y:a.y+offset,ranks:[1,1,1],revealed:g.time+5
    })
    g.heroes.push(e)
    g.units.push(e)
    const y=offset>1?-1:1
    if(id===537||id===193)assert.ok(g.cast(e,id===537?0:1,{x:0,y}))
    else{
      if(id===167)e.empowered=g.time+4
      else e.charge=g.time+4
      g.attack(e,g.add(0,'minion',{x:e.x,y:e.y+(id===167?4.6:5.5)*y},5000,1,1))
      assert.ok(e.staffDash||e.chargeDash)
    }
    const snapshot=()=>[g.seed,v.hp,v.aggro,v.burning,e.x,e.y,e.hp,e.stun,g.cinders.length]
    const before=snapshot(),at=advanceTime(g.time,ticks/30),hint=cue()
    assert.equal(huntContacts(g,u,v,at).length,count)
    if(count){
      assert.equal(hint.reason,name+' → Smite')
      assert.equal(hint.at,at)
    }else assert.equal(hint.text,'30 HP to Smite')
    assert.deepEqual(snapshot(),before)
    step(ticks-1)
    assert.equal(v.hp,1630)
    step()
    assert.ok(Math.abs(v.hp-(hint.remaining??1630))<1e-7)
  }
})

test('Smite counts the remaining Barrage lanes after a defeated hero without banking a bot finish',()=>{
  for(const [hp,shield,count] of [[1,0,4],[300,0,2],[300,500,0],[600,0,0]]){
    const {g,u,v,a,step,cue}=castFire(0,{hp:1750})
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===166),1,1),{
      x:a.x+3,y:a.y,revealed:g.time+3,hp,shield,shieldUntil:g.time+3
    })
    g.heroes.push(e)
    g.units.push(e)
    step(8)
    const before=[g.seed,v.hp,e.hp,e.shield,e.burning,e.burningUntil,a.blaze]
    const hits=huntContacts(g,u,v,g.time+1),hint=cue()
    assert.equal(hits.length,count)
    assert.ok(hits.every(hit=>hit.conditional&&hit.name==='Fireballs'))
    assert.equal(hint.text,count?'Fireballs → Smite · 0.4s':'150 HP to Smite')
    assert.deepEqual([g.seed,v.hp,e.hp,e.shield,e.burning,e.burningUntil,a.blaze],before)
    step(11)
    assert.equal(v.hp,1750)
    step()
    assert.ok(Math.abs(v.hp-(hint.remaining??1750))<1e-7)
  }
})

test('Earworm Smite follows crossing heroes and the terrain-clipped end of Valiant Charge',()=>{
  for(const [id,offset,immune,ticks] of [
    [167,0,false,[9]],[537,0,false,[9,50]],[166,.75,false,[9]],
    [537,2.5,false,[19,47]],[167,1.5,false,[19,47]],[166,2.5,true,[21,50]]
  ]){
    const {g,u,v,a,step,cue}=noteCast()
    step(6)
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===id),1,1),{
      x:a.x+3,y:a.y+offset,ranks:[1,1,1],revealed:g.time+5,indomitable:immune?g.time+3:0
    })
    g.heroes.push(e)
    g.units.push(e)
    const y=offset>1?-1:1
    if(id===537)assert.ok(g.cast(e,0,{x:0,y}))
    else{
      if(id===167)e.empowered=g.time+4
      else e.charge=g.time+4
      g.attack(e,g.add(0,'minion',{x:e.x,y:e.y+(id===167?4.6:5.5)*y},5000,1,1))
      assert.ok(e.staffDash||e.chargeDash)
    }
    const start=g.time,goal=e.chargeDash?.to
    const before=[g.seed,e.x,e.y,e.hp,e.stun,v.hp,v.aggro,g.notes[0].contacts]
    const hint=cue()
    assert.equal(hint.reason,ticks[0]===9?'Earworm → Smite':'Earworm bounce → Smite')
    assert.equal(hint.at,advanceTime(start,ticks[0]/30))
    const hits=huntContacts(g,u,v,advanceTime(start,50/30))
    assert.deepEqual(hits.map(h=>Math.round((h.at-start)*30)),ticks)
    assert.deepEqual([g.seed,e.x,e.y,e.hp,e.stun,v.hp,v.aggro,g.notes[0].contacts],before)
    const actual=[]
    for(let n=1;n<=50;n++){
      const hp=v.hp
      step()
      if(v.hp<hp)actual.push(n)
      if(n===ticks[0])assert.equal(v.hp,hint.remaining)
    }
    assert.deepEqual(actual,ticks)
    if(immune)assert.ok(e.y>goal.y+1)
  }
})

test('Smite warns when a dashing bomb carrier will defeat a monster before a held release',()=>{
  const camps=[[117,'azure'],[117,'overlord'],[166,'overlord'],[167,'overlord'],[537,'overlord']]
  for(const [id,buff] of camps)for(const direction of [-1,1]){
    const {g,u,v,step,cue}=scene(167,1511,buff)
    v.hp=450
    const a=Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===118),u.team,1),{
      x:v.x-10,y:v.y,ranks:[1,1,1]
    })
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===id),1,1),{
      x:v.x-6.5,y:v.y,ranks:[1,1,1],revealed:g.time+5,nextShop:Infinity
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(a,0,{x:1,y:0}))
    step(20)
    const bomb=e.bomb
    step(Math.round((bomb.until-g.time)*30)-8)
    assert.equal(cue().text,'Smite now')
    if(id===117||id===537)assert.ok(g.cast(e,0,{x:direction,y:0}))
    else{
      if(id===167)e.empowered=g.time+4
      else e.charge=g.time+4
      g.attack(e,g.add(0,'minion',{x:e.x+5.5*direction,y:e.y},5000,1,1))
      assert.ok(e.staffDash||e.chargeDash)
    }
    // At the same distance from the monster, a wall at the Overlord
    // stops Storm and Stress short of the fuse. At Azure it just fits.
    const burst=direction>0&&(id!==117||buff==='azure')
    const hint=cue()
    assert.equal(hint.text,burst?'Bomb burst KO · 0.3s':'Smite now')
    assert.equal(hint.at,burst?bomb.until:undefined)
    assert.equal(e.bomb,bomb)
    assert.equal(v.hp,450)
    const visible=g.concealed.bind(g)
    g.concealed=(subject,team)=>subject===e||visible(subject,team)
    assert.equal(cue().text,'Smite now')
    g.concealed=visible
    step(7)
    assert.ok(v.hp>0)
    step()
    assert.equal(!v.hp,burst)
  }
})

test('Smite follows the bomb in flight, not just Lu Bu’s marked landing circle',()=>{
  for(const [direction,age,burst] of [[1,21,false],[1,22,true],[1,30,true],[-1,19,true],[-1,20,false]]){
    const {g,u,v,step,cue}=scene(167,1511,'overlord')
    v.hp=450
    const a=Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===118),u.team,1),{
      x:v.x-10,y:v.y,ranks:[1,1,1]
    })
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===123),1,1),{
      x:v.x-(direction>0?6:2),y:v.y,ranks:[1,1,1],revealed:g.time+5,nextShop:Infinity
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(a,0,{x:1,y:0}))
    step(20)
    const bomb=e.bomb
    step(Math.round((bomb.until-g.time)*30)-age)
    assert.ok(g.cast(e,2,{x:direction,y:0,distance:6}))
    step(age-9)
    assert.equal(cue().text,burst?'Bomb burst KO · 0.3s':'Smite now')
    assert.equal(e.bomb,bomb)
    step(8)
    assert.equal(cue().text,burst?'Bomb burst KO · 0.03s':'Smite now')
    assert.equal(v.hp,450)
    step()
    assert.ok(e.untargetableUntil>g.time)
    assert.equal(v.hp,burst?0:450)
  }
})

test('Smite predicts the arrow or remaining Fireballs after Wukong vaults over a soldier',()=>{
  for(const [arrow,offset,count] of [[true,0,0],[true,.5,1],[true,1.5,0],[true,2.5,1],[false,0,5],[false,2,1],[false,3,2]]){
    const {g,u,a,v,step,cue}=arrow?castVolley():castFire(0,{hp:1630})
    const ticks=arrow?5:12
    if(!arrow)step(6)
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===167),1,1),{
      x:a.x+3,y:a.y+offset,ranks:[1,1,1],revealed:g.time+5,nextShop:Infinity
    })
    g.heroes.push(e)
    g.units.push(e)
    const y=offset>1?-1:1
    g.add(0,'minion',{x:e.x,y:e.y+1.3*y},5000,1,1)
    assert.ok(g.cast(e,1,{x:0,y}))
    step(2)
    assert.ok(e.leap)
    const snapshot=()=>[g.seed,e.x,e.y,e.hp,e.leap,v.hp,v.aggro]
    const before=snapshot(),hint=cue()
    assert.equal(huntContacts(g,u,v,advanceTime(g.time,ticks/30)).length,count)
    if(count)assert.equal(hint.reason,arrow?'Volley → Smite':'Fireballs → Smite')
    else assert.equal(hint.text,'30 HP to Smite')
    assert.deepEqual(snapshot(),before)
    step(ticks-1)
    assert.equal(v.hp,1630)
    step()
    assert.ok(Math.abs(v.hp-(hint.remaining??1630))<1e-7)
  }
})

test('the terrain-limited Burst Ram and Cloudchaser paths screen Volley and Fireballs from a camp',()=>{
  for(const [id,offset,arrows,flames] of [
    [105,0,1,5],[105,2,0,2],[105,3,0,1],[538,0,1,5],[538,2,0,1],[538,3,1,1]
  ])for(const arrow of [true,false]){
    const {g,u,a,v,step,cue}=arrow?castVolley():castFire(0,{hp:1630})
    const ticks=arrow?6:12,count=arrow?arrows:flames
    step(arrow?1:8)
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===id),1,1),{
      x:a.x+3,y:a.y+offset,ranks:[1,1,1],revealed:g.time+5,nextShop:Infinity
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(e,id===105?0:1,{x:0,y:offset?-1:1}))
    const d=e.sweepDash
    assert.ok(d)
    const snapshot=()=>[g.seed,e.x,e.y,e.hp,d.wave.end.y,d.seen.size,v.hp,v.aggro]
    const before=snapshot(),hint=cue()
    assert.equal(huntContacts(g,u,v,advanceTime(g.time,ticks/30)).length,count)
    if(count)assert.equal(hint.reason,arrow?'Volley → Smite':'Fireballs → Smite')
    else assert.equal(hint.text,'30 HP to Smite')
    assert.deepEqual(snapshot(),before)
    step(ticks-1)
    assert.equal(v.hp,1630)
    step()
    assert.ok(Math.abs(v.hp-(hint.remaining??1630))<1e-7)
  }
})

test('Smite checks the actual Fury and Cleave route before each Volley or Barrage contact',()=>{
  for(const [slot,offset,arrows,flames] of [
    [0,0,0,5],[0,2,0,2],[0,3,1,1],[2,0,0,5],[2,1.5,0,4],[2,3,1,1]
  ])for(const arrow of [true,false]){
    const {g,u,v,step,cue}=scene()
    const a=Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===(arrow?110:142)),u.team,1),{
      x:v.x-6,y:v.y,ranks:[1,1,1]
    })
    v.hp=1630
    if(arrow)v.aggro=null
    assert.ok(g.cast(a,arrow?2:0,{x:1,y:0,distance:6}))
    step((arrow?26:8)-(slot?7:0))
    // The lock keeps enemy Cleave outside the camp. Only the allied
    // spell changes HP, so its predicted damage is directly observable.
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===129),1,1),{
      x:a.x+(slot?3:1.5),y:a.y+offset,ranks:[1,1,1],revealed:g.time+5,nextShop:Infinity
    })
    g.heroes.push(e)
    g.units.push(e)
    const y=offset?-1:1
    const target=g.add(0,'minion',{x:e.x,y:e.y+y*5.5},5000,1,1)
    assert.ok(g.cast(e,slot,{x:0,y,distance:5.5}))
    if(slot)step(7)
    else g.attack(e,target)
    const ticks=arrow?6:12,count=arrow?arrows:flames,hint=cue()
    assert.equal(huntContacts(g,u,v,advanceTime(g.time,ticks/30)).length,count)
    if(count)assert.equal(hint.reason,arrow?'Volley → Smite':'Fireballs → Smite')
    else assert.equal(hint.text,'30 HP to Smite')
    step(ticks-1)
    assert.equal(v.hp,1630)
    step()
    assert.ok(Math.abs(v.hp-(hint.remaining??1630))<1e-7)
  }
})

test('Storm and Stress slides along the camp wall before Barrage lanes check for a blocker',()=>{
  for(const [offset,count] of [[0,5],[1.5,4],[2,3],[2.5,2]]){
    const {g,u,v,a,step,cue}=castFire(0,{hp:1630})
    step(8)
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===117),1,1),{
      x:a.x+3,y:a.y+offset,ranks:[1,1,1],revealed:g.time+5,nextShop:Infinity
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(e,0,{x:0,y:offset?-1:1}))
    const dash=e.hammerDash,hint=cue()
    assert.equal(hint.text,'Fireballs → Smite · 0.4s')
    assert.equal(huntContacts(g,u,v,advanceTime(g.time,12/30)).length,count)
    assert.equal(e.hammerDash,dash)
    step(11)
    assert.equal(v.hp,1630)
    assert.equal(cue().text,'Fireballs → Smite · 0.03s')
    step()
    assert.ok(Math.abs(v.hp-hint.remaining)<1e-7)
    assert.equal(cue().text,'Smite now')
  }
})

test('Smite catches a fuse mid-Excalibur, including a lost lock and early interruption',()=>{
  for(const [gap,mode,burst] of [[4.5,'flight',true],[5,'flight',false],[4.5,'stun',false],[4.5,'lost',true]]){
    const {g,u,v,step,cue}=scene()
    Object.assign(v,{hp:450,aggro:null,moving:false})
    u.y=v.y+3.5
    const a=Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===118),u.team,1),{
      x:v.x-10,y:v.y,ranks:[1,1,1]
    })
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===166),1,1),{
      x:v.x-gap,y:v.y,ranks:[1,1,1],revealed:g.time+5,nextShop:Infinity
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(a,0,{x:1,y:0}))
    step(20)
    const bomb=e.bomb
    step(Math.round((bomb.until-g.time)*30)-8)
    assert.equal(cue().text,'Smite now')
    // Take off within six units, then follow the victim out to the far edge.
    const dx=Math.min(gap,4.8),distance=Math.hypot(dx,3.5)
    u.x=v.x-gap+dx
    assert.ok(g.cast(e,2,{x:dx/distance,y:3.5/distance,distance}))
    u.x=v.x
    const leap=e.excalibur
    assert.equal(leap.target,u)
    if(mode==='stun')e.stun=g.time+1
    if(mode==='lost'){
      leap.lost=true
      u.x-=3
      u.y=v.y+1
    }
    assert.equal(cue().text,burst?'Bomb burst KO · 0.3s':'Smite now')
    assert.equal(e.bomb,bomb)
    assert.equal(e.x,v.x-gap)
    assert.equal(leap.center.y,v.y+3.5)
    step(7)
    assert.equal(cue().text,burst?'Bomb burst KO · 0.03s':'Smite now')
    assert.equal(v.hp,450)
    step()
    assert.equal(!v.hp,burst)
  }
})

test('Smite tracks launched and departing Nimbus riders through each Barrage lane',()=>{
  for(const [age,offset,count] of [[.55,0,5],[.55,2,1],[.55,2.5,2],[.65,2,5]]){
    const {g,u,v,a,step,cue}=castFire(0,{hp:1630})
    step(8)
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===167),1,1),{
      x:a.x+3,y:a.y+offset,recall:g.time+5,revealed:g.time+5,nextShop:Infinity
    })
    e.spawn={x:e.x,y:e.y+(offset?-45:45)}
    g.heroes.push(e)
    g.units.push(e)
    linearFlight(e,g.time+.65-age)
    const n=e.nimbus,before={...n.safe},hint=cue()
    assert.equal(huntContacts(g,u,v,advanceTime(g.time,12/30)).length,count)
    assert.equal(e.nimbus,n)
    assert.deepEqual(n.safe,before)
    step(11)
    assert.equal(v.hp,1630)
    assert.equal(cue().text,'Fireballs → Smite · 0.03s')
    step()
    assert.ok(Math.abs(v.hp-hint.remaining)<1e-7)
    assert.equal(cue().text,'Smite now')
  }
})

test('a fuse on Nimbus bursts before the carrier moves, on entry and exit',()=>{
  for(const [ticks,burst] of [[4,false],[5,true],[9,true],[10,false]]){
    const {g,u,v,step,cue}=scene()
    Object.assign(v,{hp:450,aggro:null,moving:false})
    u.y=v.y+3.5
    const a=Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===118),u.team,1),{
      x:v.x-10,y:v.y,ranks:[1,1,1]
    })
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===167),1,1),{
      x:v.x-6.5,y:v.y,revealed:g.time+5,nextShop:Infinity
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(a,0,{x:1,y:0}))
    step(20)
    const bomb=e.bomb
    step(Math.round((bomb.until-g.time)*30)-ticks)
    assert.equal(cue().text,'Smite now')
    e.spawn={x:e.x+45,y:e.y}
    e.recall=g.time+5
    lateFlight(e,g.time)
    const safe={...e.nimbus.safe}
    assert.equal(cue().at,burst?bomb.until:undefined)
    assert.equal(e.bomb,bomb)
    assert.deepEqual(e.nimbus.safe,safe)
    step(ticks-1)
    assert.equal(v.hp,450)
    assert.equal(cue().text,burst?'Bomb burst KO · 0.03s':'Smite now')
    step()
    assert.equal(!v.hp,burst)
  }
})

test('Smite replaces the fuse with a released Volley or Burst only on a lethal interception',()=>{
  for(const scatter of [false,true])for(const saved of [false,true]){
    const {g,u,v,step,cue}=scene()
    Object.assign(v,{hp:1650,aggro:null,moving:false})
    const a=Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===110),u.team,1),{
      x:v.x-6,y:v.y,ranks:[1,1,1]
    })
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===167),1,1),{
      x:v.x-3,y:v.y,indomitable:g.time+5,revealed:g.time+5,nextShop:Infinity
    })
    const sun=Object.assign(g.makeHero(heroes.find(h=>h.id===118),u.team,1),{
      x:e.x-4,y:e.y,ranks:[1,1,1]
    })
    g.heroes.push(e,sun)
    g.units.push(e,sun)
    assert.ok(g.cast(sun,0,{x:1,y:0}))
    step(16)
    const bomb=e.bomb
    assert.ok(bomb&&g.cast(a,2,scatter?{x:0,y:-1}:{x:1,y:0}))
    if(scatter){
      step(30)
      assert.ok(g.cast(a,2))
    }
    step(scatter?15:26)
    e.hp=10
    if(saved)Object.assign(e,{shield:1000,shieldUntil:g.time+3})
    const ticks=scatter?2:3,hint=cue()
    assert.equal(hint.reason,'Bomb burst → Smite')
    assert.equal(hint.at,saved?bomb.until:advanceTime(g.time,ticks/30))
    const bursts=huntContacts(g,u,v,bomb.until).filter(h=>h.name==='Bomb burst')
    assert.equal(bursts.length,1)
    assert.ok(bursts[0].conditional)
    assert.equal(e.hp,10)
    assert.equal(e.bomb,bomb)
    step(ticks-1)
    if(!saved)assert.equal(cue().text,'Bomb burst → Smite · 0.03s')
    assert.equal(v.hp,1650)
    step()
    assert.equal(v.hp,saved?1650:hint.remaining)
    assert.equal(!!e.bomb,saved)
  }
})

test('Smite sees a lethal Earworm burst before the bounce unless the carrier survives or leaves blast range',()=>{
  for(const [gap,save,burst] of [[3,'none',true],[3.1,'none',false],[3,'shield',false],[3,'curtain',false],[3,'shroud',false]]){
    const {g,u,v,step,cue}=scene()
    Object.assign(v,{hp:1650,aggro:null,moving:false})
    const add=(id,team,x)=>Object.assign(g.makeHero(heroes.find(h=>h.id===id),team,1),{
      x,y:v.y,ranks:[1,1,1],revealed:g.time+5,nextShop:Infinity
    })
    const a=add(184,u.team,v.x-6),e=add(167,1,v.x-gap),sun=add(118,u.team,e.x-4)
    g.heroes.push(a,e,sun)
    g.units.push(a,e,sun)
    assert.ok(g.cast(sun,0,{x:1,y:0}))
    step(16)
    const bomb=e.bomb
    assert.ok(bomb&&g.cast(a,1,{x:1,y:0,distance:6}))
    step(6)
    e.hp=10
    if(save==='shield')Object.assign(e,{shield:900,shieldUntil:g.time+2})
    if(save==='curtain')e.weapons=new Set([1127])
    if(save==='shroud')e.shroud=g.time+2
    const hint=cue()
    const hits=huntContacts(g,u,v,advanceTime(g.time,6/30)).filter(h=>h.name==='Bomb burst')
    assert.equal(hits.length,Number(burst))
    if(burst){
      assert.ok(hits[0].conditional)
      assert.equal(hint.text,'Bomb burst → Smite · 0.13s')
      assert.equal(hint.remaining,1190)
    }
    assert.equal(e.bomb,bomb)
    assert.equal(g.notes[0].contacts,0)
    step(3)
    assert.equal(v.hp,1650)
    if(burst)assert.equal(cue().text,'Bomb burst → Smite · 0.03s')
    step()
    assert.equal(!e.hp,save==='none')
    assert.equal(v.hp,burst?hint.remaining:1650)
  }
})

test('a Time Bomb or Lapse killing an intercepting hero moves the blast inside Smite range on contact',()=>{
  for(const combo of [false,true])for(const [gap,save,burst,early] of [[3,'none',true,true],[3,'none',true],[3.1,'none',false],[3,'shield',false],[3,'shroud',false],[3,'curtain',false]]){
    const {g,u,v,step,cue}=scene()
    const hp=combo?2200:1650
    Object.assign(v,{hp,aggro:null,moving:false})
    const a=Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===118),u.team,1),{
      x:v.x-6,y:v.y,ranks:[1,1,1]
    })
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===167),1,1),{
      x:v.x-gap,y:v.y,revealed:g.time+5,nextShop:Infinity
    })
    g.heroes.push(e)
    // The actual roster precedes the golem. A late entrant follows it.
    if(early)g.units.splice(g.units.indexOf(v),0,e)
    else g.units.push(e)
    if(combo){
      assert.ok(g.cast(a,0,{x:1,y:0}))
      step(21)
      assert.ok(e.bomb)
    }
    assert.ok(g.cast(a,combo?2:0,{x:1,y:0,distance:6}))
    step(8)
    e.hp=10
    if(save==='shield')Object.assign(e,{shield:900,shieldUntil:g.time+2})
    if(save==='curtain')e.weapons=new Set([1127])
    if(save==='shroud')e.shroud=g.time+2
    const before=[e.bomb,e.hp,e.shield,e.shroud,e.curtainReady,g.timeShots[0].left]
    const hits=huntContacts(g,u,v,advanceTime(g.time,4/30))
    assert.equal(hits.filter(h=>h.name==='Bomb burst').length,Number(burst))
    if(burst){
      assert.ok(hits.find(h=>h.name==='Bomb burst').conditional)
      const threshold=combo&&early?'Time Lapse':'Bomb burst'
      assert.equal(cue().text,threshold+' → Smite · 0.07s')
      assert.equal(cue().remaining,combo?1340:1190)
    }
    assert.deepEqual([e.bomb,e.hp,e.shield,e.shroud,e.curtainReady,g.timeShots[0].left],before)
    const losses=[],hurt=g.hurt
    g.hurt=function(a,target,...rest){
      const before=target.hp
      const result=hurt.call(this,a,target,...rest)
      if(target===v)losses.push(before-target.hp)
      return result
    }
    step(combo&&gap>3?1:2)
    if(combo&&burst){
      assert.deepEqual(losses,early?[460,400]:[400,460])
      assert.deepEqual(hits.map(h=>h.name),early?['Bomb burst','Time Lapse']:['Time Lapse','Bomb burst'])
      assert.ok(hits.every(h=>h.at===g.time))
    }
    assert.equal(!e.hp,save==='none')
    assert.equal(v.hp,hp-(combo?400:0)-(burst?460:0))
  }
})

test('Smite tracks a released basic killing a carrier, keeping the original visibility and lock checks',()=>{
  for(const gap of [3,3.1]){
    const {g,u,v,step,cue}=scene()
    Object.assign(v,{hp:1650,aggro:null,moving:false})
    const a=Object.assign(g.heroes[1],g.makeHero(heroes.find(h=>h.id===169),u.team,1),{
      x:v.x-6,y:v.y,ranks:[1,1,1]
    })
    const e=Object.assign(g.makeHero(heroes.find(h=>h.id===167),1,1),{
      x:v.x-gap,y:v.y,revealed:g.time+5,nextShop:Infinity
    })
    const sun=Object.assign(g.makeHero(heroes.find(h=>h.id===118),u.team,1),{
      x:e.x-4,y:e.y,ranks:[1,1,1]
    })
    g.heroes.push(e,sun)
    g.units.push(e,sun)
    assert.ok(g.cast(sun,0,{x:1,y:0}))
    step(16)
    const bomb=e.bomb
    assert.ok(bomb)
    e.hp=10
    g.attack(a,e)
    assert.equal(cue().text,'50 HP to Smite')
    step(6)
    const shot=g.shots.find(s=>s.u===a)
    assert.ok(shot&&!shot.launch&&shot.handX!=null)
    const visible=g.concealed
    g.concealed=(m,t)=>m===e||visible.call(g,m,t)
    assert.equal(cue().text,'50 HP to Smite')
    g.concealed=visible
    shot.life++
    assert.equal(cue().text,'50 HP to Smite')
    shot.life--
    const burst=gap===3
    assert.equal(cue().text,burst?'Bomb burst → Smite · 0.07s':'50 HP to Smite')
    const hits=huntContacts(g,u,v,advanceTime(g.time,5/30))
    assert.equal(hits.filter(h=>h.name==='Bomb burst'&&h.conditional).length,Number(burst))
    assert.equal(e.bomb,bomb)
    assert.equal(e.hp,10)
    step()
    assert.equal(cue().text,burst?'Bomb burst → Smite · 0.03s':'50 HP to Smite')
    step()
    assert.equal(e.hp,0)
    assert.equal(v.hp,burst?1190:1650)
  }
})

test('Smite uses one health history when a released Time Bomb and a Volley or basic cross on a hero',()=>{
  for(const [volley,delay,ticks] of [[true,18,3],[true,20,2],[false,1,2],[false,2,2],[false,3,2]]){
    for(const save of ['none','shield','shroud','curtain']){
      const {g,u,v,step,cue}=scene()
      Object.assign(v,{hp:1650,aggro:null,moving:false})
      const hero=id=>heroes.find(h=>h.id===id)
      const a=Object.assign(g.heroes[1],g.makeHero(hero(volley?110:169),u.team,1),{
        x:v.x-6,y:v.y,ranks:[1,1,1]
      })
      const e=Object.assign(g.makeHero(hero(167),1,1),{x:v.x-3,y:v.y,revealed:g.time+5,nextShop:Infinity})
      const sun=Object.assign(g.makeHero(hero(118),u.team,1),{x:a.x,y:a.y,ranks:[1,1,1]})
      g.heroes.push(e,sun)
      g.units.push(e,sun)
      if(volley){
        assert.ok(g.cast(a,2,{x:1,y:0}))
        step(delay)
      }
      assert.ok(g.cast(sun,0,{x:1,y:0}))
      if(!volley){
        step(delay)
        g.attack(a,e)
      }
      step(volley?8:Math.max(8-delay,6))
      e.hp=230
      if(save==='shield')Object.assign(e,{shield:120,shieldUntil:g.time+2})
      if(save==='shroud')e.shroud=g.time+2
      if(save==='curtain')e.weapons=new Set([1127])
      assert.ok(!e.bomb&&!g.timeShots[0].drawing)
      const before=[e.hp,e.shield,e.shroud,e.curtainReady,g.timeShots[0].left,g.seed]
      // A basic can break a 120-point shield and finish the hero with
      // the spell. The weaker Volley cannot do both on this contact.
      const burst=save==='none'||!volley&&save==='shield'
      const marks=huntContacts(g,u,v,advanceTime(g.time,ticks/30)).filter(h=>h.name==='Bomb burst')
      assert.equal(marks.length,Number(burst))
      if(burst){
        assert.ok(marks[0].conditional)
        assert.equal(cue().at,advanceTime(g.time,ticks/30))
        assert.equal(cue().remaining,1190)
      }
      assert.deepEqual([e.hp,e.shield,e.shroud,e.curtainReady,g.timeShots[0].left,g.seed],before)
      step(ticks-1)
      assert.equal(v.hp,1650)
      step()
      assert.equal(!e.hp,burst)
      assert.equal(v.hp,burst?1190:1650)
    }
  }
})

// The golem and soldier stand just outside all three piercing paths,
// but both are in range of the hero's blast. A tie lands Sling and
// Soul Impact before the throw and Oak Bolt after it.
test('Last Hit and Smite agree on a flying Time Bomb intercepted by a wounded hero',()=>{
  for(const [id,hp,age,bombAge,ticks,kind] of [
    [153,290,8,12,5,'timeShot'],[153,290,8,14,3,'timeShot'],[153,290,8,16,3,'sling'],
    [109,710,17,14,3,'timeShot'],[109,710,15,14,3,'timeShot'],[109,710,14,15,4,'daji'],
    [174,820,24,14,3,'timeShot'],[174,820,22,14,3,'oak'],[174,820,20,14,5,'oak']
  ])for(const save of ['none','shield','shroud','curtain']){
    const {g,u,v,step,cue}=scene(169)
    u.x=v.x+4
    Object.assign(v,{hp:1650,moving:false,aggro:null})
    const m=Object.assign(g.add(1,'minion',{x:v.x-.5,y:v.y+1.1},5000,1,1),{
      hp:36,lane:u.lane,speed:0,reward:{gold:42,xp:65}
    })
    function caster(id,team,x,y){
      const h=Object.assign(g.makeHero(heroes.find(a=>a.id===id),team,1),{
        x,y,ranks:[1,1,1],revealed:300,nextShop:300
      })
      g.heroes.push(h)
      g.units.push(h)
      return h
    }
    const a=caster(id,u.team,v.x-3,v.y+6)
    const e=caster(167,1,v.x-3,v.y)
    const sun=caster(118,u.team,e.x-7,e.y)
    for(let n=Math.max(age,bombAge);n>0;n--){
      if(n===age)assert.ok(g.cast(a,id===153?1:0,{x:0,y:-1}))
      if(n===bombAge)assert.ok(g.cast(sun,0,{x:1,y:0}))
      step()
    }
    e.hp=hp
    if(save==='shield')Object.assign(e,{shield:300,shieldUntil:300})
    if(save==='shroud')e.shroud=300
    if(save==='curtain')e.weapons=new Set([1127])
    assert.ok(!e.bomb&&!g.timeShots[0].drawing)
    const snapshot=()=>[e.hp,e.shield,e.shroud,e.curtainReady,g.timeShots[0].left,g.seed]
    const before=snapshot(),burst=save==='none',at=advanceTime(g.time,ticks/30)
    const hits=laneSpellContacts(g,u.team,ticks).get(m)??[]
    assert.deepEqual(hits.map(h=>[h.kind,h.tick,h.a===sun]),burst?[[kind,ticks,true]]:[])
    assert.equal(lastHitHint(g,m),!burst)
    const marks=huntContacts(g,u,v,at).filter(h=>h.name==='Bomb burst')
    assert.equal(marks.length,Number(burst))
    if(burst){
      assert.ok(marks[0].conditional)
      const hint=cue()
      assert.equal(hint.at,at)
      assert.equal(hint.reason,'Bomb burst → Smite')
      assert.equal(hint.remaining,1190)
      const visible=g.concealed.bind(g)
      g.concealed=(unit,t)=>unit===e||visible(unit,t)
      assert.ok(!huntContacts(g,u,v,at).some(h=>h.name==='Bomb burst'))
      assert.equal(lastHitHint(g,m),true)
      g.concealed=visible
    }
    assert.deepEqual(snapshot(),before)
    step(ticks-1)
    assert.deepEqual([v.hp,m.hp],[1650,36])
    step()
    assert.equal(!e.hp,burst)
    assert.deepEqual([v.hp,m.hp],burst?[1190,0]:[1650,36])
  }
})
