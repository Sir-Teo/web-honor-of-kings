import {statusList} from '../web/status-list.js'
import {lateFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {devaraActions} from '../web/assets/devara-actions.js'
import {requestSkill} from '../web/skill-buffer.js'
import {skillAtRank} from '../web/skill-details.js'
import {flashThreat} from '../web/flash-danger.js'
import {echoGuide} from '../web/echo-guide.js'
import {incomingHits,incomingFire,utilityThreats} from '../web/team-aid.js'
import {travel} from '../web/nav.js'

const east={x:1,y:0},west={x:-1,y:0}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
function scene(range=5){
  const g=new Match(heroes.find(h=>h.id===537),{autoAttack:false,arcana:{}})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  const {player:u,input}=g,e=g.heroes[5],hidden=new Set()
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],level:4,revealed:10})
  Object.assign(e,{x:50+range,y:50,hp:10000,max:10000,revealed:10})
  Object.assign(input,{preview:east,shape:shape(u.hero,2)})
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  const cast=()=>{
    input.preview=null
    assert.ok(requestSkill(g,2))
  }
  return {g,u,e,hidden,input,step,cast,guide:()=>echoGuide(g,hidden)}
}

test('the shield timer survives landing and expires after the last successful lightning hit',()=>{
  const {g,u,step,cast}=scene()
  const effect=key=>statusList(g).find(s=>s.key===key)
  cast()
  step(29)
  assert.equal(effect('rising').label[0],'1 bolt left')
  step(1)
  assert.equal(effect('rising').label[0],'Landing')
  step(15)
  assert.ok(!effect('rising'))
  assert.equal(effect('shieldUntil').end,3)
  assert.equal(effect('shieldUntil').label[1],Math.ceil(u.shield)+' shield')
  step(45)
  assert.ok(!effect('shieldUntil'))
  assert.ok(g.cast(u,0,east))
  assert.equal(effect('shieldUntil').name,'Devara · Thunderblaze')
})

test('the two inclusive Echo boundaries match live bolts and landing damage',()=>{
  const {search,radius,rise}=devaraActions.echo
  for(const range of [radius/1000,radius/1000+.01,search/1000,search/1000+.01]){
    const {g,u,e,step,guide,cast}=scene(range)
    const bolt=range<=search/1000,land=range<=radius/1000
    const plan=guide()
    assert.equal(plan.at,rise/1000)
    assert.equal(plan.bolts,5)
    assert.equal(plan.next===e,bolt)
    assert.equal(plan.targets.includes(e),land)
    const hits=[]
    g.hurt=(_,v,power)=>{if(v===e)hits.push([g.time,power])}
    cast()
    step(36)
    assert.equal(guide().bolts,0)
    assert.equal(guide().next,undefined)
    assert.equal(guide().hint,'Land in 0.3s · '+Number(land)+' in range')
    assert.equal(u.resolve||0,bolt?5:0)
    step(9)
    const expected=bolt?[1,8,15,23,30].map(tick=>[tick/30,100]):[]
    if(land)expected.push([plan.at,200])
    assert.deepEqual(hits,expected)
    assert.equal(guide(),undefined)
  }
})

test('Echo forecasts preserve hero priority, skip concealed units and never redirect a live bolt',()=>{
  const {g,u,e,hidden,step,guide,cast}=scene()
  const soldier=g.add(1,'minion',{x:51,y:50},2000,0,0)
  const other=g.heroes[6]
  Object.assign(other,{x:56,y:50,hp:5000,max:5000})
  hidden.add(other)
  assert.equal(guide().next,e)
  assert.deepEqual(guide().targets,[e,soldier])
  cast()
  step(1)
  assert.equal(guide().next,e)
  hidden.clear()
  assert.equal(guide().next,other)
  assert.equal(guide().next,other)
  assert.deepEqual([...u.thunderCast.struck],[e])
  step(8)
  assert.ok(other.hp<5000)
  assert.equal(guide().next,e)
  e.x=other.x=70
  assert.equal(guide().next,soldier)
  hidden.add(soldier)
  assert.ok(!guide().next&&!guide().targets.length)
})

test('an early bolt does not shorten a dash shield when the target leaves before the second bolt',()=>{
  const {g,u,e,step,guide,cast}=scene(7)
  assert.ok(g.cast(u,0,east))
  const end=u.shieldUntil,shield=u.shield
  const plan=guide()
  assert.equal(plan.at,1.7)
  close(plan.origin.x,53.52)
  cast()
  step(5)
  assert.equal(guide().at,plan.at)
  step(2)
  e.x=80
  close(u.shield,shield+160+.025*(u.bonus?.health||0))
  assert.equal(u.shieldUntil,end)
  step(67)
  close(u.shield,shield+160+.025*(u.bonus?.health||0))
  step(1)
  assert.equal(g.time,end)
  assert.equal(u.shield,0)
})

