import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {laneForecast,lastHitHint,laneContacts} from '../web/lane-impact.js'
import {lanePlan} from '../web/bot-lane.js'
import {lastHitGuide} from '../web/attack-hints.js'
import {tickRate} from '../web/match-clock.js'
const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0}
function scene(d=5){
  const g=new Match(hero(169),{arcana:{}}),u=g.player
  g.bot=g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50})
  const a=g.makeHero(hero(166),u.team,1)
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(a,{x:50,y:50,ranks:[1,1,1]})
  const minion=(x,y,hp)=>Object.assign(g.add(1,'minion',{x,y},5000,1,1),{
    hp,lane:u.lane,speed:0,baseDefense:{armor:180,resist:60},reward:{gold:42,xp:65}
  })
  const m=minion(50+d,50,36),other=minion(46,52,60)
  const step=(n=1)=>{while(n-->0)g.tick(1/tickRate)}
  return {g,u,a,m,other,d,step,minion,forecast:(start=0)=>laneForecast(g,u,m,d,start)}
}

function release(s,name){
  const {g,a,m,step}=s
  if(name==='Whirl'){
    a.x=51
    assert.ok(g.cast(a,1))
    a.x=52
    step()
    return 2
  }
  if(name==='Excalibur'){
    Object.assign(g.heroes[5],{x:m.x,y:m.y,revealed:5})
    assert.ok(g.cast(a,2,east))
    return 11
  }
  if(name==='Seal'){
    const v=g.heroes.find(e=>e.team===m.team)
    Object.assign(v,{x:m.x,y:m.y,revealed:5})
    // A late entrant misses the original landing.
    m.x+=4
    assert.ok(g.cast(a,2,east))
    step(11)
    m.x-=4
    return 3
  }
  if(name==='Charge')a.charge=5
  else a.x=53
  g.attack(a,m)
  step(2)
  return name==='Charge'?7:4
}

for(const name of ['Whirl','Seal','Excalibur','Charge','Sword']){
  test(name+' redirects the last-hit hint, bot and tap before the ally takes the first soldier',()=>{
    const s=scene(),{g,u,a,m,other,step,forecast}=s
    assert.equal(lastHitGuide(g).unit,m)
    const ticks=release(s,name)
    const field=a.whirls?.[0]||g.pulseFields[0]
    const seed=g.seed,jobs=g.queue.slice(),shots=g.shots.slice(),i=field?.next
    assert.ok(forecast().hp<=0)
    assert.equal(lastHitHint(g,m),false)
    assert.equal(lastHitHint(g,other),true)
    assert.equal(lanePlan(g,u,m).target,other)
    g.input.hover=m
    assert.equal(g.auxiliaryTarget('minion'),m)
    assert.ok(!lastHitGuide(g))
    g.input.hover=null
    const {unit,gold}=lastHitGuide(g)
    assert.equal(unit,other)
    assert.equal(g.seed,seed)
    assert.equal(field?.next,i)
    assert.ok(!field?.visits.has(m))
    assert.deepEqual(g.queue,jobs)
    assert.deepEqual(g.shots,shots)
    g.attack(u,unit)
    step(ticks-1)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(12)
    assert.equal(other.hp,0)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  })

  test(name+' respects stale lives, protected soldiers and lost vision',()=>{
    const s=scene(),{g,a,m,forecast}=s
    release(s,name)
    assert.ok(forecast().hp<=0)
    for(const [unit,key,value] of [[a,'retired',true],[a,'team',m.team],[a,'life',a.life+1],[a,'hp',0],
      [m,'teleportGuards',1],[m,'invulnerable',1],[m,'untargetableUntil',1]]){
      const old=unit[key]
      unit[key]=value
      assert.equal(forecast().hp,m.hp,key)
      unit[key]=old
    }
    const visible=g.concealed.bind(g)
    g.concealed=(e,...args)=>e===m||visible(e,...args)
    assert.equal(forecast().hp,m.hp)
    g.concealed=visible
    a.stun=1
    assert.equal(forecast().hp<=0,name==='Whirl'||name==='Seal')
  })
}

