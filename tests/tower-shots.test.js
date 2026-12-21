import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {frameMotion} from '../web/frame-motion.js'
import {fieldPlayback} from '../web/field-playback.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {boltFrames,chargeFrame,visibleTrail} from '../web/tower-shots.js'
import {trailStrip} from '../web/meteor-storm.js'
import {trailPositions} from '../web/song-frame.js'

const asset=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const data=asset('tower-shot')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,`${a} vs ${b}`)

test('the two tower emitters and six bolt variants match both APK tiers',()=>{
  const sources=asset('sources')
  for(const team of [data.blue,data.red]){
    const blue=team===data.blue
    for(const layer of [team.charge,...team.shots]){
      for(const lod of [3,4])assert.match(sources['tower-shot/'+layer.name+'_LOD'+lod].sha256,/^[0-9a-f]{64}$/)
      const rgb=layer.color.at(-1)
      assert.equal(rgb[3]>rgb[1],blue)
    }
    assert.equal(team.charge.life,.45)
    for(const [index,s] of team.shots.entries()){
      near(s.trail.width[0][1],[.38,.561,.855][index])
      assert.equal(s.trail.life,index?.8:.5)
      assert.equal(s.trail.color.length,3)
      assert.equal(s.trail.opacity.length,4)
      assert.equal(s.trail.opacity.at(-1)[1],0)
      assert.equal(boltFrames(s,0).length,1)
      const pair=boltFrames(s,.15)
      assert.equal(pair.length,2)
      near(pair[0].alpha,.25)
      near(pair[1].alpha,.75)
      assert.equal(boltFrames(s,1).length,2)
    }
  }
})

test('the glow starts on commitment and overlaps release until its particle expires',()=>{
  const s={towerAt:3.55,flyAt:3.85,u:{hp:100},v:{hp:1,life:0},life:0}
  const pose=t=>chargeFrame(s,t,data.red.charge)
  assert.equal(pose(3.5),undefined)
  assert.ok(pose(3.6).width>1)
  assert.equal(pose(3.8).width,0)
  assert.ok(pose(3.96).width>1)
  assert.equal(pose(4),undefined)
  s.v.life++
  assert.equal(pose(3.96),undefined)
  s.v.life--;s.done=true
  assert.equal(pose(3.96),undefined)
  s.done=false;s.u.hp=0
  assert.equal(pose(3.96),undefined)
})

function siege(){
  const g=new Match(heroes[0])
  const d=g.defenses.find(d=>d.team&&d.lane===1&&d.tier===3)
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.time=40
  Object.assign(g.player,{x:d.x-10,y:d.y,hp:20000,max:20000})
  return {g,d,v:g.player}
}

test('tier belongs to the release, even if focus changes before the impact',()=>{
  const {g,d,v}=siege()
  for(let n=0;n<4;n++){
    g.attack(d,v)
    assert.equal(g.shots.at(-1).towerStage,Math.min(2,n))
    g.time+=2
  }
  const minion=g.add(0,'minion',v,500,10,2)
  g.attack(d,minion)
  assert.equal(g.shots.at(-1).towerStage,0)
  d.chain=0;d.focus=null;d.hp=0
  assert.deepEqual(g.shots.map(s=>s.towerStage),[0,1,2,2,0])
})

test('homing paths retain turns and height across projection, rewind and loss of vision',()=>{
  const {g,d,v}=siege()
  beginRecording(g)
  d.chain=2
  g.attack(d,v)
  captureFrame(g)
  const frames=frameMotion(g,new Set())
  for(let i=0;i<9;i++){
    g.tick(1/30)
    captureFrame(g)
    assert.equal(g.shots[0].towerPath.length,0)
    near(g.shots[0].x,d.x)
  }
  for(let i=0;i<14;i++){
    if(i===6)v.y+=3
    frames.capture()
    g.tick(1/30)
    captureFrame(g)
  }
  const t=g.time,s=g.shots.find(s=>s.u===d)
  const live=visibleTrail(s,t,.8,()=>true)
  assert.equal(live.length,15)
  assert.ok(live[0].y===3&&live.at(-1).y>1&&live.at(-1).y<2)
  assert.ok(live.at(-1).z>live[3].z)
  const clipped=visibleTrail(s,t,.8,p=>p.x<d.x-3.5)
  assert.equal(clipped.length,7)
  frames.prepare(1/60)
  frames.project(()=>true)
  const projected=frames.flight.shots.find(p=>p.u===d)
  assert.ok(projected.height<s.height)
  assert.equal(s.height,live.at(-1).y)
  const trail=data.red.shots[2].trail,strip=trailStrip(trail)
  const widths=strip.position.filter((_,i)=>i%6===3).map(x=>2*x)
  const vertices=new Float32Array(strip.position.length)
  trailPositions(live,t,t-live[0].t,widths,vertices,{x:0,y:1,z:0})
  assert.ok(vertices.every(Number.isFinite))
  near(Math.hypot(vertices[0]-vertices[3],vertices[2]-vertices[5]),.855)
  near(vertices.at(-1),vertices.at(-4))
  for(let i=0;i<12;i++){g.tick(1/30);captureFrame(g)}
  const track=structuredClone(finishRecording(g).field)
  assert.equal(track.shots[0].props.towerPath,undefined)
  const {game,seek}=fieldPlayback(g,track)
  seek(g.time,0)
  assert.ok(!game.shots.some(s=>s.towerAt!=null))
  seek(40.2,0)
  assert.deepEqual(game.shots[0].towerPath,[])
  near(game.shots[0].flyAt,40.3)
  seek(t,0)
  const restored=game.shots.find(s=>s.towerAt!=null)
  const replay=visibleTrail(restored,t,.8,()=>true)
  assert.equal(restored.towerStage,2)
  assert.equal(replay.length,live.length)
  live.forEach((p,i)=>{for(const k of ['x','y','z','t'])near(p[k],replay[i][k])})
})
