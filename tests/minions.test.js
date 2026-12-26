import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {clearReport} from '../web/match-ui.js'
import {waveTypes,laneClips,laneAction,waveStats,laneAttackFraction,provokeWave,beginLaneMoves,finishLaneMoves} from '../web/waves.js'

test('all lane and Vanguard animations bind to their own skeletons and can be recycled',()=>{
  const asset=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
  for(const id of [...waveTypes.flatMap(type=>[type+0,type+1]),'vanguard']){
    const {nodes,parts}=asset(id)
    for(const part of parts){
      assert.ok(part.bones.length>0)
      assert.equal(part.bones.length,part.bind.length)
      assert.ok(part.bones.every(k=>nodes[k]))
    }
    const reset=new Set(asset(id+'-run').tracks.map(t=>t.join()))
    for(const name of laneClips(id)){
      const clip=asset(id+'-'+name.toLowerCase())
      assert.ok(clip.tracks.every(t=>reset.has(t.join())),id+' '+name)
      assert.ok(clip.tracks.length>0&&clip.tracks.every(([k])=>nodes[k]))
      const size=clip.tracks.reduce((n,[,prop])=>n+(prop==='quaternion'?4:3),0)
      assert.ok(clip.rows.length>1&&clip.rows.every(r=>r.length===size&&r.every(Number.isFinite)))
    }
  }
})
test('warriors lead each lane and ballistas replace archers after four minutes',()=>{
  const g=new Match(heroes[0])
  g.spawnWave()
  const units=g.units.filter(u=>u.skin)
  assert.equal(units.length,20)
  for(const team of [0,1])for(const lane of [0,1,2]){
    assert.deepEqual(units.filter(u=>u.lane===lane&&u.team===team).map(u=>u.skin),
      (lane===1?['warrior','warrior','archer','wizard']:['warrior','archer','wizard']).map(s=>s+team))
  }
  g.time=240;g.spawnWave()
  const siege=g.units.filter(u=>u.siege)
  assert.equal(siege.length,6)
  const tower=g.units.find(u=>u.kind==='tower'&&u.team)
  g.hurt(tower,siege[0],100)
  assert.equal(siege[0].max-siege[0].hp,65)
})
test('destroying a high ground tower upgrades only the attacking lane',()=>{
  const g=new Match(heroes[0])
  for(const tower of g.units.filter(u=>u.kind==='tower'&&u.team&&u.lane===2))tower.hp=0
  g.spawnWave()
  const enhanced=g.units.filter(u=>u.super)
  assert.equal(enhanced.length,1)
  assert.equal(enhanced[0].team,0)
  assert.equal(enhanced[0].lane,2)
})

test('the first wave leaves at ten seconds and the next one at 43 seconds',()=>{
  const g=new Match(heroes[0])
  g.bot=g.defend=()=>{}
  const count=()=>g.units.filter(u=>u.kind==='minion').length
  g.time=9.9;g.tick(.05)
  assert.equal(count(),0)
  g.tick(.05)
  assert.equal(count(),20)
  assert.equal(g.wave,43)
  g.time=42.99;g.tick(.02)
  assert.equal(count(),40)
  assert.equal(g.wave,76)
})

test('the last high-ground breach keeps one melee super per destroyed lane',()=>{
  const g=new Match(heroes[0])
  const next=(t,team=0,lane=1)=>{
    const start=g.units.length
    g.time=t;g.spawnWave()
    return g.units.slice(start).filter(u=>u.team===team&&u.lane===lane)
  }
  const names=units=>units.map(u=>u.skin)
  assert.deepEqual(names(next(241)),['warrior0','wizard0','ballista0'])
  assert.deepEqual(names(next(604)),['warrior0','wizard0','cannon0'])
  const high=g.defenses.filter(d=>d.team===1&&d.kind==='tower'&&d.tier===1)
  high.find(d=>d.lane===1).hp=0
  const push=next(637)
  assert.deepEqual(names(push),['super0','warrior0','wizard0'])
  assert.ok(push[0].range<3&&push[0].super)
  for(const d of high)d.hp=0
  for(const lane of [0,1,2]){
    const full=next(670,0,lane)
    assert.deepEqual(names(full),names(push))
    assert.equal(full.filter(m=>m.super).length,1)
    assert.ok(!full.some(m=>m.siege))
  }
  assert.deepEqual(names(next(703,1)),['warrior1','wizard1','cannon1'])
})

