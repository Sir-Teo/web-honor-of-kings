import {linearFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {attackContacts} from '../web/attack-contacts.js'
import {swingGuide} from '../web/swing-preview.js'
import {targetMarker} from '../web/target-rings.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {incomingHits,incomingFire} from '../web/team-aid.js'
import {piercingDanger,flashPiercing} from '../web/piercing-danger.js'
import {flashLanding} from '../web/common.js'
import {evadeProjectile} from '../web/bot-combat.js'
import {windsThreat,shroudThreat} from '../web/defensive-skills.js'
import {channelRisk} from '../web/recall-hud.js'
import {featherBox,volleyArrow} from '../web/garuda.js'
const hero=id=>heroes.find(h=>h.id===id),east={x:1,y:0},dt=1/30
function scene(d=8,side=0,swing=0,id=167,v=east,speed=0){
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(110))
  const [u,a]=g.heroes
  Object.assign(a,{x:50-v.x*d,y:50-v.y*d,revealed:30,baseSpeed:speed,nextShop:Infinity,attackAt:-.5,swing:(swing+2)%3})
  Object.assign(u,{x:50,y:50,hp:8000,max:8000,common:'flash',nextShop:Infinity})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  for(const t of g.defenses)if(t.team===u.team&&t.kind==='tower')t.hp=0
  const m=g.add(u.team,'minion',{x:a.x+v.x*3,y:a.y+v.y*3},5000,0,0)
  g.attack(a,m)
  u.x-=side*v.y;u.y+=side*v.x
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  return {g,u,a,m,step,warning:()=>piercingDanger(g,u),flash:v=>flashPiercing(g,flashLanding(u,v))}
}

test('Keen Feathers uses each hand offset, pierces a soldier and warns only after release',()=>{
  for(let swing=0;swing<3;swing++){
    const {g,u,m,step,warning}=scene(10,0,swing)
    const {side,width}=featherBox(swing)
    for(let n=0;n<6;n++){
      assert.ok(!warning())
      assert.ok(!incomingHits(g,u))
      assert.ok(!flashPiercing(g,u))
      step()
    }
    assert.ok(m.hp<5000)
    const {hits:[hit],exit}=warning(),seed=g.seed
    assert.equal(hit.at,15/30)
    assert.equal(hit.f.width,width)
    assert.equal(hit.f.origin.y,50-side)
    assert.ok(exit&&exit.y*side>0)
    assert.ok(!hit.f.p.seen.has(u))
    const before=incomingFire(g,u)
    assert.equal(before.last,hit.at)
    assert.equal(g.seed,seed)
    step(8)
    assert.equal(u.taken,0)
    assert.ok(!warning().exit)
    step()
    assert.ok(Math.abs(before.damage-u.taken)<1e-6)
    assert.ok(!warning()&&!incomingHits(g,u))
    assert.ok(hit.f.p.seen.has(u))
    assert.ok(!flashPiercing(g,u))
  }
})

test('each hand gives a walkable exit on its shorter side',()=>{
  for(let i=0;i<3;i++){
    const {g,u,warning,step}=scene(10,0,i)
    step(6)
    const {exit}=warning()
    u.stun=1
    assert.ok(!warning().exit)
    u.stun=0
    g.input.move=exit
    step(13)
    assert.equal(u.taken,0)
  }
})

test('the same magical basic hit bypasses spell block and physical immunity',()=>{
  for(const id of [167,174]){
    const {g,u,step,warning}=scene(8,0,0,id)
    step(6)
    assert.equal(incomingHits(g,u)[0].magic,true)
    assert.ok(!shroudThreat(g,u)&&!windsThreat(g,u))
    assert.ok(g.cast(u,id===167?0:1))
    const hit=warning().hits[0]
    assert.equal(hit.at,12/30)
    step(6)
    assert.ok(u.taken>0)
    assert.ok(id===167?u.shroud>g.time:u.immune>g.time)
  }
})

