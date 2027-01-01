import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {threatIcon} from '../web/health.js'
import {playableClip} from '../web/models.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {incomingHits,projectIncoming,utilityThreats} from '../web/team-aid.js'
import {advanceTime} from '../web/match-clock.js'
import {pursuitMargin,pitMargin,resetWarning} from '../web/jungle.js'
import {open} from '../web/nav.js'
import {dist} from '../web/kits.js'
import {riverPhase,riverTick,spawnStorm,spawnRiverBoss} from '../web/river.js'
import {dangerGap} from '../web/river-attacks.js'
import {evadeSlam} from '../web/river-team.js'
import {monsterPose} from '../web/monster-motion.js'
import {statusList} from '../web/status-list.js'
import {adjustedDamage} from '../web/strikes.js'
import {defense} from '../web/mitigation.js'

function pit(index,dark=false,attack='special'){
  const g=new Match(heroes[0]),p=g.player,b=g.bosses[index]
  const tick=t=>{g.time=t;riverTick(g,b,0)}
  tick(dark?600:240)
  const start=g.time+4
  Object.assign(p,b.spawn,{x:b.x+(index&&dark?2.4:3),hp:20000,max:20000})
  b.aggro=p
  if(attack)Object.assign(b,{slam:start+11,[attack]:start})
  tick(start)
  return {g,p,b,z:b.impact,tick,start}
}

test('opening and enhanced bosses keep the attack lock after the last hit',()=>{
  for(const dark of [false,true])for(const [index,attack,kind,lock,clip,offset] of [
    [0,'special','sweep',2,2,0],[0,'slam','slam',3,3,3],
    [1,'special','pulse',5.3,4.6,0],[1,'slam','slam',2.8,2.4,1.67]
  ]){
    const {b,z,tick,start}=pit(index,dark,attack)
    assert.equal(z.kind,kind)
    assert.equal(z.clip,clip)
    assert.equal(b.busy,start+lock)
    assert.equal(z.x,b.x+offset)
    assert.equal(z.y,b.y)
    // Queue the other skill. The spell just cast is on cooldown.
    b[attack==='slam'?'special':'slam']=start+.1
    tick(b.busy-.001)
    assert.ok(z.hit)
    assert.equal(b.impact,z)
    tick(b.busy)
    assert.notEqual(b.impact,z)
  }
})

test('sweep covers the six-unit circle twice and strikes each hero and minion only once',()=>{
  const {g,p,b,z,tick,start}=pit(0)
  assert.equal(z.kind,'sweep')
  assert.equal(z.first,start+20/30)
  assert.equal(z.radius,6)
  const a=g.heroes.find(u=>u.team!==p.team),c=g.heroes.find(u=>u.team===p.team&&u!==p)
  Object.assign(a,{x:b.x,y:b.y+6})
  Object.assign(c,{x:b.x+6.01,y:b.y})
  const m=g.add(0,'minion',{x:b.x+6,y:b.y},3000,5,1)
  const before=a.hp
  p.x=b.x-.01
  assert.ok(dangerGap(p,z)<0)
  assert.ok(Math.abs(dangerGap(a,z))<1e-8)
  tick(z.first-.01)
  assert.equal(a.hp,before)
  tick(z.first)
  assert.ok(!z.hit&&a.hp<before)
  assert.equal(a.stun,0)
  assert.ok(p.hp<p.max)
  assert.equal(c.hp,c.max)
  assert.equal(m.hp,m.max-2*b.atk)
  tick(z.first+.15)
  assert.equal(m.hp,m.max-2*b.atk)
  assert.ok(!a.pitSunder)
  const hp=[a.hp,p.hp,m.hp]
  c.x=b.x-5
  assert.equal(z.at,start+35/30)
  tick(z.at)
  assert.ok(z.hit&&c.hp<c.max)
  assert.deepEqual([a.hp,p.hp,m.hp],hp)
})

for(const dark of [false,true])test((dark?'Dark Tyrant':'Tyrant')+' samples each roar beat once, including re-entry and slow frames',()=>{
  const {p,b,z,tick,start}=pit(1,dark)
  const count=dark?6:5
  assert.equal(z.kind,'pulse')
  assert.equal(z.first,start+1.1)
  assert.equal(z.radius,7)
  assert.equal(z.count,count)
  p.x=b.x+7
  tick(z.first)
  const hp=p.hp
  assert.ok(hp<p.max&&!p.stun)
  assert.equal(z.at,start+49/30)
  tick(z.first)
  p.x+=.01
  tick(z.at)
  assert.equal(p.hp,hp)
  assert.equal(z.index,2)
  p.x=b.x+3
  tick(z.first+3)
  assert.equal(z.index,count)
  assert.ok(z.hit&&p.hp<hp)
  assert.equal(z.last,start+(dark?113:97)/30)
  assert.equal(!!p.pitSunder,dark)
  const after=p.hp
  tick(start+5)
  assert.equal(p.hp,after)
  assert.equal(b.next,start+5.3)
})

