import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {shape,areaLanding,arrowsOfGold} from '../web/aim.js'
import {blastGuide,blastPreview} from '../web/blast-aim.js'
import {areaHighlights} from '../web/area-aim.js'
import {skillRing} from '../web/skill-indicators.js'
import {castAreas} from '../web/ground-aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {garudaActions} from '../web/assets/garuda-actions.js'
import {formationStart,formationEnd,formationScan} from '../web/garuda-motion.js'
import {skillDetails} from '../web/skill-details.js'
import {statusList} from '../web/status-list.js'
import {wingSpeed} from '../web/garuda.js'
import {dist} from '../web/kits.js'
import {tickRate} from '../web/match-clock.js'
import {travel} from '../web/nav.js'

const hero=id=>heroes.find(h=>h.id===id)
function aimAt(u,p){
  const distance=dist(u,p)
  return {x:(p.x-u.x)/distance,y:(p.y-u.y)/distance,distance}
}
function practice(form='pair',motion='still'){
  const g=new Match(hero(110),{leadAim:true,groupAim:true,portraits:true},null,heroes,null,'Standard',null,hero(166))
  assert.ok(placeTargets(g,form,motion))
  const [u,v,b]=g.heroes,i=g.input
  const guide=(hidden=new Set())=>blastGuide(g,hidden,blastPreview(g))
  function hold(aim=null){
    const r=g.resolveCast(u,0,aim)
    Object.assign(i,{preview:{...r.v,distance:r.range},shape:arrowsOfGold,castTarget:r.target})
    return guide()
  }
  function release(aim=null){
    i.preview=i.castTarget=null
    assert.ok(requestSkill(g,0,aim))
  }
  function step(n){while(n-->0)g.tick(1/tickRate)}
  return {g,u,v,b,i,guide,hold,release,step}
}

test('Arrows of Gold keeps the original placement, damage and slow through five hits',()=>{
  const {g,u,v,b,hold,release,guide,step}=practice()
  const held=hold()
  assert.equal(held.hint,'Arrows 0.8s · 15% slow')
  assert.deepEqual(skillDetails(u,0,0),['150 per pulse','15% slow','First hit at 0.8s','Up to 5 pulses at 0.5s intervals'])
  assert.equal(castAreas(g)[0].radius,garudaActions.gold.radius/1000)
  const frames=[24,32,39,47,54,62,69,77,84,92]
  assert.deepEqual(held.plan.field.times,frames.map(n=>n/tickRate))
  release()
  assert.deepEqual(g.pulseFields[0].times,held.plan.field.times)
  u.ranks[0]++
  u.magic+=100
  u.x+=.4
  for(let n=0;n<84;n++){
    const current=guide(),left=frames.filter((frame,i)=>!(i%2)&&frame>n)
    assert.ok(dist(held.plan.center,current.plan.center)<1e-8)
    assert.equal(current.plan.drawing,n<9)
    for(const target of [v,b]){
      const mark=current.contacts.get(target)
      assert.equal(mark.at,left[0]/tickRate)
      assert.equal(mark.left,left.length)
      assert.equal(mark.label,'Pulse · −150 HP')
      assert.equal(mark.slow,.15)
    }
    step(1)
    if(n+1===left[0])for(const target of [v,b]){
      assert.equal(target.hp,current.contacts.get(target).remaining)
      assert.equal(target.featherRate,.15)
    }
  }
  assert.ok(!guide())
  const hp=b.hp
  step(8)
  assert.equal(b.hp,hp)
  assert.ok(!guide())
})

test('one late entrant gets a separate clock, including a final scan after the first hero finishes',()=>{
  const {u,v,b,hold,release,guide,step}=practice()
  const aim=aimAt(u,{x:52,y:48})
  b.untargetableUntil=.81
  const shown=hold(aim)
  assert.equal(shown.contacts.get(v).at,.8)
  assert.equal(shown.contacts.get(b).at,32/30)
  assert.equal(shown.contacts.get(b).label,'1.1s · −150 HP')
  release(aim)
  for(let n=0;n<92;n++){
    const current=guide()
    for(const [target,start] of [[v,24],[b,32]]){
      const frame=[0,1,2,3,4].map(i=>start+15*i).find(f=>f>n)
      const mark=current.contacts.get(target)
      if(!frame)assert.ok(!mark)
      else assert.equal(mark.at,frame/30)
    }
    step(1)
    for(const mark of current.contacts.values())
      if(mark.at===(n+1)/30)assert.equal(mark.target.hp,mark.remaining)
  }
  assert.ok(!guide())
})

