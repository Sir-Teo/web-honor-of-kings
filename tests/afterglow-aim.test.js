import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {afterglow} from '../web/aim.js'
import {blastGuide,blastPreview} from '../web/blast-aim.js'
import {groundPoint,areaHighlights} from '../web/area-aim.js'
import {skillRing} from '../web/skill-indicators.js'
import {castAreas} from '../web/ground-aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {houYiActions} from '../web/assets/hou-yi-actions.js'
import {dist} from '../web/kits.js'
import {tickRate} from '../web/match-clock.js'
import {blastSweep} from './blast-sweep.js'

const hero=id=>heroes.find(h=>h.id===id)
const point=({x,y})=>({x,y})
function aimAt(u,p){
  const distance=dist(u,p)
  return {x:(p.x-u.x)/distance,y:(p.y-u.y)/distance,distance}
}
function practice(form='pair',motion='still'){
  const g=new Match(hero(169),{leadAim:true,groupAim:true,portraits:true},null,heroes,null,'Standard',null,hero(166))
  assert.ok(placeTargets(g,form,motion))
  const [u,v,b]=g.heroes,i=g.input
  const guide=(hidden=new Set())=>blastGuide(g,hidden,blastPreview(g))
  function hold(aim=null){
    const r=g.resolveCast(u,1,aim)
    Object.assign(i,{preview:{...r.v,distance:r.range},shape:afterglow,castTarget:r.target})
    return guide()
  }
  function release(aim=null){
    i.preview=i.castTarget=null
    assert.ok(requestSkill(g,1,aim))
  }
  function step(n){while(n-->0)g.tick(1/tickRate)}
  return {g,u,v,b,i,guide,hold,release,step}
}

test('Pair keeps the APK cast point and both damage tiers from hold through the last warning tick',()=>{
  const {g,u,v,b,guide,hold,release,step}=practice()
  const {release:windup,warning,inner,outer}=houYiActions.afterglow
  const frames=Math.ceil((windup+warning)*tickRate/1000)
  const shown=hold(),{center}=shown.plan
  assert.equal(frames,23)
  assert.deepEqual(castAreas(g).map(a=>a.radius),[outer/1000,inner/1000])
  assert.equal(shown.hint,'Afterglow 0.8s · 30%/15% slow')
  assert.equal(shown.contacts.get(v).label,'Center · −576 HP')
  assert.equal(shown.contacts.get(b).label,'Rim · −288 HP')
  release()
  assert.deepEqual(u.afterglow.center,center)
  u.ranks[1]++
  u.bonus={attack:100}
  u.x+=.5
  for(let n=0;n<frames;n++){
    const before=guide()
    assert.equal(before.plan.at,frames/tickRate)
    assert.deepEqual(point(before.plan.center),center)
    assert.equal(!!before.plan.drawing,n<Math.ceil(windup*tickRate/1000))
    for(const target of [v,b]){
      const hit=before.contacts.get(target)
      assert.equal(hit.remaining,shown.contacts.get(target).remaining)
      assert.equal(hit.slow,shown.contacts.get(target).slow)
    }
    step(1)
  }
  assert.equal(guide(),undefined)
  for(const target of [v,b]){
    assert.equal(target.hp,shown.contacts.get(target).remaining)
    assert.equal(target.sunRate,shown.contacts.get(target).slow)
  }
})

test('a runner near either boundary is sampled before walking on the contact tick',()=>{
  for(const offset of [1.47,1.53,2.97,3.03]){
    const {g,u,v,guide,hold,release,step}=practice('solo','strafe')
    step(6)
    const {dx,dy,speed}=v.observed
    const reach=22*speed/tickRate-offset
    const aim=aimAt(u,{x:v.x+dx*reach,y:v.y+dy*reach})
    const shown=hold(aim),mark=shown.contacts.get(v)
    const marks=[]
    areaHighlights(g,afterglow,shown.plan.center,new Set(),(_,strong)=>marks.push(strong))
    assert.deepEqual(marks,offset<=3?[offset<=1.5]:[])
    assert.equal(!!mark,offset<=3)
    assert.equal(shown.trails[0].inside,!!mark)
    const hp=v.hp
    release(aim)
    step(22)
    assert.ok(dist(shown.trails[0].p,v)<1e-8)
    assert.equal(guide().contacts.get(v)?.label,mark?.label)
    step(1)
    assert.equal(v.hp,mark?.remaining??hp)
    assert.equal(v.sunRate,mark?.slow)
  }
})

test('steering through silence preserves a held or queued manual landing and both ground rings',()=>{
  const {g,u,i,hold,guide,release,step}=practice()
  u.silence=.27
  i.move={x:1,y:0}
  const aim={x:0,y:-1,distance:4}
  const {plan}=hold(aim)
  assert.ok(plan.origin.x>u.x)
  assert.equal(plan.at,32/tickRate)
  release(aim)
  for(let n=0;n<9;n++){
    assert.ok(i.bufferedSkill)
    assert.ok(dist(skillRing(g).origin,plan.origin)<1e-8)
    assert.ok(dist(guide().plan.center,plan.center)<1e-8)
    for(const area of castAreas(g))assert.ok(dist(area.point,plan.center)<1e-8)
    step(1)
  }
  assert.ok(dist(u.afterglow.center,plan.center)<1e-8)
  assert.equal(castAreas(g),undefined)
})

