import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {coverFire,farmSpacing} from '../web/bot-marksman.js'
import {protectingWinds} from '../web/traits.js'
import {shotArrival} from '../web/shot-forecast.js'
import {advanceTime} from '../web/match-clock.js'
import {rocketBox,sunBox} from '../web/projectiles.js'
import {sendSignal} from '../web/signals.js'

function field(id=169){
  const g=new Match(heroes.find(h=>h.id===id))
  g.time=90
  g.defend=()=>{}
  g.wave=Infinity
  const [u,a,,,,v,b]=g.heroes
  g.player=a
  const bot=g.bot.bind(g)
  g.bot=()=>{}
  Object.assign(u,{x:13,y:50,ranks:[1,1,1],gold:0,level:4})
  Object.assign(a,{x:52,y:53})
  Object.assign(v,{hero:heroes[0],x:54,y:50,max:5000,hp:5000,exposed:200})
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  const fire=()=>coverFire(g,u)
  const act=()=>bot(u,1/30)
  return {g,u,a,v,b,step,fire,act}
}

test('a real map call can bring an arrow from outside the responder radius and a long stun on impact',()=>{
  const {g,a,u,v,step,act}=field()
  assert.ok(sendSignal(g,'auto',v))
  assert.equal(g.call.heroTarget,v)
  assert.ok(!g.call.responders.has(u))
  step(3)
  act()
  assert.equal(g.sunArrows.length,0)
  step(6)
  act()
  assert.equal(g.sunArrows.length,1)
  assert.ok(g.sunArrows[0].drawing)
  assert.ok(u.cd[2]>g.time)
  assert.equal(a.heroCombat,undefined)
  step(77)
  assert.ok(v.stun>g.time+2)
  assert.ok(v.hp<v.max)
  assert.equal(g.sunArrows.length,0)
})

test('Luban saves the cannon for a finishing shot and accounts for missing health and shields',()=>{
  const {g,u,a,v,step,act,fire}=field(112)
  a.heroCombat=g.time
  step(10)
  assert.equal(fire(),false)
  v.hp=510
  v.shield=900
  v.shieldUntil=g.time+2
  step(6)
  assert.equal(fire(),false)
  v.shield=0
  step(6)
  v.veil=500
  assert.equal(fire(),false)
  v.veil=0
  step(6)
  act()
  assert.equal(g.rockets.length,1)
  assert.ok(u.barrage)
  step(55)
  assert.equal(v.hp,0)
  assert.equal(u.kills,1)
})

test('Shark Cannon can finish through Winds only with its missing-health magic damage',()=>{
  const {g,u,v,step,fire}=field(112)
  u.x=34
  step(10)
  protectingWinds(g,v)
  const until=v.immune
  v.hp=400
  assert.equal(fire(),false)
  step(6)
  v.hp=80
  v.veil=500
  assert.equal(fire(),false)
  v.veil=0
  step(6)
  assert.ok(fire())
  step(42)
  assert.ok(g.time<until)
  assert.equal(v.immune,0)
  assert.equal(v.hp,0)
  assert.equal(u.kills,1)
})

test('a visible blocker prevents the shot while an unseen blocker can catch it during flight',()=>{
  const {g,a,v,b,step,fire}=field()
  Object.assign(b,{x:30,y:50,hero:heroes[0],max:5000,hp:5000,revealed:g.time+2})
  a.heroCombat=g.time
  step(9)
  assert.equal(fire(),false)
  b.revealed=0
  b.hiddenUntil=g.time+5
  step(6)
  assert.ok(g.concealed(b,a.team))
  assert.ok(fire())
  step(40)
  assert.equal(v.hp,v.max)
  assert.ok(b.hp<b.max)
  assert.ok(b.stun>g.time)
})

