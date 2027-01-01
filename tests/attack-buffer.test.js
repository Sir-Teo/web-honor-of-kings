import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {attackTiming} from '../web/attack-timing.js'
import {heroes} from '../web/heroes.js'

const dt=1/30
function scene(id=169){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false})
  const {player:u,input}=g,v=g.heroes[5]
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50})
  Object.assign(v,{x:52,y:50})
  return {g,u,v,input}
}

function setup(delay=.16,mode='basic'){
  const {g,u,v,input}=scene()
  u.next=delay
  const m=g.add(1,'minion',{x:51,y:50},4000,10,2)
  const attacks=[],attack=g.attack.bind(g)
  g.attack=(a,b)=>{
    attack(a,b)
    if(a===u&&a.attackAt===g.time)attacks.push(b)
  }
  Object.assign(input,{attack:true,attackPressed:true,attackMode:mode,hover:v})
  g.tick(dt)
  input.attack=false;input.attackMode=null
  function advance(n=8){while(n--)g.tick(dt)}
  return {g,u,v,m,input,attacks,advance}
}

test('a melee swap that ends at windup drops the reservation, but expiry after windup preserves contact',()=>{
  for(const [id,key,reach] of [[117,'hammer',4],[193,'armorUntil',3],[129,'rageEnd',3.5]])for(const expiry of [4,5]){
    const {g,u,v,input}=scene(id)
    Object.assign(u,{next:4*dt,[key]:expiry*dt,ranks:[1,1,1]})
    if(id===129)Object.assign(u,{rage:2,range:reach})
    Object.assign(v,{x:50+reach-.05,revealed:5})
    assert.equal(g.attackReach(),reach)
    assert.ok(g.tapPortrait(v))
    g.tick(dt)
    assert.equal(attackTiming(g).risk,expiry===4?'Range boost ending':undefined)
    for(let i=2;i<=4;i++)g.tick(dt)
    assert.ok(!input.bufferedAttack)
    assert.equal(u.attackAt,expiry===4?undefined:4*dt)
    if(expiry===5)assert.equal(g.shots.find(s=>s.u===u)?.reach,reach)
    const hp=v.hp
    for(let i=0;i<15;i++)g.tick(dt)
    assert.equal(g.attackReach(),2.8)
    assert.equal(v.hp<hp,expiry===5)
  }
})

test('the queue warns and drops a shot if its range bonus expires exactly at windup',()=>{
  for(const id of [537,152])for(const expiry of [4,5]){
    const {g,u,v,input}=scene(id)
    Object.assign(u,{next:4*dt},id===537?{thunderHit:3,legacyUntil:expiry*dt}:{icicleUntil:expiry*dt,hits:2})
    Object.assign(v,{x:57,revealed:5})
    assert.ok(g.tapPortrait(v))
    for(let i=1;i<=3;i++){
      g.tick(dt)
      assert.equal(input.bufferedAttack.target,v)
      assert.equal(attackTiming(g).risk,expiry===4?'Range boost ending':undefined)
    }
    g.tick(dt)
    assert.ok(!input.bufferedAttack)
    assert.equal(u.attackAt,expiry===4?undefined:4*dt)
    if(expiry===4)assert.equal(g.attackReach(),6.5)
    else assert.equal(u.lastStrike.target,v)
  }
})

test('a tap, hold or portrait reservation fires on the tick a skill stun and attack recovery end',()=>{
  // The slam's one-second stun and the next portrait sampling step can
  // each fall a fraction either side of the same simulation tick.
  for(const [start,mode] of [[9,'tap'],[30,'hold'],[9,'portrait'],[31,'portrait']]){
    const {g,u,input}=scene()
    const foe=g.heroes.find(h=>h.team!==u.team&&h.hero.id===167)
    Object.assign(foe,{x:53,y:50,level:4,ranks:[1,1,1]})
    g.time=start/30
    assert.ok(g.cast(foe,2))
    for(let i=0;i<20&&!u.stun;i++)g.tick(dt)
    assert.ok(u.stun>g.time)
    const ready=u.next=(Math.round(g.time*30)+30)/30
    for(let i=0;i<28;i++)g.tick(dt)
    assert.equal(g.canTapAttack(foe),false)
    if(mode==='hold')Object.assign(input,{attack:true,attackPressed:true,attackMode:'basic',hover:foe})
    g.tick(dt)
    assert.equal(u.attackAt,undefined)
    if(mode==='portrait')assert.ok(g.tapPortrait(foe))
    if(mode==='tap')Object.assign(input,{attack:true,attackPressed:true,attackMode:'basic',hover:foe,tapReleased:true})
    g.tick(dt)
    input.attack=false
    assert.equal(u.attackAt,ready,mode)
    assert.ok(u.lastStrike?.target===foe)
    for(let i=0;i<20;i++)g.tick(dt)
    assert.ok(foe.hp<foe.max)
    assert.equal(u.attackAt,ready)
  }
})