test('rechecking a queued tap drops hidden targets without changing the reservation',()=>{
  const {g,u,v,b,i,hold,guide,release,step}=practice()
  u.stun=.12
  const shown=hold()
  release()
  const q=i.bufferedSkill
  assert.deepEqual(guide().plan.center,shown.plan.center)
  b.hiddenUntil=5
  const next=guide(new Set([b]))
  assert.equal(next.contacts.size,1)
  assert.ok(next.contacts.has(v))
  assert.ok(dist(next.plan.center,v)<1e-8)
  assert.equal(i.bufferedSkill,q)
  assert.equal(q.aim,null)
  step(4)
  assert.deepEqual(u.afterglow.center,next.plan.center)
})

test('an interrupt stops a drawing cast but cannot move or erase a released field',()=>{
  for(const n of [7,8]){
    const {u,v,guide,release,step}=practice()
    release()
    step(n)
    u.silence=2
    const plan=guide()
    assert.equal(!!plan,n===8)
    const hp=v.hp
    step(23-n)
    assert.equal(v.hp,plan?.contacts.get(v).remaining??hp)
    assert.equal(guide(),undefined)
  }
})

test('magical damage, expiring shields, slow immunity and spell blocks are forecast independently',()=>{
  for(const [patch,label,slow] of [
    [{immune:2},'−576 HP',.3],[{indomitable:2},'−576 HP',0],
    [{invulnerable:2},'Immune',0],[{shroud:2},'Shroud',0],
    [{shield:700,shieldUntil:2},'Shielded',.3],[{shield:700,shieldUntil:.76},'−576 HP',.3],
    [{shield:100,shieldUntil:2},'−476 HP',.3],[{hp:15},'KO',0]
  ]){
    const {u,v,hold,release,step}=practice('solo')
    const aim=aimAt(u,v)
    Object.assign(v,patch)
    const hit=hold(aim).contacts.get(v)
    assert.equal(hit.label,'Center · '+label)
    assert.equal(hit.slow,slow)
    for(const key in patch)assert.equal(v[key],patch[key])
    release(aim)
    step(23)
    assert.equal(v.hp,hit.remaining,label)
    assert.equal(v.sunRate||0,slow,label)
  }
})

test('no contact labels leak through fog, canceled holds, unavailable casts or spectator mode',()=>{
  const {g,u,i,v,hold,guide}=practice('solo','strafe')
  hold()
  assert.equal(guide(new Set([v])).contacts.size,0)
  assert.equal(guide(new Set([v])).trails.length,0)
  for(const [obj,key,value] of [[i,'cancel',true],[g,'replay',true],[g,'botPlayer',true],[u,'mana',0],[u,'stun',1],[u.cd,1,1]]){
    const before=obj[key]
    obj[key]=value
    assert.equal(guide(),undefined,key)
    obj[key]=before
  }
  g.settings.leadAim=false
  assert.equal(groundPoint(g,v,.75),v)
})

test('breaking Angela’s beam shield before applying the slow respects separate immunity',()=>{
  for(const [shield,purifyUntil,rate] of [[100,0,.15],[400,0,0],[100,2,0]]){
    const {b,hold,release,step}=practice()
    Object.assign(b,{shield,shieldUntil:3,indomitable:3,purifyUntil})
    const hit=hold().contacts.get(b)
    assert.equal(hit.slow,rate)
    assert.equal(b.shield,shield)
    release()
    step(23)
    assert.equal(b.hp,hit.remaining)
    assert.equal(b.sunRate||0,rate)
  }
})

if(process.env.AFTERGLOW_SWEEP)blastSweep(169,1,afterglow,23,'afterglow','sunRate')

test('minion center and rim previews keep the released tiers and exclude hidden or protected targets',()=>{
  const {g,u,hold,guide,release,step}=practice('solo')
  const {center}=hold().plan
  const add=(offset,hp)=>Object.assign(g.add(1,'minion',{x:center.x,y:center.y+offset},1500,1,1),{speed:0,hp,lane:u.lane})
  const core=add(0,80),rim=add(2,1200),guard=add(1,60),outside=add(3.1,10)
  guard.invulnerable=10
  const shown=guide()
  assert.match(shown.description,/2 minions · 1 KO/)
  assert.equal(shown.contacts.get(core).label,'Center · KO')
  assert.match(shown.contacts.get(rim).label,/^Rim · −\d+ HP$/)
  assert.ok(!shown.contacts.has(guard)&&!shown.contacts.has(outside))
  assert.ok(!guide(new Set([core])).contacts.has(core))
  release()
  step(8)
  u.ranks[1]++
  for(const m of [core,rim])assert.deepEqual(guide().contacts.get(m),shown.contacts.get(m))
  step(15)
  assert.equal(core.hp,0)
  assert.equal(rim.hp,shown.contacts.get(rim).remaining)
  assert.equal(guard.hp,60)
  assert.equal(outside.hp,10)
})