test('immunity and Shroud consume a visit, shields can still allow slow and physical immunity does not block magic',()=>{
  for(const [state,label,slow] of [
    [{invulnerable:.81},'Immune',0],[{shroud:2},'Shroud',0],
    [{shield:200,shieldUntil:2},'Shielded',.15],
    [{indomitable:2},'−150 HP',0],[{immune:1},'−150 HP',.15],
    [{hp:1450,magicItems:new Set([1227])},'−150 HP',.15]
  ]){
    const {u,v,hold,release,guide,step}=practice('solo')
    Object.assign(v,state)
    const aim=aimAt(u,v),hit=hold(aim).contacts.get(v)
    assert.equal(hit.label,'Pulse · '+label)
    assert.equal(hit.slow,slow)
    release(aim)
    step(24)
    assert.equal(v.hp,hit.remaining)
    assert.equal(v.featherRate||0,slow)
    const next=guide().contacts.get(v)
    assert.equal(next.at,39/30)
    step(15)
    assert.equal(v.hp,next.remaining)
  }
})

test('an older formation spends shields first, including on an equal tick',()=>{
  for(const [wait,loss,total] of [[9,100,100],[15,150,250],[18,150,250]]){
    const {g,u,v,hold,release,guide,step}=practice('solo')
    const aim=aimAt(u,v)
    assert.ok(g.cast(u,0,aim))
    step(wait)
    u.cd[0]=0
    Object.assign(v,{shield:200,shieldUntil:5})
    const hit=hold(aim).contacts.get(v)
    assert.equal(hit.label,'Pulse · −'+loss+' HP')
    assert.equal(hit.remaining,v.hp-total)
    assert.equal(v.shield,200)
    release(aim)
    step(23)
    assert.equal(guide().contacts.get(v).label,hit.label)
    step(1)
    assert.equal(v.hp,hit.remaining)
  }
})

test('steering during a queued silence shifts the field, while hidden targets and expired casts get no labels',()=>{
  const {g,u,v,i,hold,guide,release,step}=practice()
  u.silence=.27
  i.move={x:1,y:0}
  const aim=aimAt(u,v),{plan}=hold(aim)
  assert.ok(plan.origin.x>u.x)
  assert.equal(plan.at,33/tickRate)
  release(aim)
  for(let n=0;n<9;n++){
    assert.ok(i.bufferedSkill)
    assert.ok(dist(skillRing(g).origin,plan.origin)<1e-8)
    assert.ok(dist(castAreas(g)[0].point,plan.center)<1e-8)
    assert.ok(!guide(new Set([v])).contacts.has(v))
    step(1)
  }
  assert.ok(dist(g.pulseFields[0],plan.center)<1e-8)
  assert.equal(guide().contacts.get(v).at,plan.at)
  g.replay=true
  assert.ok(!guide())
  g.replay=false
  u.life++
  assert.ok(!guide())
})

