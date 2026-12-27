import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {flashLanding} from '../web/common.js'
import {groundWarning,spellLanding,flashZones} from '../web/ground-danger.js'
import {fieldWarning,evadeField} from '../web/field-danger.js'
import {evadeSpell} from '../web/bot-combat.js'
import {evadeBeam} from '../web/bot-beam.js'
import {incomingHits} from '../web/team-aid.js'
import {inSight} from '../web/vision.js'
import {sunBox,rocketBox} from '../web/projectiles.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},west={x:-1,y:0},dt=1/30
function scene(id=152,slot=1){
  const g=new Match(hero(166),{auto:false},null,heroes,null,'Standard',null,hero(id))
  const [u,a]=g.heroes
  const distance=id===117?2.5:6
  Object.assign(a,{x:50-distance,y:50,revealed:30})
  Object.assign(u,{x:50,y:50})
  g.bot=g.defend=()=>{}
  assert.ok(g.cast(a,slot,{...east,distance}))
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  const aim=v=>spellLanding(g,flashLanding(u,v))
  return {g,u,a,step,aim}
}

for(const [id,slot,tick,name] of [
  [152,1,36,'Prison'],[106,1,17,'Breeze'],[117,1,22,'Slam'],[169,1,23,'Afterglow'],
  [112,0,18,'Grenade'],[112,2,22,'Air Support'],[123,2,45,'Lu Bu’s landing'],
  [537,1,15,'Judgment'],[118,2,167,'Time Lapse'],[110,0,24,'Arrows of Gold'],[152,2,21,'Winter']
]){
  test(name+' agrees with the next tick after Flash in both directions',()=>{
    for(const clear of [true,false]){
      const {g,u,step,aim}=scene(id,slot)
      step(tick-1)
      const [{zone,at}]=flashZones(g,u)
      assert.equal(at,tick/30)
      u.x=zone.x+(clear?1.45:id===123?-6:-4)
      const {taken,x,commonReady}=u,seed=g.seed
      const expected=clear?'Clears '+name:id===169?'Afterglow · Center · 0.03s':id===112||id===106||id===110||id===123||id===537||name==='Prison'?'In '+name+' · 0.03s':zone.inner?name+' · Center':'In '+name
      assert.deepEqual(aim(east),{clear,label:expected})
      assert.equal(g.seed,seed)
      assert.equal(u.x,x)
      assert.equal(u.commonReady,commonReady)
      assert.ok(g.useCommon(u,east))
      step()
      assert.equal(u.taken>taken||u.stun>g.time,!clear)
    }
  })
}

test('the outer ring of the hammer still deals a hit and does less damage than center',()=>{
  const {u,g,step,aim}=scene(117)
  assert.deepEqual(aim(west),{clear:false,partial:true,label:'Slam · Outer hit'})
  assert.ok(g.useCommon(u,west))
  step(22)
  const center=scene(117)
  center.step(22)
  assert.ok(u.taken>0)
  assert.equal(u.taken*1.5,center.u.taken)
})

test('the earliest overlapping landing threat replaces a clear label even if the caster is hidden',()=>{
  const {g,u,a,step,aim}=scene()
  step(9)
  a.revealed=0
  a.hiddenUntil=10
  assert.ok(g.concealed(a,u.team))
  const p=flashLanding(u,east)
  g.warn(u,p,2,.15,'air')
  assert.equal(aim(east).label,'Clears Prison')
  g.warn(a,p,2,.4,'grenade')
  g.warn(a,p,1,.2,'breeze')
  assert.deepEqual(aim(east),{clear:false,label:'In Breeze +1'})
  assert.ok(flashZones(g,u).every(({zone})=>zone.seen.size===0))
  assert.equal(aim(west).label,'Clears Prison')
  u.invulnerable=1
  assert.equal(aim(east).label,'Clears Prison')
  u.invulnerable=0
  g.settings.shotWarnings=false
  assert.equal(aim(east),undefined)
  g.settings.shotWarnings=true
  g.replay=true
  assert.equal(aim(east),undefined)
  g.replay=false
  g.practice.guard.add(u)
  assert.equal(aim(east),undefined)
  g.practice.guard.delete(u)
  u.teleportGuards=1
  assert.equal(aim(east),undefined)
})

