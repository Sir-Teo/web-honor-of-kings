import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';

test('exact retained ARM thunks decode their pointer cells and reject a mismatched branch register',async()=>{
 const p=JSON.parse(await readFile('public/reference/native-entities/jungle-startup-dispatch.json'));
 const cases=p.slots.map(s=>({pc:s.thunkRva,hex:p.source.find(x=>x.rva===s.thunkRva).bytesHex,cell:s.cellRva}));
 const code=`import sys,json,struct
sys.path.insert(0,'tools/extraction')
from native_source_thunk import decode_thunk
for c in json.load(sys.stdin):
 b=bytes.fromhex(c['hex']);pc=int(c['pc'],16)
 assert decode_thunk(pc,b)==int(c['cell'],16)
 bad=bytearray(b);v=struct.unpack_from('<I',bad,8)[0];struct.pack_into('<I',bad,8,v^(1<<5))
 assert decode_thunk(pc,bad) is None
assert decode_thunk(0x1000,bytes(12)) is None
assert decode_thunk(0x8000,bytes.fromhex('e8fffff0013942f920001fd6'))==0x7470
print('ok')
`;
 const r=spawnSync('python3',['-c',code],{input:JSON.stringify(cases),encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);assert.equal(r.stdout.trim(),'ok');
});
