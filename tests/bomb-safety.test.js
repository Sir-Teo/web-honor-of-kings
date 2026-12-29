import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {rideNimbus} from '../web/wukong.js'
import {incomingHits,incomingFire} from '../web/team-aid.js'
import {bombAdvice,nearbyBomb,evadeBomb,flashBomb} from '../web/bomb-safety.js'
import {statusList} from '../web/status-list.js'
import {timeBomb} from '../web/projectiles.js'
import {flashThreat} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'
import {open} from '../web/nav.js'
import {tickRate,advanceTime} from '../web/match-clock.js'

const dt=1/tickRate
function arena(){
  const g=new Match(heroes.find(h=>h.id===118))
  const caster=g.player,carrier=g.heroes[5],ally=g.heroes[6],other=g.heroes[7]
  g.bot=g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  Object.assign(caster,{x:43,y:50,ranks:[1,1,1]})
  Object.assign(carrier,{x:50,y:50,max:6000,hp:6000})
  Object.assign(ally,{x:51,y:50,max:6000,hp:6000})
  function cast(){
    assert.ok(g.cast(caster,0,{x:1,y:0}))
    for(let i=0;i<30&&!carrier.bomb;i++)g.tick(dt)
    assert.equal(carrier.bomb.radius,timeBomb.blast)
    assert.equal(carrier.bomb.owner,caster)
    return carrier.bomb
  }
  function move(u,n=1){
    let moved
    for(let i=0;i<n;i++){
      g.time=advanceTime(g.time,dt)
      moved=evadeBomb(g,u,dt)
    }
    return moved
  }
  return {g,caster,carrier,ally,other,cast,move}
}

test('a visible countdown warns only endangered heroes, even after the caster disappears',()=>{
  const {g,caster,carrier,ally,cast}=arena()
  const b=cast()
  assert.equal(bombAdvice(g,carrier),undefined)
  assert.equal(nearbyBomb(g),undefined)
  g.player=carrier
  assert.equal(bombAdvice(g,carrier),'Spread out')
  ally.y+=4
  assert.equal(bombAdvice(g,carrier),undefined)
  Object.assign(ally,{x:carrier.x+b.radius,y:carrier.y})
  caster.hiddenUntil=10
  g.player=ally
  assert.ok(g.concealed(caster,ally.team))
  assert.equal(bombAdvice(g,carrier),'Move out')
  assert.equal(nearbyBomb(g),carrier)
  const entry=statusList(g).find(s=>s.key==='nearbyBomb')
  assert.ok(entry.negative)
  assert.ok(entry.detail.includes(carrier.hero.name))
  assert.equal(entry.end,b.until)
  assert.match(entry.detail,/575 magic damage/)
  ally.x+=.001
  assert.equal(nearbyBomb(g),undefined)
  ally.x-=1
  ally.invulnerable=b.until+.01
  assert.equal(nearbyBomb(g),undefined)
  ally.invulnerable=0
  carrier.common='cleanse'
  assert.ok(g.useCommon(carrier))
  assert.equal(nearbyBomb(g),undefined)
  assert.ok(ally.hp<6000)
})

test('a bot separates from a carrier at full simulation speed and stays clear through impact',()=>{
  for(const carrying of [false,true]){
    const {g,carrier,ally,cast}=arena()
    const b=cast(),bot=carrying?carrier:ally
    const step=g.heroBot.bind(g)
    Object.assign(bot,{busy:100,commonReady:100,nextShop:100,range:20,attackAt:100})
    g.bot=(u,t)=>{if(u===bot)step(u,t)}
    for(let i=0;i<91;i++){
      g.tick(dt)
      if(i<30)assert.equal(dist(carrier,ally),1)
      assert.ok(open(bot.x,bot.y))
    }
    assert.ok(g.time>b.until)
    assert.ok(!carrier.bomb)
    assert.ok(carrier.hp<5800)
    assert.equal(ally.hp,6000)
    assert.ok(dist(ally,carrier)>b.radius)
  }
})

test('a wounded carrier starts early and takes one route away from allies on both sides',()=>{
  const {carrier,ally,other,cast,move}=arena()
  const b=cast()
  carrier.hp=1400
  Object.assign(other,{x:49,y:50})
  assert.equal(move(carrier,4),false)
  assert.equal(carrier.y,50)
  assert.equal(move(carrier,3),true)
  move(carrier,32)
  assert.ok(dist(carrier,ally)>b.radius&&dist(carrier,other)>b.radius)
})

test('a marked ally does not cancel a safe recall and an isolated carrier keeps playing',()=>{
  const {g,carrier,ally,cast,move}=arena()
  const b=cast()
  g.time=b.until-.95
  ally.recall=b.until-.01
  assert.equal(move(ally,10),false)
  assert.equal(ally.x,51)
  ally.x+=12
  assert.equal(move(carrier,10),false)
  assert.equal(carrier.x,50)
})

