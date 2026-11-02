#!/usr/bin/env python3
"""Original four penetration snapshot reads and HurtData copy. Offline only."""
from pathlib import Path
import hashlib,json
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
seed=ROOT/'tools/extraction/build_native_critical_hit.py'
ns={'__file__':str(seed)}
exec(compile(seed.read_text().split("if __name__=='__main__':")[0],str(seed),'exec'),ns)
VM,data,dis,rel,manifest=[ns[k] for k in ['VM','data','dis','rel','manifest']]
sha=lambda b:hashlib.sha256(b).hexdigest()

def fixture(values):
 v=VM();source,properties,ssf,payload,handle=0x200000,0x201000,0x202000,0x203000,0x204000
 v.q(handle,source);v.q(source+0x188,properties)
 offsets=[0x270,0x2a0,0x750,0x780]
 pointers=[0x205000+i*0x100 for i in range(4)]
 for offset,pointer in zip(offsets,pointers):v.q(properties+offset,pointer)
 reads=[];current=list(values)
 def getter(m):
  pointer=m.u.reg_read(UC_ARM64_REG_X0);index=pointers.index(pointer)
  assert m.u.reg_read(UC_ARM64_REG_W1)==1 and m.u.reg_read(UC_ARM64_REG_W2)==0
  reads.append(index);m.reg(UC_ARM64_REG_W0,current[index])
 v.code(0x2c7ad80,0x80);v.stub(0x4ac4b48,getter)
 v.reg(UC_ARM64_REG_X21,handle);v.reg(UC_ARM64_REG_X22,ssf+0x180);v.reg(UC_ARM64_REG_X24,0x4ac4000)
 v.start(0x2c7ad80,0x2c7ae00)
 snapshot=[v.read(ssf+0x180+offset) for offset in [0x18,0x1c,0x20,0x24]]
 assert reads==[0,1,2,3] and snapshot==values
 # Getter state can change after creation; the builder copies retained bytes.
 current[:]=[0,0,0,0]
 v.code(0x412e4fc,0x34);v.reg(UC_ARM64_REG_X20,ssf);v.reg(UC_ARM64_REG_X19,payload)
 v.start(0x412e4fc,0x412e530)
 hurt=[v.read(payload+offset) for offset in [0x88,0x8c,0x90,0x94]]
 assert hurt==snapshot and reads==[0,1,2,3]
 return dict(effectiveGetterInputs=values,readPropertyIds=[7,8,33,34],getterArguments=[1,0],snapshot=snapshot,sourceValuesAfterSnapshot=list(current),hurt=hurt,getterCalls=len(reads),builderDoesNotRereadSource=True)

fixtures=[fixture(v) for v in [[0,0,0,0],[0,0,0,4500],[0,60,0,4500],[17,120,2300,4500],[-1,-2,12000,15000]]]
path=ROOT/'public/reference/native-combat/mitigation.json'
ranges=[('Four source penetration getters and snapshot stores',0x2c7ad80,0x80),('SSF snapshot copy into HurtData',0x412e4fc,0x34)]
out=dict(schemaVersion=1,authority='Original ARM64 snapshot/read-copy fragments on explicit effective getter inputs; no native target calls.',nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),dependencies=[dict(path=str(path.relative_to(ROOT)),sha256=sha(path.read_bytes()))],fixtures=fixtures,code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n)) for name,a,n in ranges],relocations=[dict(slotRva='0x4ac4b48',targetRva=hex(rel[0x4ac4b48]))],contract=['Source property7/8/33/34 getters use arguments1,0; source values supplied explicitly at getter endpoints.','Source snapshot offsets18/1C/20/24 become Hurt88/8C/90/94. Builder copies existing snapshot bytes rather than rereading equipment.','Browser capture phases follow each existing packet amount preparation: active amount ticks and released/queried HouYi companion snapshots remain distinct.'],limits=['Bounded original instruction fragments only; preceding valid-handle/source admission is supplied.','Does not establish universal native root/query snapshot-production time or optional controller live-stat overrides.','Target armor is a separate impact-time input; this source snapshot is not a defender snapshot.','No item/property accumulation, cap or actor growth is inferred from endpoint inputs.'])
p=ROOT/'public/reference/native-equipment/pierce-snapshot.json';p.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(dict(path=str(p),fixtures=len(fixtures))))