test('Flash breaks Recall, restoring both delayed and repeated landing threats',()=>{
  for(const [slot,start,check] of [[1,9,groundWarning],[2,6,fieldWarning]]){
    const {g,u,step,aim}=scene(152,slot)
    step(start)
    u.x-=4
    u.recall=g.time+.1
    assert.ok(!check(g))
    assert.equal(aim(east).clear,false)
    assert.ok(u.recall)
    assert.ok(g.useCommon(u,east))
    assert.ok(!u.recall)
    step(slot===1?27:15)
    assert.ok(u.taken>0)
  }
})

test('a late entrant can still Flash into Breeze until the final scan, once per target',()=>{
  for(const frame of [17,21,22]){
    const {g,u,step,aim}=scene(106)
    u.x-=4
    step(frame)
    assert.equal(aim(east)?.label,frame<22?'In Breeze · 0.03s':undefined)
    assert.ok(g.useCommon(u,east))
    step()
    assert.equal(u.taken>0,frame<22)
    assert.ok(!groundWarning(g))
    assert.ok(!incomingHits(g,u)?.length)
    assert.ok(!aim(west))
  }
})

test('the last field contact depends on the actual hero’s scan history',()=>{
  for(const entrant of [true,false]){
    const {u,g,aim,step}=scene(110,0)
    step(8)
    assert.ok(!aim(east))
    if(entrant)u.x-=4
    step(76)
    assert.equal(aim(east)?.label,entrant?'In Arrows of Gold · 0.3s':undefined)
    const before=u.taken
    assert.ok(g.useCommon(u,east))
    step(8)
    assert.equal(u.taken>before,entrant)
  }
})

test('retreat Flash avoids visible arrows and rockets unless an ally intercepts safely',()=>{
  for(const id of [169,112])for(const mode of ['visible','screened','unseen']){
    const g=new Match(hero(id),{autoAttack:false,shotWarnings:false})
    const [a,p,,,,u,ally]=g.heroes,act=g.bot.bind(g)
    g.time=90
    g.wave=Infinity
    g.defend=g.bot=()=>{}
    Object.assign(a,{x:54,y:25,ranks:[1,1,1]})
    Object.assign(p,{x:48,y:50,range:4,revealed:100})
    Object.assign(u,{x:50,y:50,common:'flash',hp:u.max*.2,lastFight:90})
    assert.ok(g.cast(a,id===169?2:1,{x:0,y:1}))
    a.hiddenUntil=100
    const shot=(id===169?g.sunArrows:g.rockets)[0]
    for(let i=0;i<30&&shot.y<33;i++)g.tick(dt)
    if(mode==='screened')Object.assign(ally,{x:54,y:44})
    if(mode!=='unseen')g.scout(u,shot,2,1)
    assert.ok(g.concealed(a,u.team))
    assert.equal(inSight(g,shot,u.team,u),mode!=='unseen')
    act(u,dt)
    assert.ok(u.commonReady>g.time)
    assert.equal(Math.abs(u.x-shot.x)>(id===169?sunBox:rocketBox).radius,mode==='visible')
    // Hold the landing for the whole flight to isolate the Flash decision.
    for(let i=0;i<36;i++)g.tick(dt)
    assert.equal(u.taken>0,mode==='unseen',id+' '+mode)
    assert.equal(ally.taken>0,mode==='screened')
  }
})

