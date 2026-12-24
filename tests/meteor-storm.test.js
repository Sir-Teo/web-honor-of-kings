import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {bloomTrail,meteorSpan,trailStrip} from '../web/meteor-storm.js'
import {particleFrame} from '../web/particle-frame.js'
import {fallingMeteor,meteorTally,meteorWarning} from '../web/meteor-contacts.js'
import {shroudThreat} from '../web/defensive-skills.js'
import {firstMeteor} from '../web/shot-forecast.js'
import {incomingHits,incomingFire,teamAid} from '../web/team-aid.js'

const storm=JSON.parse(readFileSync('web/assets/meteor-storm.json'))
test('Xiao Qiao meteor follows all 22 APK position frames and drains a 200 ms trail',()=>{
  const {fall,trail,impact,floor}=storm
  assert.equal(fall.rate,60)
  assert.equal(fall.frames.length,22)
  assert.equal(trail.life,.2)
  for(let i=0;i<fall.frames.length;i++){
    const {head,tail}=meteorSpan(storm,i/fall.rate)
    assert.ok(Math.abs(head-Math.max(0,fall.frames[i][1]+fall.offset))<1e-6)
    assert.ok(tail>=head)
  }
  assert.deepEqual(meteorSpan(storm,.6),{head:0,tail:0})
  const strip=trailStrip(trail)
  assert.equal(strip.rgba.length,34*4)
  assert.equal(strip.index.length,96)
  assert.equal(strip.rgba[3],1)
  assert.ok(strip.rgba.at(-1)<.001)
  assert.equal(impact.delay,.25)
  assert.equal(floor.delay,.3)
  assert.ok(particleFrame(impact,.12).width>7.4)
  assert.ok(!particleFrame(floor,.6))
})

test('world flowers interpolate steps, skip teleports and forget a concealed path',()=>{
  const trail=bloomTrail(storm.bloom),u={x:30,y:45}
  function frame(age,x){
    u.x=x
    const flowers=[]
    trail(u,age,point=>flowers.push(Math.round(point.x*10)/10))
    return flowers
  }
  assert.deepEqual(frame(.2,30),[])
  assert.deepEqual(frame(.4,31),[30.5])
  assert.deepEqual(frame(.6,32),[30.5,31.5])
  assert.deepEqual(frame(.8,38),[30.5,31.5,38])
  assert.deepEqual(frame(null,40),[])
  assert.deepEqual(frame(1.2,41),[])
  assert.deepEqual(frame(1.4,42),[41.5])
  assert.deepEqual(frame(5.5,48),[])
})

test('a concealed target takes the queued meteor without leaving a visible flower',()=>{
  for(const hidden of [true,false]){
    const g=new Match(heroes.find(h=>h.id===106)),p=g.player,e=g.heroes[5]
    g.bot=g.defend=()=>{}
    Object.assign(p,{x:50,y:50,level:4,ranks:[2,1,1]})
    Object.assign(e,{x:55,y:50,hp:5000,max:5000})
    assert.ok(g.cast(p,2))
    g.tick(.066)
    assert.equal(g.fx.find(f=>f.kind==='meteor').target,e)
    if(hidden)e.hiddenUntil=1
    g.tick(.4)
    assert.equal(e.hp,4600)
    assert.equal(g.fx.some(f=>f.flower),!hidden)
  }
})

const hero=id=>heroes.find(h=>h.id===id)
function scene(){
  const g=new Match(hero(106),{auto:false},null,heroes,null,'Standard',null,hero(167))
  const [u,e]=g.heroes
  g.bot=g.defend=()=>{}
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  const tally=()=>meteorTally(g,u,e)
  const cast=()=>assert.ok(g.cast(u,2))
  return {g,u,e,step,tally,cast}
}