test('Flash tests the actual shifted strip and ignores unreleased and already spent feathers',()=>{
  for(const side of [0,4]){
    const {g,u,step,flash}=scene(8,side)
    const north={x:0,y:-1}
    step(5)
    assert.ok(!flash(north))
    step()
    assert.deepEqual(flash(north),{clear:!side,label:side?'In feather path':'Clears feather',at:12/30})
    assert.ok(g.useCommon(u,north))
    step(5)
    assert.equal(u.taken,0)
    step()
    assert.equal(u.taken>0,!!side)
    assert.ok(!flash(north))
  }
})

test('a visible projectile survives loss of the shooter without leaking the damage forecast',()=>{
  const {g,u,a,warning,step}=scene()
  step(6)
  a.hiddenUntil=2;a.revealed=0
  assert.ok(g.concealed(a,u.team))
  assert.ok(warning()&&!incomingHits(g,u))
  for(const [obj,key,value] of [[g.settings,'shotWarnings',false],[u,'recall',.3],[u,'untargetableUntil',1],
    [u,'invulnerable',1],[g,'replay',true],[u,'teleportGuards',1],[a,'retired',true]]){
    const saved=obj[key]
    obj[key]=value
    assert.equal(warning(),undefined,key)
    obj[key]=saved
  }
  g.practice.guard.add(u)
  assert.ok(!warning())
  g.practice.guard.delete(u)
  a.hp=0
  step(6)
  assert.ok(u.taken>0)
})

test('the bot observes a released feather before dodging and ignores unreleased attacks',()=>{
  const {g,u,step}=scene(11,.97,1)
  const {side,width}=featherBox(1)
  u.y=50-side+width-.14
  for(let i=0;i<11;i++){
    assert.ok(!evadeProjectile(g,u,dt),i)
    step()
  }
  assert.ok(evadeProjectile(g,u,dt))
  step()
  assert.ok(evadeProjectile(g,u,dt))
  step(8)
  assert.equal(u.taken,0)
})

function line(swing=0,v=east){
  const g=new Match(hero(110),{autoAttack:false},null,heroes,null,'Standard',null,hero(166))
  const [u,a]=g.heroes
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,attackAt:-.5,swing:(swing+2)%3})
  Object.assign(a,{x:50+4*v.x,y:50+4*v.y,revealed:10})
  const {side,width}=featherBox(swing)
  const add=(d,offset)=>g.add(a.team,'minion',{x:50+d*v.x+offset*v.y,y:50+d*v.y-offset*v.x},5000,0,0)
  const edge=add(11.5,side+width),outside=add(11.5,side+width+.001)
  const hidden=new Set()
  g.input.hover=a;g.input.attack=true
  const marker=()=>targetMarker(g,null,null,hidden)
  const guide=()=>swingGuide(g,marker(),p=>p)?.[0]
  return {g,u,a,edge,outside,hidden,guide,marker,add}
}

test('attacker strip, collateral rings and live damage agree at diagonal outer corners for all three hands',()=>{
  for(let swing=0;swing<3;swing++)for(let k=0;k<8;k++){
    const v={x:Math.cos(k*Math.PI/4),y:Math.sin(k*Math.PI/4)}
    const {g,u,a,edge,outside,guide,marker}=line(swing,v)
    const {width,side}=featherBox(swing)
    const strip=guide()
    assert.equal(strip.radius,width)
    assert.equal(strip.depth,5.75)
    assert.ok(Math.hypot(strip.point.x-50-5.75*v.x-side*v.y,strip.point.y-50-5.75*v.y+side*v.x)<1e-7)
    assert.deepEqual(marker().sweep.targets,[edge])
    const contacts=attackContacts(g,u,a,4,g.time,new Set())
    assert.deepEqual(contacts.map(e=>e.target),[a,edge])
    g.input.attack=false
    g.attack(u,a)
    for(let n=0;n<20;n++)g.tick(dt)
    assert.ok(edge.hp<5000)
    assert.equal(outside.hp,5000)
  }
})

