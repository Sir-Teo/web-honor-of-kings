import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {inPosition} from '../web/bot-combat.js'
import {incomingHits} from '../web/team-aid.js'
import {groundWarning} from '../web/ground-danger.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {shape,areaLanding,breeze} from '../web/aim.js'
import {blastGuide,blastPreview} from '../web/blast-aim.js'
import {areaHighlights,tapArea} from '../web/area-aim.js'
import {skillRing} from '../web/skill-indicators.js'
import {castAreas} from '../web/ground-aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {qiaoActions} from '../web/assets/qiao-actions.js'
import {windHit} from '../web/qiao-timing.js'
import {skillDetails} from '../web/skill-details.js'
import {dist} from '../web/kits.js'
import {tickRate} from '../web/match-clock.js'
import {travel} from '../web/nav.js'

const hero=id=>heroes.find(h=>h.id===id)
function aimAt(u,p){
  const distance=dist(u,p)
  return {x:(p.x-u.x)/distance,y:(p.y-u.y)/distance,distance}
}
function practice(form='pair',motion='still'){
  const g=new Match(hero(106),{leadAim:true,groupAim:true,portraits:true},null,heroes,null,'Standard',null,hero(166))
  assert.ok(placeTargets(g,form,motion))
  const [u,v,b]=g.heroes,i=g.input
  const guide=(hidden=new Set())=>blastGuide(g,hidden,blastPreview(g))
  function hold(aim=null){
    const r=g.resolveCast(u,1,aim)
    Object.assign(i,{preview:{...r.v,distance:r.range},shape:breeze,castTarget:r.target})
    return guide()
  }
  function release(aim=null){
    i.preview=i.castTarget=null
    assert.ok(requestSkill(g,1,aim))
  }
  function step(n){while(n-->0)g.tick(1/tickRate)}
  return {g,u,v,b,i,guide,hold,release,step}
}

test('Breeze keeps the pair placement and cast damage until both targets launch once',()=>{
  const {g,u,v,b,guide,hold,release,step}=practice()
  const shown=hold()
  assert.equal(shown.hint,'Breeze 0.6s · 1.5s airborne')
  assert.deepEqual(skillDetails(u,1,0),['300 damage','Launch at 0.57–0.73s'])
  assert.equal(castAreas(g)[0].radius,qiaoActions.wind.radius/1000)
  release()
  u.ranks[1]++
  u.magic+=200
  u.x+=.4
  for(let n=0;n<17;n++){
    const current=guide()
    assert.deepEqual(current.plan.center,shown.plan.center)
    for(const target of [v,b]){
      const hit=current.contacts.get(target)
      assert.equal(hit.at,17/tickRate)
      assert.equal(hit.launch,1.5)
      assert.equal(hit.label,'Launch · −300 HP')
    }
    step(1)
  }
  assert.ok(!guide())
  for(const target of [v,b]){
    assert.equal(target.hp,shown.contacts.get(target).remaining)
    assert.equal(target.launchedUntil,62/tickRate)
  }
  step(5)
  assert.ok(!u.windCast)
  for(const target of [v,b])assert.equal(target.hp,shown.contacts.get(target).remaining)
})

test('an exiting runner, a late entry and a miss use the positions before each walk',()=>{
  for(const [offset,frame] of [[2.45,17],[-2.65,20],[-3.1,22],[-3.5,0]]){
    const {u,v,guide,hold,release,step}=practice('solo','strafe')
    step(6)
    const {dx,dy,speed}=v.observed,reach=windHit*speed-offset
    const aim=aimAt(u,{x:v.x+dx*reach,y:v.y+dy*reach})
    const hit=hold(aim).contacts.get(v),hp=v.hp
    assert.equal(!!hit,!!frame)
    release(aim)
    if(frame){
      assert.equal(hit.at,(6+frame)/tickRate)
      step(frame-1)
      assert.equal(v.hp,hp)
      assert.ok(dist(v,hit.point)<1e-7)
      assert.equal(guide().contacts.get(v).at,hit.at)
    }
    step(frame?23-frame:22)
    assert.equal(v.hp,hit?.remaining??hp)
    assert.ok(!guide())
  }
})

test('queued Breeze follows steering through silence and ignores hidden contacts',()=>{
  const {g,u,v,i,hold,guide,release,step}=practice()
  u.silence=.27
  i.move={x:1,y:0}
  const aim=aimAt(u,v),{plan}=hold(aim)
  assert.ok(plan.origin.x>u.x)
  assert.equal(plan.at,26/tickRate)
  release(aim)
  for(let n=0;n<9;n++){
    assert.ok(i.bufferedSkill)
    assert.ok(dist(skillRing(g).origin,plan.origin)<1e-8)
    assert.ok(dist(castAreas(g)[0].point,plan.center)<1e-8)
    assert.ok(!guide(new Set([v])).contacts.has(v))
    step(1)
  }
  assert.ok(dist(u.windCast.center,plan.center)<1e-8)
})

