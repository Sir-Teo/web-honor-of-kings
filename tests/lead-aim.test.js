import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {restoreSettings} from '../web/settings.js'
import {shape,areaLanding} from '../web/aim.js'
import {areaHighlights,groundDelay,groundPoint} from '../web/area-aim.js'
import {icePreview} from '../web/ice-forecast.js'
import {placeTargets,practiceCommand,practiceTeleport,changePracticeHero,targetSpots} from '../web/practice.js'
import {startEnemyCast} from '../web/practice-cast.js'
import {open,clearLine} from '../web/nav.js'
import {brush} from '../web/vision.js'
import {requestSkill} from '../web/skill-buffer.js'

const hero=id=>heroes.find(h=>h.id===id)
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const point=({x,y})=>({x,y})
function advance(g,n){while(n-->0)g.tick(1/30)}
function training(id=152,formation='solo',motion='strafe'){
  const g=new Match(hero(id),{leadAim:true,portraits:true},null,heroes,null,'Standard',null,hero(166))
  assert.ok(placeTargets(g,formation,motion))
  const [u,v]=g.heroes
  function aim(i=1,...args){
    const r=g.resolveCast(u,i,...args)
    return areaLanding(u,shape(u.hero,i),r.v,r.range)
  }
  return {g,u,v,aim}
}

test('lead is optional and recognizes exactly the eight delayed ground placements',()=>{
  for(const on of [false,true])assert.equal(restoreSettings({leadAim:on}).leadAim,on)
  assert.equal(restoreSettings().leadAim,false)
  assert.equal(restoreSettings({leadAim:'true'}).leadAim,false)
  const list=[]
  for(const h of heroes)for(let i=0;i<3;i++)if(groundDelay(h,shape(h,i))>0)list.push([h.id,i])
  assert.deepEqual(list.sort(),[[106,1],[110,0],[112,0],[117,1],[152,0],[152,1],[152,2],[169,1]])
})

test('all eight placements match the first live contact on a moving hero',()=>{
  for(const [id,i] of [[106,1],[110,0],[112,0],[117,1],[152,0],[152,1],[152,2],[169,1]]){
    const {g,u,v,aim}=training(id)
    if(id===117)Object.assign(u,{x:50.4,y:49.6})
    advance(g,6)
    const spec=shape(u.hero,i),delay=groundDelay(u.hero,spec)
    const before=[g.seed,v.hp,v.x,v.y,v.observed.at,u.mana,u.face]
    const p=aim(i)
    assert.ok(distance(p,u)<=spec.reach+1e-8)
    if(spec.fixed)assert.ok(Math.abs(distance(p,u)-spec.reach)<1e-8)
    const guess=groundPoint(g,v,delay)
    const marks=[],paths=[]
    areaHighlights(g,spec,p,new Set(),e=>marks.push(e),(e,to,inside)=>paths.push([e===v,to,inside]))
    assert.ok(marks.length===1&&marks[0]===v)
    assert.deepEqual(paths,[[true,guess,true]])
    assert.deepEqual([g.seed,v.hp,v.x,v.y,v.observed.at,u.mana,u.face],before)
    const hp=v.hp
    assert.ok(g.cast(u,i))
    for(let j=0;j<45&&v.hp===hp;j++)advance(g,1)
    assert.ok(v.hp<hp,u.hero.name)
    assert.ok(distance(v,p)<=spec.width)
    assert.ok(distance(v,guess)<.2)
    if(id===169)assert.ok(distance(v,p)<=spec.inner)
  }
})

test('the ground marker and tap lead both include the lock before a queued placement',()=>{
  for(const [id,i] of [[106,1],[110,0],[112,0],[117,1],[152,0],[152,1],[152,2],[169,1]]){
    const {g,u,v,aim}=training(id)
    if(id===117)Object.assign(u,{x:50.4,y:49.6})
    advance(g,6)
    const spec=shape(u.hero,i)
    const immediate=aim(i)
    u.stun=g.time+.11
    const center=aim(i)
    const guess=groundPoint(g,v,groundDelay(u.hero,spec)+4/30)
    let mark
    areaHighlights(g,spec,center,new Set(),()=>{},(e,to)=>{if(e===v)mark=to})
    assert.deepEqual(mark,guess,u.hero.name)
    if(!spec.fixed)assert.ok(distance(center,immediate)>0,u.hero.name)
    assert.ok(requestSkill(g,i))
    const hp=v.hp
    for(let n=0;n<48&&v.hp===hp;n++)advance(g,1)
    assert.ok(v.hp<hp,u.hero.name)
    assert.ok(distance(v,guess)<.2,u.hero.name)
  }
})

