import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,indexOf,sell} from '../web/equipment.js'
import {activateRoam,roamTick,roamRange} from '../web/roaming.js'
import {starburstPosition} from '../web/song-position.js'
import {rescueTeam,pendingStarburst} from '../web/bot-common.js'
import {unsafeEngage} from '../web/bot-combat.js'
import {peelTarget} from '../web/bot-lane.js'
import {planRecovery} from '../web/recovery.js'
import {clearLine} from '../web/nav.js'
import {dist} from '../web/kits.js'
import {linkCount,linkRange} from '../web/starburst.js'

function lane(team=0,gap=5,leadAim=true){
  const g=new Match(heroes[0],{leadAim})
  g.wave=Infinity
  g.time=300
  g.defend=g.playerActions=()=>{}
  const [u,h]=['Roaming','Farm Lane'].map(role=>g.heroes.find(h=>h.team===team&&h.hero.lane===role))
  g.bot=(bot,dt)=>{if(bot===u)g.heroBot(bot,dt)}
  const point=x=>team?{x:94,y:x}:{x,y:94}
  Object.assign(u,point(60),{gold:3000,common:'flash',nextShop:800,step:4,commonReady:800,cd:[800,800,800]})
  assert.ok(purchase(u,indexOf(team?1725:1747)))
  Object.assign(h,point(60-gap),{max:8000,hp:1400,retreat:true})
  roamTick(g,0)
  const tick=()=>g.tick(1/30)
  const start=()=>assert.ok(activateRoam(g,u))
  const spot=target=>starburstPosition(g,u,target)
  return {g,u,h,point,tick,start,spot}
}

for(const team of [0,1])test('team '+team+' keeps a retreating ally in range from the reaction delay through the final pulse',()=>{
  for(const [gap,leadAim] of [[5,true],[7.8,false],[10.7,true]]){
    const {g,u,h,tick,point}=lane(team,gap,leadAim)
    const times=new Set()
    let link,peak=0
    for(let i=0;i<240;i++){
      if(i>15&&i<110)Object.assign(h,point(60-gap-(i-15)*.12))
      tick()
      if(!link&&u.link){
        link=u.link
        assert.ok(g.time>=300.15&&dist(u,h)<=roamRange)
        assert.ok(link.ally===h)
      }
      if(!link)continue
      peak=Math.max(peak,dist(u,h))
      if(h.starPulse)times.add(h.starPulse.at)
      if(!u.link)break
    }
    assert.equal(times.size,linkCount,'starting gap '+gap)
    assert.equal(link.left,0)
    assert.equal(u.stars,1)
    assert.ok(peak<=roamRange+.25)
    assert.ok(u.healing>1500)
    assert.ok(!h.link)
    const x=team?u.y:u.x
    h.hp=h.max
    tick()
    assert.ok((team?u.y:u.x)>x,'resume lane')
  }
})

test('the bot approaches only an eligible ally with unmet need and respects the shared cooldown',()=>{
  const {g,u,h,spot}=lane(0,10)
  assert.ok(spot().x<u.x)
  const another=Object.assign(g.heroes[1],{x:58,y:94,hp:100,max:8000,recall:301})
  assert.equal(spot(),undefined)
  another.hp=another.max
  assert.ok(spot())
  for(const key of ['teleport','recall','bomb']){
    h[key]=301
    assert.equal(spot(),undefined,key)
    h[key]=null
  }
  g.roaming[u.team].ready=301
  assert.equal(spot(),undefined)
  g.roaming[u.team].ready=300
  g.healingTracks=new WeakMap([[h,{at:300,life:h.life,x:h.x,y:h.y,speed:6,dx:-1,dy:0}]])
  assert.equal(spot(),undefined)
  g.healingTracks=null
  h.dewUntil=305
  planRecovery(g,h,'dewUntil',{next:300.1,left:5,health:700,mana:0})
  assert.equal(spot(),undefined)
  h.dewUntil=0
  sell(u,0)
  assert.equal(spot(),undefined)
})

test('a pending decision follows the chosen target for the current tick only',()=>{
  const {g,u,h,spot}=lane(0,7.8)
  assert.equal(spot(),undefined)
  assert.equal(rescueTeam(g,u,1/30),false)
  assert.ok(pendingStarburst(g,u)===h)
  assert.ok(spot().x<u.x)
  g.time+=1/30
  assert.equal(pendingStarburst(g,u),undefined)
  assert.equal(spot(),undefined)
  rescueTeam(g,u,1/30)
  h.life++
  assert.equal(pendingStarburst(g,u),undefined)
})

test('side steps close the gap without crossing a warning, tower or visible attack range',()=>{
  const {g,u,h,spot,start}=lane()
  start()
  h.x=49
  assert.equal(spot().y,94)
  const warning={team:1,x:57.5,y:94,radius:1,at:300.6}
  g.warnings.push(warning)
  const detour=spot()
  assert.ok(detour&&detour.y!==94&&dist(detour,h)<dist(u,h))
  assert.ok(clearLine(u,detour)&&dist(warning,detour)>warning.radius+.3)
  warning.radius=3
  assert.equal(spot(),undefined)
  g.warnings.length=0
  const tower=g.defenses.find(d=>d.team===1&&d.kind==='tower')
  Object.assign(tower,{x:54,y:94,range:5.75})
  assert.equal(spot(),undefined)
  tower.hp=0
  const e=Object.assign(g.heroes[5],{x:55,y:94,range:5})
  assert.equal(spot(),undefined)
  g.concealed=a=>a===e
  assert.equal(spot().y,94)
  u.hp=u.max*.4
  assert.ok(spot(),'a wounded caster can still move toward home')
  h.x=71
  assert.equal(spot(),undefined)
})

