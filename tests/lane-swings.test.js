import test from 'node:test'
import assert from 'node:assert/strict'
import {attackTiming} from '../web/attack-timing.js'
import {lanePlan} from '../web/bot-lane.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {laneForecast,lastHitHint,laneContacts} from '../web/lane-impact.js'
import {lastHitGuide} from '../web/attack-hints.js'
import {tickRate} from '../web/match-clock.js'

const hero=id=>heroes.find(h=>h.id===id)
const melee=[166,105,117,123,129,153,167,193,114,538]
function scene(id){
  const g=new Match(hero(169),{arcana:{},autoAttack:false}),u=g.player
  g.time=60
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  Object.assign(u,{x:50,y:50,nextShop:100,revealed:100})
  const a=g.makeHero(hero(id),0,1)
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(a,{x:52,y:50,ranks:[1,1,1],nextShop:100,revealed:100})
  const troop=(x,y,hp=38,team=1)=>Object.assign(g.add(team,'minion',{x,y},800,1,1.5),{
    hp,speed:0,lane:u.lane,skin:'warrior'+team,baseDefense:{armor:180,resist:60},reward:{gold:42,xp:65}
  })
  const m=troop(54,50),other=troop(47,52,50)
  const step=(n=1)=>{while(n-->0)g.tick(1/tickRate)}
  const press=()=>{
    Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'minion'})
    step()
    g.input.attack=false
    g.input.attackMode=null
  }
  const guide=()=>lastHitGuide(g,g.attackReach(),new Map())
  const forecast=(start=1)=>laneForecast(g,u,m,Math.hypot(m.x-u.x,m.y-u.y),start)
  return {g,u,a,m,other,step,press,guide,forecast,troop}
}

for(const id of melee){
  test(hero(id).name+' swings leave the surviving last hit for a tap or bot',()=>{
    for(const arc of [false,true]){
      const {g,u,a,m,other,troop,guide,step,press}=scene(id)
      assert.equal(guide().unit,m)
      const lock=arc?troop(54,50.45,799):m
      g.attack(a,lock)
      const shot=g.shots.at(-1),charge=a.critCharge,seed=g.seed
      const due=Math.ceil((shot.meleeAt-g.time)*tickRate-1e-8)
      assert.equal(lastHitHint(g,m),false)
      assert.equal(lastHitHint(g,other),true)
      assert.equal(lanePlan(g,u,m).target,other)
      g.input.hover=m
      assert.equal(g.auxiliaryTarget('minion'),m)
      assert.equal(guide(),undefined)
      g.input.hover=null
      const hint=guide()
      assert.equal(hint?.unit,other)
      assert.equal(hint.gold,54)
      assert.equal(a.critCharge,charge)
      assert.equal(g.seed,seed)
      assert.equal(shot.done,undefined)
      press()
      assert.equal(g.input.focus,other)
      step(due-2)
      assert.equal(m.hp,38)
      step()
      assert.equal(m.hp,0)
      step(9)
      assert.equal(other.hp,0)
      assert.ok(g.fx.some(f=>f.lastHit&&f.text==='+54g'))
    }
  })
}

test('a missed, hidden, stunned or replaced primary cancels the entire sweep forecast',()=>{
  const {g,a,m,guide,troop,other}=scene(105)
  const lock=troop(54,50.45,799)
  g.attack(a,lock)
  assert.equal(guide()?.unit,other)
  for(const [unit,key,value] of [[lock,'life',2],[lock,'hp',0],[lock,'x',60],[a,'stun',61],
    [a,'retired',true],[a,'life',2],[a,'hp',0]]){
    const original=unit[key]
    unit[key]=value
    assert.equal(guide()?.unit,m,key)
    unit[key]=original
  }
  const concealed=g.concealed.bind(g)
  g.concealed=(e,...args)=>e===lock||concealed(e,...args)
  assert.equal(guide()?.unit,m)
  g.concealed=concealed
  assert.equal(guide()?.unit,other)
})

test('a hammer that lands after the arrow cannot steal its last hit',()=>{
  const {g,a,m,troop,guide,other,step}=scene(117)
  a.hammer=62
  g.attack(a,troop(54,50.4,799))
  assert.equal(guide()?.unit,m)
  step(6)
  assert.equal(guide()?.unit,other)
  step(8)
  assert.equal(m.hp,0)
})

test('Kaizer commits his follow-up before it enters the projectile list',()=>{
  const {g,a,m,other,guide,step}=scene(193)
  a.empowered=62
  g.attack(a,m)
  assert.equal(g.shots.length,0)
  assert.equal(guide()?.unit,other)
  const dash=a.tempestDash
  a.action='Run'
  assert.equal(guide()?.unit,m)
  a.action='Spell2_1'
  m.x=dash.to.x+a.range+1.21
  assert.equal(guide()?.unit,m)
  step(12)
  assert.equal(m.hp,38)
})