test('dark hits refresh both defense penalties together, independently of outgoing damage',()=>{
  const {g,p,b,z,tick,start}=pit(1,true)
  const armor=defense(p,start,false),resist=defense(p,start,true)
  tick(z.first)
  assert.equal(defense(p,g.time,false),armor*.8)
  assert.equal(defense(p,g.time,true),resist*.8)
  assert.equal(adjustedDamage(g,p,b,100),100)
  assert.equal(p.pitSunder,z.first+3)
  while(!z.hit)tick(z.at)
  const end=z.last+3
  assert.equal(p.pitSunder,end)
  const sunder=statusList(g).find(s=>s.key==='pitSunder')
  assert.ok(sunder.negative&&sunder.icon.endsWith('notify-tyrant-dark.png'))
  assert.equal(sunder.end,end)
  b.slam=start+5.3
  tick(b.slam)
  tick(b.impact.at)
  assert.equal(adjustedDamage(g,p,b,100),85)
  assert.ok(p.launchedUntil===g.time+1&&p.pitWeakness===g.time+3)
  assert.ok(statusList(g).find(s=>s.key==='pitWeakness').negative)
  tick(end)
  assert.equal(defense(p,end,false),armor)
  assert.equal(defense(p,end,true),resist)
  assert.equal(adjustedDamage(g,p,b,100),85)
  tick(p.pitWeakness)
  assert.equal(adjustedDamage(g,p,b,100),100)
  assert.ok(!statusList(g).some(s=>s.key.startsWith('pit')))
})

test('shields absorb the slam while immunity, tenacity and Purify resolve control and status',()=>{
  for(const key of ['shield','immune','invulnerable','indomitable']){
    const {g,p,z,tick}=pit(0,true,'slam')
    Object.assign(p,{[key]:10000,boots:1422,common:'cleanse',commonReady:0})
    const x=p.x
    tick(z.first)
    if(key==='immune'||key==='invulnerable'){
      assert.ok(!p.pitWeakness&&!p.launchedUntil)
      assert.equal(p.hp,p.max)
      continue
    }
    assert.equal(p.pitWeakness,g.time+3)
    if(key==='shield'){
      assert.ok(p.shield<10000&&p.hp===p.max)
      assert.equal(p.launchedUntil,g.time+.75)
      assert.ok(p.x>x)
    }else{
      assert.ok(p.hp<p.max&&!p.launchedUntil)
      assert.equal(p.x,x)
    }
    assert.ok(g.useCommon(p))
    assert.ok(!p.pitWeakness&&!p.launchedUntil)
  }
  const {g,p,z,tick}=pit(1,true)
  Object.assign(p,{common:'cleanse',commonReady:0})
  tick(z.first)
  assert.ok(p.pitSunder&&g.useCommon(p))
  tick(z.at)
  assert.ok(!p.pitSunder)
})

test('killing or replacing a boss stops its remaining beats',()=>{
  for(const phase of ['kill','upgrade','storm']){
    const {g,p,b,z,tick}=pit(1,phase==='storm')
    tick(z.first)
    const hp=p.hp
    if(phase==='kill'){
      g.hurt(p,b,1e6)
      tick(z.at)
    }else if(phase==='upgrade')tick(600)
    else{g.time=1200;riverPhase(g)}
    assert.equal(p.hp,hp)
    assert.equal(b.impact,null)
    assert.equal(z.index,1)
  }
})

test('Tyrant locks its swipe direction and checks both teams and minions only at contact',()=>{
  for(const dark of [false,true]){
    const {g,p,b,start,tick}=pit(1,dark,null)
    const enemy=g.heroes.find(u=>u.team!==p.team)
    Object.assign(enemy,{x:b.x+3.5,y:b.y-1.5})
    const minion=g.add(p.team,'minion',{x:b.x-.5,y:b.y+1.5},3000,5,1)
    const outside=g.add(1-p.team,'minion',{x:b.x+3.501,y:b.y},3000,5,1)
    const at=b.monsterStrike.at
    assert.equal(at,start+(dark?.413:.296))
    p.y+=1.501
    tick(at-.001)
    assert.equal(enemy.hp,enemy.max)
    tick(at)
    assert.ok(enemy.hp<enemy.max&&minion.hp<minion.max)
    assert.equal(outside.hp,outside.max)
    assert.equal(p.hp,p.max)
    p.y=b.y
    tick(at+.1)
    assert.equal(p.hp,p.max)
    const hp=enemy.hp
    Object.assign(p,{x:b.x,y:b.y-3})
    tick(start+2)
    assert.equal(b.monsterStrike.at,start+2+(dark?.368:.361))
    tick(b.monsterStrike.at)
    assert.ok(p.hp<p.max)
    assert.equal(enemy.hp,hp)
  }
})

test('the basic combo leads into a special and Slam still works at one-third HP',()=>{
  for(const index of [0,1])for(const dark of [true,false]){
    const {b,g,start,tick}=pit(index,dark,null)
    assert.equal(b.next,start+2)
    let basic
    const hit=g.monsterHit.bind(g)
    g.monsterHit=(u,v,damage,name)=>{if(!name)basic=damage;return hit(u,v,damage,name)}
    tick(b.monsterStrike.at)
    assert.equal(basic,b.atk*(!index?1.2:dark?.8:1))
    for(let i=1;i<=50;i++)tick(start+i/10)
    assert.equal(b.impact,null)
    assert.equal(b.busy,start+(index?5.4:5.3))
    tick(b.busy)
    const z=b.impact
    assert.equal(z.kind,index?'pulse':'sweep')
    b.hp=b.max/3
    for(let i=55;i<=115;i++)tick(start+i/10)
    tick(Math.max(b.busy,start+12))
    assert.equal(b.impact.kind,'slam')
  }
})