test('a late Whirl visit delays the same soldier’s next hit, even after re-entry',()=>{
  const s=scene(),{a,m,step,forecast}=s
  m.hp=3500
  release(s,'Whirl')
  const first=forecast().hp
  assert.ok(first<m.hp)
  step(2)
  assert.equal(m.hp,first)
  assert.equal(forecast().hp,first)
  a.x=50
  step(19)
  assert.equal(forecast().hp,first)
  a.x=51.5
  const second=forecast().hp
  assert.ok(second<first)
  step(7)
  assert.equal(m.hp,first)
  step()
  assert.equal(m.hp,second)
})

test('seal burns stay at the original center and stop after five visits',()=>{
  const s=scene(),{g,a,m,step,forecast}=s
  m.hp=4200
  release(s,'Seal')
  a.x=45
  const [field]=g.pulseFields
  for(let i=1;i<=5;i++){
    const hp=forecast().hp
    assert.ok(hp<m.hp)
    step(i===1?3:8)
    assert.equal(m.hp,hp)
    assert.equal(field.visits.get(m).count,i)
    step(19)
  }
  assert.equal(forecast().hp,m.hp)
  const hp=m.hp
  step(8)
  assert.equal(m.hp,hp)
})

test('the soldier on the edge of a sword sweep depends on a valid primary lock',()=>{
  for(const lost of [true,false]){
    const {g,a,m,step,forecast,minion}=scene(2)
    m.hp=3400
    m.y+=.55
    const primary=minion(52,50,3500)
    g.attack(a,primary)
    if(lost)primary.life++
    const charge=a.critCharge,hp=forecast().hp
    assert.equal(hp<m.hp,!lost)
    assert.equal(a.critCharge,charge)
    step(7)
    assert.ok(Math.abs(m.hp-hp)<1e-6)
  }
})

test('a shield scan beats a same-tick arrow but a shot one tick earlier earns the gold',()=>{
  for(const lead of [0,1]){
    const {g,u,a,m,step,d,forecast}=scene()
    const [tick]=laneContacts(g,u,m,d).at
    m.hp=3000
    a.x=52
    assert.ok(g.cast(a,1))
    step(27-tick-lead)
    m.hp=36
    assert.equal(forecast().hp>0,!!lead)
    g.attack(u,m)
    step(tick-1)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),lead?['+54g']:[])
  }
})

for(const seal of [false,true])test((seal?'Seal':'Whirl')+' follows soldiers entering and leaving the radius before a Last Hit tap lands',()=>{
  for(const [gap,dir,tick] of [[3.65,-1,3],[3.94,-1,6],[4.29,-1,9],[3.4,1,0]]){
    const {g,u,a,m,other,step,forecast}=scene()
    a.x=m.x-gap
    if(seal){
      const e=g.heroes.find(e=>e.team===m.team)
      Object.assign(e,{x:a.x,y:a.y,revealed:5})
      a.x-=3
    }
    // Let the first scan pass without spending the soldier's visit.
    m.invulnerable=seal ? .37 : .01
    assert.ok(g.cast(a,seal?2:1,east))
    if(seal)step(11)
    Object.assign(m,{speed:3.5,invulnerable:0})
    Object.assign(g.add(0,'minion',{x:m.x+dir*3.5,y:m.y},4000,0,1),{speed:0,lane:u.lane})
    g.bot=(b,dt)=>{if(b===m)Match.prototype.bot.call(g,b,dt)}
    const f=seal?g.pulseFields.find(f=>f.u===a):a.whirls[0]
    const state=()=>[f.next,f.visits.get(m),m.hp,m.x,m.stun,g.queue.length,g.seed]
    const before=state()
    assert.equal(forecast().hp<=0,!!tick)
    assert.equal(lastHitGuide(g)?.unit,tick?other:m)
    assert.equal(g.auxiliaryTarget('minion'),tick?other:m)
    assert.equal(lanePlan(g,u,m).target,tick?other:m)
    assert.deepEqual(state(),before)
    step(tick?tick-1:10)
    assert.equal(m.hp,36)
    if(!tick)continue
    step()
    assert.equal(m.hp,0)
    assert.equal(f.visits.get(m).count,1)
  }
})