if(process.env.GOLD_SWEEP)test('Gold highlights, damage and next contact over open ground and bank slides',()=>{
  const mage=hero(110)
  const spec=shape(mage,0)
  const stats={cases:0,hits:0,late:0,missed:0,falseHits:0,wrongPoint:0}
  for(const [x,y] of [[52,48],[55,50]])for(const speed of [3.85,5.7,7.1])for(let j=0;j<24;j++)for(const offset of [-5.2,-3.2,-1,3.05,3.45]){
    const g=new Match(mage,{groupAim:true,leadAim:true,target:'absolute'})
    g.time=30
    g.wave=Infinity
    g.bot=g.defend=()=>{}
    const u=Object.assign(g.player,{x:48,y:52,ranks:[1,2,1],mana:500})
    const a=g.heroes[5]
    const theta=j*Math.PI/12,dx=Math.cos(theta),dy=Math.sin(theta)
    Object.assign(a,{x,y,hp:5000,max:5000,exposed:60})
    a.observed={life:a.life,at:g.time,x,y,speed,dx,dy}
    const q={x:x+(formationStart*speed-offset)*dx,y:y+(formationStart*speed-offset)*dy}
    const aim=aimAt(u,q)
    const center=areaLanding(u,spec,aim)
    let marked=false,pred
    areaHighlights(g,spec,center,new Set(),v=>{if(v===a)marked=true},(v,p)=>{if(v===a)pred=p})
    const r=g.resolveCast(u,0,aim)
    Object.assign(g.input,{preview:{...r.v,distance:r.range},shape:spec,castTarget:a})
    const label=blastGuide(g,new Set(),blastPreview(g)).contacts.get(a)
    g.input.preview=g.input.castTarget=null
    assert.ok(g.cast(u,0,aim))
    let hit=0
    for(let n=1;n<=Math.ceil((formationEnd-formationScan)*tickRate);n++){
      g.tick(1/tickRate)
      if(a.hp<5000){hit=n;break}
      travel(a,{x:dx,y:dy},speed/tickRate)
    }
    assert.equal(!!label,!!hit)
    stats.cases++
    if(hit){
      assert.equal(a.hp,label.remaining)
      assert.equal(a.featherRate,label.slow)
      assert.ok(dist(a,label.point)<1e-7)
      assert.ok(Math.abs(label.at-30-hit/tickRate)<1e-8)
      stats.hits++
      if(hit>24)stats.late++
      if(!marked)stats.missed++
      else if(!pred||dist(pred,a)>1e-7)stats.wrongPoint++
    }else if(marked)stats.falseHits++
  }
  assert.deepEqual(stats,{cases:720,hits:571,late:146,missed:0,falseHits:0,wrongPoint:0})
})

test('wave labels show the next eligible pulse for each soldier and follow the field after release',()=>{
  const {g,u,hold,guide,release,step}=practice('solo')
  const {center}=hold().plan
  const add=hp=>Object.assign(g.add(1,'minion',center,2000,1,1),{hp,speed:0,lane:u.lane})
  const low=add(30),late=add(90),high=add(900),guard=add(50)
  late.untargetableUntil=.81
  guard.invulnerable=.81
  const shown=guide()
  assert.match(shown.description,/3 minions · 2 KO/)
  assert.equal(shown.contacts.get(low).label,'Pulse · KO')
  assert.equal(shown.contacts.get(late).at,32/30)
  assert.equal(shown.contacts.has(guard),false)
  assert.equal(guide(new Set([low])).contacts.has(low),false)
  release()
  u.ranks[0]++
  step(24)
  assert.equal(low.hp,0)
  assert.equal(high.hp,shown.contacts.get(high).remaining)
  assert.equal(late.hp,90)
  assert.equal(guard.hp,50)
  const next=guide()
  assert.equal(next.contacts.get(late).at,32/30)
  assert.equal(next.contacts.get(high).at,39/30)
  assert.equal(next.contacts.get(guard).remaining,0)
  step(8)
  assert.equal(late.hp,0)
  step(7)
  assert.equal(guard.hp,0)
  assert.equal(high.hp,next.contacts.get(high).remaining)
})

function blessing(){
  const scene=practice('line')
  const {u,v,b,i,guide,g}=scene
  Object.assign(u,{x:49.5,y:50})
  Object.assign(v,{x:53.5,y:50,revealed:5})
  Object.assign(b,{x:53.501,y:50,revealed:5})
  Object.assign(i,{preview:u.face,shape:shape(u.hero,1),castTarget:v})
  function cast(){
    i.preview=i.castTarget=null
    assert.ok(requestSkill(g,1))
  }
  return {...scene,guide,cast}
}

test('Blessing keeps its shield through speed expiry, replaces it on recast and ends at break',()=>{
  const {g,u,v,step,cast}=blessing()
  u.ranks[1]=3
  u.magic=200
  const buff=()=>statusList(g).find(b=>b.key==='wingSpeed')
  cast()
  assert.deepEqual(buff().label,['470 shield','Speed 3.0s'])
  assert.equal(wingSpeed(u,g.time),205)
  step(90)
  assert.equal(wingSpeed(u,g.time),25)
  assert.deepEqual(buff().label,['470 shield'])
  assert.equal(buff().end,undefined)
  const hp=u.hp
  g.hurt(v,u,130,false,true)
  assert.equal(u.hp,hp)
  assert.equal(u.shield,340)
  u.cd[1]=0
  u.magic=0
  cast()
  assert.equal(u.shield,360)
  g.hurt(v,u,370,false,true)
  assert.equal(u.hp,hp-10)
  assert.deepEqual(buff().label,['Speed 3.0s'])
  step(90)
  assert.equal(buff(),undefined)
})

