import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {attackTiming} from '../web/attack-timing.js'
import {swingGuide} from '../web/swing-preview.js'
import {targetMarker} from '../web/target-rings.js'
import {beginCharge,spearCount,spearForms} from '../web/ying.js'
const v={x:1,y:0}
function duel(){
  const sounds=[]
  const g=new Match(heroes.find(h=>h.id===538),{},k=>sounds.push(k))
  // Keep the dash corridor outside tower protection for base damage checks.
  g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3).hp=0
  g.bot=()=>{};g.wave=Infinity
  const p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50,hp:2000,ranks:[1,1,1]})
  Object.assign(e,{x:53,y:50,hp:10000,max:10000})
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,p,e,step,sounds}
}

function openField(n,delay=0){
  const scene=duel(),{g,p,e,step}=scene
  g.settings.autoAttack=false
  g.defend=()=>{}
  g.time=1
  Object.assign(p,{x:46,y:47,face:{x:1,y:0},stacks:n,willUntil:6,baseSpeed:0,
    cd:[8,9,10],next:g.time+delay/30})
  Object.assign(e,{x:66,y:47,revealed:8})
  const press=(mode='basic',pressed=true)=>{
    Object.assign(g.input,{attack:true,attackMode:mode,attackPressed:pressed})
    step(1)
    Object.assign(g.input,{attack:false,attackMode:null})
  }
  const strip=()=>swingGuide(g,targetMarker(g),u=>u)?.[0]
  return {...scene,press,strip}
}

test('Spear Will acquires only reachable targets, even when the aim record is longer',()=>{
  for(const [n,reach] of [[1,3.5],[2,7],[3,11.5]]){
    const {g,p,e,press}=openField(n)
    assert.equal(g.attackReach(),reach)
    e.x=p.x+reach+.001
    assert.equal(g.attackTarget(),null)
    assert.ok(!g.canTapAttack(e))
    e.x=p.x+reach
    assert.ok(g.canTapAttack(e))
    press()
    assert.ok(p.lastStrike?.target===e)
    assert.equal(p.action,spearForms[n].action)
  }
})

test('a fresh open attack spends each form once and can catch late entrants without a primary lock',()=>{
  for(const n of [1,2,3]){
    const {g,p,e,press,step,strip}=openField(n)
    const before=p.hp
    press()
    assert.equal(p.action,spearForms[n].action)
    assert.equal(p.stacks,0)
    assert.equal(!!p.shield,n===1)
    assert.deepEqual(p.cd,[6.5,7.5,10])
    assert.equal(p.lastStrike,null)
    assert.ok(!g.input.autoTarget&&!targetMarker(g))
    assert.equal(strip().depth,n===1?2.5:n===2?3.5:5.75)
    step(4)
    assert.equal(p.hp,before)
    e.x=p.x+spearForms[n].reach
    step(40)
    assert.ok(e.hp<10000)
    assert.equal(p.hp>before,n===2)
    assert.equal(strip(),undefined)
  }
})

test('an open queue saves its heading and form through a turn, even when a new target enters range',()=>{
  for(const n of [1,2,3]){
    const {g,p,e,press,step,strip}=openField(n,5)
    g.input.move={x:0,y:1}
    press()
    assert.equal(attackTiming(g).description,spearForms[n].name+' queued')
    assert.equal(strip().angle,0)
    g.input.move={x:-1,y:0}
    e.x=p.x-3.4
    step(3)
    assert.equal(strip().angle,0)
    step(1)
    assert.equal(p.stacks,0)
    assert.equal(strip().angle,0)
    g.input.move={x:0,y:0}
    step(42)
    assert.equal(e.hp,10000)
  }
})

test('release, expiry, interruption, lock changes and specialized filters cannot invent a directional attack',()=>{
  for(const reason of ['early','expires','stun','stop','lock','hold','tower','minion','hero','changed','lost']){
    const {g,p,e,press,step}=openField(2,reason==='early'?7:4)
    if(reason==='expires')p.willUntil=g.time+4/30
    if(reason==='lost')e.x=p.x+4
    press(['tower','minion','hero'].includes(reason)?reason:'basic',reason!=='hold')
    if(reason==='lost'){
      assert.ok(g.input.bufferedAttack?.target===e)
      e.hp=0
    }
    if(reason==='stun')p.stun=g.time+.1
    if(reason==='stop')g.stopAttacks()
    if(reason==='lock'){e.x=p.x+9;g.lockHero(e)}
    if(reason==='changed')p.stacks=3
    step(10)
    assert.equal(p.attackAt==null,true,reason)
    assert.deepEqual(p.cd,[8,9,10],reason)
  }
})

