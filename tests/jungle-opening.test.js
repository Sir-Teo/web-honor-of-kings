import {test} from 'node:test'
import assert from 'node:assert/strict'
import {heroes,swapBotLanes,replaceBot} from '../web/heroes.js'
import {Match,dist} from '../web/game.js'
import {firstCamp,jungleTarget,wouldReset} from '../web/jungle.js'
import {helpFirstBuff,kiteCamp,campApproach} from '../web/bot-combat.js'

function quietOpening(){
  const g=new Match(heroes[0],{autoAttack:true})
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  return g
}

test('an early tap, idle auto attack and attack-move leave a spawning camp alone',()=>{
  for(const mode of ['early','idle','attack-move']){
    const g=quietOpening(),u=g.player,c=firstCamp(g,u)
    Object.assign(u,c.spawn,{x:c.x-2})
    g.time=898/30
    if(mode==='early')Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true})
    if(mode==='attack-move')g.order(c.spawn,null,false,true)
    g.tick(1/30)
    if(mode==='attack-move')assert.ok(g.input.order?.attackMove)
    assert.equal(c.hp,0)
    assert.ok(!g.input.bufferedAttack)
    Object.assign(g.input,{attack:false,attackMode:null})
    for(let i=0;i<45;i++)g.tick(1/30)
    assert.equal(c.hp,c.max,mode)
    assert.equal(c.aggro,null,mode)
    assert.ok(u.attackAt==null,mode)
  }
})

test('a hit on the spawn tick engages both boars, including after the pack respawns',()=>{
  const g=quietOpening(),u=g.player
  const [boar,piglet]=g.camps.find(c=>c.buff==='boar').wild.pack
  Object.assign(u,boar.spawn)
  function hitOnSpawn(){
    g.time=boar.deadUntil-2/30
    g.tick(1/30)
    assert.equal(boar.hp,0)
    assert.equal(piglet.hp,0)
    g.later(u,1/30,()=>g.hurt(u,boar,50,false,true))
    g.tick(1/30)
    assert.equal(boar.hp,boar.max-50)
    assert.equal(piglet.hp,piglet.max)
    assert.ok(boar.aggro===u&&piglet.aggro===u)
  }
  hitOnSpawn()
  g.hurt(u,piglet,piglet.hp,false,true)
  assert.equal(piglet.deadUntil,Infinity)
  // This tick plus the respawn delay rounds slightly past the tick grid.
  g.time=911/30
  g.hurt(u,boar,boar.hp,false,true)
  assert.equal(piglet.deadUntil,boar.deadUntil)
  hitOnSpawn()
})

test('each golem plays its birth cue once and Azure accepts a tap on its respawn tick',()=>{
  const g=quietOpening(),u=g.player,c=firstCamp(g,u),born=[]
  Object.assign(u,c.spawn,{x:c.x-2})
  g.recordSound=(v,key)=>{if(key.endsWith('-born'))born.push([v.side,key])}
  g.time=899/30
  g.tick(1/30)
  const opening=g.camps.filter(m=>!m.wild).map(m=>[m.side,m.buff+'-born'])
  assert.deepEqual(born,opening)
  g.time=911/30
  g.hurt(u,c,c.hp,false,true)
  g.time=c.deadUntil-2/30
  g.tick(1/30)
  assert.equal(c.hp,0)
  assert.deepEqual(born,opening)
  Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true})
  g.tick(1/30)
  assert.equal(u.attackAt,g.time)
  assert.ok(u.lastStrike?.target===c)
  Object.assign(g.input,{attack:false,attackMode:null})
  g.tick(1/30)
  assert.deepEqual(born,[...opening,[u.team,'azure-born']])
})

function setup(id){
  const pick=heroes.find(h=>h.id===166)
  const hero=heroes.find(h=>h.id===id)
  const draft=replaceBot(pick,heroes,0,hero.lane,hero.id)
  const lineup=swapBotLanes(pick,draft,0,hero.lane,'Jungle')
  const g=new Match(pick,{},null,lineup)
  const jungler=g.heroes.find(h=>h.hero.id===id)
  const roam=g.heroes.find(h=>!h.team&&h.hero.lane==='Roaming')
  return {g,jungler,roam,c:firstCamp(g,jungler)}
}

