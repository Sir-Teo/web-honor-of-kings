import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(readFileSync(new URL('public/reference/native-combat/angela-s3-shield-amount.json',root)));
const wrap=v=>Number(BigInt.asIntN(32,BigInt(v)));
const scale=(a,b)=>Math.trunc(wrap(a*b)/10000);

test('successor seal retains source bytes, generator, source row and growth policy dependencies',()=>{
  for(const d of [p.dependency,p.growthPolicyDependency,p.generator])assert.equal(sha(readFileSync(new URL(d.path,root))),d.sha256,d.path);
  for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256,c.rva);}
  assert.equal(p.bindings['0x4be0288'],'0x412ffa8');assert.equal(p.bindings['0x4be02a0'],'0x4130dfc');
  assert.equal(p.bindings['0x4be02a8'],'0x4130f5c');assert.equal(p.bindings['0x4be04c8'],'0x413b514');
  assert.equal(p.bindings['0x4bdadb0'],'0x40d46cc');
  const source=JSON.parse(readFileSync(new URL(p.dependency.path,root)));
  assert.equal(Buffer.from(source.combine.rowHex,'hex')[0x39b],0);
  assert.equal(source.combine.parameters[17],0);assert.equal(source.combine.growth[17],0);
});

test('original rank reader, AP packet and two signed low32 scale stages produce bounded baseline',()=>{
  const neutral=p.fixtures.filter(f=>Object.keys(f.decodedPropertyFields).length===0);
  assert.equal(neutral.length,10);
  for(const f of neutral){
    assert.deepEqual([...new Set(f.requestedSlotIndices)],[3]);
    const flat=850+450*(f.preparedRank-1);
    assert.equal(f.packet['0x104'],flat);assert.equal(f.packet['0x80'],f.preparedEffectiveAP);
    assert.equal(f.packet['0x100'],0);assert.equal(f.packet['0x10c'],8800);
    assert.equal(f.packet['0x154'],10000);assert.equal(f.packet['0x158'],10000);
    const ordinary=flat+Math.trunc(f.preparedEffectiveAP*8800/10000);
    assert.equal(f.commonPacketAmount,scale(scale(ordinary,10000),10000));
    assert.equal(f.propertyModifiedAmount,f.commonPacketAmount);
    assert.equal(f.zeroPackedContribution,0);assert.equal(f.emptyReductionListAmount,f.commonPacketAmount);
  }
  assert.deepEqual(neutral.slice(0,3).map(f=>f.commonPacketAmount),[850,1300,1750]);
  assert.equal(neutral.find(f=>f.preparedEffectiveAP===250000).commonPacketAmount,-208646);
  assert.equal(neutral.find(f=>f.preparedEffectiveAP===1000000).commonPacketAmount,21856);
});

test('property modifier original decoder and arithmetic remain distinct from neutral policy and installation',()=>{
  assert.deepEqual(p.fixtures.slice(-3).map(f=>[f.commonPacketAmount,f.propertyModifiedAmount]),[[1388,1740],[850,1020],[850,1020]]);
  for(const f of p.fixtures){assert.equal(f.zeroPackedContribution,0);assert.equal(f.emptyReductionListAmount,f.propertyModifiedAmount);}
  assert.match(p.prepared.join(' '),/supplied originating slot3/);
  assert.match(p.prepared.join(' '),/no live actor provider/);
  assert.match(p.unknown.join(' '),/setter arbitration/);assert.match(p.unknown.join(' '),/Default property field construction/);
});