test('a new walk or pursuit retires an older tap even if the order ends before the next action',()=>{
  for(const id of [169,193])for(const mode of ['walk','attack-move','pursuit']){
    const {g,u,v,input}=scene(id)
    g.stopAttacks()
    u.next=2*dt
    if(id===193)Object.assign(u,{empowered:4,face:{x:1,y:0}})
    v.x=id===193?63:u.x+g.attackReach()-.01
    Object.assign(input,{attack:true,attackPressed:true,attackMode:'basic',hover:v})
    g.tick(dt)
    input.attack=false
    assert.ok(id===193?input.bufferedAttack?.dash:input.bufferedAttack?.target===v)
    const start=u.x
    if(mode==='pursuit'){
      const other=Object.assign(g.heroes[6],{x:39,y:50,revealed:5})
      g.order(null,other)
      assert.ok(input.order?.target===other)
      g.later(null,.01,()=>g.hurt(g.heroes[1],other,1e6,false,true))
    }else{
      g.order({x:46,y:50},null,false,mode==='attack-move')
      input.move.x=-1
    }
    g.tick(dt)
    assert.equal(input.order,null)
    assert.equal(u.attackAt,undefined,mode)
    if(mode!=='pursuit')assert.ok(u.x<start)
    for(let i=0;i<20;i++)g.tick(dt)
    assert.equal(v.hp,v.max)
    if(id===193)assert.equal(u.empowered,4)
  }
})

test('one short press lands on the original target even after the cursor moves',()=>{
  const {input,v,m,attacks,advance}=setup()
  assert.equal(input.bufferedAttack.target,v)
  input.hover=m
  advance(3)
  assert.equal(attacks.length,0)
  advance(45)
  assert.deepEqual(attacks,[v])
})

test('a late loss of reach or sight cancels the queued marker before the draw and cannot resume',()=>{
  for(const change of ['range','fog','untargetable','life']){
    const {g,v,input,attacks,advance}=setup()
    assert.equal(input.bufferedAttack.target,v)
    // The enemy takes its turn after the human, while the swing is
    // still in recovery. It comes back in time for the next step.
    g.bot=u=>{
      if(u!==v)return
      if(change==='range')Object.assign(v,{x:63,revealed:1})
      if(change==='fog')v.hiddenUntil=1
      if(change==='untargetable')v.untargetableUntil=1
      if(change==='life')v.life++
    }
    advance(1)
    assert.equal(input.bufferedAttack,null,change)
    assert.equal(input.focus,null,change)
    const reason=change==='range'?'Out of range':'Target lost'
    assert.equal(g.pursuitHint?.text,reason+' · Attack canceled',change)
    g.bot=()=>{}
    Object.assign(v,{x:52,revealed:0,hiddenUntil:0,untargetableUntil:0})
    advance()
    assert.deepEqual(attacks,[],change)
  }
})

test('loss after release explains cancellation, while holds, overrides and fresh attacks stay clear',()=>{
  for(const change of ['lost','hold','replace','stop','aim','auto']){
    const {g,v,m,input,advance}=setup()
    if(change==='hold')Object.assign(input,{attack:true,attackMode:'basic'})
    if(change==='replace')g.lockTarget(m)
    if(change==='stop')g.stopAttacks()
    if(change==='aim')input.aiming=true
    if(change==='auto')g.settings.autoAttack=true
    v.hiddenUntil=1
    v.x=65 // Leaving range unseen must not leak the new position.
    advance(1)
    assert.equal(g.pursuitHint?.text,change==='lost'||change==='auto'?'Target lost · Attack canceled':undefined,change)
    if(change==='auto'){
      advance(5)
      assert.equal(g.player.lastStrike?.target,m)
      assert.equal(g.pursuitHint,null)
    }
  }
})

