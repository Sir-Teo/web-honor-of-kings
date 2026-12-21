import {riverPhase,riverTick} from '../web/river.js'
import {open} from '../web/nav.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {organizeRiver,riverOrder,riverTarget,riverPing} from '../web/river-team.js'
import {activeCall,sendSignal} from '../web/signals.js'

function setup(){
  const g=new Match(heroes[0]),p=g.player,b=g.bosses[0]
  const allies=g.heroes.filter(u=>u.team===0&&u!==p)
  const j=allies.find(u=>u.hero.lane==='Jungle')
  const [a,c,d]=allies.filter(u=>u!==j)
  g.time=260
  b.hp=b.max
  for(const [i,u] of [j,a,c,d].entries())Object.assign(u,{x:b.x+4+i,y:b.y})
  j.camp=b
  return {g,b,p,j,a,c,d,e:g.heroes[5]}
}

test('Two helpers follow a jungler, even when the boss changes aggro, until a player call',()=>{
  const {g,b,j}=setup()
  organizeRiver(g)
  const team=g.riverTeams[0]
  assert.equal(team.leader,j)
  assert.equal(team.responders.size,2)
  assert.equal(riverOrder(g,j),null)
  assert.match(riverPing(g).label,/Attack Overlord/)
  assert.equal(g.teamMessages.at(-1).text,'Attack Overlord')
  assert.equal(g.teamMessages.at(-1).sender,j.hero.name)
  const [u]=team.responders.keys()
  b.aggro=u
  g.time++
  organizeRiver(g)
  assert.equal(g.riverTeams[0].leader,j)
  assert.equal(riverTarget(g,u,riverOrder(g,u)),b)
  assert.ok(sendSignal(g,'retreat',b))
  assert.equal(riverOrder(g,u),null)
  assert.equal(riverPing(g),undefined)
})

test('The player can initiate a rally without a jungler, but lane defense and survival take priority',()=>{
  const {g,b,j,p,a,c,d}=setup()
  j.camp=null;j.hp=1
  a.recall=g.time+3
  const tower=g.defenses.find(v=>v.team===0&&v.lane===c.lane&&v.tier===3)
  Object.assign(c,tower.lane===1?{x:40,y:43}:{x:b.x+4,y:b.y})
  Object.assign(tower,{x:c.x,y:c.y,underAttackUntil:g.time+2})
  d.lane=(c.lane+1)%3
  Object.assign(p,{x:b.x-5,y:b.y})
  g.hurt(p,b,200)
  organizeRiver(g)
  assert.equal(g.riverTeams[0].leader,p)
  assert.deepEqual([...g.riverTeams[0].responders.keys()],[d])
  assert.equal(riverPing(g),undefined)
  b.life++
  assert.equal(riverOrder(g,d),null)
})

test('Helpers protect the pit against visible enemies and finish low bosses without chasing',()=>{
  const {g,b,e}=setup()
  organizeRiver(g)
  const [u]=g.riverTeams[0].responders.keys(),call=riverOrder(g,u)
  Object.assign(e,{x:b.x+3,y:b.y})
  assert.equal(riverTarget(g,u,call),e)
  e.hiddenUntil=g.time+1
  assert.equal(riverTarget(g,u,call),b)
  e.hiddenUntil=0
  b.hp=b.max*.12
  assert.equal(riverTarget(g,u,call),b)
  b.hp=0
  assert.equal(riverOrder(g,u),null)
  assert.equal(riverPing(g),undefined)
})

test('Direct attack calls retain Smite execution with Primal Bond',()=>{
  const {g,b,j,a,c,d}=setup()
  for(const u of [a,c,d])u.hp=0
  j.primalUntil=g.time+10
  b.hp=590
  assert.ok(sendSignal(g,'auto',b))
  g.bot(j,1/30)
  assert.equal(b.hp,0)
  assert.ok(j.commonReady>g.time)
  assert.equal(g.vanguards[0],2)
})

test('A distant helper paths to the rally and lands hits while the jungler leads',()=>{
  const {g,b,a,c,d}=setup()
  c.hp=d.hp=1
  Object.assign(a,{x:46,y:46})
  const start=Math.hypot(a.x-b.x,a.y-b.y)
  assert.ok(start>14)
  g.wave=Infinity
  const bot=g.bot.bind(g)
  g.bot=(u,dt)=>{if(u===a)bot(a,dt)}
  for(let n=0;n<300&&b.hp===b.max;n++)g.tick(1/30)
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<start)
  assert.ok(b.hp<b.max)
})