test('a prison covers a continued run or an immediate stop and reports actual damage',()=>{
  for(const on of [false,true])for(const stop of [false,true]){
    const {g,u,v,aim}=training()
    g.settings.leadAim=on
    advance(g,6)
    const center=aim(),hp=v.hp
    assert.ok(distance(v,center)<=2.5)
    const r=g.resolveCast(u,1)
    Object.assign(g.input,{shape:shape(u.hero,1),preview:r.aim??{...r.v,distance:r.range},castTarget:v})
    const hits=icePreview(g,new Set())
    assert.equal(hits.length,1)
    assert.equal(icePreview(g,new Set([v])).length,0)
    assert.ok(g.cast(u,1))
    if(stop)delete g.practice.patrol
    advance(g,35)
    assert.equal(v.hp,hp)
    advance(g,1)
    assert.equal(hp-v.hp,on||stop?hits[0].hpLoss:0)
    assert.equal(v.frozen>g.time,on||stop)
  }
})

test('tap and lock use measured motion, while a portrait, a drag and a canceled aim keep their intent',()=>{
  const {g,u,v,aim}=training()
  advance(g,6)
  const tap=aim()
  assert.ok(distance(tap,v)>2)
  g.lockHero(v)
  assert.deepEqual(aim(),tap)
  assert.ok(distance(aim(1,null,v),v)<1e-8)
  assert.deepEqual(aim(1,{x:1,y:0,distance:5}),{x:u.x+5,y:u.y})
  const misses=[]
  areaHighlights(g,shape(u.hero,1),point(v),new Set(),()=>assert.fail(),(e,p,inside)=>misses.push(inside))
  assert.deepEqual(misses,[false])
  Object.assign(g.input,{preview:{x:1,y:0},shape:shape(u.hero,1),cancel:true})
  assert.equal(icePreview(g,new Set()),undefined)
})

test('no lead before two visible steps or after a stun, blink, turn, death or loss of sight',()=>{
  const {g,u,v,aim}=training()
  advance(g,2)
  assert.ok(distance(aim(),v)<1e-8)
  advance(g,1)
  assert.ok(distance(aim(),v)>2)
  const old=v.observed
  for(const patch of [{stun:4},{life:v.life+1},{x:v.x+2},{hiddenUntil:4},{observed:{...old,at:-1}}]){
    const key=Object.keys(patch)[0],value=v[key]
    Object.assign(v,patch)
    assert.ok(groundPoint(g,v,1.2)===v)
    v[key]=value
  }
  v.hiddenUntil=5
  const hidden=new Set([v])
  areaHighlights(g,shape(u.hero,1),v,hidden,()=>assert.fail(),()=>assert.fail())
  advance(g,1)
  assert.equal(v.observed,null)
  v.hiddenUntil=0
  advance(g,2)
  assert.ok(distance(aim(),v)<1e-8)
  advance(g,1)
  assert.ok(distance(aim(),v)>2)
  g.practice.patrol.routes.get(v.trainingSpot).index=1
  advance(g,1)
  assert.ok(distance(aim(),v)<1e-8)
  advance(g,1)
  assert.ok(aim().x>v.x)
})

test('all formations turn and return on clear ground with normal stride, slows and control',()=>{
  for(const key of Object.keys(targetSpots))for(const motion of ['strafe','advance']){
    const {g,v}=training(152,key,motion)
    const routes=g.practice.patrol.routes
    const targets=g.heroes.slice(1)
    const visits=targets.map(()=>new Set())
    for(let n=0;n<236;n++){
      advance(g,1)
      targets.forEach((e,i)=>{
        const route=routes.get(e.trainingSpot)
        visits[i].add(route.index)
        assert.ok(open(e.x,e.y)&&!brush(e)&&clearLine(...route.points),key)
        assert.ok(e.runDistance>0&&e.hp===e.max)
      })
    }
    assert.ok(visits.every(s=>s.size===2))
    const p=point(v)
    v.stun=g.time+.2
    advance(g,4)
    assert.deepEqual(point(v),p)
    v.stun=0
    v.slow=g.time+1
    const speed=g.walkSpeed(v)
    advance(g,2)
    assert.ok(speed<v.speed&&Math.abs(distance(p,v)-2*speed/30)<1e-6)
  }
})

