import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {blowfish} from '../web/projectiles.js'
import {blastGuide,blastPreview} from '../web/blast-aim.js'
import {areaHighlights} from '../web/area-aim.js'
import {skillRing} from '../web/skill-indicators.js'
import {castAreas} from '../web/ground-aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {lubanActions} from '../web/assets/luban-actions.js'
import {dist} from '../web/kits.js'
import {tickRate} from '../web/match-clock.js'
import {blastSweep} from './blast-sweep.js'
import {skillDetails} from '../web/skill-details.js'

const hero=id=>heroes.find(h=>h.id===id)
const point=({x,y})=>({x,y})
function aimAt(u,p){
  const distance=dist(u,p)
  return {x:(p.x-u.x)/distance,y:(p.y-u.y)/distance,distance}
}
function practice(form='pair',motion='still'){
  const g=new Match(hero(112),{leadAim:true,groupAim:true,portraits:true},null,heroes,null,'Standard',null,hero(166))
  assert.ok(placeTargets(g,form,motion))
  const [u,v,b]=g.heroes,i=g.input
  const guide=(hidden=new Set())=>blastGuide(g,hidden,blastPreview(g))
  function hold(aim=null){
    const r=g.resolveCast(u,0,aim)
    Object.assign(i,{preview:{...r.v,distance:r.range},shape:blowfish,castTarget:r.target})
    return guide()
  }
  function release(aim=null){
    i.preview=i.castTarget=null
    assert.ok(requestSkill(g,0,aim))
  }
  function step(n){while(n-->0)g.tick(1/tickRate)}
  return {g,u,v,b,i,guide,hold,release,step}
}

test('the skill card, landing circle and flight use the same single-grenade action',()=>{
  const {g,u,v,b,guide,hold,release,step}=practice()
  const {release:windup,flight,radius}=lubanActions.grenade
  const frames=(windup+flight)*tickRate/1000
  const shown=hold(),{center}=shown.plan
  assert.equal(frames,18)
  assert.ok(u.hero.skills[0][2].includes((windup+flight)/1000+'s'))
  assert.deepEqual(skillDetails(u,0,0),['624 damage','30% slow for 2s'])
  assert.deepEqual(skillDetails(u,2,0),['520 per bomb','25% slow for 1s'])
  assert.deepEqual(castAreas(g).map(a=>a.radius),[radius/1000])
  assert.equal(shown.hint,'Grenade 0.6s · 30% slow')
  assert.equal(shown.contacts.size,2)
  release()
  assert.deepEqual(u.grenadeCast.center,center)
  u.ranks[0]++
  u.bonus={attack:100}
  u.x+=.5
  for(let n=0;n<frames;n++){
    const before=guide()
    assert.equal(before.plan.at,frames/tickRate)
    assert.deepEqual(point(before.plan.center),center)
    assert.equal(!!before.plan.drawing,n<windup*tickRate/1000)
    for(const target of [v,b])assert.equal(before.contacts.get(target).label,'Reveal · −624 HP')
    step(1)
  }
  assert.equal(guide(),undefined)
  for(const target of [v,b]){
    assert.equal(target.hp,shown.contacts.get(target).remaining)
    assert.equal(target.grenadeRate,shown.contacts.get(target).slow)
    assert.equal(target.revealed,2.6)
  }
})

test('the splash edge uses the last visible step before impact',()=>{
  for(const offset of [2.45,2.55]){
    const {g,u,v,guide,hold,release,step}=practice('solo','strafe')
    step(6)
    const {dx,dy,speed}=v.observed
    const reach=17*speed/tickRate-offset
    const aim=aimAt(u,{x:v.x+dx*reach,y:v.y+dy*reach})
    const shown=hold(aim),mark=shown.contacts.get(v)
    const marks=[]
    areaHighlights(g,blowfish,shown.plan.center,new Set(),target=>marks.push(target))
    assert.deepEqual(marks,offset<=2.5?[v]:[])
    assert.equal(!!mark,offset<=2.5)
    assert.equal(shown.trails[0].inside,!!mark)
    const hp=v.hp
    release(aim)
    step(17)
    assert.ok(dist(shown.trails[0].p,v)<1e-8)
    assert.equal(guide().contacts.get(v)?.label,mark?.label)
    step(1)
    assert.equal(v.hp,mark?.remaining??hp)
    assert.equal(v.grenadeRate,mark?.slow)
  }
})