test('steering over a wall keeps lightning airborne and returns the blast to the last open tile',()=>{
  const {u,e,step,cast,guide,input}=scene()
  Object.assign(u,{x:46,y:41})
  Object.assign(e,{x:54.5,y:41})
  cast()
  step(18)
  input.move=east
  step(10)
  input.move={x:0,y:0}
  const plan=guide()
  assert.ok(dist(plan.origin,plan.center)>.5)
  assert.equal(plan.next,e)
  assert.equal(plan.targets.length,0)
  assert.match(plan.hint,/Return in/)
  step(2)
  const hp=e.hp
  assert.ok(hp<10000)
  step(15)
  assert.equal(e.hp,hp)
  close(dist(u,plan.center),0)
})

test('leading an entering or leaving runner uses the position before the landing tick',()=>{
  for(const [range,v,inside] of [[8.5,west,true],[6,east,false]]){
    const {g,u,e,step,cast,guide}=scene(range)
    Object.assign(u,{x:43,y:48})
    Object.assign(e,{x:43+range,y:48})
    g.settings.leadAim=true
    e.observed={x:e.x,y:e.y,dx:v.x,dy:0,speed:2,at:g.time,life:e.life}
    const plan=guide()
    assert.equal(plan.trails[0].inside,inside)
    g.settings.leadAim=false
    assert.equal(guide().targets.includes(e),!inside)
    assert.deepEqual(guide().trails,[])
    cast()
    for(let i=1;i<=44;i++){step(1);travel(e,v,2/30)}
    close(dist(plan.trails[0].p,e),0)
    const before=e.hp
    step(1)
    assert.equal(e.hp<before,inside)
  }
})

test('Echo leaves captions to a new aim, cancel, long lock or replay',()=>{
  const {g,u,input,guide,cast}=scene()
  input.cancel=true
  assert.equal(guide(),undefined)
  input.cancel=false
  u.silence=.6
  assert.equal(guide(),undefined)
  u.silence=0
  cast()
  assert.ok(guide())
  Object.assign(input,{preview:east,shape:shape(u.hero,1)})
  assert.equal(guide(),undefined)
  input.preview=null
  g.replay=true
  assert.equal(guide(),undefined)
})

test('rank details use the live magic and bonus HP formulas for all three effects',()=>{
  const {u}=scene()
  u.magic=200
  u.bonus={health:800}
  assert.deepEqual(skillAtRank(u,2,3,0).details,['245 per bolt','340 shield per hit','490 landing damage'])
})

test('visible Echo threats match each remaining impact in the aid window without consuming any',()=>{
  const {g,u,e,step,cast}=scene()
  cast()
  const forecasts=[],damage=[0]
  for(let tick=0;tick<45;tick++){
    const fired=u.thunderCast.fired
    const fire=incomingFire(g,e)
    if(fire.damage)forecasts.push({tick,end:Math.round(fire.last*30),loss:fire.hpLoss})
    assert.deepEqual(incomingFire(g,e),fire)
    assert.equal(u.thunderCast.fired,fired)
    step(1)
    damage.push(10000-e.hp)
  }
  assert.equal(forecasts.length,45)
  for(const {tick,end,loss} of forecasts){
    assert.ok(end<=tick+27&&end>tick)
    close(damage[end]-damage[tick],loss)
  }
  assert.equal(incomingHits(g,e),undefined)
})

test('a hidden caster cannot warn of a recovery interruption and leaving the radius clears the warning',()=>{
  const {g,u,e,step,cast}=scene()
  cast()
  step(36)
  assert.equal(utilityThreats(g,e).recovery,1.5)
  Object.assign(u,{revealed:0,hiddenUntil:4})
  assert.equal(incomingHits(g,e),undefined)
  u.hiddenUntil=0
  e.x=57.01
  assert.equal(utilityThreats(g,e),undefined)
})