test('lane bots stage under the outer tower and advance with the opening wave',()=>{
  const g=new Match(heroes[0])
  for(let i=0;i<450;i++)g.tick(1/30)
  const mids=g.heroes.filter(h=>h.lane===1)
  assert.equal(mids.length,2)
  for(const h of mids){
    assert.equal(h.step,4)
    assert.equal(h.hp,h.max)
    assert.equal(h.joinedWave,false)
  }
  for(let i=0;i<150;i++)g.tick(1/30)
  assert.ok(mids.every(h=>!h.joinedWave))
  for(let i=0;i<30;i++)g.tick(1/30)
  assert.ok(mids.every(h=>h.joinedWave))
})

test('warrior swings rotate on attacks and stuns interrupt the animation',()=>{
  const g=new Match(heroes[0])
  g.spawnWave()
  const m=g.units.find(u=>u.skin==='warrior1')
  const clips=Object.fromEntries(laneClips(m.skin).map(name=>[name,true]))
  for(let n=0;n<5;n++){
    g.time=10+n
    g.attack(m,g.player)
    assert.equal(laneAction(m,g.time+.1,clips),'Atk'+[1,2,4][n%3])
    assert.equal(m.windup.release,g.time+.5)
    assert.ok(Math.abs(30*laneAttackFraction(m,m.windup.release)-[15,15,10][n%3])<1e-8)
  }
  m.stun=15
  assert.equal(laneAction(m,14.4,clips),'Stun')
  m.moving=true
  assert.equal(laneAction(m,16,clips),'Run')
  m.speed=5.5
  assert.equal(laneAction(m,16,clips),'Run2')
})

test('Vanguards descend on deployment and respond immediately to combat',()=>{
  const g=new Match(heroes[0])
  g.vanguards[0]=2;g.tempestWaves[0]=true
  g.time=1201;g.spawnWave()
  const d=g.units.find(u=>u.tempest)
  assert.deepEqual(laneClips(d.skin),laneClips('vanguard'))
  const clips=Object.fromEntries(laneClips(d.skin).map(n=>[n,true]))
  d.moving=true
  assert.equal(laneAction(d,1201.2,clips),'Born')
  assert.equal(laneAction(d,1202.3,clips),'Run')
  g.attack(d,g.heroes[5])
  assert.equal(laneAction(d,1201.1,clips),'Atk1')
})

function duel(skin='archer1',range=6){
  const g=new Match(heroes[0])
  g.wave=Infinity;g.bot=g.defend=()=>{}
  const a=Object.assign(g.add(1,'minion',{x:50,y:50},500,80,range),{skin})
  const b=Object.assign(g.add(0,'minion',{x:50+range,y:50},500,80,2),{skin:'warrior0'})
  a.vanguard=skin==='tempest'||skin==='vanguard'
  a.siege=/^(ballista|cannon|siege)/.test(skin)
  g.attack(a,b)
  return {g,a,b}
}

