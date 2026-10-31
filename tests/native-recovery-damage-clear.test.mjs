import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {nativeRecoveryDamageClearPrepared} from '../src/native-recovery-damage-clear.ts';
const proof=JSON.parse(readFileSync(new URL('../public/reference/native-combat/recovery-damage-clear.json',import.meta.url)));
test('Recovery rule6 clearing matches original native hurt gate and specific-list consumer',()=>{
 assert.equal(createHash('sha256').update(readFileSync(new URL('../src/native-recovery-damage-clear.ts',import.meta.url))).digest('hex'),proof.helper.sha256);
 assert.equal(proof.sourceCombine.clearRule,6);
 assert.deepEqual(proof.actorTypeEnum.map(e=>[e.name,e.value]),[['ACTOR_TYPE_HERO',0],['ACTOR_TYPE_MONSTER',1],['ACTOR_TYPE_ORGAN',2]]);
 for(const f of proof.fixtures.filter(f=>f.targetCountHandleValid))assert.equal(nativeRecoveryDamageClearPrepared(f.input,true),f.recoveryRule6Stopped,JSON.stringify(f.input));
 assert.deepEqual(proof.fixtures[0].stoppedIndices,[4,1,0]);
 assert.deepEqual(proof.fixtures[1].stoppedRules,[8,1]);
});
test('source type and packet gate control cancellation independently of final HP or shield amounts',()=>{
 const ordinary={incomingRule:1,packetSuppressClear13b:false,sourceHandleValid:true,sourceActorType:0};
 assert.equal(nativeRecoveryDamageClearPrepared(ordinary,true),true);
 assert.equal(nativeRecoveryDamageClearPrepared({...ordinary,sourceActorType:1},true),false);
 assert.equal(nativeRecoveryDamageClearPrepared({...ordinary,sourceActorType:2},true),true);
 assert.equal(nativeRecoveryDamageClearPrepared({...ordinary,packetSuppressClear13b:true},true),false);
 assert.equal(nativeRecoveryDamageClearPrepared({...ordinary,sourceHandleValid:false},true),false);
 assert.throws(()=>nativeRecoveryDamageClearPrepared({...ordinary,incomingRule:2},true));
 assert.throws(()=>nativeRecoveryDamageClearPrepared(ordinary,false));
});
