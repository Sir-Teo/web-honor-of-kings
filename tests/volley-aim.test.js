import {linearFlight} from './flight-fixture.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {indexOf,purchase,refreshGear} from '../web/equipment.js'
import {flashLanding} from '../web/common.js'
import {shape,burst} from '../web/aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {volleyGuide} from '../web/volley-aim.js'
import {rideNimbus} from '../web/wukong.js'
import {tickRate} from '../web/match-clock.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0,distance:6}
const ticks=mark=>mark?.hits?.map(hit=>Math.round(hit.at*tickRate))??[]
function practice(line=false,opponent=166){
  const g=new Match(hero(110),{leadAim:true,groupAim:true},null,heroes,null,'Standard',null,hero(opponent))
  if(line)placeTargets(g,'line')
  const [u,v,b,c]=g.heroes,i=g.input
  Object.assign(u,{x:49.5,y:50,face:east,ranks:[1,1,1]})
  Object.assign(v,{x:55.5,y:50,revealed:5,hp:10000,max:10000})
  if(line){
    Object.assign(b,{x:58,y:50,revealed:5})
    Object.assign(c,{x:60,y:50,revealed:5})
  }
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(i,{preview:east,shape:shape(u.hero,2)})
  const view=(hidden=new Set())=>volleyGuide(g,hidden)
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  const cast=()=>{
    i.preview=null
    assert.ok(requestSkill(g,2,east))
  }
  // Tag arrows as they leave the caster. Later arrows can land before
  // the first fifteen finish crossing the lane.
  function record(){
    let launched=0
    const times=new Map(),fire=u.volley.fire
    u.volley.fire=(...args)=>{
      fire(...args)
      if(++launched>15)return
      const shot=g.feathers.at(-1),strike=shot.strike
      shot.strike=target=>{
        if(!times.has(target))times.set(target,[])
        times.get(target).push(Math.round(g.time*tickRate))
        return strike(target)
      }
    }
    return times
  }
  return {g,u,v,b,c,i,view,cast,step,record}
}

test('Wings of Judgment previews one spread and preserves launch power and in-flight positions',()=>{
  const {g,u,v,view,step,cast,record}=practice()
  const held=view(),mark=held.contacts.get(v)
  assert.equal(held.hint,'Next 15 arrows · 15 hits')
  assert.equal(mark.label,'15 hits · −810 HP')
  cast()
  const actual=record()
  u.ranks[2]=3
  u.magic=600
  step(29)
  const before=g.feathers.map(p=>[p.x,p.y,p.left])
  assert.ok(before.length)
  const live=view()
  assert.equal(live.plan.live,true)
  assert.equal(live.contacts.get(v).loss,mark.loss)
  assert.deepEqual(ticks(live.contacts.get(v)),ticks(mark))
  assert.deepEqual(g.feathers.map(p=>[p.x,p.y,p.left]),before)
  assert.equal(u.volley.left,87)
  step(36)
  assert.deepEqual(actual.get(v),ticks(mark))
  assert.equal(view().contacts.get(v).loss,mark.loss)
})

test('A minion and hero can fall in sequence while unseen blockers stay out of the forecast',()=>{
  const {g,u,v,b,c,view,step,cast,record}=practice(true)
  const m=Object.assign(g.add(1,'minion',{x:53,y:50},1500,1,1),{hp:30,speed:0,lane:u.lane})
  v.hp=30
  const held=view()
  assert.equal(held.contacts.get(m).label,'1 hit · KO')
  assert.equal(held.contacts.get(v).label,'1 hit · KO')
  assert.equal(held.contacts.get(b).count,13)
  assert.equal(held.contacts.has(c),false)
  const hidden=view(new Set([m,v]))
  assert.equal(hidden.contacts.size,1)
  assert.equal(hidden.contacts.get(b).count,15)
  assert.equal(m.hp,30)
  assert.equal(v.hp,30)
  cast()
  const actual=record()
  step(65)
  for(const target of [m,v,b])assert.deepEqual(actual.get(target),ticks(held.contacts.get(target)))
})

test('Guards, Destiny and Shroud screen arrows without spending live shields in the preview',()=>{
  const {g,v,view}=practice(true)
  g.practice.guard.add(v)
  assert.equal(view().contacts.get(v).label,'Guarded')
  g.practice.guard.delete(v)
  Object.assign(v,{shield:90,shieldUntil:3})
  const hit=view().contacts.get(v)
  assert.equal(hit.count,15)
  assert.equal(hit.absorbed,90)
  assert.equal(hit.loss,720)
  v.shroud=3
  const shrouded=view().contacts.get(v)
  assert.equal(shrouded.count,11)
  assert.equal(shrouded.loss,0)
  assert.equal(v.shield,90)
  assert.equal(v.shroud,3)
  Object.assign(v,{hp:20,weapons:new Set([1127]),shield:0,shroud:0})
  const saved=view()
  assert.equal(saved.contacts.size,1)
  assert.equal(saved.contacts.get(v).protection,'Destiny')
  assert.equal(saved.contacts.get(v).loss,19)
})

