import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileSimulation} from '../scripts/simulation.mjs';
const api=await compileSimulation("export*from'./native-sparkforged-impact-geometry';export*from'./native-sparkforged-impact-rng';export*from'./native-sparkforged-impact-values';");
const p=JSON.parse(readFileSync('public/reference/native-equipment/sparkforged-impact.json'));
const bytes=Buffer.from(p.modules.color.nativeGradientBytesHex,'hex');
const keys=(count,timeOffset,channel)=>Array.from({length:count},(_,i)=>[bytes.readUInt16LE(timeOffset+i*2),bytes.readFloatLE(i*16+channel*4)]);
const profile={startSize:p.modules.sourceAsset.initial.startSize.scalar,sizeCoefficients:p.modules.size.coefficients,
  rgbKeys:[0,1,2].map(channel=>keys(bytes[160],128,channel)),alphaKeys:keys(bytes[161],144,3)};
const bits=value=>{const b=Buffer.alloc(4);b.writeFloatLE(value);return b.readUInt32LE();};
const prepare=fixture=>{const i=fixture.inputs;return api.prepareNativeSparkforgedImpactGeometry({worldToCamera:i.worldToCamera,simulationToWorld:i.simulationToWorld,
  position:i.position,size:i.size,rotation:i.rotation,packedColor:parseInt(i.color,16),guardPercent:i.guard3c8,
  sizeClipCoefficients:i.sizeClipCoefficients,preparedRollCorrection:fixture.nativeRollCorrection,
  uv:i.cutout?p.geometry.sourceAsset.selectedFields.m_CutoutMesh:[0,1,1,1,1,0,0,0]});};

test('source impact mode0 geometry matches1464 native vertex words with explicit prepared roll and84 clip/depth words',()=>{
  let count=0,clipWords=0;
  for(const fixture of p.geometry.fixtures){
    const result=prepare(fixture),positions=new Uint32Array(result.positions.buffer),uv=new Uint32Array(result.uv.buffer),colors=new DataView(result.colors.buffer);
    const actual=Array.from({length:result.positions.length/3},(_,i)=>[...positions.slice(i*3,i*3+3),colors.getUint32(i*4,true),uv[i*4],uv[i*4+1]]).flat();
    const expected=fixture.wordBits.filter((_,i)=>i%9<3||i%9>=6);
    assert.deepEqual(actual,expected,fixture.name);count+=actual.length;
    for(const[key,native]of[['depthDot','nativeDepthDot'],['clipRatio','nativeClipRatio'],['halfSizeX','nativeHalfSizeX'],['halfSizeY','nativeHalfSizeY']]){
      assert.equal(bits(result[key]),bits(fixture[native]),fixture.name+'/'+key);clipWords++;
    }
    assert.equal(bits(result.preparedRollCorrection),fixture.nativeRollWordsU32[0]);
    assert.deepEqual([...result.indices],p.indexBuffer.selectedThreeQuadIndices.slice(0,fixture.inputs.cutout?18:6));
  }
  assert.equal(count,1464);assert.equal(clipWords,84);
  for(const pose of p.placement.poseControls){
    const point=api.prepareNativeSparkforgedImpactGeometry({worldToCamera:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],simulationToWorld:pose.targetMatrixColumnMajor,
      position:pose.offset,size:0,rotation:0,packedColor:0xffffffff,guardPercent:0,sizeClipCoefficients:[0,0,0,100000],preparedRollCorrection:0,uv:p.geometry.sourceAsset.selectedFields.m_CutoutMesh});
    assert.deepEqual([...new Uint32Array(point.positions.buffer).slice(0,3)],pose.calculatedWorldPosition.map(bits),pose.label);
  }
});
test('optimized impact shrink and linear gradient reproduce all original typed current-value controls',()=>{
  for(const row of p.modules.currentValueControls){
    const age=Math.max(Math.fround(Math.fround(row.initialF32-row.remainingF32)/row.initialF32),0);
    const result=api.nativeSparkforgedImpactValuesPrepared(profile,age,row.inputPackedRgba);
    assert.equal(bits(result.size),bits(row.size));assert.equal(result.packedRgba,parseInt(row.color,16));
  }
  assert.ok(api.nativeSparkforgedImpactValuesPrepared(profile,1).size>0,'Original optimized polynomial retains endpoint rounding residue');
});
test('impact birth RNG preserves four parallel lanes and the original five draws for nine source controls',()=>{
  const source=p.modules.birth;
  for(const row of[...source.fixtures,...source.rngControls]){
    const actual=api.nativeSparkforgedImpactRotation({state:row.rngBefore,min:source.rotationConstants[0],max:source.rotationConstants[1],directionThreshold:source.preparedFlipRotation,rotationOffset:source.preparedRotationOffset});
    assert.deepEqual(actual.rotationWords,row.rotationZ.map(bits));assert.deepEqual(actual.stateAfter,row.rngAfter);
  }
  assert.notEqual(Math.fround(2*Math.PI),source.rotationConstants[0]);
  assert.equal(source.serializedFlipRotationAliasProved,false);
});
test('impact percent-age updates match original birth and ordinary kernel snapshots before retirement',()=>{
  for(const row of p.modules.birth.fixtures.filter(row=>row.dt>0))assert.equal(bits(api.stepNativeSparkforgedImpactAge(0,row.dt)),bits(row.age[0]));
  for(const row of p.modules.birth.stepControls)assert.equal(bits(api.stepNativeSparkforgedImpactAge(row.inputAgePercent,row.deltaSeconds)),bits(row.agePercent));
  assert.throws(()=>api.stepNativeSparkforgedImpactAge(0,0),/positive render delta/);
});
test('impact arithmetic rejects unsupported inputs before creating render buffers',()=>{
  assert.throws(()=>api.nativeSparkforgedImpactValuesPrepared(profile,NaN),/normalized age/);
  assert.throws(()=>api.nativeSparkforgedImpactRotation({state:[],min:0,max:1,directionThreshold:0,rotationOffset:0}),/16-word/);
  const fixture=structuredClone(p.geometry.fixtures[0]);fixture.inputs.worldToCamera[3]=1;
  assert.throws(()=>prepare(fixture),/affine/);
});
