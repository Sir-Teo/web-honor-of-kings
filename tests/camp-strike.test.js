import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {campAction} from '../web/monster-motion.js'
import {incomingHits,projectIncoming,utilityThreats} from '../web/team-aid.js'
import {defenseAlert} from '../web/defense-alert.js'
import {advanceTime} from '../web/match-clock.js'
import {threatIcon} from '../web/health.js'
import {heroes} from '../web/heroes.js'
import {sampleLizard} from '../tools/shot-origins.mjs'
import {lizardOrigin} from '../web/assets/shot-origins.js'
import {fieldLift} from '../web/attack-motion.js'
import {slowed} from '../web/traits.js'
import {vanguardBoosted} from '../web/arthur.js'
import {statusList} from '../web/status-list.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

function setup(buff='lizard',distance=5,id=166){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.time=30
  const m=g.camps.find(c=>c.buff===buff)
  g.golem(m,0)
  Object.assign(u,{x:m.x+distance,y:m.y})
  m.aggro=u
  g.golem(m,0)
  function release(){
    g.time=m.monsterStrike.at
    g.golem(m,0)
    return g.shots.find(s=>s.venom||s.quill)
  }
  const badge=()=>statusList(g).find(b=>b.key==='campSlow')
  return {g,u,m,release,badge}
}

test('both Lizard dens warn on distant hits and only start venom in reach',()=>{
  for(const side of [0,1]){
    const g=new Match(heroes[0]),u=g.player
    const m=g.camps.find(c=>c.side===side&&c.buff==='lizard')
    g.time=30
    g.golem(m,0)
    const {x,y}=m,sign=side?-1:1
    Object.assign(u,{x:x+6*sign,y})
    g.hurt(u,m,10,false,true)
    assert.equal(threatIcon(m,u,g.time),'Battle_EnemyInGrass')
    for(let i=0;i<25;i++){
      g.time=advanceTime(g.time,1/30)
      g.golem(m,1/30)
    }
    assert.ok(!m.aggro&&!m.moving&&!m.monsterStrike)
    assert.equal(threatIcon(m,u,g.time),undefined)
    assert.deepEqual([m.x,m.y],[x,y])
    u.x=x+5*sign
    g.hurt(u,m,10,false,true)
    g.golem(m,1/30)
    assert.ok(m.monsterStrike?.v===u)
    assert.equal(threatIcon(m,u,g.time),'Battle_MonsterIcon')
    g.time=m.monsterStrike.at
    g.golem(m,1/30)
    assert.ok(g.shots.some(s=>s.venom&&s.v===u))
    u.x=x+6*sign
    g.time=m.next
    g.golem(m,1/30)
    assert.equal(threatIcon(m,u,g.time),undefined)
    assert.ok(!m.moving&&!m.monsterStrike)
    assert.deepEqual([m.x,m.y],[x,y])
  }
})

test('pack members choose their nearest recent attacker independently of hit order',()=>{
  for(const buff of ['boar','cheetah'])for(const reverse of [false,true]){
    const g=new Match(heroes[0]),p=g.player,rival=g.heroes[5]
    const [a,b]=g.camps.find(c=>c.buff===buff).wild.pack
    g.time=40
    for(const m of [a,b])g.golem(m,0)
    Object.assign(p,a.spawn)
    Object.assign(rival,b.spawn)
    for(const h of reverse?[rival,p]:[p,rival])g.hurt(h,a,1,false,true)
    for(const m of [a,b])g.golem(m,0)
    assert.ok(a.aggro===p&&b.aggro===rival)
    assert.ok(a.monsterStrike?.v===p&&b.monsterStrike?.v===rival)
    assert.ok(g.canAutoAttack(p,b)&&g.canAutoAttack(rival,a))
    assert.equal(threatIcon(b,p,g.time),'Battle_EnemyInGrass')
    assert.equal(threatIcon(a,p,g.time),'Battle_MonsterIcon')
  }
})