test('An enemy fighting in fog does not trigger a rally without vision',()=>{
  const {g,b,j,e}=setup()
  j.camp=null
  for(const u of g.heroes.filter(h=>!h.team))Object.assign(u,u.spawn)
  b.aggro=e
  Object.assign(e,b.spawn)
  organizeRiver(g)
  assert.equal(g.riverTeams[0],null)
  g.scout(g.player,b,4,1)
  g.time+=.6
  organizeRiver(g)
  assert.equal(g.riverTeams[0].objective,b)
  g.time++
  organizeRiver(g)
  assert.equal(g.riverTeams[0],null)
})

test('both junglers escape boss slams through walkable ground and stay outside until impact',()=>{
  for(const id of ['overlord','tyrant','storm'])for(const hz of [15,30,60]){
    let tried=0
    for(let i=0;i<24;i++){
      const g=new Match(heroes[0]),b=g.units.find(u=>u.buff===id)
      const u=g.heroes.find(h=>h.team===i%2&&h.hero.lane==='Jungle')
      g.time=b.deadUntil
      riverPhase(g);riverTick(g,b,0);g.time+=4
      const x=b.x+4*Math.cos(i*Math.PI/12),y=b.y+4*Math.sin(i*Math.PI/12)
      if(!open(x,y))continue
      tried++
      // A sprint can clear even the center of the six-unit storm slam.
      Object.assign(u,{x,y,camp:b,speed:5,sprintUntil:g.time+2,nextShop:Infinity})
      Object.assign(b,{aggro:u,slam:g.time})
      riverTick(g,b,0)
      for(let k=1;k<=hz;k++){
        g.time=b.spellAt+k/hz
        const start={x:u.x,y:u.y}
        g.bot(u,1/hz)
        assert.ok(open(u.x,u.y))
        assert.ok(Math.hypot(u.x-start.x,u.y-start.y)<=g.walkSpeed(u)/hz+.001)
        riverTick(g,b,1/hz)
      }
      assert.ok(b.impact.hit)
      assert.equal(u.stun,0,id+' at '+hz+' Hz, angle '+i)
      assert.equal(u.hp,u.max)
      assert.equal(u.camp,b)
      g.time+=1/hz
      g.bot(u,1/hz)
      assert.equal(u.dodge,null)
    }
    assert.ok(tried>=4)
  }
})

test('a slow prevents a full escape and the player remains in control during the slam',()=>{
  const {g,j,b,p}=setup()
  Object.assign(j,{x:b.x,y:b.y+1.5,slow:g.time+2})
  Object.assign(p,{x:j.x,y:j.y})
  Object.assign(b,{aggro:j,slam:g.time})
  riverTick(g,b,0)
  const bot=g.bot.bind(g)
  g.bot=(u,dt)=>{if(u===j)bot(u,dt)}
  g.wave=Infinity
  for(let i=0;i<31;i++)g.tick(1/30)
  assert.ok(j.stun>g.time&&p.stun>g.time)
  assert.ok(Math.hypot(j.x-p.x,j.y-p.y)>1.5)
  assert.equal(p.x,b.impact.x)
  assert.equal(b.impact.y,b.y+3)
  assert.equal(p.y,b.y+1.5+1.5)
  assert.ok(p.launchedUntil>g.time)
})

test('a slam against the south wall of the Overlord pit slides along the bank',()=>{
  const {g,j,b,p}=setup()
  Object.assign(p,{x:b.x,y:b.y+2})
  j.camp=null
  Object.assign(b,{aggro:p,slam:g.time})
  riverTick(g,b,0)
  g.time=b.impact.at
  riverTick(g,b,0)
  assert.ok(p.launchedUntil>g.time)
  assert.ok(!open(b.x,b.y+3.5)&&open(p.x,p.y))
  assert.ok(p.x<b.x&&p.y>b.y+3&&p.y<b.y+3.5)
})

