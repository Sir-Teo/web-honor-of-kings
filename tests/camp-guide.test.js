import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open,clearLine} from '../web/nav.js'
import {practiceCamp} from '../web/practice.js'
import {campDetails} from '../web/camp-guide.js'
import {campWalkPlan} from '../web/camp-route.js'
import {planStops,routeDefenses,travelSeconds} from '../web/map-route.js'

const setup=()=>new Match(heroes[1],{auto:false},null,heroes,null,'Standard',null,heroes[0])

test('melee and ranged walks reach all sixteen camps on time without pulling a pack',()=>{
  for(const hero of [heroes[0],heroes[2]]){
    const g=new Match(hero,{autoAttack:true}),p=g.player
    g.time=30
    let count=0
    for(const c of g.camps){
      if(c.wild?.small)continue
      const pack=c.wild?.pack??[c]
      for(const m of pack)g.golem(m,0)
      const start=g.time,plan=campWalkPlan(g,c),eta=travelSeconds(g,plan,false)
      assert.equal(plan.seconds,Math.ceil(eta))
      assert.equal(plan.stops.length,1)
      assert.equal(plan.risk,false)
      assert.deepEqual(routeDefenses(g,plan),[])
      g.orderStops(plan.stops,false)
      assert.equal(g.input.order.attackMove,false)
      assert.ok(!g.input.order.target)
      for(let i=0;i<1800&&g.input.order;i++){
        g.time+=1/30
        g.followOrder(1/30)
      }
      assert.equal(g.input.order,null)
      assert.ok(Math.abs(g.time-start-eta)<.06)
      assert.equal(campWalkPlan(g,c).seconds,0)
      g.playerActions(1/30,false)
      for(const m of pack){
        assert.ok(clearLine(p,m)&&dist(p,m)>Math.min(3.4,p.range-.3)&&dist(p,m)<p.range,m.buff+' side '+c.side)
        assert.ok(!m.aggro&&m.hp===m.max)
      }
      count++
    }
    assert.equal(count,16)
  }
})

test('Wukong can hold Attack at either boar entrance and finish the pair with Chase off',()=>{
  for(const side of [0,1]){
    const g=new Match(heroes.find(h=>h.id===167),{chase:'off'}),p=g.player
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    g.time=30
    const c=g.camps.find(m=>m.side===side&&m.buff==='boar')
    const {goal}=campWalkPlan(g,c).stops[0]
    Object.assign(p,goal)
    Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true})
    while(g.time<70&&c.wild.pack.some(m=>m.life===1))g.tick(1/30)
    assert.ok(c.wild.pack.every(m=>m.life===2))
    assert.equal(dist(p,goal),0)
  }
})

test('the enemy Cheetah walk detours around the tower and reuses the path with a fresh ETA',()=>{
  const g=new Match(heroes[0]),c=g.camps.find(m=>m.buff==='cheetah'&&m.side===1)
  g.time=30
  const plan=campWalkPlan(g,c)
  const direct=planStops(g,[plan.stops[0].goal],false,false)
  const [tower]=routeDefenses(g,direct)
  assert.equal(tower.kind,'tower')
  assert.deepEqual(routeDefenses(g,plan),[])
  assert.equal(plan.risk,false)
  g.player.stun=g.time+3
  const delayed=campWalkPlan(g,c,plan)
  assert.equal(delayed.stops,plan.stops)
  assert.equal(delayed.seconds,plan.seconds+3)
  g.time+=3
  g.orderStops(plan.stops,false)
  assert.equal(g.input.order.avoid,true)
  for(let i=0;i<1800&&g.input.order;i++){
    g.time+=1/30
    g.followOrder(1/30)
    assert.ok(dist(g.player,tower)>tower.range)
  }
  assert.ok(dist(g.player,c.spawn)<g.player.range)
})