test('losing an unrelated hero lock preserves the reserved Last Hit or Tower swing',()=>{
  for(const mode of ['minion','tower'])for(const held of [false,true])for(const late of [false,true]){
    const {g,u,v,input}=scene()
    const target=mode==='tower'?g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3):
      g.add(1,'minion',{x:53,y:50},4000,10,2)
    Object.assign(u,{x:target.x-3,y:target.y,next:3*dt})
    Object.assign(v,{x:u.x+1,y:u.y})
    const other=Object.assign(g.heroes[6],{x:u.x+2,y:u.y,revealed:1})
    assert.ok(g.lockHero(v))
    Object.assign(input,{attack:true,attackMode:mode,attackPressed:true})
    if(late)g.bot=h=>{if(h===v)v.hiddenUntil=1}
    g.tick(dt)
    assert.ok(input.bufferedAttack?.target===target)
    Object.assign(input,{attack:held,attackMode:held?'basic':null,hover:other})
    if(!late)v.hiddenUntil=1
    g.tick(dt)
    assert.equal(input.lock,null)
    assert.ok(input.bufferedAttack?.target===target)
    g.tick(dt)
    assert.ok(u.lastStrike?.target===target)
    assert.equal(u.lastStrike.mode,mode)
  }
})

test('explicitly changing a lock or losing the actual minion still cancels an auxiliary reservation',()=>{
  for(const reason of ['deselect','switch','life','range']){
    const {g,u,v,input}=scene()
    const m=g.add(1,'minion',{x:51,y:50},4000,10,2)
    u.next=3*dt
    assert.ok(g.lockHero(v))
    Object.assign(input,{attack:true,attackMode:'minion',attackPressed:true})
    g.tick(dt)
    assert.ok(input.bufferedAttack?.target===m)
    Object.assign(input,{attack:false,attackMode:null})
    if(reason==='deselect')g.lockHero(null)
    if(reason==='switch')g.lockTarget(m)
    if(reason==='life')m.life++
    if(reason==='range')m.x=65
    v.hiddenUntil=1
    g.tick(dt)
    assert.equal(input.bufferedAttack,null,reason)
    g.tick(dt)
    assert.equal(u.attackAt,undefined,reason)
  }
})

test('an accepted portrait tap clears the previous pursuit warning immediately',()=>{
  const {g,u,v}=scene()
  g.targetLost('Attack canceled')
  u.next=.1
  assert.ok(g.tapPortrait(v))
  assert.equal(g.pursuitHint,null)
  assert.ok(g.input.bufferedAttack?.target===v)
})

test('a single hidden or untargetable tick after the player acts cancels a melee or ranged windup',()=>{
  for(const id of [166,169])for(const effect of ['hiddenUntil','untargetableUntil']){
    const {g,u,v,input}=scene(id)
    Object.assign(input,{attack:true,attackPressed:true,attackMode:'basic',hover:v})
    g.tick(dt)
    const shot=g.shots.find(s=>s.u===u&&s.v===v)
    assert.ok(shot.launch||shot.meleeAt>g.time)
    Object.assign(input,{attack:false,attackMode:null})
    g.bot=h=>{if(h===v)v[effect]=3*dt}
    g.tick(dt)
    assert.ok(!g.canFocus(v)&&shot.done&&!g.shots.includes(shot))
    g.bot=()=>{}
    g.tick(dt)
    assert.ok(g.canFocus(v))
    for(let n=0;n<20;n++)g.tick(dt)
    assert.equal(v.hp,v.max)
  }
})

test('a late loss of vision cancels only the arrow still in hand',()=>{
  const {g,u,v}=scene(174)
  u.nextBolt=1
  v.x=56
  g.attack(u,v)
  const released=g.shots.find(s=>!s.launch),pending=g.shots.find(s=>s.launch)
  assert.ok(released&&pending)
  g.bot=h=>{if(h===v)v.hiddenUntil=1}
  g.tick(dt)
  assert.ok(pending.done&&g.shots.length===1&&g.shots[0]===released)
  for(let n=0;n<20;n++)g.tick(dt)
  assert.ok(v.hp<v.max)
})