test('APK contact frames match the sweep and both ends of the sustained roar',()=>{
  for(const i of [0,1]){
    const {b,z}=pit(i)
    const name=i?'Spell2':'Spell1'
    const clip=playableClip(b.buff,name,JSON.parse(readFileSync('web/assets/'+b.buff+'-'+name.toLowerCase()+'.json')))
    const frame=t=>{
      const [action,age]=monsterPose(b,t,{[name]:clip},false)
      assert.equal(action,name)
      return Math.round(age*clip.rate)
    }
    assert.equal(frame(b.spellAt),0)
    assert.equal(frame(z.first),i?33:18)
    if(i){
      assert.equal(frame(z.first+2.5),108)
      assert.equal(monsterPose(b,b.spellAt+4.7,{[name]:clip},false)[0],'Idle')
    }
    assert.equal(frame(b.spellAt+z.clip-.0001),clip.rows.length-1)
  }
})

test('a bot exits across the rear rim and avoids both sweep checks',()=>{
  const {b,g,z,start}=pit(0),u=g.heroes[1]
  Object.assign(u,b.spawn,{x:b.x-5.5,camp:b})
  for(let i=0;i<=35;i++){
    g.time=start+i/30
    evadeSlam(g,u,1/30)
    riverTick(g,b,1/30)
  }
  assert.ok(u.x<b.x&&dangerGap(u,z)>0)
  assert.ok(z.hit&&!z.seen.has(u))
})

test('pit warnings for Recall follow basic attacks, sweep, slam and successive roar contacts',()=>{
  for(const dark of [false,true])for(const index of [0,1])for(const attack of [null,'special','slam']){
    const {g,p,b,z,tick}=pit(index,dark,attack)
    const label=[dark,index,attack].join(' ')
    if(z)tick(advanceTime(z.at,-.3))
    const source=z||b.monsterStrike
    const hits=incomingHits(g,p,true)
    assert.equal(hits?.length,z?.kind==='pulse'?2:1,label)
    assert.ok(hits.every(h=>h.source===source&&h.u===b))
    const events=projectIncoming(g,p,hits)
    const at=hits[0].at
    assert.equal(utilityThreats(g,p).recall,at)
    p.recall=at
    assert.equal(utilityThreats(g,p),undefined)
    p.recall=advanceTime(at,1/30)
    assert.equal(utilityThreats(g,p).recall,at)
    assert.equal(p.hp,p.max)
    tick(at)
    assert.equal(p.hp,events[0].hp,label)
    assert.equal(p.recall,0)
    if(z?.kind==='sweep')assert.equal(utilityThreats(g,p),undefined)
    if(z?.kind==='pulse'){
      assert.equal(utilityThreats(g,p).recall,hits[1].at)
      tick(hits[1].at)
      assert.equal(p.hp,events[1].hp,label)
    }
  }
})

test('a missed sweep can catch a late arrival but a retiring boss cannot interrupt Recall',()=>{
  const {g,b,p,z,tick}=pit(0)
  p.x=b.x+7
  assert.equal(utilityThreats(g,p),undefined)
  tick(z.at)
  p.x=b.x+1
  assert.equal(utilityThreats(g,p).recall,z.at)
  tick(z.at)
  assert.ok(p.hp<p.max)
  const next=pit(1)
  next.g.time=569.5
  next.z.at=570
  assert.equal(utilityThreats(next.g,next.p),undefined)
})

test('a dark roar changes the forecast defense only after a landed beat, including shield contact',()=>{
  for(const mode of ['hit','guard','purify','immune']){
    const {g,p,b,z,tick}=pit(1,true)
    p.baseDefense={armor:600,resist:600}
    if(mode==='guard')Object.assign(p,{shield:b.atk/2,shieldUntil:z.at+2})
    if(mode==='purify')p.purifyUntil=z.at+.1
    if(mode==='immune')p.immune=z.at+.1
    tick(advanceTime(z.at,-.3))
    const hits=incomingHits(g,p,true)
    const events=projectIncoming(g,p,hits)
    assert.equal(events.length,2)
    assert.ok(!p.pitSunder)
    assert.equal(p.hp,p.max)
    for(const event of events){
      tick(event.hit.at)
      assert.equal(event.hp,p.hp,mode)
    }
  }
})

test('slam damage precedes Ice Armor and only triggers it on a surviving target',()=>{
  const {g,p,b,z,tick}=pit(0,true,'slam')
  p.iceArmor=true
  tick(advanceTime(z.at,-.3))
  const [event]=projectIncoming(g,p,incomingHits(g,p,true))
  assert.ok(!p.iceBarrier)
  tick(z.at)
  assert.ok(p.hp<p.max)
  assert.equal(p.iceBarrier,p.max*.1)
  assert.equal(event.hp,p.hp)
  assert.equal(event.hit.u,b)
})

test('a Tempest slam coming due mid-swing cannot erase a warned basic attack',()=>{
  const g=new Match(heroes[0]),p=g.player,b=g.storm
  const tick=t=>{g.time=t;riverPhase(g);riverTick(g,b,0)}
  tick(1200)
  Object.assign(p,b.spawn,{x:b.x+1})
  Object.assign(b,{aggro:p,slam:1204.1})
  tick(1204)
  const swing=b.monsterStrike
  assert.ok(swing)
  const [hit]=incomingHits(g,p,true)
  assert.equal(hit.source,swing)
  tick(b.slam)
  assert.equal(b.monsterStrike,swing)
  const hp=p.hp
  tick(hit.at)
  assert.ok(p.hp<hp)
  assert.equal(b.monsterStrike,null)
  assert.equal(b.impact,null)
  tick(b.busy)
  assert.equal(b.impact.kind,'slam')
})

