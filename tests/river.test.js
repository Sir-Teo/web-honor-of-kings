import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {riverTick,bossName,stormTick} from '../web/river.js'
import {bossQuote,bossRewards} from '../web/river-income.js'
import {smiteThreshold} from '../web/common.js'
import {statusList} from '../web/status-list.js'
import {lightning} from '../web/river.js'
import {open} from '../web/nav.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const match=()=>{
  const g=new Match(heroes[0])
  g.bot=()=>{};g.wave=Infinity
  g.time=239;g.tick(.9)
  assert.ok(g.bosses.every(b=>!b.hp))
  g.tick(.1)
  assert.ok(g.bosses.every(b=>b.hp&&open(b.x,b.y)))
  return g
}
test('river phases use their own 5v5 spawns and reset aim on arrival',()=>{
  const g=match()
  assert.deepEqual(g.bosses.map(b=>b.spawn),[{x:33.3126,y:29.0063},{x:66.4324,y:71.3243}])
  for(const b of g.bosses)b.face={x:0,y:1}
  g.time=600
  for(const b of g.bosses){
    riverTick(g,b,0)
    assert.ok(b.dark&&open(b.x,b.y))
    assert.deepEqual(b.face,b.homeFace)
    assert.ok(Math.abs(b.face.x)>.6)
  }
  assert.deepEqual(g.bosses.map(b=>b.spawn),[{x:33.318,y:28.9991},{x:66.4595,y:71.3063}])
  assert.deepEqual(g.pits,[{x:33.3964,y:28.9631},{x:66.2927,y:71.1461}])
  for(const pit of g.pits)assert.ok(open(pit.x,pit.y))
})
test('an idle boss ignores bot destinations and waits for an attack before retargeting',()=>{
  for(const team of [0,1]){
    const g=match(),[b]=g.bosses
    const junglers=g.heroes.filter(u=>u.hero.lane==='Jungle')
    const near=junglers.find(u=>u.team===team),far=junglers.find(u=>u.team!==team)
    Object.assign(near,b.spawn,{x:b.x+1,camp:b})
    Object.assign(far,b.spawn,{x:b.x-10,camp:b})
    Object.assign(g.player,b.spawn)
    g.tick(1/30)
    assert.ok(!b.aggro&&!b.monsterStrike&&!b.slam&&!b.special)
    g.hurt(near,b,100)
    g.tick(1/30)
    assert.equal(b.aggro?.team,team)
    assert.ok(b.monsterStrike?.v===near)
    far.x=b.x
    g.tick(1/30)
    assert.ok(b.aggro===near)
    near.x=b.x+b.range+1
    g.tick(1/30)
    assert.ok(b.aggro===far)
    assert.ok(b.monsterStrike?.v===near)
  }
})
test('boss and Vanguard motion tracks bind to APK skeletons',()=>{
  const read=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
  for(const id of ['tyrant','overlord','vanguard','storm']){
    const {nodes,parts}=read(id)
    for(const part of parts)assert.ok(part.bones.every(k=>nodes[k]))
    for(const key of ['idle','atk1',...(id==='storm'?['born','atk2','spell2']:[]),id==='vanguard'?'run':'spell1']){
      const {tracks,rows}=read(id+'-'+key)
      assert.ok(tracks.length>0&&tracks.every(([k])=>nodes[k]))
      assert.ok(rows.length>1&&rows.every(r=>r.every(Number.isFinite)))
    }
  }
})
test('Smite secures Overlord and grants two complete waves to the winning team',()=>{
  const g=match(),[b]=g.bosses,p=g.player
  Object.assign(p,b.spawn,{common:'smite'})
  b.hp=1400
  assert.ok(g.useCommon(p))
  assert.equal(b.hp,0)
  assert.equal(b.deadUntil,480)
  for(let i=0;i<3;i++){
    const start=g.units.length
    g.spawnWave()
    const units=g.units.slice(start)
    assert.equal(units.filter(u=>u.team).length,9)
    const dragons=units.filter(u=>u.vanguard)
    assert.deepEqual(dragons.map(u=>u.lane),i===2?[]:[0,1,2])
    if(!i){
      const d=dragons[0]
      g.hurt(g.defenses.find(v=>v.kind==='tower'&&v.team),d,100)
      assert.equal(d.hp,d.max-50)
    }
  }
  g.time=480;riverTick(g,b,.01);assert.equal(b.hp,b.max)
})
test('Reign chains to three targets with a per-hero cooldown and expires',()=>{
  const g=match(),p=g.player,b=g.bosses[1]
  g.hurt(p,b,b.max,false,true)
  for(const h of g.heroes)assert.equal(!!h.reign,!h.team)
  const wave=[1,2,3,4].map(x=>g.add(1,'minion',{x:40+x,y:40},1000,0,0))
  const hit=()=>{g.hurt(p,wave[0],1);g.tick(.03)}
  hit()
  assert.deepEqual(wave.map(m=>m.hp),[909,910,910,1000])
  hit();assert.equal(wave[1].hp,910)
  g.time+=3;hit();assert.equal(wave[1].hp,820)
  g.time=p.reign;hit();assert.equal(wave[1].hp,820)
})
test('Tyrant telegraphs a dodgeable slam and ten-minute phase cancels pending damage',()=>{
  const g=match(),b=g.bosses[1],p=g.player
  Object.assign(p,b.spawn)
  g.hurt(p,b,100);b.slam=g.time
  riverTick(g,b,.01)
  assert.equal(b.action,'Spell1')
  p.x+=7;g.tick(1.51)
  assert.equal(p.stun,0)
  g.time=569.5;b.slam=g.time;riverTick(g,b,.01)
  g.tick(.6);g.tick(.6)
  assert.equal(p.stun,0)
  assert.equal(b.hp,0)
  g.time=599.5;g.tick(.5)
  assert.equal(b.hp,b.max)
  assert.deepEqual(g.bosses.map(bossName),['Shadow Overlord','Dark Tyrant'])
})
test('nearby boss swings, slams, kills and lightning trigger their APK events',()=>{
  const g=match(),cues=[],p=g.player
  g.onSound=k=>cues.push(k)
  for(const b of g.bosses){
    Object.assign(p,b.spawn)
    g.hurt(p,b,1);riverTick(g,b,.01)
    b.slam=g.time;riverTick(g,b,.01)
    assert.ok(!b.impact&&b.monsterStrike)
    g.time=b.busy;riverTick(g,b,.01)
    g.hurt(p,b,2*b.max,false,true)
    assert.deepEqual(cues.splice(0),['attack','impact','slam','dead'].map(k=>b.buff+'-'+k))
  }
  const m=g.add(1,'minion',p,500,0,0)
  g.hurt(p,m,1);g.tick(.03)
  assert.ok(cues.includes('reign'))
})

