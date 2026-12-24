import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase} from '../web/equipment.js'
import {hunterFinishes,smiteWindow} from '../web/hunt-forecast.js'
import {smitePreview} from '../web/common.js'
import {awakenCamp} from '../web/jungle.js'
import {startHunt} from '../web/hunting.js'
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