test('A visible runner crosses the spread even beside a moving lane troop, including during a queued cast',()=>{
  for(const wait of [0,9]){
    const {g,u,v,view,step,cast,record}=practice()
    v.y=55
    g.practice.ai=true
    g.bot=(e,dt)=>{if(e===v)g.walk(v,{x:0,y:-1},dt)}
    step(6)
    Object.assign(g.add(1,'minion',{x:56,y:58},1500,1,1),{speed:1,lane:u.lane})
    u.silence=g.time+wait/tickRate
    g.settings.leadAim=false
    assert.equal(view().contacts.has(v),false)
    g.settings.leadAim=true
    const held=view(),predicted=ticks(held.contacts.get(v))
    assert.ok(predicted.length>0&&predicted.length<15)
    assert.ok(held.trails.some(t=>t.target===v))
    cast()
    if(wait){
      assert.ok(g.input.bufferedSkill)
      assert.deepEqual(ticks(view().contacts.get(v)),predicted)
      step(wait)
    }
    const actual=record()
    step(65)
    assert.deepEqual(actual.get(v),predicted)
  }
})

test('Moving through the opening shifts successive launches and Burst retires the forward preview',()=>{
  const {g,v,i,view,step,cast,record}=practice()
  i.move={x:0,y:-1}
  v.y=45
  const predicted=ticks(view().contacts.get(v))
  assert.ok(predicted.length>0&&predicted.length<15)
  cast()
  const actual=record()
  step(65)
  assert.deepEqual(actual.get(v),predicted)
  assert.ok(requestSkill(g,2))
  assert.equal(view().plan.spec,burst)
  step(15)
  assert.equal(view(),undefined)
})

function aimFlash({g,u,i}){
  const aim={x:0,y:1}
  Object.assign(i,{shape:shape(u.hero,3,'flash'),preview:aim,aiming:true})
  const landing=flashLanding(u,aim)
  const held=(hidden=new Set())=>volleyGuide(g,hidden,landing)
  const release=()=>{
    Object.assign(i,{preview:null,aiming:false})
    assert.ok(g.useCommon(u,aim))
  }
  return {landing,held,release}
}

test('Flash splits a live spread across two lanes without turning or moving airborne arrows',()=>{
  const scene=practice(true),{u,v,b,c,g,step,cast,record,view}=scene
  u.common='flash'
  Object.assign(b,{x:v.x,y:v.y+4})
  c.y+=10
  cast()
  const actual=record()
  step(27)
  const before=g.feathers.map(p=>[p.x,p.y,p.left])
  assert.equal(before.length,2)
  const {landing,held,release}=aimFlash(scene)
  const forecast=held()
  assert.equal(forecast.plan.slot,3)
  assert.deepEqual(forecast.plan.launch,{x:landing.x,y:landing.y})
  assert.match(forecast.description,/2 in flight · 13 after Flash/)
  assert.equal(forecast.contacts.get(v).count,2)
  assert.equal(forecast.contacts.get(b).count,13)
  assert.equal(held(new Set([b])).hint,'Next 15 arrows · 2 hits')
  assert.equal(u.y,50)
  assert.deepEqual(g.feathers.map(p=>[p.x,p.y,p.left]),before)
  release()
  assert.equal(u.face.y,1)
  assert.equal(u.volley.direction.x,1)
  const live=view()
  assert.equal(live.plan.slot,2)
  step(36)
  for(const target of [v,b]){
    const predicted=ticks(forecast.contacts.get(target))
    assert.deepEqual(ticks(live.contacts.get(target)),predicted)
    assert.deepEqual(actual.get(target),predicted)
  }
})

test('Flash uses the shortened landing and samples steering up to the first launch',()=>{
  for(const steer of [false,true]){
    const scene=practice(),{u,v,i,cast,step,record}=scene
    Object.assign(u,{common:'flash',x:50,y:53})
    Object.assign(v,{x:56,y:56})
    cast()
    const actual=record()
    step(16)
    if(steer)i.move={x:0,y:-1}
    const {landing,held,release}=aimFlash(scene)
    assert.equal(landing.y,56)
    const forecast=held(),predicted=ticks(forecast.contacts.get(v))
    assert.ok(steer?predicted.length<15:predicted.length===15)
    assert.equal(forecast.plan.launch.y<landing.y,steer)
    release()
    step(9)
    assert.deepEqual(forecast.plan.launch,{x:u.x,y:u.y})
    step(40)
    assert.deepEqual(actual.get(v)??[],predicted)
  }
})

test('The next lane stays visible when all 15 arrows are already airborne',()=>{
  const scene=practice(),{u,v,cast,step}=scene
  u.common='flash'
  v.y+=4
  cast()
  step(47)
  const {held,landing}=aimFlash(scene)
  for(const n of [47,48,49]){
    const forecast=held()
    assert.deepEqual(forecast.plan.launch,{x:landing.x,y:landing.y})
    assert.equal(forecast.hint,n===48?'15 in flight · 0 hits':'Next 15 arrows · 1 hit')
    step(1)
  }
})