for(const id of [112,169]){
  test(id+' takes a clear shot after a visible blocker returns but respects a tied Recall',()=>{
    for(const early of [true,false]){
      const {g,u,v,b,step,fire}=field(id)
      Object.assign(b,{x:30,y:50,max:5000,hp:5000,revealed:200})
      step(10)
      v.hp=200
      const front=(id===112?rocketBox:sunBox).front
      const contact=shotArrival(g.time,id===112,b.x-u.x-front)
      b.recall=early?advanceTime(contact,-1/30):contact
      const before=[b.hp,b.x,b.recall,g.time,g.seed]
      assert.equal(!!fire(),early)
      assert.deepEqual([b.hp,b.x,b.recall,g.time,g.seed],before)
      if(!early)continue
      step(90)
      assert.equal(v.hp,0)
      assert.equal(b.hp,b.max)
      assert.equal(u.kills,1)
    }
  })

  test(id+' checks the entire projectile before shooting past a briefly immune hero',()=>{
    for(const expires of [true,false]){
      const {g,u,v,b,step,fire}=field(id)
      Object.assign(b,{x:30,y:50,max:5000,hp:5000,revealed:200})
      step(10)
      v.hp=200
      const front=(id===112?rocketBox:sunBox).front
      const contact=shotArrival(g.time,id===112,b.x-u.x-front)
      b.invulnerable=advanceTime(contact,expires?1/30:2)
      assert.equal(!!fire(),!expires)
      if(expires){
        // A shot committed anyway would hit on the very next sweep.
        assert.ok(g.cast(u,id===112?1:2,{x:1,y:0,distance:v.x-u.x}))
        step(Math.round((contact-g.time)*30))
        assert.equal(b.hp,b.max)
        step(1)
        assert.ok(b.hp<b.max)
        assert.ok(v.hp>0)
      }else{
        step(90)
        assert.equal(v.hp,0)
        assert.equal(b.hp,b.max)
      }
    }
  })

  test(id+' checks visible movement into and out of a firing lane before committing',()=>{
    for(const crossing of [true,false]){
      const {g,u,v,b,step,fire}=field(id)
      const start=crossing?{x:43,y:id===112?44:42}:{x:48,y:48.6}
      Object.assign(b,start,{max:5000,hp:5000,revealed:200})
      g.bot=(bot,dt)=>{if(bot===b)g.walk(bot,{x:0,y:1},dt)}
      step(10)
      v.hp=200
      assert.ok(b.observed.speed>0)
      assert.equal(!!fire(),!crossing)
      if(crossing)assert.ok(g.cast(u,id===112?1:2,{x:1,y:0,distance:v.x-u.x}))
      step(90)
      assert.equal(b.hp<b.max,crossing)
      assert.equal(v.hp>0,crossing)
    }
  })

  test(id+' respects a friendly grenade about to interrupt a visible blocker’s Recall',()=>{
    for(const immune of [true,false]){
      const {g,v,b,step,fire}=field(id)
      Object.assign(b,{x:30,y:50,max:5000,hp:5000,revealed:200})
      const ally=Object.assign(g.heroes[2],g.makeHero(heroes.find(h=>h.id===112),0,2),{x:24,y:50,ranks:[1,1,1]})
      step(10)
      b.recall=g.time+.7
      if(immune)b.immune=g.time+.65
      assert.ok(g.cast(ally,0,{x:1,y:0,distance:6}))
      step(4)
      assert.equal(g.bombs.length,1)
      v.hp=200
      assert.equal(!!fire(),immune)
      step(90)
      assert.equal(v.hp===0,immune)
      assert.equal(b.hp===b.max,immune)
    }
  })

  test(id+' times a finishing shot for the end of immunity without wasting it on a protected target',()=>{
    for(const protectedAtContact of [true,false]){
      const {g,u,v,step,fire}=field(id)
      step(10)
      v.hp=200
      v.invulnerable=g.time+(protectedAtContact?4:.3)
      assert.equal(!!fire(),!protectedAtContact)
      if(protectedAtContact)continue
      step(90)
      assert.equal(v.hp,0)
      assert.equal(u.kills,1)
    }
  })
}

test('the opposing side has its own visibility and difficulty, and cannot use the player’s call',()=>{
  const {g,a,v,step,fire}=field()
  g.player=v
  g.difficulty='Hard'
  step(10)
  assert.ok(sendSignal(g,'auto',a))
  assert.equal(fire(),false)
  a.heroCombat=g.time
  step(6)
  g.difficulty='Easy'
  assert.equal(fire(),false)
  g.difficulty='Standard'
  assert.ok(fire())
})

test('an explicit call breaks a tie between visible targets without steering the arrow after release',()=>{
  const {g,a,b,v,fire,step}=field()
  Object.assign(b,{x:54,y:58,exposed:200})
  a.heroCombat=g.time
  step(10)
  assert.ok(sendSignal(g,'auto',b))
  assert.equal(g.call.heroTarget,b)
  assert.ok(fire())
  step(79)
  assert.equal(v.hp,v.max)
  assert.ok(b.stun>g.time)
})

test('sight loss and a new life discard the observation even during a fight',()=>{
  const {g,a,v,fire,step}=field()
  a.heroCombat=g.time
  step(10)
  v.hiddenUntil=g.time+.1
  assert.equal(fire(),false)
  step(6)
  assert.equal(fire(),false)
  step(6)
  v.life++
  assert.equal(fire(),false)
  step(6)
  assert.ok(fire())
})

test('marksmen stay in lane when no enemy needs finishing and teammates are not fighting',()=>{
  for(const id of [169,112]){
    const {g,a,u,v,b,step,fire}=field(id)
    step(10)
    assert.equal(fire(),false)
    a.heroCombat=g.time
    v.hp=80
    Object.assign(b,{x:u.x+6,y:u.y,exposed:g.time+30})
    step(6)
    assert.equal(fire(),false)
    b.hiddenUntil=g.time+30
    step(6)
    assert.equal(coverFire(g,u,{type:'retreat'}),false)
    assert.ok(fire())
  }
})

test('a long shot leads a crossing run, locks its bearing and can be dodged',()=>{
  for(const dodge of [false,true]){
    const {g,a,v,step,fire}=field()
    a.heroCombat=g.time
    let y=1
    g.bot=(bot,dt)=>{if(bot===v)g.walk(bot,{x:0,y},dt)}
    step(10)
    assert.ok(fire())
    const s=g.sunArrows[0]
    assert.ok(s.dy>.07,s.dy)
    const dy=s.dy
    y=dodge?-1:1
    step(84)
    assert.equal(s.dy,dy)
    assert.equal(v.hp===v.max,dodge)
  }
})

