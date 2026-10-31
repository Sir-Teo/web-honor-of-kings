import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {nativeRecoveryManaRequestPrepared} from '../src/native-recovery-mana.ts';
const proof=JSON.parse(readFileSync(new URL('../public/reference/native-combat/recovery-mana.json',import.meta.url)));
const admission={actualFunction58AndLiteralParameters:true,validTargetAndResourceHandles:true,noOtherAmountTermsOrParameterOverrides:true,neutralEnergyPreSetterHooks:true};

test('Recovery mana requests match complete original function58 ARM executions for both configured variants',()=>{
  for(const f of proof.fixtures)assert.deepEqual(nativeRecoveryManaRequestPrepared(f.input,admission),f.request,JSON.stringify(f.input));
  const bytes=readFileSync(new URL('../src/native-recovery-mana.ts',import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),proof.helper.sha256);
});

test('flat32 and700 basis points of maximum remain distinct integer requests before the final cap',()=>{
  const input={currentMana:599,maximumMana:601,calculationType:0,amount:32,phase:1,resourceKind:0,resolvedConfigKind:0};
  assert.deepEqual(nativeRecoveryManaRequestPrepared(input,admission),{desiredMana:631,notify:0});
  assert.deepEqual(nativeRecoveryManaRequestPrepared({...input,calculationType:1,amount:700},admission),{desiredMana:641,notify:0});
  assert.equal(nativeRecoveryManaRequestPrepared({...input,currentMana:100,maximumMana:640,calculationType:1,amount:700},admission).desiredMana,144);
  assert.equal(nativeRecoveryManaRequestPrepared({...input,currentMana:100,maximumMana:640,calculationType:1,amount:700,phase:2},admission),null);
  assert.equal(nativeRecoveryManaRequestPrepared({...input,resolvedConfigKind:1},admission),null);
});

test('function58 metadata registration, exact thunk and configured source parameter rows remain authenticated',()=>{
  assert.equal(proof.registration.method.functionType,58);
  assert.equal(proof.registration.method.callbackRva,'0x43119fc');
  assert.equal(proof.bindings['0x4bee3e8'],'0x431161c');
  assert.deepEqual(proof.rows.map(r=>[r.combineId,...r.function.parameters.slice(0,2)]),[[900009,1,700],[90019,0,32]]);
  for(const c of proof.registration.pairedCaptures){assert.equal(createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.receipt.sha256);}
  assert.throws(()=>nativeRecoveryManaRequestPrepared({...proof.fixtures[0].input,amount:.5},admission));
  assert.throws(()=>nativeRecoveryManaRequestPrepared(proof.fixtures[0].input,{...admission,neutralEnergyPreSetterHooks:false}));
});