function leapScene(gap,dir,leadAim=false){
  const hero=id=>heroes.find(h=>h.id===id)
  const g=new Match(hero(537),{autoAttack:false,leadAim},null,heroes,null,'Standard',null,hero(123))
  g.bot=g.defend=()=>{}
  const [u,e]=g.heroes,hidden=new Set()
  Object.assign(u,{x:46,y:50,revealed:10})
  Object.assign(e,{x:46+gap,y:50,hp:10000,max:10000,revealed:10})
  const step=n=>{while(n-->0)g.tick(1/30)}
  const guide=()=>echoGuide(g,hidden)
  const cast=()=>{
    g.input.preview=null
    assert.ok(requestSkill(g,2))
  }
  assert.ok(g.cast(e,2,{...dir,distance:5}))
  Object.assign(g.input,{preview:east,shape:shape(u.hero,2)})
  return {g,u,e,step,guide,cast,hidden}
}

test('a leap and Echo finishing together use the landing tile with or without Lead Aim',()=>{
  for(const lead of [true,false])for(const [gap,dir,inside] of [[3,east,false],[8,west,true]]){
    const {g,u,e,step,guide,cast,hidden}=leapScene(gap,dir,lead)
    const plan=guide()
    assert.equal(plan.next,e)
    assert.equal(plan.targets.includes(e),inside)
    assert.equal(plan.trails[0].p,e.halberd.to)
    assert.equal(plan.trails[0].inside,inside)
    assert.equal(plan.rings[0],inside?e.halberd.to:undefined)
    hidden.add(e)
    assert.equal(guide().next,undefined)
    assert.equal(guide().trails.length,0)
    assert.doesNotMatch(guide().description,/Lu Bu/)
    hidden.clear()
    cast()
    step(18)
    assert.equal(guide().next,undefined)
    assert.equal(guide().targets.includes(e),inside)
    const hits=incomingHits(g,e)?.filter(h=>h.source===u.thunderCast)??[]
    assert.deepEqual(hits.map(h=>h.at),inside?[plan.at]:[])
    step(26)
    const hp=e.hp
    step(1)
    assert.equal(e.hp<hp,inside)
    assert.equal(u.resolve,3)
  }
})

test('a takeoff on the first bolt redirects to a soldier and never spends hero priority',()=>{
  const {g,u,e,step,guide,cast}=leapScene(8,west,true)
  step(17)
  const soldier=g.add(1,'minion',{x:47,y:50},5000,0,0)
  soldier.observed={x:47,y:50,life:soldier.life,dx:1,dy:0,speed:1,at:g.time}
  assert.equal(guide().next,soldier)
  cast()
  step(1)
  assert.deepEqual([...u.thunderCast.struck],[soldier])
  assert.ok(soldier.hp<5000)
  step(26)
  assert.equal(guide().next,e)
  assert.equal(guide().boltPoint,e.halberd.to)
  assert.match(guide().description,/Next bolt on Lu Bu/)
  assert.deepEqual([...u.thunderCast.struck],[soldier])
  step(9)
  assert.ok(e.hp<10000)
})

test('queued Echo warnings resume after empty scans and include an exact landing bolt',()=>{
  const {g,u,e,step,guide,cast}=leapScene(8,west)
  step(16)
  assert.ok(g.cast(u,0,east))
  const held=guide()
  assert.equal(held.next,undefined)
  assert.equal(held.at,67/30)
  cast()
  assert.equal(guide().at,held.at)
  step(6)
  const times=()=>incomingHits(g,e)?.filter(h=>h.source===u.thunderCast).map(h=>h.at)
  assert.deepEqual(times(),[1.5])
  step(18)
  assert.equal(guide().next,e)
  assert.deepEqual(times(),[1.5,52/30,67/30])
  assert.equal(u.thunderCast.struck.size,0)
  const hits=[]
  g.hurt=(a,b,power)=>{if(a===u&&b===e)hits.push([g.time,power])}
  step(27)
  assert.deepEqual(hits,[[1.5,100],[52/30,100],[67/30,200]])
})

test('the knockup can stop a queued Echo partway through Thunderblaze or on release',()=>{
  for(const tick of [39,44])for(const protectedCast of [false,true]){
    const {g,u,e,hidden,guide,cast,step}=leapScene(2,west)
    step(tick)
    if(protectedCast)u.indomitable=1.51
    assert.ok(g.cast(u,0,east))
    hidden.add(e)
    assert.ok(!guide().interrupted)
    hidden.clear()
    const held=guide()
    assert.equal(!!held.interrupted,!protectedCast)
    if(!protectedCast)assert.equal(held.hint,'Lu Bu interrupts Echo')
    cast()
    assert.equal(guide().hint,held.hint)
    step(6)
    assert.equal(u.rising>g.time,protectedCast)
    assert.equal(u.stun>g.time,!protectedCast)
    assert.ok(!g.input.bufferedSkill)
  }
})

