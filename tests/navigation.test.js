import test from 'node:test'
import assert from 'node:assert/strict'
import {open,travel,waypoint,clearLine,nearGround} from '../web/nav.js'
import {Match,lanes,unit,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'

test('jungle wall blocks normal movement while a bot can walk around it',()=>{
  const u={x:6,y:40},goal={x:16,y:40}
  travel(u,{x:1,y:0},10)
  assert.ok(Math.abs(u.x-(50-44350/1110))<1e-7&&open(u.x,u.y))
  for(let i=0;i<250&&dist(u,goal)>.5;i++){
    const to=waypoint(u,goal)
    travel(u,unit(to.x-u.x,to.y-u.y),.16)
    assert.ok(open(u.x,u.y))
  }
  assert.ok(dist(u,goal)<.5)
})
test('repeated lookups distinguish the two sides of a wall in one spatial bucket',()=>{
  const from={x:6,y:40},edge=50-44350/1110
  const point={x:edge,y:40}
  for(const offset of [0,1e-6,-1e-6,1e-6,0]){
    point.x=edge+offset
    for(let i=0;i<2;i++){
      assert.equal(open(point.x,point.y),offset<=0)
      assert.equal(clearLine(from,point),offset<=0)
    }
  }
})

test('tower pads, spawns and lanes are reachable',()=>{
  for(const p of lanes.flat())assert.ok(open(p.x,p.y))
  const m=new Match(heroes[0])
  m.spawnWave()
  assert.ok(m.units.every(u=>open(u.x,u.y)))
  assert.equal(m.units.filter(u=>u.kind==='tower').length,18)
})

test('ground orders go around walls and stop on arrival or manual input',()=>{
  const g=new Match(heroes[0]),p=g.player
  g.bot=()=>{}
  Object.assign(p,{x:6,y:40})
  const goal={x:16,y:40}
  g.order(goal)
  for(let i=0;i<240&&g.input.order;i++)g.tick(1/30)
  assert.ok(dist(p,goal)<.4)
  assert.equal(g.input.order,null)
  g.order({x:6,y:40})
  g.input.move={x:0,y:1}
  g.tick(1/30)
  assert.equal(g.input.order,null)
})

test('a brief steering or attack input during a stun cancels a walk and its queued stops',()=>{
  for(const action of ['steer','attack','wait']){
    const g=new Match(heroes[0]),p=g.player
    g.bot=g.defend=()=>{}
    g.settings.autoAttack=false
    Object.assign(p,{x:50,y:50})
    g.order({x:54,y:50})
    g.order({x:55,y:50},null,true,true)
    const route=g.input.order
    assert.equal(route.queue.length,1)
    p.stun=.2
    if(action==='steer')g.input.move={x:-1,y:0}
    if(action==='attack')g.input.attack=g.input.attackPressed=true
    g.tick(1/30)
    assert.equal(p.x,50)
    assert.equal(g.input.order,action==='wait'?route:null,action)
    g.input.move={x:0,y:0}
    g.input.attack=false
    for(let i=0;i<9;i++)g.tick(1/30)
    if(action==='wait'){
      assert.ok(p.x>50)
      assert.equal(g.input.order,route)
      assert.equal(route.queue.length,1)
    }else assert.equal(p.x,50,action)
  }
})

test('attack orders follow visible targets, attack in range and end on lost vision',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  g.bot=()=>{}
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:56,y:50})
  g.order(e,e)
  for(let i=0;i<40;i++)g.tick(1/30)
  assert.ok(p.x>50&&e.hp<e.max)
  e.hiddenUntil=10
  g.tick(1/30)
  assert.equal(g.input.order,null)
  g.order(e,e)
  assert.equal(g.input.order,null)
})

