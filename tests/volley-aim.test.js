import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {indexOf,purchase} from '../web/equipment.js'
import {flashLanding} from '../web/common.js'
import {shape,burst} from '../web/aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {volleyGuide} from '../web/volley-aim.js'
import {tickRate} from '../web/match-clock.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0,distance:6}
const ticks=mark=>mark?.hits.map(hit=>Math.round(hit.at*tickRate))??[]
function practice(line=false){
  const g=new Match(hero(110),{leadAim:true,groupAim:true},null,heroes,null,'Standard',null,hero(166))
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

function recast(frames=30){
  const scene=practice(),{g,u,v,i,cast,step}=scene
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
    assert.equal(view().contacts.has(v),false)
    i.move={x:0,y:1}
    u.silence=g.time+wait/tickRate
    const held=view()
    assert.equal(held.hint,wait?'Dread in 0.8s · 1 hero':'Dread in 0.5s · 1 hero')
    assert.equal(held.contacts.get(v).label,'Fear 0.5s')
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
    assert.equal(view().contacts.has(v),false)
    v.y=u.y+5
    const hit=view().contacts.get(v)
    assert.equal(hit.label,label)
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
    assert.equal(held.label,label)
    assert.equal(v.shroud,3)
    release()
    assert.equal(view().contacts.get(v).label,label)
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
    assert.equal(view().contacts.get(v)?.label,saved?'Immune':undefined)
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
  assert.equal(view().contacts.has(v),false)
  const before=u.x,landing=flashLanding(u,east)
  Object.assign(i,{shape:shape(u.hero,3,'flash'),preview:east})
  const projected=volleyGuide(g,new Set(),landing)
  assert.equal(projected.plan.center.x,landing.x)
  assert.ok(projected.contacts.has(v))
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
    assert.equal(view().contacts.has(v),sign>0)
    g.settings.leadAim=true
    const held=view()
    assert.equal(held.contacts.has(v),sign<0)
    assert.equal(held.trails[0].inside,sign<0)
    assert.equal(view(new Set([v])).trails.length,0)
    release()
    step(14)
    assert.ok(Math.abs(v.y-held.trails[0].p.y)<1e-7)
    step(1)
    assert.equal(!!v.dread,sign<0)
  }
})
