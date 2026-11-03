import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileSimulation} from '../scripts/simulation.mjs';
const api=await compileSimulation("export*from'./native-sparkforged-line';export*from'./native-sparkforged-beam-profile';");
const proof=JSON.parse(readFileSync('public/reference/native-equipment/sparkforged-beam-presentation.json'));

test('live Sparkforged ribbon matches all264 finite native position/color/UV words under declared matrices',()=>{
  let words=0;
  for(const fixture of proof.line.fixtures){
    const actual=api.prepareSparkforgedLiveRibbon(fixture.points,fixture.firstMatrix,fixture.secondMatrix);
    if(fixture.name==='cameraRayCollinear'){assert.equal(actual,null);continue;}
    assert.ok(actual,fixture.name);assert.deepEqual([...actual.indices],fixture.indices);
    const positions=new Uint32Array(actual.positions.buffer),uv=new Uint32Array(actual.uv.buffer);
    for(let i=0;i<4;i++){
      const rgba=new DataView(actual.colors.buffer).getUint32(i*4,true);
      assert.deepEqual([...positions.slice(i*3,i*3+3),rgba,uv[i*4],uv[i*4+1]],fixture.vertices[i].wordsU32,fixture.name);words+=6;
    }
  }
  assert.equal(words,264);
});
test('live ribbon rejects unsupported inputs and suppresses overflow rather than uploading invalid positions',()=>{
  const fixture=proof.line.fixtures[0],identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  assert.throws(()=>api.prepareSparkforgedLiveRibbon([[NaN,0,0],[0,0,0]],identity,identity),/Finite/);
  assert.throws(()=>api.prepareSparkforgedLiveRibbon(fixture.points,identity.map((x,i)=>i===3?1:x),identity),/Affine/);
  assert.equal(api.prepareSparkforgedLiveRibbon([[3e38,0,0],[-3e38,0,0]],identity,identity),null);
});