test('replacing the opponent keeps its lane, conflicting commands end the patrol, and invalid commands do nothing',()=>{
  for(const action of ['ai','teleport','cast','clear','still']){
    const {g}=training()
    advance(g,5)
    assert.equal(placeTargets(g,'triangle','other'),false)
    assert.ok(changePracticeHero(g,hero(109),'flash',1))
    const v=g.heroes[1],p=point(v)
    advance(g,6)
    assert.ok(distance(v,p)>.5)
    if(action==='ai')practiceCommand(g,v,'ai')
    if(action==='teleport')assert.ok(practiceTeleport(g,52,47,v))
    if(action==='cast')assert.ok(startEnemyCast(g,0))
    if(action==='clear')assert.ok(placeTargets(g,'clear'))
    if(action==='still')assert.ok(placeTargets(g,'pair'))
    assert.equal(g.practice.patrol,undefined)
    const end=point(v)
    if(action!=='ai'){
      advance(g,5)
      assert.deepEqual(point(v),end)
    }
  }
})

test('a queued tap reacquires the target at release and a projected walk slides along a bank',()=>{
  const {g,u,v}=training()
  advance(g,6)
  u.stun=g.time+.1
  requestSkill(g,1)
  assert.ok(g.input.bufferedSkill)
  advance(g,40)
  assert.ok(v.frozen>g.time)
  Object.assign(v,{x:54.2,y:48,stun:0,frozen:0,observed:{at:g.time,life:v.life,dx:Math.SQRT1_2,dy:Math.SQRT1_2,speed:5}})
  const p=groundPoint(g,v,1.2)
  assert.ok(open(p.x,p.y)&&distance(v,p)<5.9&&distance(v,p)>1)
})

test('group placement follows three visible runners and preserves the lock when aiming at just one',()=>{
  const {g,u,v,aim}=training(152,'triangle')
  advance(g,6)
  g.settings.groupAim=true
  const group=aim()
  const marks=[]
  areaHighlights(g,shape(u.hero,1),group,new Set(),e=>marks.push(e))
  assert.equal(marks.length,3)
  g.lockHero(v)
  const priority=aim()
  assert.ok(distance(priority,group)>1)
  assert.ok(distance(priority,v)<=2.5)
  g.lockHero(null)
  assert.ok(g.cast(u,1))
  advance(g,36)
  assert.ok(g.heroes.slice(1).every(e=>e.frozen>g.time))
  assert.equal(g.practice.combo.targets.size,3)
})

test('a competitive tap keeps its priority, respects clipped reach and ignores a concealed runner',()=>{
  const g=new Match(hero(169),{leadAim:true,groupAim:true,target:'absolute'})
  const u=Object.assign(g.player,{x:50,y:50}),[a,b]=g.heroes.slice(5)
  const spec=shape(u.hero,1)
  const tap=()=>{
    const r=g.resolveCast(u,1)
    assert.ok(r.target===a)
    return areaLanding(u,spec,r.v,r.range)
  }
  for(const [i,v] of [a,b].entries()){
    Object.assign(v,{x:58,y:50+3*i,hp:500+100*i,revealed:10})
    v.observed={life:v.life,x:v.x,y:v.y,dx:1,dy:0,at:g.time,speed:3}
  }
  b.hiddenUntil=10
  b.revealed=0
  const center=tap()
  assert.ok(distance(center,u)<=spec.reach+1e-8)
  assert.ok(center.x>a.x)
  b.observed.dy=-1
  b.observed.dx=0
  assert.deepEqual(tap(),center)
  assert.equal(placeTargets(g,'solo','strafe'),false)
})

test('Shock and Awe can turn sideways to cover both sides of a close crossing',()=>{
  const {g,u,v,aim}=training(117)
  Object.assign(v,{x:u.x+2,y:u.y})
  v.observed={x:v.x,y:v.y,speed:6,dx:-1,dy:0,at:g.time,life:v.life}
  const spec=shape(u.hero,1),p=groundPoint(g,v,spec.delay)
  const center=aim()
  assert.ok(p.x<u.x)
  assert.ok(distance(center,p)<=spec.width&&distance(center,v)<=spec.width)
  assert.ok(Math.abs(distance(center,u)-spec.reach)<1e-8)
})
