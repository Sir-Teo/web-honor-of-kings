#!/usr/bin/env python3
"""Recall's positive abort exceptions, original ARM64 host fixtures only."""
import hashlib,json,struct,sys
from pathlib import Path
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference/recovered')
sys.path.insert(0,str(REF/'angela-s3-particle-transform'))
from core_code import data,dis,rel
sha=lambda b:hashlib.sha256(b).hexdigest()
regions=[('complete ForbidAbility abort entry',0x2e81f08,0x5f0),('mask clear',0x22c3024,0x1c),('mask set reason',0x22c3040,0x44),('mask query',0x22c3084,0x4c),('active skill query wrapper',0x2fac28c,0x10),('filtered active stop',0x2faa734,0x1a8),('component abort',0x3686a00,0x120),('common hurt prefix',0x3595004,0x100),('ordinary movement stop branch',0x368609c,0x40),('same-slot command branch',0x358f6b8,0x40)]
links={0x4a49e80:0x22c3024,0x4a49e90:0x22c3040,0x4a49ea0:0x22c3084,0x4ae9e98:0x2fac28c,0x4ae9d68:0x2faa734,0x4b35b88:0x3686a00}
assert all(rel[k]==v for k,v in links.items())
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
def write(a,b):
 for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
  if p not in pages:u.mem_map(p,4096);pages.add(p)
 u.mem_write(a,b)
def q(a,v):write(a,struct.pack('<Q',v))
def w(a,v):write(a,struct.pack('<I',v))
for _,a,n in regions[:4]:write(a,data(a,n))
write(0x100000,bytes.fromhex('c0035fd6'));write(0x300000,bytes(0x10000))
q(0x4a4e9c8,0x100000)
for k,v in links.items():q(k,v)
evt,template,actor,slot,active,mask=range(0x200000,0x206000,0x1000)
for a in [evt,template,actor,slot,active,mask]:write(a,bytes(0x1000))
q(evt+0x10,template)
for off,obj,g in [(0x38,actor,1),(0x50,slot,2),(0x68,active,3)]:q(evt+off,obj);w(evt+off+8,g);w(obj+0xc,g)
q(active+0x168,mask);w(active+0x170,4);w(mask+0xc,4)
# Exact serialized Recall flags; current-skill filters and dynamic override bits false.
for off in [0xb8,0xba,0xbb,0xbc,0xbd,0xbe,0xc0,0xc1,0xc2,0xc3,0xc6,0xc7]:write(template+off,b'\1')
u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,evt);u.reg_write(UC_ARM64_REG_X30,0x100004)
u.emu_start(0x2e81f08,0x100004,count=2000)
expected=[1,1,1,1,1,0,1,0,1,1,0,1,0,0,1,1]
actual=list(u.mem_read(mask+0x11,16));assert actual==expected,(actual,expected)
fixtures=[]
for moveSuppression in [0,1,255]:
 write(mask+0x10,bytes([moveSuppression]))
 for reason in range(18):
  u.reg_write(UC_ARM64_REG_X0,mask);u.reg_write(UC_ARM64_REG_W1,reason);u.reg_write(UC_ARM64_REG_X30,0x100004)
  u.emu_start(0x22c3084,0x100004,count=40)
  got=u.reg_read(UC_ARM64_REG_W0);want=int(reason<16 and bool(expected[reason]) and (reason!=14 or moveSuppression==0));assert got==want
  fixtures.append(dict(reason=reason,moveSuppressionByte=moveSuppression,allowed=bool(got)))
proof=dict(schemaVersion=1,scope='Exact Recall authored abort exceptions after admitted ForbidAbility caches; original instruction host execution, no native target calls',source=dict(path=str(REF/'gamecore-live-executable/libGameCore-live-code.so'),sha256=sha((REF/'gamecore-live-executable/libGameCore-live-code.so').read_bytes())),pointerFixups={hex(k):hex(v)for k,v in links.items()},code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),instructions=dis(a,l))for n,a,l in regions],generator=dict(path='tools/extraction/build_native_recall_interruptions.py',sha256=sha(Path(__file__).read_bytes())),entryFixture=dict(cachedHandlesValid=True,dynamicOverrides=False,loggerOnlyStub=True,trueTemplateOffsets=[hex(x)for x in [0xb8,0xba,0xbb,0xbc,0xbd,0xbe,0xc0,0xc1,0xc2,0xc3,0xc6,0xc7]],outputReasonBytes=actual),queryFixtures=fixtures,contract=dict(positiveExceptions='forbidSkillAbort clears reasons0..15; authored true filters restore selected reason bytes. Move14 additionally requires suppression byte10 zero.',filterMapping={'Skill0':0,'Skill1':1,'Skill2':2,'Skill3':3,'SkillEX3':4,'Skill4':5,'Skill5':6,'Skill7':8,'Skill9':9,'Skill11':11,'Move':14,'Damage':15},damage='Common3595004 after cancellation predicate requests reason15 before HurtComponent computation unless payload damageType+fc==3. No HP loss, shield result or attacker Monster gate appears in this prefix.',stop='3686a00 forwards admitted active handle to2faa734; mask false returns0, true requests active context virtual78(0,0). Concrete context binding, callbacks and Action teardown remain external.'),limits=['No live Recall active context/slot admission or full cancellation trace.','Skill-slot and abort-reason enums differ; no same-Recall reinput rule inferred.','Damage early rejection and Hero-specific pre-common gates still apply. Shield/HP computation is downstream; no universal claim for rejected damage.','Control reason13 uses independent delayed-stop path from existing proof; death route is not joined.','Existing actor/controller contributions may change effective mask or movement suppression byte.'])
out=ROOT/'public/reference/native-combat/recall-interruptions.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