test('Flash reports a miss but drops canceled, invalid, stale and completed casts',()=>{
  const scene=practice(),{u,i,view,cast,step}=scene
  u.common='flash'
  cast()
  assert.equal(view().contacts.size,1)
  const {held}=aimFlash(scene)
  assert.equal(held().hint,'Next 15 arrows · 0 hits')
  assert.equal(view(),undefined)
  for(const [obj,key,value] of [[i,'cancel',true],[i,'castError',true],[i,'shape',burst],
    [i,'bufferedSkill',{follow:'burst'}],[u,'life',u.life+1]]){
    const original=obj[key]
    obj[key]=value
    assert.equal(held(),undefined)
    obj[key]=original
  }
  step(159)
  assert.equal(u.volley.left,0)
  assert.equal(held(),undefined)
})

test('The final window counts only remaining arrows and follows the last flight past wing closure',()=>{
  const {u,v,view,step,cast}=practice()
  v.x=59.5
  cast()
  step(161)
  assert.equal(u.volley,null)
  const final=view()
  assert.ok(final.plan.count>0&&final.plan.count<15)
  const hit=final.contacts.get(v),hp=v.hp
  step(12)
  assert.equal(view(),undefined)
  assert.equal(hp-v.hp,hit.loss)
})

test('Invalid casts, canceled input, replay, automation and an old life leave no forecast',()=>{
  const {g,u,i,view,cast}=practice()
  for(const [obj,key,value] of [[g,'replay',true],[g,'botPlayer',true],[i,'cancel',true],[i,'castError',true],
    [u.ranks,2,0],[u.cd,2,1],[u,'mana',0],[u,'silence',.6],[i,'shape',shape(u.hero,0)]]){
    const old=obj[key]
    obj[key]=value
    assert.equal(view(),undefined)
    obj[key]=old
  }
  cast()
  u.life++
  assert.equal(view(),undefined)
})

function recast(frames=30,opponent=166){
  const scene=practice(false,opponent),{g,u,v,i,cast,step}=scene
  // Keep the forward shots away from this target unless a test moves it.
  Object.assign(v,{x:u.x,y:u.y+4})
  cast()
  step(frames)
  Object.assign(i,{shape:burst,preview:u.face})
  const release=()=>{
    i.preview=null
    assert.ok(requestSkill(g,2))
  }
  return {...scene,release}
}

test('Burst follows steering before release, through a buffer and up to the last pre-impact walk',()=>{
  for(const wait of [0,9]){
    const {g,u,v,i,step,view,release}=recast()
    v.y=u.y+5.5
    assert.equal(!!view().contacts.get(v)?.fear,false)
    i.move={x:0,y:1}
    u.silence=g.time+wait/tickRate
    const held=view()
    assert.equal(held.hint,wait?'Dread in 0.8s · 1 hero':'Dread in 0.5s · 1 hero')
    assert.equal(held.contacts.get(v).control,'Fear 0.5s')
    assert.equal(view(new Set([v])).contacts.size,0)
    const {center,at}=held.plan
    release()
    if(wait){
      assert.equal(i.bufferedSkill.follow,'burst')
      assert.deepEqual(view().plan.center,center)
      step(wait)
    }
    assert.equal(u.volley,null)
    for(let n=0;n<14;n++){
      assert.equal(view().plan.at,at)
      assert.deepEqual(view().plan.center,center)
      step(1)
    }
    assert.equal(view().hint,'Dread in 0.03s · 1 hero')
    assert.deepEqual({x:u.x,y:u.y},center)
    assert.ok(!v.dread)
    step(1)
    assert.equal(v.fearUntil,at+.5)
    assert.equal(v.dread,at+2)
    assert.equal(view(),undefined)
  }
})

test('Burst hits once before the arrows, even against control immunity',()=>{
  for(const immune of [false,true]){
    const {g,u,v,step,view,release}=recast()
    g.feathers=[]
    refreshGear(v)
    Object.assign(v,{x:u.x,y:u.y+4.9,hp:3000,indomitable:immune?3:0})
    const before=v.hp,preview=view().contacts.get(v)
    assert.ok(preview.pulse>0)
    release()
    step(14)
    assert.equal(v.hp,before)
    step(1)
    assert.ok(Math.abs(before-v.hp-preview.pulse)<1e-7)
    assert.equal(!!v.dread,!immune)
    assert.equal(!!preview.fear,!immune)
  }
})

test('Dread checks the inclusive edge, spell block, immunity and control resistance on its contact tick',()=>{
  for(const [state,label] of [[{},'Fear 0.5s'],[{boots:1422},'Fear 0.38s'],
    [{shroud:1.51},'Shroud'],[{indomitable:1.51},'Indomitable'],[{invulnerable:1.51},'Immune'],
    [{shroud:1.5,invulnerable:1.5,indomitable:1.5,untargetableUntil:1.5},'Fear 0.5s']]){
    const {u,v,view,release,step}=recast()
    if(state.boots){
      v.gold=5000
      assert.ok(purchase(v,indexOf(state.boots)))
    }else Object.assign(v,state)
    const shroud=v.shroud
    v.y=u.y+5.01
    assert.equal(!!view().contacts.get(v)?.fear,false)
    v.y=u.y+5
    const hit=view().contacts.get(v)
    assert.equal(hit.control,label)
    assert.equal(v.shroud,shroud)
    release()
    step(15)
    assert.equal(!!v.dread,!!hit.fear)
    if(hit.fear)assert.equal(v.fearUntil,hit.at+hit.fear)
  }
})

