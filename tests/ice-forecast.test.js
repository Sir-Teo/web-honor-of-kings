import test from 'node:test'
import assert from 'node:assert/strict'
import {combatAim,inPosition} from '../web/bot-combat.js'
import {incomingHits} from '../web/team-aid.js'
import {fieldWarning} from '../web/field-danger.js'
import {groundWarning} from '../web/ground-danger.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape,areaLanding} from '../web/aim.js'
import {areaHighlights} from '../web/area-aim.js'
import {skillRing} from '../web/skill-indicators.js'
import {projectSequence} from '../web/team-aid.js'
import {tickRate} from '../web/match-clock.js'
import {dist} from '../web/kits.js'
import {travel} from '../web/nav.js'
import {placeTargets} from '../web/practice.js'
import {requestSkill} from '../web/skill-buffer.js'
import {castAreas} from '../web/ground-aim.js'
import {iceGuide,icePreview,iceCaption} from '../web/ice-forecast.js'
import {frostDamage,iceBurstPower} from '../web/zhaojun.js'
import {iceContact,winterPulses,winterScan,winterInterval} from '../web/zhaojun-timing.js'
import {skillDetails} from '../web/skill-details.js'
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
  a.x=45;b.x=55;c.x=63.5
  const hits=preview()
  assert.deepEqual(hits.map(iceCaption),['Burst · −950 HP','Burst + 1st · −1420 HP','1st hit · −470 HP'])
  b.x+=.01;c.x+=.01
  assert.deepEqual(preview().map(iceCaption),['Burst · −950 HP','1st hit · −470 HP'])
  b.x=55;c.x=63.5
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

