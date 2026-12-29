import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {dashGuide} from '../web/dash.js'
import {tempestAim} from '../web/tempest-aim.js'
import {skillPath} from '../web/movement-preview.js'
import {requestSkill} from '../web/skill-buffer.js'
import {observeMovement} from '../web/bot-combat.js'
import {brandAim} from '../web/brand-aim.js'
import {advanceTime} from '../web/match-clock.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0}
function scene(d=3,id=167){
  const g=new Match(hero(193),{autoAttack:false,leadAim:true,arcana:{}},null,heroes,null,'Standard',null,hero(id))
  const [u,a]=g.heroes
  Object.assign(u,{x:44,y:50})
  Object.assign(a,{x:44+d,y:50,revealed:10,nextShop:100})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const hidden=new Set()
  const plan=(dir=east)=>{
    const {v,target}=g.resolveCast(u,1,dir)
    Object.assign(g.input,{shape:shape(u.hero,1),preview:v,castTarget:target,dashPath:dashGuide(g,u,1,v,true)})
    return tempestAim(g,hidden)
  }
  const add=(x,y,hp=3000)=>g.add(1,'minion',{x,y},hp,0,0)
  return {g,u,a,step,plan,hidden,add}
}

function verify({g,u,a,step,plan},ticks){
  const {seed,time}=g,original=[u.x,u.y,a.hp,a.shield,a.shroud,u.mana,...u.cd]
  const view=plan(),b=view.contacts.get(a)
  assert.deepEqual(b?.hits.map(hit=>Math.round((hit.at-time)*30))??[],ticks)
  assert.equal(g.seed,seed)
  assert.deepEqual([u.x,u.y,a.hp,a.shield,a.shroud,u.mana,...u.cd],original)
  assert.ok(requestSkill(g,1,east))
  const actual=[]
  for(let n=1;n<=35;n++){
    const before=a.taken
    step()
    if(a.taken>before)actual.push(n)
  }
  assert.ok(Math.abs(a.taken-(b?.hpLoss??0))<1e-6)
  assert.equal(!!a.launchedUntil,!!b?.launch)
  assert.deepEqual({x:u.x,y:u.y},view.dash.to)
  return {actual,b}
}

test('the end of the wide slash misses a side target even inside the old rectangular guide',()=>{
  for(const [d,offset,ticks] of [[3,1.8,[6]],[5,1.5,[14,15]],[5.5,1.8,[]],[5.5,1.5,[15]],
    [6.5,0,[18]],[6.51,0,[]],[-.4,0,[6]]]){
    const s=scene(d)
    s.a.y+=offset
    assert.deepEqual(verify(s,ticks).actual,ticks)
  }
})

test('forms and attack power are fixed on release, even across a queued transformation or expiry',()=>{
  for(const mode of ['expired','armored','summon']){
    const s=scene(7.5),{g,u,plan}=s
    u.shotReady=.3
    if(mode==='summon'){
      u.summoning=.3
      g.later(u,.3,()=>{u.armorUntil=8})
    }else u.armorUntil=mode==='expired'?.3:.31
    const armored=mode!=='expired'
    assert.equal(plan().armored,armored)
    assert.equal(plan().hint,armored?'Launch in 0.9s':'No slash target')
    verify(s,armored?[27]:[])
  }
})

test('a queued second skill starts from the empowered attack landing',()=>{
  const s=scene(),{g,u,a,plan}=s
  u.empowered=5
  g.attack(u,a)
  a.x=u.tempestDash.to.x+6
  const view=plan(null)
  assert.equal(view.dash.from,u.tempestDash.to)
  assert.equal(view.dash.to.x,u.tempestDash.to.x+4)
  assert.equal(view.contacts.get(a).launch,25/30)
  assert.deepEqual(verify(s,[25]).actual,[25])
})

test('the opening slash can remove a soldier before the launch checks isolation',()=>{
  for(const hp of [1,3000]){
    const s=scene(),m=s.add(47,50.5,hp)
    const before=s.plan()
    const [first,second]=before.contacts.get(s.a).hits
    assert.equal(second.power,first.power*(hp===1?1.5:1))
    const soldier=before.contacts.get(m)
    assert.equal(soldier.count,hp===1?1:2)
    assert.equal(m.hp,hp)
    verify(s,[6,15])
    assert.ok(Math.abs(soldier.remaining-m.hp)<1e-6)
  }
})