test('An earlier arrow can spend Shroud, but Dread wins a same-tick tie',()=>{
  for(const [frame,label] of [[1,'Fear 0.5s'],[9,'Fear 0.5s'],[10,'Immune'],[15,'Shroud']]){
    const {g,v,view,release,step}=recast()
    v.shroud=3
    // Put one real forward shot at the requested number of strides from
    // contact. Keep its live strike callback, damage snapshot and owner.
    const shot=g.feathers.at(-1)
    Object.assign(shot,{v:east,x:v.x-1.5-(frame-.5)*28/tickRate,y:v.y,left:20,release:g.time})
    g.feathers=[shot]
    const held=view().contacts.get(v)
    assert.equal(held.control,label)
    assert.equal(v.shroud,3)
    release()
    assert.equal(view().contacts.get(v).control,label)
    step(15)
    assert.equal(v.shroud,0)
    assert.equal(!!v.dread,!!held.fear)
  }
})

test('A lethal flight removes its victim from Dread while Destiny can keep a protected victim in range',()=>{
  for(const saved of [false,true]){
    const {u,v,view,release,step}=recast()
    Object.assign(v,{x:u.x+4.9,y:u.y,hp:1})
    if(saved)v.weapons=new Set([1127])
    assert.equal(view().contacts.get(v)?.control,saved?'Immune':undefined)
    release()
    step(15)
    assert.ok(!v.dread)
    assert.equal(!!v.hp,saved)
  }
})

test('Flash changes the next Dread center and the guide does not move the caster',()=>{
  const {g,u,v,i,release,step,view}=recast()
  u.common='flash'
  Object.assign(v,{x:u.x+7,y:u.y})
  release()
  step(8)
  assert.equal(!!view().contacts.get(v)?.fear,false)
  const before=u.x,landing=flashLanding(u,east)
  Object.assign(i,{shape:shape(u.hero,3,'flash'),preview:east})
  const projected=volleyGuide(g,new Set(),landing)
  assert.equal(projected.plan.slot,3)
  assert.equal(projected.plan.center.x,landing.x)
  assert.ok(projected.contacts.get(v)?.fear)
  assert.equal(u.x,before)
  i.preview=null
  assert.ok(g.useCommon(u,east))
  assert.deepEqual(view().plan.center,projected.plan.center)
  step(7)
  assert.ok(v.dread)
})

test('An unavailable, canceled, expired or stale Burst cannot promise a fear',()=>{
  const {g,u,v,i,view,step}=recast(29)
  assert.equal(view(),undefined)
  step(1)
  v.untargetableUntil=2
  assert.equal(view().contacts.size,0)
  i.cancel=true
  assert.equal(view(),undefined)
  i.cancel=false
  u.silence=g.time+.6
  assert.equal(view(),undefined)
  step(126)
  u.silence=g.time+.2
  assert.equal(view(),undefined)
  u.silence=0
  assert.equal(view().plan.spec,burst)
  u.life++
  assert.equal(view(),undefined)
})

test('Lead Aim follows a visible runner across the edge without reading future movement orders',()=>{
  for(const sign of [-1,1]){
    const {g,u,v,step,view,release}=recast()
    v.y=u.y+5-sign*1.1
    g.practice.ai=true
    g.bot=(e,dt)=>{if(e===v)g.walk(e,{x:0,y:sign},dt)}
    step(4)
    g.settings.leadAim=false
    assert.equal(!!view().contacts.get(v)?.fear,sign>0)
    g.settings.leadAim=true
    const held=view()
    assert.equal(!!held.contacts.get(v)?.fear,sign<0)
    assert.equal(held.trails[0].inside,sign<0)
    assert.equal(view(new Set([v])).trails.length,0)
    release()
    step(14)
    assert.ok(Math.abs(v.y-held.trails[0].p.y)<1e-7)
    step(1)
    assert.equal(!!v.dread,sign<0)
  }
})

// Count the opening hit in the damage total but keep arrow ticks separate.
// Forward arrows from the first cast are not part of the Burst estimate.
function recordBurst(g,u){
  const shots=new Map(),fire=u.volley.fire,pulse=u.volley.burst
  u.volley.burst=v=>{
    const hp=v.hp,result=pulse(v)
    shots.set(v,{ticks:[],loss:hp-v.hp})
    return result
  }
  u.volley.fire=(...args)=>{
    fire(...args)
    const shot=g.feathers.at(-1)
    if(!shot.scatter)return
    const strike=shot.strike
    shot.strike=v=>{
      if(!shots.has(v))shots.set(v,{ticks:[],loss:0})
      const result=shots.get(v),hp=v.hp
      result.ticks.push(Math.round(g.time*tickRate))
      const ok=strike(v)
      result.loss+=hp-v.hp
      return ok
    }
  }
  return shots
}

function compareBurst(shots,shown,targets){
  for(const v of targets){
    const mark=shown.contacts.get(v),actual=shots.get(v)
    assert.deepEqual(ticks(mark),actual?.ticks??[])
    assert.ok(Math.abs((mark?.loss??0)-(actual?.loss??0))<1e-6)
  }
}