test('the live tether survives gear changes but yields to escape, recall, other orders and death',()=>{
  const {g,u,h,start,spot,tick}=lane()
  start()
  h.x=50
  sell(u,0)
  assert.ok(spot().x<u.x)
  for(const [hero,key] of [[u,'retreat'],[u,'recall'],[u,'bomb'],[h,'bomb'],[h,'teleport'],[h,'recall']]){
    hero[key]=301
    assert.equal(spot(),undefined,key)
    hero[key]=0
  }
  g.call={type:'assemble',x:70,y:94,until:304,responders:new Map([[u,u.life]])}
  tick()
  assert.ok(u.x>60)
  h.life++
  assert.equal(spot(),undefined)
  tick()
  assert.ok(!u.link)
})

test('an attack dash may land on the limit but must not snap a wounded partner’s link',()=>{
  const {g,u,h,start}=lane()
  start()
  h.x=u.x-10
  const dash=distance=>unsafeEngage(g,u,2,{x:1,y:0,distance})
  assert.equal(dash(linkRange-10),false)
  assert.equal(dash(linkRange-10+.1),true)
  assert.equal(unsafeEngage(g,u,0,{x:1,y:0,distance:4}),true)
  assert.equal(unsafeEngage(g,u,0,{x:-1,y:0,distance:4}),false)
  h.hp=h.max
  assert.equal(dash(4),false)
})

test('Easy opponents, practice and other objectives do not acquire an escort route',()=>{
  const {g,h,spot,start}=lane(1)
  start()
  h.y=50
  g.difficulty='Easy'
  assert.equal(spot(),undefined)
  g.difficulty='Hard'
  assert.ok(spot())
  assert.equal(spot({boss:true}),undefined)
  g.practice={}
  assert.equal(spot(),undefined)
})

test('a support reaches casting range around the river bank without walking through it',()=>{
  const {u,h,tick}=lane()
  Object.assign(u,{x:37,y:48})
  Object.assign(h,{x:47,y:48})
  assert.ok(!clearLine(u,{x:40,y:48}))
  for(let i=0;i<40&&!u.link;i++){
    const before={x:u.x,y:u.y}
    tick()
    assert.ok(clearLine(before,u))
    assert.ok(dist(before,u)<.2)
  }
  assert.ok(u.link?.ally===h)
  assert.ok(u.y>48&&dist(u,h)<=roamRange)
})

test('a self-heal does not send a support after a healthy ally, while a mana-starved partner still gets help',()=>{
  const {u,h,start,spot}=lane()
  h.hp=h.max
  h.mana=h.maxMana
  u.hp=u.max*.6
  start()
  h.x=51
  assert.equal(spot(),undefined)
  h.mana=h.maxMana*.1
  assert.ok(spot().x<u.x)
  h.mana=h.maxMana*.25
  assert.equal(spot(),undefined)
})

test('Lian Po interrupts a visible pursuer of a linked mage instead of hitting a closer minion',()=>{
  const {g,u,h,start}=lane()
  h.x=35
  const mage=Object.assign(g.heroes[1],{x:53,y:94,hp:600,max:5000})
  Object.assign(u,{ranks:[1,1,0],cd:[0,800,800]})
  start()
  assert.ok(u.link.ally===mage)
  mage.x=50
  const e=Object.assign(g.heroes[5],{x:55,y:94,revealed:310})
  const m=Object.assign(g.add(1,'minion',{x:61,y:94},1000,8,1),{lane:2})
  g.hurt(e,mage,70,false,true)
  assert.ok(g.target(u,14)===m)
  assert.ok(peelTarget(g,u,m)===e)
  g.bot(u,1/30)
  assert.equal(u.action,'Spell1')
  g.bot=()=>{}
  for(let i=0;i<18;i++)g.tick(1/30)
  assert.ok(e.stun>g.time&&e.hp<e.max)
  assert.ok(u.link.ally===mage&&mage.starPulse.hp>0)
  assert.ok(u.x<56,'Ram traveled toward the attacker')
})

test('a ranged pursuer loses priority after a second, losing sight or a focus order',()=>{
  const {g,u,h,start}=lane()
  h.x=35
  const mage=Object.assign(g.heroes[1],{x:53,y:94,hp:600,max:5000})
  start()
  const e=Object.assign(g.heroes[5],{x:61,y:94,revealed:310})
  const other=Object.assign(g.heroes[6],{x:58,y:94})
  g.hurt(e,mage,70,false,true)
  assert.ok(peelTarget(g,u,other)===e)
  const sight=g.concealed
  g.concealed=v=>v===e
  assert.equal(peelTarget(g,u,other),undefined)
  g.concealed=sight
  g.focusCall={target:other,life:other.life,until:304}
  assert.equal(peelTarget(g,u,other),undefined)
  g.focusCall=null
  e.untargetableUntil=301
  assert.equal(peelTarget(g,u,other),undefined)
  e.untargetableUntil=0
  g.time=301
  assert.equal(peelTarget(g,u,other),undefined)
})
