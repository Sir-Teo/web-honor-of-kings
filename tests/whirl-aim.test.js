import {linearFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {whirlAim,whirlTimers} from '../web/whirl-aim.js'
import {shape} from '../web/aim.js'
import {observeMovement,throughWinds} from '../web/bot-combat.js'
import {requestSkill} from '../web/skill-buffer.js'
import {flashLanding} from '../web/common.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0}
function scene(d=3,id=167){
  const g=new Match(hero(166),{autoAttack:false,arcana:{},leadAim:true},null,heroes,null,'Standard',null,hero(id))
  const [u,v]=g.heroes
  Object.assign(u,{x:44,y:50,common:'flash',ranks:[1,1,1],revealed:20,nextShop:100})
  Object.assign(v,{x:44+d,y:50,hp:9000,max:9000,revealed:20,nextShop:100,ranks:[1,1,1]})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const hidden=new Set()
  const aim=()=>{
    Object.assign(g.input,{shape:shape(u.hero,1),preview:east})
    return whirlAim(g,hidden)
  }
  const cast=()=>{
    g.input.preview=null
    assert.ok(requestSkill(g,1,east))
  }
  const timers=point=>whirlTimers(g,hidden,point)
  return {g,u,v,step,aim,cast,hidden,timers}
}

test('held Whirl checks the inclusive opening circle, health and shields without spending a visit',()=>{
  const {g,u,v,cast,aim}=scene(3.5)
  const add=(d,kind='minion')=>g.add(1,kind,{x:44+d,y:50},1500,1,1)
  const soldier=add(1),outside=add(3.501),tower=add(2,'tower')
  Object.assign(v,{shield:90,shieldUntil:1})
  const state=()=>[v.hp,soldier.hp,v.shield,g.seed,g.time,g.queue.length,u.whirls,u.cd[1]]
  const before=state(),view=aim()
  assert.equal(view.hint,'First hit · 2 targets')
  assert.deepEqual(state(),before)
  assert.equal(view.contacts.size,2)
  assert.ok(Math.abs(view.contacts.get(v).absorbed-90)<1e-7)
  assert.ok(!view.contacts.has(tower)&&!view.contacts.has(outside))
  cast()
  for(const target of [v,soldier])assert.equal(target.hp,view.contacts.get(target).remaining)
  assert.equal(view.contacts.get(v).label,'−'+Math.round(v.taken)+' HP')
})

test('Whirl shows protection, shield loss and lethal exceptions without triggering them',()=>{
  for(const [state,label] of [[{shroud:1},'Shroud'],[{immune:1},'Immune'],[{invulnerable:1},'Immune'],
    [{shield:500,shieldUntil:1},'Shielded'],[{hp:5},'KO'],[{hp:5,weapons:new Set([1127])},'Destiny'],
    [{hp:5,defenseItems:new Set([1337])},'Revive']]){
    const {v,aim,cast}=scene()
    Object.assign(v,state)
    const view=aim().contacts.get(v)
    assert.equal(view.label,label)
    assert.equal(v.hp,state.hp??9000)
    cast()
    assert.equal(view.remaining,v.hp,label)
  }
  const {g,v,aim}=scene()
  g.practice.guard.add(v)
  assert.equal(aim().contacts.get(v).label,'Guarded')
})

test('only the caster’s live mark contributes magic damage through Winds',()=>{
  for(const owner of ['self','other','expired']){
    const {u,v,aim,cast,timers}=scene(3,174)
    v.immune=2
    v.holyMark={owner:owner==='other'?v:u,until:owner==='expired'?0:2}
    const hit=aim().contacts.get(v)
    assert.equal(throughWinds(u,v,1,0),owner==='self')
    if(owner==='self')assert.match(hit.label,/Mark · −[0-9]+ HP/)
    else assert.equal(hit.label,'Immune')
    cast()
    assert.equal(hit.remaining,v.hp)
    assert.equal(timers().timers[0].label,owner==='self'?'Mark · 0.9s':'Immune · 0.9s')
  }
})

test('a queued cast predicts its landing, earlier shield loss and a new Holy Mark',()=>{
  for(const charge of [true,false])for(const shield of [0,200,400]){
    const {g,u,v,aim,cast,step}=scene(6)
    Object.assign(v,{shield,shieldUntil:3})
    if(charge){u.charge=5;g.attack(u,v)}
    else assert.ok(g.cast(u,2,east))
    const {origin,contacts}=aim(),hit=contacts.get(v)
    const n=charge?9:11
    assert.equal(hit.at,n/30)
    assert.equal(v.shield,shield)
    assert.ok(!v.holyMark)
    cast()
    step(n-1)
    assert.ok(!u.whirls)
    step()
    assert.equal(u.whirls[0].start,hit.at)
    assert.equal(u.x,origin.x)
    assert.equal(hit.remaining,v.hp)
    assert.equal(!!v.holyMark,charge)
    assert.ok(Math.abs(hit.absorbed-(shield-v.shield))<1e-7)
  }
})

test('the committed strike can remove a target before queued Whirl begins',()=>{
  for(const slot of [0,2]){
    const {g,u,v,aim,cast,step}=scene(6)
    v.hp=5
    if(slot===0){u.charge=5;g.attack(u,v)}
    else assert.ok(g.cast(u,2,east))
    assert.equal(aim().contacts.size,0)
    cast()
    step(11)
    assert.equal(v.hp,0)
    assert.ok(!u.whirls[0].visits.has(v))
  }
})

test('Lead Aim follows visible movement through a short silence, including late minions',()=>{
  for(const soldier of [false,true]){
    const {g,u,v,aim,step,cast}=scene(5)
    const target=soldier?g.add(1,'minion',{x:49,y:50},4000,0,1):v
    target.speed=0
    for(let j=1;j<=3;j++){
      g.time=j/30
      target.x=49-.2*j
      target.moving=true
      observeMovement(g,1/30)
    }
    u.silence=.4
    const view=aim()
    assert.equal(view.trails[0].target,target)
    assert.ok(view.trails[0].inside)
    g.settings.leadAim=false
    assert.equal(aim().hint,'No visible hit')
    cast()
    for(let i=0;i<9;i++){
      step()
      target.x-=.2
    }
    assert.equal(view.contacts.get(target).remaining,target.hp)
  }
})

test('Flash keeps the first hero’s repeat timer and introduces a second hero on the next scan',()=>{
  const {g,u,v,cast,step,timers}=scene()
  const other=g.makeHero(hero(169),1,1)
  Object.assign(other,{x:50,y:50,revealed:20,nextShop:100})
  g.heroes.push(other)
  g.units.push(other)
  cast()
  step()
  const spin=u.whirls[0],visit=spin.visits.get(v)
  assert.deepEqual(timers().timers.map(x=>x.at),[.9])
  const clear=flashLanding(u,{x:-1,y:0})
  assert.deepEqual(timers(clear).timers,[])
  const end=flashLanding(u,east)
  const preview=timers(end)
  assert.deepEqual(preview.timers.map(x=>x.at),[.9,.1])
  assert.ok(!spin.visits.has(other))
  assert.equal(spin.visits.get(v),visit)
  assert.ok(g.useCommon(u,east))
  const before=v.taken
  step(2)
  assert.ok(other.taken>0)
  assert.equal(v.taken,before)
  assert.deepEqual(timers().timers.map(x=>x.at),[.9,1])
  step(24)
  assert.ok(v.taken>before)
})

test('a cast counts down to each actual contact, then stops after the last hit',()=>{
  const {u,v,cast,step,timers}=scene()
  cast()
  for(let j=1;j<=5;j++){
    const before=v.taken
    for(let i=0;i<27;i++){
      assert.equal(timers().timers[0].at,j*27/30)
      assert.equal(v.taken,before)
      step()
    }
    assert.ok(v.taken>before)
  }
  assert.ok(u.whirls)
  assert.equal(timers(),undefined)
})

test('cancellation, fog, recall and noninteractive states clear stale labels',()=>{
  const {g,u,v,cast,aim,hidden,timers}=scene()
  for(const [obj,key,value] of [[g.input,'cancel',true],[g.input,'castError','Unavailable'],[g,'winner',1],
    [g,'replay',true],[g,'botPlayer',true],[u,'hp',0],[u,'silence',1],[u.ranks,1,0],[u.cd,1,1]]){
    const prev=obj[key]
    obj[key]=value
    assert.equal(aim(),undefined,key)
    obj[key]=prev
  }
  hidden.add(v)
  assert.equal(aim().hint,'No visible hit')
  cast()
  assert.equal(timers(),undefined)
  hidden.clear()
  v.recall=.89
  assert.equal(timers(),undefined)
  v.recall=.9
  assert.equal(timers().timers[0].at,.9)
  u.life++
  assert.equal(timers(),undefined)
})

test('Whirl checks incoming and departing Nimbus riders at the next eligible scan',()=>{
  for(const [x,y,age,at] of [[38,56,.65,.3],[41,53,.4,.5],[47,50,.65,undefined],[47,50,.4,.2]]){
    const {g,v,step,cast,hidden,timers}=scene(10)
    g.settings.leadAim=false
    cast()
    step(3)
    Object.assign(v,{x,y,recall:5})
    linearFlight(v,g.time+.65-age)
    hidden.add(v)
    assert.ok(!timers())
    hidden.clear()
    const before=structuredClone(v.nimbus)
    assert.equal(timers()?.timers[0].at,at)
    assert.deepEqual(v.nimbus,before)
    let hit
    for(let i=0;i<40;i++){
      step()
      if(v.taken){hit=g.time;break}
    }
    assert.equal(hit,at)
  }
})

test('Whirl checks its opening pulse where steering puts Arthur when silence ends',()=>{
  for(const [dir,gap,inside] of [[1,.2,true],[-1,-.2,false]]){
    const {g,u,v,aim,cast,step}=scene()
    g.settings.leadAim=false
    Object.assign(u,{x:46,y:44,silence:.3})
    Object.assign(v,{x:49.5+gap,y:44})
    g.input.move.x=dir
    const plan=aim()
    assert.equal(plan.contacts.has(v),inside)
    cast()
    step(8)
    assert.ok(Math.abs(plan.origin.x-u.x)<1e-7)
    step()
    assert.equal(v.hp,plan.contacts.get(v)?.remaining??9000)
  }
})

test('Whirl waits for the Charge track before taking any remaining walking steps',()=>{
  for(const stopped of [false,true]){
    const {g,u,v,aim,cast,step}=scene(14)
    Object.assign(u,{x:46,y:44})
    Object.assign(v,{x:58,y:44})
    assert.ok(g.cast(u,0,east))
    Object.assign(u,{silence:.4,stun:stopped?.2:0})
    g.input.move.y=1
    const plan=aim()
    cast()
    step(11)
    assert.ok(Math.hypot(plan.origin.x-u.x,plan.origin.y-u.y)<1e-7)
    step()
    assert.ok(u.whirls?.length)
  }
})

test('a longer silence leaves only the walking time after Excalibur for the next pulse',()=>{
  const {g,u,v,aim,cast,step}=scene()
  Object.assign(u,{x:46,y:44})
  Object.assign(v,{x:52,y:44})
  assert.ok(g.cast(u,2,east))
  u.silence=.5
  g.input.move.y=1
  const plan=aim()
  cast()
  step(14)
  assert.ok(Math.hypot(plan.origin.x-u.x,plan.origin.y-u.y)<1e-7)
  step()
  assert.equal(v.hp,plan.contacts.get(v).remaining)
})

function dash(g,v,dir){
  if(v.hero.id===537)return assert.ok(g.cast(v,0,dir))
  if(v.hero.id===193)return assert.ok(g.cast(v,1,dir))
  const lock=g.add(0,'minion',{x:v.x+dir.x*5.5,y:v.y+dir.y*5.5},5000,1,1)
  if(v.hero.id===167)v.empowered=g.time+4
  else v.charge=g.time+4
  g.attack(v,lock)
  assert.ok(v.staffDash||v.chargeDash)
  return lock
}

test('queued Whirl follows Excalibur’s actual landing during a crossing dash in either hero order',()=>{
  for(const id of [537,166,167,193])for(const early of [true,false]){
    const {g,u,v,step,aim,cast}=scene(5,id)
    if(early)g.heroes.reverse()
    g.settings.leadAim=false
    assert.ok(g.cast(u,2,east))
    step(6)
    dash(g,v,{x:0,y:1})
    const {origin,contacts}=aim(),hit=contacts.get(v)
    assert.ok(hit)
    assert.equal(v.y,50)
    cast()
    step(5)
    assert.ok(v.launchedUntil>g.time)
    assert.ok(Math.hypot(u.x-origin.x,u.y-origin.y)<1e-7)
    assert.ok(Math.abs(v.hp-hit.remaining)<1e-7)
  }
})

test('Whirl follows released dashes through a silence and its next active scan, even with Lead off',()=>{
  for(const id of [537,166,167,193])for(const queued of [false,true])for(const enters of [true,false]){
    const {g,u,v,step,aim,cast,timers,hidden}=scene(11,id)
    g.settings.leadAim=false
    if(!queued)cast()
    v.x=u.x+(enters?5:3)
    if(!enters)v.invulnerable=.11
    dash(g,v,{x:enters?-1:1,y:0})
    if(queued){
      u.silence=.2
      const view=aim()
      assert.equal(view.contacts.has(v),enters)
      assert.equal(view.trails[0].inside,enters)
      cast()
    }else{
      hidden.add(v)
      assert.equal(timers(),undefined)
      hidden.clear()
      const timer=timers()?.timers[0]
      assert.equal(!!timer,enters,String(id))
      if(timer){
        const n=Math.round(timer.at*30)
        step(n-1)
        assert.ok(!u.whirls[0].visits.has(v))
        step()
        assert.ok(u.whirls[0].visits.has(v))
        continue
      }
    }
    step(8)
    assert.equal(u.whirls[0].visits.has(v),enters)
  }
})

test('Whirl follows a sweep, vault, Fury backstep and Starburn across skipped scans',()=>{
  for(const [id,slot] of [[105,0],[538,1],[538,2],[129,2],[167,1]])for(const dir of [1,-1]){
    const {g,u,v,cast,timers,step}=scene(11,id)
    g.settings.leadAim=false
    Object.assign(u,{x:43,y:44,indomitable:4})
    cast()
    Object.assign(v,{x:47.5,y:44})
    g.add(0,'minion',{x:v.x+dir*(id===167?3:5),y:v.y},5000,1,1)
    assert.ok(g.cast(v,slot,{x:dir,y:0,distance:5}))
    const due=timers()?.timers[0]?.at
    for(let i=0;i<45&&!u.whirls[0].visits.has(v);i++)step()
    assert.equal(u.whirls[0].visits.has(v)?g.time:undefined,due)
  }
})