test('the queued cast follows steering through silence and ignores hidden contacts',()=>{
  const {g,u,v,i,hold,guide,release,step}=practice()
  u.silence=.27
  i.move={x:1,y:0}
  const aim=aimAt(u,v),{plan}=hold(aim)
  assert.ok(plan.origin.x>u.x)
  assert.equal(plan.at,27/tickRate)
  release(aim)
  for(let n=0;n<9;n++){
    assert.ok(i.bufferedSkill)
    assert.ok(dist(skillRing(g).origin,plan.origin)<1e-8)
    assert.ok(dist(castAreas(g)[0].point,plan.center)<1e-8)
    assert.ok(!guide(new Set([v])).contacts.has(v))
    step(1)
  }
  assert.ok(dist(u.grenadeCast.center,plan.center)<1e-8)
})

test('the Strafe warning leaves the burst intact until the cast, and only windup can be interrupted',()=>{
  for(const n of [2,3]){
    const {g,u,v,guide,hold,release,step}=practice('solo')
    u.barrage=true
    g.attack(u,v)
    const motion=u.swingMotion
    assert.equal(hold().hint,'Grenade 0.6s · Stops Strafe')
    assert.equal(u.swingMotion,motion)
    release()
    assert.ok(!u.swingMotion&&u.barrage)
    step(n)
    u.silence=2
    const plan=guide()
    assert.equal(!!plan,n===3)
    const hp=v.hp
    step(18-n)
    assert.equal(v.hp,plan?.contacts.get(v).remaining??hp)
  }
})

test('spell blocks, physical immunity and control immunity affect different parts of the grenade',()=>{
  for(const [patch,label,slow] of [
    [{immune:2},'Reveal · Immune',.3],[{indomitable:2},'Reveal · −624 HP',0],
    [{invulnerable:2},'Immune',0],[{shroud:2},'Shroud',0],
    [{shield:700,shieldUntil:2},'Reveal · Shielded',.3],
    [{shield:700,shieldUntil:.6},'Reveal · −624 HP',.3],
    [{shield:100,shieldUntil:2},'Reveal · −524 HP',.3]
  ]){
    const {u,v,hold,release,step}=practice('solo')
    const aim=aimAt(u,v)
    Object.assign(v,patch)
    const hit=hold(aim).contacts.get(v)
    assert.equal(hit.label,label)
    assert.equal(hit.slow,slow)
    for(const key in patch)assert.equal(v[key],patch[key])
    release(aim)
    step(18)
    assert.equal(v.hp,hit.remaining,label)
    assert.equal(v.grenadeRate||0,slow,label)
    assert.equal(v.revealed>0,label.startsWith('Reveal'),label)
  }
})

test('an earlier Air Support hit consumes shields or activates Shroud before the grenade',()=>{
  for(const [patch,label] of [[{shield:650,shieldUntil:2},'Reveal · −494 HP'],[{shroud:2},'Immune']]){
    const {g,u,v,hold,guide,release,step}=practice('solo')
    Object.assign(v,patch)
    assert.ok(g.cast(u,2,aimAt(u,v)))
    step(7)
    const hit=hold().contacts.get(v)
    assert.equal(hit.label,label)
    release()
    step(3)
    assert.equal(guide().contacts.get(v).label,label)
    step(15)
    assert.equal(v.hp,hit.remaining)
    assert.equal(v.grenadeRate||0,hit.slow)
  }
})

