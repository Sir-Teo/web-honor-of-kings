import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const proof=JSON.parse(readFileSync('public/reference/native-combat/angela-stat-getter-branches.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('narrow active callback is pinned to complete outer-getter ARM64 execution without stubs',()=>{
 assert.equal(sha(readFileSync(proof.helper.path)),proof.helper.sha256);
 assert.equal(proof.hostEmulation.nativeTargetCalls,0);assert.equal(proof.hostEmulation.fixtures.length,7);
 assert.match(proof.hostEmulation.stubs,/None/);
 assert.equal(proof.hostEmulation.fixtures[0].hostArm64GetterResult,18);
 assert.equal(proof.hostEmulation.fixtures[1].hostArm64GetterResult,86);
 assert.equal(proof.hostEmulation.fixtures[4].hostArm64GetterResult,25);
});
test('pure callback arithmetic matches all independent ARM64 getter fixtures including inner clamp ordering',()=>{
 const code=String.raw`
import importlib.util,struct,json
s=importlib.util.spec_from_file_location('b','tools/extraction/native_stat_getter_branches.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
proof=json.load(open('public/reference/native-combat/angela-stat-getter-branches.json'))
for f in proof['hostEmulation']['fixtures']:
 p=bytearray(0x148)
 for o,v in f['decodedPropertyInputs'].items():
  v&=0xffffffff;struct.pack_into('<I',p,int(o,16),((v>>19)|(v<<13))&0xffffffff)
 struct.pack_into('<I',p,0x84,f['propertyId']);p[0x96]=f['negativeAllowed96']
 assert m.active_dynamic_zero_value(p,f['levelValue28'])==f['hostArm64GetterResult'],f
print('ok')
`;
 assert.equal(execFileSync('python3',['-c',code],{encoding:'utf8'}).trim(),'ok');
});
test('fresh branch reads admit only exact callback, dynamicCfg0, sole key18 miss and stable contents',()=>{
 const code=String.raw`
import importlib.util,struct,json
s=importlib.util.spec_from_file_location('b','tools/extraction/native_stat_getter_branches.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
p=bytearray(0x148);w=bytearray(0xb08);cb=bytearray(0x6c);vt=bytearray(0x18);mh=bytearray(0x20);entry=bytearray(0x28);level=bytearray(0x30)
def put(b,o,v):
 v&=0xffffffff;struct.pack_into('<I',b,o,((v>>19)|(v<<13))&0xffffffff)
struct.pack_into('<I',p,0x84,4);put(p,0x48,75);put(p,0x4c,110000);put(p,0x60,10000);struct.pack_into('<Q',p,0xb8,0x10000);struct.pack_into('<Q',p,0xd0,0x12000)
struct.pack_into('<Q',cb,0,0x11000);struct.pack_into('<Q',cb,0x20,m.BASE+0x2fcf6dc);cb[0x68]=1;struct.pack_into('<Q',vt,0x10,m.BASE+0x3b07d08)
struct.pack_into('<Q',mh,0,0x13000);struct.pack_into('<I',mh,0x1c,1);struct.pack_into('<I',entry,0,18)
struct.pack_into('<Q',w,0x78,0x14000);struct.pack_into('<I',w,0x80,5);struct.pack_into('<I',level,0xc,5);put(level,0x28,2)
mem={0x10000:cb,0x11000:vt,0x12000:mh,0x13000:entry,0x14000:level}
def read(n,a,l):
 for base,b in mem.items():
  if base<=a and a+l<=base+len(b):return bytes(b[a-base:a-base+l])
 raise AssertionError((n,a,l))
def inspect():
 c={'codeValidated':True};return m.inspect_active_dynamic_zero(read,'test',p,w,False,{},c),c
r,c=inspect();assert r['effectiveValueAdmitted']and r['value']==86 and r['decodedLevel28']==2
assert m.revalidate_stat_branches(read,c)['stable']
put(level,0x28,3);assert not m.revalidate_stat_branches(read,c)['stable'];put(level,0x28,2)
put(p,0x78,1);assert not inspect()[0]['effectiveValueAdmitted'];put(p,0x78,0)
for key in [2,4,1,19]:
 struct.pack_into('<I',entry,0,key);assert not inspect()[0]['effectiveValueAdmitted']
struct.pack_into('<I',entry,0,18);struct.pack_into('<Q',cb,0x20,m.BASE+0x2fcf61c);assert not inspect()[0]['effectiveValueAdmitted'];struct.pack_into('<Q',cb,0x20,m.BASE+0x2fcf6dc)
struct.pack_into('<Q',vt,0x10,m.BASE+0x3b07d18);assert not inspect()[0]['effectiveValueAdmitted'];struct.pack_into('<Q',vt,0x10,m.BASE+0x3b07d08)
cb[0x68]=0;assert not inspect()[0]['effectiveValueAdmitted'];cb[0x68]=1
struct.pack_into('<I',level,0xc,6);assert not inspect()[0]['effectiveValueAdmitted']
print('ok')
`;
 assert.equal(execFileSync('python3',['-c',code],{encoding:'utf8'}).trim(),'ok');
});