test('an exit avoids an uncovered tower or a second ground warning across the direct path',()=>{
  for(const tower of [true,false]){
    const {g,carrier,ally,cast,move}=arena()
    const b=cast()
    g.time=b.until-1.4
    const obstacle={x:53,y:50,team:0,range:1.5,radius:1.5,at:b.until-.1,hp:1,kind:'tower'}
    if(tower)g.defenses.push(obstacle)
    else g.warnings.push(obstacle)
    for(let i=0;i<38;i++){
      move(ally)
      assert.ok(dist(ally,obstacle)>obstacle.range)
    }
    assert.ok(dist(ally,carrier)>b.radius)
  }
})

test('a moving minion carries the danger with it and an unseen camp cannot disclose its position',()=>{
  const {g,caster,carrier,ally,move}=arena()
  const m=g.add(1,'minion',{x:47,y:50},2000,0,0)
  g.cast(caster,0,{x:1,y:0})
  for(let i=0;i<24;i++)g.tick(dt)
  assert.ok(m.bomb)
  g.player=ally
  assert.equal(nearbyBomb(g),undefined)
  m.x=50
  assert.equal(nearbyBomb(g),m)
  assert.match(statusList(g).find(s=>s.key==='nearbyBomb').detail,/a minion/)
  m.team=2
  g.time=m.bomb.until-1.8
  let hidden=true
  g.concealed=u=>u===m&&hidden
  assert.equal(nearbyBomb(g),undefined)
  assert.equal(move(carrier,8),false)
  hidden=false
  assert.equal(move(carrier,3),false)
  hidden=true
  move(carrier,3)
  hidden=false
  assert.equal(move(carrier,4),false)
  assert.equal(move(carrier,3),true)
})

test('a carrier turns away from an ally just outside the blast instead of trading victims',()=>{
  const {g,carrier,ally,other,cast,move}=arena()
  const b=cast()
  Object.assign(other,{x:46.8,y:50})
  g.time=b.until-1.45
  for(let i=0;i<42;i++){
    move(carrier)
    assert.ok(dist(other,carrier)>b.radius)
  }
  assert.ok(dist(ally,carrier)>b.radius)
})

test('teammates ignore their own bomb on a monster, and a clear player gets no warning after an early death',()=>{
  const {g,caster,carrier,ally,cast,move}=arena()
  const b=cast()
  carrier.team=2
  Object.assign(caster,{x:50,y:51})
  g.time=b.until-1.3
  assert.equal(nearbyBomb(g),undefined)
  assert.equal(move(caster,9),false)
  assert.equal(caster.y,51)
  g.player=ally
  assert.equal(nearbyBomb(g),carrier)
  carrier.hp=0
  b.explode()
  assert.equal(nearbyBomb(g),undefined)
  assert.equal(move(ally,8),false)
  assert.ok(ally.hp<6000)
})

test('Flash carries the bomb to its actual landing and warns before bringing it to an ally',()=>{
  for(const near of [false,true]){
    const {g,caster,carrier,ally,cast}=arena()
    const b=cast()
    g.player=carrier
    carrier.common='flash'
    const dir={x:0,y:-1},point=flashLanding(carrier,dir)
    if(near)Object.assign(ally,point)
    caster.hiddenUntil=20
    caster.revealed=0
    assert.ok(g.concealed(caster,carrier.team))
    const label=near?'Blast near ally':'Bomb follows'
    assert.deepEqual(flashThreat(g,point),{at:b.until,clear:false,label})
    assert.equal(flashThreat(g,point,carrier)?.label,near?label:undefined)
    assert.equal(carrier.bomb,b)
    assert.ok(g.useCommon(carrier,dir))
    assert.ok(dist(carrier,point)<1e-8)
    const taken=carrier.taken
    for(let i=0;i<89;i++)g.tick(dt)
    assert.equal(statusList(g).find(s=>s.key==='timeBomb').timer,'0.03s')
    assert.equal(carrier.taken,taken)
    g.tick(dt)
    assert.ok(carrier.taken>taken)
    assert.equal(ally.taken>0,near)
    assert.ok(!flashThreat(g,point))
  }
})

test('Flash can enter or escape a nearby bomb, even if the thrower is hidden',()=>{
  for(const enter of [false,true]){
    const {g,caster,carrier,ally,cast}=arena()
    const b=cast()
    g.player=ally
    ally.common='flash'
    if(enter)ally.y=54
    caster.hiddenUntil=20
    caster.revealed=0
    const dir={x:0,y:-1},point=flashLanding(ally,dir)
    assert.deepEqual(flashThreat(g,point),{at:b.until,clear:!enter,label:enter?'In bomb blast':'Clears blast'})
    g.settings.shotWarnings=false
    assert.equal(flashThreat(g,point),undefined)
    g.settings.shotWarnings=true
    ally.shroud=b.until+.1
    assert.equal(flashThreat(g,point),undefined)
    ally.shroud=0
    assert.ok(g.useCommon(ally,dir))
    for(let i=0;i<89;i++)g.tick(dt)
    assert.equal(statusList(g).find(s=>s.key==='nearbyBomb')?.timer,enter?'0.03s':undefined)
    g.tick(dt)
    assert.equal(ally.taken>0,enter)
    assert.ok(!carrier.bomb)
  }
})

