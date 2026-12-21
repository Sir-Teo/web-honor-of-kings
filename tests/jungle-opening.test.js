import {test} from 'node:test'
import assert from 'node:assert/strict'
import {heroes,swapBotLanes,replaceBot} from '../web/heroes.js'
import {Match,dist} from '../web/game.js'
import {firstCamp,jungleTarget,wouldReset} from '../web/jungle.js'
import {helpFirstBuff,kiteCamp} from '../web/bot-combat.js'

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
  for(let i=0;i<90*30&&times.size<2;i++){
    g.tick(1/30)
    for(const u of junglers)if(u.level>=4&&!times.has(u)){
      assert.ok(g.camps.filter(c=>c.side===u.team&&['boar','piglet'].includes(c.buff)).every(c=>c.life>1))
      assert.ok(u.azure>g.time&&u.crimson>g.time)
      times.set(u,g.time)
    }
  }
  for(const u of junglers)assert.ok(times.get(u)>=75&&times.get(u)<=90,u.hero.name)
})
