import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {areaLanding,shape} from '../web/aim.js'
import {areaHighlights,groundSpell} from '../web/area-aim.js'
import {combatAim,inPosition} from '../web/bot-combat.js'
import {iceContact} from '../web/zhaojun-timing.js'
import {restoreSettings} from '../web/settings.js'
import {requestSkill,advanceSkill} from '../web/skill-buffer.js'

const hero=id=>heroes.find(h=>h.id===id)
function match(id=152){
  const g=new Match(hero(id),{groupAim:true,portraits:true,target:'absolute'})
  g.time=30
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  const u=Object.assign(g.player,{x:50,y:50,ranks:[2,1,1],level:4,mana:1000})
  const [a,b,c]=g.heroes.slice(5)
  Object.assign(a,{x:54,y:48,hp:9000,max:10000,exposed:60})
  Object.assign(b,{x:54,y:52,hp:10000,max:10000,exposed:60})
  function aim(slot=0,...args){
    const r=g.resolveCast(u,slot,...args)
    assert.ok(!r.error)
    return areaLanding(u,shape(u.hero,slot),r.v,r.range)
  }
  return {g,u,a,b,c,aim}
}
const near=(n,k)=>assert.ok(Math.abs(n-k)<1e-6,n+' should equal '+k)

test('only stationary ground spells support group placement, off by default and saved per profile',()=>{
  const list=[]
  for(const h of heroes)for(let i=0;i<3;i++)if(groundSpell(h,shape(h,i)))list.push([h.id,i])
  assert.deepEqual(list.sort(),[[106,1],[110,0],[112,0],[117,1],[152,0],[152,1],[152,2],[169,1]])
  assert.equal(restoreSettings().groupAim,false)
  assert.equal(restoreSettings({groupAim:'on'}).groupAim,false)
  assert.ok(restoreSettings({groupAim:true}).groupAim)
})

test('a tap hits both heroes with the actual attack geometry and spell timing',()=>{
  for(const [id,slot] of [[106,1],[110,0],[112,0],[117,1],[152,0],[152,1],[152,2],[169,1]]){
    const {g,u,a,b,aim}=match(id)
    if(slot===2){a.y=46.6;b.y=53.4}
    if(id===169){a.y=49;b.y=51}
    if(id===117){a.x=b.x=52;a.y=48.8;b.y=51.2}
    const p=aim(slot)
    near(p.y,50)
    near(p.x,id===117?52.5:54)
    assert.equal(g.resolveCast(u,slot).target,a)
    assert.ok(g.cast(u,slot))
    for(let n=0;n<42;n++)g.tick(1/30)
    assert.ok(a.hp<9000&&b.hp<10000,u.hero.name+' '+slot)
    if(id===152&&slot===1)assert.ok(a.frozen>g.time&&b.frozen>g.time)
  }
})

test('a drag, a portrait, a persistent lock, and targeting minions keep the exact requested point',()=>{
  const {g,u,a,b,aim}=match()
  g.settings.groupAim=false
  assert.deepEqual(aim(),{x:54,y:48})
  g.settings.groupAim=true
  assert.deepEqual(aim(0,{x:1,y:0,distance:8}),{x:58,y:50})
  assert.deepEqual(aim(0,null,b),{x:54,y:52})
  g.lockHero(a)
  assert.deepEqual(aim(),{x:54,y:48})
  g.input.lock=null
  g.settings.target='near'
  g.add(1,'minion',{x:52,y:51},900,0,1)
  assert.deepEqual(aim(),{x:52,y:51})
  assert.equal(u.mana,1000)
})

test('outside vision, dead, untargetable and immune enemies neither steer nor light up',()=>{
  for(const state of ['hiddenUntil','untargetableUntil','invulnerable','dead']){
    const {g,u,a,b,aim}=match()
    if(state==='dead')b.hp=0
    else b[state]=60
    assert.deepEqual(aim(),{x:54,y:48},state)
    const marks=[]
    g.input.castTarget=a
    areaHighlights(g,shape(u.hero,0),{x:54,y:50},new Set(g.heroes.filter(h=>g.concealed(h,0))),
      (v,strong)=>marks.push([v.hero.id,strong]))
    assert.deepEqual(marks,[[a.hero.id,true]])
  }
})