test('a visible hovered opponent takes priority over a nearer opponent',()=>{
  const g=new Match(heroes[1]),p=g.player,e=g.heroes[5],other=g.heroes[6]
  g.bot=()=>{}
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:52,y:50})
  Object.assign(other,{x:55,y:50})
  g.input.attack=true
  g.input.hover=other
  g.tick(1/30)
  assert.equal(g.shots.find(s=>s.u===p)?.v,other)
})

test('queued stops route around jungle walls in order and can be replaced or cancelled',()=>{
  const g=new Match(heroes[0]),p=g.player
  Object.assign(p,{x:6,y:40})
  const stops=[{x:16,y:40},{x:50,y:50},{x:6,y:40}]
  for(const stop of stops)g.order(stop,null,true)
  assert.equal(g.input.order.queue.length,2)
  for(const stop of stops){
    const goal=g.input.order.goal
    assert.deepEqual(goal,stop)
    for(let i=0;i<1200&&g.input.order?.goal===goal;i++){
      g.followOrder(1/30)
      assert.ok(open(p.x,p.y))
    }
    assert.ok(dist(p,goal)<=.32)
  }
  assert.equal(g.input.order,null)
  for(const stop of stops)g.order(stop,null,true)
  g.order(stops[1])
  assert.equal(g.input.order.queue.length,0)
  g.order(stops[0],null,true)
  g.stopAttacks()
  assert.equal(g.input.order,null)
})

test('slightly missed bank clicks and queued attack-moves stay on the intended edge',()=>{
  const g=new Match(heroes[0]),p=g.player
  Object.assign(p,{x:50,y:50})
  const stops=[{x:11,y:46},{x:11.5,y:22},{x:11,y:30.5}]
  const goals=stops.map((q,i)=>{
    assert.ok(!open(q.x,q.y))
    g.order(q,null,i!==0,i===1)
    const goal=nearGround(q.x,q.y,.5)
    assert.ok(goal&&dist(q,goal)<=.5)
    return goal
  })
  const order=g.input.order
  let from=p
  for(const leg of [{goal:order.goal,path:p.route},...order.queue]){
    for(const point of [...leg.path].reverse()){
      assert.ok(clearLine(from,point))
      from=point
    }
    assert.deepEqual(from,leg.goal)
  }
  g.attackMoveScan=()=>({})
  for(const [i,goal] of goals.entries()){
    assert.deepEqual(g.input.order.goal,goal)
    assert.equal(g.input.order.attackMove,i===1)
    const active=g.input.order.goal
    for(let k=0;k<900&&g.input.order?.goal===active;k++)g.followOrder(1/30)
    assert.ok(dist(p,goal)<=.32)
  }
  assert.equal(g.input.order,null)
})

test('a map order cannot cut through the diagonal gap near Fire Beak',()=>{
  const g=new Match(heroes[0]),p=g.player,goal={x:47,y:95}
  Object.assign(p,{x:74,y:52})
  const north={x:65.5,y:73},south={x:65.5,y:78}
  assert.ok(open(north.x,north.y)&&open(south.x,south.y))
  assert.ok(!open(65.75,75.25)&&!open(65.25,75.75))
  assert.equal(clearLine(north,south),false)
  assert.equal(clearLine(p,goal),false)
  g.order(goal)
  for(let i=0;i<600&&g.input.order;i++)g.followOrder(1/30)
  assert.equal(g.input.order,null)
  assert.ok(dist(p,goal)<=.32)
})

test('fast walks reach a tight jungle turn without oscillating past the waypoint',()=>{
  const g=new Match(heroes[0]),p=g.player,goal={x:82.6,y:54.1}
  Object.assign(p,{x:26,y:48,sprintUntil:30,lastFight:-10})
  g.order(goal)
  // Keep the original 77-unit route budget at effective Sprint speed.
  const ticks=Math.ceil(77*30/g.walkSpeed(p))
  for(let i=0;i<ticks&&g.input.order;i++){
    g.followOrder(1/30)
    assert.ok(open(p.x,p.y))
  }
  assert.equal(g.input.order,null)
  assert.ok(dist(p,goal)<=.32)
})