test('lane weapons release on the matching animation frame, scaled to the attack interval',()=>{
  for(const [skin,frame] of [['archer1',9],['ballista0',6],['wizard1',12],['cannon1',7],['siege0',8],['vanguard',11],['tempest',11]]){
    const {g,a,b}=duel(skin)
    const clip=JSON.parse(readFileSync('web/assets/'+(skin==='tempest'?'vanguard':skin)+'-atk1.json'))
    const release={wizard1:400/1300,archer1:233/1300,ballista0:.205,cannon1:.205,vanguard:205/1200,tempest:205/1200}[skin]??frame/(clip.rows.length-2)
    assert.ok(Math.abs(a.windup.release-release)<1e-8,skin)
    assert.ok(Math.abs(laneAttackFraction(a,release)*(clip.rows.length-2)-frame)<1e-8,skin)
    g.tick(release-.01)
    assert.equal(a.windup,g.shots[0],skin)
    assert.equal(a.windup.x,a.x)
    g.tick(.02)
    assert.equal(a.windup,null)
    const speed={archer1:8,wizard1:8,ballista0:15,cannon1:15,vanguard:15,tempest:15}[skin]||30
    const origin=speed===30?.8:0
    assert.equal(g.shots[0].speed,speed)
    assert.ok(Math.abs(g.shots[0].x-a.x-origin-.01*speed)<1e-7)
    const contact=(speed===30?5.2:5)/speed
    g.tick(contact-.011)
    assert.equal(b.hp,b.max)
    g.tick(.002)
    assert.equal(b.hp,b.max-a.atk*(a.vanguard?1:a.siege?1.5:1.2))
  }
})

test('wave deployments use the crossbow lock and keep the link window after the melee and wizard attacks',()=>{
  for(const team of [0,1]){
    const g=new Match(heroes[0])
    g.spawnWave()
    const archer=g.units.find(u=>u.skin==='archer'+team)
    g.attack(archer,g.heroes[5-5*team])
    assert.equal(archer.next,1.3)
    assert.ok(Math.abs(archer.windup.release-.233)<1e-8)
    for(const [type,lock] of [['wizard',1.25],['warrior',.95]]){
      const a=g.units.find(u=>u.skin===type+team)
      const b=g.heroes[5-5*team]
      g.attack(a,b)
      g.time+=lock+4.999
      g.attack(a,b)
      assert.equal(a.swing,1)
      g.time+=lock+5.001
      g.attack(a,b)
      assert.equal(a.swing,0)
    }
  }
})

test('Vanguard waves use the short action and Storm also uses the heavy action',()=>{
  for(const storm of [false,true]){
    const g=new Match(heroes[0])
    g.vanguards[0]=1;g.tempestWaves[0]=storm
    g.spawnWave()
    const a=g.units.find(u=>u.vanguard)
    for(let i=0;i<3;i++){
      const heavy=storm&&i===1
      g.attack(a,g.heroes[5])
      assert.equal(laneAction(a,g.time,{}),heavy?'Atk2':'Atk1')
      assert.ok(Math.abs(a.next-g.time-(heavy?2:1.2))<1e-8)
      assert.ok(Math.abs(a.windup.release-g.time-(heavy?1.4:.205))<1e-8)
      assert.ok(Math.abs(laneAttackFraction(a,a.windup.release)*(heavy?60:36)-(heavy?45:11))<1e-8)
      g.time=a.next
    }
  }
})

test('both wizard rigs match all three cast events and release poses before repeating',()=>{
  const g=new Match(heroes[0])
  g.spawnWave()
  for(const team of [0,1]){
    const a=g.units.find(u=>u.skin==='wizard'+team)
    const b=g.add(1-team,'minion',{x:a.x+5,y:a.y},500,80,2)
    for(const [i,delay] of [.4,.4,.37,.4].entries()){
      g.attack(a,b)
      assert.ok(Math.abs(a.next-g.time-1.3)<1e-8)
      assert.ok(Math.abs(a.windup.release-g.time-delay)<1e-8)
      assert.ok(Math.abs(40*laneAttackFraction(a,a.windup.release)-[12,11,11,12][i])<1e-7)
      assert.equal(laneAttackFraction(a,a.next),1)
      g.time=a.next
    }
  }
})