function clearing(id){
  const {g,u,v,step}=field(id)
  Object.assign(u,{x:48,y:50,cd:[150,150,150],commonReady:150})
  Object.assign(v,{x:54,y:50})
  const minion=x=>Object.assign(g.add(1,'minion',{x,y:50},5000,10,2),{lane:2})
  const front=minion(55.5)
  minion(60)
  g.attack(u,front)
  return {g,u,v,front,step}
}

test('Farm Lane marksmen keep the next shot in reach while backing off from a trade',()=>{
  for(const id of [169,112,174]){
    const {g,u,front,step}=clearing(id)
    const start=u.attackAt,release=u.swingMotion.contact,due=u.next
    u.heroCombat=start
    const think=Match.prototype.bot.bind(g)
    g.bot=(h,dt)=>{if(h===u)think(h,dt)}
    let walked=false
    for(let i=0;i<45&&u.attackAt===start;i++){
      step(1)
      if(g.time<release)assert.equal(u.x,48)
      if(u.x<48)walked=true
      assert.ok(Math.hypot(u.x-front.x,u.y-front.y)<=u.range+1e-8)
    }
    assert.ok(walked)
    assert.ok(front.hp<front.max)
    assert.ok(u.attackAt>=due&&u.attackAt<due+1/30)
    assert.ok(g.shots.some(s=>s.u===u&&s.v===front))
  }
})

test('only a visible approach or a recent exchange displaces a marksman from a wave',()=>{
  for(const mode of ['closing','stale','hidden','retreating','stunned','weak','different life','practice','easy','off lane','ready']){
    const {g,u,v,front}=clearing(169)
    g.time=u.swingMotion.contact+.05
    v.observed={speed:4,dx:-1,dy:0,life:v.life,at:g.time}
    if(mode==='stale')v.observed.at-=.2
    if(mode==='hidden')g.concealed=h=>h===v
    if(mode==='retreating')v.observed.dx=1
    if(mode==='stunned')v.stun=g.time+1
    if(mode==='weak')v.hp=v.max*.2
    if(mode==='different life')v.observed.life--
    if(mode==='practice')g.practice=true
    if(mode==='easy'){g.difficulty='Easy';g.player=v}
    if(mode==='off lane')u.lane=0
    if(mode==='ready')u.busy=u.next=0
    assert.equal(farmSpacing(g,u,front,1/30),mode==='closing',mode)
    assert.equal(u.x<48,mode==='closing',mode)
  }
})

test('a distant marksman checks the defenses that will still be up on arrival',()=>{
  for(const id of [112,169]){
    const {g,v,step,fire}=field(id)
    step(12)
    v.hp=id===169?650:620
    v.guardUntil=g.time+4
    assert.equal(fire(),false)
    step(6)
    v.guardUntil=g.time+.4
    v.shroud=v.shieldUntil=g.time+.35
    v.shield=900
    assert.ok(fire())
    step(85)
    assert.equal(v.hp,0)
  }
})

test('a visible Holy Vanguard heal can prevent a wasted finishing arrow',()=>{
  const {g,v,step,fire}=field()
  step(12)
  v.hp=730
  v.vanguardAt=g.time+1.5
  assert.equal(fire(),false)
  step(6)
  v.hp=650
  assert.ok(fire())
  step(85)
  assert.equal(v.hp,0)
})

test('both marksmen save a long shot when the target will recall before impact',()=>{
  for(const id of [112,169]){
    const {g,v,step,fire}=field(id)
    step(10)
    v.hp=40
    v.recall=g.time+.5
    assert.equal(fire(),false)
    step(6)
    v.recall=g.time+4
    assert.ok(fire())
    step(85)
    assert.equal(v.hp,0)
  }
})

for(const id of [112,169])test(id+' denies a visible late Recall with a nonlethal shot and respects retreat',()=>{
  const {g,u,v,step,fire}=field(id)
  step(10)
  v.hp=1550
  v.recall=g.time+6
  assert.equal(fire(),false)
  step(6)
  v.recall=advanceTime(g.time,3.5)
  assert.equal(coverFire(g,u,{type:'retreat'}),false)
  v.shroud=g.time+5
  assert.equal(fire(),false)
  step(6)
  v.shroud=0
  v.shield=2000
  v.shieldUntil=g.time+5
  assert.ok(fire())
  step(88)
  assert.ok(v.hp>=1550&&!v.recall&&v.shield<2000)
})

test('Shark Cannon preserves cooldown on an unmarked healthy recall unless the team calls the target',()=>{
  const {g,v,step,fire}=field(112)
  step(10)
  v.recall=g.time+3
  assert.equal(fire(),false)
  step(6)
  assert.ok(sendSignal(g,'auto',v))
  assert.ok(fire())
  step(65)
  assert.ok(v.hp>0&&!v.recall)
})