test('Blessing hits immediately at the APK radius and replaces the old shield once',()=>{
  for(const [rank,magic] of [[1,0],[2,38],[6,735]]){
    const {g,u,v,b,guide,cast,step}=blessing()
    u.ranks[1]=rank
    Object.assign(u,{magic,shield:125,shieldUntil:5})
    const {plan,contacts,description,shieldLabel}=guide()
    assert.equal(skillRing(g).radius,garudaActions.blessing.radius/1000)
    assert.equal(skillRing(g).kind,'filled')
    assert.equal(castAreas(g),undefined)
    assert.equal(plan.at,g.time)
    assert.equal(contacts.size,1)
    assert.equal(contacts.has(b),false)
    assert.ok(description.includes('Arthur · '+contacts.get(v).label))
    assert.equal(contacts.get(v).slow,0)
    assert.equal(u.shield,125)
    const hp=b.hp
    cast()
    assert.equal(guide(),undefined)
    assert.equal(v.hp,contacts.get(v).remaining)
    assert.equal(u.shield,plan.shield)
    assert.equal(shieldLabel,Math.round(u.shield)+' shield')
    assert.equal(u.shieldUntil,Infinity)
    assert.equal(u.wingSpeed,3)
    assert.equal(u.busy,garudaActions.blessing.active/1000)
    b.x=52
    step(16)
    assert.equal(b.hp,hp)
  }
})

test('Blessing distinguishes shield, Shroud, magic damage, immunity, guard and KO',()=>{
  for(const [state,label] of [
    [{shield:950,shieldUntil:1},'Shielded'],[{shroud:1},'Shroud'],[{invulnerable:1},'Immune'],
    [{immune:1},'−200 HP'],[{hp:45},'KO'],[{},'Guarded']
  ]){
    const {g,u,v,guide,cast}=blessing()
    u.ranks[1]=1
    u.magic=0
    Object.assign(v,state)
    if(label==='Guarded')g.practice.guard.add(v)
    const hit=guide().contacts.get(v)
    assert.equal(hit.label,label)
    if(state.shroud)assert.equal(v.shroud,state.shroud)
    cast()
    assert.equal(v.hp,hit.remaining)
  }
})

test('Blessing keeps its shield cue without revealing hidden or untargetable enemies',()=>{
  const {g,u,v,guide,i}=blessing()
  const hidden=guide(new Set([v]))
  assert.equal(hidden.contacts.size,0)
  assert.doesNotMatch(hidden.description,/Arthur/)
  assert.ok(hidden.shieldLabel)
  v.untargetableUntil=.5
  assert.equal(guide().contacts.size,0)
  for(const [o,key,value] of [[i,'cancel',true],[i,'castError','Out of range'],[g,'botPlayer',true],
    [g,'replay',true],[g,'winner',0],[u,'hp',0],[u.ranks,1,0],[u.cd,1,4],[u,'mana',0],[u,'stun',.8]]){
    const old=o[key]
    o[key]=value
    assert.equal(guide(),undefined,key)
    o[key]=old
  }
})

test('A moving queued Blessing keeps the predicted center through release, unless the reservation expires',()=>{
  const {u,g,v,i,step,guide,cast}=blessing()
  v.x+=.6
  u.silence=.3
  i.move={x:1,y:0}
  const {plan,contacts}=guide()
  assert.ok(plan.origin.x>u.x+.6)
  assert.ok(contacts.has(v))
  cast()
  const q=i.bufferedSkill
  assert.ok(q)
  q.until=.2
  assert.equal(guide(),undefined)
  q.until=.5
  for(let n=0;n<9;n++){
    assert.ok(dist(skillRing(g).origin,plan.origin)<1e-8)
    assert.equal(guide().contacts.get(v).label,contacts.get(v).label)
    // The release precedes the last walking step, which already
    // benefits from the movement speed granted by Blessing.
    if(n===8)assert.ok(dist(u,plan.origin)<1e-8)
    step(1)
  }
  assert.equal(v.hp,contacts.get(v).remaining)
  assert.equal(i.bufferedSkill,null)
  assert.equal(guide(),undefined)
})