test('at 20 minutes only the Tempest Dragon remains and pending boss attacks are cancelled',()=>{
  const g=match(),old=g.bosses,p=g.player
  g.time=1169
  g.tick(.5)
  Object.assign(p,old[1].spawn)
  g.hurt(p,old[1],1)
  old[1].slam=g.time
  riverTick(g,old[1],.01)
  g.tick(.5)
  g.tick(.6)
  assert.equal(p.stun,0)
  assert.ok(old.every(b=>!b.hp))
  g.time=1195.5;g.tick(.5)
  assert.ok(g.pits.includes(g.storm.spawn))
  assert.equal(g.storm.hp,0)
  const chosen=g.storm.spawn
  g.time=1199.5;g.tick(.5)
  assert.deepEqual(g.units.filter(u=>u.boss),[g.storm])
  assert.equal(g.storm.action,'Idle')
  assert.equal(g.storm.spawn,chosen)
  assert.ok(g.pits.includes(g.storm.spawn))
  assert.ok(g.storm.hp&&old.every(b=>!b.hp))
  g.hurt(p,g.storm,1e6)
  assert.equal(g.objectives.at(-1).name,'Tempest Dragon')
  assert.equal(g.storm.deadUntil,g.time+180)
  g.time=g.storm.deadUntil-.5
  g.tick(.25)
  assert.equal(g.storm.hp,0)
  g.tick(.25)
  assert.equal(g.storm.hp,g.storm.max)
  assert.equal(g.storm.action,'Idle')
})