test('Wildfire stops at its exact front and keeps the launch position after the caster turns',()=>{
  const {g,p,e,press,step,strip}=openField(3)
  press()
  e.x=p.x+11.501
  step(30)
  const point=strip().point
  p.x-=2
  p.face={x:0,y:1}
  assert.deepEqual(strip().point,point)
  step(10)
  assert.equal(e.hp,10000)
  assert.equal(strip(),undefined)
})

test('Moonslash hits twice and the first enhanced attack shields, spins and refunds cooldowns',()=>{
  const {g,p,e,step,sounds}=duel()
  g.cast(p,0,v)
  assert.equal(e.hp,10000)
  step(3)
  assert.equal(e.stun,.6)
  step(21)
  assert.equal(e.hp,9640)
  g.attack(p,e)
  assert.ok(p.shield>0)
  assert.equal(p.cd[0],8.5)
  assert.equal(spearCount(p,g.time),0)
  assert.equal(p.action,'Spell4_Run')
  step(23)
  assert.equal(sounds.filter(k=>k==='538-spear1').length,1)
  assert.ok(Math.abs(e.hp-(9640-4*(50+.35*p.atk)))<.01)
})
test('an enhanced attack lets Moonslash recast on the exact refunded tick',()=>{
  const {g,p,e,step}=duel()
  const start=181
  g.time=start/30
  assert.ok(g.cast(p,0,v))
  step(24)
  g.attack(p,e)
  step(230)
  assert.equal(g.cast(p,0,v),false)
  step(1)
  assert.equal(g.time,(start+255)/30)
  assert.ok(g.cast(p,0,v))
})
test('Cloudchaser charge doubles damage and two marks yield a three-hit heal',()=>{
  const {g,p,e,step,sounds}=duel()
  beginCharge(g,p)
  step(46)
  assert.ok(g.cast(p,1,v))
  assert.equal(p.chargingAt,null)
  assert.equal(e.hp,10000)
  step(6)
  assert.equal(e.hp,10000)
  step(1)
  assert.equal(e.hp,9640)
  assert.equal(e.featherRate,.15)
  step(5)
  assert.ok(g.cast(p,0,{x:-1,y:0}))
  step(21)
  const hp=p.hp
  g.attack(p,e)
  step(24)
  assert.equal(p.action,'Spell5')
  let expected=hp
  for(const amount of [90,90,180])expected+=amount*(2-expected/p.max)
  assert.ok(Math.abs(p.hp-expected)<.01)
  assert.ok(e.thrustUntil>g.time)
  assert.ok(sounds.includes('538-spear2'))
})
test('early Starburn recast cancels the return and spends no additional mana',()=>{
  const {g,p,e,step,sounds}=duel()
  p.y=e.y=48
  const x=p.x
  g.cast(p,2,v)
  assert.equal(p.x,x)
  step(17)
  assert.ok(p.x>x&&p.x<x+7)
  const cd=p.cd[2]
  g.hurt(e,p,100)
  assert.equal(p.hp,1930)
  step(4);p.mana=0
  const tip=p.x
  assert.equal(tip,x+7)
  assert.ok(g.cast(p,2,v))
  assert.equal(p.action,'Spell3_3')
  assert.equal(p.cd[2],cd)
  assert.equal(p.stacks,2)
  assert.ok(sounds.includes('538-3'))
  assert.equal(g.cast(p,2,v),false)
  step(29)
  assert.equal(p.x,tip)
})
test('Starburn returns before the sweep, burning the lane and enabling long range Wildfire',()=>{
  const {g,p,e,step,sounds}=duel()
  p.x=46
  e.x=53
  g.cast(p,0,v)
  g.cast(p,2,v)
  step(36)
  assert.ok(p.x>46&&p.x<53)
  step(4)
  assert.equal(p.x,46)
  assert.equal(e.hp,9280)
  e.x=51
  assert.ok(g.cast(p,2,v))
  assert.equal(p.action,'Spell3_2')
  step(17)
  assert.equal(p.stacks,3)
  assert.equal(e.hp,9000)
  e.x=56
  g.input.attack=true
  step(1);g.input.attack=false
  assert.equal(p.action,'Spell6')
  assert.ok(sounds.includes('538-spear3'))
  assert.equal(p.stacks,0)
  step(35) // 5% base attack speed, halved for Spear Will.
  assert.equal(e.hp,9000)
  step(1)
  assert.ok(e.hp<8700)
})
test('Ying loses unused Spear Will and Roaring Sun after their windows',()=>{
  const {g,p,step}=duel()
  g.cast(p,2,v)
  step(155)
  assert.equal(g.canRecast(p,2),false)
  assert.equal(spearCount(p,g.time),0)
})

