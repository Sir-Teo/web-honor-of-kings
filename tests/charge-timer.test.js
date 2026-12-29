import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginCharge,chargeLevel} from '../web/ying.js'
import {blockSkill} from '../web/wukong.js'
import {attackRate} from '../web/attack-speed.js'
import {placeBars} from '../web/health.js'
import {castTimer,drawHymnPulses,drawRounds,timerHeight,timerHalfWidth} from '../web/charge-timer.js'
import {timerLayers,timerTracks as tracks,timerSources} from '../web/assets/charge-timers.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const east={x:1,y:0}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
function duel(id){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player,v=g.heroes[5]
  g.wave=Infinity;g.bot=g.defend=()=>{}
  g.settings.autoAttack=false
  Object.assign(u,{x:45,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:49,y:50,hp:12000,max:12000})
  return {g,u,v,tick(n){for(let i=0;i<n;i++)g.tick(1/30)}}
}

test('Blood_Bar_Hero slices fit the atlas and AGE tracks retain their source IDs',()=>{
  const atlas=JSON.parse(readFileSync('web/assets/bars.json'))
  assert.equal(timerSources.prefab.key,'c3ea773931f200bb')
  assert.equal(Object.keys(timerLayers).length,8)
  for(const {sprite,width,height,sliceX,sliceY} of Object.values(timerLayers)){
    const [,,w,h]=atlas[sprite]
    if(sliceX){
      assert.ok(sliceX*2<=w&&sliceY*2<=h&&width>=w&&height>=h)
    }else assert.ok(width===188&&[6,18].includes(height))
  }
  assert.deepEqual(Object.values(tracks).map(a=>[a.mode,a.at,a.duration]),[
    [1,0,3000],[3,0,1600],[2,0,3000],[2,0,6000],[2,850,4500],
    [2,0,1500],[2,0,8100],[2,0,1500],[2,0,5000]
  ])
  for(const key in tracks)assert.match(timerSources[key].sha256,/^[a-f0-9]{64}$/)
})

test('Cloudchaser shares its strength with the reticle and clears on release, interruption and death',()=>{
  const {g,u}=duel(538)
  beginCharge(g,u)
  for(const t of [0,.5,1.49,1.5,2.99]){
    const timer=castTimer(u,t)
    assert.equal(timer.track,tracks.cloud)
    near(timer.fill,chargeLevel(u,t))
    assert.equal(timer.full,t>=1.5)
  }
  assert.equal(castTimer(u,1.49,1.51).full,false)
  assert.equal(castTimer(u,3),undefined)
  for(const patch of [{hp:0},{stun:1},{silence:1},{fearUntil:1}])
    assert.equal(castTimer({...u,...patch},.4),undefined)
  g.time=.6
  assert.ok(g.cast(u,1,east))
  assert.equal(castTimer(u,g.time),undefined)
})

test('Luban scales the 1600 ms channel by the firing rate and stops it on movement',()=>{
  for(const speed of [0,55,120]){
    const {g,u,v,tick}=duel(112)
    u.bonus.speed=speed;u.barrage=true
    const rate=attackRate(u,g.time)
    g.attack(u,v)
    const timer=castTimer(u,.8/rate)
    assert.equal(timer.track,tracks.strafe)
    near(timer.fill,.5)
    assert.equal(castTimer(u,1.6/rate),undefined)
    assert.ok(u.busy>1.6/rate)
    tick(6)
    g.input.move=east
    tick(1)
    assert.equal(castTimer(u,g.time),undefined)
  }
})

test('channel marks meet the draining edge on each release at desktop and phone sizes',()=>{
  for(const speed of [0,200])for(const k of [.32,.6]){
    const {g,u,v}=duel(112)
    u.bonus.speed=speed;u.barrage=true
    const rate=attackRate(u,g.time)
    g.attack(u,v)
    const times=[.1,.6,1.1]
    for(let fired=0;fired<3;fired++){
      const marks=[]
      drawRounds({fillRect(x,y,w,h){
        if(w===2)marks.push({center:x+1,color:this.fillStyle})
      }},0,0,k,fired)
      assert.equal(marks.length,3)
      times.forEach((t,i)=>{
        const edge=castTimer(u,t/rate).fill*timerLayers.channel.width*k
        assert.ok(Math.abs(marks[i].center-edge)<=.5)
        assert.equal(marks[i].color,i<fired?'#566477':'#ffda63')
      })
    }
  }
})