test('only the selected meteor counts as incoming and follows its target out of the storm',()=>{
  const {g,u,e,step,tally,cast}=scene()
  const other=g.makeHero(hero(166),1,1)
  Object.assign(other,{x:e.x,y:e.y,puppet:true})
  g.heroes.push(other)
  g.units.push(other)
  const seed=g.seed
  const preview=firstMeteor(g,u,e)
  assert.ok(preview.hpLoss>0)
  assert.equal(g.seed,seed)
  cast()
  step(1)
  assert.ok(!incomingHits(g,e)&&!tally())
  step(1)
  const f=g.fx.find(f=>f.kind==='meteor')
  const victim=f.target,spared=victim===e?other:e
  assert.ok(!incomingHits(g,spared))
  const [hit]=incomingHits(g,victim)
  assert.equal(hit.source,f)
  assert.equal(hit.at,14/30)
  const chosenSeed=g.seed
  victim.x=57
  victim.y=52
  u.magic+=700
  assert.equal(meteorWarning(g,victim).source,f)
  assert.equal(meteorTally(g,u,victim).pending,f)
  const {hpLoss}=incomingFire(g,victim)
  if(victim===e)assert.equal(hpLoss,preview.hpLoss)
  assert.equal(g.seed,chosenSeed)
  const hp=victim.hp
  step(12)
  assert.ok(Math.abs(hp-victim.hp-hpLoss)<1e-6)
  assert.ok(!meteorTally(g,u,victim))
  victim.x=e===victim?52:e.x
  victim.y=48
  assert.equal(meteorTally(g,u,victim).count,1)
  assert.equal(meteorTally(g,u,victim).pending,undefined)
  assert.ok(!incomingHits(g,victim))
})

test('one real block skips the immune search and preserves the first full-power hit',()=>{
  const {g,u,e,step,tally,cast}=scene()
  cast()
  step(2)
  const first=meteorWarning(g,e)
  assert.equal(shroudThreat(g,e).source,first.source)
  assert.equal(tally().count,0)
  assert.ok(g.cast(e,0))
  assert.equal(firstMeteor(g,u,e).protection,'Shroud')
  assert.equal(incomingFire(g,e).hpLoss,0)
  step(12)
  assert.ok(!tally())
  assert.ok(e.shield>0)
  step(3)
  assert.ok(!meteorWarning(g,e))
  step(15)
  assert.equal(meteorWarning(g,e).power,first.power)
  assert.equal(tally().pending.ordinal,1)
  step(15)
  assert.equal(tally().count,1,'a hit fully absorbed by shield still counts')
  assert.equal(meteorWarning(g,e).power,first.power/2)
  step(42)
  assert.equal(tally().count,4)
  step(30)
  assert.equal(tally().count,4)
  assert.ok(!meteorWarning(g,e))
  step(64)
  assert.ok(!tally())
})

test('the defense cue requires a visible caster, and the launch ends with either life',()=>{
  for(const mode of ['hidden','dead','target','guard','settings']){
    const {g,u,e,step,tally,cast}=scene()
    cast()
    step(4)
    const f=tally().pending
    assert.ok(fallingMeteor(f,g.time))
    if(mode==='hidden')u.hiddenUntil=10
    if(mode==='dead')g.hurt(e,u,1e6,true,true)
    if(mode==='target')g.hurt(u,e,1e6,true,true)
    if(mode==='guard')g.practice.guard.add(e)
    if(mode==='settings')g.settings.shotWarnings=false
    assert.ok(!meteorWarning(g,e),mode)
    assert.equal(!!shroudThreat(g,e),mode==='settings',mode)
    if(mode==='dead'||mode==='target')assert.ok(!fallingMeteor(f,g.time))
    const hp=e.hp
    step(10)
    assert.equal(e.hp<hp,mode==='settings'||mode==='hidden',mode)
    if(mode==='guard')assert.ok(!tally())
  }
})

test('a meteor can trigger Heal before damage and the bot waits for the usual Shroud reaction',()=>{
  const {g,e,step,cast}=scene()
  e.common='heal'
  e.hp=e.max*.43
  cast()
  step(1)
  assert.ok(!teamAid(g,e))
  step(1)
  assert.equal(teamAid(g,e)?.skill,'Heal')
  assert.ok(teamAid(g,e).incoming)
  for(let tick=0;tick<5;tick++){
    assert.ok(!shroudThreat(g,e,1/30))
    step(1)
  }
  assert.ok(shroudThreat(g,e,1/30))
})

test('overlapping Practice storms keep separate damage counts and display the newest cast',()=>{
  const {g,u,e,step,tally,cast}=scene()
  cast()
  step(5)
  const old=tally().pending
  u.cd[2]=0
  cast()
  step(2)
  assert.equal(incomingHits(g,e).length,2)
  assert.notEqual(tally().pending,old)
  assert.equal(tally().pending.power,old.power)
  step(7)
  assert.equal(tally().count,0)
  step(5)
  assert.equal(tally().count,1)
  step(3)
  assert.equal(tally().pending.power,old.power/2)
})