test('incoming Echo scans track the local walk into and out of range',()=>{
  const hero=id=>heroes.find(h=>h.id===id)
  for(const [gap,move,expected] of [[8.5,west,[8/30,.5,23/30,1,1.5]],[7,east,[1/30,8/30]]]){
    const g=new Match(hero(123),{autoAttack:false},null,heroes,null,'Standard',null,hero(537))
    g.bot=g.defend=()=>{}
    const [h,u]=g.heroes
    Object.assign(u,{x:45,y:50,revealed:10})
    Object.assign(h,{x:45+gap,y:50,hp:10000,max:10000,revealed:10})
    assert.ok(g.cast(u,2,east))
    g.input.move=move
    const hits=[]
    for(let i=0;i<45;i++){
      if(i===0||i===18){
        const times=incomingHits(g,h)?.map(e=>e.at)??[]
        assert.deepEqual(times,expected.filter(at=>at>g.time&&at<=g.time+.9))
      }
      const hp=h.hp
      g.tick(1/30)
      if(h.hp<hp)hits.push(g.time)
    }
    assert.deepEqual(hits,expected)
  }
})

function defending(id=193,gap=8.5){
  const hero=id=>heroes.find(h=>h.id===id)
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(537))
  const [h,u]=g.heroes
  Object.assign(h,{x:51,y:50+gap,hp:15000,max:15000,revealed:10,nextShop:100})
  Object.assign(u,{x:51,y:50,revealed:10,nextShop:100})
  g.defend=g.bot=()=>{}
  g.wave=Infinity
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const predicted=()=>incomingHits(g,h)?.map(hit=>Math.round(hit.at*30))??[]
  function observe(){
    const hits=[],start=h.taken-h.shield,damage=incomingFire(g,h).damage
    for(let i=1;i<=27;i++){
      const hp=h.taken-h.shield
      step()
      if(h.taken-h.shield>hp)hits.push(Math.round(g.time*30))
    }
    close(h.taken-h.shield-start,damage)
    return hits
  }
  assert.ok(g.cast(u,2,east))
  return {g,h,u,step,predicted,observe}
}

test('visible Echo bolts and landing follow both dashes and keep a grounded rider inside',()=>{
  for(const [id,gap,delay,sign,ticks] of [
    [193,8.5,0,-1,[8,15,23]],[193,7.5,0,1,[1]],
    [193,8.5,33,-1,[45]],[537,7.5,0,1,[]],[537,8.5,18,-1,[23,30,45]],
    [167,4.5,18,1,[23,30,45]]
  ]){
    const {g,h,u,step,predicted,observe}=defending(id,gap)
    step(delay)
    if(id===167){
      h.spawn={x:51,y:85}
      h.recall=g.time+6
      lateFlight(h,g.time+.1)
    }else assert.ok(g.cast(h,id===193?1:0,{x:0,y:sign}))
    const state=()=>[u.thunderCast.fired,...u.thunderCast.struck,h.x,h.y,h.recall,h.nimbus?.safe.y,g.seed]
    const before=state()
    assert.deepEqual(predicted(),ticks)
    assert.deepEqual(state(),before)
    assert.deepEqual(observe(),ticks)
  }
})

test('an ally crossing the search ring redirects later bolts only while alive',()=>{
  for(const [sign,hp,guard,ticks] of [[-1,15000,false,[1]],[-1,20,false,[1,15,23]],[-1,20,true,[1]],[1,15000,false,[8,15,23]]]){
    const {g,h,u,predicted,observe}=defending(167,6.5)
    const ally=g.makeHero(heroes.find(h=>h.id===193),h.team,1)
    Object.assign(ally,{x:51,y:sign===-1?58.5:55,hp,max:15000,revealed:10,nextShop:100,ranks:[1,1,1]})
    if(guard)ally.shroud=10
    g.heroes.push(ally)
    g.units.push(ally)
    assert.ok(g.cast(ally,1,{x:0,y:sign}))
    assert.deepEqual(predicted(),ticks)
    assert.equal(u.thunderCast.struck.size,0)
    assert.equal(ally.hp,hp)
    assert.equal(!!ally.shroud,guard)
    assert.deepEqual(observe(),ticks)
  }
})