test('Storm Awakening gives gold, independent shields and timed lightning without striking buildings',()=>{
  const g=match(),p=g.player,b=g.storm,e=g.heroes[5]
  g.time=1229;g.tick(1)
  const before=g.heroes.map(h=>[h.gold,h.xp])
  g.hurt(p,b,1e6)
  g.heroes.forEach((h,i)=>assert.deepEqual([h.gold-before[i][0],h.xp-before[i][1]],
    h.team?[0,0]:h===p?[170,360]:[100,300]))
  const initial=Math.round(p.max*.215)
  assert.equal(p.stormShield,initial)
  Object.assign(p,{x:50,y:50,shield:100,shieldUntil:1400})
  Object.assign(e,{x:52,y:50})
  const m=g.add(1,'minion',p,1000,0,0)
  const d=g.add(1,'tower',p,1000,0,0)
  d.next=Infinity
  g.tick(.1)
  assert.ok(Math.abs(e.hp-e.max*.98)<1e-8)
  assert.equal(m.hp,800)
  assert.equal(d.hp,1000)
  assert.ok(!(e.slow>g.time))
  g.hurt(e,p,100)
  assert.equal(p.shield,100)
  // The defeat XP levels this hero after the initial shield was granted.
  assert.equal(p.level,2)
  assert.equal(p.stormShield,initial-100)
  Object.assign(p,{x:60,y:60})
  g.tick(5.1)
  assert.equal(p.stormShield,Math.round(p.max*.215))
  g.time=p.stormUntil
  g.tick(.1)
  assert.equal(p.stormShield,0)
})

test('three Tempest Vanguard waves disrupt each tower once per Vanguard',()=>{
  const g=match(),p=g.player
  g.time=1200;g.tick(.1)
  g.hurt(p,g.storm,1e6)
  for(let i=0;i<4;i++){
    const start=g.units.length
    g.spawnWave()
    const wave=g.units.slice(start).filter(m=>m.tempest)
    assert.equal(wave.length,i===3?0:3)
    if(!i){
      const tower=g.defenses.find(u=>u.kind==='tower'&&u.team&&u.tier===3)
      g.landShot({u:wave[0],v:tower,damage:50,laneType:'tempestHeavy',release:g.time})
      const end=tower.stun
      assert.equal(end,g.time+3.2)
      g.time++
      g.landShot({u:wave[0],v:tower,damage:50,laneType:'tempestHeavy',release:g.time})
      assert.equal(tower.stun,end)
    }
  }
})

test('Primal Bond reduces boss damage and striking the Tempest Dragon cuts healing by 90% for one second',()=>{
  const g=match(),p=g.player
  g.time=1150;g.tick(.1)
  g.hurt(p,g.bosses[0],1e6)
  const boss=g.bosses[1]
  g.hurt(p,boss,1000)
  assert.equal(boss.hp,boss.max-400*600/810)
  g.time=1200;g.tick(.1)
  g.hurt(g.storm,p,1500)
  assert.ok(!p.wounded)
  const hp=p.hp
  g.hurt(p,g.storm,1000)
  assert.equal(p.wounded,g.time+1)
  assert.equal(g.storm.hp,g.storm.max-400*600/1000)
  p.common='heal'
  g.useCommon(p)
  assert.equal(p.hp,hp+.015*p.max)
  g.time=p.wounded;p.commonReady=0
  g.useCommon(p)
  assert.equal(p.hp,hp+.015*p.max+.15*p.max)
})

