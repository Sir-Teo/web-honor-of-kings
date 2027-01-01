import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase} from '../web/equipment.js'
import {activateRoam,roamTick} from '../web/roaming.js'
import {roamAim,drawLink} from '../web/roam-guide.js'
import {healingForecast} from '../web/recovery.js'
import {healthSegments} from '../web/health.js'
import {statusList} from '../web/status-list.js'
import {projectSequence} from '../web/team-aid.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y)
function setup(id=1747){
  const g=new Match(heroes.find(h=>h.id===184),{leadAim:true})
  const [p,a,b,,,e]=g.heroes
  g.time=20
  g.wave=Infinity
  g.bot=g.defend=g.playerActions=()=>{}
  p.gold=3000
  assert.ok(purchase(p,indexOf(id)))
  for(const [i,h] of [p,a,b].entries())Object.assign(h,{x:48+i*4,y:50,
    hp:600+100*i,max:5000,maxMana:1000,mana:0,vanguardAt:30,ranks:[1,1,1],revealed:40})
  const step=n=>{while(n-->0)g.tick(1/30)}
  const row=h=>healingForecast(h,g.time,g)?.rows.find(r=>r.key==='starburst')
  const cast=()=>assert.ok(activateRoam(g,p))
  return {g,p,a,b,e,step,row,cast}
}

test('Rescue and Rally use the same inclusive eight-unit edge as their casts',()=>{
  for(const id of [1721,1724,1723,1753]){
    const {g,p,a,b,cast}=setup(id)
    p.level=8
    b.x+=.01
    assert.equal(roamAim(g).targets.length,2)
    b.x=56
    const plan=roamAim(g)
    assert.deepEqual(plan.targets.map(r=>g.heroes.indexOf(r.target)),[0,1,2])
    assert.equal(g.roaming[p.team].ready,0)
    cast()
    assert.equal(roamAim(g),undefined)
    roamTick(g,0)
    if(plan.name==='Rescue'){
      for(const {target,amount} of plan.targets)assert.equal(amount,Math.ceil(target.rescue))
      near(a.rescue,860)
    }else assert.equal(a.rallyUntil,25)
  }
})

test('Mirror Domain only previews visible enemies even when a hidden enemy will be revealed',()=>{
  const {g,e,cast}=setup(1737)
  const hidden=g.heroes[6]
  Object.assign(e,{x:60,y:50})
  Object.assign(hidden,{x:52,y:50})
  g.concealed=h=>h===hidden
  const plan=roamAim(g)
  assert.equal(plan.reach,12)
  assert.deepEqual(plan.targets.map(h=>h.target.hero.id),[e.hero.id])
  assert.ok(!hidden.revealed)
  cast()
  assert.equal(hidden.revealed,22)
})

test('Starburst previews use HP percentage, current levels, mana caps and separate combat penalties',()=>{
  const {g,p,a,b,row,cast,step}=setup()
  roamTick(g,0)
  b.max=6000
  assert.equal(roamAim(g).ally===b,true)
  b.hp=840
  Object.assign(p,{heroCombat:20,mana:965})
  Object.assign(a,{wounded:21.5})
  const plan=roamAim(g)
  assert.equal(plan.ally===a,true)
  assert.deepEqual(plan.targets.map(r=>[r.amount,r.mana]),[[1380,29],[1230,250]])
  assert.equal(p.link,undefined)
  assert.equal(p.stars,undefined)
  cast()
  assert.equal(p.link.ally===a,true)
  near(row(p).hp,1380)
  near(row(a).hp,1230)
  near(row(a).mana,250)
  // The first two pulses spend the space left after 29 passive ticks.
  // Record actual grants separately from the natural recovery at 25s.
  const mp=row(p).mana
  near(mp,35-29*(15.5+15)/150)
  const actual=[0,0,0,0]
  for(let i=1;i<=10;i++){
    step(15)
    for(const [j,h] of [p,a].entries()){
      near(h.starPulse.at,20+i*.5)
      actual[j*2]+=h.starPulse.hp
      actual[j*2+1]+=h.starPulse.mana
    }
  }
  for(const [i,n] of [1380,mp,1230,250].entries())near(actual[i],n)
  near(p.mana,1000)
  assert.equal(row(a),undefined)
})