test('damage protection, immunity and a spent Shroud have separate control outcomes',()=>{
  for(const mode of ['shield','immune','guard','shroud','resist','invulnerable']){
    const s=scene(),{g,a}=s
    if(mode==='shield')Object.assign(a,{shield:250,shieldUntil:.4})
    if(mode==='guard')g.practice.guard.add(a)
    if(mode==='shroud')a.shroud=1
    if(mode==='immune')a.immune=.32
    if(mode==='resist')a.indomitable=.65
    if(mode==='invulnerable')a.invulnerable=.3
    const {b}=verify(s,[mode==='immune'?10:6,15])
    assert.equal(!!b.launch,mode!=='resist')
    if(mode==='guard'||mode==='shroud')assert.equal(b.hpLoss,0)
    if(mode==='shield')assert.ok(b.absorbed>200&&b.absorbed<250)
    if(mode==='invulnerable')assert.equal(b.count,1)
  }
  const s=scene(5)
  s.a.shroud=1
  const {b}=verify(s,[14,15])
  assert.equal(b.label,'Shroud')
  assert.equal(b.count,0)
})

function moving(g,e,speed){
  const y=e.y
  for(let n=2;n>=0;n--){
    g.time=advanceTime(g.time,1/30)
    e.moving=true
    e.y=y-n*speed/30
    observeMovement(g,1/30)
  }
}

test('visible movement can turn a double hit into a slash or a miss without changing the requested bearing',()=>{
  for(const d of [3,6]){
    const {g,a,plan}=scene(d)
    moving(g,a,4)
    const p=plan()
    assert.equal(p.contacts.get(a)?.count??0,d===3?1:0)
    assert.equal(p.trails[0].inside,d===3)
    assert.ok(p.trails[0].p.y>a.y)
    assert.equal(g.input.preview,east)
    g.settings.leadAim=false
    assert.ok(plan().contacts.get(a).launch)
    assert.equal(plan().trails.length,0)
  }
})

test('the live movement recorder tracks soldiers for both Kaizer skills and drops lost samples',()=>{
  const {g,u,a,add,plan,hidden}=scene(7)
  const m=add(48,52)
  moving(g,m,-4)
  assert.ok(Math.abs(g.projectileTracks.get(m).speed-4)<1e-6)
  assert.equal(plan().contacts.get(m).count,2)
  const brand=()=>{
    Object.assign(g.input,{shape:shape(u.hero,0),preview:east})
    return brandAim(g,hidden).path[0].target
  }
  assert.equal(brand(),m)
  assert.ok(g.resolveCast(u,0).v.y<-.1)
  const concealed=g.concealed.bind(g)
  hidden.add(m)
  g.concealed=(v,...args)=>hidden.has(v)||concealed(v,...args)
  observeMovement(g,1/30)
  assert.ok(!g.projectileTracks.has(m))
  assert.equal(brand(),a)
  assert.deepEqual(g.resolveCast(u,0).v,east)
  assert.equal(plan().contacts.size,0)
  g.settings.leadAim=false
  observeMovement(g,1/30)
  assert.equal(g.projectileTracks,null)
})

test('hidden bodies cannot affect damage or leak through the description and unavailable casts clear it',()=>{
  const {g,u,a,plan,hidden,add}=scene()
  const p=plan()
  assert.match(p.description,/Wukong.*2 hits/)
  hidden.add(add(47,50))
  assert.equal(plan().description,p.description)
  hidden.add(a)
  assert.equal(plan().hint,'No slash target')
  assert.equal(plan().contacts.size,0)
  for(const flag of ['cancel','castError']){
    g.input[flag]=true
    assert.ok(!plan())
    g.input[flag]=false
  }
  u.stun=1
  assert.ok(!plan())
  u.stun=0
  u.cd[1]=1
  assert.ok(!plan())
  u.cd[1]=0
  u.mana=0
  assert.ok(!plan())
})