test('only an unavoidable defense triggers the warning, and a fallen tower clears it',()=>{
  const g=new Match(heroes[0]),c=g.camps[0]
  const tower=g.defenses.find(d=>d.team===1&&d.kind==='tower')
  // Place the staging point inside a firing circle.
  tower.range=dist(tower,campWalkPlan(g,c).stops[0].goal)+.1
  const exposed=campWalkPlan(g,c)
  assert.ok(exposed.risk&&!exposed.stops[0].avoid)
  assert.ok(routeDefenses(g,exposed).includes(tower))
  tower.hp=0
  const safe=campWalkPlan(g,c,exposed)
  assert.ok(!safe.risk&&safe.stops[0].avoid)
  assert.deepEqual(routeDefenses(g,safe),[])
  Object.assign(g.player,c.spawn)
  const nearby=campWalkPlan(g,c,safe)
  assert.ok(nearby.seconds<safe.seconds)
  assert.deepEqual(nearby.from,c.spawn)
  const other=campWalkPlan(g,g.camps[1],nearby)
  assert.ok(dist(other.stops[0].goal,g.camps[1].spawn)<g.player.range)
})

test('camp previews follow the public spawn and ignore a previous route and hidden monsters',()=>{
  const g=new Match(heroes[0]),p=g.player,c=g.camps.find(m=>m.buff==='boar'&&m.side===1)
  g.time=60
  g.concealed=()=>{throw Error('preview inspected fog')}
  const plan=campWalkPlan(g,c)
  g.order({x:50,y:50})
  g.order(g.camps[0].spawn,null,true,true)
  const before=structuredClone([g.input.order,p.route])
  Object.assign(c,{hp:1,x:50,y:50,face:{x:1,y:0},aggro:p,returning:true})
  Object.assign(c.wild.pack[1],{hp:1,x:51,y:51,aggro:p,returning:true})
  p.range+=2
  assert.deepEqual(campWalkPlan(g,c),plan)
  p.stun=g.time+3
  assert.equal(campWalkPlan(g,c).seconds,plan.seconds+3)
  assert.deepEqual([g.input.order,p.route],before)
})

test('invalid or unavailable walks leave the current order and queue untouched',()=>{
  const g=new Match(heroes[0]),p=g.player,c=g.camps[0]
  g.order({x:50,y:50})
  g.order(c.spawn,null,true,true)
  const before=structuredClone([g.input.order,p.route])
  const practice=setup()
  assert.equal(campWalkPlan(practice,practice.camps[0]),undefined)
  assert.equal(campWalkPlan(g,practice.camps[0]),undefined)
  assert.equal(campWalkPlan(g,g.camps.find(m=>m.wild?.small)),undefined)
  for(const change of [{hp:0},{hp:p.hp,moonUntil:1},{moonUntil:0,x:NaN}]){
    Object.assign(p,change)
    assert.equal(campWalkPlan(g,c),undefined)
  }
  Object.assign(p,p.spawn)
  g.winner=0
  assert.equal(campWalkPlan(g,c),undefined)
  g.winner=null
  c.spawn.x=NaN
  assert.equal(campWalkPlan(g,c),undefined)
  assert.deepEqual([g.input.order,p.route],before)
})

test('all sixteen practice camps have an unobstructed entry and independent timers',()=>{
  const g=setup(),p=g.player
  const initial=[p.gold,p.xp,g.time,g.wave,g.bosses[0].deadUntil]
  let count=0
  for(const c of g.camps){
    if(c.wild?.small){
      assert.equal(practiceCamp(g,c),false)
      continue
    }
    const pack=c.wild?.pack??[c]
    const other=g.camps.filter(m=>!pack.includes(m))
    const before=()=>other.map(m=>[m.life,m.hp,m.deadUntil])
    const state=before()
    assert.ok(practiceCamp(g,c))
    assert.ok(open(p.x,p.y)&&clearLine(p,c))
    assert.ok(Math.abs(Math.hypot(p.x-c.x,p.y-c.y)-3.9)<1e-4)
    assert.ok(pack.every(m=>m.hp===m.max&&m.deadUntil===g.time&&!m.aggro))
    assert.deepEqual(before(),state)
    assert.deepEqual([p.gold,p.xp,g.time,g.wave,g.bosses[0].deadUntil],initial)
    count++
  }
  assert.equal(count,16)
})