test('Starburst precedes queued Tune, so the first heal redirects protection and later heals share the cap',()=>{
  const {g,p,a,b,step,row,cast}=setup()
  Object.assign(p,{hp:p.max,mana:800})
  a.hp=4470
  b.x=51
  b.hp=4520
  cast()
  step(14)
  assert.ok(g.cast(p,2))
  const plan=[p,a,b].map(u=>healingForecast(u,g.time,g))
  assert.ok(row(a).hp<530)
  step(1)
  assert.equal(p.recipient===b,true)
  step(119)
  for(const [i,h] of [a,b].entries())near(h.hp-[4470,4520][i],plan[i+1].hp)
  assert.match(statusList(g).find(s=>s.key==='starburst').detail,/80%/)
})

test('Lead stops projecting both endpoints at the first broken tick, with no auto-reconnect',()=>{
  const {g,p,a,b,step,row,cast}=setup()
  b.x=70
  g.bot=(u,dt)=>{if(u===a)g.walk(a,{x:1,y:0},dt)}
  step(4)
  cast()
  const before=a.hp,estimate=row(a)
  assert.ok(estimate.left>0&&estimate.left<10)
  assert.equal(row(p).left,estimate.left)
  g.settings.leadAim=false
  assert.equal(row(a).left,10)
  g.settings.leadAim=true
  step(125)
  assert.ok(!p.link)
  near(a.hp-before,estimate.hp)
  a.x=p.x
  step(1)
  assert.ok(!row(a))
  assert.ok(!row(p))
})

test('projected enemy hero contact reduces subsequent Starburst pulses, including a shielded hit',()=>{
  const {g,p,a,e,step,cast}=setup()
  cast()
  g.player=e
  Object.assign(a,{shield:40,shieldUntil:23})
  const hits=[20.5,21,21.5,22.5].map(at=>({u:e,at,power:40,pure:true}))
  const expected=projectSequence(g,a,hits)
  assert.equal(p.link.left,10)
  g.concealed=h=>h===p
  near(projectSequence(g,a,hits)[0].hp,a.hp)
  g.concealed=()=>false
  for(const [i,hit] of hits.entries()){
    step(Math.round((hit.at-g.time)*30))
    g.hurt(e,a,hit.power,false,true)
    near(expected[i].hp,a.hp)
  }
})

test('a replay restores link endpoints, moving pulse clocks and HP estimates in either seek direction',()=>{
  const {g,p,a,step,cast,row}=setup()
  beginRecording(g)
  step(3)
  cast()
  const frames=[]
  for(const n of [0,15,30]){
    step(n)
    captureFrame(g)
    frames.push({t:g.time,next:p.link.next,left:p.link.left,hp:row(a).hp})
  }
  a.x=63
  step(1)
  captureFrame(g)
  const track=structuredClone(finishRecording(g).field)
  const {game,seek}=fieldPlayback(g,track)
  for(const i of [2,0,1,2]){
    const f=frames[i]
    seek(f.t,1)
    const link=game.player.link
    assert.equal(link.ally===game.heroes[1],true)
    near(link.next,f.next)
    assert.equal(link.left,f.left)
    near(healthSegments(link.ally,f.t).pending,f.hp)
    const circles=[]
    const ctx={beginPath(){},save(){},moveTo(){},lineTo(){},stroke(){},restore(){},fill(){},arc(x){circles.push(x)}}
    const point=u=>[u.x,u.y]
    drawLink(ctx,point,game.player,f.t,true)
    assert.deepEqual(circles,[])
    drawLink(ctx,point,game.player,f.t+.25,false)
    assert.deepEqual(circles,[49,49,51,51])
    seek(g.time,1)
    assert.ok(!game.player.link)
    seek(20,0)
    assert.ok(!game.player.link)
  }
})

test('the Mirror Domain guide and cast agree about protection, slow immunity and the outer edge',()=>{
  const {g,p,e,cast}=setup(1737)
  Object.assign(e,{x:p.x+12,y:p.y,revealed:25})
  for(const key of ['untargetableUntil','invulnerable']){
    e[key]=21
    assert.equal(roamAim(g).targets.length,0)
    e[key]=0
  }
  assert.equal(roamAim(g).targets[0].caption,'Slow 25%')
  e.indomitable=21
  assert.equal(roamAim(g).targets[0].caption,'Reveal')
  cast()
  assert.equal(e.mirrorRevealedUntil,22)
  assert.ok(!e.mirrorUntil)
})