test('Whirl follows Charge or Excalibur into range and drops a Charge with a lost primary lock',()=>{
  for(const [mode,tick] of [['charge',5],['excalibur',8],['lost',0]]){
    const {g,u,a,m,step,forecast}=scene()
    const e=Object.assign(g.heroes[5],{x:56,y:50,revealed:5})
    assert.ok(g.cast(a,1))
    step()
    if(mode==='excalibur')assert.ok(g.cast(a,2,east))
    else{
      a.charge=5
      g.attack(a,e)
      if(mode==='lost')e.life++
    }
    assert.equal(forecast().hp<=0,!!tick)
    assert.equal(g.auxiliaryTarget('minion')===m,!tick)
    assert.equal(a.x,50)
    step(tick?tick-1:10)
    assert.equal(m.hp,36)
    if(!tick)continue
    step()
    assert.equal(m.hp,0)
    assert.equal(a.whirls[0].visits.get(m).count,1)
  }
})

test('Excalibur uses the visible target’s dash at landing, including a same-tick tie with an arrow',()=>{
  for(const late of [true,false])for(const enters of [true,false]){
    const {g,a,u,m,step,forecast,other}=scene()
    // At Arthur's landing tick the two-step dash is between its sweeps.
    const e=Object.assign(g.makeHero(hero(193),1,1),{x:m.x-(enters?5:2),y:m.y,ranks:[1,1,1],revealed:5})
    g.heroes.push(e);g.units.push(e)
    if(!late)g.heroes.reverse()
    a.x=e.x-2
    assert.ok(g.cast(a,2,east))
    assert.ok(g.cast(e,1,{x:enters?1:-1,y:0}))
    const center={...a.excalibur.center}
    assert.equal(forecast().hp<=0,enters)
    assert.equal(g.auxiliaryTarget('minion'),enters?other:m)
    assert.deepEqual(a.excalibur.center,center)
    step(10)
    assert.equal(m.hp,36)
    step()
    assert.equal(!m.hp,enters)
  }
})

function crossing(id,early,gap,delay,whirl=false){
  const s=scene(),{g,a,m,step}=s
  const e=Object.assign(g.makeHero(hero(id),1,1),{x:m.x,y:m.y-gap,ranks:[1,1,1],revealed:5})
  g.heroes.push(e);g.units.push(e)
  if(early)g.heroes.reverse()
  Object.assign(a,{x:e.x-4.5,y:e.y})
  if(whirl){assert.ok(g.cast(a,1));step()}
  assert.ok(g.cast(a,2,east))
  step(delay)
  let lock
  if(id===537)assert.ok(g.cast(e,0,{x:0,y:1}))
  else{
    lock=g.add(0,'minion',{x:e.x,y:e.y+5.5},5000,1,1)
    if(id===167)e.empowered=g.time+4
    else e.charge=g.time+4
    g.attack(e,lock)
    assert.ok(e.staffDash||e.chargeDash)
  }
  return {...s,e,lock}
}

test('Excalibur samples the last dash step on Arthur’s turn before switching the Last Hit tap',()=>{
  for(const id of [537,166,167])for(const early of [false,true]){
    // Charge needs four movement steps, staff and Thunderblaze need one.
    const n=id===166?4:1
    const {g,u,m,other,e,step,forecast}=crossing(id,early,id===166?3.9:3.65,11-n)
    const from=e.y
    assert.equal(forecast().hp<=0,early)
    assert.equal(lastHitGuide(g)?.unit,early?other:m)
    assert.equal(g.auxiliaryTarget('minion'),early?other:m)
    assert.equal(e.y,from)
    step(n)
    assert.equal(!m.hp,early)
  }
})

test('Whirl follows the sword to the visible landing but stops tracking a lost or interrupted dash',()=>{
  for(const id of [537,166,167])for(const stop of ['none','sword',id===537?'stun':'attack','hidden']){
    const {g,a,m,e,lock,step,forecast}=crossing(id,false,4,5,true)
    m.hp=3500
    if(stop==='attack')lock.life++
    if(stop==='sword')e.life++
    if(stop==='stun')e.stun=g.time+1
    if(stop==='hidden'){e.revealed=0;e.hiddenUntil=g.time+1}
    const hp=forecast().hp
    assert.equal(hp<3300,stop==='none')
    assert.ok(!a.whirls[0].visits.has(m))
    step(11)
    assert.ok(Math.abs(hp-m.hp)<1e-6)
    assert.equal(a.whirls[0].visits.has(m),stop==='none')
  }
})
