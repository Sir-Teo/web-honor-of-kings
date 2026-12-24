import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,indexOf,sell} from '../web/equipment.js'
import {useActive} from '../web/active-items.js'
import {startEnemyCast} from '../web/practice-cast.js'
import {healthSegments,placeBars} from '../web/health.js'
import {healingForecast,startRecovery} from '../web/recovery.js'
import {breakStealth,traceDuration} from '../web/traceless.js'
import {projectHits,projectSequence} from '../web/team-aid.js'
import {statusList} from '../web/status-list.js'
import {coverStatus} from '../web/vision.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const dt=1/30
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
function scene(id=169){
  const g=new Match(heroes.find(h=>h.id===id),{auto:false}),u=g.player,v=g.heroes[5]
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  Object.assign(u,{x:50,y:50,gold:50000})
  Object.assign(v,{x:52,y:50,hp:20000,max:20000,shield:0})
  assert.ok(purchase(u,indexOf(1161)))
  u.hp=u.max-1100
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  const effect=()=>statusList(g).find(e=>e.key==='traceUntil')
  return {g,u,v,step,effect}
}

for(const id of [169,123])test((id===169?'ranged':'melee')+' Traceless forecasts every remaining tick including the partial final tick',()=>{
  const {g,u,v,step,effect}=scene(id)
  g.hurt(v,u,300,false,true)
  assert.ok(useActive(g,u))
  assert.equal(u.traceReady,75)
  near(u.traceRegen,148)
  const end=u.hp+148*traceDuration(u)
  const ticks=Math.ceil(traceDuration(u)*30)
  for(let n=0;n<ticks;n++){
    const hp=u.hp
    const pending=healingForecast(u,g.time)
    near(pending.trace,end-hp)
    near(pending.hp,end-hp)
    near(healthSegments(u,g.time).preview,pending.hp)
    assert.equal(healthSegments(u,g.time,false).pending,0)
    assert.equal(u.hp,hp)
    assert.ok(effect().timer!=='0.0s')
    assert.ok(g.concealed(u,1))
    step()
  }
  near(u.hp,end)
  assert.equal(healingForecast(u,g.time),undefined)
  assert.equal(effect(),undefined)
  assert.ok(!g.concealed(u,1))
})

test('the first committed attack clips visibility, movement and healing to fifteen ticks',()=>{
  const {g,u,v,step,effect}=scene()
  const normal=g.walkSpeed(u)
  assert.ok(useActive(g,u))
  step(8)
  const before=u.hp
  assert.ok(g.walkSpeed(u)>normal)
  g.attack(u,v)
  assert.equal(u.traceUntil,23/30)
  assert.equal(u.traceBreak,23/30)
  assert.equal(effect().timer,'0.5s')
  near(healingForecast(u,g.time).trace,65)
  step(14)
  breakStealth(u,g.time)
  assert.equal(u.traceUntil,23/30)
  assert.ok(g.concealed(u,1))
  assert.equal(effect().timer,'0.1s')
  step()
  assert.ok(!g.concealed(u,1))
  near(g.walkSpeed(u),normal)
  near(u.hp-before,65)
  assert.equal(effect(),undefined)
})

test('a failed cast, late swing and sale cannot extend or resnapshot Traceless',()=>{
  const {g,u,v,step}=scene()
  assert.ok(useActive(g,u))
  u.cd[0]=10
  assert.ok(!g.cast(u,0))
  assert.equal(u.traceUntil,2.5)
  step(66)
  g.attack(u,v)
  assert.equal(u.traceUntil,2.5)
  assert.ok(!u.traceBreak)
  sell(u,0)
  const before=u.hp
  near(healingForecast(u,g.time).trace,39)
  step(9)
  near(u.hp-before,39)
  assert.ok(!u.traceUntil)
})

test('Bloodline, Wounded and Imperil are recomputed at each tick and each overlapping pulse',()=>{
  const {g,u,step}=scene()
  assert.ok(purchase(u,indexOf(1334)))
  Object.assign(u,{hp:.48*u.max,wounded:10/30,imperil:44/30})
  assert.ok(useActive(g,u))
  startRecovery(g,u,'sharedDewUntil',{health:145,mana:0})
  const before=u.hp,forecast=healingForecast(u,0)
  assert.equal(forecast.rows.length,1)
  near(forecast.hp,forecast.trace+forecast.rows[0].hp)
  step(120)
  near(u.hp-before,forecast.hp)
})

test('Time Flux, the HP cap and shield space cannot count the same missing health twice',()=>{
  const {g,u}=scene()
  u.hp=u.max-100
  u.flux={until:.2,damage:1000}
  u.shield=75
  u.shieldUntil=10
  assert.ok(useActive(g,u))
  const {trace,flux,hp}=healingForecast(u,g.time)
  near(trace,130*5/30)
  near(flux,100-trace)
  near(hp,100)
  near(healthSegments(u,g.time).preview,25)
})

