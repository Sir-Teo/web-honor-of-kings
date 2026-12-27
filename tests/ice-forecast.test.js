import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {castAreas} from '../web/ground-aim.js'
import {icePreview,iceCaption} from '../web/ice-forecast.js'
import {frostDamage,iceBurstPower} from '../web/zhaojun.js'
import {iceContact} from '../web/zhaojun-timing.js'
import {frozenBonus} from '../web/common.js'

const hero=id=>heroes.find(h=>h.id===id)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
function setup(slot=2,distance=4){
  const g=new Match(hero(152)),u=g.player,[a,b,c]=g.heroes.slice(5)
  g.bot=g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,level:15,ranks:[6,6,3],magic:200})
  const aim={x:1,y:0,distance}
  Object.assign(g.input,{shape:shape(u.hero,slot),preview:aim})
  for(const v of [a,b,c])Object.assign(v,{hero:hero(109),x:54,y:50,hp:10000,max:10000,shield:0,bonus:{},invulnerable:0})
  const hidden=new Set([b,c,...g.heroes.slice(8)])
  const preview=()=>icePreview(g,hidden)
  const first=()=>preview()[0]
  const step=n=>{while(n-->0)g.tick(1/30)}
  function land(){
    const seed=g.seed,hp=a.hp,t=g.time
    const hit=first()
    assert.deepEqual(first(),hit)
    assert.deepEqual([g.seed,a.hp,g.time],[seed,hp,t])
    assert.ok(g.cast(u,slot,aim))
    step(iceContact[slot]*30)
    close(hp-a.hp,hit.hpLoss||0)
    return hit
  }
  return {g,u,a,b,c,aim,hidden,preview,first,land,step}
}

test('queued winter includes shield recharge up to the tick before release, on the field and in damage',()=>{
  for(const [combatUntil,burst] of [[.4,false],[11/30,true]]){
    const {g,u,a,aim,first,step}=setup()
    Object.assign(u,{silence:.2,combatUntil,shield:0})
    const hit=first()
    assert.equal(castAreas(g).length,burst?2:1)
    assert.equal(hit.burst,burst)
    assert.ok(requestSkill(g,2,aim))
    step(27)
    close(a.max-a.hp,hit.hpLoss)
  }
})

test('queued ice accounts for protection expiring between the immediate and delayed contact',()=>{
  for(const slot of [0,1]){
    const {g,u,a,first,step,aim}=setup(slot)
    u.stun=.17
    a.shroud=iceContact[slot]+.1
    const hit=first()
    assert.ok(hit.hpLoss>0)
    if(!slot)assert.match(iceCaption(hit),/^0.5s/)
    assert.ok(requestSkill(g,slot,aim))
    step(iceContact[slot]*30+5)
    assert.equal(a.hp,a.max)
    step(1)
    close(a.max-a.hp,hit.hpLoss)
  }
})

test('opening winter hits cover two different circles, including the exact edges',()=>{
  const {g,u,a,b,c,aim,hidden,preview,step}=setup(2,9)
  hidden.delete(b);hidden.delete(c)
  a.x=45;b.x=55;c.x=64
  const hits=preview()
  assert.deepEqual(hits.map(iceCaption),['Burst · −950 HP','Burst + 1st · −1420 HP','1st hit · −470 HP'])
  b.x+=.01;c.x+=.01
  assert.deepEqual(preview().map(iceCaption),['Burst · −950 HP','1st hit · −470 HP'])
  b.x=55;c.x=64
  assert.ok(g.cast(u,2,aim))
  step(5)
  assert.equal(a.hp,a.max)
  step(1)
  close(a.max-a.hp,iceBurstPower(u))
  close(b.max-b.hp,iceBurstPower(u))
  assert.equal(c.hp,c.max)
  step(15)
  for(const hit of hits)close(hit.target.max-hit.target.hp,hit.hpLoss)
  step(15)
  close(a.max-a.hp,hits[0].hpLoss)
  close(c.max-c.hp,2*hits[2].hpLoss)
})

test('forecasts follow manual aim and omit hidden, dead, untargetable and friendly heroes',()=>{
  const {g,u,a,b,c,aim,hidden,preview}=setup(0)
  assert.equal(iceCaption(preview()[0]),'0.3s · −800 HP')
  hidden.add(a)
  assert.deepEqual(preview(),[])
  hidden.clear()
  Object.assign(b,{hp:0});c.untargetableUntil=1
  Object.assign(g.heroes[1],{x:a.x,y:a.y})
  assert.equal(preview().length,1)
  aim.x=-1
  assert.equal(preview().length,0)
  for(const key of ['cancel','castError']){
    g.input[key]=true;assert.ok(!preview());g.input[key]=false
  }
  g.replay=true;assert.ok(!preview());g.replay=false
  u.ranks[0]=0;assert.ok(!preview())
})