test('a direct click keeps the chosen enemy for the press, then a hold uses current targeting',()=>{
  for(const change of ['fog','life','reach','none']){
    const {g,u,v,m,input,attacks}=setup(.4)
    const direct={target:v,life:v.life,lock:input.lock}
    u.next=0
    Object.assign(input,{attack:true,attackPressed:true,attackMode:'basic',hover:m})
    // Resolve this after sampling the press but before target selection.
    g.later(null,.01,()=>{
      if(change==='fog')v.hiddenUntil=1
      if(change==='life')v.life++
      if(change==='reach')v.x=62
    })
    g.tick(dt,direct)
    if(change==='none'){
      assert.deepEqual(attacks,[v])
      continue
    }
    assert.deepEqual(attacks,[],change)
    assert.ok(!input.bufferedAttack)
    g.tick(dt)
    assert.deepEqual(attacks,[m],change)
  }
})

test('a fresh press strikes the chosen enemy before retreating past maximum reach',()=>{
  for(const id of [169,166])for(const mode of ['basic','hero','minion','tower']){
    const {g,u,v,input}=scene(id)
    const start=u.x
    const target=mode==='tower'?g.defenses.find(d=>d.team&&d.tier===3):
      mode==='minion'?g.add(1,'minion',u,4000,10,2):v
    Object.assign(target,{x:start+g.attackReach()-.01,y:u.y,revealed:5})
    Object.assign(g.heroes[6],{x:start-1,y:u.y})
    g.add(1,'minion',{x:start-1,y:u.y},4000,10,2)
    Object.assign(input,{attack:true,attackPressed:true,attackMode:mode,hover:target,tapReleased:true})
    input.move.x=-1
    g.tick(dt)
    assert.ok(u.lastStrike?.target===target,id+' '+mode)
    assert.equal(u.x,start)
    input.attack=false
    for(let i=0;i<18;i++)g.tick(dt)
    assert.ok(u.x<start)
  }
})

test('a safe step keeps the initial choice and a forward step can acquire a new target',()=>{
  for(const entering of [false,true]){
    const {g,u,v,input}=scene()
    g.settings.target='near'
    v.x=u.x+(entering?g.attackReach()+.01:2)
    if(!entering)Object.assign(g.heroes[6],{x:u.x-2.01,y:u.y})
    Object.assign(input,{attack:true,attackPressed:true,attackMode:'basic'})
    input.move.x=entering?1:-1
    g.tick(dt)
    assert.ok(entering?u.x>50:u.x<50)
    assert.ok(u.lastStrike?.target===v)
  }
})

test('a retreating tap during recovery cannot reserve a bystander',()=>{
  const {g,u,v,input}=scene()
  u.next=3*dt
  v.x=u.x+g.attackReach()-.01
  Object.assign(g.heroes[6],{x:u.x-1,y:u.y})
  Object.assign(input,{attack:true,attackPressed:true,attackMode:'basic',hover:v,tapReleased:true})
  input.move.x=-1
  g.tick(dt)
  assert.ok(u.x<50)
  assert.equal(input.bufferedAttack,null)
  assert.equal(input.focus,null)
  assert.equal(g.pursuitHint?.text,'Out of range · Attack canceled')
  input.attack=false
  for(let i=0;i<5;i++)g.tick(dt)
  assert.ok(!u.lastStrike)
})

test('a ready reservation fires before a retreating step would lose its target',()=>{
  for(const held of [false,true])for(const mode of ['basic','minion']){
    const {g,u,v,m,input,attacks,advance}=setup(2*dt,mode)
    const target=mode==='basic'?v:m
    Object.assign(g.settings,{chase:'long',chaseWhenMove:true})
    Object.assign(input,{attack:held,attackMode:held?mode:null,hover:null})
    input.move.x=-1
    target.x=u.x+g.attackReach()-.01
    target.stun=5
    const start=u.x
    advance(1)
    assert.equal(attacks.length,1)
    assert.ok(attacks[0]===target)
    assert.equal(u.x,start)
    assert.equal(input.bufferedAttack,null)
    input.attack=false
    advance(20)
    assert.ok(target.hp<target.max)
    assert.ok(u.x<start)
    assert.equal(attacks.length,1)
  }
})

