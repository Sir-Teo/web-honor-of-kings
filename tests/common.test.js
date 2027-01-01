import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match,dist} from '../web/game.js'
import {commonSummary} from '../web/skill-details.js'
import {beginTeleport,cancelTeleport} from '../web/portal.js'
import {smitePreview,equippedSpell,executeMarker,flashLanding,disruptHint,areaTargets} from '../web/common.js'
import {open} from '../web/nav.js'

test('Flash moves along aim to open ground, cancels recall and respects cooldown',()=>{
  const cues=[]
  const g=new Match(heroes[0],{},k=>cues.push(k)),p=g.player
  const start={...p}
  p.recall=4
  assert.equal(g.useCommon(p,{x:3,y:-3}),true)
  assert.ok(p.x>start.x&&p.y<start.y&&dist(start,p)<=4.001&&open(p.x,p.y))
  assert.equal(p.recall,0)
  assert.equal(g.useCommon(p),false)
  assert.equal(p.commonReady,120)
  const [departure,arrival]=g.fx.filter(f=>f.kind==='flash')
  assert.equal(departure.start,0)
  assert.equal(arrival.start,.05)
  assert.equal(arrival.arrival,true)
  assert.equal(arrival.duration,departure.duration)
  assert.deepEqual(cues,['flash'])
})
test('Smite ignores heroes, prefers monsters, and costs nothing without targets',()=>{
  const g=new Match(heroes[4]),p=g.player,c=g.camps[0]
  Object.assign(g.heroes[5],{x:p.x,y:p.y})
  assert.equal(g.useCommon(p),false)
  assert.equal(p.commonReady,0)
  const m=g.add(1,'minion',p,500,10,3)
  Object.assign(c,{x:p.x+3,y:p.y,hp:c.max})
  assert.ok(g.useCommon(p))
  assert.equal(c.hp,c.max-1500)
  assert.equal(c.stunStart,0)
  assert.equal(c.stun,1)
  assert.equal(m.hp,500)
  g.time=30
  c.returning=true
  assert.ok(g.useCommon(p))
  assert.equal(m.hp,0)
})
test('Smite skips a protected minion until the last Teleport ends',()=>{
  const g=new Match(heroes[4]),p=g.player
  Object.assign(p,{x:50,y:50,common:'smite'})
  const m=g.add(1,'minion',{x:51,y:50},500,10,3)
  const [one,two]=g.heroes.slice(5)
  for(const u of [one,two])assert.ok(beginTeleport(g,u,m,50))
  assert.equal(m.teleportGuards,2)
  assert.equal(smitePreview(g,p),null)
  assert.equal(g.useCommon(p),false)
  assert.ok(!m.stun)
  cancelTeleport(one)
  assert.equal(smitePreview(g,p),null)
  const other=g.add(1,'minion',{x:53,y:50},500,10,3)
  assert.equal(smitePreview(g,p).target,other)
  assert.equal(g.useCommon(p,{smiteUnit:m}),false)
  assert.equal(p.commonReady,0)
  cancelTeleport(two)
  m.immune=5 // Physical immunity still allows true damage.
  assert.equal(smitePreview(g,p).target,m)
  assert.ok(g.useCommon(p))
  assert.equal(m.hp,0)
  assert.equal(other.hp,500)
})
test('Heal restores health and grants movement to nearby living allies only',()=>{
  const g=new Match(heroes[3]),[p,a,b,c,,enemy]=g.heroes
  for(const v of [p,a,b,c,enemy])Object.assign(v,{x:p.x,y:p.y,hp:v.max/2})
  b.hp=0;c.x+=15
  assert.ok(g.useCommon(p))
  for(const v of [p,a]){
    assert.ok(Math.abs(v.hp-v.max*.65)<1e-8)
    assert.equal(v.healSpeed,2)
  }
  assert.equal(b.hp,0)
  for(const v of [c,enemy])assert.equal(v.hp,v.max/2)
})
test('Purify can break stun and silence, including during recall, but cannot revive',()=>{
  const g=new Match(heroes[0]),p=g.player
  Object.assign(p,{stun:1,silence:1,slow:1,chill:1,burn:{},mark:{},recall:3})
  assert.equal(g.useCommon(p),false)
  p.common='cleanse'
  assert.ok(g.useCommon(p))
  assert.equal(p.indomitable,1.5)
  assert.ok(!p.stun&&!p.silence&&!p.slow&&!p.chill&&!p.burn&&!p.mark&&!p.recall)
  g.time=121;p.hp=0
  assert.equal(g.useCommon(p),false)
})