test('a longer stun cannot extend the Prison bonus through the first thawed tick',()=>{
  for(const [tick,expected] of [[117,1140],[118,800]]){
    const {g,u,a,first,step,aim}=setup(0)
    g.time=7/tickRate
    a.stun=5
    const hits=[{u,at:43/tickRate,spell:true,magic:true,power:600,stun:true,freeze:2.5},
      {u,at:tick/tickRate,spell:true,magic:true,power:800}]
    assert.equal(projectSequence(g,a,hits)[1].hpLoss,expected)
    assert.ok(!a.frozen)
    assert.ok(g.cast(u,1,aim))
    step(36)
    assert.equal(a.prisonAt,43/tickRate)
    assert.equal(a.prisonUntil,118/tickRate)
    step(tick-43-9)
    const hp=a.hp
    assert.equal(first().hpLoss,expected)
    assert.ok(g.cast(u,0,aim))
    step(9)
    assert.equal(g.time,tick/tickRate)
    assert.ok(a.stun>g.time)
    assert.equal(hp-a.hp,expected)
  }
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

test('placement, damage and countdown follow the locked spell through release and contact',()=>{
  for(const slot of [0,1,2]){
    const {g,u,a,hidden,step,aim}=setup(slot)
    const guide=()=>iceGuide(g,hidden)
    const held=guide(),loss=held.contacts[0].hpLoss
    const frames=Math.round(iceContact[slot]*tickRate)
    assert.equal(held.hint,['Ice 0.3s','Prison 1.2s','Burst 0.20s · Storm 0.7s'][slot])
    g.input.preview=null
    assert.ok(g.cast(u,slot,aim))
    u.ranks[slot]--
    for(let n=0;n<frames;n++){
      const current=guide()
      assert.equal(current.slot,slot)
      close(dist(held.center,current.center),0)
      assert.equal(!!current.drawing,n<(slot===2?6:9))
      const hit=current.contacts[0]
      close(hit.hpLoss+a.max-a.hp,loss)
      if(slot===2)assert.equal(hit.burst,n<6)
      if(n===frames-1)assert.match(current.hint,/0\.03s$/)
      step(1)
    }
    close(a.max-a.hp,loss)
    if(slot===2){
      assert.equal(guide().hint,'Storm 0.5s · Up to 9 left')
      assert.equal(iceCaption(guide().contacts[0]),'Pulse · −470 HP')
      // Measure each pulse separately from health regeneration at 5s.
      for(let n=9;n>0;n--){
        step(14)
        const hp=a.hp,hit=guide().contacts[0]
        assert.equal(hit.left,n)
        assert.equal(hit.hpLoss,470)
        step(1)
        close(hp-a.hp,hit.hpLoss)
      }
    }
    assert.ok(!guide())
  }
})

test('a draw can be interrupted, a released field survives control, and neither follows a new life',()=>{
  for(const slot of [1,2])for(const early of [true,false]){
    const {g,u,hidden,step,aim}=setup(slot)
    g.input.preview=null
    assert.ok(g.cast(u,slot,aim))
    step((slot===1?9:6)-Number(early))
    u.silence=4
    const guide=()=>iceGuide(g,hidden)
    assert.equal(!!guide(),!early)
    step(1)
    assert.equal(!!guide(),!early)
    u.life++
    assert.ok(!guide())
  }
})

test('queued ice circles, range and shield burst follow the caster through a moving silence',()=>{
  for(const slot of [0,1,2]){
    const g=new Match(hero(152),{leadAim:true},null,heroes,null,'Standard',null,hero(166))
    assert.ok(placeTargets(g,'solo','still'))
    const [u,v]=g.heroes,i=g.input
    u.silence=.27
    i.move={x:1,y:0}
    const aim={x:1,y:0,distance:4}
    Object.assign(i,{preview:aim,shape:shape(u.hero,slot)})
    const origin=skillRing(g).origin,center=iceGuide(g,new Set()).center
    assert.ok(origin.x>u.x)
    i.preview=null
    assert.ok(requestSkill(g,slot,aim))
    for(let n=0;n<9;n++){
      assert.ok(i.bufferedSkill)
      close(dist(origin,skillRing(g).origin),0)
      const zones=castAreas(g)
      close(dist(center,zones.at(-1).point),0)
      if(slot===2)close(dist(origin,zones[0].point),0)
      assert.equal(iceGuide(g,new Set([v])).contacts.length,0)
      g.tick(1/tickRate)
    }
    close(dist(center,u.iceCast.center),0)
  }
})

test('untargetability is checked independently on the shield burst and opening storm scan',()=>{
  for(const [until,label] of [[.2,'Burst + 1st · −1420 HP'],[.21,'1st hit · −470 HP'],[.7,'1st hit · −470 HP'],
    [.71,'1st hit · −470 HP'],[5.61,undefined]]){
    const {g,u,a,aim,first,step}=setup()
    a.untargetableUntil=until
    const hit=first()
    assert.equal(hit&&iceCaption(hit),label)
    assert.ok(g.cast(u,2,aim))
    step(21)
    close(a.max-a.hp,until>.7?0:hit.hpLoss)
    if(until===.71){
      close(hit.delay,.8)
      step(3)
      close(a.max-a.hp,hit.hpLoss)
    }
  }
})

test('ice skill details use caster level for Chill and prison rank for the bonus',()=>{
  const {u}=setup()
  assert.deepEqual(skillDetails(u,0,0),['800 damage','Move speed −25%','Attack speed −53%'])
  assert.deepEqual(skillDetails(u,1,0),['600 damage','2.5s freeze','340 extra damage per hit while frozen'])
  u.level=8
  u.ranks[1]=1
  assert.equal(skillDetails(u,0,0)[2],'Attack speed −39%')
  assert.equal(skillDetails(u,1,0)[2],'190 extra damage per hit while frozen')
})

test('Winter tracks different arrival times, Shroud and the last entry on scan 50',()=>{
  const {g,u,a,b,c,aim,hidden,step}=setup()
  hidden.delete(b)
  hidden.delete(c)
  Object.assign(u,{shield:0,combatUntil:10})
  Object.assign(b,{untargetableUntil:.8,shroud:1})
  c.untargetableUntil=5.6
  const guide=()=>iceGuide(g,hidden)
  const held=guide()
  assert.deepEqual(skillDetails(u,2,0),['470 per pulse','1016 shield','First pulse at 0.7s','Up to 10 pulses at 0.5s intervals'])
  assert.deepEqual(held.contacts.map(h=>h.left),[10,10,1])
  assert.deepEqual(held.contacts.map(iceCaption),['1st hit · −470 HP','Shroud','5.6s · −470 HP'])
  g.input.preview=null
  assert.ok(g.cast(u,2,aim))
  const frames=[21,24,168]
  for(let n=0;n<168;n++){
    const marks=guide().contacts
    for(const [j,v] of [a,b,c].entries()){
      const h=marks.find(h=>h.target===v)
      if(frames[j]>168){assert.ok(!h);continue}
      close(h.delay,(frames[j]-n)/tickRate)
      if(frames[j]===n+1)frames[j]+=15
    }
    const hp=marks.map(h=>h.target.hp)
    step(1)
    for(const [k,h] of marks.entries())if(h.delay<.034)
      close(hp[k]-h.target.hp,h.hpLoss||0)
  }
  assert.ok(!guide())
  assert.equal(c.max-c.hp,470)
})

test('the shield burst slows a runner before storm entry and chill fades between scans',()=>{
  for(const [offset,tick] of [[-5.2,30],[-4.9,27],[-4.7,24],[-4.5,24],[3.8,21]]){
    const g=new Match(hero(152),{leadAim:true},null,heroes,null,'Standard',null,hero(166))
    assert.ok(placeTargets(g,'solo','strafe'))
    const [u,v]=g.heroes
    for(let n=0;n<6;n++)g.tick(1/tickRate)
    Object.assign(u,{x:50,y:49})
    const {dx,dy,speed}=v.observed
    const reach=iceContact[2]*speed-offset
    const p={x:v.x+dx*reach,y:v.y+dy*reach},distance=dist(u,p)
    const aim={x:(p.x-u.x)/distance,y:(p.y-u.y)/distance,distance}
    Object.assign(g.input,{shape:shape(u.hero,2),preview:aim})
    const hp=v.hp,held=iceGuide(g,new Set()),hit=held.contacts[0]
    assert.ok(hit.burst&&hit.storm)
    close(hit.delay,tick/tickRate)
    assert.ok(!v.frostEnd)
    g.input.preview=null
    assert.ok(g.cast(u,2,aim))
    for(let n=0;n<tick-1;n++)g.tick(1/tickRate)
    close(dist(v,held.trails[0].p),0)
    close(hp-v.hp,iceBurstPower(u))
    assert.equal(iceGuide(g,new Set()).hint.split(' · ')[0],'Storm 0.03s')
    g.tick(1/tickRate)
    close(hp-v.hp,hit.hpLoss)
  }
})

test('existing storm hits spend shields before later spells and respect same-tick release order',()=>{
  for(const [slot,wait,shield,loss,total] of [
    [0,12,500,300,770],[0,13,500,770,770],
    [1,9,1000,540,540],[1,15,1000,600,1010],[2,15,1200,690,1160]
  ]){
    const {g,u,a,aim,first,step}=setup(slot)
    Object.assign(u,{shield:0,combatUntil:10})
    assert.ok(g.cast(u,2,aim))
    step(wait)
    if(slot===2)u.cd[2]=0
    Object.assign(a,{shield,shieldUntil:5})
    const hp=a.hp
    close(first().hpLoss,loss)
    assert.equal(a.shield,shield)
    g.input.preview=null
    assert.ok(g.cast(u,slot,aim))
    step(iceContact[slot]*tickRate)
    close(hp-a.hp,total)
  }
})

if(process.env.ICE_SWEEP)for(const [slot,late] of [[0],[1],[2],[2,true]])test('ice placement, trail and damage across 720 routes for slot '+slot+(late?' with late entries':''),()=>{
  const mage=hero(152),spec=shape(mage,slot),delay=iceContact[slot]
  const last=slot===2?delay+winterPulses*winterInterval-winterScan:delay
  const offsets=late?[-9,-6.2,-5.1,-1,5.05]:[-spec.width-.05,-spec.width+.05,-1,spec.width-.05,spec.width+.05]
  let count=0,hits=0,opening=0
  for(const [x,y] of [[52,48],[55,50]])for(const speed of [3.85,5.7,7.1])for(let j=0;j<24;j++)
  for(const offset of offsets){
    const g=new Match(mage,{groupAim:true,leadAim:true,target:'absolute'})
    g.time=30
    g.wave=Infinity
    g.bot=g.defend=()=>{}
    const u=Object.assign(g.player,{x:48,y:52,ranks:[1,2,1],mana:500,shield:0,combatUntil:60})
    const a=g.heroes[5]
    const theta=j*Math.PI/12,dx=Math.cos(theta),dy=Math.sin(theta)
    Object.assign(a,{x,y,hp:5000,max:5000,exposed:60})
    a.observed={life:a.life,at:g.time,x,y,speed,dx,dy}
    const q={x:x+(delay*speed-offset)*dx,y:y+(delay*speed-offset)*dy}
    const distance=dist(q,u),aim={x:(q.x-u.x)/distance,y:(q.y-u.y)/distance,distance}
    const center=areaLanding(u,spec,aim)
    let marked=false,pred
    areaHighlights(g,spec,center,new Set(),v=>{if(v===a)marked=true},(v,p)=>{if(v===a)pred=p})
    Object.assign(g.input,{preview:aim,shape:spec})
    const guide=iceGuide(g,new Set()),entry=guide.contacts.find(h=>h.target===a)
    g.input.preview=null
    assert.ok(g.cast(u,slot,aim))
    let hit=0
    for(let n=1;n<=Math.round(last*tickRate);n++){
      g.tick(1/tickRate)
      if(a.hp<5000){hit=n;break}
      travel(a,{x:dx,y:dy},speed/tickRate)
    }
    count++
    assert.equal(!!hit,marked)
    assert.equal(!!hit,!!entry)
    if(hit){
      hits++
      if(hit===Math.round(delay*tickRate))opening++
      close(dist(pred,a),0)
      close(dist(guide.trails.find(h=>h.target===a).p,a),0)
      close(entry.hpLoss,5000-a.hp)
      close(entry.delay,hit/tickRate)
    }
  }
  assert.equal(count,720)
  assert.equal(opening,late?527:[539,428,605][slot])
  if(late)assert.equal(hits-opening,192)
})

test('Winter separates shield-burst KOs from storm KOs and never double counts either on release',()=>{
  const {g,u,step,hidden,aim}=setup(2,6)
  const add=(x,hp)=>Object.assign(g.add(1,'minion',{x,y:50},4000,1,1),{hp,speed:0,lane:u.lane})
  const near=add(53,100),far=add(57,100),both=add(54,3000),guard=add(55,80)
  guard.invulnerable=2
  const guide=()=>iceGuide(g,hidden)
  const held=guide()
  assert.match(held.description,/3 minions · 2 KO/)
  assert.equal(held.wave.get(near).label,'Burst · KO')
  assert.equal(held.wave.get(far).label,'Storm · KO')
  assert.equal(held.wave.get(both).label,'Burst + Storm · −1420 HP')
  assert.equal(held.wave.has(guard),false)
  g.input.preview=null
  assert.ok(g.cast(u,2,aim))
  step(6)
  assert.equal(near.hp,0)
  assert.equal(far.hp,100)
  assert.equal(guide().wave.get(both).remaining,held.wave.get(both).remaining)
  step(15)
  assert.equal(far.hp,0)
  close(both.hp,held.wave.get(both).remaining)
  assert.equal(guard.hp,80)
  assert.equal(guide().wave.get(both).at,36/30)
})

test('Prison sets up frozen bonus damage on a later storm without changing the real freeze clock',()=>{
  const {g,u,aim,hidden,step}=setup(1,6)
  const m=Object.assign(g.add(1,'minion',{x:56,y:50},3000,1,1),{speed:0,lane:u.lane})
  const prison=iceGuide(g,hidden).wave.get(m)
  g.input.preview=null
  assert.ok(g.cast(u,1,aim))
  step(18)
  assert.equal(iceGuide(g,hidden).wave.get(m).remaining,prison.remaining)
  Object.assign(g.input,{shape:shape(u.hero,2),preview:aim})
  const storm=iceGuide(g,hidden).wave.get(m)
  assert.equal(storm.loss,470+340)
  assert.ok(!m.frozen)
  g.input.preview=null
  assert.ok(g.cast(u,2,aim))
  step(18)
  close(m.hp,prison.remaining)
  assert.ok(m.frozen>g.time)
  step(3)
  close(m.hp,storm.remaining)
})

function leapIce(n,slot,distance,leadAim=true,start=0,jump=4){
  const g=new Match(hero(152),{leadAim,groupAim:true},null,heroes,null,'Standard',null,hero(123))
  const [u,v]=g.heroes
  g.bot=g.defend=()=>{}
  g.time=start/tickRate
  Object.assign(u,{x:46,y:50,revealed:10})
  Object.assign(v,{x:51,y:50,hp:10000,max:10000,revealed:10})
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  assert.ok(g.cast(v,2,{x:Math.sign(jump),y:0,distance:Math.abs(jump)}))
  step(n)
  const aim={x:1,y:0,distance},spec=shape(u.hero,slot)
  Object.assign(g.input,{shape:spec,preview:aim,castTarget:v})
  const guide=(hidden=new Set())=>iceGuide(g,hidden)
  function release(){
    g.input.preview=g.input.castTarget=null
    assert.ok(requestSkill(g,slot,aim))
  }
  function marks(){
    const marked=[]
    areaHighlights(g,spec,areaLanding(u,spec,aim),new Set(),e=>marked.push(e))
    return marked
  }
  return {g,u,v,step,aim,guide,release,marks}
}

test('ice separates a windup hit, a missed takeoff and a freeze on the landing tick',()=>{
  for(const lead of [true,false])for(const [n,slot,d,hit,dodge] of [
    [8,0,5,true],[9,0,5,false,true],[8,1,5,false,true],[9,1,9,true],[9,1,5,false],[36,0,9,true]
  ]){
    const {g,u,v,step,guide,release,marks}=leapIce(n,slot,d,lead,17)
    const held=guide(),entry=held.contacts[0]
    assert.equal(!!entry,hit)
    assert.deepEqual(marks(),hit?[v]:[])
    assert.ok(!guide(new Set([v])).description.includes('Lu Bu'))
    if(dodge){
      assert.deepEqual(held.dodges,[v])
      assert.match(held.hint,/Lu Bu dodges$/)
    }
    if(slot&&hit){
      assert.equal(held.trails[0].p,v.halberd.to)
      assert.equal(entry.freeze,2.5)
      assert.match(held.hint,/Landing$/)
    }
    release()
    step(9)
    if(slot){
      g.player=v
      const due=hit?(n+17+36)/tickRate:undefined
      const warning=groundWarning(g)
      assert.equal(warning?.entering?warning.at:undefined,due)
      assert.equal(incomingHits(g,v)?.find(h=>h.u===u)?.at,due)
      g.player=u
      step(27)
    }
    close(v.max-v.hp,entry?.hpLoss??0)
    assert.equal(!!v.frozen,!!entry?.freeze)
  }
})

test('lead taps and bot casts only follow a landing that the ice spell can reach',()=>{
  const {g,u,v,guide,step}=leapIce(8,1,5)
  assert.equal(inPosition(u,v,5,1,u.range,g.time),false)
  assert.equal(combatAim(g,u,v,1,5),null)
  step(1)
  assert.equal(g.resolveCast(u,1,null).range,8.5)
  assert.equal(combatAim(g,u,v,1,5).distance,9)
  assert.equal(guide().contacts.length,0) // Manual placement stays at the launch point.
  g.settings.leadAim=false
  assert.equal(g.resolveCast(u,1,null).range,5)
})

test('Prison can punish a dive directly onto the caster without a heading',()=>{
  const {g,u,v,step}=leapIce(9,1,5,true,0,-5)
  assert.equal(g.resolveCast(u,1,null).range,0)
  assert.equal(combatAim(g,u,v,1,5).distance,0)
  assert.ok(g.cast(u,1,null))
  assert.equal(dist(u,u.iceCast.center),0)
  step(36)
  assert.ok(v.frozen>g.time)
})

test('Winter checks shield burst at release and waits for a real landing scan before spending a pulse',()=>{
  for(const [n,burst,frame,left] of [[0,true,45,9],[11,true,47,9],[12,false,45,10],[13,false,46,10]]){
    const {g,u,v,guide,release,step,marks}=leapIce(n,2,9)
    const entry=guide().contacts[0]
    assert.equal(entry.burst,burst)
    assert.equal(entry.left,left)
    assert.deepEqual(marks(),[v])
    close(entry.delay,(frame-n)/tickRate)
    release()
    step(6)
    const field=g.pulseFields[0]
    g.player=v
    const pulse=fieldWarning(g).pulses[0]
    assert.deepEqual([pulse.at,pulse.left],[frame/tickRate,left])
    step(frame-n-7)
    assert.equal(incomingHits(g,v).find(h=>h.source===field).at,frame/tickRate)
    assert.ok(!field.visits.has(v))
    g.player=u
    step(1)
    close(v.max-v.hp,entry.hpLoss)
    assert.ok(field.visits.has(v))
    assert.equal(guide().contacts[0].left,left-1)
  }
})