test('Breeze distinguishes skipped scans, blocked spells, control immunity and shield loss',()=>{
  for(const [state,label,launch,frame=17] of [
    [{untargetableUntil:20/30},'Launch · −300 HP',1.5,20],
    [{invulnerable:.6},'Immune',0],
    [{shroud:2},'Shroud',0],
    [{indomitable:2},'Resist · −300 HP',0],
    [{boots:1422},'Launch · −300 HP',1.125],
    [{shield:100,shieldUntil:2},'Launch · −200 HP',1.5],
    [{hp:1450,magicItems:new Set([1227])},'Cleanse · −300 HP',0]
  ]){
    const {u,v,hold,release,step}=practice('solo')
    Object.assign(v,state)
    const aim=aimAt(u,v),hit=hold(aim).contacts.get(v)
    assert.equal(hit.label,label)
    assert.equal(hit.launch,launch)
    assert.equal(hit.at,frame/tickRate)
    release(aim)
    step(22)
    assert.equal(v.hp,hit.remaining)
    assert.equal(v.launchedUntil||0,launch?(frame+launch*tickRate)/tickRate:0)
  }
})

test('a committed meteor, outgoing fan or returning fan can spend protection first',()=>{
  for(const [slot,n,shield,label] of [
    [2,4,450,'Launch · −250 HP'],[0,8,700,'Launch · −235 HP'],
    [0,27,700,'Launch · −108 HP'],[0,10,0,'Launch · Shielded']
  ]){
    const {g,u,v,hold,release,guide,step}=practice('solo')
    assert.ok(g.cast(u,slot,aimAt(u,v)))
    step(n)
    if(shield)Object.assign(v,{shield,shieldUntil:5})
    else v.shroud=4
    const hit=hold().contacts.get(v)
    assert.equal(hit.label,label)
    release()
    step(16)
    assert.equal(guide().contacts.get(v).label,label)
    step(1)
    assert.equal(v.hp,hit.remaining)
  }
})

if(process.env.BREEZE_SWEEP)test('Breeze labels and highlights across open ground and bank slides',()=>{
  const hero=heroes.find(h=>h.id===106)
  const spec=shape(hero,1)
  const stats={cases:0,hits:0,late:0,missed:0,falseHits:0,wrongPoint:0}
  for(const [x,y] of [[52,48],[55,50]])for(const speed of [3.85,5.7,7.1])for(let j=0;j<24;j++)for(const offset of [-3.5,-2.65,-1,2.45,3]){
    const g=new Match(hero,{groupAim:true,leadAim:true,target:'absolute'})
    g.time=30
    g.wave=Infinity
    g.bot=g.defend=()=>{}
    const u=Object.assign(g.player,{x:48,y:52,ranks:[1,2,1],mana:500})
    const a=g.heroes[5]
    const theta=j*Math.PI/12,dx=Math.cos(theta),dy=Math.sin(theta)
    Object.assign(a,{x,y,hp:5000,max:5000,exposed:60})
    a.observed={life:a.life,at:g.time,x,y,speed,dx,dy}
    const q={x:x+(windHit*speed-offset)*dx,y:y+(windHit*speed-offset)*dy}
    const aim=aimAt(u,q)
    const center=areaLanding(u,spec,aim)
    let marked=false,pred
    areaHighlights(g,spec,center,new Set(),v=>{if(v===a)marked=true},(v,p)=>{if(v===a)pred=p})
    const r=g.resolveCast(u,1,aim)
    Object.assign(g.input,{preview:{...r.v,distance:r.range},shape:spec,castTarget:a})
    const mark=blastGuide(g,new Set(),blastPreview(g)).contacts.get(a)
    g.input.preview=g.input.castTarget=null
    assert.ok(g.cast(u,1,aim))
    let hit=0
    for(let n=1;n<=22;n++){
      g.tick(1/tickRate)
      if(a.launchedUntil){hit=n;break}
      travel(a,{x:dx,y:dy},speed/tickRate)
    }
    assert.equal(!!mark,!!hit)
    if(hit){
      assert.ok(dist(mark.point,a)<1e-7)
      assert.equal(mark.remaining,a.hp)
      assert.ok(Math.abs(mark.at-30-hit/tickRate)<1e-8)
    }
    stats.cases++
    if(hit){
      stats.hits++
      if(hit>17)stats.late++
      if(!marked)stats.missed++
      else if(!pred||dist(pred,a)>1e-7)stats.wrongPoint++
    }else if(marked)stats.falseHits++
  }
  assert.deepEqual(stats,{cases:720,hits:509,late:99,missed:0,falseHits:0,wrongPoint:0})
})