test('Storm Awakening is a separate damage source and does not trigger attack equipment',()=>{
  const g=match(),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:51,y:50,stormUntil:330,stormBolt:240,weapons:new Set([1159,1128,11210])})
  const hp=p.hp
  stormTick(g,e)
  assert.equal(p.hp,hp-p.max*.02)
  assert.ok(!(p.slow>g.time))
  assert.equal(g.incoming.at(-1).cause,'Storm Awakening')
  assert.equal(g.incoming.at(-1).type,'true')
  assert.ok(!e.tempestCount&&!e.frostbiteReady&&!p.freezeCount&&!p.imperil)
  g.hurt(e,p,10)
  assert.equal(e.tempestCount,1)
  assert.equal(p.freezeCount,1)
  assert.ok(e.frostbiteReady>g.time&&p.imperil>g.time)
})

test('river payouts and Primal Bond follow the slain boss, Smite and its preview agree',()=>{
  for(const [t,index,last,team,damage] of [
    [240,0,[34,120],[20,100],750],[240,1,[45,26],[27,22],750],
    [600,0,[51,360],[30,300],600],[600,1,[136,162],[80,135],600]
  ]){
    const g=match(),p=g.player
    g.time=t
    for(const b of g.bosses)riverTick(g,b,0)
    const before=g.heroes.map(h=>[h.gold,h.xp])
    g.heroes[2].hp=0
    const boss=g.bosses[index],next=g.bosses[1-index]
    g.hurt(p,boss,1e6)
    for(const [i,h] of g.heroes.entries()){
      assert.deepEqual([h.gold-before[i][0],h.xp-before[i][1]],h.team?[0,0]:h===p?last:team)
      assert.equal(smiteThreshold(h,next,t),h.team?1500:damage)
    }
    const bond=statusList(g).find(s=>s.key==='primalUntil')
    assert.equal(bond.end,t+90)
    assert.ok(bond.icon.endsWith(boss.buff+(t===240?'':'-dark')+'.png'))
    assert.match(bond.detail,t===240?/50%/:/60%/)
    Object.assign(p,next.spawn,{common:'smite'})
    next.hp=damage
    assert.ok(g.useCommon(p,{smiteUnit:next}))
    assert.equal(next.hp,0)
    assert.equal(smiteThreshold(p,next,t+90),1500)
  }
})

test('Tyrant grows in value during a single life and quotes personal XP for either finish',()=>{
  for(const local of [true,false]){
    const g=match(),p=g.player,a=g.heroes[1],b=g.bosses[1],start=b.max
    g.heroes[6].level=3
    const quote=()=>bossQuote(g,b.buff,b.dark,g.time)
    g.time=269.99
    assert.deepEqual(quote(),{team:'27g · 30.8 XP',last:'45g · 36.4 XP'})
    const gold=p.gold,xp=p.xp
    g.tick(.01)
    assert.equal(b.max,start)
    assert.deepEqual(quote(),{team:'30g · 35 XP',last:'51g · 42 XP'})
    g.hurt(local?p:a,b,1e6)
    // A simultaneous passive tick also pays 3 gold and 4 XP before catch-up.
    assert.equal(p.gold-gold-3,local?51:30)
    assert.ok(Math.abs(p.xp-xp-5.6-(local?42:35))<1e-8)
    assert.deepEqual(g.fx.filter(f=>f.kind==='gold').map(f=>f.text),[local?'+51g':'+30g'])
    p.level=15
    assert.deepEqual(quote(),{team:'30g',last:'51g'})
  }
})

test('practice clamps to the first or final playable reward and a minion cannot trigger a payout',()=>{
  assert.deepEqual(bossRewards('tyrant',false,0),bossRewards('tyrant',false,240))
  assert.deepEqual(bossRewards('tyrant',false,600),{team:{gold:57,xp:71},last:{gold:96,xp:85}})
  assert.deepEqual(bossRewards('overlord',true,0),bossRewards('overlord',true,600))
  const g=match(),b=g.bosses[0],m=g.add(0,'minion',b,2000,5,1)
  const before=g.heroes.map(h=>[h.gold,h.xp])
  g.hurt(m,b,1e6)
  assert.equal(b.hp,b.max)
  assert.deepEqual(g.heroes.map(h=>[h.gold,h.xp]),before)
})