function leapScene(tick){
  const s=scene(3),{g,a,step}=s
  const b=g.makeHero(hero(123),1,1)
  Object.assign(b,{x:48,y:51,hp:6000,max:6000,ranks:[1,1,1],nextShop:100,revealed:10})
  Object.assign(a,{hp:6000,max:6000})
  g.units.push(b)
  g.heroes.push(b)
  assert.ok(g.cast(b,2,{x:-1,y:0,distance:1}))
  step(tick)
  return {...s,b}
}

test('each Blade Tempest cut checks isolation, takeoff and late landings against live damage',()=>{
  for(const armor of [false,true])for(const lead of [false,true])for(const tick of [2,3,11,12,17,25,26,30,31,32,39]){
    const {g,u,a,b,step,plan}=leapScene(tick)
    g.settings.leadAim=lead
    u.indomitable=5
    if(armor)u.armorUntil=5
    const before=[u.x,u.y,b.x,b.y,b.hp,b.halberd.start,b.halberd.to,g.seed]
    const view=plan(),hit=view.contacts.get(b)
    assert.deepEqual([u.x,u.y,b.x,b.y,b.hp,b.halberd.start,b.halberd.to,g.seed],before)
    assert.ok(!view.stop)
    if(tick===17)assert.deepEqual(view.dodges,[b])
    if(tick>=26){
      assert.equal(hit.landing,b.halberd.to)
      assert.match(view.description,/Lu Bu · Landing/)
      assert.ok(view.trails.some(p=>p.target===b&&p.p===b.halberd.to&&p.inside))
    }
    const hits=[]
    assert.ok(g.cast(u,1,east))
    for(let i=1;i<=21;i++){
      const taken=b.taken
      step()
      if(b.taken>taken)hits.push(tick+i)
    }
    assert.deepEqual(hit?.hits.map(h=>Math.round(h.at*30))??[],hits)
    for(const e of [a,b])assert.ok(Math.abs(e.taken-(view.contacts.get(e)?.hpLoss??0))<1e-6)
  }
})

test('the launch tick stops movement after the step and cancels only unspent cuts',()=>{
  for(const tick of [27,28,29,30,35,38,39,42,44]){
    const {g,u,a,b,step,plan,hidden}=leapScene(tick)
    hidden.add(b)
    const unseen=plan()
    assert.ok(!unseen.stop&&!unseen.contacts.has(b))
    assert.doesNotMatch(unseen.description,/Lu Bu/)
    hidden.clear()
    const view=plan()
    assert.equal(view.stop.target,b)
    assert.equal(view.stop.at,1.5)
    assert.ok(view.cuts.every(frames=>frames.every(f=>f.at<1.5)))
    assert.equal(view.contacts.get(a)?.count??0,tick<30?2:tick<39?1:0)
    if(tick>27)assert.match(view.description,/Lu Bu interrupts dash/)
    assert.ok(g.cast(u,1,east))
    step(20)
    assert.ok(Math.abs(u.x-view.stop.point.x)<1e-8)
    assert.equal(b.taken,0)
    assert.ok(Math.abs(a.taken-(view.contacts.get(a)?.hpLoss??0))<1e-6)
  }
})

test('a queued Blade Tempest drops both cuts when knocked up before release',()=>{
  const {u,plan}=leapScene(40)
  u.shotReady=1.6
  const view=plan()
  assert.ok(view.stop.before)
  assert.equal(view.stop.point.x,u.x)
  assert.equal(view.contacts.size,0)
  assert.equal(view.hint,'Lu Bu interrupts dash')
})

test('Practice Guard prevents damage but only a control block preserves the second cut',()=>{
  for(const mode of ['guard','shroud','indomitable','invulnerable']){
    const {g,u,a,b,step,plan}=leapScene(32)
    if(mode==='guard')g.practice.guard.add(u)
    else u[mode]=2
    const view=plan(),stopped=mode==='guard'
    assert.equal(!!view.stop,stopped)
    assert.equal(view.contacts.get(a).count,stopped?1:2)
    assert.equal(view.contacts.has(b),!stopped)
    assert.ok(g.cast(u,1,east))
    step(20)
    assert.equal(u.stun>g.time,stopped)
    assert.equal(u.taken,0)
    assert.ok(Math.abs(a.taken-view.contacts.get(a).hpLoss)<1e-6)
  }
})

