import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const p=JSON.parse(readFileSync('public/reference/native-combat/angela-current-stats-collector.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('collector source and exact native getter/decoder dependencies are pinned',()=>{
 assert.equal(sha(readFileSync(p.collector.path)),p.collector.sha256);
 for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 const decoder=p.code.find(r=>r.rva==='0x40d46cc').instructions;
 assert.ok(decoder.some(i=>i.mnemonic==='ror'&&i.operands==='w0, w8, #0xd'));
});
test('ordinary passive decoder respects signed32 arithmetic, overrides and unadmitted branches',()=>{
 const code=String.raw`
import importlib.util,json,struct
s=importlib.util.spec_from_file_location('collector','tools/extraction/capture_native_angela_stats.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
p=bytearray(0x148);w=bytearray(0xb08)
def put(o,v):
 n=v&0xffffffff;enc=((n>>19)|(n<<13))&0xffffffff;struct.pack_into('<I',p,o,enc)
for o,v in [(0x48,100),(0x50,8),(0x54,333),(0x58,7),(0x5c,9),(0x60,12345),(0x64,1000),(0x68,2000)]:put(o,v)
struct.pack_into('<I',p,0x84,2)
r=m.ordinary_candidate(p,w,0,False);assert r['value']==684 and r['effectiveValueAdmitted']
assert m.decoded(p,0x48)==100
assert not m.ordinary_candidate(p,w,None,False)['effectiveValueAdmitted']
assert not m.ordinary_candidate(p,w,1,False)['effectiveValueAdmitted']
assert not m.ordinary_candidate(p,w,0,True)['effectiveValueAdmitted']
struct.pack_into('<Q',p,0xb8,1234);assert not m.ordinary_candidate(p,w,0,False)['effectiveValueAdmitted']
put(0x8c,77);assert m.ordinary_candidate(p,w,None,True)['value']==77
p[0x140]=1;assert m.ordinary_candidate(p,w,None,True)['value']==0
p=bytearray(0x148);struct.pack_into('<I',p,0x84,2)
put(0x54,2147483647);put(0x60,10000);assert m.ordinary_candidate(p,w,0,False)['value']==0
print(json.dumps({'ordinary':r['value'],'overflowClamped':0,'targetCalls':0}))
`;
 const r=JSON.parse(execFileSync('python3',['-c',code],{encoding:'utf8'}));assert.deepEqual(r,{ordinary:684,overflowClamped:0,targetCalls:0});
});
test('collector requires current expected actor/generation and keeps live results outside public resources',()=>{
 const help=execFileSync('python3',[p.collector.path,'--help'],{encoding:'utf8'});
 assert.match(help,/--expected-actor/);assert.match(help,/--expected-generation/);
 assert.match(p.collector.privateOutputDirectory,/hok-reference\/recovered\/current-tutorial$/);
 assert.equal(p.inputs.lockedTarget,'Not implemented; no unsupported heap search or guessed handle.');
});