test('All three radial waves use their own release position, remaining ammo and original power',()=>{
  for(const frames of [30,49,150])for(const walk of [0,1]){
    const g=new Match(hero(110),{leadAim:true,groupAim:true},null,heroes,null,'Standard',null,hero(166))
    placeTargets(g,'line')
    g.bot=g.defend=()=>{}
    const [u,...targets]=g.heroes
    for(const v of targets)Object.assign(v,{hp:10000,max:10000})
    const step=n=>{while(n-->0)g.tick(1/tickRate)}
    assert.ok(requestSkill(g,2))
    step(frames)
    Object.assign(g.input,{move:{x:walk,y:0},preview:u.face,shape:burst})
    const guide=()=>volleyGuide(g,new Set())
    const held=guide(),shots=recordBurst(g,u)
    assert.equal(held.plan.ammo,u.volley.left)
    if(frames===49){
      const [front,back]=targets
      assert.equal(held.contacts.get(front).count,walk?8:12)
      assert.equal(held.contacts.get(back)?.count??0,walk?4:0)
    }
    if(frames===150&&walk){
      assert.ok(held.contacts.get(targets[0]).fear)
      assert.match(held.contacts.get(targets[0]).label,/^Fear 0\.5s · −\d+ HP$/)
    }
    g.input.preview=null
    assert.ok(requestSkill(g,2))
    u.magic=900
    u.ranks[2]=3
    step(14)
    const last=guide()
    assert.equal(last.plan.ammo,held.plan.ammo)
    step(16)
    compareBurst(shots,held,targets)
    compareBurst(shots,last,targets)
  }
})

test('A queued Burst spends forward shots during the lock and never bills them as radial hits',()=>{
  const {g,u,v,step,view,release}=recast()
  Object.assign(v,{x:u.x+3,y:u.y,shield:80,shieldUntil:3})
  u.silence=g.time+.3
  const held=view(),shots=recordBurst(g,u)
  assert.equal(held.plan.ammo,80)
  assert.equal(v.shield,80)
  release()
  const queued=view()
  step(9)
  const active=view()
  assert.equal(active.plan.ammo,held.plan.ammo)
  step(30)
  for(const hint of [held,queued,active])compareBurst(shots,hint,[v])
  assert.ok(shots.get(v).loss<g.practice.combo.total)
})

test('Point-blank waves spend shields once and respect Dread triggering Shroud or Ice Armor',()=>{
  for(const defense of [{},{shroud:3},{iceArmor:true},{shield:150,shieldUntil:4},{hp:730}]){
    const {g,u,v,step,view,release}=recast()
    // Isolate the radial contacts. Equip real items so Dread's gear
    // refresh preserves the HP pool and the control-triggered barrier.
    g.feathers=[]
    v.gold=5000
    assert.ok(purchase(v,indexOf(defense.iceArmor?1341:1311)))
    Object.assign(v,{x:u.x,y:u.y,hp:v.max})
    if(!defense.iceArmor)Object.assign(v,defense)
    const before={x:v.x,y:v.y,hp:v.hp,shield:v.shield,shroud:v.shroud}
    const held=view(),mark=held.contacts.get(v),shots=recordBurst(g,u)
    assert.deepEqual({x:v.x,y:v.y,hp:v.hp,shield:v.shield,shroud:v.shroud},before)
    if(defense.hp)assert.equal(mark.label,'Fear 0.5s · KO')
    else assert.equal(mark.hits.length,86)
    if(defense.shroud)assert.equal(mark.count,0)
    if(defense.shield)assert.equal(mark.absorbed,150)
    release()
    step(30)
    compareBurst(shots,held,[v])
  }
})

test('A defeated blocker exposes a target outside the fear radius to later radial shots',()=>{
  const {g,u,v,view,release,step}=recast()
  v.y=u.y+8
  const m=Object.assign(g.add(1,'minion',{x:u.x,y:u.y+4},500,1,1),{hp:20,speed:0,lane:u.lane})
  const hidden=view(new Set([m]))
  const held=view(),shots=recordBurst(g,u)
  assert.equal(held.contacts.get(m).label,'KO · −20 HP')
  assert.equal(held.contacts.get(v).fear,undefined)
  assert.equal(held.contacts.get(v).count,hidden.contacts.get(v).count)
  assert.equal(held.hint,'Dread in 0.5s · 0 heroes')
  release()
  step(30)
  compareBurst(shots,held,[m,v])
})

function crossingRunner(){
  const scene=practice()
  const {g,v,i,step}=scene
  i.preview=null
  v.y=51
  g.practice.ai=true
  g.settings.autoAttack=false
  g.settings.groupAim=false
  g.settings.portraits=true
  g.bot=(e,dt)=>{if(e===v)g.walk(v,{x:0,y:-1},dt)}
  step(6)
  return scene
}