test('a river spell can interrupt a pending swap but cannot retime a granted follow-up',()=>{
  for(const index of [0,1])for(const after of [false,true]){
    const {start,tick,b}=pit(index,false,null)
    const link=start+(index?1.529:1.433)
    tick(b.monsterStrike.at)
    b.special=start+10
    b.slam=link+(after?.001:-.001)
    tick(b.slam)
    assert.equal(b.impact.kind,'slam')
    tick(b.next)
    assert.equal(b.swing,after?1:0)
    assert.ok(b.monsterStrike)
    assert.ok(Math.abs(b.monsterStrike.at-b.attackAt-(index?(after?.361:.296):(after?.349:.366)))<1e-8)
  }
})

test('Tempest alternates offset claws and checks each target at contact even if the puller dodges',()=>{
  const g=new Match(heroes[0]),p=g.player,b=g.storm
  const tick=t=>{g.time=t;riverPhase(g);riverTick(g,b,0)}
  tick(1200)
  assert.deepEqual([b.hp,b.atk,b.baseDefense.armor,b.baseDefense.resist],[98000,428,400,400])
  const left=g.add(0,'minion',{x:b.x+3,y:b.y+3.5},2000,1,1)
  const right=g.add(1,'minion',{x:b.x+3,y:b.y-3.5},2000,1,1)
  b.aggro=p
  for(const [i,target,other,ms] of [[0,left,right,505],[1,right,left,451]]){
    const start=1204+1.5*i
    Object.assign(p,b.spawn,{x:b.x+3})
    tick(start)
    assert.equal(b.swing,i)
    assert.equal(b.next,start+1.5)
    assert.equal(b.monsterStrike.at,start+ms/1000)
    assert.equal(threatIcon(b,p,g.time),'Battle_MonsterIcon')
    assert.equal(incomingHits(g,p,true)[0].source,b.monsterStrike)
    p.x=b.x-1
    assert.equal(threatIcon(b,p,g.time),undefined)
    assert.ok(!incomingHits(g,p,true))
    const hp=other.hp
    tick(start+Math.floor(ms*.03)/30)
    assert.equal(target.hp,target.max)
    tick(start+Math.ceil(ms*.03)/30)
    assert.equal(target.max-target.hp,428)
    assert.equal(other.hp,hp)
    assert.equal(p.hp,p.max)
  }
  tick(1209)
  assert.equal(b.impact.kind,'pulse')
  tick(1215)
  assert.equal(b.impact.kind,'slam')
})

test('Thunder overlaps a roar, snapshots the attacker and can hit a different unit',()=>{
  for(const dark of [false,true]){
    const {g,p,b,z,tick,start}=pit(1,dark)
    const other=g.heroes[5]
    Object.assign(other,{x:p.x+2.4,y:p.y,hp:20000,max:20000})
    g.hurt(p,b,100)
    const mark=b.retaliation
    assert.equal(mark.at,advanceTime(start,42/30))
    assert.equal(mark.radius,2.4)
    assert.equal(b.impact,z)
    assert.equal(b.action,'Spell2')
    const {x,y}=p
    p.x=b.x+7.5
    tick(advanceTime(start,1.2))
    g.hurt(other,b,100)
    assert.equal(b.retaliation,mark)
    assert.deepEqual([mark.x,mark.y],[x,y])
    assert.equal(incomingHits(g,p,true)?.some(hit=>hit.source===mark)??false,false)
    const hits=incomingHits(g,other,true)
    assert.equal(hits[0].source,mark)
    assert.equal(hits[0].power,b.atk*.5)
    const [forecast]=projectIncoming(g,other,hits)
    const debuff=other.pitSunder
    tick(mark.at)
    assert.equal(p.hp,p.max)
    assert.equal(other.hp,forecast.hp)
    assert.equal(other.pitSunder,debuff)
    assert.ok(mark.hit&&!z.hit)
    tick(start+5.9)
    g.hurt(p,b,100)
    assert.equal(b.retaliation,mark)
    tick(start+6)
    g.hurt(p,b,100)
    assert.notEqual(b.retaliation,mark)
    assert.equal(b.retaliation.x,p.x)
  }
})

test('Thunder and a basic swing can be forecast together and neither survives a boss defeat',()=>{
  const {g,p,b,tick,start}=pit(0,false,null)
  const swing=b.monsterStrike
  assert.ok(swing)
  g.hurt(p,b,100)
  const mark=b.retaliation
  assert.equal(b.monsterStrike,swing)
  assert.equal(incomingHits(g,p,true)[0].source,swing)
  g.hurt(p,b,1e6)
  assert.ok(!b.retaliation&&!b.monsterStrike)
  tick(mark.at)
  assert.equal(p.hp,p.max)
  tick(b.deadUntil)
  assert.ok(b.hp&&!b.counterReady&&g.time>start)
})

test('a bot outside the sweep keeps moving to clear overlapping Thunder',()=>{
  const {g,b,z}=pit(0),u=g.heroes[1]
  Object.assign(u,b.spawn,{x:b.x-6.3,camp:b})
  g.hurt(u,b,100)
  assert.ok(dangerGap(u,z)>.15)
  assert.equal(dangerGap(u,b.retaliation),-2.4)
  assert.ok(evadeSlam(g,u,1/30))
  assert.equal(u.dodge.zone,b.retaliation)
  assert.ok(dangerGap(u,b.retaliation)>-2.4)
})

test('a Tempest claw passes through physical immunity on the forecast contact tick',()=>{
  const g=new Match(heroes[0]),p=g.player,b=g.storm
  const tick=t=>{g.time=t;riverPhase(g);riverTick(g,b,0)}
  tick(1200)
  Object.assign(p,b.spawn,{x:b.x+3,immune:1210})
  b.aggro=p
  tick(1204)
  const [hit]=incomingHits(g,p,true)
  assert.equal(hit.pure,true)
  const [event]=projectIncoming(g,p,[hit])
  assert.equal(event.hp,p.hp-428)
  tick(hit.at)
  assert.equal(p.hp,event.hp)
})

