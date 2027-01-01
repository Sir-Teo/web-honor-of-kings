import {riverPhase,riverTick} from '../web/river.js'
import {phaseOf} from '../web/river-clock.js'
import {arrivalAt} from '../web/travel-time.js'
import {open} from '../web/nav.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {organizeRiver,riverOrder,riverTarget,riverPing} from '../web/river-team.js'
import {objectiveSmite} from '../web/objective-smite.js'
import {reserveSmite} from '../web/bot-common.js'
import {activeCall,sendSignal,smiteReply} from '../web/signals.js'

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
      // Start inside the strike radius and keep sprint active through impact.
      Object.assign(u,{x,y,camp:b,speed:5,sprintUntil:g.time+2,nextShop:Infinity})
      Object.assign(b,{aggro:u,slam:g.time})
      riverTick(g,b,0)
      const ticks=Math.ceil((id==='tyrant'?1.5:1)*hz)
      for(let k=1;k<=ticks;k++){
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
    const sign=key==='falcon'?-1:1
    Object.assign(unit,{hp:1200})
    Object.assign(j,{x:unit.x+sign*12,y:unit.y,camp:null})
    Object.assign(a,{x:unit.x+sign*5,y:unit.y})
    Object.assign(c,{x:unit.x+sign*6,y:unit.y})
    Object.assign(e,unit.spawn,{hp:100})
    assert.ok(sendSignal(g,'auto',unit))
    assert.ok(activeCall(g,j))
    j.x=unit.x+sign*6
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

test('automatic groups recruit a Smite carrier for an exposed objective and hold it on the way in',()=>{
  const {g,p,j,b,a,c,d}=setup()
  Object.assign(j,{camp:null,x:b.x+15,commonReady:g.time+6})
  Object.assign(p,{x:b.x-4,y:b.y})
  Object.assign(b,{playerHit:g.time,hp:b.max-1})
  // Two nearer non-roamers and a distant support compete for two seats.
  for(const h of [a,c,d])h.x=b.x+(h.hero.lane==='Roaming'?26:8)
  organizeRiver(g)
  assert.equal(g.riverTeams[0].leader,p)
  assert.ok(riverOrder(g,j))
  assert.ok(reserveSmite(g,j))
  g.time++
  j.commonReady=g.time+18
  organizeRiver(g)
  assert.equal(riverOrder(g,j),null)
  g.time++
  j.commonReady=0
  j.retreat=true
  organizeRiver(g)
  assert.equal(riverOrder(g,j),null)
})

test('a ranged helper can beat a nearer melee hero around the bank, unless delayed',()=>{
  for(const delay of [0,3]){
    const {g,b,p,j,a,c,d}=setup()
    Object.assign(p,b.spawn)
    b.playerHit=g.time
    Object.assign(j,{x:37,y:23,camp:null,commonReady:g.time+20})
    Object.assign(a,{x:45,y:42,stun:g.time+delay})
    Object.assign(c,b.spawn)
    d.hp=1
    assert.ok(open(j.x,j.y)&&open(a.x,a.y))
    assert.ok(Math.hypot(j.x-b.x,j.y-b.y)<Math.hypot(a.x-b.x,a.y-b.y))
    const eta=u=>arrivalAt(g,u,b,g.attackReach(u))
    assert.equal(eta(j)<eta(a),!!delay)
    organizeRiver(g)
    assert.ok(riverOrder(g,c))
    assert.equal(!!riverOrder(g,j),!!delay)
    assert.equal(!!riverOrder(g,a),!delay)
  }
})

test('automatic rallies leave seats for helpers free to act during the fight',()=>{
  for(const reason of ['teleport','portal','defense','stun','moon','recovery','windup']){
    const {g,b,p,j,a,c,d}=setup()
    Object.assign(p,b.spawn)
    b.playerHit=g.time
    Object.assign(j,b.spawn,{camp:null})
    d.hp=1
    if(reason==='teleport')j.teleport={v:g.bases[0]}
    if(reason==='portal')g.portal.channel={u:j}
    if(reason==='defense')g.defenders=new Map([[j,{life:j.life,order:{objective:g.bases[0]}}]])
    if(reason==='stun')j.stun=g.time+7
    if(reason==='moon')j.moonUntil=g.time+7
    if(reason==='recovery')Object.assign(j,{next:g.time+8,commonReady:g.time+8})
    if(reason==='windup')j.shotReady=g.time+1
    organizeRiver(g)
    assert.equal(!!riverOrder(g,j),reason==='windup',reason)
    assert.equal(g.riverTeams[0].responders.size,2)
    if(reason!=='windup')assert.ok(riverOrder(g,a)&&riverOrder(g,c))
  }
})

test('a leader silenced past the rally window needs a backup Smite',()=>{
  for(const locked of [false,true]){
    const {g,b,j,a,c,d}=setup()
    for(const u of [j,c,d])Object.assign(u,b.spawn)
    Object.assign(a,{x:35,y:37,common:'smite'})
    j.silence=g.time+(locked?8:1)
    organizeRiver(g)
    assert.equal(!!riverOrder(g,a),locked)
    assert.equal(!!riverOrder(g,c),!locked)
    assert.ok(riverOrder(g,d))
  }
})

test('a departing boss leaves time for a nearby Smite but not the detour into attack range',()=>{
  for(const mode of ['ready','cooldown','at departure','silence','short silence']){
    const {g,b,p,j,a,c,d}=setup()
    g.time=phaseOf(b).until-2
    Object.assign(p,b.spawn)
    b.playerHit=g.time
    Object.assign(j,{x:37,y:23,camp:null})
    Object.assign(a,{x:45,y:42})
    Object.assign(c,b.spawn)
    d.hp=1
    if(mode==='cooldown')j.commonReady=g.time+3
    if(mode==='at departure')j.commonReady=g.time+2
    if(mode==='silence')j.silence=g.time+3
    if(mode==='short silence')j.silence=g.time+1
    organizeRiver(g)
    assert.ok(riverOrder(g,c))
    assert.equal(riverOrder(g,a),null)
    assert.equal(!!riverOrder(g,j),mode==='ready'||mode==='short silence',mode)
  }
})

test('a ranged Smite helper crosses the attack range gap before the finishing hit',()=>{
  const {g,p,b,j,e}=setup()
  const h=g.heroes.find(u=>!u.team&&u.hero.id===169)
  j.common='flash'
  j.camp=null
  Object.assign(h,{common:'smite',level:15,jungle:true,nextShop:Infinity,x:b.x-8,y:b.y})
  Object.assign(p,{x:b.x-3,y:b.y})
  Object.assign(e,{x:b.x-5,y:b.y})
  Object.assign(b,{playerHit:g.time,hp:4800})
  for(const u of g.heroes)if(!u.team&&u!==h&&u!==p)u.hp=1
  assert.ok(open(h.x,h.y)&&h.range>7)
  organizeRiver(g)
  const order=riverOrder(g,h)
  assert.ok(order)
  assert.equal(riverTarget(g,h,order),b)
  assert.equal(objectiveSmite(g,b).status,'Out of range')
  for(let step=0;step<20&&Math.hypot(h.x-b.x,h.y-b.y)>7;step++){
    g.bot(h,1/30)
    g.time+=1/30
  }
  assert.ok(Math.hypot(h.x-b.x,h.y-b.y)<=7)
  assert.equal(h.commonReady,0)
  assert.equal(objectiveSmite(g,b).damage,3000)
  b.hp=3000
  g.bot(h,1/30)
  assert.equal(b.hp,0)
  assert.ok(h.commonReady>g.time)
  assert.equal(g.objectives.at(-1).by,h.hero.name)
})

test('allied Smite uses the strongest available single hit and never reads enemy timers or hidden pits',()=>{
  const {g,b,j,a,e}=setup()
  Object.defineProperty(e,'commonReady',{get(){throw Error('private cooldown')}})
  Object.assign(j,{level:15,jungle:true,primalUntil:g.time+5})
  Object.assign(a,{level:1,common:'smite'})
  b.hp=1501
  const best=objectiveSmite(g,b)
  assert.equal(best.u,a)
  assert.equal(best.damage,1500)
  assert.ok(!best.lethal)
  a.silence=g.time+1
  const reduced=objectiveSmite(g,b,true)
  assert.equal(reduced.u,j)
  assert.equal(reduced.damage,1200)
  j.commonReady=g.time+3
  assert.equal(objectiveSmite(g,b,true),null)
  a.common='flash'
  assert.equal(objectiveSmite(g,b).status,'3s')
  j.commonReady=0
  j.stun=g.time+1
  assert.equal(objectiveSmite(g,b).status,'Locked')
  j.stun=0
  b.invulnerable=g.time+2
  assert.equal(objectiveSmite(g,b).status,'Blocked')
  assert.equal(objectiveSmite(g,b,true),null)
  b.invulnerable=0
  b.hp=1200
  assert.ok(objectiveSmite(g,b).lethal)
  g.concealed=()=>true
  assert.equal(objectiveSmite(g,b),null)
  assert.equal(objectiveSmite(g,b,true),null)
})

test('a call gets one live allied Smite reply while team history keeps its initial cooldown',()=>{
  const {g,b,j}=setup()
  j.commonReady=g.time+1.7
  assert.ok(sendSignal(g,'auto',b))
  const answer=g.teamMessages.at(-1)
  assert.equal(answer.sender,j.hero.name)
  assert.equal(answer.text,'Smite · 2s')
  assert.equal(answer.image,'assets/signal-smite-cooldown.png')
  assert.equal(smiteReply(g).text,j.hero.name+' · Smite · 2s')
  g.time+=2
  assert.equal(smiteReply(g).text,j.hero.name+' · Smite · Ready')
  assert.equal(g.teamMessages.length,2)
  assert.equal(answer.text,'Smite · 2s')
  j.life++
  assert.ok(!smiteReply(g))
  assert.ok(sendSignal(g,'auto',b))
  assert.ok(smiteReply(g))
  b.life++
  assert.ok(!smiteReply(g))
  g.time+=3
  assert.ok(sendSignal(g,'retreat',b))
  assert.ok(!smiteReply(g))
  assert.equal(g.teamMessages.at(-1).text,'Retreat!')
})

test('a ranged bot can secure a boss during a shot windup without interrupting the shot or bypassing silence',()=>{
  const {g,b,j}=setup(),u=g.heroes.find(h=>!h.team&&h.hero.id===169)
  j.common='flash'
  Object.assign(u,{common:'smite',ranks:[1,1,1],level:4,x:b.x-4,y:b.y,spawnedAt:0})
  b.hp=1000
  g.wave=Infinity
  assert.ok(g.cast(u,2,{x:1,y:0,distance:12}))
  const release=u.shotReady
  assert.ok(release>g.time)
  g.tick(1/30)
  assert.equal(b.hp,0)
  assert.ok(u.commonReady>g.time)
  assert.equal(u.shotReady,release)
  const other=g.bosses[1]
  Object.assign(u,{x:other.x-4,y:other.y,commonReady:0,silence:g.time+1,shotReady:g.time+1})
  other.hp=1000
  g.tick(1/30)
  assert.ok(other.hp>0)
  assert.equal(u.commonReady,0)
})
