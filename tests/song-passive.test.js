import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {healingForecast,pickupEstimates,startRecovery} from '../web/recovery.js'
import {healthSegments} from '../web/health.js'
import {statusList} from '../web/status-list.js'
import {passiveLights} from '../web/song-frame.js'
import {shape} from '../web/aim.js'
import {timeGuide,timeCaption} from '../web/time-guide.js'
import {projectSequence,projectHits} from '../web/team-aid.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
function scene(){
  const g=new Match(heroes.find(h=>h.id===184)),p=g.player,e=g.heroes[5]
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(p,{x:49,y:50,ranks:[1,1,1],hp:3000,max:4200,level:4,magic:100})
  const step=n=>{while(n-->0)g.tick(1/30)}
  const hit=power=>g.hurt(e,p,power,false,true)
  const status=()=>statusList(g).find(s=>s.key==='hymn')
  const forecast=()=>healingForecast(p,g.time)
  return {g,p,e,step,hit,status,forecast}
}

test('two passive pulses account for a healing penalty ending mid-boost and changing magic power',()=>{
  const {g,p,hit,step,status,forecast}=scene()
  step(7)
  p.wounded=g.time+1.5
  hit(600)
  const start=p.hp
  near(forecast().hp,540)
  near(healthSegments(p,g.time).preview,540)
  assert.equal(healthSegments(p,g.time,false).pending,0)
  assert.deepEqual(status().label,['Speed +42.5%','Heal ×2'])
  assert.match(status().detail,/540 HP expected/)
  step(29)
  near(p.hp,start)
  step(1)
  near(p.hp,start+180)
  assert.equal(status().timer,'×1')
  assert.equal(forecast().rows[0].left,1)
  p.magic=200
  near(forecast().hp,410)
  step(30)
  near(p.hp,start+590)
  assert.equal(forecast(),undefined)
  assert.equal(status().label,'Passive in 8s')
  step(239)
  assert.equal(status().label,'Passive in 1s')
  step(1)
  assert.equal(status(),undefined)
  hit(5)
  assert.equal(status().timer,'×2')
})

test('shield absorption, active songs, death and another life do not spend or duplicate passive pulses',()=>{
  const {g,p,step,hit,forecast,status}=scene()
  p.shield=300
  p.shieldUntil=5
  hit(300)
  assert.equal(status(),undefined)
  assert.equal(forecast(),undefined)
  hit(300)
  assert.ok(g.cast(p,0))
  step(1)
  const end=p.hymn
  hit(250)
  assert.equal(p.hymn,end)
  assert.equal(status().timer,'×2')
  assert.ok(statusList(g).some(s=>s.key==='song'))
  hit(10000)
  assert.equal(p.hp,0)
  assert.equal(status(),undefined)
  assert.equal(forecast(),undefined)
  g.respawn(p)
  Object.assign(p,{x:49,y:50,hp:1000})
  step(65)
  near(p.hp,1000)
  assert.equal(forecast(),undefined)
})

test('a health cap is shared by committed pulses and pickup previews without awarding extra mana',()=>{
  const {p,g,hit,step,forecast}=scene()
  p.hp=p.max
  hit(550)
  p.mana=0
  const grant={health:75,mana:12}
  const [preview]=pickupEstimates(g,[{u:p,key:'dewUntil',grant}])
  startRecovery(g,p,'dewUntil',grant)
  const plan=forecast()
  const dew=plan.rows.find(r=>r.key==='dewUntil'),hymn=plan.rows.find(r=>r.key==='hymn')
  near(plan.hp,475)
  near(dew.hp+75,preview.hp)
  near(dew.hp+hymn.hp,475)
  near(hymn.mana,0)
  near(plan.mana,48)
  step(120)
  near(p.hp,p.max)
})