function castAtSpawn(buff,dark,slot){
  const g=new Match(heroes[0]),p=g.player
  const b=buff==='storm'?g.storm:g.bosses[Number(buff==='tyrant')]
  const tick=t=>{g.time=t;riverPhase(g);riverTick(g,b,0)}
  const at=b===g.storm?1200:dark?600:240
  tick(at)
  const start=at+4+1/30
  Object.assign(p,b.spawn,{x:b.x+2,max:20000,hp:20000})
  Object.assign(b,{aggro:p,slam:Infinity,special:Infinity,[slot]:start})
  tick(start)
  return {g,p,b,tick,start}
}

test('each river skill repeats from the actual cast tick on its own APK cooldown',()=>{
  for(const buff of ['tyrant','overlord','storm'])for(const dark of buff==='storm'?[false]:[false,true]){
    for(const slot of ['slam','special']){
      const {b,tick,start}=castAtSpawn(buff,dark,slot)
      const z=b.impact
      assert.equal(z.kind,slot==='slam'?'slam':buff==='overlord'?'sweep':'pulse')
      const seconds=(buff==='overlord')===(slot==='slam')?10:12
      const ready=advanceTime(start,seconds)
      assert.equal(b[slot+'Ready'],ready)
      // Keep basic attacks on cooldown so no swing overlaps the deadline.
      b.next=ready
      tick(advanceTime(ready,-1/30))
      assert.equal(b.impact,z)
      tick(ready)
      assert.equal(b.impact.start,ready)
      assert.equal(b.impact.kind,z.kind)
      assert.equal(b[slot+'Ready'],advanceTime(ready,seconds))
    }
  }
})

test('the first basic after a spell starts on the first unlocked simulation tick',()=>{
  for(const [buff,slot,ticks] of [['overlord','special',60],['overlord','slam',90],
    ['tyrant','special',159],['tyrant','slam',84],['storm','special',159],['storm','slam',58]]){
    const {b,tick,start}=castAtSpawn(buff,false,slot)
    tick(advanceTime(start,(ticks-1)/30))
    assert.ok(!b.monsterStrike)
    const ready=advanceTime(start,ticks/30)
    tick(ready)
    assert.ok(b.monsterStrike,buff+' '+slot)
    assert.equal(b.attackAt,ready)
  }
})

test('leaving the pit briefly cannot reset Sweep, but a new life clears its cooldown',()=>{
  const {p,b,tick,start}=castAtSpawn('overlord',false,'special')
  const z=b.impact
  p.x=b.x+15
  tick(b.busy)
  assert.equal(b.aggro,null)
  p.x=b.x+3
  b.aggro=p
  b.next=Infinity
  tick(advanceTime(start,3))
  tick(advanceTime(start,8))
  assert.equal(b.impact,z)
  tick(advanceTime(start,12))
  assert.equal(b.impact.kind,'sweep')
  assert.notEqual(b.impact,z)
  b.hp=0
  b.deadUntil=advanceTime(start,14)
  tick(b.deadUntil)
  assert.equal(b.specialReady,0)
  assert.equal(b.impact,null)
})

test('a replay seek across the Tempest Slam recovery restores the cast and first claw poses',()=>{
  const {b,g,tick,start}=castAtSpawn('storm',false,'slam')
  const clips={}
  for(const name of ['Spell1','Atk1']){
    const raw=JSON.parse(readFileSync('web/assets/storm-'+name.toLowerCase()+'.json'))
    clips[name]=playableClip('storm',name,raw)
  }
  beginRecording(g)
  const times=[0,26,56,57,58,60,74].map(i=>advanceTime(start,i/30))
  const poses=times.map(t=>{
    tick(t)
    captureFrame(g,true)
    return monsterPose(b,t,clips,false)
  })
  assert.deepEqual(poses.map(x=>x[0]),['Spell1','Spell1','Spell1','Idle','Atk1','Atk1','Atk1'])
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const i of [0,4,2,6,3,1,5]){
    seek(times[i],0)
    assert.deepEqual(monsterPose(game.storm,times[i],clips,false),poses[i])
  }
})

test('river spell range checks precede cooldown use and do not constrain a committed hit',()=>{
  for(const [buff,dark,slam,special] of [
    ['overlord',false,7.5,7.5],['overlord',true,7.5,7.5],
    ['tyrant',false,5.5,4.5],['tyrant',true,5.5,2.5],['storm',false,5.5,5]
  ])for(const [slot,reach] of [['slam',slam],['special',special]]){
    const {b,p,tick,start}=castAtSpawn(buff,dark,slot)
    const first=b.impact,due=b[slot+'Ready']
    b.next=Infinity
    p.x=b.x+reach+.001
    tick(due)
    assert.equal(b.impact,first)
    assert.equal(b[slot+'Ready'],due)
    p.x=b.x+reach
    tick(due+1)
    const z=b.impact
    assert.equal(z.start,due+1)
    assert.equal(z.kind,first.kind)
    assert.equal(b[slot+'Ready'],advanceTime(due+1,due-start))
    if(buff==='tyrant'&&slot==='special'){
      p.x=b.x+6.9
      const hp=p.hp
      tick(z.at)
      assert.ok(p.hp<hp)
    }
  }
})