test('a practice restart restores the whole pack and invalidates earlier casts and control',()=>{
  const g=setup(),p=g.player
  const [head,mate]=g.camps.find(m=>m.buff==='cheetah').wild.pack
  g.time=40
  assert.ok(practiceCamp(g,head))
  g.hurt(p,mate,1e6)
  assert.equal(mate.deadUntil,Infinity)
  const id=head.life,gold=p.gold
  assert.equal(head.aggro,p)
  Object.assign(head,{stun:60,hunters:new Map(),burn:{owner:p,next:41,left:2},monsterStrike:{v:p,at:41}})
  g.time=42
  assert.ok(practiceCamp(g,head))
  assert.equal(head.life,id+1)
  assert.equal(p.gold,gold)
  assert.equal(head.stun,0)
  assert.ok(!head.burn&&!head.hunters&&!head.monsterStrike&&!head.aggro)
  assert.ok(mate.hp===mate.max&&!mate.defeat&&mate.wild.pack[0]===head)
  g.golem(head,1/30)
  assert.equal(head.hp,head.max)
})

test('practice resets cannot run during control effects, after victory or in a normal match',()=>{
  const g=setup(),match=new Match(heroes[1])
  assert.equal(practiceCamp(match,match.camps[0]),false)
  assert.equal(practiceCamp(g,match.camps[0]),false)
  g.player.stun=5
  assert.equal(practiceCamp(g,g.camps[0]),false)
  g.time=6
  g.winner=0
  assert.equal(practiceCamp(g,g.camps[0]),false)
  assert.equal(g.camps[0].life,1)
  assert.equal(g.camps[0].hp,0)
})

test('hidden monster HP preserves visible pack counts, health bands and reset states',()=>{
  const g=new Match(heroes[1],{monsterHealth:'hide'})
  const c=g.camps[0],[head,mate]=g.camps.find(m=>m.buff==='boar').wild.pack
  g.time=36
  for(const m of [c,head,mate])g.golem(m,0)
  g.concealed=()=>false
  const state=()=>campDetails(g,c).state
  assert.equal(state(),'Full health')
  c.hp=c.max/2+0.1
  assert.equal(state(),'Above half')
  c.hp=c.max/2
  assert.equal(state(),'Half health')
  c.hp-=0.1
  assert.equal(state(),'Below half')
  c.returning=true
  assert.equal(state(),'Resetting')
  const pack=()=>campDetails(g,head).state
  assert.equal(pack(),'2 in sight')
  g.concealed=m=>m!==mate
  assert.equal(pack(),'1 in sight')
  assert.equal(state(),'Out of sight')
  mate.returning=true
  assert.equal(pack(),'Resetting')
  g.concealed=()=>true
  assert.equal(pack(),'Out of sight')
})

test('camp details hide unwitnessed deaths and include only the visible part of a pack',()=>{
  const g=new Match(heroes[1])
  const [c,mate]=g.camps.find(m=>m.buff==='boar').wild.pack
  assert.equal(campDetails(g,c).state,'Spawns in 30s')
  g.time=36
  g.golem(c,0);g.golem(mate,0)
  g.concealed=()=>true
  const fog=campDetails(g,c)
  assert.equal(fog.state,'Out of sight')
  g.concealed=m=>m!==mate
  assert.equal(campDetails(g,c).state,'961 HP in sight')
  g.concealed=()=>true
  g.hurt(g.player,c,1e6)
  assert.deepEqual(campDetails(g,c),fog)
  g.hurt(g.player,mate,1e6)
  assert.deepEqual(campDetails(g,c),fog)
  c.wild.observedClear=true
  assert.equal(campDetails(g,c).state,'Spawns in 70s')
})

