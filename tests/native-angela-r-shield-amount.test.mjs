import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const bytes=await readFile('public/reference/native-combat/angela-s3-shield-amount.json'),p=JSON.parse(bytes);
const result=await build({entryPoints:['src/native-angela-r-shield-amount.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const g={actualOriginatingSlot3RankAndUnchanged142310Row:true,suppliedEffectiveApSnapshotFromSelectedNativeProvider:true,ordinarySingleLayerNoDynamicParameterOverrides:true,neutralPacketFactorsAndZeroShieldPropertyContribution:true,emptyReductionCollectionAndZeroPackedSourceWords:true};
test('staged shield amount reproduces all neutral original ARM fixtures including negative and overflowing AP',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_ANGELA_R_SHIELD_AMOUNT_SOURCE.sha256);
 const neutral=p.fixtures.filter(f=>!Object.keys(f.decodedPropertyFields).length);assert.equal(neutral.length,10);
 for(const f of neutral)assert.equal(api.nativeAngelaRShieldBaselinePrepared(f.preparedRank,f.preparedEffectiveAP,g),f.emptyReductionListAmount);
 assert.equal(api.nativeAngelaRShieldBaselinePrepared(2,100,g),1388);
 assert.equal(api.nativeAngelaRShieldBaselinePrepared(1,250000,g),-208646);
});
test('shield baseline requires actual rank/AP and explicit neutral modifier admissions',()=>{
 for(const key of Object.keys(g))assert.throws(()=>api.nativeAngelaRShieldBaselinePrepared(1,0,{...g,[key]:false}),RangeError);
 for(const rank of [0,4,1.5,NaN])assert.throws(()=>api.nativeAngelaRShieldBaselinePrepared(rank,0,g),RangeError);
 for(const ap of [-2147483649,2147483648,.5,NaN,Infinity])assert.throws(()=>api.nativeAngelaRShieldBaselinePrepared(1,ap,g),RangeError);
 const modified=p.fixtures.find(f=>Object.keys(f.decodedPropertyFields).length);assert.notEqual(api.nativeAngelaRShieldBaselinePrepared(modified.preparedRank,modified.preparedEffectiveAP,g),modified.propertyModifiedAmount);
});
