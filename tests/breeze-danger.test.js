import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {qiaoActions} from '../web/assets/qiao-actions.js'
import {dist} from '../web/kits.js'
import {tickRate} from '../web/match-clock.js'
import {groundWarning,spellLanding} from '../web/ground-danger.js'
import {blastLabel} from '../web/blast-danger.js'
import {flashLanding} from '../web/common.js'
import {landingGuide} from '../web/flash-danger.js'
import {incomingFire,incomingHits} from '../web/team-aid.js'
import {shroudThreat} from '../web/defensive-skills.js'
import {evadeSpell} from '../web/bot-combat.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},west={x:-1,y:0}
const {warning,release,delay,active,radius}=qiaoActions.wind
const frames=ms=>Math.ceil(ms*tickRate/1000)
const start=frames(warning),detach=frames(release),first=frames(release+delay),last=first+frames(active)-1

function scene(offset=0,x=50,y=50){
  const g=new Match(hero(167),{autoAttack:false},null,heroes,null,'Standard',null,hero(106))
  const [u,a]=g.heroes
  Object.assign(a,{x:x-6,y,revealed:30})
  Object.assign(u,{x:x+offset,y,common:'flash'})
  g.bot=g.defend=()=>{}
  const cast=()=>assert.ok(g.cast(a,1,{...east,distance:6}))
  const step=(n=1)=>{while(n-->0)g.tick(1/tickRate)}
  cast()
  return {g,u,a,cast,step}
}

test('the visible whirlwind predicts the first eligible scan, including late arrivals and near misses',()=>{
  assert.deepEqual([start,detach,first,last],[2,8,17,22])
  for(const [d,frame] of [[4,17],[4.5,20],[5,0]]){
    const {g,u,step}=scene(d)
    step(start-1)
    assert.equal(groundWarning(g),undefined)
    step()
    const [zone]=g.warnings
    assert.equal(zone.radius,radius/1000)
    g.input.move=west
    const before=[u.x,u.y,u.hp,g.seed,u.runDistance,zone.seen.size]
    const w=groundWarning(g)
    if(frame){
      assert.ok(w.entering&&!w.exit)
      assert.equal(w.at,frame/tickRate)
      assert.equal(blastLabel(u,w),'Breeze · Entering')
    }else assert.equal(w,undefined)
    assert.deepEqual([u.x,u.y,u.hp,g.seed,u.runDistance,zone.seen.size],before)
    step((frame||last)-start-1)
    if(frame){
      assert.ok(dist(u,w.route)<1e-8)
      assert.equal(groundWarning(g).at,w.at)
    }
    step()
    assert.equal(u.taken,frame?300:0)
    assert.equal(!!u.launchedUntil,!!frame)
    assert.equal(groundWarning(g),undefined)
  }
})

test('turns, lost vision and movement locks immediately change the entry forecast',()=>{
  const {g,u,step}=scene(4.5)
  step(start)
  g.input.move=west
  for(const [obj,key,value] of [[g.input,'move',east],[g.input,'attack',true],[u,'stun',1],[u,'windup',true],
    [g.settings,'shotWarnings',false],[g,'replay',true],[g,'botPlayer',true]]){
    const old=obj[key]
    obj[key]=value
    assert.equal(groundWarning(g),undefined,key)
    obj[key]=old
    assert.ok(groundWarning(g)?.entering)
  }
  u.x=52
  g.input.move=east
  assert.equal(blastLabel(u,groundWarning(g)),'Breeze · Moving clear')
  const [zone]=g.warnings
  zone.x=95
  assert.equal(groundWarning(g,zone),undefined)
})

test('Flash can enter on each of the six ticks, never on a spent or expired whirlwind',()=>{
  for(let n=first;n<=last+1;n++){
    const {g,u,step}=scene(4)
    step(n-1)
    const p=flashLanding(u,west)
    assert.equal(groundWarning(g),undefined)
    if(n<=last){
      const w=groundWarning(g,p)
      assert.ok(w.landingOnly)
      assert.equal(w.at,n/tickRate)
      assert.deepEqual(landingGuide(g,p).labels,['In Breeze · 0.03s'])
    }else assert.equal(spellLanding(g,p),undefined)
    assert.ok(g.useCommon(u,west))
    step()
    assert.equal(u.taken,n<=last?300:0)
    assert.equal(groundWarning(g),undefined)
    assert.equal(spellLanding(g,p),undefined)
    assert.equal(incomingFire(g,u).damage,0)
  }
})