test('a recast, a blocked skill and a missed leap cannot leave lingering duration bars',()=>{
  const {g,u,tick}=duel(110)
  assert.ok(g.cast(u,2,east))
  assert.equal(castTimer(u,.849,.87),undefined)
  near(castTimer(u,.85).fill,1)
  tick(36)
  assert.equal(castTimer(u,g.time).track,tracks.volley)
  assert.ok(g.cast(u,2,east))
  assert.equal(castTimer(u,g.time),undefined)
  const monkey=duel(167)
  assert.ok(monkey.g.cast(monkey.u,0))
  near(castTimer(monkey.u,.75).fill,.5)
  assert.ok(blockSkill(monkey.g,monkey.u))
  assert.equal(castTimer(monkey.u,.75),undefined)
  const dian=duel(129)
  assert.ok(dian.g.cast(dian.u,2,east))
  dian.v.y=85
  dian.tick(30)
  assert.equal(castTimer(dian.u,dian.g.time),undefined)
})

test('all nine clocks survive out-of-order seeks, including the rise to Legacy handoff',()=>{
  const seen=new Set()
  for(const [id,slot] of [[537,2],[184,0],[106,2],[129,2],[110,2],[167,0],[112],[538]]){
    const {g,u,v,tick}=duel(id)
    beginRecording(g)
    tick(3)
    if(id===112){u.barrage=true;g.attack(u,v)}
    else if(id===538)beginCharge(g,u)
    else assert.ok(g.cast(u,slot,east))
    const samples=new Map()
    for(let frame=0;frame<=300;frame++){
      if(frame)tick(1)
      captureFrame(g)
      const timer=castTimer(u,g.time)
      if(timer)seen.add(timer.track)
      if([1,12,20,30,44,45,46,60,120,284,285,300].includes(frame))samples.set(g.time,timer)
    }
    const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
    for(const [time,expected] of [...samples].reverse()){
      seek(time,0)
      assert.deepEqual(castTimer(game.player,game.time),expected,id+' at '+time)
    }
    if(id===537){
      seek(1.6,0)
      near(castTimer(game.player,1.6).fill,1)
      near(castTimer(game.player,5.6).fill,.5)
      assert.equal(castTimer(game.player,9.6),undefined)
    }
  }
  assert.deepEqual(seen,new Set(Object.values(tracks)))
})

test('a bar reserves the tip, dagger, recall, skill row and marks',()=>{
  const {u}=duel(184)
  Object.assign(u,{songEnd:3,mark:{until:4,left:3},dagger:{until:3},recall:4})
  for(const width of [59.52,80,116]){
    const k=width/186,boxes=[]
    const casting=castTimer(u,1)
    const [b]=placeBars([{u,width,x:160,y:176,casting}],u,1,boxes,null,null,320)
    const [box]=boxes
    assert.ok(box.right>=b.x+timerHalfWidth*k)
    near(casting.top,40*k+7)
    assert.ok(box.bottom>=b.y+casting.top+timerHeight*k+1.5*Math.max(11,24*k))
  }
})

test('Hymn highlights the next half-second pulse and leaves the speed tail unmarked',()=>{
  const {g,u,tick}=duel(184)
  assert.ok(g.cast(u,0))
  tick(1)
  for(let i=1;i<=6;i++){
    const timer=castTimer(u,g.time,g.time+.6)
    assert.equal(timer.track,tracks.hymn)
    assert.equal(timer.remaining,u.song.left)
    assert.equal(timer.remaining,6-i)
    for(const scale of [.32,.44,1]){
      const marks=[]
      drawHymnPulses({fillRect(x,y,w,h){marks.push({x,w,h,color:this.fillStyle})}},0,0,scale,timer.remaining)
      assert.equal(marks.length,5)
      assert.equal(marks.filter(m=>m.color==='#566477').length,i-1)
      const gold=marks.filter(m=>m.w===2)
      assert.deepEqual(gold.map(m=>m.x),i===6?[]:[Math.round(timerLayers.duration.width*scale*(1-i/6))])
      assert.ok(marks.every(m=>m.h>=4))
    }
    if(i<6)tick(i===1?14:15)
  }
  tick(15)
  assert.equal(castTimer(u,g.time),undefined)
})