test('a tap leads the first spread across a runner while drags and portrait picks remain exact',()=>{
  const {g,u,v,i,step,record,view}=crossingRunner()
  const aim=()=>g.resolveCast(u,2).v
  g.settings.leadAim=false
  const direct=i.preview=aim()
  g.settings.leadAim=true
  assert.ok(!view().contacts.has(v))
  const state=()=>[g.seed,g.time,u.mana,u.face,u.x,u.y,u.runDistance,v.x,v.y,v.hp,v.observed,g.feathers.length]
  const before=state()
  const lead=i.preview=aim()
  const predicted=ticks(view().contacts.get(v))
  assert.equal(predicted.length,12)
  assert.ok(lead.y<-.6)
  assert.deepEqual(state(),before)
  assert.ok(g.lockHero(v))
  assert.deepEqual(aim(),lead)
  assert.deepEqual(g.resolveCast(u,2,direct).v,direct)
  const portrait=g.resolveCast(u,2,null,v).v
  assert.deepEqual([portrait.x,portrait.y],[direct.x,direct.y])
  i.preview=null
  assert.ok(requestSkill(g,2))
  assert.deepEqual(u.volley.direction,lead)
  const actual=record()
  step(65)
  assert.deepEqual(actual.get(v),predicted)
  assert.deepEqual(u.volley.direction,lead)
})

test('a queued tap includes recovery and the unlocking walk in the first spread',()=>{
  for(const walk of [0,1])for(const wait of [5,9]){
    const {g,u,v,i,step,record,view}=crossingRunner()
    i.move={x:walk,y:0}
    u.silence=(6+wait)/tickRate
    assert.ok(requestSkill(g,2))
    const held=view(),predicted=ticks(held.contacts.get(v))
    assert.ok(predicted.length>=10)
    assert.equal(i.bufferedSkill.aim,null)
    step(wait)
    const {x,y}=held.plan.direction
    assert.ok(Math.hypot(x-u.volley.direction.x,y-u.volley.direction.y)<1e-8)
    const actual=record()
    step(65)
    assert.deepEqual(actual.get(v),predicted)
  }
})

test('a visible soldier changes the best lead without revealing a hidden blocker',()=>{
  const {g,u,v,i,step,record,view}=crossingRunner()
  const aim=()=>g.resolveCast(u,2).v
  const clear=aim()
  const m=Object.assign(g.add(1,'minion',{x:53,y:48},5000,1,1),{speed:0,lane:u.lane})
  i.preview=clear
  assert.equal(view().contacts.get(v).count,4)
  const concealed=g.concealed.bind(g)
  g.concealed=(e,...args)=>e===m||concealed(e,...args)
  assert.deepEqual(aim(),clear)
  g.concealed=concealed
  i.preview=aim()
  assert.equal(view().contacts.get(v).count,8)
  i.preview=null
  assert.ok(requestSkill(g,2))
  const actual=record()
  step(65)
  assert.equal(actual.get(v).length,8)
})

test('a stale or interrupted stride cannot move the tap off the present position',()=>{
  const {g,u,v}=crossingRunner()
  const aim=()=>g.resolveCast(u,2).v
  g.settings.leadAim=false
  const {x,y}=aim()
  g.settings.leadAim=true
  for(const [obj,key,value] of [[v.observed,'life',v.life+1],[v.observed,'at',g.time-.2],[v,'stun',g.time+1]]){
    const old=obj[key]
    obj[key]=value
    assert.deepEqual(aim(),{x,y})
    obj[key]=old
  }
})

test('a queued tie keeps the direct bearing at release, even if the target has moved',()=>{
  const {g,u,v,i,step,view,record}=practice()
  i.preview=null
  Object.assign(v,{x:u.x+3,y:51})
  g.practice.ai=true
  g.settings.autoAttack=false
  g.bot=(e,dt)=>{if(e===v)g.walk(v,{x:1,y:0},dt)}
  step(6)
  u.silence=13/tickRate
  assert.ok(requestSkill(g,2))
  const held=view()
  step(7)
  const {x,y}=held.plan.direction
  assert.ok(Math.hypot(x-u.volley.direction.x,y-u.volley.direction.y)<1e-8)
  const actual=record()
  step(65)
  assert.deepEqual(actual.get(v),ticks(held.contacts.get(v)))
})

test('an overlapping target uses the last facing and cannot hit a hero off the ray',()=>{
  for(const wait of [0,6]){
    const {g,u,v,i,step,record,view}=practice(true)
    i.preview=null
    g.settings.leadAim=!wait
    Object.assign(v,{x:u.x,y:u.y})
    u.silence=wait/tickRate
    assert.ok(requestSkill(g,2))
    if(wait){
      assert.deepEqual(view().plan.direction,{x:1,y:0})
      step(wait)
    }
    assert.deepEqual(u.volley.direction,{x:1,y:0})
    v.y+=11
    const actual=record()
    step(65)
    assert.ok(!actual.has(v))
  }
})

function splitLane(){
  const scene=practice(true)
  const {g,u,v,b,c,i}=scene
  Object.assign(v,{x:u.x+14,hp:1000})
  Object.assign(b,{x:u.x+15,y:52.5,hp:9000,max:10000})
  c.hp=0
  Object.assign(g.settings,{target:'weak',leadAim:false,autoAttack:false,portraits:true})
  i.preview=null
  return scene
}