test('committed hits land before the heal on their tick and a lethal hit ends the flow',()=>{
  for(const lethal of [true,false]){
    const {g,u,v,step}=scene()
    u.hp=30
    assert.ok(useActive(g,u))
    const hit={at:3/30,u:v,power:lethal?40:35,pure:true}
    const expected=Math.max(0,30+130*2/30-hit.power)
    near(projectSequence(g,u,[hit])[0].hp,expected)
    near(projectHits(g,u,[hit]).health,expected)
    g.later(v,hit.at,()=>g.hurt(v,u,hit.power,false,true))
    step(3)
    near(u.hp,lethal?0:expected+130/30)
    if(lethal){
      assert.equal(healingForecast(u,g.time),undefined)
      assert.ok(!u.traceUntil)
    }
  }
})

test('reveal and structure sight override stealth, and the badge clears outside brush',()=>{
  const {g,u,step}=scene()
  assert.ok(useActive(g,u))
  u.revealed=.1
  assert.equal(coverStatus(g,u).hidden,false)
  step(3)
  assert.equal(coverStatus(g,u).hidden,true)
  const d=g.defenses.find(d=>d.team!==u.team&&d.kind==='tower')
  Object.assign(u,{x:d.x,y:d.y})
  assert.equal(coverStatus(g,u).hidden,false)
  Object.assign(u,{x:50,y:50})
  step(72)
  assert.equal(coverStatus(g,u),null)
})

test('on narrow screens the visibility label clears the other level dial without moving either bar',()=>{
  const {g,u,v}=scene()
  assert.ok(useActive(g,u))
  for(const sign of [1,-1]){
    const a={u,x:160,y:200,width:72,cover:coverStatus(g,u)},b={u:v,x:160+sign*54,y:171,width:72}
    const placed=[]
    placeBars([a,b],u,g.time,placed,null,null,320)
    assert.equal(a.x,160)
    assert.equal(b.x,160+sign*54)
    assert.ok(sign*a.traceShift<0)
    const x=a.x+a.traceShift
    assert.ok(x-48>=placed[0].left&&x+48<=placed[0].right)
    assert.ok(sign>0?x+48<b.x-149*b.heroScale:x-48>b.x+97*b.heroScale)
  }
})

test('replay seeks restore actual sight, the shortened timer and exact pending HP',()=>{
  const {g,u,v,step}=scene()
  beginRecording(g)
  const samples=[]
  for(let i=1;i<=45;i++){
    step()
    if(i===4){
      assert.ok(useActive(g,u))
      u.revealed=.3
    }
    if(i===20)g.attack(u,v)
    captureFrame(g)
    samples.push({time:g.time,cover:coverStatus(g,u),hp:healthSegments(u,g.time).pending,end:u.traceUntil,broken:u.traceBreak})
  }
  const track=structuredClone(finishRecording(g).field)
  const {game,seek}=fieldPlayback(g,track)
  for(const {time,cover,hp,end,broken} of [...samples,...samples.reverse()]){
    seek(time,0)
    const p=game.player
    assert.deepEqual(coverStatus(game,p)??null,cover)
    assert.equal(p.traceUntil??0,end??0)
    assert.equal(p.traceBreak??0,broken??0)
    near(healthSegments(p,time).pending,hp)
  }
})

test('a low-health bot disengages while hidden and preserves the active healing window',()=>{
  const {g,u,v}=scene()
  g.player=v
  Object.assign(u,{hp:u.max*.42,lastFight:g.time,heroCombat:g.time,nextShop:10,cd:[10,10,10]})
  assert.ok(useActive(g,u))
  const {x,y}=u
  g.heroBot(u,dt)
  assert.ok(Math.hypot(u.x-v.x,u.y-v.y)>Math.hypot(x-v.x,y-v.y))
  assert.equal(u.traceUntil,2.5)
  assert.equal(u.traceBreak,0)
  assert.equal(u.attackAt,undefined)
})

for(const [id,slot,contact] of [[152,0,39],[112,0,48],[112,1,41]]){
  const enemy=heroes.find(h=>h.id===id)
  test(enemy.skills[slot][0]+' reveals for exactly 60 ticks at every starting phase',()=>{
    for(let offset=0;offset<30;offset++){
      const g=new Match(heroes.find(h=>h.id===169),{auto:false},null,heroes,null,'Standard',null,enemy)
      const u=g.player
      g.time=offset/30
      u.gold=4000
      assert.ok(purchase(u,indexOf(1161)))
      assert.ok(startEnemyCast(g,slot))
      for(let i=0;i<contact;i++)g.tick(dt)
      assert.equal(u.revealed,(contact+offset+60)/30)
      if(!slot)assert.ok(g.scouts.some(s=>s.until===u.revealed))
      assert.ok(useActive(g,u))
      for(let n=0;n<60;n++){
        assert.equal(coverStatus(g,u).hidden,false)
        g.tick(dt)
      }
      assert.equal(coverStatus(g,u).hidden,true)
      if(!slot)assert.ok(!g.scouts.some(s=>s.team===g.heroes[1].team&&s.until>g.time))
      if(id===152)assert.equal(u.frostEnd,g.time)
      if(id===112&&!slot)assert.equal(u.grenadeSlow,g.time)
    }
  })
}