test('A falling Air Support shell changes grenade coverage before the runner actually slows',()=>{
  // On the same route the second rank keeps Arthur inside a grenade
  // aimed one unit behind him. Only the last rank catches him at 1.2.
  for(const [rank,offset,blocked,caught] of [
    [1,.55,false,true],[1,.55,true,false],[1,1,false,false],[2,1,false,true],
    [2,1.2,false,false],[3,1.2,false,true],[3,1.2,true,false]
  ]){
    const {g,u,v,step,hold,guide,release}=practice('solo')
    u.ranks[2]=rank
    g.settings.autoAttack=false
    g.practice.ai=true
    g.bot=(e,dt)=>{if(e===v&&g.time>.6)g.walk(e,{x:0,y:-1},dt)}
    Object.assign(v,{x:u.x+3,y:u.y-3.75,revealed:5,indomitable:blocked?2:0})
    assert.ok(g.cast(u,2,{x:1,y:0}))
    step(21)
    const aim=aimAt(u,{x:v.x,y:v.y+offset})
    const first=hold(aim),hp=v.hp,seed=g.seed
    const marks=[]
    areaHighlights(g,blowfish,first.plan.center,new Set(),e=>marks.push(e))
    assert.equal(first.contacts.has(v),caught)
    assert.equal(marks.includes(v),caught)
    assert.equal(g.seed,seed)
    assert.ok(!v.bombSlow)
    release(aim)
    for(let i=0;i<18;i++){
      const prediction=guide()
      assert.equal(prediction.contacts.has(v),caught)
      if(caught)assert.equal(prediction.contacts.get(v).remaining,first.contacts.get(v).remaining)
      step(1)
    }
    assert.equal(v.hp,caught?first.contacts.get(v).remaining:hp-(520+260*(rank-1)))
    assert.equal(!!v.grenadeSlow,caught)
  }
})

if(process.env.GRENADE_SWEEP)blastSweep(112,0,blowfish,18,'grenadeCast','grenadeRate')

test('Grenade shades a visible wave once across hold, draw and flight, respecting armor and immunity',()=>{
  const {g,u,hold,guide,release,step}=practice('solo')
  const {center}=hold().plan
  const add=(offset,hp)=>Object.assign(g.add(1,'minion',{x:center.x,y:center.y+offset},1800,1,1),{
    speed:0,hp,lane:u.lane,baseDefense:{armor:340,resist:0}
  })
  const low=add(-1,60),high=add(1,1500),immune=add(0,30)
  immune.immune=10
  const shown=guide()
  assert.match(shown.description,/2 minions · 1 KO/)
  assert.equal(shown.contacts.get(low).label,'Grenade · KO')
  assert.ok(!shown.contacts.has(immune))
  assert.ok(!guide(new Set([low])).contacts.has(low))
  release()
  step(1)
  const expected=shown.contacts.get(high).remaining
  assert.equal(guide().contacts.get(high).remaining,expected)
  step(2)
  u.ranks[0]++
  assert.equal(guide().contacts.get(high).remaining,expected)
  step(15)
  assert.equal(high.hp,expected)
  assert.equal(low.hp,0)
  assert.equal(immune.hp,30)
  assert.ok(immune.grenadeSlow>g.time)
})

test('Air Support can set up a grenade KO or take it first without changing the live wave',()=>{
  const {g,u,v,hold,guide,release,step}=practice('solo')
  assert.ok(g.cast(u,2,aimAt(u,v)))
  step(7)
  const {center}=g.bombs[0]
  const add=hp=>Object.assign(g.add(1,'minion',center,2000,1,1),{hp,lane:u.lane,speed:0})
  const first=add(10),combo=add(800),survivor=add(1900)
  const shown=hold(aimAt(u,center))
  assert.equal(shown.contacts.has(first),false)
  assert.equal(shown.contacts.get(combo).label,'Grenade · KO')
  assert.equal(first.hp,10)
  assert.equal(combo.hp,800)
  release(aimAt(u,center))
  step(15)
  assert.equal(first.hp,0)
  assert.ok(combo.hp>0&&combo.hp<800)
  assert.equal(guide().contacts.get(combo).label,'Grenade · KO')
  step(3)
  assert.equal(combo.hp,0)
  assert.equal(survivor.hp,shown.contacts.get(survivor).remaining)
})

test('The grenade preview lets a runner regain speed after an earlier slow expires',()=>{
  const {g,u,v,step,hold,release}=practice('solo')
  g.settings.autoAttack=false
  g.practice.ai=true
  g.bot=(e,dt)=>{if(e===v)g.walk(e,{x:0,y:-1},dt)}
  Object.assign(v,{x:u.x+3,y:u.y-3,revealed:5,bombSlow:8/tickRate,bombRate:.35})
  step(4)
  const hp=v.hp,aim=aimAt(u,{x:v.x,y:v.y+.65})
  const shown=hold(aim)
  assert.ok(!shown.contacts.has(v))
  const p=shown.trails.find(t=>t.target===v).p
  release(aim)
  step(17)
  assert.ok(dist(p,v)<1e-7)
  step(1)
  assert.equal(v.hp,hp)
})
