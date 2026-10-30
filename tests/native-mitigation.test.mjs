import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const b=await build({entryPoints:['src/native-mitigation.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {nativeArmorStage:stage,nativeArmorReductionBasis:reduction,NATIVE_MITIGATION_BASELINE:baseline,NATIVE_MITIGATION_SOURCE:source,NATIVE_DAMAGE_TYPE:type,NATIVE_ARMOR_PROPERTY:property}=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const input={amount:100,defense:150,targetLevel:1,flatPenetration:0,percentPenetrationBasisPoints:0,damageType:type.physical};
test('native armor stage stays bound to sole source row and typed metadata IDs',()=>{
 const raw=readFileSync('public/reference/native-combat/mitigation.json'),proof=JSON.parse(raw);
 assert.equal(source.proofSha256,createHash('sha256').update(raw).digest('hex'));
 assert.equal(proof.configurationInstallation.joined,true);
 assert.equal(proof.configurationInstallation.nestedBlockOffset+proof.configurationInstallation.nestedDataRefOffset,proof.configurationInstallation.contextDataRefOffset);
 assert.equal(proof.configurationInstallation.nativeTableId,208);assert.equal(proof.configurationInstallation.selectedRowId,1);
 assert.equal(proof.configurationInstallation.rowBytesEqualPackagedRow,true);
 assert.equal(source.tableSha256,proof.table.sha256);assert.equal(baseline.configHandleJoinPending,false);
 assert.equal(baseline.physical.constant,proof.table.row.dwN_PhysicsDefend);assert.equal(baseline.magical.constant,600);
 assert.deepEqual(property,{physicalDefense:3,magicalDefense:4,physicalFlatPenetration:7,magicalFlatPenetration:8,physicalPercentPenetration:33,magicalPercentPenetration:34});
});
test('source quantization preserves two integer divisions rather than one float fraction',()=>{
 assert.deepEqual(stage(input),{damage:80,effectiveDefense:150,reductionBasisPoints:2000});
 assert.deepEqual(stage({...input,defense:151}),{damage:79,effectiveDefense:151,reductionBasisPoints:2010});
 assert.equal(Math.trunc(100*600/(600+151)),79);
 // Combining the native divisions loses the source quantization here.
 assert.equal(stage({...input,defense:1,amount:10000}).damage,9984);
 assert.equal(Math.trunc(10000*600/601),9983);
 const {amount,...armorOnly}=input;
 assert.equal(reduction(armorOnly),2000);
});
test('flat penetration precedes percentage and payload extras join the matching stage',()=>{
 assert.deepEqual(stage({...input,flatPenetration:50,percentPenetrationBasisPoints:5000}),{damage:92,effectiveDefense:50,reductionBasisPoints:769});
 assert.equal(stage({...input,extraFlatPenetration:50,extraPercentPenetrationBasisPoints:5000}).damage,92);
 assert.equal(stage({...input,flatPenetration:200}).damage,100);
 assert.equal(stage({...input,defense:-150}).damage,100);
});
test('both normal damage types share source coefficients; bypass and other types reduce zero',()=>{
 assert.deepEqual(stage({...input,damageType:type.magical}),stage(input));
 for(const change of [{bypassArmor:true},{damageType:type.trueDamage},{damageType:3}])assert.deepEqual(stage({...input,...change}),{damage:100,effectiveDefense:0,reductionBasisPoints:0});
 assert.deepEqual(stage({...input,targetLevel:15}),stage(input));
 assert.throws(()=>stage({...input,amount:1.5}),/signed32-bit/);
});