test('attack-move engages in range and resumes its path after losing sight',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  g.bot=()=>{}
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:52,y:50})
  const goal={x:57,y:50}
  assert.ok(!open(goal.x,goal.y))
  g.order(goal)
  const walkGoal=g.input.order.goal
  assert.ok(open(walkGoal.x,walkGoal.y))
  g.order(goal,null,false,true)
  assert.deepEqual(g.input.order.goal,walkGoal)
  g.tick(1/30)
  assert.equal(g.input.focus,e)
  for(let i=0;i<14;i++)g.tick(1/30)
  assert.ok(e.hp<e.max)
  assert.equal(p.x,50)
  e.hiddenUntil=20
  for(let i=0;i<180&&g.input.order;i++)g.tick(1/30)
  assert.ok(dist(p,walkGoal)<=.32)
  assert.equal(g.input.order,null)
})

test('attack-move catches a retreating enemy mid-route and when a queued attack-move starts',()=>{
  const dt=1/30
  for(const id of [166,169])for(const mode of ['direct','queued','walk']){
    const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false}),p=g.player,e=g.heroes[5]
    g.wave=Infinity
    g.defend=()=>{}
    Object.assign(p,{x:45,y:50,slow:5})
    Object.assign(e,{x:p.x+g.attackReach()+.05,y:p.y,speed:p.speed,slow:5,revealed:5})
    // Matching speeds put the opponent in reach only between the two moves.
    g.bot=(u,step)=>{if(u===e)g.walk(e,{x:1,y:0},step)}
    const stride=g.walkSpeed(p)*dt,goal={x:p.x+20*stride+.01,y:p.y}
    if(mode==='queued')g.order({x:p.x+stride,y:p.y})
    g.order(goal,null,mode==='queued',mode!=='walk')
    g.tick(dt)
    assert.ok(dist(p,e)>g.attackReach())
    assert.equal(p.attackAt,mode==='walk'?undefined:dt,mode)
    if(mode!=='walk')assert.ok(g.input.focus===e)
    for(let i=1;i<60;i++)g.tick(dt)
    assert.equal(e.hp<e.max,mode!=='walk')
    assert.equal(g.input.order,null)
    assert.ok(dist(p,goal)<1e-7)
  }
})

test('attack-move passes idle camps even under a precise lock, then retaliates',()=>{
  const g=new Match(heroes[0]),p=g.player,c=g.camps[0]
  Object.assign(p,{x:50,y:50})
  Object.assign(c,{x:52,y:50,hp:c.max,aggro:null})
  assert.ok(g.lockTarget(c))
  g.order({x:57,y:50},null,false,true)
  g.playerActions(1/30)
  assert.ok(p.x>50)
  assert.equal(c.hp,c.max)
  c.aggro=p
  g.playerActions(1/30)
  assert.equal(g.input.focus,c)
  assert.equal(p.lastStrike.target,c)
})

test('queued attack-move and plain walking keep separate engagement rules',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:52,y:50})
  g.order({x:51,y:50})
  g.order({x:55,y:50},null,true,true)
  g.order({x:57,y:50},null,true)
  for(let i=0;i<30&&!g.input.order.attackMove;i++)g.playerActions(1/30)
  assert.equal(e.hp,e.max)
  assert.ok(g.input.order.attackMove)
  g.playerActions(1/30)
  assert.equal(p.lastStrike.target,e)
  g.time=2
  e.x=75
  for(let i=0;i<90&&g.input.order.attackMove;i++)g.playerActions(1/30)
  assert.equal(g.input.order.attackMove,false)
  g.input.move={x:-1,y:0}
  g.playerActions(1/30)
  assert.equal(g.input.order,null)
})

