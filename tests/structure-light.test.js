import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {structureGeometry} from '../web/structure-light.js'
import {defenseCore,defenseBolt} from '../web/defense-origin.js'
import {fieldLift} from '../web/attack-motion.js'
import {routes} from '../web/assets/terrain/routes.js'
import {visibleTrail} from '../web/tower-shots.js'

const load=name=>Uint8Array.from(readFileSync('web/assets/'+name+'.bin')).buffer
const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)

for(const [key,count,faces,lit] of [
  ['tower0',2443,2176,731],['tower1',2188,1869,485],
  ['base0',3886,3162,448],['base1',2850,2985,233]
])test(key+' has signed vertex shading and a separate set of core faces',()=>{
  const g=structureGeometry(load(key))
  const {position,normal,uv,structureLight:light}=g.attributes
  for(const attr of [position,normal,uv,light]){
    assert.equal(attr.count,count)
    assert.ok(attr.array.every(Number.isFinite))
  }
  const indices=g.index.array
  assert.equal(indices.length,faces*3)
  assert.ok(indices.every(i=>i<count))
  for(let i=0;i<indices.length;i+=3){
    const core=j=>light.getW(indices[i+j])>0
    assert.ok(core(0)===core(1)&&core(1)===core(2))
  }
  let core=0,low=Infinity,high=-Infinity,min=1,max=-1
  for(let i=0;i<count;i++){
    near(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i)),1,.009)
    min=Math.min(min,light.getX(i))
    max=Math.max(max,light.getX(i))
    if(light.getW(i)>0){
      core++
      low=Math.min(low,position.getY(i))
      high=Math.max(high,position.getY(i))
    }
  }
  assert.ok(min<0&&max>0)
  assert.equal(core,lit)
  const d={kind:key.slice(0,-1),team:Number(key.at(-1)),x:0,y:0}
  near(defenseCore(d).height,fieldLift+(low+high)/2,.01)
})

test('truncated and out-of-bounds geometry fails before a draw',()=>{
  const bytes=load('tower0')
  assert.throws(()=>structureGeometry(bytes.slice(0,-1)),/structure size/)
  const header=new DataView(bytes)
  header.setUint16(32+10*header.getUint16(4,true),65535,true)
  assert.throws(()=>structureGeometry(bytes),/structure index/)
})

test('each tower launches from its rotated core and homing turns converge at the original contact',()=>{
  for(const [team,{lanes}] of routes.entries())for(const lane of lanes)for(const site of lane.towers){
    const d={kind:'tower',team,...site}
    const core=defenseCore(d)
    near(core.x,d.x-Math.cos(d.yaw)*(team?.30:.596))
    near(core.y,d.y-Math.sin(d.yaw)*(team?.30:.596))
    const path=[{t:2,x:d.x,z:d.y,y:3},{t:2.1,x:d.x+2,z:d.y,y:2}]
    const saved=structuredClone(path)
    const shot={u:d,x:d.x+3,y:d.y+1,height:1,towerPath:path}
    const trail=visibleTrail(shot,2.2,.5,()=>true,core)
    near(trail[0].x,core.x)
    near(trail[0].z,core.y)
    near(trail[0].y,core.height)
    const turn=defenseBolt(core,path[1].x,path[1].z,path[1].y)
    near(trail[1].x,turn.x)
    near(trail[1].y,turn.height)
    near(trail[1].z,turn.y)
    assert.deepEqual(trail[2],{t:2.2,x:shot.x,y:1,z:shot.y})
    assert.deepEqual(path,saved)
  }
})