test('early Primal Bond lasts through a pit change with its original rate',()=>{
  const g=match(),p=g.player
  g.time=560
  g.hurt(p,g.bosses[0],1e6)
  g.time=600
  const target=g.bosses[1]
  riverTick(g,target,0)
  assert.ok(target.dark)
  g.hurt(p,target,1000)
  assert.ok(Math.abs(target.max-target.hp-500*600/810)<1e-8)
  g.time=650
  g.hurt(p,target,1000)
  assert.ok(Math.abs(target.max-target.hp-1500*600/810)<1e-8)
})

test('Dark Tyrant scales lightning by target and level, with four units per bounce and speed outside combat',()=>{
  const g=match(),p=g.player,b=g.bosses[1]
  g.time=600
  riverTick(g,b,0)
  Object.assign(p,{level:10,x:50,y:50})
  const base=g.walkSpeed(p)
  g.hurt(p,b,1e6)
  assert.ok(Math.abs(g.walkSpeed(p)/base-1.1)<1e-8)
  const status=()=>statusList(g).find(s=>s.key==='reign')
  assert.match(status().detail,/360 .*600 .*\+10%/)
  const target=g.heroes[5]
  Object.assign(target,{x:40,y:50})
  g.add(1,'minion',{x:44,y:50},2000,0,0)
  const far=g.add(1,'minion',{x:48.1,y:50},2000,0,0)
  const hits=[]
  g.hurt=(u,v,n,magic)=>hits.push([v===target?'hero':v.x,n,magic])
  lightning(g,p,target)
  assert.deepEqual(hits,[['hero',360,true],[44,600,true]])
  assert.equal(far.hp,2000)
  g.time+=5
  assert.ok(Math.abs(g.walkSpeed(p)/base-1.15)<1e-8)
  assert.match(status().detail,/\+15%/)
  g.time=p.reign
  assert.equal(g.walkSpeed(p),base)
  assert.equal(status(),undefined)
})

test('a late hit after a kill or departure cannot reacquire a defeated boss',()=>{
  for(const kill of [true,false]){
    const g=match(),p=g.player,b=g.bosses[0]
    g.hurt(p,b,1,false,true)
    assert.equal(b.aggro,p)
    if(kill)g.hurt(p,b,1e6,false,true)
    else {g.time=570;riverTick(g,b,0)}
    const before=[p.gold,p.xp,g.objectives.length]
    assert.equal(b.hp,0)
    g.hurt(p,b,100,false,true)
    assert.equal(b.aggro,null)
    assert.equal(b.threat,null)
    assert.deepEqual([p.gold,p.xp,g.objectives.length],before)
  }
})

test('a stolen boss pays the finisher once, on top of each ally’s normal reward',()=>{
  for(const team of [0,1]){
    const g=match(),b=g.bosses[1]
    const [killer,ally]=g.heroes.filter(u=>u.team===team),[a,c]=g.heroes.filter(u=>u.team!==team)
    const before=g.heroes.map(u=>u.gold)
    g.hurt(a,b,5600,true)
    g.hurt(c,b,4800,true)
    g.hurt(ally,b,2600,true)
    g.hurt(killer,b,1e6,true)
    g.hurt(killer,b,1e6,true)
    assert.equal(g.objectives.length,1)
    assert.equal(g.objectives[0].steal,60)
    assert.equal(g.objectives[0].by,killer.hero.name)
    for(const [i,h] of g.heroes.entries())
      assert.equal(h.gold-before[i],h===killer?105:h.team===team?27:0)
  }
})