test('the shield circle and burst label return only if recharge precedes release',()=>{
  for(const [combatUntil,burst] of [[.2,false],[.18,false],[5/30,true]]){
    const {g,u,first,land}=setup()
    Object.assign(u,{combatUntil,shield:0})
    assert.equal(castAreas(g).length,burst?2:1)
    assert.equal(first().burst,burst)
    land()
  }
})

test('prison estimates actual freeze time, control resistance and stun-triggered shields',()=>{
  for(const options of [{},{boots:1422},{indomitable:1.21},{indomitable:1.2},{iceArmor:true}]){
    const {g,a,land}=setup(1)
    Object.assign(a,options)
    const hit=land()
    close(hit.freeze,Math.max(0,(a.frozen||0)-g.time))
    if(options.iceArmor)assert.equal(iceCaption(hit),'Freeze 2.3s · Shielded')
    if(options.boots)assert.equal(iceCaption(hit),'Freeze 1.9s · −600 HP')
    if(options.indomitable>1.2)assert.equal(iceCaption(hit),'Resist · −600 HP')
  }
})

test('Mana Shield clears prison or absorbs the first storm pulse on the local copy',()=>{
  for(const slot of [1,2]){
    const {a,first,land}=setup(slot)
    Object.assign(a,{magicItems:new Set([1227]),magic:210,hp:3100})
    assert.equal(iceCaption(first()),slot===1?'Cleanse · −600 HP':'Burst + 1st · −950 HP')
    assert.ok(!a.manaShieldReady&&!a.manaShield&&!a.frozen)
    land()
    assert.ok(a.manaShield>0&&!a.frozen)
  }
})

test('Shroud blocks a spell but cannot consume the separate shield burst',()=>{
  for(const slot of [0,1,2]){
    const {a,first,land}=setup(slot)
    Object.assign(a,{hero:hero(167),shroud:2,ranks:[1,1,1]})
    assert.equal(iceCaption(first()),slot===2?'Burst · −950 HP':'Shroud')
    assert.equal(a.shroud,2)
    land()
    assert.equal(a.shroud,0)
    assert.ok(a.shield>0&&!a.frozen)
  }
})

test('winter spends sequential shields, timed freeze and mitigation without mutating either unit',()=>{
  const {a,first,land}=setup()
  Object.assign(a,{frozen:.7,shield:800,shieldUntil:.4,rescue:220,rescueUntil:1,baseDefense:{resist:120}})
  const hit=first()
  close(hit.hpLoss,(950+340+470)/1.2-1020)
  assert.deepEqual([a.rescue,a.shield,a.frozen],[220,800,.7])
  land()
})

test('a prison already on the ground buffs only later contacts and does not inflate the label',()=>{
  for(const [slot,elapsed,bonusHits] of [[0,27,0],[0,28,1],[2,15,1],[2,30,2]]){
    const {g,u,a,first,step,aim}=setup(slot)
    assert.ok(g.cast(u,1,aim))
    step(elapsed)
    const hit=first()
    const base=frostDamage(u.ranks[slot]-1,u.magic,slot)+(slot===2?iceBurstPower(u):0)
    close(hit.hpLoss,base+bonusHits*frozenBonus(u,{frozen:9},0))
    assert.ok(!a.frozen)
    assert.ok(g.cast(u,slot,aim))
    step(iceContact[slot]*30)
    close(a.max-a.hp,600+hit.hpLoss)
  }
})

test('lethal protections, early recalls and practice guards take priority over a KO',()=>{
  const {g,a,first}=setup()
  a.hp=500
  assert.equal(iceCaption(first()),'Burst · KO')
  a.weapons=new Set([1127])
  assert.equal(iceCaption(first()),'Destiny')
  a.curtainReady=1
  a.defenseItems=new Set([1337])
  assert.equal(iceCaption(first()),'Revive')
  a.recall=.1
  assert.equal(iceCaption(first()),'Recall')
  a.recall=.2
  assert.equal(iceCaption(first()),'Revive')
  g.practice={guard:new Set([a])}
  assert.equal(iceCaption(first()),'Immune')
})

test('a passive heal between impacts can save a target, including boosted Holy Vanguard',()=>{
  const {u,a,g,first,step,aim}=setup()
  Object.assign(a,{hero:hero(166),hp:1300,vanguardAt:.5,level:1})
  assert.equal(iceCaption(first()),'Burst + 1st · −1420 HP')
  assert.ok(g.cast(u,2,aim))
  step(21)
  close(a.hp,80)
})