test('Flash checks the live bolt and landing separately, ignoring hidden and cancelled casts',()=>{
  const {g,h,u,step}=defending(167,6.5)
  const out={x:51,y:61},rim={x:51,y:57.5},inside={x:51,y:56}
  const cue=point=>flashThreat(g,point)?.label
  assert.equal(cue(out),'Clears Echo')
  assert.equal(cue(rim),'Echo bolt')
  step(37)
  assert.equal(cue(rim),'Clears Echo')
  assert.equal(cue(inside),'In Echo landing')
  h.shroud=2
  assert.ok(!cue(inside))
  h.shroud=0
  Object.assign(u,{revealed:0,hiddenUntil:4})
  assert.ok(!cue(inside)&&!cue(out))
  u.revealed=10
  g.queue=g.queue.filter(job=>!job.fn.echoBlast)
  assert.ok(!cue(inside)&&!incomingHits(g,h))
})

test('Echo projects a visible Tempest for the next bolt and landing even without Lead Aim',()=>{
  for(const leadAim of [false,true])for(const sign of [-1,1]){
    const {g,h,u,step}=defending(193,sign<0?8.5:7.5)
    g.player=u
    g.settings.leadAim=leadAim
    assert.ok(g.cast(h,1,{x:0,y:sign}))
    step(1)
    const guide=echoGuide(g,new Set())
    assert.equal(guide.next===h,sign<0)
    assert.equal(guide.targets.includes(h),sign<0)
    assert.ok(!echoGuide(g,new Set([h])).trails.length)
    step(8)
    if(sign<0)assert.equal(guide.boltPoint.y,h.y)
    step(36)
    if(sign<0)assert.equal(guide.rings[0].y,h.y)
    assert.equal(u.resolve||0,sign<0?4:1)
  }
})

test('a visible charge can claim the next Echo bolt and still leave before the landing',()=>{
  // The last bolt lands at tick 30. The landing checks a smaller
  // radius fifteen ticks later, whether or not the hero got that bolt.
  for(const [id,age,enter,next,allyTicks,selfTicks] of [
    [166,27,true,false,[45],[30,45]],[166,27,false,true,[30],[45]],
    [167,16,true,true,[23,30,45],[45]],[167,16,false,false,[],[23,30,45]],
    [537,1,true,true,[8,15,23,30,45],[45]],[537,1,false,false,[],[8,15,23,30,45]]
  ]){
    const {g,h,u,step,predicted}=defending(193,6.5)
    const ally=g.makeHero(heroes.find(e=>e.id===id),h.team,1)
    Object.assign(ally,{x:51,y:enter?58.5:56.25,hp:10000,max:10000,revealed:10,nextShop:100,ranks:[1,1,1]})
    g.heroes.push(ally)
    g.units.push(ally)
    step(age)
    const sign=enter?-1:1
    if(id===537)assert.ok(g.cast(ally,0,{x:0,y:sign}))
    else{
      const m=g.add(u.team,'minion',{x:51,y:ally.y+4*sign},5000,0,1)
      if(id===166)ally.charge=5
      else ally.empowered=5
      g.attack(ally,m)
      assert.ok(ally.staffDash||ally.chargeDash)
    }
    const near=at=>at<=age+27
    const state=()=>[g.time,g.seed,ally.x,ally.y,ally.shield,u.thunderCast.fired,...u.thunderCast.struck]
    const before=state()
    for(const leadAim of [false,true]){
      g.player=u
      g.settings.leadAim=leadAim
      const guide=echoGuide(g,new Set())
      assert.ok(guide.next===(next?ally:h))
      assert.equal(guide.targets.includes(ally),enter)
      assert.equal(guide.trails.find(t=>t.e===ally)?.inside,enter)
      const hidden=echoGuide(g,new Set([ally]))
      assert.ok(hidden.next===h&&!hidden.targets.includes(ally)&&!hidden.trails.length)
    }
    g.player=h
    assert.deepEqual(predicted(),selfTicks.filter(near))
    const incoming=incomingHits(g,ally)?.filter(s=>s.source===u.thunderCast).map(s=>Math.round(s.at*30))??[]
    assert.deepEqual(incoming,allyTicks.filter(near))
    assert.deepEqual(flashThreat(g,{x:51,y:60.5}),{label:'Clears Echo',at:selfTicks[0]/30,clear:true})
    assert.deepEqual(state(),before)
    const hits=new Map([[h,[]],[ally,[]]]),hurt=g.hurt.bind(g)
    g.hurt=(a,b,...args)=>{
      if(a===u)hits.get(b)?.push(Math.round(g.time*30))
      return hurt(a,b,...args)
    }
    step(45-age)
    assert.deepEqual(hits.get(h),selfTicks)
    assert.deepEqual(hits.get(ally),allyTicks)
  }
})