test('death, stun, lost vision and leaving reach stop the draw but cannot recall a flying arrow',()=>{
  for(const interrupt of ['death','stun','range','vision','target']){
    const {g,a,b}=duel()
    g.tick(.1)
    if(interrupt==='death')g.hurt(g.player,a,9999)
    if(interrupt==='stun')a.stun=1
    if(interrupt==='range')b.x+=2
    if(interrupt==='vision')g.concealed=()=>true
    if(interrupt==='target')b.life++
    g.tick(.1)
    assert.equal(g.shots.length,0)
    assert.equal(a.windup,null)
    assert.equal(b.hp,b.max)
  }
  const {g,a,b}=duel()
  g.tick(.38)
  g.hurt(g.player,a,9999)
  g.tick(.63)
  assert.equal(b.hp,b.max-96)
})

test('melee minions strike at contact and never launch a traveling shot',()=>{
  for(const [skin,at] of [['warrior1',15/30],['super0',9/40]]){
    const {g,b}=duel(skin,2)
    g.tick(at-.01)
    assert.equal(b.hp,b.max)
    g.tick(.01)
    assert.equal(b.hp,b.max-96)
    assert.equal(g.shots.length,0)
  }
})

test('simultaneous lane contacts can trade, while a later or interrupted swing cannot',()=>{
  for(const reverse of [false,true])for(const outcome of ['trade','late','stunned','lost']){
    const {g,a,b}=duel('warrior1',2)
    g.attack(b,a)
    a.hp=b.hp=1
    assert.equal(a.windup.release,b.windup.release)
    if(reverse)g.shots.reverse()
    const tick=1/30
    g.tick(a.windup.release-tick)
    assert.equal(g.shots.length,2)
    if(outcome==='late')b.windup.release+=tick
    if(outcome==='stunned')b.stun=g.time+1
    if(outcome==='lost')g.concealed=u=>u===a
    g.tick(tick)
    assert.equal(a.hp,outcome==='trade'?0:1,outcome)
    assert.equal(b.hp,0,outcome)
    g.tick(tick)
    assert.equal(g.shots.length,0)
    assert.equal(a.hp,outcome==='trade'?0:1,outcome)
  }
})

test('an archer releasing on a lethal contact tick still fires one arrow with only the remaining flight time',()=>{
  for(const reverse of [false,true]){
    const {g,a,b}=duel('archer1',6)
    const release=a.windup.release
    a.hp=1
    g.shots.push({u:b,v:a,life:a.life,x:a.x,y:a.y,speed:30,damage:10,flyAt:release})
    if(reverse)g.shots.reverse()
    g.tick(release+.01)
    assert.equal(a.hp,0)
    assert.equal(g.shots.length,1)
    const [arrow]=g.shots
    assert.ok(arrow.u===a&&Math.abs(arrow.x-a.x-.01*arrow.speed)<1e-7)
    const remaining=(b.x-arrow.x-arrow.hitRadius)/arrow.speed
    g.tick(remaining-.01)
    assert.equal(b.hp,b.max)
    g.tick(.01)
    assert.equal(g.shots.length,0)
    assert.equal(b.hp,b.max-96)
  }
})

test('the second Tempest animation holds the shot through its long backswing',()=>{
  const {g,a,b}=duel('tempest')
  g.tick(1)
  a.interval=.8
  g.attack(a,b)
  const release=.8*1400/2000
  assert.equal(a.swing,1)
  assert.ok(Math.abs(a.windup.release-g.time-release)<1e-10)
  g.tick(.55)
  assert.ok(a.windup)
  g.tick(.05)
  assert.equal(a.windup,null)
  assert.ok(g.shots[0].x>a.x)
  g.tick(.3)
  assert.equal(b.hp,b.max-2*a.atk)
})

test('Objectives offers the closest visible enemy per lane and respects signal cooldown',()=>{
  const g=new Match(heroes[0])
  g.spawnWave()
  const [far,near,hidden]=g.units.filter(u=>u.kind==='minion'&&u.team===1&&u.lane===2)
  g.concealed=u=>u!==far&&u!==near
  Object.assign(far,{x:60,y:40})
  Object.assign(near,{x:30,y:70})
  Object.assign(hidden,{x:10,y:90})
  const html=clearReport(g)
  assert.equal(html.match(/data-rally/g).length,1)
  assert.ok(html.includes('wave-'+g.units.indexOf(near)+'"'))
  assert.match(html,/Clear Farm Lane wave/)
  g.call={ready:g.time+1}
  assert.match(clearReport(g),/disabled/)
  near.hp=far.hp=0
  assert.equal(clearReport(g),'')
})