test('only dark bosses replace slot two below 30% and an ongoing cast still lands',()=>{
  for(const index of [0,1])for(const dark of [true,false]){
    const buff=index?'tyrant':'overlord',slot=index?'special':'slam'
    const {b,p,tick}=castAtSpawn(buff,dark,slot)
    const due=b[slot+'Ready'],first=b.impact
    b.hp=b.max*.3-1
    b.next=Infinity
    tick(due)
    if(dark){
      assert.equal(b.impact,first)
      assert.equal(b[slot+'Ready'],due)
      b.hp=b.max*.3
      tick(due+1)
    }
    const second=b.impact
    assert.notEqual(second,first)
    b.hp=b.max*.2
    const hp=p.hp
    tick(second.at)
    assert.ok(p.hp<hp)
    b[index?'slam':'special']=b.busy
    tick(b.busy)
    assert.equal(b.impact.kind,index?'slam':'sweep')
  }
})

test('bosses hold through four attacks, then turn to the nearer participant without losing auto attacks',()=>{
  for(const team of [0,1]){
    const {g,p,b,tick,start}=pit(0,false,null)
    const near=g.heroes.find(u=>u!==p&&u.team===team)
    Object.assign(near,b.spawn,{x:b.x-1,hp:20000,max:20000})
    b.special=b.slam=Infinity
    for(let i=0;i<4;i++){
      const swing=b.monsterStrike
      assert.ok(swing.v===p)
      g.hurt(near,b,1)
      assert.ok(g.canAutoAttack(near,b))
      for(let j=0;j<5;j++)tick(start+i*2+j/30)
      assert.ok(b.aggro===p&&b.monsterStrike===swing)
      tick(swing.at)
      assert.ok(b.aggro===p)
      tick(b.next)
    }
    assert.ok(b.aggro===near&&b.monsterStrike.v===near)
    g.hurt(p,b,1)
    assert.ok(g.canAutoAttack(p,b)&&b.aggro===near)
    near.untargetableUntil=g.time+1
    tick(g.time+.1)
    assert.ok(b.aggro===p&&b.monsterStrike.v===near)
  }
})

test('all five bosses wait for contact and mark another hero’s opening hit just once',()=>{
  for(const [stage,pit] of [[0,0],[0,1],[1,0],[1,1],[2,0]]){
    const g=new Match(heroes[0]),p=g.player,a=g.heroes[1],b=stage===2?g.storm:g.bosses[pit]
    g.time=[240,600,1200][stage]
    riverPhase(g)
    if(stage===2)spawnStorm(g,b,pit)
    else riverTick(g,b,0)
    Object.assign(p,b.spawn,{x:b.x-2})
    Object.assign(a,b.spawn,{x:b.x+2,camp:b})
    const tick=t=>{g.time=t;riverTick(g,b,1/30)}
    const start=g.time+1
    tick(start)
    assert.ok(!b.aggro&&!b.monsterStrike&&!b.slam&&!b.special&&!b.moving)
    g.hurt(a,b,10)
    tick(start)
    assert.ok(b.aggro===a&&b.monsterStrike)
    assert.equal(threatIcon(b,p,start),'Battle_EnemyInGrass')
    assert.equal(threatIcon(b,a,start),'Battle_MonsterIcon')
    tick(start+.3)
    g.hurt(a,b,10)
    assert.equal(threatIcon(b,p,start+.39),'Battle_EnemyInGrass')
    assert.equal(threatIcon(b,p,start+.4),undefined)
    assert.equal(b.alertAt,start)
  }
})

function pull(stage,pit,angle){
  const g=new Match(heroes[0]),p=g.player,b=stage===2?g.storm:g.bosses[pit]
  g.time=[240,600,1200][stage]
  riverPhase(g)
  if(stage===2)spawnStorm(g,b,pit)
  else riverTick(g,b,0)
  Object.assign(p,{x:b.x+8*Math.cos(angle),y:b.y+8*Math.sin(angle)})
  assert.ok(open(p.x,p.y))
  b.aggro=p
  const step=()=>{
    const from={x:b.x,y:b.y}
    g.time=advanceTime(g.time,1/30)
    riverTick(g,b,1/30)
    assert.ok(open(b.x,b.y))
    if(b.pitSector){
      assert.ok(pursuitMargin(b.pitSector,b)>=0)
      assert.ok(dist(from,b)<=b.speed/30+1e-6)
    }
  }
  return {g,p,b,step}
}

test('one empty target scan preserves boss health, position and opening timers across all pits',()=>{
  for(const [stage,index] of [[0,0],[0,1],[1,0],[1,1],[2,0],[2,1]]){
    const {g,b,p,step}=pull(stage,index,0)
    step()
    b.hp-=1000
    const {x,y,hp,special,slam}=b
    const saved=p.x
    p.x=b.spawn.x+b.range+.1
    step()
    assert.ok(!b.aggro&&!b.returning&&!b.moving)
    riverTick(g,b,1/30)
    assert.deepEqual([b.x,b.y,b.hp,b.special,b.slam],[x,y,hp,special,slam])
    p.x=saved
    step()
    assert.ok(b.aggro===p&&!b.returning)
    assert.deepEqual([b.hp,b.special,b.slam],[hp,special,slam])
    p.untargetableUntil=advanceTime(g.time,2/30)
    step()
    assert.ok(!b.aggro)
    step()
    assert.ok(b.aggro===p&&!b.returning)
    assert.deepEqual([b.hp,b.special,b.slam],[hp,special,slam])
  }
})