test('untargetability skips checks while a spell block or invulnerability spends the contact',()=>{
  for(const [patch,frame,launch] of [
    [{untargetableUntil:20/tickRate},20,true],[{untargetableUntil:last/tickRate},last,true],
    [{untargetableUntil:(last+1)/tickRate},0,false],[{invulnerable:18/tickRate},0,false],
    [{shroud:18/tickRate},0,false],[{shroud:first/tickRate},first,true],
    [{immune:2},first,true],[{indomitable:2},first,false]
  ]){
    const {g,u,step}=scene()
    step(detach)
    Object.assign(u,patch)
    const w=groundWarning(g)
    assert.equal(w?.at,frame?frame/tickRate:undefined)
    if(!w){
      assert.equal(spellLanding(g,flashLanding(u,east)),undefined)
      assert.equal(evadeSpell(g,u,1/tickRate),false)
    }else{
      assert.equal(blastLabel(u,w),launch?'Breeze · Launch':'Breeze · Damage')
      assert.equal(incomingFire(g,u).last,frame/tickRate)
    }
    step(last-detach)
    assert.equal(u.taken,frame?300:0)
    assert.equal(!!u.launchedUntil,launch)
  }
})

test('the defensive prompt waits for release and tracks the late scan after targetability returns',()=>{
  const {g,u,a,step}=scene()
  u.untargetableUntil=last/tickRate
  step(detach-1)
  assert.equal(shroudThreat(g,u),undefined)
  step()
  assert.equal(shroudThreat(g,u).at,last/tickRate)
  a.hiddenUntil=2
  a.revealed=0
  assert.ok(g.concealed(a,u.team))
  assert.equal(groundWarning(g).at,last/tickRate)
  step(last-detach)
  assert.equal(u.taken,300)
})

test('Flash interrupting an early Recall reports only a real landing risk',()=>{
  const {g,u,step}=scene(2)
  step(start)
  u.recall=(first-1)/tickRate
  assert.equal(groundWarning(g),undefined)
  assert.equal(spellLanding(g,flashLanding(u,east)),undefined)
  assert.deepEqual(spellLanding(g,flashLanding(u,west)),{clear:false,label:'In Breeze · 0.5s'})
  u.recall=first/tickRate
  assert.equal(spellLanding(g,flashLanding(u,east)).label,'Clears Breeze')
})

if(process.env.BREEZE_ROUTES)test('open ground and river banks agree with the first actual launch in all 24 directions',()=>{
  const hits=new Set()
  for(const [x,y] of [[50,50],[55,50],[57,48]])for(const d of [0,1.5,2.3,2.8,4.1,4.3,4.5,4.7,4.8,5])for(let k=0;k<24;k++){
    const {g,u,step}=scene(d,x,y)
    step(start)
    const [zone]=g.warnings,angle=k*Math.PI/12
    g.input.move={x:Math.cos(angle),y:Math.sin(angle)}
    const w=groundWarning(g)
    const expected=w&&dist(w.route,zone)<=zone.radius?Math.round(w.at*tickRate):0
    // The ring appears before the cast commits. Do not recommend
    // spending a block during the interruptible draw.
    assert.equal(incomingHits(g,u),undefined)
    step(detach-start)
    assert.equal(incomingHits(g,u)?.[0].at??0,expected/tickRate)
    let hit=0
    for(let n=detach+1;n<=last;n++){
      if(n===expected)assert.ok(dist(u,w.route)<1e-7)
      step()
      if(u.launchedUntil){hit=n;break}
    }
    assert.equal(hit,expected,JSON.stringify({x,y,d,k}))
    hits.add(hit)
  }
  assert.deepEqual(hits,new Set([0,17,18,19,20,21,22]))
})
