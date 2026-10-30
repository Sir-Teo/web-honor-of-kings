import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Matrix4,Quaternion,Vector3} from 'three';
const reference=JSON.parse(readFileSync(new URL('../public/reference/native-entities/initial-minion-spawns.json',import.meta.url)));
const profile=JSON.parse(readFileSync(new URL('../public/reference/native-entities/minion-profile.json',import.meta.url)));
test('six initial SoldierRegion anchors independently compose their exact serialized TRS ancestry',()=>{
 assert.equal(reference.entries.length,6);
 for(const entry of reference.entries){
  const spatial=entry.serializedSpawnAnchor,matrix=new Matrix4();
  for(const node of [...spatial.transformAncestry].reverse()){
   const p=node.localPosition,q=node.localRotation,s=node.localScale;
   matrix.multiply(new Matrix4().compose(new Vector3(p.x,p.y,p.z),new Quaternion(q.x,q.y,q.z,q.w),new Vector3(s.x,s.y,s.z)));
  }
  for(let row=0;row<4;row++)for(let col=0;col<4;col++)assert.ok(Math.abs(matrix.elements[col*4+row]-spatial.worldMatrixColumnVector[row][col])<1e-10);
  assert.deepEqual(entry.regionComponent.data.specifyBornPosArr,[]);
  const original=profile.initialSerializedWaves.find(w=>w.team===entry.team&&w.lane===entry.lane);
  assert.deepEqual(entry.initialSerializedWave,original);
  assert.equal(entry.regionComponent.data.WaveID,original.waveId);
  assert.equal(entry.attackRoute.waypointsHolder.data.MyWaypoints.length,entry.attackRoute.points.length);
  for(let i=0;i<entry.attackRoute.points.length;i++)assert.deepEqual(entry.attackRoute.waypointsHolder.data.MyWaypoints[i],entry.attackRoute.points[i].sourceReference);
  assert.equal(entry.finalTarget.actorConfigs.length,0);
  assert.equal(entry.finalTarget.spatial.name,entry.team==='blue'?'SoldierArea2_up':'SoldierArea1_up');
  assert.deepEqual(original.rawCounts,entry.lane==='mid'?{fighter:2,mage:2}:{fighter:1,mage:2});
 }
});
test('spawn source snapshot hashes match both exact inputs',()=>{
 for(const input of Object.values(reference.inputs)){
  const path=input.path.startsWith('/')?input.path:new URL('../'+input.path,import.meta.url);
  assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),input.sha256);
 }
});
