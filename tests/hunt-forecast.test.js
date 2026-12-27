import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase} from '../web/equipment.js'
import {campFinishes,hunterFinishes,smiteWindow} from '../web/hunt-forecast.js'
import {smitePreview} from '../web/common.js'
import {awakenCamp} from '../web/jungle.js'
import {startHunt} from '../web/hunting.js'
import {crimsonHit} from '../web/crimson.js'
import {secureObjective} from '../web/bot-common.js'
import {opening} from '../web/river-clock.js'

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
  v.hp=1953
  g.attack(u,v)
  step(6)
  assert.equal(v.hp,1780)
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
  assert.equal(v.hp,1580)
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

test('a visible released arrow predicts the exact first winning Smite tick and its refreshed Hunter',()=>{
  for(const after of [false,true]){
    const {g,u,v,cue,step,preview,aim}=scene(169,1511,'overlord')
    u.x+=5
    v.hp=preview().damage+(after?180:18)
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
  [110,0,0,24,'Arrows'],[152,1,9,36,'Prison'],[152,2,6,21,'Storm']]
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
  step(28)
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