test('a nearer attacker takes over after recovery without changing a committed golem strike',()=>{
  for(const buff of ['azure','crimson']){
    const g=new Match(heroes[0]),p=g.player,ally=g.heroes[1]
    const m=g.camps.find(c=>c.buff===buff)
    g.time=35
    g.golem(m,0)
    Object.assign(p,m.spawn,{x:m.x+2})
    Object.assign(ally,m.spawn,{x:m.x+1})
    g.hurt(p,m,10)
    g.golem(m,0)
    const strike=m.monsterStrike,hp=p.hp
    g.hurt(ally,m,10)
    g.time=strike.at
    g.golem(m,0)
    assert.ok(strike.v===p&&p.hp<hp&&ally.hp===ally.max)
    assert.ok(m.aggro===p)
    g.time=m.busy
    g.golem(m,0)
    assert.ok(m.aggro===ally&&g.canAutoAttack(p,m))
    g.time=m.next
    g.hurt(p,m,1)
    g.golem(m,0)
    assert.ok(m.monsterStrike?.v===ally)
  }
})

test('camp handoff skips expired, untargetable and previous-life attackers',()=>{
  const g=new Match(heroes[0]),m=g.camps[0]
  g.time=31
  g.golem(m,0)
  const [old,expired,distant,near,hidden,revived]=g.heroes
  for(const [i,h] of [old,expired,distant,near,hidden,revived].entries()){
    Object.assign(h,m.spawn,{x:m.x+[0,.5,2.8,2,1,1.5][i]})
    g.hurt(h,m,1)
    if(h===expired)g.time+=3.1
  }
  g.hurt(old,m,1)
  g.golem(m,0)
  assert.ok(m.aggro===old)
  old.x=m.x+15
  hidden.untargetableUntil=g.time+2
  revived.life++
  g.golem(m,0)
  assert.ok(m.aggro===near&&!m.returning)
})

test('the APK jaw releases on frame 9 and venom slows only on impact',()=>{
  assert.deepEqual(sampleLizard(),lizardOrigin)
  const {g,u,m,release,badge}=setup()
  assert.equal(m.range,5)
  assert.equal(g.walkSpeed(m),6)
  const hp=u.hp,speed=g.walkSpeed(u)
  const shot=release()
  assert.ok(Math.abs(shot.release-30-9/45*m.interval)<1e-8)
  const [,,forward,side,height]=lizardOrigin
  assert.equal(shot.x,m.x+forward)
  assert.equal(shot.y,m.y-side)
  assert.equal(shot.height,height+fieldLift)
  assert.equal(shot.speed,15)
  for(let i=0;i<5;i++)g.tick(1/30)
  assert.equal(u.hp,hp)
  assert.equal(badge(),undefined)
  assert.ok(shot.height>height+fieldLift)
  g.tick(1/30)
  assert.ok(u.hp<hp)
  assert.ok(Math.abs(g.walkSpeed(u)-speed*.95)<1e-7)
  assert.equal(badge().name,'Lizard')
  assert.ok(vanguardBoosted(u,g.time))
  assert.equal(g.fx.find(f=>f.kind==='contact').contact,'lizard')
})

test('jaw contact, aborted windups and invalid flight targets',()=>{
  const near=setup('lizard',1.9)
  assert.equal(near.release(),undefined)
  assert.equal(near.u.campStacks,1)
  const far=setup('lizard',5.1)
  assert.ok(!far.m.monsterStrike)
  const abort=setup()
  abort.m.stun=32
  assert.equal(abort.release(),undefined)
  assert.equal(abort.badge(),undefined)
  for(const mode of ['life','invulnerable']){
    const {g,u,release,badge}=setup()
    release()
    if(mode==='life')u.life++
    else u.invulnerable=33
    for(let i=0;i<7;i++)g.tick(1/30)
    assert.equal(badge(),undefined)
    assert.ok(!g.fx.some(f=>f.kind==='contact'))
  }
})

test('only the large boar slows, even against a shield, with three refreshed stacks',()=>{
  for(const buff of ['piglet','boar']){
    const {g,u,m,release,badge}=setup(buff,.5)
    Object.assign(u,{shield:2000,shieldUntil:40})
    const speed=g.walkSpeed(u)
    release()
    assert.ok(u.shield<2000)
    assert.equal(g.fx.find(f=>f.kind==='contact').contact,buff)
    if(buff==='piglet'){
      assert.equal(badge(),undefined)
      continue
    }
    for(let i=1;i<=4;i++){
      const n=Math.min(i,3)
      assert.equal(u.campStacks,n)
      assert.equal(badge().name,'Tusked Boar')
      assert.ok(badge().label.includes(n*5+'%'))
      assert.ok(Math.abs(g.walkSpeed(u)-speed*(1-.05*n))<1e-7)
      assert.equal(badge().end,g.time+2)
      g.time+=1.35
      if(i<4)g.monsterHit(m,u,50)
    }
    g.time=u.campSlow
    assert.equal(badge(),undefined)
    assert.equal(g.walkSpeed(u),speed)
    g.monsterHit(m,u,50)
    assert.equal(u.campStacks,1)
  }
})

