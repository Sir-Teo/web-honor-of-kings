import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {skillDetails} from '../web/skill-details.js'
import {statusList} from '../web/status-list.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {bloomTrail,meteorSpan,trailStrip} from '../web/meteor-storm.js'
import {particleFrame} from '../web/particle-frame.js'
import {fallingMeteor,meteorTally,meteorWarning} from '../web/meteor-contacts.js'
import {shroudThreat} from '../web/defensive-skills.js'
import {meteorAim} from '../web/meteor-aim.js'
import {placeTargets} from '../web/practice.js'
import {requestSkill} from '../web/skill-buffer.js'
import {stormSearches,stormInterval,stormDuration} from '../web/qiao-timing.js'
import {castTimer,drawStormSearches} from '../web/charge-timer.js'
import {timerLayers} from '../web/assets/charge-timers.js'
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
function scene(id=167){
  const g=new Match(hero(106),{auto:false},null,heroes,null,'Standard',null,hero(id))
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

test('rank details match the fan falloff and repeated meteor damage from the same cast',()=>{
  const {g,u,e,step,cast}=scene()
  Object.assign(u,{magic:200,ranks:[6,6,3]})
  Object.assign(e,{max:10000,hp:10000})
  assert.deepEqual(skillDetails(u,0,0),['995 first hit','796 second hit','498 minimum per hit'])
  assert.deepEqual(skillDetails(u,2,0),['800 first hit','400 per repeat hit','Up to 4 hits per enemy','Search every 0.5s for 6s'])
  const haste=()=>statusList(g).find(r=>r.key==='breeze')
  cast()
  step(1)
  assert.equal(haste(),undefined)
  step(1)
  assert.equal(haste().label,'+25% speed · 6.0s')
  step(12)
  assert.equal(e.hp,9200)
  assert.equal(haste().timer,'5.6s')
  step(15)
  assert.equal(e.hp,8800)
  step(153)
  assert.equal(haste(),undefined)
})

test('Shroud stops the first storm and its immunity rejects an overlapping first meteor',()=>{
  const {g,u,e,step,cast}=scene()
  assert.ok(g.cast(e,0))
  assert.equal(firstMeteor(g,u,e).protection,'Shroud')
  cast()
  step(2)
  u.cd[2]=0
  const held=meteorAim(g,u,true)
  assert.equal(firstMeteor(g,u,e,held.at,held.contacts).protection,'Immune')
  cast()
  step(12)
  assert.ok(e.shield>0&&e.invulnerable>g.time)
  const shield=e.shield
  step(2)
  assert.equal(e.shield,shield)
  assert.equal(e.meteorCount,undefined)
})

test('the opening meteor spends only the shield remaining after a flying fan or placed wind',()=>{
  for(const [slot,shield,expected] of [[0,700,335],[1,350,350]]){
    const {g,u,e,step,cast}=scene()
    Object.assign(u,{x:50,y:50})
    Object.assign(e,{x:56.5,y:50,shield,shieldUntil:3})
    assert.ok(g.cast(u,slot,{x:1,y:0,distance:6.5}))
    step(14)
    const seed=g.seed,hp=e.hp,held=meteorAim(g,u,true)
    const result=firstMeteor(g,u,e,held.at,held.contacts)
    assert.equal(result.hpLoss,expected)
    assert.deepEqual([e.hp,e.shield,g.seed],[hp,shield,seed])
    cast()
    step(13)
    assert.equal(e.hp,hp)
    step(1)
    assert.equal(hp-e.hp,result.hpLoss)
  }
})

test('the wind can eliminate a hero before the search or after selection but before impact',()=>{
  for(const ticks of [14,15,16]){
    const {g,u,e,step,cast}=scene()
    Object.assign(u,{x:50,y:50})
    Object.assign(e,{x:54,y:50,hp:100})
    const m=g.add(1,'minion',{x:48,y:50},4000,1,1)
    m.speed=0
    assert.ok(g.cast(u,1,{x:1,y:0,distance:4}))
    step(ticks)
    const plan=meteorAim(g,u,true)
    assert.deepEqual(plan.pool,ticks===14?[e]:[m])
    if(ticks===14)assert.equal(firstMeteor(g,u,e,plan.at,plan.contacts).protection,'Earlier KO')
    const choices=[]
    g.sample=pool=>{choices.push(pool);return pool[0]}
    cast()
    step(2)
    assert.deepEqual(choices,[plan.pool])
    step(12)
    assert.equal(e.hp,0)
    assert.equal(m.hp,ticks===14?4000:3600)
  }
})

test('a meteor locked before Recall follows to the spring with healing only on completed ticks',()=>{
  for(const ticks of [1,2,5,6,7,13,14,15]){
    const {g,u,e,step,cast}=scene()
    Object.assign(e,{hp:200,max:5000,recall:ticks/30})
    const plan=meteorAim(g,u,true)
    assert.equal(plan.pool.includes(e),ticks>=2)
    const preview=firstMeteor(g,u,e,plan.at,plan.contacts)
    if(ticks===1)assert.equal(preview.protection,'Recall')
    else{
      assert.equal(preview.hpLoss,ticks<14?400:200)
      assert.equal(!!preview.lethal,ticks>=14)
    }
    assert.equal(e.hp,200)
    assert.equal(e.recall,ticks/30)
    cast()
    step(13)
    if(ticks>=2&&ticks<14)assert.equal(e.hp,ticks<=5?700:450)
    const hp=e.hp
    step(1)
    if(ticks===1)assert.ok(!e.meteorCount)
    // Returning on tick six puts pulse two after the hit on tick 14.
    else assert.equal(e.hp,hp-preview.hpLoss+(ticks===6?250:0))
  }
})

test('one real block skips the immune search and preserves the first full-power hit',()=>{
  const {g,u,e,step,tally,cast}=scene()
  cast()
  step(2)
  const first=meteorWarning(g,e)
  assert.equal(shroudThreat(g,e).source,first.source)
  assert.equal(tally().count,0)
  assert.ok(g.cast(e,0))
  assert.equal(firstMeteor(g,u,e).protection,'Immune','a second storm would land during the block immunity')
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

test('impact uses the same targetable tick as the warning and a miss keeps full power',()=>{
  for(const until of [14/30,14/30+.001]){
    const {g,u,e,step,tally,cast}=scene()
    cast()
    step(2)
    const hp=e.hp,first=tally().pending,blocked=until>14/30
    e.untargetableUntil=until
    assert.equal(!!meteorWarning(g,e),!blocked)
    assert.equal(meteorAim(g,u).pool[0],e)
    step(12)
    assert.equal(e.hp===hp,blocked)
    assert.equal(!!tally(),!blocked)
    assert.equal(g.fx.some(f=>f.flower),!blocked)
    step(3)
    assert.equal(tally().pending.power,blocked?first.power:first.power/2)
  }
})

test('all twelve searches count even when empty and the next gold notch waits for the match clock',()=>{
  const {g,u,e,step,cast}=scene()
  e.hiddenUntil=10
  const rolls=[],sample=g.sample.bind(g)
  g.sample=pool=>{rolls.push([g.time,pool.length]);return sample(pool)}
  const initial=meteorAim(g,u,true)
  assert.equal(initial.hint,'Search 1/12 · No target')
  assert.equal(initial.at,2/30)
  cast()
  step(2)
  assert.equal(stormSearches,12)
  for(let i=1;i<=stormSearches;i++){
    assert.deepEqual(rolls.at(-1),[(2+(i-1)*15)/30,0])
    assert.equal(rolls.length,i)
    const seed=g.seed,read=meteorAim(g,u)
    assert.equal(g.seed,seed)
    const timer=castTimer(u,g.time,g.time+.51)
    assert.equal(timer.remaining,stormSearches-i)
    const marks=[]
    drawStormSearches({fillRect(x,y,w,h){marks.push({x,w})}},0,0,1,timer.remaining)
    assert.equal(marks.length,11)
    const gold=marks.filter(m=>m.w===2)
    if(i===stormSearches){
      assert.equal(read,undefined)
      assert.equal(gold.length,0)
      break
    }
    assert.equal(read.index,i+1)
    assert.equal(read.at,(2+i*15)/30)
    assert.deepEqual(gold,[{x:Math.round(timerLayers.duration.width*(1-i*stormInterval/stormDuration)),w:2}])
    step(14)
    assert.equal(meteorAim(g,u).at,read.at)
    step(1)
  }
  step(15)
  assert.equal(castTimer(u,g.time),undefined)
})

test('a committed fourth hit switches priority to soldiers before the next draw, without spending the slot',()=>{
  const {g,u,e,step,tally,cast}=scene()
  const m=g.add(1,'minion',{x:49,y:52},4000,1,1)
  const other=g.add(1,'minion',{x:50,y:52},4000,1,1)
  m.speed=other.speed=0
  assert.deepEqual(meteorAim(g,u,true).pool,[e])
  cast()
  step(47)
  const seed=g.seed
  assert.equal(tally().pending.ordinal,4)
  assert.deepEqual(meteorAim(g,u).pool,[m,other])
  assert.equal(meteorAim(g,u).hint,'Search 5/12 · 1 in 2 units')
  assert.equal(tally().count,3)
  assert.equal(g.seed,seed)
  e.untargetableUntil=2
  assert.deepEqual(meteorAim(g,u).pool,[e])
  e.untargetableUntil=0
  step(15)
  assert.equal(tally().count,4)
  assert.ok([m,other].includes(g.fx.find(f=>fallingMeteor(f,g.time)).target))
  assert.equal(meteorAim(g,u).pool.length,2)
})

test('Shroud and lethal falls remove a rival from the next search without leaking a hidden rival',()=>{
  for(const mode of ['shroud','lethal','guard','hidden','replay','auto']){
    const {g,u,e,step,cast}=scene()
    cast()
    step(2)
    if(mode==='shroud')assert.ok(g.cast(e,0))
    if(mode==='lethal')e.hp=1
    if(mode==='guard')g.practice.guard.add(e)
    if(mode==='hidden')e.hiddenUntil=2
    if(mode==='replay')g.replay=true
    if(mode==='auto')g.botPlayer=true
    const forecast=meteorAim(g,u)
    if(mode==='replay'||mode==='auto'){assert.ok(!forecast);continue}
    assert.equal(forecast.pool.length,mode==='guard'?1:0,mode)
    assert.equal(forecast.trails.length,0)
    step(15)
    assert.equal(g.fx.some(f=>fallingMeteor(f,g.time)),mode==='guard',mode)
  }
})

test('a strafing runner can leave the aura while the selected meteor still follows',()=>{
  const {g,u,e,step,cast}=scene()
  g.settings.leadAim=true
  assert.ok(placeTargets(g,'solo','strafe'))
  step(36)
  cast()
  step(2)
  const live=meteorAim(g,u)
  assert.deepEqual(live.pool,[])
  assert.equal(live.trails[0].target,e)
  assert.equal(live.trails[0].inside,false)
  g.settings.leadAim=false
  assert.deepEqual(meteorAim(g,u).pool,[e])
  g.settings.leadAim=true
  step(15)
  assert.equal(e.meteorCount,1)
  assert.equal(g.time,live.at)
  assert.ok(!meteorWarning(g,e))
})

test('steering into range uses the current speed boost and checks the tick before walking',()=>{
  const {g,u,e,step,cast}=scene()
  g.settings.leadAim=true
  Object.assign(e,{x:57.6,y:52,revealed:5})
  cast()
  step(2)
  assert.equal(meteorAim(g,u).pool.length,0)
  g.input.move={x:1,y:0}
  const read=meteorAim(g,u)
  assert.equal(read.pool[0],e)
  step(14)
  assert.ok(Math.abs(u.x-read.origin.x)<1e-6)
  assert.equal(g.fx.some(f=>fallingMeteor(f,g.time)),false)
  step(1)
  assert.equal(meteorWarning(g,e).source.target,e)
})

test('a queued opening admits expiring immunity and checks the shield at the delayed impact',()=>{
  const {g,u,e,step}=scene()
  u.stun=.2
  e.invulnerable=8/30
  e.shield=2000
  e.shieldUntil=.6
  const read=meteorAim(g,u,true)
  assert.equal(read.at,8/30)
  assert.equal(read.pool[0],e)
  assert.equal(firstMeteor(g,u,e).protection,'Shielded')
  const hp=e.hp,hit=firstMeteor(g,u,e,read.at)
  assert.ok(hit.hpLoss>0)
  assert.ok(requestSkill(g,2))
  step(7)
  assert.ok(!meteorWarning(g,e))
  step(1)
  assert.equal(meteorWarning(g,e).at,20/30)
  step(12)
  assert.ok(Math.abs(hp-e.hp-hit.hpLoss)<1e-6)
})

test('overlap uses the latest storm’s next search and discards it when the caster dies',()=>{
  const {g,u,e,step,cast}=scene()
  cast()
  step(47)
  assert.ok(!meteorAim(g,u).pool.length)
  u.cd[2]=0
  cast()
  step(2)
  assert.equal(meteorAim(g,u).index,2)
  assert.equal(meteorAim(g,u).pool[0],e)
  step(13)
  assert.equal(meteorAim(g,u).index,2)
  g.hurt(e,u,1e6,true,true)
  assert.ok(!meteorAim(g,u))
})

function leaping(ticks,distance=3){
  const setup=scene(123),{g,u,e,step}=setup
  Object.assign(u,{x:46,y:50})
  Object.assign(e,{x:50,y:50,hp:10000,max:10000})
  assert.ok(g.cast(e,2,{x:1,y:0,distance}))
  step(ticks)
  return setup
}

test('meteor selection and impact each respect the takeoff tick without consuming a roll',()=>{
  for(const n of [3,4,15,16,17]){
    const {g,u,e,step,cast}=leaping(n)
    const seed=g.seed,rolls=[]
    g.sample=list=>{rolls.push(list.slice());return list[0]}
    const search=meteorAim(g,u,true)
    const read=firstMeteor(g,u,e,search.at)
    assert.equal(search.hint,'Search 1/12 · '+(n>=16?'No target':n>=4?'Lu Bu dodges':'Lu Bu'))
    assert.equal(search.pool.includes(e),n<16)
    if(n>=4)assert.equal(read.protection,'Takeoff dodge')
    assert.equal(g.seed,seed)
    assert.equal(rolls.length,0)
    cast()
    step(2)
    assert.deepEqual(rolls,[search.pool])
    assert.equal(!!meteorWarning(g,e),n<4)
    assert.equal(!!incomingHits(g,e),n<4)
    step(12)
    assert.equal(e.max-e.hp,read.hpLoss??0)
    assert.equal(e.meteorCount??0,n<4?1:0)
  }
})

test('a dodge preserves the first full hit and all twelve pools match through landing and cap',()=>{
  for(const lead of [false,true])for(const distance of [3,5]){
    const {g,u,e,step,cast}=leaping(13,distance)
    g.settings.leadAim=lead
    const rolls=[]
    g.sample=list=>{rolls.push([g.time,list.includes(e)]);return list[0]}
    let search=meteorAim(g,u,true)
    cast()
    for(let i=0;i<stormSearches;i++){
      const expected=i===0||distance===3&&i>=2&&i<6
      assert.equal(search.pool.includes(e),expected,'search '+(i+1))
      step(i===0?2:15)
      assert.deepEqual(rolls[i],[search.at,expected])
      if(i===0)assert.ok(!meteorWarning(g,e))
      if(i===2&&distance===3){
        assert.equal(g.time,1.5)
        assert.equal(meteorWarning(g,e).source.ordinal,1)
      }
      search=meteorAim(g,u)
    }
    assert.equal(search,undefined)
    assert.equal(e.meteorCount??0,distance===3?4:0)
  }
})

test('a soldier replaces an airborne hero on the next search without disclosing a hidden rival',()=>{
  const {g,u,e,step,cast}=leaping(16)
  const m=g.add(1,'minion',{x:47,y:50},3000,1,1)
  m.revealed=2
  const read=()=>meteorAim(g,u,true)
  assert.deepEqual(read().pool,[m])
  e.hiddenUntil=3
  assert.deepEqual(read().pool,[m])
  assert.equal(read().trails.length,0)
  e.hiddenUntil=0
  cast()
  step(2)
  assert.equal(g.fx.find(f=>f.kind==='meteor').target,m)
})

function stormCrossing(id,leaving,active=false){
  const setup=scene(id),{g,u,e,step,cast}=setup
  g.time=20
  g.wave=Infinity
  g.settings.autoAttack=false
  Object.assign(u,{x:46,y:50,nextShop:100})
  Object.assign(e,{x:54+(leaving?-.4:.4),y:50,hp:10000,max:10000,revealed:100,nextShop:100,ranks:[1,1,1]})
  if(active){cast();step(2)}
  const v={x:leaving?1:-1,y:0}
  if(id===537||id===193)assert.ok(g.cast(e,id===537?0:1,v))
  else{
    const m=g.add(0,'minion',{x:e.x+5.5*v.x,y:e.y},5000,1,1)
    e[id===166?'charge':'empowered']=g.time+4
    g.attack(e,m)
    assert.ok(e.staffDash||e.chargeDash)
  }
  const rolls=[]
  g.sample=pool=>{
    rolls.push({at:g.time,eligible:pool.includes(e),x:e.x,origin:u.x})
    return pool[0]
  }
  return {...setup,rolls,v}
}

test('Meteor Storm searches after visible lunges but before walking with either Lead setting',()=>{
  for(const lead of [true,false])for(const id of [166,167,193,537])for(const leaving of [true,false]){
    const {g,u,e,step,rolls,v}=stormCrossing(id,leaving)
    g.settings.leadAim=lead
    u.silence=20.2
    g.input.move=v
    const before=[g.seed,u.x,e.x,u.mana]
    const held=meteorAim(g,u,true)
    assert.deepEqual([g.seed,u.x,e.x,u.mana],before)
    assert.ok(requestSkill(g,2))
    step(3)
    const buffered=g.input.bufferedSkill,queued=meteorAim(g,u,true)
    assert.ok(buffered&&buffered===g.input.bufferedSkill)
    assert.equal(rolls.length,0)
    step(5)
    assert.equal(rolls.length,1)
    const [live]=rolls
    for(const plan of [held,queued]){
      assert.equal(plan.pool.includes(e),live.eligible)
      assert.equal(plan.at,live.at)
      assert.ok(Math.abs(plan.origin.x-live.origin)<1e-7)
      const path=plan.trails.find(t=>t.target===e)
      if(path){
        assert.equal(path.inside,live.eligible)
        assert.ok(Math.abs(path.p.x-live.x)<1e-7)
      }
    }
  }
})

test('an active Storm replaces departing heroes with soldiers and excludes hidden dash paths',()=>{
  for(const leaving of [true,false])for(const hidden of [true,false]){
    const {g,u,e,step,rolls}=stormCrossing(167,leaving,true)
    g.settings.leadAim=false
    const m=g.add(1,'minion',{x:47,y:50},3000,1,1)
    m.revealed=100
    if(hidden){
      e.revealed=0
      e.hiddenUntil=30
    }
    const search=meteorAim(g,u)
    assert.equal(search.pool.length,1)
    assert.ok(search.pool[0]===(leaving||hidden?m:e))
    assert.equal(search.trails.length,hidden?0:1)
    assert.equal(rolls.length,0)
    step(15)
    assert.equal(rolls[0].eligible,!leaving&&!hidden)
    assert.equal(rolls[0].at,search.at)
  }
})