import {marchSpeed,laneStride} from '../web/waves.js'

test('all 14 walking rigs keep their run phase when slowed, displaced or changing speed',()=>{
  const g=new Match(heroes[0])
  const east={x:1,y:0}
  for(const type of waveTypes)for(const team of [0,1]){
    const id=type+team
    const clips=Object.fromEntries(laneClips(id).filter(k=>k.startsWith('Run')).map(k=>
      [k,JSON.parse(readFileSync('web/assets/'+id+'-'+k.toLowerCase()+'.json'))]))
    const lane=team?1:2
    const u=Object.assign(g.add(team,'minion',{x:50,y:50},100,60,3),{squad:{},skin:id,lane,speed:marchSpeed(lane,0)})
    g.walk(u,east,.1)
    const {seconds,weight}=laneStride(u,clips)
    assert.ok(Math.abs(seconds-.1*(lane===1?1:1.1))<1e-8)
    assert.equal(weight,0)
    u.slow=1
    g.walk(u,east,.1)
    const slower=laneStride(u,clips)
    assert.ok(Math.abs(slower.seconds-seconds*1.55)<1e-8)
    u.x+=5
    assert.deepEqual(laneStride(u,clips),slower)
    for(const [at,mix] of [[840,.5],[1080,1]]){
      u.speed=marchSpeed(lane,at)
      const stride=laneStride(u,clips)
      assert.equal(stride.seconds,slower.seconds)
      if(clips.Run2){
        assert.ok(Math.abs(stride.weight-mix)<1e-8)
        const phase=(clip,age)=>age*clip.rate/(clip.rows.length-1)
        assert.ok(Math.abs(phase(clips.Run2,stride.fastSeconds)-phase(clips.Run,stride.seconds))<1e-8)
      }else assert.equal(stride.weight,0)
    }
  }
})

test('lane armor, magic resistance and attack power differ on both teams and persist after four minutes',()=>{
  for(const time of [10,240]){
    const g=new Match(heroes[0])
    g.time=time
    g.spawnWave()
    for(const m of g.units.filter(v=>v.skin)){
      assert.equal(m.baseDefense.armor,m.lane===1?360:180)
      assert.equal(m.baseDefense.resist,m.lane===0?60:0)
      const melee=m.skin.startsWith('warrior')
      const base=m.lane===0?(melee?80:120):(melee?60:90)
      const growth=time===10?0:melee?7:11
      assert.equal(m.atk,m.siege?210:base+growth)
      if(m.siege)assert.equal(m.interval,1/1.2)
    }
  }
})

test('ordinary and siege minions trade with separate damage multipliers before armor',()=>{
  const g=new Match(heroes[0])
  g.time=600
  g.spawnWave()
  const mid=g.units.filter(v=>v.skin&&v.lane===1)
  const target=mid.find(v=>v.team)
  for(const m of mid.filter(v=>!v.team)){
    const before=target.hp
    g.hurt(m,target,160)
    assert.equal(before-target.hp,m.siege?150:120)
  }
})

test('infantry use the two opening health pools and grow on half-minute boundaries',()=>{
  const hp=(type,time,lane=2)=>waveStats(type,lane,time).hp
  for(const [type,open,mid,next,normal] of [
    ['warrior',1694,1355,1768,2009],['wizard',1394,1115,1454,1652],['archer',1394,1115,1454,1652]
  ]){
    assert.equal(hp(type,10),open)
    assert.equal(hp(type,59.99,0),open)
    assert.equal(hp(type,10,1),mid)
    assert.equal(hp(type,60-1e-10),next)
    assert.equal(hp(type,89.99),next)
    assert.ok(hp(type,90)>next)
    assert.equal(hp(type,240,1),normal)
    assert.equal(hp(type,240),normal)
  }
})