test('Group aim adds two hits without trading away the chosen hero, including a queued tap',()=>{
  for(const wait of [0,5]){
    const {g,u,v,b,i,view,step,record}=splitLane()
    const aim=()=>{
      const {v:direction,target}=g.resolveCast(u,2)
      i.preview=direction
      i.castTarget=target
      return view()
    }
    const counts=guide=>[v,b].map(e=>guide.contacts.get(e)?.count??0)
    g.settings.groupAim=false
    assert.deepEqual(counts(aim()),[11,0])
    // Turning further would add a third hit at the expense of Arthur.
    i.preview={x:Math.cos(.032),y:Math.sin(.032)}
    assert.deepEqual(counts(view()),[10,3])
    g.settings.groupAim=true
    const state=()=>[g.seed,g.time,u.mana,u.x,u.y,v.hp,b.hp,g.feathers.length]
    const before=state()
    const held=aim()
    assert.deepEqual(state(),before)
    assert.equal(i.castTarget,v)
    assert.deepEqual(counts(held),[11,2])
    assert.equal(held.hint,'Next 15 arrows · 13 hits · 2 heroes')
    assert.equal(held.contacts.get(v).color,'#ffda72')
    assert.equal(held.contacts.get(b).color,'#97ffea')
    i.preview=i.castTarget=null
    if(wait)u.silence=wait/tickRate
    assert.ok(requestSkill(g,2))
    const guide=wait?view():held
    assert.deepEqual(counts(guide),[11,2])
    assert.equal(guide.contacts.get(v).color,'#ffda72')
    step(wait)
    assert.deepEqual(u.volley.direction,guide.plan.direction)
    const actual=record()
    step(75)
    for(const e of [v,b])assert.deepEqual(actual.get(e),ticks(guide.contacts.get(e)))
  }
})

test('Group aim leaves locked heroes, portrait taps and manual headings alone',()=>{
  const {g,u,v}=splitLane()
  assert.ok(g.resolveCast(u,2).v.y>0)
  assert.equal(g.resolveCast(u,2,null,v).v.y,0)
  assert.deepEqual(g.resolveCast(u,2,east).v,east)
  assert.ok(g.lockHero(v))
  assert.equal(g.resolveCast(u,2).v.y,0)
})

test('Only a visible, vulnerable second hero past the lane screen can justify a turn',()=>{
  const {g,u,b}=splitLane()
  const aim=()=>g.resolveCast(u,2).v
  const clear=aim()
  assert.ok(clear.y>0)
  const concealed=g.concealed.bind(g)
  g.concealed=(e,...args)=>e===b||concealed(e,...args)
  assert.equal(aim().y,0)
  g.concealed=concealed
  g.practice.guard.add(b)
  assert.equal(aim().y,0)
  g.practice.guard.delete(b)
  b.invulnerable=5
  assert.equal(aim().y,0)
  b.invulnerable=0
  const m=Object.assign(g.add(1,'minion',{x:57,y:51.8},5000,1,1),{speed:0,lane:u.lane})
  assert.equal(aim().y,0)
  g.concealed=(e,...args)=>e===m||concealed(e,...args)
  assert.deepEqual(aim(),clear)
})

test('Group and Lead combine on a strafing Pair and preserve the priority runner',()=>{
  const {g,u,step,view,record}=practice()
  placeTargets(g,'pair','strafe')
  const [,a,b]=g.heroes,i=g.input
  Object.assign(g.settings,{target:'weak',autoAttack:false,groupAim:false})
  i.shape=shape(u.hero,2)
  step(3)
  const lead=g.resolveCast(u,2)
  assert.equal(lead.target,b)
  i.preview=lead.v
  assert.equal(view().contacts.get(b).count,12)
  assert.ok(!view().contacts.has(a))
  g.settings.groupAim=true
  const group=g.resolveCast(u,2)
  assert.equal(group.target,b)
  i.preview=group.v
  const guide=view()
  assert.equal(guide.contacts.get(b).count,13)
  assert.equal(guide.contacts.get(a).count,1)
  i.preview=null
  assert.ok(requestSkill(g,2))
  const actual=record()
  step(70)
  for(const e of [a,b])assert.equal(actual.get(e).length,guide.contacts.get(e).count)
})

test('a completed sidestep shifts the opening spread once, including through a short queue',()=>{
  for(const wait of [0,4]){
    const {g,u,v,i,view,step,cast,record}=practice()
    Object.assign(v,{x:u.x+4,y:u.y-1.25})
    u.silence=wait/tickRate
    assert.equal(view().contacts.get(v).count,3)
    i.flick={x:0,y:1}
    // A step before cast lacks the wing movement bonus.
    const shown=view(),hits=ticks(shown.contacts.get(v))
    assert.equal(hits.length,wait?1:0)
    cast()
    if(wait)assert.equal(view().hint,shown.hint)
    i.move=i.flick
    i.flick=undefined
    step(1)
    i.move={x:0,y:0}
    if(wait)step(wait-1)
    const actual=record()
    step(75)
    assert.deepEqual(actual.get(v)??[],hits)
    assert.ok(u.y>50&&u.y<50.2)
  }
})