test('the steal threshold uses net boss damage, discounts healing and clears on a new life',()=>{
  for(const [fraction,heal,bonus] of [[0,0,0],[.5,0,0],[.51,0,60],[.6,.1,0],[.7,.1,60],[.9,1,0]]){
    const g=match(),b=g.bosses[0],p=g.player,e=g.heroes[5],gold=p.gold
    g.hurt(e,b,b.max*fraction,false,true)
    if(heal){
      const hp=b.hp
      riverTick(g,b,1/30)
      assert.equal(b.hp,hp)
      g.time+=1/30
      riverTick(g,b,heal*10)
      assert.ok(Math.abs(b.hp-Math.min(b.max,hp+b.max*heal))<1e-8)
    }
    g.hurt(p,b,1e6,true)
    assert.equal(p.gold-gold,34+bonus)
    assert.equal(g.objectives[0].steal,bonus||undefined)
    g.time=b.deadUntil
    riverTick(g,b,0)
    g.hurt(p,b,1e6,true)
    assert.equal(g.objectives[1].steal,undefined)
  }
})

test('Smite can steal each phase and a blocked hit never contributes to a steal',()=>{
  for(const [at,index,reward] of [[240,0,34],[240,1,45],[600,0,51],[600,1,136],[1200,0,170]]){
    const g=match(),p=g.player,e=g.heroes[5]
    g.time=at-.05
    g.tick(.05)
    const b=g.bosses[index],gold=p.gold
    Object.assign(p,b.spawn,{common:'smite'})
    b.invulnerable=g.time+1
    g.hurt(e,b,1e6,true)
    assert.equal(b.contest,undefined)
    b.invulnerable=0
    g.hurt(e,b,b.hp-1000,false,true)
    assert.ok(g.useCommon(p,{smiteUnit:b}))
    assert.equal(b.hp,0)
    assert.equal(p.gold-gold,reward+60)
    assert.equal(g.objectives.at(-1).steal,60)
    assert.equal(g.fx.filter(f=>f.curve==='kill'&&f.text==='+'+(reward+60)+'g').length,1)
  }
})

test('Reign reserves one discharge for simultaneous hits and never follows a replaced life',()=>{
  for(const mode of ['normal','victim','attacker']){
    const g=new Match(heroes[0],{autoAttack:false}),p=g.player
    Object.assign(p,{x:50,y:50,reign:10,boltReady:0})
    g.wave=Infinity;g.bot=g.defend=()=>{}
    const one=g.add(1,'minion',{x:52,y:50},5000,0,0)
    const two=g.add(1,'minion',{x:56,y:50},5000,0,0)
    const tile=()=>statusList(g).find(s=>s.key==='reign')
    assert.deepEqual(tile().label,['Reign 10s','Bolt ready'])
    for(const v of [one,two,one])g.hurt(p,v,1)
    assert.equal(g.queue.length,1)
    if(mode==='victim')one.life++
    if(mode==='attacker')p.life++
    g.tick(1/30)
    const arcs=g.fx.filter(f=>f.reign)
    if(mode!=='normal'){
      assert.equal(arcs.length,0)
      assert.equal(p.boltReady,0)
      continue
    }
    assert.deepEqual(arcs.map(f=>[f.p.x,f.end.x,f.duration,f.height,f.endHeight]),[
      [50,52,.3,1.5,1.5],[52,56,.3,1.5,1.5]
    ])
    assert.deepEqual(tile().label,['Reign 10s','Bolt in 3.0s'])
    g.time=p.boltReady-1/30
    assert.equal(tile().label[1],'Bolt in 0.1s')
    g.time=p.boltReady
    assert.equal(tile().label[1],'Bolt ready')
    p.boltReady=p.reign
    assert.equal(tile().label[1],'Bolt spent')
  }
})