test('a live camp quote prices the visible member, updates at the edge and disappears in fog',()=>{
  for(const buff of ['azure','cub','piglet']){
    const g=new Match(heroes[1]),[p,a]=g.heroes
    g.time=120
    g.heroes[5].level=3
    const m=g.camps.find(c=>c.buff===buff)
    const c=m.wild?.pack[0]??m
    for(const unit of c.wild?.pack??[c])g.golem(unit,0)
    Object.assign(p,{x:m.x+10.01,y:m.y,gold:0,jungle:{tier:2}})
    Object.assign(a,m.spawn)
    m.aggro=a
    g.concealed=h=>h!==m
    const read=()=>campDetails(g,c)
    const far=read()
    assert.equal(far.share.gold,0)
    assert.equal(far.share.xp,0)
    p.x=m.x+10
    const near=read()
    assert.equal(near.share.monster,m.wild?.name??'Azure Golem')
    assert.equal(near.share.name,a.hero.name)
    assert.equal(near.gold,far.gold)
    assert.ok(near.share.gold>0&&near.share.xp>0)
    g.concealed=()=>true
    assert.equal(read().share,undefined)
    g.concealed=h=>h!==m
    g.hurt(a,m,1e6,false,true)
    assert.equal(p.gold,near.share.gold)
    assert.ok(Math.abs(p.xp-near.share.xp)<1e-7)
    assert.equal(read().share,undefined)
  }
})

test('the map prices the full camp at kill time even for old spawns or hidden members',()=>{
  for(const [time,buff,gold,xp] of [
    [60,'azure',107,181],[89.99,'crimson',107,181],[90-1e-10,'azure',107,200],
    [600,'azure',108,361],[720,'azure',110,361],[1200,'azure',120,361],
    [720,'boar',73,199],[720,'bear',72,199]
  ]){
    const g=new Match(heroes[1]),p=g.player
    const camp=g.camps.find(m=>m.buff===buff)
    const pack=camp.wild?.pack??[camp]
    g.time=30
    for(const m of pack)g.golem(m,0)
    g.time=time
    g.concealed=()=>true
    const before=p.gold
    for(const m of pack){
      assert.equal(campDetails(g,camp).gold,gold)
      g.hurt(p,m,1e6,false,true)
    }
    assert.equal(p.gold-before,gold,buff+' at '+time)
    assert.equal(p.xp,xp)
  }
})

test('sharing and jungle gear apply once to the grown reward for a fresh spawn',()=>{
  const g=new Match(heroes[1]),[p,a]=g.heroes,c=g.camps[0]
  g.time=720
  g.golem(c,0)
  Object.assign(p,c.spawn,{jungle:{tier:2},gold:0})
  Object.assign(a,c.spawn,{gold:0})
  g.hurt(p,c,1e6,false,true)
  assert.deepEqual([p.gold,a.gold],[114,58])
  assert.deepEqual([p.xp,a.xp],[274,151])
  assert.equal(g.fx.find(f=>f.kind==='gold').text,'+114g')
})

test('solo map quotes match actual per-monster payouts through gear, scaling and catch-up',()=>{
  for(const time of [30,240,720])for(const tier of [0,1,2,3,'roam']){
    const g=new Match(heroes[1]),p=g.player
    g.time=time
    g.heroes[5].level=time===30?1:time===240?2:3
    if(tier==='roam')p.roam={tier:1}
    else if(tier)p.jungle={tier}
    const seen=new Set()
    for(const c of g.camps){
      if(c.side!==0||c.wild&&c.wild.pack[0]!==c)continue
      seen.add(c.buff)
      const members=c.wild?.pack??[c]
      for(const m of members)g.golem(m,0)
      Object.assign(p,c.spawn)
      const {gold,xp}=p
      const quote=campDetails(g,c)
      assert.deepEqual([p.gold,p.xp],[gold,xp])
      if(time===30&&tier===2&&c.buff==='boar')assert.deepEqual([quote.gold,quote.xp],[81,130])
      for(const m of members)g.hurt(p,m,1e6,false,true)
      const label=[c.buff,time,tier].join(' ')
      assert.equal(p.gold-gold,quote.gold,label)
      assert.ok(Math.abs(p.xp-xp-quote.xp)<1e-6,label)
    }
    assert.equal(seen.size,8)
  }
})