test('steering keeps its step on recovery and when walking into a reserved attack',()=>{
  const {g,u,v,input,attacks,advance}=setup(3*dt)
  const start=u.x
  input.move.x=-1
  advance(1)
  assert.ok(u.x<start&&input.bufferedAttack)
  const from=u.x
  v.x=from+g.attackReach()-.01
  input.move.x=1
  advance(1)
  assert.ok(u.x>from)
  assert.ok(attacks[0]===v)
})

test('only a held attack closes the gap when the reserved target steps out of reach',()=>{
  for(const held of [false,true]){
    const {g,u,v,m,input,attacks,advance}=setup(2*dt)
    Object.assign(g.settings,{chase:'long',chaseWhenMove:true})
    m.hp=0
    v.x=u.x+g.attackReach()+.05
    input.move.x=-1
    if(held)Object.assign(input,{attack:true,attackMode:'basic'})
    const start=u.x
    advance(1)
    assert.ok(held?u.x>start:u.x<start)
    // Only the held command can swing on arrival. The stale reservation
    // must never fire an extra shot on the following tick.
    assert.equal(attacks.length,Number(held))
    if(held)assert.ok(attacks[0]===v)
    assert.equal(input.bufferedAttack,null)
    advance(1)
    assert.equal(attacks.length,Number(held))
  }
})

test('an auxiliary tap waits for its minion without acquiring a hero',()=>{
  const {input,m,attacks,advance}=setup(.18,'minion')
  assert.equal(input.bufferedAttack.target,m)
  advance()
  assert.deepEqual(attacks,[m])
})

test('an early press or releasing a sustained hold does not reserve another swing',()=>{
  const {input,attacks,advance}=setup(.31)
  assert.ok(!input.bufferedAttack)
  input.attack=true
  advance(7)
  input.attack=false
  advance()
  assert.deepEqual(attacks,[])
})

test('a second press replaces the previous target',()=>{
  const {input,m,attacks,advance}=setup()
  Object.assign(input,{attack:true,attackMode:'minion',attackPressed:true})
  advance(1)
  input.attack=false
  advance()
  assert.deepEqual(attacks,[m])
})

test('pressing Attack again overrides a reserved last hit',()=>{
  const {input,v,m,attacks,advance}=setup(.16,'minion')
  assert.equal(input.bufferedAttack.target,m)
  Object.assign(input,{attack:true,attackMode:'basic',attackPressed:true})
  advance(1)
  input.attack=false
  advance()
  assert.deepEqual(attacks,[v])
})

for(const [reason,interrupt] of Object.entries({
  stop:({g})=>g.stopAttacks(),death:({v})=>v.hp=0,respawn:({v})=>v.life++,
  distance:({v})=>v.x+=20,stun:({u})=>u.stun=.08,aim:({input})=>input.aiming=true,
  lock:({g,m})=>g.lockTarget(m),route:({g})=>g.order({x:53,y:52}),
  recall:({u})=>u.recall=5,delay:({u})=>u.busy=.3
}))test('queued swing canceled by '+reason,()=>{
  const state=setup()
  assert.ok(state.input.bufferedAttack)
  interrupt(state)
  state.advance(15)
  assert.deepEqual(state.attacks,[])
  assert.ok(!state.input.bufferedAttack)
})

test('continued steering keeps a lost tap readable until timeout, a new step or a new command',()=>{
  for(const change of ['expire','new step','order','replace','recall']){
    const {g,u,v,input,advance}=setup()
    input.move.x=-1
    Object.assign(v,{x:u.x+g.attackReach()-.04,revealed:2})
    advance(7)
    assert.equal(g.pursuitHint?.text,'Out of range · Attack canceled')
    if(change==='expire')advance(36)
    if(change==='order')g.order({x:45,y:50})
    if(change==='recall')u.recall=1
    if(change==='new step'){
      input.move.x=0
      advance(1)
      assert.ok(g.pursuitHint)
      input.move.x=1
    }
    if(change==='replace'){
      v.x=u.x+2
      g.reserveAttack(v,'basic',dt)
    }
    advance(1)
    assert.equal(g.pursuitHint,null,change)
  }
})