test('a stacked slow grants Dian Wei one break, and resistance and Purify affect reapplication',()=>{
  const {g,m,u,release}=setup('boar',2,129)
  u.boots=1422
  release()
  g.monsterHit(m,u,50)
  assert.equal(u.campSlow,g.time+1.5)
  assert.ok(g.cast(u,1))
  assert.equal(u.rage,1)
  assert.equal(slowed(u,g.time),false)
  u.common='cleanse'
  g.time+=2
  g.monsterHit(m,u,50)
  assert.equal(u.campStacks,1)
  assert.ok(g.useCommon(u))
  g.monsterHit(m,u,50)
  assert.equal(slowed(u,g.time),false)
  g.time+=1.5
  g.monsterHit(m,u,50)
  assert.ok(slowed(u,g.time))
})

test('a backward seek restores the Lizard warning and burrow clocks independently',()=>{
  const g=new Match(heroes[0]),p=g.player
  const lizard=game=>game.camps.find(c=>c.buff==='lizard'&&c.side===1)
  const m=lizard(g)
  g.time=30
  g.golem(m,0)
  Object.assign(p,m.spawn,{x:m.x-6})
  beginRecording(g)
  g.hurt(p,m,30,false,true)
  captureFrame(g,true)
  g.time=31
  m.x-=.35
  g.golem(m,.1)
  captureFrame(g,true)
  g.time=33
  g.golem(m,0)
  captureFrame(g,true)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  const b=lizard(game)
  seek(33,0)
  assert.ok(!b.returning&&b.action==='Idle')
  seek(31.5,0)
  assert.ok(b.returning&&b.action==='Burrow'&&b.spellAt===31)
  assert.deepEqual(b.den,m.den)
  seek(30.2,0)
  assert.ok(!b.returning&&b.action==='Look'&&b.spellAt===30)
  assert.equal(threatIcon(b,game.player,game.time),'Battle_EnemyInGrass')
})