test('attack-move kills an enemy and continues through the next stop',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  g.bot=()=>{}
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:52,y:50,hp:1})
  const stop={x:54,y:50},end={x:50,y:50}
  g.order(stop,null,false,true)
  g.order(end,null,true)
  for(let i=0;i<45&&e.hp;i++)g.tick(1/30)
  assert.equal(e.hp,0)
  assert.deepEqual(g.input.order.queue[0].goal,end)
  for(let i=0;i<90&&g.input.order?.attackMove;i++)g.tick(1/30)
  assert.ok(dist(p,stop)<=.32)
  assert.deepEqual(g.input.order.goal,end)
  for(let i=0;i<90&&g.input.order;i++)g.tick(1/30)
  assert.ok(dist(p,end)<=.32)
  assert.equal(g.input.order,null)
})

test('a prolonged stun drops pursuit before movement resumes, even across overlapping hits',()=>{
  for(const hz of [20,30,60]){
    const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
    g.bot=g.defend=()=>{}
    Object.assign(p,{x:50,y:50,stun:.35})
    Object.assign(e,{x:56,y:50})
    g.order(e,e)
    for(let i=0;i<hz/2-1;i++){
      if(i===5){p.stunStart=g.time;p.stun=.7}
      g.tick(1/hz)
    }
    assert.equal(g.input.order.target,e)
    g.tick(1/hz)
    assert.equal(g.input.order,null)
    for(let i=0;i<hz;i++)g.tick(1/hz)
    assert.equal(p.x,50)
    g.order(e,e)
    g.tick(1/hz)
    assert.ok(p.x>50)
  }
})

test('cleanses, short stuns, silence and fresh pursuit near recovery keep the new command',()=>{
  for(const kind of ['short','cleansed','silenced','fresh','separate']){
    const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
    g.bot=g.defend=()=>{}
    Object.assign(p,{x:50,y:50,stun:kind==='silenced'?0:kind==='short'||kind==='separate'?.3:1,silence:2})
    Object.assign(e,{x:56,y:50})
    g.order(e,e)
    for(let i=0;i<34;i++){
      if(kind==='cleansed'&&i===8)p.stun=0
      if(kind==='separate'&&i===12)p.stun=.7
      if(kind==='fresh'&&i===24)g.order(e,e)
      g.tick(1/30)
    }
    assert.equal(g.input.order.target,e,kind)
    assert.ok(p.x>50,kind)
  }
})

test('a long stun preserves a manual route, a portrait lock and current directional input',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{}
  Object.assign(p,{x:50,y:50,stun:1})
  Object.assign(e,{x:56,y:50})
  g.order({x:54,y:50})
  g.lockHero(e)
  for(let i=0;i<25;i++)g.tick(1/30)
  assert.equal(g.input.order.goal.x,54)
  assert.equal(g.lockedHero(),e)
  g.input.move={x:-1,y:0}
  for(let i=0;i<8;i++)g.tick(1/30)
  assert.ok(p.x<50)
  assert.equal(g.lockedHero(),e)
})

test('small clicks and queued turns use their exact endpoints and share one movement budget',()=>{
  for(const hz of [20,30,60]){
    const g=new Match(heroes[0]),u=g.player
    Object.assign(u,{x:50,y:50})
    const stride=g.walkSpeed(u)/hz
    const stops=[{x:50+stride/4,y:50},{x:50+stride/4,y:50+stride/4},{x:51,y:50+stride/4}]
    for(const stop of stops)g.order(stop,null,true)
    g.followOrder(1/hz)
    assert.ok(Math.abs(u.x-(50+stride*.75))<1e-8)
    assert.ok(Math.abs(u.y-(50+stride*.25))<1e-8)
    assert.ok(Math.abs(u.runDistance-stride)<1e-8)
    for(let i=0;i<hz&&g.input.order;i++)g.followOrder(1/hz)
    assert.equal(dist(u,stops.at(-1)),0)
    assert.equal(g.input.order,null)
    const tiny={x:u.x-.015,y:u.y}
    g.order(tiny)
    g.followOrder(1/hz)
    assert.equal(dist(u,tiny),0)
    assert.equal(g.input.order,null)
  }
})