function steer(x,y,wait=12){
  const setup=scene(),{g,u,a}=setup
  g.time=20
  g.settings.dashAim='target'
  Object.assign(u,{x:46,y:44,ranks:[1,1,1],level:4,silence:g.time+wait/30})
  Object.assign(a,{x:46+x,y:44+y,hp:10000,max:10000,revealed:50})
  g.input.move={x:0,y:1}
  return setup
}

test('Blade Tempest drags, taps and tower paths share the last walk before the queued cast',()=>{
  for(const lead of [false,true])for(const tap of [false,true])for(const y of [2.4,-1.7]){
    const {g,u,a,plan,hidden,step}=steer(y>0?5:3,y)
    g.settings.leadAim=lead
    const raw=tap?null:east
    const before=[u.x,u.y,u.armorUntil,a.hp,g.seed]
    const held=plan(raw),hit=held.contacts.get(a)
    if(!tap)assert.equal(hit?.count??0,y>0?2:0)
    assert.ok(held.dash.from.y>45.25)
    assert.deepEqual(skillPath(g).end,held.dash.to)
    assert.deepEqual([u.x,u.y,u.armorUntil,a.hp,g.seed],before)
    assert.ok(requestSkill(g,1,raw))
    g.input.preview=g.input.shape=g.input.dashPath=null
    step(6)
    const queued=tempestAim(g,hidden)
    assert.deepEqual(skillPath(g).end,queued.dash.to)
    assert.deepEqual(queued.dash.to,held.dash.to)
    step(6)
    assert.deepEqual(u.tempestDash.from,held.dash.from)
    assert.deepEqual(u.tempestDash.to,held.dash.to)
    const times=[]
    for(let i=13;i<35;i++){
      const hp=a.hp
      step()
      if(hp!==a.hp)times.push(i)
    }
    assert.deepEqual(times,hit?.hits.map(h=>Math.round((h.at-20)*30))??[])
    assert.ok(Math.abs(a.max-a.hp-(hit?.hpLoss??0))<1e-6)
  }
})

test('only a held step after recovery can reach the last scan of the launch box',()=>{
  for(const x of [6.1,6.58])for(const flick of [false,true]){
    const {g,a,u,plan,step}=steer(x,x===6.1?1.58:0,0)
    if(x>6.5)g.input.move=east
    if(flick){
      g.input.flick=g.input.move
      g.input.move={x:0,y:0}
    }
    const view=plan(),launch=view.contacts.get(a)?.launch
    assert.equal(launch,flick?undefined:advanceTime(g.time,20/30))
    assert.ok(g.cast(u,1,east))
    if(flick){g.input.move=g.input.flick;delete g.input.flick}
    step(1)
    if(flick)g.input.move={x:0,y:0}
    step(18)
    assert.equal(a.hp,a.max)
    step(1)
    assert.equal(a.hp<a.max,!flick)
  }
})

test('silence can outlast an empowered strike, an armor change or a movement flick',()=>{
  for(const mode of ['strike','summon','expired','flick','stun']){
    const {g,u,a,plan,step}=steer(5,0)
    if(mode==='strike'){
      u.empowered=25
      g.attack(u,a)
      assert.ok(u.tempestDash)
    }
    if(mode==='summon'){
      u.summoning=20.2
      g.later(u,.2,()=>{u.armorUntil=28.2;u.summoning=0})
    }
    if(mode==='expired')u.armorUntil=20.2
    if(mode==='flick'){g.input.flick=g.input.move;g.input.move={x:0,y:0}}
    if(mode==='stun')u.stun=20.3
    const held=plan()
    assert.ok(requestSkill(g,1,east))
    if(mode==='flick'){g.input.move=g.input.flick;delete g.input.flick}
    step(1)
    if(mode==='flick')g.input.move={x:0,y:0}
    step(11)
    assert.ok(u.tempestDash.cast)
    assert.ok(Math.abs(u.tempestDash.from.y-held.dash.from.y)<1e-7,mode+' '+u.tempestDash.from.y+' vs '+held.dash.from.y)
    assert.equal(held.armored,mode==='summon')
  }
})