function attached(id,carrying,enter,ticks=id===123?25:id==='ride'||id==='vault'?12:18){
  const hero=id=>heroes.find(h=>h.id===id)
  const g=new Match(hero(id==='ride'||id==='vault'?167:id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(118))
  const [u,caster]=g.heroes,ally=g.makeHero(hero(152),u.team,1)
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(caster,{x:44,y:50,ranks:[1,1,1],revealed:10,nextShop:99})
  Object.assign(u,{x:51,y:carrying?50:56,ranks:[1,1,1],nextShop:99})
  Object.assign(ally,{x:51,y:carrying?56:50,nextShop:99})
  g.heroes.push(ally)
  g.units.push(ally)
  const carrier=carrying?u:ally,other=carrying?ally:u
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  assert.ok(g.cast(caster,0,{x:1,y:0}))
  step(17)
  const bomb=carrier.bomb
  step(Math.round((bomb.until-g.time)*tickRate)-ticks)
  Object.assign(caster,{revealed:0,hiddenUntil:20})
  ally.y=50
  u.y=50+bomb.radius+(enter?1:-1)
  const dir={x:0,y:enter?-1:1,distance:4}
  if(id===537||id===123)assert.ok(g.cast(u,id===537?0:2,dir))
  else if(id===174)g.input.move=dir
  else if(id==='vault'){
    g.add(1,'minion',{x:u.x,y:u.y+dir.y*1.7},5000,0,1)
    assert.ok(g.cast(u,1,dir))
  }
  else if(id==='ride'){
    u.spawn={x:51,y:enter?50:75}
    u.recall=g.time+6
    assert.ok(rideNimbus(u,g.time-.54))
  }
  else{
    const target=g.add(1,'minion',{x:u.x,y:u.y+dir.y*4},5000,1,1)
    if(id===167)u.empowered=g.time+4
    else u.charge=g.time+4
    g.attack(u,target)
    assert.ok(u.staffDash||u.chargeDash)
  }
  const impact=h=>incomingHits(g,h)?.find(hit=>hit.source===bomb)?.at
  return {g,u,ally,caster,carrier,other,bomb,step,ticks,impact}
}

test('visible Time Bomb advice, Flash and defense forecasts use both bodies at detonation',()=>{
  for(const id of [537,166,167,123,174,'ride','vault'])for(const carrying of [false,true])for(const enter of [false,true]){
    const {g,u,ally,caster,carrier,other,bomb,step,ticks,impact}=attached(id,carrying,enter)
    const state=()=>[g.time,g.seed,u.x,u.y,u.shield,ally.hp,bomb.until]
    const before=state()
    const splash=enter&&(carrying||id!==123)
    assert.ok(g.concealed(caster,u.team))
    assert.equal(bombAdvice(g,carrier),splash?(carrying?'Spread out':'Move out'):undefined)
    assert.equal(nearbyBomb(g),splash&&!carrying?ally:undefined)
    assert.equal(impact(other),splash?bomb.until:undefined)
    assert.equal(impact(carrier),carrying&&id===123?undefined:bomb.until)
    if(carrying){
      let flash
      flashBomb(g,ally,{x:51,y:50},false,cue=>{flash=cue})
      assert.equal(flash?.label,enter?'In bomb blast':undefined)
    }
    const fire=incomingFire(g,other),initial=other.taken-other.shield
    assert.deepEqual(state(),before)
    step(ticks-1)
    assert.equal(other.taken-other.shield,initial)
    step()
    assert.equal(g.time,bomb.until)
    assert.ok(Math.abs(other.taken-other.shield-initial-fire.damage)<1e-6)
    assert.equal(fire.damage>0,splash)
    assert.ok(!carrier.bomb&&!nearbyBomb(g))
  }
})

test('the bomb follows a late turn and a held walk stops counting on release',()=>{
  const {g,u,carrier,bomb,impact}=attached(174,false,true,28)
  assert.ok(!nearbyBomb(g)&&!impact(u))
  g.tick(dt)
  assert.equal(nearbyBomb(g),carrier)
  assert.equal(impact(u),bomb.until)
  g.input.move={x:0,y:1}
  assert.ok(!nearbyBomb(g)&&!impact(u))
  g.input.move={x:0,y:0}
  assert.ok(!nearbyBomb(g)&&!impact(u))
})