test('a projectile landing on either heal tick sees the restored HP, even across multiple hits and a shield',()=>{
  for(const ongoing of [false,true]){
    const {g,p,e,step,hit}=scene()
    p.wounded=1.8
    if(ongoing)hit(200)
    Object.assign(p,{hp:1200,shield:200,shieldUntil:4})
    const hits=[ [3,200],[6,500],[35,90],[36,410],[60,100],[66,190] ]
      .map(([tick,power])=>({at:tick/30,power,u:e,pure:true}))
    const state=()=>[p.hp,p.shield,p.hymn,p.hymnReady,g.queue.length,g.seed]
    const before=state()
    const estimate=projectSequence(g,p,hits),last=projectHits(g,p,hits)
    assert.deepEqual(state(),before)
    for(const [i,h] of hits.entries()){
      step(Math.round((h.at-g.time)*30))
      hit(h.power)
      near(estimate[i].hp,p.hp)
      near(estimate[i].hpLoss,i?h.power:0)
    }
    near(last.health,p.hp)
    assert.ok(p.hp>0)
  }
})

test('replay seeking restores the passive timer and fractional bar separately from Healing Hymn',()=>{
  const {g,p,hit,step}=scene()
  beginRecording(g)
  const frames=[]
  function save(){
    captureFrame(g)
    frames.push({t:g.time,hymn:p.hymn,pulse:p.hymnPulse,pending:healthSegments(p,g.time,true,healingForecast(p,g.time,g)).pending})
  }
  save()
  step(5)
  hit(615.25)
  save()
  assert.ok(g.cast(p,0))
  step(1)
  save()
  step(30)
  save()
  step(32)
  save()
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const i of [4,1,2,0,3,4]){
    const {t,hymn,pulse,pending}=frames[i]
    seek(t,0)
    near(game.player.hymn||0,hymn||0)
    near(game.player.hymnPulse||0,pulse||0)
    near(healthSegments(game.player,t).pending,pending)
  }
})

test('three gold lights share the half-second cycle and stay still with reduced motion',()=>{
  function sample(t,reduced=false){
    const lights=[]
    passiveLights(t,reduced,(x,y,z,size,alpha,rgb)=>lights.push({x,y,z,size,alpha,rgb}))
    return lights
  }
  assert.deepEqual(sample(-.01),[])
  const first=sample(.1)
  assert.equal(first.length,3)
  assert.deepEqual(first[0].rgb,[255,227,0])
  assert.ok(first[0].x<0&&first[1].x>0&&first[2].z<0)
  near(first[0].alpha,.75)
  assert.ok(sample(.6)[0].alpha>first[0].alpha)
  assert.equal(sample(.45).length,0)
  near(sample(1.1)[2].z,first[2].z)
  assert.deepEqual(sample(0,true),sample(1.99,true))
  for(const reduced of [false,true])assert.deepEqual(sample(2,reduced),[])
})

test('Time Bomb forecasts survival only when the passive can heal between contact and explosion',()=>{
  const hero=id=>heroes.find(h=>h.id===id)
  for(const ready of [true,false]){
    const g=new Match(hero(118),{leadAim:true},null,heroes,null,'Standard',null,hero(184))
    const [u,a]=g.heroes
    Object.assign(u,{x:44,y:50})
    Object.assign(a,{x:51,y:50,hp:750,hymnReady:ready?0:10,exposed:10})
    g.practice.ai=true
    g.bot=g.defend=()=>{}
    const east={x:1,y:0}
    Object.assign(g.input,{shape:shape(u.hero,0),preview:east})
    const plan=timeGuide(g,null,e=>g.concealed(e,u.team))
    const {hit}=plan.victims[0]
    assert.equal(timeCaption(hit),ready?'Hit + blast · −930 HP':'Hit + blast · KO')
    assert.equal(a.hp,750)
    assert.equal(a.hymn,undefined)
    g.input.preview=null
    assert.ok(g.cast(u,0,east))
    for(let i=0;i<115;i++)g.tick(1/30)
    assert.equal(a.hp,ready?440:0)
    assert.equal(hit.lethal,!a.hp)
  }
})