test('a cast covers three enemies near the limit without crossing the maximum range',()=>{
  const {a,b,c,aim}=match()
  Object.assign(a,{x:60.8,y:48.2})
  Object.assign(b,{x:60.6,y:51.5})
  Object.assign(c,{x:57,y:50.9,hp:10000,max:10000,exposed:60})
  const p=aim()
  assert.ok(Math.hypot(p.x-50,p.y-50)<=9+1e-8)
  for(const e of [a,b,c])assert.ok(Math.hypot(e.x-p.x,e.y-p.y)<=2.85+1e-6)
})

test('Afterglow will not demote a center hit, and marks both inner and outer coverage',()=>{
  const {g,u,a,b,aim}=match(169)
  a.y=47.5
  near(aim(1).y,47.5)
  a.y=48.5
  const center=aim(1),marks=[]
  near(center.x,54)
  near(center.y,49.5)
  areaHighlights(g,shape(u.hero,1),center,new Set(),(v,strong)=>marks.push([v.hero.id,strong]))
  assert.deepEqual(marks,[[a.hero.id,true],[b.hero.id,false]])
})

test('a buffered tap rechecks visibility before firing and keeps a visible priority target',()=>{
  const {g,u,b}=match()
  u.stun=g.time+.15
  assert.ok(requestSkill(g,0))
  assert.ok(g.input.bufferedSkill)
  b.hiddenUntil=60
  g.time+=.2
  advanceSkill(g)
  for(let i=0;i<10;i++)g.tick(1/30)
  assert.equal(g.scouts[0].y,48)
  assert.equal(b.hp,10000)
})

test('bot casts lead two visible runners at the same impact time and ignore a hidden second track',()=>{
  for(const difficulty of ['Easy','Standard','Hard']){
    const {u,g,a,b}=match()
    g.player=a
    g.difficulty=difficulty
    const spec=shape(u.hero,1)
    const cast=()=>areaLanding(u,spec,combatAim(g,u,a,1,Math.hypot(4,2)))
    for(const e of [a,b])e.observed={life:e.life,at:g.time,x:e.x,y:e.y,dx:1,dy:0,speed:2}
    if(difficulty==='Easy'){
      assert.deepEqual(cast(),{x:54,y:48})
      continue
    }
    // A split would leave only half a unit of warning space for the
    // first runner, so aim straight ahead of that runner.
    near(cast().x,54+2*(iceContact[1]-1/30))
    near(cast().y,48)
    // Shattered Ice hits before the pair has time to react.
    const fast=()=>areaLanding(u,shape(u.hero,0),combatAim(g,u,a,0,Math.hypot(4,2)))
    near(fast().x,54+2*(iceContact[0]-1/30))
    near(fast().y,50)
    b.hiddenUntil=50
    near(fast().y,48)
    near(cast().y,48)
    assert.ok(!inPosition(u,a,spec.reach+spec.width+.01,1))
  }
})

test('a bot can split Frigid Prison between two distant victims when both are held',()=>{
  const {g,u,a,b}=match()
  g.player=a
  g.difficulty='Standard'
  u.ranks=[0,1,0]
  u.gold=0
  u.common='flash'
  u.nextShop=60
  const cast=()=>areaLanding(u,shape(u.hero,1),combatAim(g,u,a,1,Math.hypot(4,2)))
  near(cast().y,48)
  b.stun=g.time+1.5
  near(cast().y,48)
  a.stun=g.time+1.5
  near(cast().y,50)
  g.heroBot(u,1/30)
  assert.ok(u.iceCast)
  for(let i=0;i<41;i++)g.tick(1/30)
  for(const e of [a,b])assert.ok(e.frozen>g.time)
})

test('an extra hero on the very edge cannot drag a tap off a centered hit',()=>{
  const {g,u,a,b,aim}=match()
  a.y=47.05
  b.y=52.95
  near(aim().y,47.05)
  b.y=47.2
  near(aim().y,47.05)
  assert.equal(g.resolveCast(u,0).aim,null)
})

test('bot group aim leaves a stopping runner in the original spell footprint',()=>{
  const {g,u,a,b}=match()
  g.player=a
  g.difficulty='Hard'
  a.observed={life:a.life,at:g.time,x:a.x,y:a.y,dx:0,dy:1,speed:6}
  b.y=54
  const spec=shape(u.hero,0)
  const p=areaLanding(u,spec,combatAim(g,u,a,0,Math.hypot(4,2)))
  assert.ok(Math.hypot(p.x-a.x,p.y-a.y)<=spec.width)
  assert.ok(Math.hypot(p.x-a.x,p.y-a.y-6*iceContact[0])<=spec.width)
})
