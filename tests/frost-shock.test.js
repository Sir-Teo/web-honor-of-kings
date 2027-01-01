import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shockPoint} from '../web/frost-shock.js'
import {fieldWarning,pulseCaption} from '../web/field-danger.js'
import {fieldContact,visibleField} from '../web/pulse-fields.js'
import {spellLanding} from '../web/ground-danger.js'
import {incomingFire,incomingHits} from '../web/team-aid.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

function scene(distance=4){
  const g=new Match(heroes.find(h=>h.id===167),{auto:false})
  const [p,ally,,,,u]=g.heroes
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(p,{x:50,y:50,common:'flash',shield:0})
  Object.assign(u,{x:50-distance,y:50,revealed:10,defenseItems:new Set([1336]),shield:0})
  const step=(n=1)=>{for(let i=0;i<n;i++)g.tick(1/30)}
  function fire(){
    g.hurt(p,u,.15*u.hp,false,true)
    return g.pulseFields.find(f=>f.kind==='shock')
  }
  return {g,p,ally,u,fire,step}
}

test('Buckler decelerates toward the triggering point and ignores bodies in flight',()=>{
  const {g,p,u,ally,fire,step}=scene(8)
  Object.assign(ally,{x:44,y:50})
  const field=fire(),shot=g.fx.find(f=>f.kind==='frostFlight')
  assert.equal(field.radius,3)
  assert.ok(shot.duration>0&&shot.duration<.8)
  assert.ok(shockPoint(shot,.2).progress*2>shockPoint(shot,.4).progress)
  assert.equal(fieldContact(p,field),18/30)
  u.y+=3
  step(17)
  assert.equal(p.hp,p.max)
  const forecast=incomingFire(g,p)
  assert.equal(forecast.last,18/30)
  assert.ok(forecast.hpLoss>0)
  step()
  assert.deepEqual(g.fx.find(f=>f.frostItem==='shock').p,{x:50,y:50})
  assert.ok(Math.abs(p.max-p.hp-forecast.hpLoss)<1e-6)
  assert.equal(ally.hp,ally.max)
  assert.ok(!ally.shockUntil)
})

test('the warning and Flash escape refer to the fixed destination and its last contact scan',()=>{
  const {g,p,ally,fire,step}=scene()
  Object.assign(ally,{x:53.001,y:50})
  const f=fire()
  const warning=fieldWarning(g)
  assert.equal(warning.fields[0],f)
  assert.equal(pulseCaption(warning.pulses[0],g.time),'Frost Shock · 0.3s')
  step(7)
  assert.equal(spellLanding(g,{x:54,y:50}).label,'Clears Frost Shock')
  assert.ok(g.useCommon(p,{x:1,y:0}))
  step()
  assert.equal(p.hp,p.max)
  assert.equal(ally.hp,ally.max)
  assert.equal(f.times.at(-1),23/30)
  step(14)
  ally.x=53
  const [hit]=incomingHits(g,ally)
  assert.equal(hit.item,'Frost Shock')
  assert.equal(hit.at,23/30)
  step()
  assert.ok(ally.hp<ally.max)
  assert.equal(g.pulseFields.length,0)
  p.x=50
  step()
  assert.equal(p.hp,p.max)
})

test('a single Frost Shock cannot hit twice or spend Shroud, and immunity prevents the slow',()=>{
  const {g,p,ally,fire,step}=scene()
  Object.assign(p,{shroud:2,immune:2})
  Object.assign(ally,{x:53,y:50,indomitable:2})
  const f=fire()
  p.recall=2
  assert.equal(fieldContact(p,f),8/30)
  step(8)
  assert.equal(p.shroud,2)
  assert.ok(p.shockUntil>g.time&&p.hp<p.max)
  assert.ok(ally.hp<ally.max&&!ally.shockUntil)
  assert.equal(visibleField(g,p,f),false)
  assert.equal(fieldWarning(g),undefined)
  assert.equal(incomingHits(g,p),undefined)
  const hp=p.hp
  p.x=55
  step(2)
  p.x=50
  step(15)
  assert.equal(p.hp,hp)
})

test('the flight limit clips long shots and seeking restores both flight and detonation after a KO',()=>{
  const {g,p,u,fire,step}=scene(-16)
  beginRecording(g)
  const f=fire()
  assert.equal(f.times[0],.8)
  assert.equal(f.x,55.6)
  assert.ok(!visibleField(g,p,f))
  captureFrame(g,true)
  const start={x:u.x,y:u.y}
  for(let i=1;i<=39;i++){
    if(i===4)g.hurt(p,u,1e6,false,true)
    step()
    captureFrame(g,true)
  }
  assert.equal(u.hp,0)
  assert.equal(p.hp,p.max)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  seek(1,0)
  assert.equal(game.fx.find(f=>f.frostItem==='shock').p.x,55.6)
  seek(.4,0)
  const shot=game.fx.find(f=>f.kind==='frostFlight')
  assert.deepEqual(shot.p,start)
  assert.equal(shot.end.x,55.6)
  assert.ok(shockPoint(shot,.4).progress>.5)
})

test('a point-blank trigger resolves once on the next simulation tick',()=>{
  const {g,p,fire,step}=scene(0)
  const f=fire(),shot=g.fx.find(f=>f.kind==='frostFlight')
  assert.equal(fieldContact(p,f),1/30)
  assert.ok(shot.duration>0)
  assert.deepEqual(shockPoint(shot,0),{x:p.x,y:p.y,height:1,progress:1})
  assert.equal(p.hp,p.max)
  step()
  const hp=p.hp
  assert.ok(hp<p.max)
  step(15)
  assert.equal(p.hp,hp)
  assert.equal(g.pulseFields.length,0)
})