test('a fastest-speed order carries walking time across jungle corners without cutting the wall',()=>{
  const g=new Match(heroes[0]),u=g.player
  Object.assign(u,{x:26,y:48,speed:12})
  const goal={x:82.6,y:54.1}
  g.order(goal)
  const stride=g.walkSpeed(u)/30
  assert.equal(stride,8/30)
  for(let i=0;i<450&&g.input.order;i++){
    const start=u.runDistance||0
    g.followOrder(1/30)
    assert.ok(open(u.x,u.y))
    if(g.input.order)assert.ok(Math.abs(u.runDistance-start-stride)<1e-7)
    else assert.ok(u.runDistance-start<=stride+1e-7)
  }
  assert.equal(dist(u,goal),0)
  assert.equal(g.input.order,null)
})

test('held and ordered attacks take the near bank only when the weapon reaches the camp',()=>{
  for(const id of [166,538])for(const hz of [20,30,60])for(const chase of [false,true])for(const x of [25,75]){
    const g=new Match(heroes.find(h=>h.id===id),{chase:'long'}),u=g.player
    Object.assign(u,{x,y:x===25?54:46,runDistance:0})
    const camp=g.camps.find(c=>c.buff==='cheetah'&&dist(u,c)<8)
    camp.hp=camp.max
    if(chase){
      g.input.attack=true
      g.input.hover=camp
    }else g.order(camp,camp)
    const speed=g.walkSpeed(u)
    for(let i=0;i<3*hz&&!u.lastStrike;i++){
      g.time+=1/hz
      const before=u.runDistance
      g.playerActions(1/hz)
      assert.ok(open(u.x,u.y))
      assert.ok(u.runDistance-before<=speed/hz+1e-7)
      if(dist(u,camp)>g.attackReach())assert.ok(Math.abs(u.runDistance-before-speed/hz)<1e-7)
    }
    assert.equal(u.lastStrike?.target,camp)
    assert.ok(dist(u,camp)<=g.attackReach())
    // Ying can hit across the wall. Arthur must get around the bend.
    if(id===538)assert.ok(u.runDistance<5.2)
    else assert.ok(u.runDistance>8&&u.runDistance<9.1)
  }
})

test('basic pursuit starts a swing on the step that catches a retreating opponent',()=>{
  const dt=1/30
  for(const id of [166,169])for(const mode of ['target','hold','moving']){
    const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false,chase:'close',chaseWhenMove:true})
    const u=g.player,v=g.heroes[5]
    g.wave=Infinity
    g.defend=()=>{}
    Object.assign(u,{x:id===169?45:50,y:50})
    Object.assign(v,{x:u.x+g.attackReach()+.01,y:u.y,slow:5,revealed:5})
    g.bot=(h,step)=>{if(h===v)g.walk(v,{x:1,y:0},step)}
    if(mode==='target')g.order(v,v)
    else{
      g.lockHero(v)
      Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true})
      if(mode==='moving')g.input.move.x=-1
    }
    g.tick(dt)
    assert.equal(u.attackAt,dt,mode)
    assert.ok(u.lastStrike?.target===v)
    // The opponent moves later in this tick, leaving range before the next.
    assert.ok(dist(u,v)>g.attackReach())
    for(let i=1;i<24;i++)g.tick(dt)
    assert.ok(v.hp<v.max)
  }
})

