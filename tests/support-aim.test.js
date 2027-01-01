import {lateFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {requestSkill} from '../web/skill-buffer.js'
import {supportAim} from '../web/support-aim.js'
import {blastGuide,blastPreview} from '../web/blast-aim.js'
import {lubanActions} from '../web/assets/luban-actions.js'
import {airBomb,airSupport,blowfish,supportPosition} from '../web/projectiles.js'
import {tickRate} from '../web/match-clock.js'
import {skillDetails} from '../web/skill-details.js'
import {statusList} from '../web/status-list.js'
import {rideNimbus} from '../web/wukong.js'

const east={x:1,y:0}
const hero=id=>heroes.find(h=>h.id===id)
function practice(formation='solo'){
  const g=new Match(hero(112),{autoAttack:false,target:'weak'},null,heroes,null,'Standard',null,hero(166))
  g.bot=g.defend=()=>{}
  placeTargets(g,formation)
  const [u,v]=g.heroes,i=g.input
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  const hold=aim=>{
    const result=g.resolveCast(u,2,aim)
    Object.assign(i,{preview:result.v,shape:airSupport,castTarget:result.target,autoAim:!aim})
  }
  const view=(hidden=new Set(g.units.filter(e=>g.concealed(e,u.team))))=>supportAim(g,hidden)
  const release=aim=>{
    i.preview=i.castTarget=null
    assert.ok(requestSkill(g,2,aim))
  }
  return {g,u,v,i,step,hold,view,release}
}

test('Triangle coverage follows the real random draw pool without choosing a bomb or changing the cast',()=>{
  const {g,u,step,hold,view,release}=practice('triangle')
  const sample=g.sample.bind(g),draws=[]
  g.sample=values=>{
    if(values[0]?.hero)draws.push([...values])
    return sample(values)
  }
  const state=()=>[g.seed,g.time,u.mana,u.x,u.y,g.airships.length,g.bombs.length,draws.length]
  hold()
  const before=state(),opening=view()
  assert.equal(opening.description,'Scan 1/19 · 1 eligible · Arthur')
  assert.deepEqual(state(),before)
  hold({x:-1,y:1})
  assert.equal(view().pool.length,0)
  hold()
  release()
  const ship=g.airships[0]
  let previous
  for(const tick of [1,23,45]){
    const snapshot=[ship.x,ship.y,ship.next,g.seed,draws.length]
    const shown=view()
    assert.deepEqual([ship.x,ship.y,ship.next,g.seed,draws.length],snapshot)
    if(tick===1)assert.equal(shown.description,opening.description)
    else{
      assert.ok(!shown.pool.includes(previous))
      assert.equal(shown.pool.length,2)
    }
    assert.equal(shown.at,tick/tickRate)
    step(tick-Math.round(g.time*tickRate))
    assert.deepEqual(shown.center,{x:ship.x,y:ship.y})
    assert.equal(draws.length,snapshot[4]+1)
    assert.deepEqual(draws.at(-1),shown.pool)
    previous=shown.pool.find(e=>e.x===g.bombs[0].center.x&&e.y===g.bombs[0].center.y)
    assert.ok(previous)
  }
})

test('Only visible candidates appear in the count, names and paths, including at the exact scan edge',()=>{
  const {g,u,v,hold,view}=practice()
  hold(east)
  const {center,radius}=view()
  Object.assign(v,{x:center.x,y:center.y+radius})
  const soldier=g.add(1,'minion',center,100,1,1)
  const monster=g.add(2,'monster',center,100,1,1)
  g.add(1,'tower',center,100,1,1)
  g.add(1,'base',center,100,1,1)
  g.add(u.team,'minion',center,100,1,1)
  const hidden=new Set([v,monster])
  assert.deepEqual(view(hidden).pool,[soldier])
  assert.equal(view(hidden).description,'Scan 1/19 · 1 eligible')
  assert.deepEqual(view(hidden).trails,[])
  assert.deepEqual(view(new Set()).pool,[v,soldier,monster])
  v.y+=.001
  soldier.untargetableUntil=1
  monster.buff=monster.returning=true
  assert.deepEqual(view(new Set()).pool,[])
})

test('A queued heading starts from the last walk before release and scans one tick later',()=>{
  for(const aim of [null,east]){
    const {g,u,i,step,hold,view,release}=practice()
    i.move={x:0,y:-1}
    u.silence=6/tickRate
    hold(aim)
    const held=view()
    release(aim)
    const queued=view()
    assert.deepEqual(queued.route,held.route)
    assert.deepEqual(queued.center,held.center)
    assert.equal(queued.at,7/tickRate)
    step(6)
    assert.equal(g.bombs.length,0)
    step(1)
    const [ship]=g.airships
    assert.equal(view().route,undefined)
    assert.ok(Math.hypot(queued.center.x-ship.x,queued.center.y-ship.y)<1e-8)
    assert.deepEqual(queued.route.origin,ship.start)
    assert.ok(Math.hypot(queued.route.dir.x-ship.dx,queued.route.dir.y-ship.dy)<1e-8)
  }
})

test('steering can switch the closest target while a swipe, lock or portrait keeps its intent',()=>{
  const {offset,speed,duration}=lubanActions.air
  const reach=(offset+speed*duration/1000)/1000
  for(const mode of ['tap','empty','swipe','portrait','lock']){
    const {g,u,v,i,view,step}=practice('pair')
    g.settings.target='near'
    Object.assign(u,{x:46,y:50,face:east,silence:14/tickRate})
    Object.assign(v,{x:mode==='empty'?70:50,y:51,revealed:30})
    Object.assign(g.heroes[2],{x:mode==='empty'?70:42,y:48,revealed:30})
    i.move={x:0,y:-1}
    const aim=mode==='swipe'?east:null,portrait=mode==='portrait'?v:null
    if(mode==='lock')assert.ok(g.lockHero(v))
    const result=g.resolveCast(u,2,aim,portrait)
    if(mode==='tap')assert.equal(result.target,v)
    Object.assign(i,{preview:result.v,shape:airSupport,castTarget:result.target,autoAim:!aim&&!portrait})
    const held=view()
    i.preview=i.castTarget=null
    assert.ok(requestSkill(g,2,aim,portrait))
    const queued=view()
    assert.deepEqual(queued.route,held.route,mode)
    const {origin,dir}=queued.route
    if(mode==='tap')assert.ok(dir.x<0)
    if(mode==='swipe')assert.deepEqual(dir,east)
    if(mode==='empty')assert.deepEqual(dir,i.move)
    if(portrait||mode==='lock')assert.ok(dir.x>0&&dir.y>0)
    step(14)
    const [ship]=g.airships
    assert.deepEqual(origin,ship.start,mode)
    const end=supportPosition(ship,ship.until)
    assert.ok(Math.hypot(origin.x+reach*dir.x-end.x,origin.y+reach*dir.y-end.y)<1e-8,mode)
    step(1)
    assert.ok(Math.hypot(held.center.x-ship.x,held.center.y-ship.y)<1e-8,mode)
  }
})

test('Lead ranks approaching and retreating enemies at release before choosing a route',()=>{
  const {g,u,v,i,view,hold,step,release}=practice('pair')
  const b=g.heroes[2]
  g.settings.target='near'
  g.practice.ai=true
  Object.assign(u,{x:46,y:50})
  Object.assign(v,{x:50,y:50.2,revealed:30})
  Object.assign(b,{x:42,y:49,revealed:30})
  g.bot=(e,dt)=>{if(e===v||e===b)g.walk(e,east,dt)}
  step(5)
  u.silence=g.time+6/tickRate
  i.move={x:Math.SQRT1_2,y:Math.SQRT1_2}
  hold()
  assert.ok(view().route.dir.x>0)
  g.settings.leadAim=true
  const before=[g.seed,v.x,b.x,u.x,u.mana]
  const {route}=view()
  assert.ok(route.dir.x<0)
  assert.ok(view(new Set([b])).route.dir.x>0)
  assert.deepEqual([g.seed,v.x,b.x,u.x,u.mana],before)
  release()
  assert.deepEqual(view().route,route)
  step(6)
  const [ship]=g.airships
  assert.ok(Math.hypot(route.dir.x-ship.dx,route.dir.y-ship.dy)<1e-8)
})

// Mark a neighboring minion so the hero can take splash and remain
// eligible for the next search. Only the selected unit spends its mark.
function splashTarget(g,v){
  const m=g.add(1,'minion',v,2500,0,0)
  Object.assign(m,{speed:0,lane:v.lane})
  const pick=g.sample.bind(g)
  g.sample=list=>list.includes(m)?m:pick(list)
}

test('The next scan accounts for earlier lethal bombs and still sees a hero on an impact tie',()=>{
  for(const scenario of ['ko','tie','shroud','guard']){
    const {g,u,v,step,view,release}=practice()
    Object.assign(v,{x:u.x+4,y:u.y,hp:20})
    if(scenario==='shroud')v.shroud=2
    if(scenario==='guard')g.practice.guard.add(v)
    splashTarget(g,v)
    release(east)
    step(1)
    const [bomb]=g.bombs
    if(scenario==='tie')bomb.at=23/tickRate
    const before=[v.shroud,v.hp,g.seed,bomb.at]
    const forecast=view()
    assert.equal(forecast.pool.includes(v),scenario!=='ko',scenario)
    assert.deepEqual([v.shroud,v.hp,g.seed,bomb.at],before)
    step(22)
    assert.equal(g.bombs.some(b=>b.kind==='air'&&b.at>1),scenario!=='ko',scenario)
  }
})

test('The next scan excludes a completed Recall through physical immunity but not an absorb shield',()=>{
  for(const immune of [true,false]){
    const {g,u,v,step,view,release}=practice()
    Object.assign(v,{x:u.x+4,y:u.y,recall:22/tickRate,immune:immune?1:0,shield:800,shieldUntil:2})
    splashTarget(g,v)
    release(east)
    step(1)
    assert.ok(g.bombs[0].at<v.recall)
    assert.equal(view().pool.includes(v),!immune)
    assert.equal(v.recall,22/tickRate)
    step(22)
    assert.equal(g.bombs.some(b=>b.kind==='air'&&b.at>1),!immune)
  }
})

test('Lead uses an observed crossing only until the next scan and forgets it in fog',()=>{
  const {g,u,v,step,view,release}=practice()
  Object.assign(v,{x:u.x+3,y:u.y-6,revealed:5})
  g.practice.ai=true
  g.bot=(e,dt)=>{if(e===v)g.walk(e,{x:0,y:1},dt)}
  release(east)
  step(4)
  assert.ok(!view().pool.includes(v))
  g.settings.leadAim=true
  const guide=view()
  assert.deepEqual(guide.pool,[v])
  assert.equal(guide.trails[0].inside,true)
  const fog=view(new Set([v]))
  assert.equal(fog.pool.length,0)
  assert.deepEqual(fog.trails,[])
  assert.doesNotMatch(fog.description,/Arthur/)
  step(26)
  const p=guide.trails[0].p
  assert.ok(g.bombs.some(b=>Math.hypot(b.center.x-p.x,b.center.y-p.y)<1e-6))
})

test('A committed slow can keep a runner inside scan two without changing the real walk',()=>{
  for(const [name,patch,inside] of [
    ['hit',{},true],['guard',{},true],['shield',{shield:800,shieldUntil:3},true],
    ['physical',{immune:2},true],['shroud',{shroud:2},false],['invulnerable',{invulnerable:2},false],
    ['indomitable',{indomitable:2},false],['sprint',{sprintUntil:2},false],
    ['overlap',{grenadeSlow:26/tickRate,grenadeRate:.45},true],
    ['expiry',{grenadeSlow:24/tickRate,grenadeRate:.45,indomitable:2},true]
  ]){
    const {g,u,v,step,view,release}=practice()
    Object.assign(v,{x:u.x+2.65,y:u.y-(name==='sprint'?4.37:4.5),revealed:5},patch)
    splashTarget(g,v)
    if(name==='guard')g.practice.guard.add(v)
    g.settings.leadAim=g.practice.ai=true
    g.bot=(e,dt)=>{if(e===v&&g.time>.6)g.walk(e,{x:0,y:-1},dt)}
    release(east)
    step(21)
    const state=()=>[v.x,v.y,v.hp,v.shroud,v.shield,v.lastFight,v.bombSlow,v.bombRate,v.grenadeSlow,g.seed]
    const before=state(),shown=view(),path=shown.trails.find(p=>p.target===v)
    assert.equal(shown.pool.includes(v),inside,name)
    assert.ok(path,name)
    assert.equal(path.inside,inside,name)
    assert.deepEqual(state(),before,name)
    assert.deepEqual(view(new Set([v])).trails,[])
    step(1)
    assert.ok(Math.hypot(path.p.x-v.x,path.p.y-v.y)<1e-7,name)
    step(1)
    assert.equal(g.bombs.some(b=>b.kind==='air'),inside,name)
  }
})

test('Cancel, another skill, a stale reservation, replay and the final vision-only half second clear the scan',()=>{
  const {g,u,i,step,hold,view,release}=practice()
  hold()
  for(const [obj,key,value] of [[i,'cancel',true],[i,'shape',{}],[g,'replay',true],[u,'mana',0],[g,'botPlayer',true]]){
    const old=obj[key]
    obj[key]=value
    assert.equal(view(),undefined)
    obj[key]=old
  }
  u.silence=3/tickRate
  release(east)
  i.bufferedSkill.life--
  assert.equal(view(),undefined)
  i.bufferedSkill.life++
  step(3+404)
  assert.match(view().hint,/Scan 19\/19/)
  step(1)
  assert.equal(view(),undefined)
  assert.equal(g.airships.length,1)
})

const bombTicks=Math.ceil(lubanActions.air.delay*tickRate/1000)
function marked(patch={},splash=false){
  const scene=practice()
  const {g,u,v,step,release}=scene
  const guide=(hidden=new Set())=>blastGuide(g,hidden,blastPreview(g))
  Object.assign(v,{x:u.x+4,y:u.y},patch)
  if(splash)splashTarget(g,v)
  release(east)
  assert.equal(guide(),undefined)
  step(1)
  return {...scene,guide,bomb:g.bombs[0]}
}

test('each Air Support rank retains its own slow through upgrade, mark and impact',()=>{
  for(const [rank,rate,power] of [[1,.25,520],[2,.375,780],[3,.5,1040]]){
    const {g,u,v,step,release}=practice()
    Object.assign(v,{x:u.x+4,y:u.y,boots:1422})
    u.ranks[2]=rank
    const label=rate*100+'% slow'
    assert.deepEqual(skillDetails(u,2,0),[power+' per bomb',label+' for 1s'])
    release(east)
    u.ranks[2]=rank%3+1
    step(1)
    const info=statusList(g).find(s=>s.key==='airSupport')
    assert.ok(info.detail.includes('slow enemies by '+rate*100+'% for 1s'))
    const hit=blastGuide(g,new Set()).contacts.get(v)
    assert.equal(hit.slow,rate)
    assert.ok(hit.label.endsWith(label))
    assert.ok(!v.bombSlow)
    step(bombTicks)
    assert.equal(v.hp,hit.remaining)
    assert.equal(v.bombRate,rate)
    assert.ok(Math.abs(v.bombSlow-g.time-.75)<1e-8)
  }
})

test('A marked shell keeps its site, rank and damage until impact without steering the next scan',()=>{
  const {g,u,v,step,view,guide,bomb}=marked()
  const {air}=lubanActions
  assert.equal(bomb.release,1/tickRate+air.release/1000)
  assert.equal(bomb.at,1/tickRate+air.delay/1000)
  const hp=v.hp,center={...bomb.center},first=guide()
  assert.equal(first.plan.spec,airBomb)
  assert.equal(first.plan.slot,2)
  assert.equal(first.hint,undefined)
  assert.equal(first.description,'Bomb in 0.7s · Arthur · −520 HP · 25% slow')
  assert.equal(first.contacts.get(v).label,'Bomb · −520 HP · 25% slow')
  assert.equal(first.contacts.get(v).remaining,hp-520)
  u.ranks[2]++
  u.bonus={attack:100}
  u.x++
  v.y+=air.blast/1000
  for(let tick=0;tick<bombTicks;tick++){
    const state=[g.seed,u.mana,v.hp,v.bombSlow,g.bombs.length,g.airships[0].next]
    const {plan,contacts}=guide()
    assert.deepEqual(plan.center,center)
    assert.equal(plan.at,(1+bombTicks)/tickRate)
    assert.equal(contacts.get(v).remaining,hp-520)
    assert.equal(contacts.get(v).slow,.25)
    assert.match(view().hint,/Scan 2\/19/)
    assert.deepEqual([g.seed,u.mana,v.hp,v.bombSlow,g.bombs.length,g.airships[0].next],state)
    step(1)
  }
  assert.equal(guide(),undefined)
  assert.equal(v.hp,hp-520)
  assert.equal(v.bombRate,.25)
  assert.equal(v.revealed>0,false)
})

test('Air Support distinguishes damage protection, control immunity, spell blocks and KOs',()=>{
  for(const [patch,label,rate] of [
    [{immune:2},'No damage',.25],[{indomitable:2},'−520 HP',0],
    [{shroud:2},'Shroud',0],[{invulnerable:2},'Immune',0],
    [{shield:700,shieldUntil:2},'Shielded',.25],[{shield:150,shieldUntil:2},'−370 HP',.25],
    [{shield:700,shieldUntil:(1+bombTicks)/tickRate},'−520 HP',.25],
    [{hp:200},'KO',0],[{},'Guarded',.25]
  ]){
    const {g,v,step,guide}=marked(patch)
    if(label==='Guarded')g.practice.guard.add(v)
    const hit=guide().contacts.get(v)
    assert.equal(hit.label,'Bomb · '+label+(rate?' · 25% slow':''))
    assert.equal(hit.slow,rate)
    for(const key in patch)assert.equal(v[key],patch[key])
    step(bombTicks)
    assert.equal(v.hp,hit.remaining,label)
    assert.equal(v.bombRate||0,rate,label)
  }
})

test('An escaping runner can miss a nearby bomb and remain eligible for the next scan',()=>{
  const {g,v,step,guide,view}=marked({},true)
  g.practice.ai=true
  g.bot=(e,dt)=>{if(e===v)g.walk(e,{x:0,y:-1},dt)}
  g.settings.leadAim=true
  const hp=v.hp
  step(4)
  assert.ok(!guide().contacts.has(v))
  assert.equal(guide().trails[0].inside,false)
  assert.ok(view().pool.includes(v))
  g.settings.leadAim=false
  assert.ok(guide().contacts.has(v))
  g.settings.leadAim=true
  const hidden=guide(new Set([v]))
  assert.ok(!hidden.contacts.has(v))
  assert.deepEqual(hidden.trails,[])
  assert.doesNotMatch(hidden.description,/Arthur/)
  step(bombTicks-4)
  assert.equal(v.hp,hp)
  assert.equal(v.bombSlow>g.time,false)
})

test('A shell can catch a new arrival and only bills each visible soldier once',()=>{
  const {g,u,v,step,guide,bomb}=marked()
  v.y+=airBomb.radius+.001
  const add=hp=>Object.assign(g.add(1,'minion',bomb.center,2000,1,1),{
    speed:0,hp,lane:u.lane,baseDefense:{armor:340,resist:0}
  })
  const low=add(50),high=add(1700)
  const shown=guide(),hit=shown.contacts.get(high)
  assert.ok(!shown.contacts.has(v))
  assert.equal(shown.contacts.get(low).label,'Bomb · KO')
  assert.match(shown.description,/2 minions · 1 KO/)
  assert.ok(!guide(new Set([low])).contacts.has(low))
  assert.equal(low.hp,50)
  assert.equal(high.hp,1700)
  step(bombTicks-1)
  v.y=bomb.center.y
  const last=guide()
  assert.equal(last.contacts.get(high).remaining,hit.remaining)
  assert.equal(last.contacts.get(v).slow,.25)
  step(1)
  assert.equal(low.hp,0)
  assert.equal(high.hp,hit.remaining)
  assert.equal(v.hp,last.contacts.get(v).remaining)
})

test('A held skill and a queued grenade take priority over the passive shell forecast',()=>{
  const {g,i,u,guide}=marked()
  i.preview=east
  i.shape=airSupport
  assert.equal(guide(),undefined)
  i.shape=blowfish
  assert.equal(guide().plan.spec,blowfish)
  i.preview=null
  assert.equal(guide().plan.spec,airBomb)
  i.cancel=true
  assert.equal(guide(),undefined)
  i.cancel=false
  u.silence=.2
  assert.ok(requestSkill(g,0))
  assert.ok(i.bufferedSkill)
  assert.equal(guide().plan.spec,blowfish)
})

test('A shell at a monster spawn shows damage and respects the Tyrant’s control immunity',()=>{
  for(const boss of [false,true]){
    const {g,u,v,step,release}=practice()
    const m=boss?g.bosses.find(b=>b.buff==='tyrant'):g.camps.find(c=>c.buff==='azure')
    Object.assign(u,m.spawn)
    Object.assign(v,m.spawn)
    m.hp=m.max
    release(east)
    step(1)
    const shown=blastGuide(g,new Set()),hit=shown.contacts.get(m)
    const name=boss?'Tyrant':'Azure Golem'
    assert.ok(shown.description.includes(name+' · −'+(boss?385:520)+' HP'))
    assert.ok(!blastGuide(g,new Set([m])).description.includes(name))
    assert.equal(hit.slow,boss?0:.25)
    step(bombTicks)
    assert.equal(m.hp,hit.remaining)
    assert.equal(m.bombRate||0,hit.slow)
  }
})

if(process.env.SUPPORT_SWEEP)test('Final Air Support forecasts match damage and slow application across moving formations',()=>{
  let hits=0,misses=0
  for(const motion of ['still','strafe','advance'])for(const formation of ['solo','triangle','pair','line','arc']){
    for(const rank of [1,2,3])for(const offset of [0,7,15,29]){
      const {g,u,step,release}=practice()
      g.settings.leadAim=true
      placeTargets(g,formation,motion)
      u.ranks[2]=rank
      step(offset)
      release()
      for(let frame=0;frame<airSupport.duration*tickRate;frame++){
        const bomb=g.bombs[0]
        if(!bomb||bomb.at>g.time+1/tickRate+1e-8){step(1);continue}
        const hidden=new Set(g.units.filter(e=>g.concealed(e,u.team)))
        const {contacts}=blastGuide(g,hidden)
        const checks=g.heroes.filter(e=>e.team!==u.team&&e.hp&&!hidden.has(e))
          .map(e=>({e,hit:contacts.get(e),hp:e.hp,slow:e.bombSlow}))
        step(1)
        for(const {e,hit,hp,slow} of checks){
          const context=[rank,formation,motion,offset,g.time,e.hero.name].join(' ')
          assert.equal(e.hp,hit?.remaining??hp,context)
          assert.equal(e.bombSlow>g.time&&e.bombSlow!==slow,!!hit?.slow,context)
          if(hit?.slow)assert.equal(e.bombRate,hit.slow,context)
          if(hit)hits++
          else misses++
        }
      }
    }
  }
  assert.ok(hits&&misses)
})

function startFlight(g,v){
  v.hero=hero(167)
  v.recall=g.time+5
  lateFlight(v,g.time,10)
}

test('a visible Nimbus can cross into scan two from outside ordinary walking reach',()=>{
  for(const lead of [true,false]){
    const {g,u,v,step,view,release}=practice()
    g.settings.leadAim=lead
    release(east)
    v.x=80
    step(12)
    const {center}=view()
    const d=32*10/tickRate,r=Math.hypot(center.x-v.spawn.x,center.y-v.spawn.y)
    Object.assign(v,{x:center.x+(center.x-v.spawn.x)*d/r,y:center.y+(center.y-v.spawn.y)*d/r,revealed:4})
    startFlight(g,v)
    const state=()=>[v.x,v.y,v.nimbus.safe.x,v.nimbus.safe.y,v.hp,v.recall,g.seed]
    const before=state(),scan=view()
    assert.deepEqual(scan.pool,[v])
    assert.equal(scan.trails.length,lead?1:0)
    assert.deepEqual(view(new Set([v])).pool,[])
    assert.deepEqual(state(),before)
    step(11)
    const [bomb]=g.bombs
    assert.ok(Math.hypot(bomb.center.x-center.x,bomb.center.y-center.y)<1e-6)
    if(lead)assert.deepEqual(scan.trails[0].p,bomb.center)
  }
})

test('the marked shell stays put when Nimbus leaves the blast and the next scan',()=>{
  for(const lead of [false,true]){
    const {g,v,step,view,guide,bomb}=marked()
    g.settings.leadAim=lead
    startFlight(g,v)
    const hp=v.hp,forecast=guide()
    assert.deepEqual(forecast.plan.center,bomb.center)
    assert.equal(forecast.contacts.has(v),false)
    assert.equal(forecast.trails.length,lead?1:0)
    assert.ok(!view().pool.includes(v))
    step(29)
    assert.equal(v.hp,hp)
    assert.ok(v.nimbus)
    assert.equal(g.bombs.length,0)
  }
})

test('a shell can stop the cloud before scan two unless the rider blocks it',()=>{
  for(const effect of ['damage','shield','shroud','immunity']){
    const {g,v,step,view,guide}=marked({x:54.25},true)
    v.hero=hero(167)
    v.recall=5
    if(effect==='shield')Object.assign(v,{shield:900,shieldUntil:2})
    if(effect==='shroud')v.shroud=2
    if(effect==='immunity')v.immune=2
    // One more tick of flight takes the rider over the search boundary.
    v.spawn={x:v.x+40,y:v.y}
    v.x+=.5
    lateFlight(v,g.time+.65)
    const stop=effect==='damage'||effect==='shield'
    const state=()=>[v.shroud,v.shield,v.hp,v.recall,v.nimbus.safe.x,v.nimbus.safe.y,g.seed]
    const before=state(),hit=guide().contacts.get(v),scan=view()
    assert.ok(hit)
    assert.equal(scan.pool.includes(v),stop,effect)
    assert.deepEqual(state(),before)
    step(bombTicks)
    assert.equal(v.hp,hit.remaining)
    assert.equal(!!v.nimbus,!stop)
    step(22-bombTicks)
    assert.equal(g.bombs.length,stop?1:0,effect)
  }
})

test('grenade aim and the released warning catch a cloud entering the marked circle',()=>{
  for(const lead of [false,true]){
    const {g,u,v,i,step}=practice()
    g.settings.leadAim=lead
    Object.assign(v,{hero:hero(167),x:u.x+4,y:u.y+6,recall:5})
    assert.ok(rideNimbus(v,11/tickRate-.65))
    const aim={...east,distance:8}
    Object.assign(i,{preview:aim,shape:blowfish})
    const guide=()=>blastGuide(g,new Set(),blastPreview(g))
    const held=guide(),hit=held.contacts.get(v)
    assert.ok(hit)
    assert.equal(held.trails.length,lead?1:0)
    assert.ok(!blastGuide(g,new Set([v]),blastPreview(g)).contacts.has(v))
    i.preview=null
    assert.ok(requestSkill(g,0,aim))
    step(4)
    assert.equal(guide().contacts.get(v).remaining,hit.remaining)
    step(Math.round((held.plan.at-g.time)*tickRate))
    assert.equal(v.hp,hit.remaining)
    assert.ok(!v.nimbus&&v.revealed>g.time)
  }
})

test('the repeat interval is local to one flight and one target life, even in unlimited Practice',()=>{
  const {g,u,v,step,view,release}=practice()
  Object.assign(v,{x:u.x+4,y:u.y})
  release(east)
  step(1)
  const seed=g.seed
  assert.deepEqual(view().pool,[])
  assert.deepEqual(view().trails,[])
  assert.equal(g.seed,seed)
  v.life++
  assert.deepEqual(view().pool,[v])
  v.life--
  u.cd[2]=0
  step(6)
  release(east)
  assert.equal(g.airships.length,2)
  assert.deepEqual(view().pool,[v])
  step(1)
  assert.equal(g.bombs.length,2)
  assert.deepEqual(view().pool,[])
})

test('a final mark survives scouting expiry and keeps the impact warning without a new scan',()=>{
  const {g,u,v,step,view,release}=practice()
  Object.assign(v,{x:u.x,y:u.y-12})
  release(east)
  step(404)
  Object.assign(v,{x:view().center.x,y:view().center.y,revealed:20})
  assert.deepEqual(view().pool,[v])
  step(16)
  assert.equal(g.scouts.length,0)
  assert.equal(g.airships.length,0)
  assert.equal(view(),undefined)
  const preview=blastGuide(g,new Set())
  assert.equal(preview.plan.at,426/tickRate)
  const damage=preview.contacts.get(v)
  assert.ok(damage.remaining<v.hp)
  step(6)
  assert.equal(v.hp,damage.remaining)
  assert.equal(g.bombs.length,0)
})