test('A queued Blessing follows the last visible stride until the tick before casting',()=>{
  const {g,u,v,guide,cast,step}=blessing()
  v.x+=1
  g.practice.ai=true
  g.bot=(e,dt)=>{if(e===v)g.walk(e,{x:-1,y:0},dt)}
  step(4)
  u.silence=g.time+.3
  g.settings.leadAim=false
  assert.equal(guide().contacts.has(v),false)
  g.settings.leadAim=true
  const held=guide()
  assert.ok(held.trails.some(t=>t.target===v&&t.inside))
  const hit=held.contacts.get(v)
  cast()
  step(8)
  assert.ok(dist(v,hit.point)<1e-8)
  step(1)
  assert.equal(v.hp,hit.remaining)
})

test('Blessing projects minion finishes and lets an earlier Gold scan spend shields or kill first',()=>{
  for(const queued of [false,true]){
    const {g,u,v,guide,step,cast}=blessing()
    const add=hp=>Object.assign(g.add(1,'minion',v,1500,1,1),{hp,speed:0,lane:u.lane})
    const low=add(30),mid=add(200),high=add(1200)
    if(queued){
      assert.ok(g.cast(u,0,aimAt(u,v)))
      step(15)
      u.silence=.8
    }
    Object.assign(v,{shield:180,shieldUntil:3})
    const held=guide(),hit=held.contacts.get(v)
    assert.equal(held.contacts.has(low),!queued)
    assert.equal(held.contacts.get(mid).remaining,0)
    assert.equal(guide(new Set([high])).contacts.has(high),false)
    assert.equal(low.hp,30)
    assert.equal(v.shield,180)
    cast()
    if(queued)step(9)
    assert.equal(v.hp,hit.remaining)
    assert.equal(low.hp,0)
    assert.equal(mid.hp,0)
    assert.equal(high.hp,held.contacts.get(high).remaining)
  }
})

test('Blessing projects visible monsters and ignores a pack returning to camp',()=>{
  const {g,u,cast,guide}=blessing()
  const monster=g.camps[0]
  Object.assign(monster,{hp:monster.max,x:u.x+2,y:u.y,returning:true})
  assert.ok(!guide().contacts.has(monster))
  monster.returning=false
  assert.ok(!guide(new Set([monster])).contacts.has(monster))
  const hit=guide().contacts.get(monster)
  assert.ok(hit.remaining>0&&hit.remaining<monster.hp)
  cast()
  assert.equal(monster.hp,hit.remaining)
})

test('Arrows of Gold taps lead a committed leap and land on the first eligible formation scan',()=>{
  for(const [frame,contact,left] of [[0,47,4],[6,45,4],[13,45,5],[21,45,5]]){
    const g=new Match(hero(110),{leadAim:true,groupAim:true},null,heroes,null,'Standard',null,hero(123))
    const [u,v]=g.heroes
    g.bot=g.defend=()=>{}
    const step=n=>{while(n-->0)g.tick(1/tickRate)}
    Object.assign(u,{x:46,y:50})
    Object.assign(v,{x:51,y:50,hp:10000,max:10000})
    assert.ok(g.cast(v,2,{x:1,y:0,distance:4}))
    step(frame)
    const read=()=>blastGuide(g,new Set(),blastPreview(g))
    Object.assign(g.input,{preview:{x:1,y:0,distance:5},shape:arrowsOfGold,castTarget:v})
    assert.ok(!read().contacts.has(v))
    if(frame<18)assert.equal(g.resolveCast(u,0,null).range,9)
    g.input.preview.distance=9
    const guide=read(),hit=guide.contacts.get(v)
    assert.match(guide.hint,/Landing/)
    assert.equal(hit.at,contact/tickRate)
    assert.equal(hit.left,left)
    assert.ok(g.cast(u,0,g.input.preview))
    step(contact-frame-1)
    assert.equal(v.hp,v.max)
    step(1)
    assert.equal(v.hp,hit.remaining)
  }
})