test('a second empty scan starts a protected return that ends at the original pit',()=>{
  for(const [stage,index] of [[0,1],[1,1],[2,0],[2,1]]){
    const {g,b,p,step}=pull(stage,index,0)
    for(let i=0;i<14;i++)step()
    assert.ok(dist(b,b.spawn)>1)
    b.hp-=2000
    const {x,y,hp}=b
    p.x=b.spawn.x+b.range+.01
    step()
    assert.equal(b.hp,hp)
    step()
    assert.ok(b.returning&&b.moving&&b.hp>hp&&dist(b,b.spawn)<dist({x,y},b.spawn))
    assert.ok(!b.aggro&&!b.slam&&!b.special)
    Object.assign(p,b.spawn)
    const healed=b.hp
    g.hurt(p,b,1e5,false,true)
    assert.ok(!b.aggro&&b.hp===healed&&!b.retaliation)
    for(let i=0;i<30&&b.returning;i++)step()
    assert.equal(dist(b,b.spawn),0)
    assert.deepEqual(b.face,b.homeFace)
    assert.ok(!b.returning&&!b.aggro&&!b.moving)
    g.hurt(p,b,10,false,true)
    assert.ok(b.aggro===p)
  }
})

test('a boss already within the home radius turns back without starting a return route',()=>{
  for(const offset of [.59,.6]){
    const {g,b,p,step}=pull(0,1,0)
    Object.assign(b,{x:b.spawn.x+offset,face:{x:0,y:-1}})
    p.x=b.spawn.x+b.range+1
    step()
    step()
    assert.equal(b.returning,offset===.6)
    if(offset<.6){
      assert.equal(b.x,b.spawn.x+offset)
      assert.deepEqual(b.face,b.homeFace)
    }
  }
})

test('the planted Overlord warns near the target boundary and finishes a swipe before facing home',()=>{
  for(const stage of [0,1]){
    const {b,p,step}=pull(stage,0,0)
    p.x=b.x+b.range-.5
    step()
    assert.equal(pitMargin(b),.5)
    p.x=b.x+2
    step()
    assert.ok(b.monsterStrike)
    const {face,busy}=b
    b.hp-=1000
    const hp=b.hp
    p.x=b.x+b.range+1
    step()
    assert.equal(pitMargin(b),Infinity)
    for(let i=0;i<10;i++)step()
    assert.equal(b.hp,hp)
    assert.deepEqual(b.face,face)
    assert.equal(b.busy,busy)
    for(let i=0;i<55;i++)step()
    assert.ok(!b.aggro&&!b.returning&&b.hp>hp)
    assert.deepEqual(b.face,b.homeFace)
    assert.equal(b.action,'Idle')
  }
})

test('Tyrants and both Tempest spawns close to claw range, plant for the swing, and walk home',()=>{
  for(const [stage,index] of [[0,1],[1,1],[2,0],[2,1]]){
    const {g,p,b,step}=pull(stage,index,0)
    assert.equal(b.basicReach,stage===2?5:3)
    assert.equal(b.speed,stage===2?3:3.7)
    step()
    assert.ok(b.moving&&!b.monsterStrike)
    assert.equal(monsterPose(b,g.time,{},false)[0],'Run')
    for(let i=0;i<90&&!b.monsterStrike;i++)step()
    assert.ok(b.monsterStrike&&dist(b,p)<=b.basicReach+1e-8&&!b.moving)
    const at={x:b.x,y:b.y},lock=b.busy
    p.x=b.spawn.x+11.01
    while(g.time+1/30<lock-1e-8){
      step()
      assert.equal(dist(at,b),0)
    }
    for(let i=0;i<120;i++)step()
    assert.ok(!b.aggro&&!b.moving&&!b.monsterStrike)
    assert.equal(dist(b,b.spawn),0)
    assert.deepEqual(b.face,b.homeFace)
  }
})

test('Overlord stays rooted and starts its basic only at 7.5 units in either phase',()=>{
  for(const stage of [0,1]){
    const {p,b,step}=pull(stage,0,0)
    for(let i=0;i<50;i++)step()
    assert.ok(!b.moving&&!b.monsterStrike&&!b.pitSector)
    assert.equal(dist(b.spawn,b),0)
    p.x=b.x+7.5
    step()
    assert.ok(b.monsterStrike?.v===p)
  }
})

test('replay seeks restore the visible target ring or sector from the original pit without recording the attacker',()=>{
  for(const [stage,index] of [[0,0],[1,1],[2,0],[2,1]]){
    const {g,b,p}=pull(stage,index,0)
    const start=g.time
    const capture=i=>{g.time=start+i/30;captureFrame(g)}
    beginRecording(g)
    p.x=b.spawn.x+10.5
    capture(1)
    const circle={...b.spawn,radius:b.range}
    assert.deepEqual(resetWarning(g).boundary,circle)
    capture(2)
    p.x=b.spawn.x+3
    if(b.pitSector){
      const {dx,dy,x,y}=b.pitSector
      Object.assign(b,{moving:true,x:x+dx*.8,y:y+dy*.8})
      assert.deepEqual(resetWarning(g).boundary,b.pitSector)
    }
    capture(3)
    b.aggro=null
    capture(4)
    const track=structuredClone(finishRecording(g).field)
    const rows=track.actors.find(a=>a.mapKind===b.buff).changes.replayBoundary
    assert.equal(rows.length,b.pitSector?6:4)
    const {game,seek}=fieldPlayback(g,track)
    for(const [i,edge] of [[4],[3,b.pitSector],[1,circle],[0],[2,circle]]){
      seek(start+i/30,0,0)
      const warning=resetWarning(game)
      assert.deepEqual(warning?.boundary,edge)
      if(edge){
        assert.equal(warning.unit.buff,b.buff)
        assert.ok(!warning.unit.aggro)
        assert.equal(resetWarning(game,new Set([warning.unit])),undefined)
        seek(start+i/30,0,1)
        assert.equal(resetWarning(game),undefined)
      }
    }
  }
})