test('a roamer helps a support jungler start Azure and leaves the finisher to Smite',()=>{
  const {g,jungler,roam,c}=setup(184)
  while(g.time<32)g.tick(1/30)
  assert.ok(roam.roam)
  assert.ok(dist(roam,c)<10)
  assert.ok(roam.attackAt>=30)
  assert.ok(jungler.attackAt>=30)
  assert.ok(jungler.cd[1]>g.time)
  while(g.time<50&&c.hp)g.tick(1/30)
  assert.ok(jungler.azure>g.time)
  assert.ok(jungler.commonReady>g.time)
  assert.ok(dist(roam,c)>10)
})

test('the helper leaves an injured camp, respects danger and never diverts a regular jungle opening',()=>{
  const {g,roam,jungler,c}=setup(118)
  g.time=31
  g.golem(c,0)
  Object.assign(jungler,c.spawn)
  Object.assign(roam,c.spawn,{roam:{tier:1}})
  c.hp=c.max*.5
  assert.equal(helpFirstBuff(g,roam,.05),false)
  c.hp=c.max
  Object.assign(g.heroes[5],c.spawn)
  assert.equal(helpFirstBuff(g,roam,.05),false)
  const regular=setup(169)
  regular.roam.roam={tier:1}
  assert.equal(helpFirstBuff(regular.g,regular.roam,.05),false)
})

test('ranged jungle spacing preserves pursuit and the first circuit outranks a respawn',()=>{
  const {g,jungler:u,c}=setup(169)
  g.time=60
  g.golem(c,0)
  Object.assign(u,c.spawn,{x:c.x-2,level:4})
  c.aggro=u
  const start=dist(u,c)
  for(let i=0;i<20;i++){
    kiteCamp(g,u,c,dist(u,c),.05)
    assert.equal(wouldReset(c,u),false)
  }
  assert.ok(dist(u,c)>start)
  c.aggro=null
  c.life++
  const other=g.camps.find(v=>v.side===u.team&&v.buff==='spiketail')
  g.golem(other,0)
  assert.equal(jungleTarget(g,u),other)
  c.aggro=u
  assert.equal(jungleTarget(g,u),c)
})

test('a ranged bot stays within firing distance when a boar can shoot farther',()=>{
  const {g,jungler:u}=setup(169)
  g.time=60
  const piglet=g.camps.find(m=>m.side===u.team&&m.buff==='piglet')
  g.golem(piglet,0)
  piglet.aggro=u
  const reach=g.attackReach(u)
  assert.ok(reach<piglet.range)
  Object.assign(u,{x:piglet.x-reach,y:piglet.y})
  kiteCamp(g,u,piglet,reach,1/30)
  assert.ok(dist(u,piglet)<=reach+1e-8)
})

test('a jungler saves Recovery through an imminent camp fight and spends it on the long crossing',()=>{
  const {g,jungler:u,c}=setup(142)
  g.time=55
  g.golem(c,0)
  Object.assign(u,c.spawn,{x:c.x-1,camp:c,hp:u.max*.5,gold:0})
  g.bot(u,.05)
  assert.equal(u.recoveryReady,0)
  const red=g.camps.find(v=>v.side===u.team&&v.buff==='crimson')
  g.golem(red,0)
  u.camp=red
  g.bot(u,.05)
  assert.ok(u.recoverUntil>g.time)
})

test('Consort Yu waits for both hands before weaving her skill into a camp attack',()=>{
  const {g,jungler:u,c}=setup(174)
  g.time=40
  g.golem(c,0)
  Object.assign(u,c.spawn,{x:c.x-2,camp:c,ranks:[1,0,0],nextBolt:45})
  g.bot(u,1/30)
  const {first,contact}=u.swingMotion
  assert.ok(first<contact)
  g.tick(first-g.time+.001)
  assert.equal(u.cd[0],0)
  assert.ok(g.shots.some(s=>s.u===u&&s.dryad&&s.launch))
  g.tick(contact-g.time+.001)
  assert.ok(u.cd[0]>g.time)
  assert.ok(!g.shots.some(s=>s.u===u&&s.launch))
})