function crossing(id,enter=false,wait=0){
  const s=scene(3,id),{g,u,a}=s
  Object.assign(u,{nextShop:100,ranks:[1,1,1],silence:wait/30})
  Object.assign(a,{y:enter?54:50,hp:6000,max:6000,ranks:[1,1,1]})
  const v={x:0,y:enter?-1:1}
  if(id===537||id===193)assert.ok(g.cast(a,id===193?1:0,v))
  else{
    a[id===166?'charge':'empowered']=4
    g.attack(a,g.add(0,'minion',{x:a.x,y:a.y+5.5*v.y},5000,1,1))
    assert.ok(a.staffDash||a.chargeDash)
  }
  return s
}

test('a dash into or out of the slash changes both hits and nearby isolation, even with Lead off',()=>{
  for(const id of [167,166,537])for(const enter of [true,false]){
    const {g,u,a,plan,step,hidden,add}=crossing(id,enter)
    g.settings.leadAim=false
    const soldier=add(47,50)
    const snapshot=()=>[g.time,g.seed,u.mana,u.cd[1],a.x,a.y,a.hp,a.shield,soldier.hp]
    const before=snapshot()
    hidden.add(a)
    const unseen=plan()
    assert.ok(!unseen.contacts.has(a)&&!unseen.misses.length)
    hidden.clear()
    const held=plan(),hit=held.contacts.get(a)
    assert.deepEqual(snapshot(),before)
    if(enter){
      assert.equal(hit.count,2)
      assert.ok(hit.position)
      assert.match(held.description,/Dash path/)
    }else{
      assert.ok(!hit)
      assert.equal(held.misses[0].target,a)
      assert.match(held.description,/dashes clear/)
    }
    assert.ok(requestSkill(g,1,east))
    step(25)
    assert.ok(Math.abs((hit?.hpLoss||0)-a.taken)<1e-6)
    assert.ok(Math.abs(held.contacts.get(soldier).hpLoss-(3000-soldier.hp))<1e-6)
  }
})

test('a smart Tempest tap turns only a missed bearing into a verified dash contact through release',()=>{
  for(const id of [167,166,537])for(const wait of [0,3]){
    const {g,u,a,step,plan}=crossing(id,false,wait)
    assert.ok(!plan().contacts.has(a))
    const held=plan(null),hit=held.contacts.get(a)
    assert.ok(hit?.launch&&held.dash.to.y>50)
    g.input.preview=null
    assert.ok(requestSkill(g,1))
    if(wait){
      const queued=tempestAim(g,new Set())
      assert.deepEqual(queued.dash.to,held.dash.to)
      assert.equal(queued.contacts.get(a).launch,hit.launch)
      step(wait)
    }
    assert.deepEqual(u.tempestDash.to,held.dash.to)
    step(15)
    assert.ok(a.launchedUntil>g.time)
    assert.equal(g.time,hit.launch)
    assert.ok(Math.abs(a.taken-hit.hpLoss)<1e-6)
  }
})

test('an earlier enemy Tempest interrupts the launch on a tie without cancelling the opening slash',()=>{
  const {g,u,a,hidden,step,plan}=crossing(193,true)
  hidden.add(a)
  assert.ok(!plan().stop)
  hidden.clear()
  u.indomitable=1
  assert.ok(!plan().stop)
  u.indomitable=0
  const view=plan(),hit=view.contacts.get(a)
  assert.equal(view.stop.at,.5)
  assert.equal(view.stop.target,a)
  assert.equal(hit.count,1)
  assert.ok(!hit.launch)
  assert.ok(requestSkill(g,1,east))
  step(15)
  assert.ok(u.launchedUntil>g.time)
  step(10)
  assert.ok(Math.abs(a.taken-hit.hpLoss)<1e-6)
})