test('seeking a Reign discharge restores the actors and the original cooldown without retaining live references',()=>{
  const g=new Match(heroes[0],{autoAttack:false}),p=g.player,[v,a]=g.heroes.slice(5)
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(p,{x:50,y:50,reign:15,darkReign:true,boltReady:0})
  for(const [i,u] of [v,a].entries())Object.assign(u,{x:52+3*i,y:50,revealed:5})
  beginRecording(g)
  captureFrame(g,true)
  g.hurt(p,v,10)
  for(let i=0;i<17;i++){
    g.tick(1/30)
    captureFrame(g,true)
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const time of [.1,.5,0,.1]){
    seek(time,0)
    const arcs=game.fx.filter(f=>f.reign)
    assert.equal(arcs.length,time===.1?2:0)
    assert.equal(game.player.boltReady,time?91/30:0)
    assert.equal(game.player.reign,15)
    assert.equal(game.player.darkReign,true)
    if(!arcs.length)continue
    assert.equal(arcs[0].owner,game.player)
    assert.equal(arcs[0].target,game.heroes[5])
    assert.equal(arcs[1].owner,game.heroes[5])
    assert.equal(arcs[1].target,game.heroes[6])
    assert.notEqual(arcs[1].owner,v)
  }
})

test('boss growth applies on arrival and defenses distinguish physical, magic and pure hits',()=>{
  const g=match(),p=g.player,[a,b]=g.bosses
  const stats=()=>g.bosses.map(u=>[u.max,u.atk,u.baseDefense.armor,u.baseDefense.resist])
  const at=t=>{g.time=t;for(const u of g.bosses)riverTick(g,u,0)}
  assert.deepEqual(stats(),[[14636,284,210,150],[14636,290,210,150]])
  g.hurt(p,b,810)
  assert.equal(b.max-b.hp,600)
  g.hurt(p,b,750,true)
  assert.equal(b.max-b.hp,1200)
  g.hurt(p,b,100,false,true)
  assert.equal(b.max-b.hp,1300)
  g.hurt(p,a,1e6)
  at(480)
  assert.deepEqual(stats(),[[22053,397,210,150],[14636,290,210,150]])
  assert.equal(b.max-b.hp,1300)
  at(600)
  assert.deepEqual(stats(),[[52250,941,210,150],[54340,770,210,150]])
  for(const u of g.bosses)g.hurt(p,u,1e6)
  at(810)
  assert.deepEqual(stats(),[[53214,958,210,150],[55342,784,210,150]])
})

test('Wounded refreshes only on real damage to the dragon and respects Purify and Imperil',()=>{
  const g=match(),p=g.player
  g.time=1200;g.tick(.1)
  const b=g.storm
  p.imperil=g.time+4
  g.hurt(p,b,0)
  assert.ok(!p.wounded)
  p.purifyUntil=g.time+.1
  g.hurt(p,b,100)
  assert.ok(!p.wounded)
  g.time=p.purifyUntil
  g.hurt(p,b,100,true)
  assert.ok(statusList(g).some(s=>s.key==='wounded'&&s.detail.includes('10% of normal')))
  const initial=p.wounded
  g.time+=.5
  g.hurt(p,b,100,false,true)
  assert.equal(p.wounded,initial+.5)
  g.time=initial
  g.hurt(b,p,100)
  assert.equal(p.wounded,initial+.5)
  g.time=p.wounded
  assert.ok(!statusList(g).some(s=>s.key==='wounded'))
  assert.ok(statusList(g).some(s=>s.key==='imperil'&&s.detail.includes('65% of normal')))
})

test('replay seeking restores simultaneous Thunder and cast positions across contact',()=>{
  const g=match(),p=g.player,[b]=g.bosses
  Object.assign(p,{x:b.x+3,y:b.y})
  beginRecording(g)
  captureFrame(g,true)
  g.time=241
  Object.assign(b,{aggro:p,slam:g.time,special:g.time+10})
  riverTick(g,b,0)
  g.hurt(p,b,100)
  captureFrame(g,true)
  const {at,x}=b.retaliation
  p.x+=3
  g.time=at
  riverTick(g,b,0)
  captureFrame(g,true)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const t of [241,at,240,241]){
    seek(t,0)
    const [actor]=game.bosses
    if(t===240){assert.ok(!actor.retaliation);continue}
    assert.equal(actor.retaliation.x,x)
    assert.equal(actor.retaliation.hit,t===at)
    assert.equal(actor.impact.kind,'slam')
  }
})
