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
function scene(d=5,player=169,forward=d){
  const g=new Match(hero(player),{arcana:{}}),u=g.player
  g.bot=g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50})
  const a=player===167?u:g.makeHero(hero(167),u.team,1)
  if(a!==u){g.heroes.push(a);g.units.push(a)}
  Object.assign(a,{x:50+d-forward,y:50,ranks:[1,1,1]})
  const minion=(x,y,hp)=>Object.assign(g.add(1,'minion',{x,y},5000,1,1),{
    hp,lane:u.lane,speed:0,baseDefense:{armor:180,resist:60},reward:{gold:42,xp:65}
  })
  const m=minion(50+d,50,36),other=minion(46,52,60)
  const step=(n=1)=>{while(n-->0)g.tick(1/tickRate)}
  return {g,u,a,m,other,d,step,minion,forecast:(start=0)=>laneForecast(g,u,m,d,start)}
}

function launch(s,slot){
  const {g,a,m}=s
  if(slot==='staff'){a.empowered=5;g.attack(a,m)}
  else assert.ok(g.cast(a,slot,east))
}

for(const [slot,d,tick,name] of [[1,5,7,'Furious Advance'],[2,3,5,'Golden Cudgel'],['staff',5,9,'Staff']]){
  test(name+' moves the last-hit bar, helmet and bot to a surviving soldier and pays the shown gold',()=>{
    const s=scene(d),{g,u,a,m,other,step,forecast}=s
    assert.equal(lastHitGuide(g).unit,m)
    launch(s,slot)
    if(slot===2){
      step()
      assert.equal(forecast().hp,36)
      assert.equal(lastHitGuide(g).unit,m)
      step()
    }else step(2)
    const seed=g.seed,charge=a.critCharge,shots=g.shots.slice(),queued=g.queue.slice()
    const cursor=a.sweepDash?.covered,visits=g.pulseFields[0]?.seen.size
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
    assert.equal(a.critCharge,charge)
    assert.equal(a.sweepDash?.covered,cursor)
    assert.equal(g.pulseFields[0]?.seen.size,visits)
    assert.deepEqual(g.shots,shots)
    assert.deepEqual(g.queue,queued)
    g.attack(u,unit)
    step(tick-3)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(10)
    assert.equal(other.hp,0)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  })

  test(name+' ignores retired allies, stale lives, protected and unseen soldiers',()=>{
    const s=scene(d),{g,a,m,forecast,step}=s
    launch(s,slot)
    step(2)
    assert.ok(forecast().hp<=0)
    for(const [unit,key,value] of [[a,'retired',true],[a,'team',m.team],[a,'life',a.life+1],
      [a,'hp',0],[m,'teleportGuards',1],[m,'invulnerable',1],[m,'untargetableUntil',1]]){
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
    // A released Cudgel keeps scanning after interruption.
    assert.equal(forecast().hp<=0,slot===2)
    step(8)
    assert.equal(m.hp===0,slot===2)
  })
}

test('an invulnerable interceptor still starts the vault and a concealed one cannot alter the hint',()=>{
  for(const state of ['invulnerable','hidden','untargetableUntil']){
    const s=scene(),{g,m,step,forecast,minion}=s
    const first=minion(53,51,2500)
    if(state==='hidden'){
      const visible=g.concealed.bind(g)
      g.concealed=(e,...args)=>e===first||visible(e,...args)
    }else first[state]=1
    launch(s,1)
    assert.equal(forecast().hp===0,state!=='invulnerable')
    step(8)
    assert.equal(m.hp===0,state==='untargetableUntil')
    assert.equal(first.hp<2500,state==='hidden')
  }
})

test('the execute threshold uses HP on contact and the dash wins equal-tick ties with projectiles',()=>{
  for(const [before,power,kill] of [[6,101,true],[6,100,false],[7,101,false],[8,101,false]]){
    const s=scene(),{g,u,m,step,forecast}=s
    m.hp=850
    const base=g.bases[u.team]
    g.shots.push({u:base,v:m,life:m.life,x:m.x-before,y:m.y,speed:30,damage:power})
    launch(s,1)
    const expected=forecast().hp
    assert.equal(expected<=0,kill)
    step(8)
    assert.ok(Math.abs(m.hp-Math.max(0,expected))<1e-6,expected+' vs '+m.hp)
  }
})

test('a first round can put the soldier under 15% before a dash beats the next round',()=>{
  const s=scene(4,112),{g,u,m,d,step,forecast}=s
  u.barrage=true
  m.hp=751
  launch(s,1)
  const [first,second]=laneContacts(g,u,m,d).at
  assert.ok(first<6&&second>6)
  const plan=forecast()
  assert.ok(plan.damage>0&&plan.hp===0)
  g.attack(u,m)
  step(first)
  assert.ok(m.hp>0&&m.hp<750)
  step(6-first)
  assert.equal(m.hp,0)
  assert.ok(s.a.double.execute)
})

test('a late Cudgel entry uses the detached center and can only be spent once',()=>{
  const s=scene(4.01),{a,m,step,forecast}=s
  m.hp=3000
  launch(s,2)
  step(5)
  assert.equal(forecast().hp,m.hp)
  a.x=43
  m.x=54
  m.untargetableUntil=8/30
  const predicted=forecast().hp
  assert.ok(predicted<m.hp)
  step(2)
  assert.equal(m.hp,3000)
  step()
  assert.equal(m.hp,predicted)
  assert.equal(forecast().hp,m.hp)
})

test('a staff swing uses its landing box, locked target and local critical order for bystanders',()=>{
  for(const lost of [true,false]){
    const s=scene(),{g,a,m,step,forecast,minion}=s
    const primary=minion(54,50,4000)
    m.hp=3200
    m.y=51.45
    a.empowered=5
    a.critCharge=65
    g.attack(a,primary)
    const charge=a.critCharge
    if(lost)primary.life++
    const predicted=forecast().hp
    assert.equal(predicted<m.hp,!lost)
    assert.equal(a.critCharge,charge)
    step(9)
    assert.ok(Math.abs(m.hp-predicted)<1e-6)
  }
})