test('a jungler can steal a visible contested boss between orders but cannot bypass Smite cooldown',()=>{
  const {g,j,e,b}=setup()
  j.camp=null
  Object.assign(e,{x:b.x,y:b.y+2})
  Object.assign(b,{aggro:e,hp:450,slam:g.time})
  riverTick(g,b,0)
  j.commonReady=g.time+.2
  g.bot(j,.03)
  assert.ok(b.hp)
  g.time+=.21
  g.bot(j,.03)
  assert.equal(b.hp,0)
  assert.equal(b.impact,null)
  assert.equal(g.vanguards[j.team],2)
  assert.ok(j.commonReady>g.time)
})

test('boss calls include nearby Smite and expire when the pit changes phase',()=>{
  const {g,b,j,a,c}=setup()
  j.x=b.x+12
  a.x=b.x+5
  c.x=b.x+6
  assert.ok(sendSignal(g,'auto',b))
  assert.ok(g.call.responders.has(j)&&g.call.responders.has(a))
  g.time+=1
  j.commonReady=g.time+20
  assert.ok(sendSignal(g,'auto',b))
  assert.ok(!g.call.responders.has(j)&&g.call.responders.has(c))
  b.life++
  assert.equal(activeCall(g,a),null)
})

test('a teammate with Smite answers lane calls and secures the creature through an overlapping enemy',()=>{
  for(const key of ['falcon','sprite']){
    const {g,j,e,a,c}=setup(),unit=g[key]
    Object.assign(unit,{hp:1200})
    Object.assign(j,{x:unit.x+12,y:unit.y,camp:null})
    Object.assign(a,{x:unit.x+5,y:unit.y})
    Object.assign(c,{x:unit.x+6,y:unit.y})
    Object.assign(e,unit.spawn,{hp:100})
    assert.ok(sendSignal(g,'auto',unit))
    assert.ok(activeCall(g,j))
    j.x=unit.x+6
    g.bot(j,.03)
    assert.equal(unit.hp,0)
    assert.equal(e.hp,100)
    assert.ok(j.commonReady>g.time)
    assert.equal(g.objectives.at(-1).by,j.hero.name)
  }
})

test('a jungler saves Smite for a contested boss then finishes an exposed hero when safe',async()=>{
  const {g,j,e,b}=setup()
  const {secureObjective}=await import('../web/bot-common.js')
  const {purchase,indexOf}=await import('../web/equipment.js')
  j.gold=1000
  assert.ok(purchase(j,indexOf(1511)))
  Object.assign(e,{x:j.x+1,y:j.y,hp:50,revealed:g.time+5})
  b.hp=b.max-1
  assert.equal(secureObjective(g,j),false)
  b.hp=0
  e.shield=1000
  assert.equal(secureObjective(g,j),false)
  e.shield=0
  e.revealed=0;e.hiddenUntil=g.time+1
  assert.equal(secureObjective(g,j),false)
  e.hiddenUntil=0
  assert.ok(secureObjective(g,j))
  assert.equal(e.hp,0)
  assert.equal(j.kills,1)
})

test('a bot clearing Spiketail saves Smite for the neighboring Overlord fight',()=>{
  const {g,b,j}=setup()
  const camp=g.camps.find(c=>c.buff==='spiketail'&&c.side===0)
  Object.assign(j,{x:22,y:32,camp,next:Infinity,busy:Infinity})
  camp.hp=1200
  b.hp=b.max-10
  g.bot(j,.03)
  assert.equal(camp.hp,1200)
  assert.equal(j.commonReady,0)
  b.hp=b.max
  g.bot(j,.03)
  assert.equal(camp.hp,0)
  assert.ok(j.commonReady>g.time)
})

test('a bot holds Smite Aura during an advance rally and releases it when the call expires',async()=>{
  const {g,b,j,e}=setup()
  const {secureObjective}=await import('../web/bot-common.js')
  const {purchase,indexOf}=await import('../web/equipment.js')
  g.time=230
  b.hp=0
  j.gold=1000
  assert.ok(purchase(j,indexOf(1511)))
  Object.assign(e,{x:j.x+1,y:j.y,hp:50,revealed:g.time+25})
  assert.ok(sendSignal(g,'auto',b.spawn))
  assert.ok(activeCall(g,j)?.spawnAt)
  assert.equal(secureObjective(g,j),false)
  assert.equal(e.hp,50)
  g.time=g.call.until
  assert.ok(secureObjective(g,j))
  assert.equal(e.hp,0)
})
