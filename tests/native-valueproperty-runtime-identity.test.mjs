import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const proof=JSON.parse(readFileSync('public/reference/native-combat/valueproperty-runtime-identity.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('source TBZ clear route directly reaches replacement store and diagnostic is pinned',()=>{
 assert.equal(sha(readFileSync(proof.diagnostic.path)),proof.diagnostic.sha256);
 const ins=proof.code.flatMap(r=>r.instructions);
 assert.ok(ins.some(i=>i.rva==='0x1f4aea4'&&i.mnemonic==='tbz'&&i.operands==='w14, #3, #0x1f4af60'));
 assert.ok(ins.some(i=>i.rva==='0x1f4af64'&&i.mnemonic==='str'&&i.operands==='x8, [x12, x13]'));
});
test('unconditional flags4 layout is admitted; conditional, ambiguous and missing field0 remain blocked',()=>{
 const code=String.raw`
import importlib.util,struct,json
s=importlib.util.spec_from_file_location('d','tools/extraction/capture_native_valueproperty_identity.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
def record(offset,flags,ptr=0x12345678):
 b=bytearray(32);struct.pack_into('<i',b,0,offset);b[12]=flags;struct.pack_into('<Q',b,16,ptr);return b
r=m.unconditional_vptr_record(record(0,4));assert r['replacementVtable']=='0x12345678'
for bad in [record(0,8),record(0,4)+record(0,4),record(4,4),record(0,4,0)]:
 try:m.unconditional_vptr_record(bad)
 except AssertionError:pass
 else:raise AssertionError('Unsupported layout admitted')
print(json.dumps(r))
`;
 const r=JSON.parse(execFileSync('python3',['-c',code],{encoding:'utf8'}));assert.equal(r.flags,4);assert.equal(r.fieldOffset,0);
});
test('fresh source-map admission rejects alternate/aliased families and rechecks used map contents',()=>{
 const code=String.raw`
import importlib.util,struct,json,hashlib
s=importlib.util.spec_from_file_location('d','tools/extraction/capture_native_valueproperty_identity.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
manager=m.BASE+0x4d810b0;arr=0x10000;mem={};proof={'code':[]}
for rva,b in [(0x1f6be8c,b'abcd'),(0x1f4ad78,b'efgh')]:mem[m.BASE+rva]=bytearray(b);proof['code'].append({'rva':hex(rva),'length':len(b),'sha256':hashlib.sha256(b).hexdigest()})
mem[manager+0xb0]=bytearray(struct.pack('<QQ',0x30000,0x40000));mem[manager+0x490]=bytearray(struct.pack('<Qii',arr,4,4));mem[arr]=bytearray(64)
for k,rva in enumerate([0x4772520,0x4772658,0x4772790,0x47728c8]):
 value=0x20000+k*0x100;desc=0x21000+k*0x100;struct.pack_into('<QQ',mem[arr],k*16,m.BASE+rva,value)
 v=bytearray(32);struct.pack_into('<i',v,0,0);v[12]=4;struct.pack_into('<QQ',v,16,0x30000+k*0x100,desc);mem[value]=v
 d=bytearray(40);struct.pack_into('<Qi',d,24,value,1);mem[desc]=d
calls=[]
def read(name,a,l):
 calls.append((name,a,l))
 for base,b in mem.items():
  if base<=a and a+l<=base+len(b):return bytes(b[a-base:a-base+l])
 raise AssertionError((name,hex(a),l))
direct=m.admit_base_valueproperty(read,m.BASE+0x4772520,proof);assert direct['route']=='direct compiled vtable'and not calls
b=m.admit_base_valueproperty(read,0x30000,proof);assert b['baseValuePropertyLayoutCandidate']and b['sourceBoundUniqueFamily']=='ValueProperty'
assert m.revalidate_runtime_valueproperty(read,b)['stable']
# Same pointer/count, changed used binary-search key: revalidation must reject.
mem[arr][0]^=1;assert not m.revalidate_runtime_valueproperty(read,b)['stable'];mem[arr][0]^=1
# Same manager/entry, changed descriptor and field bytes: also reject.
mem[0x21000][32]^=1;assert not m.revalidate_runtime_valueproperty(read,b)['stable'];mem[0x21000][32]^=1
mem[0x20000][16]^=1;assert not m.revalidate_runtime_valueproperty(read,b)['stable'];mem[0x20000][16]^=1
try:m.admit_base_valueproperty(read,0x30100,proof)
except AssertionError:pass
else:raise AssertionError('Derived family admitted')
struct.pack_into('<Q',mem[0x20100],16,0x30000)
try:m.admit_base_valueproperty(read,0x30000,proof)
except AssertionError:pass
else:raise AssertionError('Aliased family admitted')
print(json.dumps({'base':True,'guardCount':len(b['revalidationReads']),'changedSearchKeyRejected':True,'changedDescriptorRejected':True,'changedFieldRejected':True}))
`;
 const r=JSON.parse(execFileSync('python3',['-c',code],{encoding:'utf8'}));
 assert.equal(r.base,true);assert.ok(r.guardCount>=12);assert.equal(r.changedSearchKeyRejected,true);assert.equal(r.changedDescriptorRejected,true);assert.equal(r.changedFieldRejected,true);
});