function arena(common){
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50,common})
  Object.assign(e,{x:53,y:50,hp:1000,max:2000})
  return {g,p,e}
}

test('common spell details follow Tranquility, portal travel and Execute refunds',()=>{
  const {g,p,e}=arena('execute')
  Object.assign(p,{level:15,boots:1423})
  assert.equal(commonSummary(g),'48s cooldown · Ready')
  assert.match(equippedSpell(p).description,/4.8s/)
  e.hp=1
  assert.ok(g.useCommon(p))
  assert.equal(+p.commonDuration.toFixed(2),4.8)
  assert.equal(commonSummary(g),'48s cooldown · 5s left')
  Object.assign(p,{common:'teleport',commonReady:0,portalUsedAt:0})
  assert.equal(commonSummary(g),'40s cooldown · Ready')
  assert.match(equippedSpell(p).description,/40s/)
  g.time=30
  assert.equal(commonSummary(g),'60s cooldown · Ready')
  Object.assign(p,{common:'flash',level:1})
  assert.equal(commonSummary(g),'108s cooldown · Ready')
  assert.ok(g.useCommon(p))
  assert.equal(p.commonDuration,108)
})

test('Execute hits only nearby injured heroes, scales with missing health and refunds on a kill',()=>{
  const {g,p,e}=arena('execute')
  const m=g.add(1,'minion',p,10,5,2)
  const low=g.heroes[6]
  Object.assign(low,{x:49,y:50,hp:10})
  assert.ok(g.useCommon(p))
  assert.equal(e.hp,840)
  assert.equal(m.hp,10)
  assert.equal(low.hp,0)
  assert.equal(p.commonReady,6)
  assert.equal(p.commonDuration,6)
  g.time=6
  e.x=60
  assert.equal(g.useCommon(p),false)
  e.x=52
  assert.ok(g.useCommon(p))
  assert.equal(p.commonReady,66)
  assert.equal(p.commonDuration,60)
})

test('Sprint clears slows, halves new slows and grants extra speed outside combat',()=>{
  const {g,p,e}=arena('sprint')
  Object.assign(p,{slow:5,chill:6,featherSlow:2,siegeSlow:1})
  assert.ok(g.useCommon(p))
  assert.equal(p.slow+p.chill+p.featherSlow+p.siegeSlow,0)
  function distance(points){
    const x=p.x
    g.walk(p,{x:1,y:0},.02)
    assert.ok(Math.abs(p.x-x-.02*points/100)<1e-6)
  }
  distance(561.25) // 385 × 1.5 crosses both haste brackets
  g.hurt(e,p,10)
  distance(500.4)
  p.slow=20
  distance(385*1.3*.775)
  g.time=10
  distance(230.875) // 211.75 raw after Sprint expires
})

test('Stun interrupts recalls and respects crowd control immunity and Frenzy',()=>{
  const {g,p,e}=arena('stun')
  const m=g.add(1,'minion',p,10,5,2)
  const immune=g.add(1,'minion',p,10,5,2)
  immune.indomitable=4
  e.common='frenzy'
  g.useCommon(e);e.recall=4
  assert.ok(g.useCommon(p))
  assert.equal(e.recall,0)
  assert.equal(e.stun,.75*.85)
  assert.equal(m.stun,.75)
  assert.equal(m.slow,1)
  assert.equal(immune.stun,0)
})

test('Frenzy grants physical and magic lifesteal for seven seconds',()=>{
  const {g,p,e}=arena('frenzy')
  p.hp=1000
  assert.ok(g.useCommon(p))
  g.hurt(p,e,100)
  assert.equal(p.hp,1022)
  g.hurt(p,e,100,true)
  assert.equal(p.hp,1055)
  assert.equal(e.hp,780)
  g.time=7
  g.hurt(p,e,100)
  assert.equal(e.hp,680)
  assert.equal(p.hp,1055)
})

test('Intimidate reduces incoming damage and repeated debuffs have half strength',()=>{
  const {g,p,e}=arena('intimidate')
  const ally=g.heroes[1]
  Object.assign(ally,{x:50,y:50,common:'intimidate'})
  assert.ok(g.useCommon(p))
  g.hurt(e,p,100)
  assert.equal(p.hp,p.max-60)
  g.time=4.5
  assert.ok(g.useCommon(ally))
  g.hurt(e,p,200)
  assert.equal(p.hp,p.max-235)
  e.common='cleanse'
  g.useCommon(e)
  g.hurt(e,p,100)
  assert.equal(p.hp,p.max-335)
})