test('the guide follows selection and hand reset, then keeps the committed direction through windup',()=>{
  const {g,u,a,marker,hidden,edge,guide}=line(1)
  hidden.add(edge)
  assert.deepEqual(marker().sweep.targets,[])
  hidden.clear()
  g.input.precision={target:a}
  a.x=57
  assert.ok(!guide())
  a.x=54
  assert.equal(guide().radius,1.1)
  // The preview chooses a hand at the next input tick, not this frame.
  Object.assign(u,{attackAt:-4.96,comboUntil:.04})
  assert.equal(guide().radius,1.1)
  Object.assign(u,{attackAt:-4.99,comboUntil:.01})
  assert.equal(guide().radius,1)
  Object.assign(u,{attackAt:-.5,comboUntil:4.5})
  g.input.precision=null
  g.attack(u,a)
  g.input.attack=false
  a.y+=3
  u.y+=.1
  assert.equal(guide().radius,1.1)
  assert.ok(Math.abs(guide().point.y-49.6)<1e-8)
  assert.ok(!marker().sweep.plan.primary)
  assert.ok(!marker().sweep.targets.includes(edge))
  edge.y+=.1
  assert.ok(marker().sweep.targets.includes(edge))
  for(let n=0;n<7;n++)g.tick(dt)
  assert.ok(!guide())
})

test('a late step into the rear of each moving box warns and hits once, including the exact rear corner',()=>{
  for(let swing=0;swing<3;swing++)for(const extra of [0,.001]){
    const {g,u,step,warning}=scene(10,4,swing)
    step(11)
    const p=g.feathers[0]
    assert.ok(p.x>44&&p.left>0)
    Object.assign(u,{x:p.x-4-extra,y:p.y-p.side+p.width})
    if(extra){
      assert.ok(!warning()&&!incomingHits(g,u))
      step(3)
      assert.equal(u.taken,0)
      continue
    }
    const hit=warning().hits[0]
    assert.equal(hit.at,12/30)
    assert.equal(incomingFire(g,u).last,hit.at)
    step()
    const damage=u.taken
    assert.ok(damage>0&&p.seen.has(u))
    u.x=p.x
    assert.ok(!warning()&&!incomingHits(g,u))
    step(5)
    assert.equal(u.taken,damage)
  }
})

test('the rear edge cannot extend behind the release point',()=>{
  const {g,u,step,warning}=scene(10,4)
  step(6)
  const p=g.feathers[0]
  assert.ok(p.x<44)
  Object.assign(u,{x:39.999,y:p.y-p.side})
  assert.ok(!warning())
  u.x=40
  assert.equal(warning().hits[0].at,7/30)
  step()
  assert.ok(u.taken>0)
})

test('Garuda’s active aim preview includes a late entrant behind the tip once, right up to the last sweep',()=>{
  const {g,u,a,marker,add}=line()
  g.attack(u,a)
  g.input.attack=false
  for(let n=0;n<15;n++)g.tick(dt)
  const p=g.feathers[0]
  assert.ok(p.left<4&&p.left>0)
  const rear=add(p.x-50-4,p.side)
  const outside=add(p.x-50-4.001,p.side)
  const {sweep}=marker()
  assert.equal(sweep.plan.lo,-4)
  assert.ok(sweep.targets.includes(rear)&&!sweep.targets.includes(outside))
  assert.equal(sweep.hits.find(h=>h.target===rear).at[0],16/30)
  g.tick(dt)
  assert.equal(rear.hp,5000-p.damage)
  assert.equal(outside.hp,5000)
  assert.ok(!marker().sweep?.targets.includes(rear))
})

test('walking into a released feather accounts for the hand offset and leaves Flash at its landing',()=>{
  const {g,u,step,warning,flash}=scene(8,1.5)
  step(6)
  assert.ok(!warning())
  g.input.move={x:0,y:-1}
  const {hits:[hit],exit}=warning()
  assert.ok(hit.entering&&!exit&&hit.route.y<u.y)
  assert.equal(hit.at,12/30)
  assert.equal(incomingHits(g,u)[0].at,hit.at)
  assert.equal(flash({x:0,y:1}).label,'Clears feather')
  assert.ok(!shroudThreat(g,u))
  g.input.move={x:0,y:1}
  assert.ok(!warning()&&!incomingHits(g,u))
  g.input.move={x:0,y:-1}
  step(5)
  assert.equal(u.taken,0)
  assert.equal(u.y,hit.route.y)
  step()
  assert.ok(u.taken>0)
})

