import {manaRegen} from '../web/progression.js'
import {regenerate} from '../web/regeneration.js'
import {crimsonHit} from '../web/crimson.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,refreshGear} from '../web/equipment.js'
import {azurePulses,cooldownFactor} from '../web/skill-cooldown.js'
import {statusList} from '../web/status-list.js'
import {liveSkillRanks} from '../web/skill-details.js'

const near=(value,expected)=>assert.ok(Math.abs(value-expected)<1e-8,value+' vs '+expected)
const detail=g=>statusList(g).find(x=>x.key==='azure')?.detail
function play(id,gear=[]){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player
  u.bag=gear.map(indexOf)
  refreshGear(u)
  u.azure=70
  return g
}

test('Azure adds 20 percentage points before the shared cap on actual casts and rank previews',()=>{
  for(const [bag,factor,gain] of [[[],.8,20],[[1423],.65,20],[[1423,1214],.6,17.5],[[1423,1336,1218],.6,0]]){
    const g=play(142,bag),u=g.player,base=u.hero.skills[0][1]
    near(g.cooldown(u,0),base*factor)
    near(liveSkillRanks(g,0)[0].cooldown,base*factor)
    assert.ok(detail(g).includes('Effective bonus +'+gain+'%'),detail(g))
    assert.ok(g.cast(u,0))
    near(u.cd[0],base*factor)
    near(u.cdDuration[0],base*factor)
  }
})

test('Time Flux, Arcana and Agility use the same budget as Azure',()=>{
  const g=play(118),u=g.player
  u.ranks[1]=1
  u.arcanaStats={cdr:10}
  refreshGear(u)
  near(cooldownFactor(u),.825)
  near(cooldownFactor(u,g.time),.625)
  u.auraSpeed=10
  near(cooldownFactor(u,g.time),.6)
  near(cooldownFactor(u),.75)
  assert.match(detail(g),/Effective bonus \+15% · 40% total/)
})

test('expiry on a rounded simulation step changes future casts only',()=>{
  const g=play(142,[1423]),u=g.player
  u.azure=1
  assert.match(detail(g),/19\.2 extra mana per second/)
  assert.ok(g.cast(u,0))
  const cooldown=u.cd[0]
  for(let i=0;i<30;i++)g.time+=1/30
  assert.equal(detail(g),undefined)
  near(g.cooldown(u,0),u.hero.skills[0][1]*.85)
  assert.equal(u.cd[0],cooldown)
  assert.equal(u.cdDuration[0],cooldown)
})

test('heroes without mana still see the cooldown benefit',()=>{
  const g=play(105)
  assert.equal(g.player.maxMana,0)
  assert.match(detail(g),/20% total/)
  assert.doesNotMatch(detail(g),/mana/)
})

test('Azure payments follow the grant phase through partial frames, expiry and a long step',()=>{
  const g=play(142),u=g.player
  Object.assign(u,{mana:0,azure:111.4})
  g.time=41.8
  assert.match(detail(g),/Next in 0\.6s/)
  const base=manaRegen(u)/5,bonus=u.maxMana*.03
  regenerate(u,42.39,1,0)
  near(u.mana,base)
  regenerate(u,42.4,.01,0)
  near(u.mana,1.01*base+bonus)
  regenerate(u,44.6,2.2,0)
  near(u.mana,3.21*base+3*bonus)
  u.mana=0
  regenerate(u,111.4,.1,0)
  regenerate(u,111.5,.1,0)
  near(u.mana,.2*base+bonus)
  assert.equal(azurePulses(u,0,150),70)
})

test('a double buff changes hands, restarts Azure and stays seekable in the field replay',()=>{
  const g=play(142),p=g.player,v=g.heroes[5]
  p.azure=0
  g.time=40
  Object.assign(p,{x:50,y:50})
  Object.assign(v,{x:51,y:50})
  beginRecording(g)
  for(const buff of ['azure','crimson']){
    const m=g.camps.find(c=>c.buff===buff)
    g.spawnCamp(m)
    g.time+=1.4
    g.hurt(p,m,m.max,false,true)
    captureFrame(g,true)
  }
  near(p.azure,111.4)
  near(p.crimson,112.8)
  g.time=44
  crimsonHit(p,v,g.time)
  captureFrame(g,true)
  g.time=44.1
  g.hurt(v,p,100000,false,true)
  assert.equal(p.hp,0)
  assert.equal(p.azure+p.crimson,0)
  assert.equal(v.azure,114.1)
  assert.equal(v.crimson,114.1)
  assert.equal(azurePulses(v,44.1,45),0)
  assert.equal(azurePulses(v,45,45.1),1)
  captureFrame(g,true)
  g.time=46
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const t of [45,44,42,40,45]){
    seek(t,0,0)
    const a=game.heroes[0],b=game.heroes[5]
    assert.equal(a.azure>t,t>=41.4&&t<44.1)
    assert.equal(a.crimson>t,t>=42.8&&t<44.1)
    assert.equal(b.azure>t,t>=44.1)
    assert.equal(b.crimson>t,t>=44.1)
    assert.equal(b.chill>t,t>=44)
    if(t>=44)assert.equal(b.chillStacks,1)
  }
})