test('Disrupt scales with match time, repeated casts add one second and allies fortify',()=>{
  for(const [time,duration] of [[0,2],[240,3.5],[600,5]]){
    const {g,p}=arena('disrupt')
    g.time=time
    const d=g.defenses.find(v=>v.team&&v.tier===3)
    Object.assign(p,{x:d.x,y:d.y})
    assert.ok(g.useCommon(p))
    assert.equal(d.stun,time+duration)
    assert.equal(disruptHint(g,p),'Disable enemy tower · 1s')
    const ally=g.heroes[1]
    Object.assign(ally,{x:d.x,y:d.y,common:'disrupt'})
    assert.ok(g.useCommon(ally))
    assert.equal(d.stun,time+duration+1)
    assert.equal(d.disabledBySpellUntil,d.stun)
  }
  const {g,p,e}=arena('disrupt')
  const d=g.defenses.find(v=>!v.team&&v.tier===3)
  Object.assign(p,{x:d.x,y:d.y})
  assert.equal(disruptHint(g,p),'Fortify allied tower · 4s')
  assert.ok(g.useCommon(p))
  g.hurt(e,d,100)
  assert.equal(d.hp,d.max)
  g.attack(d,e)
  assert.equal(d.next,.5)
  g.time=4
  g.hurt(e,d,100)
  assert.ok(d.hp<d.max)
})

test('Disrupt regains full strength on its first ready tick for either team',()=>{
  for(const team of [0,1]){
    const {g,p}=arena('disrupt')
    const d=g.defenses.find(v=>v.team===team&&v.tier===3)
    Object.assign(p,{x:d.x,y:d.y})
    for(let phase=0;phase<30;phase++){
      const start=124*30+phase,ready=start+90*30
      p.commonReady=d.disruptUntil=d.stun=d.fortifiedUntil=0
      g.time=start/30
      assert.ok(g.useCommon(p))
      g.time=(ready-1)/30
      assert.equal(g.useCommon(p),false)
      assert.match(disruptHint(g,p),/1s$/)
      g.time=ready/30
      assert.equal(disruptHint(g,p),team?'Disable enemy tower · 2s':'Fortify allied tower · 4s')
      assert.ok(g.useCommon(p))
      assert.equal(team?d.stun:d.fortifiedUntil,(ready+(team?60:120))/30)
    }
  }
})

test('common effects end on the advertised tick across clock boundaries',()=>{
  for(const [common,key,seconds] of [['heal','healSpeed',2],['cleanse','purifyUntil',1.5],
    ['sprint','sprintUntil',10],['frenzy','rageUntil',7],['intimidate','guardUntil',4]]){
    const {g,p,e}=arena(common)
    for(let phase=0;phase<30;phase++){
      const start=127*30+phase
      g.time=start/30
      p.commonReady=0
      assert.ok(g.useCommon(p))
      assert.equal(p[key],(start+seconds*30)/30,key)
      if(common==='cleanse')assert.equal(p.indomitable,p[key])
      if(common==='intimidate'){
        assert.equal(e.weakenedUntil,p[key])
        assert.equal(e.intimidatedUntil,(start+150)/30)
      }
    }
  }
})

test('Fortify speeds up only the portion of a pending shot covered by the buff',()=>{
  for(const kind of ['base','tower']){
    const {g,p,e}=arena('disrupt')
    const d=g.defenses.find(v=>!v.team&&v.kind===kind)
    Object.assign(p,{x:d.x,y:d.y})
    d.next=.75
    assert.ok(g.useCommon(p))
    assert.equal(d.next,.375)
    g.time=3.75
    g.attack(d,e)
    assert.equal(d.next,4.5)
    const ally=g.heroes[1]
    Object.assign(ally,{x:d.x,y:d.y,common:'disrupt'})
    g.time=3.875
    assert.ok(g.useCommon(ally))
    assert.equal(d.next,4.25)
    assert.equal(d.fortifiedAt,0)
    assert.equal(d.fortifiedUntil,5)
    assert.equal(d.invulnerable,5)
    g.time=5
    g.attack(d,e)
    assert.equal(d.next,6)
  }
})

