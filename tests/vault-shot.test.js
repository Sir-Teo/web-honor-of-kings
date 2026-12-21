import test from 'node:test'
import assert from 'node:assert/strict'
import {sampleVault} from '../tools/shot-origins.mjs'
import {vaultOrigins} from '../web/assets/shot-origins.js'
import {vaultPoint,fireVault,vaultRelease,vaultReturn} from '../web/vault-shot.js'
import {advanceRangedFlight} from '../web/ranged.js'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,x+' != '+y)

test('six alternating poses follow the Spell3 crossbows in any direction and converge on contact',()=>{
  assert.deepEqual(vaultOrigins,sampleVault())
  for(const yaw of [0,.6,Math.PI/2,Math.PI,-1.85]){
    for(const [i,[frame,last,forward,side,height]] of vaultOrigins.entries()){
      assert.equal(last,51)
      near(vaultRelease(i),.45+i*.1)
      near(vaultReturn(frame/30),(frame-9)/27)
      assert.equal(Math.sign(side),i%2?1:-1)
      const shot={x:50,y:48,distance:8,v:{kind:'hero'},...fireVault(i,{x:50,y:48},yaw)}
      const start=vaultPoint(shot)
      near(start.height,height+.08)
      near((start.x-50)*Math.sin(yaw)+(start.y-48)*Math.cos(yaw),forward)
      near((start.x-50)*Math.cos(yaw)-(start.y-48)*Math.sin(yaw),side)
      advanceRangedFlight(shot,4,8)
      const mid=vaultPoint(shot)
      near(mid.x,(start.x+50)/2)
      near(mid.y,(start.y+48)/2)
      advanceRangedFlight(shot,7,7)
      assert.deepEqual(vaultPoint(shot),{x:50,y:48,height:1.25})
      assert.equal(shot.travel,11)
    }
  }
})

test('all six flights survive a backwards seek with finite travel and frozen release positions',()=>{
  const g=new Match(heroes.find(h=>h.id===174)),u=g.player,v=g.heroes[5]
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:40,y:48,ranks:[1,1,1],bonus:{speed:200}})
  Object.assign(v,{x:51,y:48,max:20000,hp:20000})
  beginRecording(g)
  assert.ok(g.cast(u,2,{x:1,y:0}))
  const frames=[],releases=new Set()
  function sample(game){
    return game.shots.filter(s=>s.yuBolt).map(s=>{
      const p=vaultPoint(s)
      return [s.release,s.travel,s.bowX,s.bowY,p.x,p.y,p.height]
    }).sort((a,b)=>a[0]-b[0])
  }
  for(let i=0;i<48;i++){
    g.tick(1/30)
    captureFrame(g)
    const shots=sample(g)
    for(const [release] of shots)releases.add(release)
    frames.push([g.time,shots])
  }
  assert.equal(releases.size,6)
  const field=structuredClone(finishRecording(g).field)
  const paths=field.shots.filter(s=>s.props.yuBolt)
  assert.equal(paths.length,6)
  for(const path of paths)assert.ok(path.points.every(Number.isFinite))
  const {game,seek}=fieldPlayback(g,field)
  for(const [time,want] of frames.reverse()){
    seek(time,0)
    const got=sample(game)
    assert.equal(got.length,want.length)
    got.forEach((row,i)=>row.forEach((v,j)=>near(v,want[i][j])))
  }
})