test('first contact slows later launches from Sprint or Divine Wind even against a shield',()=>{
  for(const sprint of [true,false])for(const dy of [-.75,-.5,0,.5,.75]){
    const {g,u,v,i,view,step,cast,record}=practice()
    if(sprint)u.sprintUntil=5
    else u.boots=1426
    i.move=east
    Object.assign(v,{x:u.x+10,y:u.y+dy,shield:2000,shieldUntil:4})
    const before=[u.lastFight,u.x,u.y,v.shield,g.seed]
    const mark=view().contacts.get(v)
    assert.deepEqual([u.lastFight,u.x,u.y,v.shield,g.seed],before)
    cast()
    const actual=record()
    step(75)
    assert.deepEqual(actual.get(v),ticks(mark))
    assert.ok(v.shield<2000&&v.hp===v.max)
  }
})

test('Burst projects a flick to the edge of Dread and stops after that step',()=>{
  for(const gap of [.05,.25]){
    const {u,v,i,step,view,release}=recast()
    v.y=u.y+burst.dread+gap
    i.flick={x:0,y:1}
    const held=view()
    assert.equal(!!held.contacts.get(v)?.fear,gap===.05)
    release()
    assert.deepEqual(view().plan.center,held.plan.center)
    i.move=i.flick
    i.flick=undefined
    step(1)
    i.move={x:0,y:0}
    assert.deepEqual({x:u.x,y:u.y},held.plan.center)
    step(14)
    assert.equal(!!v.dread,gap===.05)
  }
})

test('tap and queue lead Nimbus across the lane without steering a drag or altering the flight',()=>{
  for(const wait of [0,5]){
    const {g,u,v,i,step,view,record}=practice(false,167)
    Object.assign(v,{x:38,y:56,recall:6})
    linearFlight(v,g.time+.65)
    const before=structuredClone(v.nimbus)
    g.settings.leadAim=false
    const direct=i.preview=g.resolveCast(u,2).v
    assert.equal(view().contacts.size,0)
    g.settings.leadAim=true
    assert.equal(view().contacts.size,0)
    assert.deepEqual(g.resolveCast(u,2,direct).v,direct)
    u.silence=wait/tickRate
    if(wait){
      i.preview=null
      assert.ok(requestSkill(g,2))
    }else i.preview=g.resolveCast(u,2).v
    const held=view(),hits=ticks(held.contacts.get(v))
    assert.equal(hits.length,15)
    assert.equal(hits[0],wait?34:30)
    assert.ok(held.plan.direction.y<0&&direct.y>0)
    assert.equal(view(new Set([v])).contacts.size,0)
    assert.deepEqual(v.nimbus,before)
    if(wait)step(wait)
    else{
      i.preview=null
      assert.ok(requestSkill(g,2))
    }
    const {x,y}=u.volley.direction
    assert.ok(Math.hypot(x-held.plan.direction.x,y-held.plan.direction.y)<1e-8)
    const actual=record()
    step(65)
    assert.deepEqual(actual.get(v),hits)
  }
})

test('manual volleys follow visible flight through Shroud and ground a shielded rider on contact',()=>{
  for(const guard of ['shield','shroud','immune']){
    const {g,v,view,step,cast,record}=practice(false,167)
    g.settings.leadAim=false
    Object.assign(v,{x:43,y:56,recall:6})
    linearFlight(v,g.time+.65)
    if(guard==='shroud')v.shroud=4
    else if(guard==='immune')v.invulnerable=1.26
    else Object.assign(v,{shield:5000,shieldUntil:5})
    const held=view(),hits=ticks(held.contacts.get(v))
    assert.equal(hits.length,guard==='shield'?15:2)
    assert.equal(held.trails[0].target,v)
    assert.equal(held.contacts.get(v).loss,0)
    cast()
    const actual=record()
    step(26)
    assert.deepEqual(ticks(view().contacts.get(v)),hits)
    step(40)
    assert.deepEqual(actual.get(v),hits)
    assert.equal(!!v.nimbus,guard!=='shield')
  }
})

test('Burst rechecks the last safe Nimbus landing before simultaneous rays',()=>{
  for(const guard of ['shield','shroud']){
    const {g,u,v,step,view,release}=recast(30,167)
    Object.assign(v,{x:55,y:56,recall:7})
    linearFlight(v,g.time+.55)
    if(guard==='shroud')v.shroud=4
    else Object.assign(v,{shield:5000,shieldUntil:5})
    const before=structuredClone(v.nimbus)
    const held=view(),shots=recordBurst(g,u)
    assert.deepEqual(ticks(held.contacts.get(v)),guard==='shield'?[54]:[54,54,54])
    assert.deepEqual(v.nimbus,before)
    release()
    step(14)
    const live=view()
    step(20)
    compareBurst(shots,held,[v])
    compareBurst(shots,live,[v])
    assert.equal(!!v.nimbus,guard!=='shield')
  }
})

test('a rider entering Dread flees from the contact point before the later waves',()=>{
  const {g,u,v,step,view,release}=recast(30,167)
  Object.assign(v,{x:43,y:52,recall:7})
  assert.ok(rideNimbus(v,g.time-.4))
  const held=view(),shots=recordBurst(g,u)
  assert.equal(held.contacts.get(v).fear,.5)
  assert.equal(held.trails[0].inside,true)
  assert.deepEqual(ticks(held.contacts.get(v)),[47,47,49,49,49,52,52])
  release()
  step(15)
  assert.equal(v.fearUntil,2)
  assert.equal(v.nimbus,null)
  step(18)
  compareBurst(shots,held,[v])
})
