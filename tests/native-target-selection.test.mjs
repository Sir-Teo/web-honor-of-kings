import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const p=JSON.parse(readFileSync('public/reference/native-combat/current-target-selection.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('target diagnostic pins collector, native search and qualified ID roles',()=>{
 assert.equal(sha(readFileSync(p.collector.path)),p.collector.sha256);
 assert.equal(sha(readFileSync(p.identityDependency.path)),p.identityDependency.sha256);
 assert.equal(p.dispatchSlots['0x4bb76b8'],'0x3dcce0c');
 assert.equal(p.admission.currentSkillRecipient,false);
 assert.equal(p.admission.hudHighlightEquivalence,false);
 assert.match(p.sourceContract.manualIntent,/reads48/);
 assert.match(p.sourceContract.selectedIntent,/1f0/);
 assert.equal(p.nativeSearchHostFixtures.length,8);
});
test('passive mirror matches independent native ARM64 map fixtures, validates handles and stops unsupported data',()=>{
 const code=String.raw`
import sys,json,struct
sys.path.insert(0,'tools/extraction');from capture_native_target_selection import resolve_actor_id
p=json.load(open('public/reference/native-combat/current-target-selection.json'));count=0
for fixture in p['nativeSearchHostFixtures']:
 memory=bytearray(0x10000);manager=0x1000;header=manager+0x2e70;array=0x6000;remap=0x7000
 def put(a,fmt,*v):struct.pack_into(fmt,memory,a,*v)
 put(header,'<Q',array);put(header+0x1c,'<I',5 if fixture['wrapped']else 3);put(header+0x20,'<Q',remap);put(header+0x3c,'<I',3);put(header+0x40,'<I',int(fixture['wrapped']))
 for j,(index,key)in enumerate(zip(fixture['physicalIndices'],fixture['keys'])):
  actor=0x8000+j*0x200;put(array+index*32,'<I',key);put(array+index*32+8,'<QI',actor,j+1);put(actor+0xc,'<I',j+1);put(actor+0x34,'<I',key);put(actor+0x50,'<I',142+j);put(remap+j*4,'<I',index-j)
 def read(n,a,l):assert 0<a<a+l<=len(memory);return bytes(memory[a:a+l])
 result=resolve_actor_id(read,manager,fixture['targetId']);assert result['resolved']==fixture['found']
 if fixture['found']:
  assert result['mapPhysicalIndex']==fixture['physicalIndices'][fixture['logicalIndex']]
  actor=int(result['actor'],16);put(actor+0xc,'<I',99)
  try:resolve_actor_id(read,manager,fixture['targetId']);raise RuntimeError('accepted invalid generation')
  except AssertionError:pass
 count+=1
put(header+0x1c,'<I',999999)
try:resolve_actor_id(read,manager,7);raise RuntimeError('accepted oversized map')
except AssertionError:pass
print(count)
`;
 assert.equal(execFileSync('python3',['-c',code],{encoding:'utf8'}).trim(),'8');
});
test('source class-map mode admission rejects alternate layouts and unrelated current vptrs',()=>{
 const code=String.raw`
import sys,struct
sys.path.insert(0,'tools/extraction');from capture_native_target_selection import admit_default_mode,BASE
mem={};key=BASE+0x4772360;manager=BASE+0x4d810b0;replacement=0x7000010000
h=bytearray(16);struct.pack_into('<Qi',h,0,0x1000,1);mem[manager+0x490]=h;mem[manager+0xb0]=bytearray(16)
e=bytearray(16);struct.pack_into('<QQ',e,0,key,0x2000);mem[0x1000]=e
v=bytearray(0x20);struct.pack_into('<Q',v,0x18,0x3000);mem[0x2000]=v
d=bytearray(0x28);struct.pack_into('<Qi',d,0x18,0x4000,1);mem[0x3000]=d
f=bytearray(32);f[0xc]=4;struct.pack_into('<Q',f,0x10,replacement);mem[0x4000]=f
read=lambda n,a,l:bytes(mem[a][:l])
assert admit_default_mode(read,replacement)['record']['flags']==4
for alter,undo in [(lambda:f.__setitem__(0xc,8),lambda:f.__setitem__(0xc,4)),(lambda:struct.pack_into('<i',v,0,8),lambda:struct.pack_into('<i',v,0,0)),(lambda:struct.pack_into('<i',f,0,4),lambda:struct.pack_into('<i',f,0,0))]:
 alter()
 try:admit_default_mode(read,replacement);raise RuntimeError('unsupported layout admitted')
 except AssertionError:pass
 undo()
try:admit_default_mode(read,replacement+8);raise RuntimeError('unrelated vptr admitted')
except AssertionError:pass
print('guarded')
`;
 assert.equal(execFileSync('python3',['-c',code],{encoding:'utf8'}).trim(),'guarded');
});
