import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(readFileSync('public/reference/native-hero-animation/angela-s1-stop-move-message.json'));
test('source1a5 dispatch proof pins current empty observation and retains moving-cast qualifications',()=>{
 const profile=readFileSync('src/native-angela-s1-stop-move-message-profile.ts','utf8');assert.equal(sha(readFileSync('public/reference/native-hero-animation/angela-s1-stop-move-message.json')),profile.match(/"sha256": "([a-f0-9]+)"/)[1]);
 for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 assert.equal(sha(readFileSync(p.collector.path)),p.collector.sha256);
 assert.equal(p.currentObservation.normalCount,0);assert.equal(p.currentObservation.onceCount,0);assert.equal(p.currentObservation.stableUsedBytes,true);
 assert.equal(p.managerIdentity.compiledVtableRva,'0x4900a30');assert.equal(p.admission.ordinaryMovingCastRetainsRun,false);assert.equal(p.admission.allStopMoveMovementEffects,false);assert.equal(p.admission.futureCastTimeListenersEmpty,false);
 assert.match(p.dispatchContract.ordinaryHeroControlEvent,/controller\+8f0/);assert.equal(p.nativePointerFixups['0x48afad0'],'0x35a78e8');
 assert.equal(p.emulation.calleeStubs,0);assert.equal(p.emulation.fullDispatchAndCalleesForEmptyBranch,true);
 for(const f of p.fixtures)assert.equal(f.entryAndManagerBytesUnchanged,true);
});
test('collector rejects nonempty/pending/reentrant entry alternatives and unproved relocated class layouts',()=>{
 const script=String.raw`
import sys,struct,hashlib
sys.path.insert(0,'tools/extraction')
from capture_native_run_stop_callbacks import empty_message_entry_admitted,admit_runtime_event_manager,BASE
b=bytearray(72);assert empty_message_entry_admitted(b)
for off,width,value in [(0x1c,4,1),(0x3c,4,1),(0x42,1,1),(0x43,1,1),(0x40,2,16),(0x40,2,65535)]:
 c=b[:];c[off:off+width]=value.to_bytes(width,'little');assert not empty_message_entry_admitted(c)
assert not empty_message_entry_admitted(bytes(71))
key=BASE+0x4900a30;runtime=0x72f9860bd0;manager=BASE+0x4d810b0;array=0x200000;value=0x300000;desc=0x400000;fields=0x500000
proof={'code':[{'rva':hex(rva),'length':1,'sha256':hashlib.sha256(bytes([i])).hexdigest()}for i,rva in enumerate([0x1f6be8c,0x1f4ad78])]}
def run(changes={}):
 data={BASE+0x1f6be8c:bytes([0]),BASE+0x1f4ad78:bytes([1]),manager+0xb0:struct.pack('<QQ',runtime-16,runtime+32),manager+0x490:struct.pack('<QiI',array,3,0),array:struct.pack('<QQ',key-8,0),array+16:struct.pack('<QQ',key,value),array+32:struct.pack('<QQ',key+8,0)}
 v=bytearray(32);struct.pack_into('<i',v,0,0);struct.pack_into('<Q',v,24,desc);data[value]=bytes(v)
 d=bytearray(40);struct.pack_into('<Q',d,24,fields);struct.pack_into('<i',d,32,1);data[desc]=bytes(d)
 f=bytearray(32);struct.pack_into('<i',f,0,0);f[12]=4;struct.pack_into('<Q',f,16,runtime);data[fields]=bytes(f)
 data.update(changes);seen=[]
 def read(n,a,l):
  seen.append(a);assert a in data and len(data[a])==l,(n,hex(a),l);return data[a]
 result=admit_runtime_event_manager(read,runtime,proof);assert result['compiledVtableRva']=='0x4900a30';assert len(seen)<15
 return data
base=run()
for address,offset,width,new in [(value,0,4,1),(fields,12,1,8),(fields,16,8,runtime+8),(array,0,8,key)]:
 b=bytearray(base[address]);b[offset:offset+width]=new.to_bytes(width,'little')
 try:run({address:bytes(b)})
 except AssertionError:pass
 else:raise AssertionError('Unproved layout admitted')
print('guarded relocation and empty-entry cases passed')
`;
 const r=spawnSync('python3',['-c',script],{encoding:'utf8'});assert.equal(r.status,0,r.stdout+r.stderr);
});