test('retreat Flash changes course for a visible Oak Bolt even with player warnings off',()=>{
  let ordinary
  for(const mode of ['quiet','unseen','visible']){
    const g=new Match(hero(174),{autoAttack:false,shotWarnings:false})
    const [a,p,,,,u]=g.heroes,act=g.bot.bind(g)
    g.time=90
    g.wave=Infinity
    g.defend=g.bot=()=>{}
    Object.assign(a,{x:52,y:34})
    Object.assign(p,{x:46,y:50,range:4,revealed:100})
    Object.assign(u,{x:48,y:50,common:'flash',hp:u.max*.2,lastFight:90})
    if(mode!=='quiet')assert.ok(g.cast(a,0,{x:0,y:1}))
    for(let i=0;i<22;i++)g.tick(dt)
    const shot=g.oakBolts[0]
    if(mode==='visible')g.scout(u,shot,.5,1)
    assert.ok(g.concealed(a,u.team))
    if(shot)assert.equal(inSight(g,shot,u.team,u),mode==='visible')
    act(u,dt)
    assert.ok(u.commonReady>g.time)
    if(mode==='quiet')ordinary={x:u.x,y:u.y}
    assert.equal(dist(u,ordinary)>0,mode==='visible')
    for(let i=0;i<18;i++)g.tick(dt)
    assert.equal(u.taken>0,mode==='unseen')
  }
})

test('a wounded bot saves Flash when it can step clear before the next beam pulse',()=>{
  for(const edge of [false,true]){
    const g=new Match(hero(142),{autoAttack:false},null,heroes,null,'Standard',null,hero(166))
    const [a,u]=g.heroes
    g.practice.ai=true
    g.bot=(h,dt)=>evadeBeam(g,h,dt)
    Object.assign(a,{x:42,y:50})
    Object.assign(u,{x:50,y:edge?50.95:50,hp:u.max*.37})
    assert.ok(g.cast(a,2,east))
    for(let i=0;i<13;i++)g.tick(dt)
    const first=u.taken
    assert.ok(first>0&&!u.commonReady)
    // The bot reacts on tick 14. The second pulse resolves on tick 17.
    for(let i=0;i<4;i++)g.tick(dt)
    assert.equal(u.commonReady>0,!edge)
    assert.equal(u.taken,first)
  }
})

test('a wounded bot walks out from the center before Flash can clear the hammer',()=>{
  const {g,u,step}=scene(117)
  const zone=g.warnings[0]
  assert.equal(dist(flashLanding(u,east),zone),zone.radius)
  u.hp=u.max*.17
  u.speed=2
  for(let i=0;i<22;i++){
    evadeSpell(g,u,dt)
    if(i<17)assert.equal(u.commonReady,0)
    if(i===16)assert.ok(dist(u,zone)>.3&&dist(u,zone)<zone.inner)
    step()
  }
  assert.ok(dist(u,zone)>zone.radius)
  assert.ok(u.commonReady>g.time&&u.retreat)
  assert.equal(u.taken,0)
})

test('bots can Flash a lethal slam above the low health threshold without reading hidden damage',()=>{
  for(const mode of ['lethal','shield','expiring','outer','hidden','blocked']){
    const g=new Match(hero(117),{autoAttack:false},null,heroes,null,'Standard',null,hero(166))
    g.practice.ai=true
    const [a,u]=g.heroes
    Object.assign(a,{x:47.5,y:50,ranks:[6,6,3],bonus:{attack:mode==='outer'?120:350},revealed:30})
    Object.assign(u,{x:50,y:50,speed:4,hp:u.max*.4,cd:[30,30,30]})
    assert.ok(g.cast(a,1,{...east,distance:2.5}))
    if(mode==='shield'||mode==='expiring')Object.assign(u,{shield:1700,shieldUntil:mode==='shield'?1:.7})
    if(mode==='hidden')Object.assign(a,{revealed:0,hiddenUntil:3})
    if(mode==='blocked')g.warn(a,u,10,.9,'grenade')
    for(let i=1;i<22;i++){
      g.tick(dt)
      if(i<17)assert.equal(u.commonReady,0)
    }
    const dodge=mode==='lethal'||mode==='expiring'
    assert.equal(u.commonReady>0,dodge,mode)
    g.tick(dt)
    assert.equal(u.taken===0,dodge,mode)
    assert.equal(u.hp>0,dodge||mode==='shield'||mode==='outer',mode)
  }
})