test('Execute marker follows range, missing HP, shield layers and the actual killing hit',()=>{
  const {g,p,e}=arena('execute')
  Object.assign(e,{hp:200,shield:28,rescue:30,rescueUntil:1,stormShield:30,stormUntil:1})
  assert.equal(executeMarker(g,e).lethal,true)
  assert.ok(Math.abs(executeMarker(g,e).limit-200)<1e-8)
  e.hp++
  assert.equal(executeMarker(g,e).lethal,false)
  e.hp--
  e.x=56
  assert.equal(executeMarker(g,e).lethal,false)
  e.x=55
  assert.equal(executeMarker(g,e).lethal,true)
  assert.ok(g.useCommon(p))
  assert.equal(e.hp,0)
  assert.equal(p.commonDuration,6)
})

test('Execute does not advertise a kill through fog, immunity, silence, cooldown or death',()=>{
  const {g,p,e}=arena('execute')
  Object.assign(e,{hp:1,shield:0})
  assert.equal(executeMarker(g,e).lethal,true)
  for(const [u,key] of [[e,'invulnerable'],[p,'stun'],[p,'silence'],[p,'commonReady']]){
    u[key]=1
    assert.equal(executeMarker(g,e),null)
    u[key]=0
  }
  g.concealed=()=>true
  assert.equal(executeMarker(g,e),null)
  g.concealed=()=>false
  assert.equal(executeMarker(g,p),null)
  p.hp=0
  assert.equal(executeMarker(g,e),null)
})

test('Flash previews clear thin walls, stop short of thick walls and reject blocked landings',()=>{
  for(const [x,y,expected] of [[32,35,36],[41,38,44],[43.75,37,47.75],[49.5,36,null]]){
    const g=new Match(heroes[0]),p=g.player
    Object.assign(p,{x,y,face:{x:1,y:0}})
    assert.ok(open(x,y))
    const landing=flashLanding(p,null)
    assert.equal(landing?.x??null,expected)
    assert.equal(g.useCommon(p,{x:8,y:0}),!!landing)
    assert.deepEqual([p.x,p.y],[expected??x,y])
    assert.equal(p.commonReady,landing?120:0)
    if(!landing)assert.equal(g.fx.length,0)
  }
})

test('area previews respect vision without giving invisible enemies immunity',()=>{
  for(const key of ['execute','stun','intimidate']){
    const g=new Match(heroes[0]),u=g.player,[visible,hidden,immune]=g.heroes.slice(5)
    Object.assign(u,{common:key,x:50,y:50})
    for(const e of [visible,hidden,immune])Object.assign(e,{x:51,y:50,hp:1000})
    visible.revealed=1
    hidden.hiddenUntil=5
    immune.invulnerable=2
    const minion=g.add(1,'minion',{x:52,y:50},500,1,1)
    const preview=areaTargets(g,u,true)
    assert.ok(preview.includes(visible))
    assert.ok(!preview.includes(hidden)&&!preview.includes(immune))
    assert.equal(preview.includes(minion),key!=='execute')
    assert.ok(g.useCommon(u))
    for(const e of [visible,hidden])assert.ok(key==='execute'?e.hp<1000:key==='stun'?e.stun>0:e.weakenedUntil>0)
    assert.equal(immune.hp,1000)
    assert.ok(!immune.stun&&!immune.weakenedUntil)
  }
})

test('Smite preview follows aim, boss penalties, cooldown and visibility',()=>{
  const g=new Match(heroes[0]),p=g.player,b=g.bosses[0],c=g.camps[0]
  Object.assign(p,{x:50,y:50,common:'smite',level:1,primalUntil:20})
  Object.assign(b,{x:55,y:50,hp:601,invulnerable:0})
  Object.assign(c,{x:49,y:50,hp:1200})
  const aim={x:1,y:0,distance:5}
  assert.deepEqual(smitePreview(g,p),{target:c,damage:1500,lethal:true})
  assert.deepEqual(smitePreview(g,p,aim),{target:b,damage:600,lethal:false})
  b.hp=600
  assert.equal(smitePreview(g,p,aim).lethal,true)
  p.commonReady=5
  assert.equal(smitePreview(g,p,aim),null)
  p.commonReady=0
  g.concealed=()=>true
  assert.equal(smitePreview(g,p,aim),null)
  assert.equal(g.useCommon(p,{smiteUnit:b}),false)
  assert.equal(p.commonReady,0)
  // Blind directional casts can still connect without revealing a target.
  assert.ok(g.useCommon(p,aim))
  assert.equal(b.hp,0)
  assert.equal(c.hp,1200)
})