function leap(frame,distance,clock=0,wait=0){
  const g=new Match(hero(106),{leadAim:true},null,heroes,null,'Standard',null,hero(123))
  const [u,v]=g.heroes
  g.bot=g.defend=()=>{}
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  g.time=clock/tickRate
  Object.assign(u,{x:46,y:50})
  Object.assign(v,{x:50,y:50,hp:10000,max:10000})
  assert.ok(g.cast(v,2,{x:1,y:0,distance:5}))
  step(frame)
  if(wait)u.silence=(clock+frame+wait)/tickRate
  const aim={x:1,y:0,distance}
  Object.assign(g.input,{preview:aim,shape:breeze,castTarget:v})
  const read=(hidden=new Set())=>blastGuide(g,hidden,blastPreview(g))
  function cast(){
    g.input.preview=g.input.castTarget=null
    assert.ok(requestSkill(g,1,aim))
  }
  return {g,u,v,read,cast,step}
}

test('windup damage, the takeoff boundary and landing scans agree for both players',()=>{
  for(const [frame,distance,expected] of [[0,4,17],[1,4],[9,4],[22,9],[23,6.5],[23,9,45],[28,9,45],[29,9,46]]){
    const {g,u,v,read,cast,step}=leap(frame,distance)
    const at=expected?expected/tickRate:undefined
    const guide=read(),hit=guide.contacts.get(v)
    assert.equal(hit?.at,at)
    assert.equal(read(new Set([v])).description.includes('Lu Bu'),false)
    if(frame<18)assert.equal(inPosition(u,v,4,1,u.range,g.time),frame===0)
    if(frame===1)assert.equal(guide.hint,'Breeze 0.6s · Lu Bu dodges')
    if(frame===0)assert.equal(hit.label,'Resist · −300 HP')
    if(expected>=45)assert.equal(hit.label,'Launch · −240 HP')
    const marks=[]
    areaHighlights(g,breeze,guide.plan.center,new Set(),e=>marks.push(e))
    assert.deepEqual(marks,hit?[v]:[])
    cast()
    step(8)
    g.player=v
    assert.equal(groundWarning(g)?.at,at)
    assert.equal(incomingHits(g,v)?.find(h=>h.u===u)?.at,at)
    g.player=u
    step(14)
    assert.equal(v.hp,hit?.remaining??v.max)
    assert.equal(!!v.launchedUntil,!!hit?.launch)
    assert.equal(g.practice.recentHits.length,Number(!!hit))
  }
})

test('control immunity expires on the landing tick for every phase of the match clock',()=>{
  for(let clock=0;clock<tickRate;clock++){
    const {g,v,read,cast,step}=leap(23,9,clock)
    const at=(clock+45)/tickRate
    assert.equal(v.indomitable,at)
    assert.equal(read().contacts.get(v).launch,1.5)
    cast()
    step(21)
    assert.equal(v.hp,v.max)
    step(1)
    assert.equal(g.time,at)
    assert.equal(v.launchedUntil,(clock+90)/tickRate)
  }
})

test('a Breeze queued before takeoff can catch Lu Bu on its final scan at touchdown',()=>{
  const {g,v,read,cast,step}=leap(17,9,0,6)
  const hit=read().contacts.get(v)
  assert.equal(hit.at,1.5)
  assert.deepEqual(hit.point,v.halberd.to)
  cast()
  assert.ok(g.input.bufferedSkill)
  step(27)
  assert.equal(read().contacts.get(v).at,hit.at)
  step(1)
  assert.equal(v.hp,hit.remaining)
  assert.equal(v.launchedUntil,3)
})

test('group aim widens Breeze for a real second contact and keeps a centered tap after takeoff wins',()=>{
  const {g,u,v,step}=leap(0,4)
  g.settings.groupAim=true
  const primary=g.makeHero(hero(166),1,1)
  Object.assign(primary,{x:50,y:54,puppet:true})
  g.heroes.push(primary)
  g.units.push(primary)
  const direct=aimAt(u,primary)
  const aim=()=>tapArea(g,breeze,primary,direct,false)
  const center=areaLanding(u,breeze,aim())
  assert.ok(dist(center,primary)<breeze.width&&dist(center,v)<breeze.width)
  step(1)
  assert.equal(aim(),undefined)
})