test('a low health bot dodges an imminent pulse, saving Flash if one step suffices',()=>{
  for(const nearEdge of [true,false]){
    const {g,u,step}=scene(110,0)
    u.hp=u.max*.17
    step(9)
    for(let i=9;i<24;i++){
      if(i===19&&nearEdge)u.x=52.9
      evadeField(g,u,dt)
      step()
    }
    assert.equal(u.commonReady>g.time,!nearEdge)
    assert.equal(u.taken,0)
  }
})

test('reaction, immunity, shields, walls of danger and walking reach constrain emergency Flash',()=>{
  for(const reason of ['late','shroud','immune','shield','blocked','walk','freeze']){
    const {g,u,a,step}=scene()
    u.speed=2
    u.hp=u.max*.3
    step(9)
    if(reason!=='late')evadeSpell(g,u,dt)
    step(22)
    if(reason==='shroud')u.shroud=2
    if(reason==='immune')u.indomitable=2
    if(reason==='shield'){u.shield=u.max*.2;u.shieldUntil=2}
    if(reason==='blocked')g.warn(a,u,6,.5,'air')
    if(reason==='walk')u.x=52.4
    const origin={x:u.x,y:u.y}
    evadeSpell(g,u,dt)
    assert.equal(u.commonReady>g.time,reason==='freeze',reason)
    if(reason==='walk')assert.ok(dist(u,origin)>0&&dist(u,origin)<.2)
    if(reason==='freeze'){
      step(5)
      assert.ok(u.retreat&&u.taken===0)
    }
  }
})

test('Practice AI can escape visible attacks from a hidden caster on every difficulty',()=>{
  for(const level of ['Easy','Standard','Hard']){
    for(const [id,slot,deadline,blink] of [
      [117,1,22,true],[106,1,17,true],[152,1,36,false],[110,0,24,false],[169,1,23,false]
    ]){
      const g=new Match(hero(id),{auto:false},null,heroes,null,level,null,hero(166))
      g.practice.ai=true
      const [a,u]=g.heroes,distance=id===117?2.5:6
      Object.assign(a,{x:50-distance,y:50})
      Object.assign(u,{x:50,y:50,speed:2,hp:u.max*.17})
      assert.ok(g.cast(a,slot,{...east,distance}))
      // Prevent a normal retreat from a visible attacker triggering Flash.
      Object.assign(a,{hiddenUntil:30,revealed:0})
      let cast
      for(let n=1;n<=deadline;n++){
        g.tick(dt)
        assert.ok(g.concealed(a,u.team))
        if(u.commonReady>0)cast??=n
      }
      const message=level+' '+a.hero.name
      assert.equal(u.taken,0,message)
      assert.equal(!!cast,blink,message)
      if(blink)assert.ok(cast>=deadline-5&&cast<deadline,message)
    }
  }
})

for(const [id,slot,start,name] of [[152,2,6,'Winter'],[110,0,9,'Arrows of Gold']]){
  test(name+' checks the current Recall before claiming an escape and times a new landing',()=>{
    const {u,g,aim,step}=scene(id,slot)
    step(start)
    const [f]=g.pulseFields
    u.x=f.x+f.radius-1
    u.recall=g.time+.1
    assert.equal(aim(east),undefined)
    assert.equal(aim(west).label,'In '+name+' · 0.5s')
    u.recall=f.times[0]
    assert.equal(aim(east).label,'Clears '+name)
    u.shroud=u.recall+.1
    assert.equal(aim(east),undefined)
    u.x=f.x+f.radius+1
    assert.equal(aim(west).label,'In '+name+' · 0.5s')
    assert.ok(!f.visits.has(u))
  })
}