function flying(y,swing=0,d=10){
  const match=scene(d,0,swing)
  const {g,u,step}=match
  step(6)
  Object.assign(u,{y,recall:g.time+6})
  linearFlight(u,g.time)
  return match
}

test('Nimbus crosses all three hand offsets before walking, even outside the ordinary dodge margin',()=>{
  for(const swing of [0,1,2]){
    const {g,u,step,warning,flash}=flying(45,swing)
    const at=swing===0?13:12
    const p=g.feathers[0]
    const state=()=>[g.time,g.seed,u.hp,u.x,u.y,{...u.nimbus.safe},p.x,p.y,p.left,...p.seen]
    const before=state()
    const {hits:[hit],exit}=warning()
    assert.ok(hit.entering&&!exit)
    assert.equal(hit.at,at/30)
    assert.equal(incomingHits(g,u)[0].at,hit.at)
    assert.equal(channelRisk(g)?.recall,hit.at)
    assert.equal(flash({x:0,y:-1}).label,'Clears feather')
    assert.deepEqual(state(),before)
    step(at-7)
    assert.ok(u.nimbus)
    assert.deepEqual([u.x,u.y],[hit.route.x,hit.route.y])
    assert.equal(warning().hits[0].entering,false)
    step()
    assert.ok(!u.nimbus&&u.taken>0&&p.seen.has(u))
    assert.ok(!warning()&&!incomingHits(g,u))
  }
})

test('leaving the feather strip on Nimbus clears the countdown but Flash can re-enter it',()=>{
  const {g,u,step,warning}=flying(50)
  assert.ok(!warning()&&!incomingHits(g,u)&&!channelRisk(g)?.recall)
  assert.equal(flashPiercing(g,{x:49,y:50}).label,'In feather path')
  step(12)
  assert.ok(u.nimbus&&!u.taken)
})

test('a shielded magical basic can break a ride through Shroud on the final landing tick',()=>{
  for(const mode of ['shield','invulnerable','returned']){
    const {g,u,step,warning}=flying(47)
    u.recall=g.time+(mode==='returned'?.09:.139)
    Object.assign(u,{shroud:10,immune:10,shield:5000,shieldUntil:10})
    if(mode==='invulnerable')u.invulnerable=g.time+.18
    const at=mode==='shield'?11/30:undefined
    assert.equal(warning()?.hits[0].at,at)
    assert.equal(channelRisk(g)?.recall,at)
    assert.equal(incomingHits(g,u)?.[0].at,at)
    step(5)
    assert.equal(u.shield<5000,mode==='shield')
    assert.equal(!!u.landedAt,mode!=='shield')
    assert.equal(u.taken,0)
    assert.equal(u.shroud,10)
  }
})

test('a Volley interruption can leave a grounded rider in the path of a piercing basic',()=>{
  const {g,u,a,step,warning}=flying(48,0,12)
  assert.ok(!warning())
  const arrow=volleyArrow(a,{x:44,y:50},east,g.time)
  arrow.damage=75
  arrow.strike=e=>g.hurt(a,e,arrow.damage,true)
  g.feathers.push(arrow)
  const expected=[10/30,14/30]
  assert.deepEqual(warning().hits.map(h=>h.at),expected)
  assert.deepEqual(incomingHits(g,u).map(h=>h.at).sort((a,b)=>a-b),expected)
  assert.equal(channelRisk(g)?.recall,expected[0])
  step(4)
  assert.ok(!u.nimbus&&u.taken>0)
  const first=u.taken
  assert.equal(warning().hits[0].at,expected[1])
  step(3)
  assert.equal(u.taken,first)
  step()
  assert.ok(u.taken>first)
})