test('3D playback preserves venom flight and the distinct contact on a backward seek',()=>{
  const {g,release}=setup()
  beginRecording(g)
  const s=release()
  captureFrame(g)
  for(let i=0;i<15;i++){
    g.tick(1/30)
    captureFrame(g)
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  seek(s.release+.25,0)
  assert.ok(game.fx.some(f=>f.contact==='lizard'))
  assert.ok(!game.shots.some(b=>b.venom))
  seek(s.release+.05,0)
  assert.ok(game.shots.some(b=>b.venom&&b.height>0))
  assert.ok(!game.fx.some(f=>f.contact==='lizard'))
})

test('both boars release quills at 460 ms, with separate origins and impact times',()=>{
  for(const [buff,forward,height,ticks] of [['boar',2,1,4],['piglet',.6,0,7]]){
    const {g,m,u,release,badge}=setup(buff,4)
    const hp=u.hp
    assert.equal(m.next,31.6)
    g.time=30.459
    g.golem(m,0)
    assert.ok(!g.shots.length&&m.monsterStrike)
    beginRecording(g)
    const shot=release()
    assert.equal(shot.release,30.46)
    assert.equal(shot.speed,15)
    assert.equal(shot.x,m.x+forward)
    assert.equal(shot.height,height+fieldLift)
    assert.equal(shot.quill,true)
    captureFrame(g)
    for(let i=0;i<ticks;i++){
      assert.equal(u.hp,hp)
      assert.equal(badge(),undefined)
      g.tick(1/30)
      captureFrame(g)
    }
    assert.ok(u.hp<hp)
    assert.equal(!!badge(),buff==='boar')
    assert.ok(!g.shots.includes(shot))
    const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
    seek(g.time,0)
    assert.ok(game.fx.some(f=>f.contact===buff))
    seek(shot.release+.04,0)
    const replay=game.shots.find(s=>s.quill&&s.u.buff===buff)
    const initial=height+fieldLift
    assert.ok(Math.abs(replay.height-(initial+(1.25-initial)*.04*15/(4-forward)))<1e-4)
    assert.ok(!game.fx.some(f=>f.contact===buff))
  }
})

test('the piglet can shoot from one unit beyond its partner on either side',()=>{
  for(const side of [0,1]){
    const g=new Match(heroes[0]),u=g.player
    g.time=30
    const [big,small]=g.camps.find(m=>m.buff==='boar'&&m.side===side).wild.pack
    for(const m of [big,small]){
      g.golem(m,0)
      Object.assign(u,m.spawn,{x:m.x+8.5})
      m.aggro=u
      g.golem(m,0)
      assert.equal(!!m.monsterStrike,m===small)
    }
    Object.assign(u,big.spawn,{x:big.x+8})
    g.golem(big,0)
    assert.ok(big.monsterStrike)
  }
})

test('leaving boar range during the windup cancels the shot, released quills follow a moving hero',()=>{
  for(const early of [true,false]){
    const {g,u,release}=setup('boar',3)
    if(early)u.y+=9
    const shot=release()
    if(early){assert.equal(shot,undefined);continue}
    const hp=u.hp
    u.y+=4
    g.tick(1/30)
    assert.ok(shot.y>shot.u.y&&u.hp===hp)
    for(let i=0;i<8;i++)g.tick(1/30)
    assert.ok(u.hp<hp&&u.campStacks===1)
  }
})

test('camp swipes scan the locked box once, including heroes on either team and lane soldiers',()=>{
  for(const buff of ['cheetah','cub','bear','firebeak','spiketail']){
    const {g,m,u,release}=setup(buff,2)
    const row=campAction(buff)
    assert.equal(row.active,300)
    assert.equal(row.scan,500)
    const [ally,enemy]=[g.heroes[1],g.heroes.find(h=>h.team!==u.team)]
    const end=m.x+row.forward/1000+2
    Object.assign(ally,{x:end,y:m.y-1.5})
    Object.assign(enemy,{x:end,y:m.y+1.5})
    const soldier=g.add(1,'minion',{x:end-4,y:m.y},500,10,1)
    const outside=g.add(0,'minion',{x:end+.001,y:m.y},500,10,1)
    const other=g.add(2,'wild',m,500,10,1)
    g.time=m.monsterStrike.aim
    g.golem(m,0)
    u.y=m.y+1.51
    assert.equal(threatIcon(m,u,g.time),undefined)
    assert.equal(threatIcon(m,ally,g.time),'Battle_MonsterIcon')
    release()
    assert.equal(m.monsterStrike,null)
    for(const v of [u,outside,other])assert.equal(v.hp,v.max,buff)
    for(const v of [ally,enemy,soldier])assert.ok(v.hp<v.max,buff)
    const after=ally.hp
    u.y=m.y
    g.time+=.1
    g.golem(m,0)
    assert.equal(u.hp,u.max,'late entry after contact')
    assert.equal(ally.hp,after)
  }
})

test('a placed swipe survives a target dodging, but a stun or camp reset cancels the attack',()=>{
  for(const mode of ['before','after','stun','reset']){
    const {g,m,u,release}=setup('bear',2)
    const ally=g.heroes[1]
    Object.assign(ally,{x:m.x+2,y:m.y})
    if(mode!=='before'){
      g.time=m.monsterStrike.aim
      g.golem(m,0)
    }
    if(mode==='stun')m.stun=32
    else if(mode==='reset')u.x+=18
    else u.untargetableUntil=32
    release()
    assert.equal(ally.hp<ally.max,mode==='after',mode)
    assert.equal(u.hp,u.max)
    assert.equal(m.monsterStrike,null)
  }
})

test('windup forecasts match camp attack contact, damage and Recall through launch and landing',()=>{
  for(const [buff,d] of [['azure',2],['crimson',2],['bear',2],['cheetah',1],['cub',2],
    ['spiketail',2],['firebeak',2],['lizard',5],['lizard',1],['boar',4],['piglet',4]]){
    for(const jungle of [false,true]){
      const {g,m,u}=setup(buff,d)
      u.jungle=jungle
      u.recall=37
      const strike=m.monsterStrike
      const hits=incomingHits(g,u,true)
      assert.equal(hits?.length,1,buff)
      const [event]=projectIncoming(g,u,hits)
      const {at}=event.hit
      assert.equal(event.hit.source,strike)
      assert.equal(utilityThreats(g,u).recall,at)
      assert.equal(u.hp,u.max)
      assert.equal(g.shots.length,0)
      assert.equal(m.monsterStrike,strike)
      while(g.time<at){
        if(g.shots.length)assert.equal(utilityThreats(g,u)?.recall,at,buff)
        assert.equal(u.hp,u.max,buff)
        g.tick(1/30)
      }
      assert.equal(u.recall,0,buff)
      assert.equal(u.hp,event.hp,buff)
      assert.ok(u.hp<u.max)
    }
  }
})

test('Recall on the exact contact tick beats a box, but a released shot arrives first',()=>{
  for(const [buff,d] of [['bear',2],['azure',2],['lizard',1],['lizard',5],['boar',4]]){
    const {g,u}=setup(buff,d)
    const at=utilityThreats(g,u).recall
    const flying=d>=4
    Object.assign(u,{shield:2000,shieldUntil:35,recall:at})
    assert.equal(utilityThreats(g,u)?.recall,flying?at:undefined,buff)
    while(g.time<at)g.tick(1/30)
    assert.equal(u.returnedAt===at,!flying,buff)
    assert.equal(u.shield<2000,flying,buff)
    assert.equal(u.hp,u.max)
  }
})

test('a locked swipe warns a bystander only in its box, respecting visibility and immunity',()=>{
  const {g,m,u}=setup('bear',2)
  const ally=g.heroes[1]
  Object.assign(ally,{x:m.x+1,y:m.y})
  m.monsterStrike.v=ally
  m.monsterStrike.life=ally.life
  while(!m.monsterStrike.locked)g.tick(1/30)
  const at=utilityThreats(g,u).recall
  const original=g.concealed
  g.concealed=(v,team)=>v===m||original.call(g,v,team)
  assert.equal(utilityThreats(g,u),undefined)
  g.concealed=original
  u.immune=at+1
  assert.equal(utilityThreats(g,u),undefined)
  u.immune=at
  u.y=m.y+1.52
  assert.equal(utilityThreats(g,u),undefined)
  u.y=m.y+1.42
  assert.equal(utilityThreats(g,u).recall,at)
  g.input.move={x:0,y:1}
  assert.equal(utilityThreats(g,u),undefined)
  while(g.time<at)g.tick(1/30)
  assert.equal(u.hp,u.max)
})

test('venom in flight can spend protection ahead of a tower shot without mutating the runner',()=>{
  const {g,u,release}=setup()
  release()
  const tower=g.defenses.find(d=>d.team!==u.team&&d.kind==='tower')
  g.shots.push({u:tower,v:u,life:u.life,x:u.x-5,y:u.y,speed:10,damage:400})
  u.shield=40
  u.shieldUntil=32
  const flight=defenseAlert(g)
  assert.equal(flight.label,'2 shots · Monster first')
  assert.equal(flight.at,advanceTime(g.time,.2))
  assert.equal(u.shield,40)
  assert.ok(!u.campStacks)
  while(g.time<flight.at)g.tick(1/30)
  assert.equal(flight.impact.remaining,u.hp)
  assert.equal(u.campStacks,1)
  while(g.time<flight.followUps[0].at)g.tick(1/30)
  assert.equal(flight.followUps[0].impact.remaining,u.hp)
})

test('camp pursuit resumes at each action lock, independently of damage and cooldown',()=>{
  const locks={azure:[500,500,1400],crimson:[500,500,2310],bear:[1400,1300],cheetah:[500,1500],
    cub:[500,1500],spiketail:[600],firebeak:[600],boar:[1500],piglet:[1500],lizard:[1500]}
  for(const [buff,sequence] of Object.entries(locks)){
    const {g,u,m,release}=setup(buff,1)
    const walks=[]
    g.walkTo=(who,to)=>walks.push([who,to])
    for(const [i,ms] of sequence.entries()){
      const start=g.time,until=start+ms/1000
      assert.equal(m.swing,i,buff)
      assert.ok(Math.abs(m.busy-until)<1e-8,buff)
      release()
      u.x=m.x+m.range+1
      g.time=until-.001
      g.golem(m,1/30)
      assert.equal(walks.length,i,buff)
      g.time=until
      g.golem(m,1/30)
      if(buff==='lizard'){
        assert.equal(walks.length,0)
        assert.equal(m.action,'Idle')
        continue
      }
      assert.equal(walks.length,i+1,buff)
      assert.equal(walks[i][0],m)
      assert.equal(walks[i][1],u)
      u.x=m.x+1
      g.time=m.next
      g.golem(m,0)
    }
  }
})

test('a slow stretches recovery at windup and a stun or leash break can interrupt it',()=>{
  for(const mode of ['slow','stun','reset']){
    const {g,u,m,release}=setup('bear',1)
    release()
    g.time=m.next
    Object.assign(m,{coldUntil:g.time+.2,coldAttack:.2})
    g.golem(m,0)
    const until=g.time+1.3/.8,next=m.next
    release()
    assert.ok(Math.abs(m.busy-until)<1e-8)
    u.x=m.x+4
    let walked
    g.walkTo=(who,to)=>walked=to
    if(mode==='reset'){
      m.x+=1
      u.x=m.x+15
      g.golem(m,1/30)
      assert.ok(m.search&&!walked)
      g.time+=1/30
      g.golem(m,1/30)
      assert.equal(walked,m.spawn)
      assert.equal(m.busy,0)
      continue
    }
    if(mode==='stun')m.stun=g.time+.1
    else g.time=until-.001
    g.golem(m,1/30)
    assert.equal(walked,undefined)
    g.time=mode==='stun'?m.stun:until
    g.golem(m,1/30)
    assert.equal(walked,u)
    assert.equal(m.next,next)
  }
})

test('a kited camp keeps its next swing until the replacement event times out',()=>{
  for(const [buff,delay,span] of [['azure',1.233,10],['crimson',1.233,10],['bear',1.272,5],
    ['cheetah',1.272,5],['cub',1.272,5]])for(const early of [true,false]){
    const {g,m,u,release}=setup(buff,1)
    const deadline=m.attackAt+delay+span
    release()
    u.x=m.x+m.range+1
    g.time=m.next
    g.golem(m,0)
    assert.equal(m.action,'Idle')
    assert.ok(!m.monsterStrike)
    u.x=m.x+1
    g.time=deadline-(early?.001:0)
    g.golem(m,0)
    assert.equal(m.swing,early?1:0,buff)
    assert.ok(m.monsterStrike)
  }
})

test('a stun before the replacement event cancels the follow-up and a later stun preserves it',()=>{
  for(const after of [false,true]){
    const {g,m,release}=setup('azure',1)
    release()
    g.time=m.attackAt+1.233+(after?.001:-.001)
    m.stun=g.time+.2
    g.golem(m,0)
    g.time=m.next
    g.golem(m,0)
    assert.equal(m.swing,after?1:0)
    assert.ok(m.monsterStrike)
  }
})

test('slows stretch only the lead-in to a golem slam and an interrupted second swipe can be retried',()=>{
  for(const interrupt of [false,true]){
    const {g,m,release}=setup('crimson',1)
    release()
    g.time=m.next
    Object.assign(m,{coldUntil:g.time+.1,coldAttack:.25})
    g.golem(m,0)
    assert.equal(m.swing,1)
    const at=g.time+1.223/.75
    assert.ok(Math.abs(m.swingLink.at-at)<1e-8)
    assert.ok(Math.abs(m.swingLink.until-at-10)<1e-8)
    if(interrupt)m.stun=g.time+.6
    release()
    g.time=m.next
    g.golem(m,0)
    assert.equal(m.swing,interrupt?1:2)
    assert.ok(Math.abs(m.monsterStrike.at-g.time-(interrupt?.3:.66))<1e-8)
  }
})

test('leashing a golem clears its follow-up even before the old ten-second deadline',()=>{
  const {g,m,u,release}=setup('azure',1)
  release()
  g.time=m.next
  u.x=m.x+13
  g.golem(m,0)
  assert.ok(m.search&&m.attackAt!=null)
  g.time+=1/30
  g.golem(m,0)
  assert.equal(m.attackAt,null)
  u.x=m.x+1
  m.aggro=u
  g.golem(m,0)
  assert.equal(m.swing,0)
})
