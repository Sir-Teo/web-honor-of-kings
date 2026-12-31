import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Mesh,Scene,Texture,PerspectiveCamera} from '../web/lib/three.module.min.js'
import {structureGeometry} from '../web/structure-light.js'
import {poseFall,towerFallDuration} from '../web/tower-fall.js'
import {towerEffects,towerPuffs,towerLanding} from '../web/tower-effects.js'
import {defenseCore} from '../web/defense-origin.js'
import {siegeRipples} from '../web/slow-trail.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b)
function distance(v,i,j){
  return Math.hypot(v.getX(i)-v.getX(j),v.getY(i)-v.getY(j),v.getZ(i)-v.getZ(j))
}

for(const team of [0,1])test('tower '+team+' breaks along welded seams and restores its shared geometry on seek',()=>{
  const bytes=Uint8Array.from(readFileSync('web/assets/tower'+team+'.bin'))
  const rest=structureGeometry(bytes.buffer),tower=new Mesh(rest),other=tower.clone()
  const {position}=rest.attributes,original=position.array.slice()
  const d={hp:0,destroyedAt:10}
  assert.equal(new Set(rest.pieces).size,team?18:26)
  assert.ok(rest.pieces.every(id=>id>0))
  poseFall(tower,d,10,false)
  assert.notEqual(tower.geometry,rest)
  assert.deepEqual(tower.geometry.attributes.position.array,original)
  const dynamic=tower.geometry
  poseFall(tower,d,10.1,false)
  const vertices=dynamic.attributes.position
  const pose=vertices.array.slice()
  assert.notDeepEqual(pose,original)
  for(let n=0;n<rest.index.count;n++){
    const i=rest.index.getX(n),j=rest.index.getX(n%3===2?n-2:n+1)
    assert.equal(rest.pieces[i],rest.pieces[j])
    near(distance(position,i,j),distance(vertices,i,j))
  }
  let spread=0
  for(let tick=1;tick/60<towerFallDuration;tick++){
    poseFall(tower,d,10+tick/60,false)
    assert.equal(tower.geometry,dynamic)
    for(let i=0;i<vertices.count;i++){
      assert.ok(vertices.getY(i)>=-.025&&vertices.getY(i)<5.5)
      spread=Math.max(spread,Math.hypot(vertices.getX(i),vertices.getZ(i)))
    }
  }
  assert.ok(spread>1.8&&spread<4)
  assert.deepEqual(other.geometry.attributes.position.array,original)
  let released=false
  dynamic.addEventListener('dispose',()=>released=true)
  poseFall(tower,d,11,false)
  assert.ok(released&&!tower.visible)
  assert.equal(tower.geometry,rest)
  poseFall(tower,d,10.1,false)
  assert.deepEqual(tower.geometry.attributes.position.array,pose)
  poseFall(tower,d,10.1,true)
  assert.ok(!tower.visible)
  assert.equal(tower.geometry,rest)
  poseFall(tower,d,10.25,false)
  poseFall(tower,{hp:10},9,false)
  assert.ok(tower.visible)
  assert.equal(tower.geometry,rest)
})

test('hit smoke follows the four-emitter limit and has no state beyond the sample time',()=>{
  const sample=t=>{
    const result=[]
    towerPuffs(t,7,(...p)=>result.push(p))
    return result
  }
  assert.equal(sample(-.1).length,0)
  assert.equal(sample(0).length,1)
  assert.equal(sample(.03).length,3)
  const puffs=sample(.1)
  assert.equal(puffs.length,4)
  for(const [x,y,z,size,angle,rgb,alpha,tile] of puffs){
    assert.ok([x,y,z,angle,...rgb].every(Number.isFinite))
    assert.ok(y>0&&size>=1&&size<=3&&alpha>0&&alpha<.5)
    assert.ok(Number.isInteger(tile)&&tile>=0&&tile<4)
  }
  assert.equal(sample(.84).length,0)
  assert.deepEqual(sample(.1),puffs)
})

test('only a visible impact emits smoke, public fragments start at the rotated core and clear on rewind',()=>{
  const d={team:1,kind:'tower',x:42,y:61,yaw:Math.PI/2,hp:500,life:1,replayHit:{life:1,at:4}}
  const scene=new Scene(),camera=new PerspectiveCamera(),g={defenses:[d]}
  const fx=towerEffects(scene,camera,g)
  const count=name=>scene.getObjectByName(name).geometry.drawRange.count/6
  const draw=(time,seen=true,reduced=false,ending=null,onScreen=true)=>{
    fx.draw(()=>onScreen,{sees:()=>seen},reduced,ending,time)
  }
  fx.attach('dust',new Texture())
  draw(4.2,false)
  assert.equal(count('jiantashouji_tongyong'),0)
  draw(4.2)
  assert.equal(count('jiantashouji_tongyong'),4)
  d.life++
  draw(4.2)
  assert.equal(count('jiantashouji_tongyong'),0)
  Object.assign(d,{hp:0,destroyedAt:5})
  draw(5.2)
  assert.equal(count('jiantashouji_tongyong'),4)
  for(const key of ['glow','shards','wave'])fx.attach(key,new Texture())
  draw(5.1,false)
  const flash=scene.getObjectByName('TowerFlare').geometry.attributes.position
  const core=defenseCore(d)
  for(const [index,value] of [core.x,core.height,core.y].entries())
    near((flash.array[index]+flash.array[index+9])/2,value)
  assert.equal(count('TowerShards'),14)
  assert.equal(count('TowerLanding'),0)
  draw(5+towerLanding+.1)
  assert.equal(count('TowerLanding'),1)
  for(const args of [[5.2,true,true],[5.2,true,false,0],[5.2,true,false,null,false],[7],[4.9]]){
    draw(...args)
    assert.ok(scene.children.every(m=>!m.visible&&m.geometry.drawRange.count===0))
  }
})

test('siege ripples track only affected troops and seek to the exact hit between recording samples',()=>{
  const g=new Match(heroes[0])
  const d=g.defenses.find(u=>u.team===1&&u.lane===1&&u.tier===3)
  const add=dx=>Object.assign(g.add(0,'minion',{x:d.x+dx,y:d.y},500,10,6),{skin:'archer0',lane:1,speed:4})
  const m=add(2),outside=add(d.range+.2)
  beginRecording(g)
  g.time=1
  captureFrame(g)
  g.time=31/30
  m.x+=.1
  g.hurt(g.player,d,1e6)
  captureFrame(g)
  assert.equal(m.siegeSlow,121/30)
  assert.equal(outside.siegeSlow,undefined)
  near(g.walkSpeed(m),2.8)
  g.time=121/30
  near(g.walkSpeed(m),4)
  captureFrame(g)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  function sample(t,{hidden=false,reduced=false,low=false,visible=true}={}){
    seek(t,0)
    const marks=[]
    siegeRipples(game.units,t,new Set(hidden?game.units:[]),()=>visible,u=>u,low,reduced,
      (kind,u,width,angle,alpha)=>marks.push([kind,u.x,width,angle,alpha]))
    return marks
  }
  const first=sample(31/30)
  assert.equal(first.length,2)
  near(first[0][1],Math.round(m.x*256)/256)
  assert.deepEqual(sample(121/30),[])
  assert.deepEqual(sample(1.02),[])
  assert.deepEqual(sample(2,{hidden:true}),[])
  assert.deepEqual(sample(2,{visible:false}),[])
  const steady=sample(2,{reduced:true})
  assert.equal(steady.length,1)
  assert.deepEqual(sample(3,{low:true}),steady)
  assert.deepEqual(sample(31/30),first)
})