test('ranged pursuit stops on the near bank of both Azure camps for mouse and held Attack',()=>{
  for(const x of [34,66])for(const mode of ['target','hold','moving'])for(const extended of [false,true]){
    const g=new Match(heroes.find(h=>h.id===169),{chase:'close',chaseWhenMove:true})
    const u=g.player
    Object.assign(u,{x,y:x===34?40:60,runDistance:0,daybreakUntil:extended?5:0})
    const camp=g.camps.find(c=>c.buff==='azure'&&dist(u,c)<10)
    camp.hp=camp.max
    assert.ok(!clearLine(u,camp))
    const gap=dist(u,camp)-g.attackReach()
    assert.ok(gap>0&&gap<2)
    if(mode==='target')g.order(camp,camp)
    else{
      g.input.attack=true
      if(mode==='moving')g.input.move.x=1
    }
    for(let i=0;i<24&&!u.lastStrike;i++){
      g.time+=1/30
      g.playerActions(1/30)
      assert.ok(open(u.x,u.y))
    }
    assert.equal(u.lastStrike?.target,camp,mode)
    assert.ok(!clearLine(u,camp))
    assert.ok(dist(u,camp)<=g.attackReach())
    assert.ok(Math.abs(u.runDistance-gap)<1e-6)
    g.input.attack=false
    g.input.move.x=0
    g.bot=g.defend=g.golem=()=>{}
    for(let i=0;i<24;i++)g.tick(1/30)
    assert.ok(camp.hp<camp.max)
  }
})

function pursuitDuel(){
  const g=new Match(heroes[0],{autoAttack:false}),p=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:50,y:50,stun:.35})
  Object.assign(e,{x:56,y:50,revealed:0})
  g.order(e,e)
  assert.equal(g.input.order.target,e)
  return {g,p,e}
}

test('a brief loss of sight or targetability during a stun ends the chase at every tick rate',()=>{
  for(const hz of [20,30,60])for(const key of ['hiddenUntil','untargetableUntil']){
    const {g,p,e}=pursuitDuel()
    p.route=[{x:54,y:50}]
    e[key]=.15
    g.tick(1/hz)
    assert.equal(g.canFocus(e),false)
    assert.equal(g.input.order,null)
    assert.equal(p.route,null)
    assert.equal(g.pursuitHint.text,'Target lost · Chase stopped')
    for(let i=0;i<hz/2;i++)g.tick(1/hz)
    assert.equal(g.canFocus(e),true)
    assert.equal(p.x,50)
    assert.equal(p.attackAt,undefined)
    g.order(e,e)
    g.tick(1/hz)
    assert.ok(p.x>50)
    assert.equal(g.pursuitHint,null)
  }
})

test('an enemy vanishing after the player moved cancels even if visible again on the next tick',()=>{
  const {g,p,e}=pursuitDuel()
  p.stun=0
  g.bot=u=>{if(u===e)e.hiddenUntil=g.time+.01}
  g.tick(1/30)
  assert.ok(p.x>50)
  assert.equal(g.input.order,null)
  const x=p.x
  g.bot=()=>{}
  g.tick(1/30)
  assert.equal(g.canFocus(e),true)
  assert.equal(p.x,x)
})

test('steering and attack taps during short control override the chase without warning',()=>{
  for(const command of ['move','attack']){
    const {g,p}=pursuitDuel()
    if(command==='move')g.input.move.x=-1
    else g.input.attack=true
    g.tick(1/30)
    g.input.move.x=0
    g.input.attack=false
    assert.equal(g.input.order,null)
    assert.ok(!g.pursuitHint)
    for(let i=0;i<15;i++)g.tick(1/30)
    assert.equal(p.x,50)
  }
})

test('a pursuit cue preserves other notices and clears on stop or timeout',()=>{
  for(const stop of [true,false]){
    const {g,p}=pursuitDuel()
    p.stun=1
    g.notice('Other message')
    for(let i=0;i<15;i++)g.tick(1/30)
    assert.equal(g.input.order,null)
    assert.equal(g.pursuitHint.text,'Stunned · Chase stopped')
    assert.equal(g.message,'Other message')
    assert.equal(g.until,2.4)
    if(stop)g.stopAttacks()
    else for(let i=0;i<40;i++)g.tick(1/30)
    assert.equal(g.pursuitHint,null)
  }
})