test('Roaring Sun holds a stationary field and applies the separate Spin and Sweep clocks',()=>{
  for(const early of [true,false]){
    const {g,p,e,step}=duel()
    p.y=e.y=48
    g.cast(p,2,v)
    step(early?20:40)
    e.x=p.x+2
    const hp=e.hp
    assert.ok(g.cast(p,2,v))
    const zones=()=>g.fx.filter(f=>f.kind==='spear'&&f.style==='burn')
    step(5)
    assert.equal(zones().length,early?1:0)
    assert.equal(e.hp,hp)
    step(early?3:1)
    const [zone]=zones()
    assert.deepEqual(zone.p,{x:early?57:50,y:48})
    assert.deepEqual(zone.end,{x:early?57:55.5,y:48})
    assert.equal(zone.r,early?3.5:5.5)
    assert.equal(e.hp,hp-(early?120:230))
    p.y=47
    if(early)step(1)
    for(let i=0;i<(early?14:15);i++){
      if(i)step(6)
      assert.equal(zones().length,1)
      assert.equal(zones()[0],zone)
      assert.equal(zone.p.y,48)
      assert.equal(e.hp,hp-(early?120:180)-50*(i+1))
    }
    step(7)
    assert.deepEqual(zones(),[])
  }
})

test('a forward sweep shares its 120° edge and 5.5-unit reach with the burn',()=>{
  const {g,p,step}=duel()
  g.cast(p,2,v)
  step(42)
  const enemies=g.heroes.slice(5)
  for(const [i,[d,angle]] of [[5.5,60],[5.5,-60],[3,61],[5.51,0],[1,180]].entries()){
    const rad=angle*Math.PI/180
    Object.assign(enemies[i],{x:p.x+d*Math.cos(rad),y:p.y+d*Math.sin(rad),hp:5000,max:5000})
  }
  g.cast(p,2,v)
  step(12)
  assert.deepEqual(enemies.map(e=>e.hp),[4720,4720,5000,5000,5000])
})

test('Moonslash can catch a late entrant once in each active box and misses outside its edges',()=>{
  const {g,p,e,step}=duel()
  e.x=p.x+5.5
  e.y=p.y+1.51
  g.cast(p,0,v)
  step(4)
  assert.equal(e.hp,10000)
  e.y=p.y+1.5
  step(6)
  assert.equal(e.hp,9820)
  step(1)
  assert.equal(e.hp,9640)
  const late=g.heroes[6]
  Object.assign(late,{x:p.x+5.51,y:p.y,hp:2000,max:2000})
  step(6)
  assert.equal(late.hp,2000)
})

test('a returning Sweep aims from the landing even when Ying has passed her target',()=>{
  const {g,p,e,step}=duel()
  p.y=e.y=48
  e.x=52
  assert.ok(g.cast(p,2,v))
  step(33)
  assert.ok(p.x>e.x)
  const tap=g.resolveCast(p,2)
  assert.equal(tap.target,e)
  assert.equal(tap.v.x,1)
  assert.equal(tap.range,2)
  assert.equal(g.resolveCast(p,2,null,e).v.x,1)
})

test('Peacemaker and Devastation catch late entrants only once per swing and heal once per thrust',()=>{
  for(const n of [1,2]){
    const {g,p,e,step}=duel()
    Object.assign(p,{stacks:n,willUntil:5,baseSpeed:0})
    const other=g.heroes[6]
    Object.assign(other,{x:p.x+2,y:p.y+3,hp:10000,max:10000})
    g.attack(p,e)
    e.y+=3
    step(5)
    assert.equal(e.hp,10000)
    e.y=p.y+(n===1?2.5:1.5)
    step(1)
    const damage=10000-e.hp
    assert.ok(damage>0)
    other.y=p.y
    step(1)
    assert.equal(other.hp,e.hp)
    assert.equal(e.hp,10000-damage)
    assert.ok(Math.abs(p.hp-2000-(n===2?90*(2-2000/p.max):0))<.01)
    step(n===1?1:5)
    assert.ok(Math.abs(e.hp-(10000-2*damage))<.01)
  }
})

test('Wildfire can be interrupted before launch and still crosses its full width after release',()=>{
  for(const interrupt of [true,false]){
    const {g,p,e,step}=duel()
    Object.assign(p,{stacks:3,willUntil:5,baseSpeed:0})
    e.x=p.x+11.5
    g.attack(p,e)
    step(29)
    assert.equal(e.hp,10000)
    if(interrupt)p.stun=2
    step(1)
    assert.equal(g.fx.some(f=>f.style==='wildfire'),!interrupt)
    e.y=p.y+1.7
    const other=g.heroes[6]
    Object.assign(other,{x:e.x,y:e.y+.001,hp:10000,max:10000})
    p.stun=2
    step(8)
    assert.equal(e.hp,10000)
    step(1)
    assert.equal(e.hp<10000,!interrupt)
    assert.equal(other.hp,10000)
  }
})