test('both starting junglers clear the boars on the crossing and reach level four with both buffs',()=>{
  const g=new Match(heroes[0],{arcana:{}})
  const junglers=g.heroes.filter(h=>h.hero.lane==='Jungle')
  assert.equal(junglers.length,2)
  const times=new Map()
  for(let i=0;i<95*30&&times.size<2;i++){
    g.tick(1/30)
    for(const u of junglers)if(u.level>=4&&!times.has(u)){
      assert.ok(g.camps.filter(c=>c.side===u.team&&['boar','piglet'].includes(c.buff)).every(c=>c.life>1))
      assert.ok(u.azure>g.time&&u.crimson>g.time)
      times.set(u,g.time)
    }
  }
  for(const u of junglers){
    const time=times.get(u)
    // At these camp prices both junglers can upgrade before Crimson.
    assert.ok(u.jungle.tier>=2)
    // Ying spends her first Spear Will to recover both basic skills sooner.
    const expected=u.hero.id===167?78.53:80.7
    assert.ok(Math.abs(time-expected)<.25,u.hero.name+' '+time)
  }
})

test('Ying holds Cloud Chaser on approach, releases in range and cancels on retreat',()=>{
  for(const retreat of [false,true]){
    const g=new Match(heroes[0])
    const u=g.heroes.find(h=>h.hero.id===538)
    const camp=g.camps.find(c=>c.side===u.team&&c.buff==='bear')
    g.time=40
    g.golem(camp,0)
    Object.assign(u,{x:camp.x+12,y:camp.y,level:4,ranks:[2,1,1],camp})
    g.bot(u,1/30)
    assert.equal(u.chargingAt,40)
    const mana=u.mana
    if(retreat)u.hp=u.max*.1
    for(let i=0;i<60&&!u.sweepDash;i++){
      g.time+=1/30
      g.bot(u,1/30)
      if(retreat)break
    }
    assert.equal(u.chargingAt,null)
    assert.equal(!!u.sweepDash,!retreat)
    assert.equal(u.mana,mana-(retreat?0:u.hero.cost[1]))
    if(!retreat)assert.ok(dist(u,camp)<=7&&dist(u,camp)>4)
  }
})

test('a slowed camp approach releases Cloudchaser at the same three-second limit as a player',()=>{
  const {g,jungler:u}=setup(538)
  const camp=g.camps.find(c=>c.side===u.team&&c.buff==='bear')
  g.time=40
  g.golem(camp,0)
  Object.assign(u,{x:camp.x+12,y:camp.y,level:4,ranks:[2,1,1],camp})
  assert.ok(g.chargeCamp(u,1/30))
  const start=u.chargingAt
  g.time=start+3-1/30
  assert.ok(g.chargeCamp(u,1/30,start))
  assert.equal(u.chargingAt,start)
  assert.ok(!u.sweepDash)
  g.time=start+3
  assert.ok(g.chargeCamp(u,1/30,start))
  assert.equal(u.chargingAt,null)
  assert.ok(u.sweepDash)
  assert.equal(u.yingCast.start,g.time)
})

test('a short circuit avoids doubling back from Fire Beak through mid',()=>{
  const {g,jungler:u}=setup(538)
  g.time=96
  for(const c of g.camps.filter(c=>c.side===u.team&&['spiketail','bear','firebeak'].includes(c.buff)))g.golem(c,0)
  Object.assign(u,{x:50,y:78,level:4})
  assert.equal(jungleTarget(g,u).buff,'firebeak')
})

test('a support jungler crosses behind mid without turning back or abandoning a fight',()=>{
  const {g,jungler:u}=setup(184)
  const tower=g.defenses.find(d=>!d.team&&d.lane===1&&d.tier===2)
  const pack=buff=>g.camps.find(c=>!c.side&&c.buff===buff)
  const from=pack('firebeak'),to=pack('spiketail')
  Object.assign(u,from.spawn,{level:5})
  assert.equal(campApproach(g,u,to),tower)
  to.aggro=u
  assert.equal(campApproach(g,u,to),to)
  to.aggro=null
  tower.hp=0
  assert.equal(campApproach(g,u,to),to)
  tower.hp=tower.max
  Object.assign(u,{x:45,y:56})
  assert.equal(campApproach(g,u,to),to)
  Object.assign(u,to.spawn)
  assert.equal(campApproach(g,u,from),tower)
})

test('a ranged jungler opens a safe pull outside six units using actual attack reach',()=>{
  const {g,jungler:u,c}=setup(169)
  g.time=40
  g.golem(c,0)
  const delta=7/Math.SQRT2
  Object.assign(u,{x:c.x-delta,y:c.y+delta,camp:c})
  assert.equal(wouldReset(c,u),false)
  g.bot(u,1/30)
  assert.ok(g.shots.some(s=>s.u===u&&s.v===c&&s.launch))
  assert.ok(Math.abs(dist(u,c)-7)<1e-7)
})