test('a bank pull warns before reset and restores the correct pursuit and return poses on replay',()=>{
  const {g,b,step}=pull(1,1,Math.PI)
  beginRecording(g)
  const frames=[]
  let warned=false
  for(let i=0;i<145;i++){
    step()
    warned||=pitMargin(b)<1
    captureFrame(g,true)
    frames.push({t:g.time,x:b.x,y:b.y,returning:b.returning,moving:b.moving})
  }
  assert.ok(warned&&frames.some(f=>f.returning&&f.moving))
  assert.ok(!b.returning&&!b.aggro&&!b.moving)
  assert.equal(dist(b,b.spawn),0)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const i of [12,77,132,70,33]){
    const f=frames[i]
    seek(f.t,0)
    const actor=game.bosses[1]
    assert.equal(actor.returning,f.returning)
    assert.equal(actor.moving,f.moving)
    assert.ok(dist(actor,f)<.005)
  }
})

test('all 300 APK weights select a legal slot or a basic once per decision',()=>{
  for(const [index,dark] of [[0,false],[0,true],[1,false],[1,true],[2,false]]){
    const g=new Match(heroes[0]),p=g.player
    const b=index===2?g.storm:g.bosses[index]
    g.time=index===2?1200:dark?600:240
    riverPhase(g)
    b.dark=dark
    const counts={Spell1:0,Spell2:0,Atk1:0}
    for(let roll=0;roll<300;roll++){
      if(index===2)spawnStorm(g,b,0)
      else spawnRiverBoss(b,g.time)
      g.time=advanceTime(g.time,1/30)
      Object.assign(p,b.spawn,{x:b.x+2})
      Object.assign(b,{aggro:p,slam:g.time,special:g.time})
      const draws=[]
      g.riverRoll=n=>{draws.push(n);return n===300?roll:roll%2}
      riverTick(g,b,0)
      counts[b.action]++
      assert.equal(b.targetAttacks,1)
      assert.deepEqual(draws,roll<180?[300,2]:[300])
      assert.equal(!!b.monsterStrike,roll>=180)
      assert.equal(b.slamReady>g.time,b.impact?.kind==='slam')
      assert.equal(b.specialReady>g.time,['pulse','sweep'].includes(b.impact?.kind))
      // Repeated scans during contact or recovery cannot reroll.
      g.riverRoll=()=>assert.fail('unexpected second decision')
      riverTick(g,b,0)
      g.time=advanceTime(g.time,1/30)
      riverTick(g,b,0)
    }
    assert.deepEqual(counts,{Spell1:90,Spell2:90,Atk1:120})
  }
})

test('range, cooldown and low health filter the available moves before a roll',()=>{
  for(const index of [0,1]){
    const {g,p,b,step}=pull(1,index,0)
    Object.assign(p,b.spawn,{x:b.x+2})
    Object.assign(b,{hp:b.max*.29,slam:g.time,special:g.time})
    const sizes=[]
    g.riverRoll=n=>{sizes.push(n);return 179}
    step()
    assert.deepEqual(sizes,[300])
    assert.equal(b.action,'Spell1')
  }
  const {g,p,b,step}=pull(0,1,0)
  b.slam=b.special=g.time
  g.riverRoll=()=>assert.fail('only one action is available')
  step()
  assert.ok(b.moving)
  Object.assign(p,{x:b.x+5,y:b.y})
  step()
  assert.equal(b.impact.kind,'slam')
  g.time=b.busy
  Object.assign(p,{x:b.x+2,y:b.y})
  b.next=g.time+1
  step()
  assert.equal(b.impact.kind,'pulse')
})

test('the same seeded engagement resolves the same ticks at four and ten minutes',()=>{
  function fight(index,at){
    const g=new Match(heroes[0]),p=g.player,b=g.bosses[index]
    g.time=at
    riverTick(g,b,0)
    b.aggro=p
    const attacks=[]
    for(let i=1;i<=30*65;i++){
      g.time=at+i/30
      Object.assign(p,{x:b.x+2,y:b.y,hp:1e6})
      const last=b.impact
      riverTick(g,b,1/30)
      if(b.impact!==last)attacks.push([b.impact.kind,i])
    }
    assert.ok(attacks.length>=6)
    return [attacks,g.riverSeed]
  }
  for(const i of [0,1])assert.deepEqual(fight(i,240),fight(i,600))
})

test('unrelated hero and site draws cannot change the next boss decision or vice versa',()=>{
  const {g,b,p,step}=pull(0,1,0),other=new Match(heroes[0])
  Object.assign(p,b.spawn,{x:b.x+2})
  b.slam=b.special=g.time
  const seed=g.seed
  step()
  assert.equal(b.targetAttacks,1)
  assert.notEqual(g.riverSeed,other.riverSeed)
  assert.equal(g.seed,seed)
  for(let i=0;i<15;i++)assert.equal(g.sample(g.pits).x,other.sample(other.pits).x)
  const before=g.riverSeed
  for(let i=0;i<100;i++)g.sample([true,false])
  assert.equal(g.riverSeed,before)
  const draw=g.riverRoll(300)
  other.riverSeed=before
  assert.equal(other.riverRoll(300),draw)
})