test('the first ballista and cannon have distinct starting values and late growth changes at 15 and 20 minutes',()=>{
  for(const [type,time,hp,attack] of [
    ['ballista',240,3756,210],['cannon',600,6315,240],['warrior',600,2813,79],
    ['wizard',900,2862,134],['wizard',1200,3812,184],['wizard',1260,4118,202],
    ['super',240,3160,631],['super',600,4966,733]
  ]){
    const unit=waveStats(type,2,time)
    assert.deepEqual([unit.hp,unit.attack],[hp,attack])
  }
})

test('the early wave damage boost affects other soldiers only and follows the spawn',()=>{
  const g=new Match(heroes[0])
  g.time=10
  g.spawnWave()
  const a=g.units.find(m=>m.skin==='warrior0'&&m.lane===1)
  const b=g.units.find(m=>m.skin==='warrior1'&&m.lane===1)
  g.time=241
  g.hurt(a,b,160)
  assert.equal(b.max-b.hp,132)
  const neutral=g.add(1,'wild',a,1000,0,2)
  g.hurt(a,neutral,160)
  assert.equal(neutral.max-neutral.hp,160)
})

test('mirrored lane opponents enter attack reach together regardless of deployment order',()=>{
  for(const first of [0,1])for(const [skin,range] of [['warrior',2.2],['archer',6]]){
    const g=new Match(heroes[0])
    g.wave=Infinity
    g.heroBot=()=>{}
    const troops=[first,1-first].map(team=>{
      // Walking just one troop would put the stationary opponent in reach.
      const x=50+(team?1:-1)*(range+.08)/2
      const m=g.add(team,'minion',{x,y:50},1000,50,range)
      return Object.assign(m,{lane:1,squad:{},skin:skin+team})
    })
    g.tick(1/30)
    assert.ok(troops.every(m=>m.moving&&!m.windup))
    assert.ok(Math.abs(troops[0].x+troops[1].x-100)<1e-8)
    g.tick(1/30)
    for(const [i,m] of troops.entries()){
      assert.equal(m.attackAt,2/30)
      assert.equal(m.windup?.v,troops[1-i])
    }
  }
})

test('a pursuer uses the old position while its target turns to retaliate against a hero',()=>{
  const g=new Match(heroes[0],{autoAttack:false})
  g.wave=Infinity
  g.heroBot=()=>{}
  Object.assign(g.player,{x:50,y:46})
  const enemy=g.add(1,'minion',{x:50,y:50},1000,50,2.2)
  const ally=g.add(0,'minion',{x:55,y:50},1000,50,2.2)
  provokeWave(g,g.player,g.heroes[5])
  g.tick(1/30)
  assert.equal(enemy.focusedLife,g.player.life)
  assert.ok(enemy.y<50&&enemy.x===50)
  assert.ok(ally.x<55&&ally.y===50)
  g.player.hiddenUntil=10
  g.tick(1/30)
  assert.ok(!enemy.retaliation&&!enemy.focusedLife)
  assert.ok(enemy.x>50)
})

test('a troop swept before its scheduled walk stays at the defeat point',()=>{
  const g=new Match(heroes[0])
  const m=g.add(0,'minion',{x:50,y:50},1000,50,2.2)
  const foe=g.add(1,'minion',{x:55,y:50},1000,50,2.2)
  beginLaneMoves(g)
  g.bot(m,1/30)
  g.hurt(foe,m,10000,false,true)
  finishLaneMoves(g,1/30)
  assert.ok(!m.hp&&m.x===50&&!m.moving)
  // Direct bot calls outside a match step remain immediate.
  const next=g.add(0,'minion',{x:50,y:50},1000,50,2.2)
  g.bot(next,1/30)
  assert.ok(next.x>50)
})