test('resetting a pack removes its flying shots and preserves unrelated combat',()=>{
  for(const kind of ['lizard','boar']){
    const g=setup(),p=g.player,m=g.camps.find(c=>c.buff===kind)
    assert.ok(practiceCamp(g,m))
    m.aggro=p
    g.golem(m,0)
    g.time=m.monsterStrike.at
    g.golem(m,0)
    assert.ok(g.shots.some(s=>s.u===m&&(s.quill||s.venom)))
    const outside={u:g.heroes[1],v:p}
    g.shots.push(outside)
    assert.ok(practiceCamp(g,m))
    assert.deepEqual(g.shots,[outside])
  }
})

test('camp return routes start at the fountain, include respawn and stay passive on arrival',()=>{
  const g=new Match(heroes[0],{autoAttack:false}),p=g.player
  g.time=240
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(p,{x:45,y:55})
  g.hurt(g.heroes[5],p,1e6)
  const camp=g.camps.find(c=>c.buff==='boar'&&c.side===p.team)
  const start=g.time,plan=campWalkPlan(g,camp)
  assert.deepEqual(plan.from,p.spawn)
  assert.ok(plan.seconds>p.deadUntil-g.time)
  assert.equal(plan.risk,false)
  assert.equal(plan.stops[0].attackMove,false)
  const eta=travelSeconds(g,plan,false)
  g.time+=1
  const later=campWalkPlan(g,camp,plan)
  assert.equal(later.stops,plan.stops)
  assert.equal(later.seconds,plan.seconds-1)
  g.mapOrder(later.stops,false)
  assert.deepEqual(g.input.respawnRoute.goal,plan.stops[0].goal)
  assert.equal(dist(p,{x:45,y:55}),0)
  assert.ok(!p.hp&&!g.input.order)
  g.time=p.deadUntil-1/30
  g.tick(1/30)
  assert.ok(p.hp&&g.input.order.avoid&&!g.input.respawnRoute)
  for(let i=0;i<900&&g.input.order;i++)g.tick(1/30)
  assert.equal(dist(p,plan.stops[0].goal),0)
  assert.ok(Math.abs(g.time-start-eta)<.08)
  for(const m of camp.wild.pack)assert.ok(dist(p,m)<p.range&&!m.aggro&&m.hp===m.max)
})

test('a local Sanctuary revival, spectators and replays cannot queue a fountain camp walk',()=>{
  const g=new Match(heroes[0]),p=g.player,c=g.camps[0]
  g.time=45
  Object.assign(p,{hp:0,deadUntil:55,sanctuary:true})
  assert.equal(campWalkPlan(g,c),undefined)
  p.sanctuary=false
  assert.ok(campWalkPlan(g,c))
  for(const flag of ['botPlayer','replay']){
    g[flag]=true
    assert.equal(campWalkPlan(g,c),undefined)
    g[flag]=false
  }
})

test('camp arrival timing follows public clocks while the path stays cached',()=>{
  const g=new Match(heroes[0]),camp=g.camps[0]
  const plan=campWalkPlan(g,camp)
  assert.equal(plan.timing,(30-plan.seconds)+'s early')
  g.time=30-plan.seconds
  const onTime=campWalkPlan(g,camp,plan)
  assert.equal(onTime.stops,plan.stops)
  assert.equal(onTime.timing,'At spawn')
  g.time=29
  const late=campWalkPlan(g,camp,onTime)
  assert.equal(late.timing,(late.seconds-1)+'s after spawn')
  g.time=30
  assert.equal(campWalkPlan(g,camp,late).timing,'')
})