test('an enchanted halberd bypasses armor and immunity on contact, including its arc',()=>{
  for(const enchant of [60.1,61])for(const immune of [0,61]){
    const {g,a,m,troop,step,forecast}=scene(123)
    m.hp=760
    m.immune=immune
    a.enchant=enchant
    g.attack(a,troop(54,50.45,799))
    const expected=forecast().hp
    step(6)
    assert.equal(m.hp,expected)
    assert.equal(m.hp===760,immune>60&&enchant<60.2)
  }
})

test('moving soldiers can enter or leave the swing and change isolation without touching live state',()=>{
  for(const direction of [1,-1]){
    const {g,a,m,troop,step,forecast}=scene(193)
    g.bot=(v,dt)=>{if(v.kind==='minion')Match.prototype.bot.call(g,v,dt)}
    m.hp=790
    const nearby=troop(54,51.5-direction*.1,790)
    nearby.speed=3.5
    troop(54,nearby.y+direction*5,800,0)
    g.attack(a,m)
    const start=nearby.y
    const expected=forecast().hp
    const side=laneForecast(g,g.player,nearby,4,1).hp
    assert.equal(nearby.y,start)
    assert.equal(nearby.windup,undefined)
    assert.equal(nearby.hp,790)
    step(6)
    assert.equal(m.hp,expected)
    assert.equal(nearby.hp,side)
    assert.equal(nearby.hp===790,direction===1)
  }
})

test('an ally starting after a reservation warns without moving the lock, and a second tap replaces it',()=>{
  const {g,u,a,m,troop,other,press,step}=scene(123)
  u.next=g.time+.16
  press()
  assert.equal(g.input.bufferedAttack.target,m)
  assert.equal(attackTiming(g).description,'Last Hit queued')
  g.attack(a,troop(54,50.45,799))
  step()
  assert.equal(attackTiming(g).description,'Last Hit queued · Target falls first')
  assert.equal(g.input.bufferedAttack.target,m)
  g.settings.lastHitHints=false
  assert.equal(attackTiming(g).risk,undefined)
  g.settings.lastHitHints=true
  a.stun=61
  assert.equal(attackTiming(g).risk,undefined)
  a.stun=0
  press()
  assert.equal(g.input.bufferedAttack.target,other)
  assert.equal(attackTiming(g).description,'Last Hit queued')
  step(18)
  assert.equal(m.hp,0)
  assert.equal(other.hp,0)
  assert.ok(g.fx.some(f=>f.lastHit&&f.text==='+54g'))
})

test('a nonlethal sweep creates a last hit before the minion loses HP',()=>{
  const {g,a,m,other,troop,guide,press,step}=scene(123)
  other.hp=0
  m.hp=215
  assert.equal(guide(),undefined)
  g.attack(a,troop(54,50.45,799))
  assert.equal(guide()?.unit,m)
  assert.equal(m.hp,215)
  press()
  step(5)
  assert.ok(m.hp>0&&m.hp<50)
  step(10)
  assert.equal(m.hp,0)
  assert.ok(g.fx.some(f=>f.lastHit&&f.text==='+54g'))
})

// Compare both sides of the contact deadline. Hou Yi's arrow can arrive
// before a slower hammer even when the hammer was committed first.
if(process.env.LANE_SWEEP==='1')test('480 melee windups agree with actual HP at early and late arrow arrivals',()=>{
  for(const id of melee)for(const arc of [true,false])for(const direction of [0,1,-1]){
    for(const offset of [0,.95,1.51,1.94])for(const special of [false,true]){
      const {g,u,a,m,step,forecast,troop}=scene(id)
      if(special){
        if(id===123)a.enchant=62
        if(id===117)a.hammer=62
        if(id===193||id===167)a.empowered=62
        if(id===105)a.ramHits=2
        if(id===166)a.charge=62
      }
      m.hp=790
      const lock=arc?troop(54,50,799):m
      if(arc)m.y+=offset
      else m.x+=Math.min(offset,a.range-2-.03)
      if(direction){
        g.bot=(v,dt)=>{if(v.kind==='minion')Match.prototype.bot.call(g,v,dt)}
        m.speed=3.5
        troop(m.x+direction*5,m.y,800,0)
      }
      g.attack(a,lock)
      const shot=g.shots.at(-1)??a.tempestDash?.shot
      const eta=Math.ceil((shot.meleeAt-g.time)*tickRate-1e-8)
      const first=1+laneContacts(g,u,m,Math.hypot(m.x-u.x,m.y-u.y),g.time+1/tickRate).at[0]
      const early=forecast().hp,late=forecast(15).hp,before=m.hp
      step(eta)
      const context=JSON.stringify({id,arc,direction,offset,special})
      assert.equal(late,m.hp,context)
      assert.equal(early,eta<=first?m.hp:before,context)
    }
  }
})
