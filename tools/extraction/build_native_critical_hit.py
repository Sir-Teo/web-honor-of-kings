#!/usr/bin/env python3
"""Bounded ordinary critical-hit evidence. Offline original ARM64; no target calls."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');REC=REF/'recovered'
sha=lambda b:hashlib.sha256(b).hexdigest()
manifest=json.loads((REC/'gamecore-live-executable/manifest.json').read_bytes())
assert sha((REC/'gamecore-live-executable/libGameCore-live-code.so').read_bytes())==manifest['derivedSha256']
assert sha((REC/'libGameCore-valid.so').read_bytes())==manifest['sourceSha256']
sys.path.insert(0,str(REC/'angela-s3-particle-transform'))
from core_code import data,dis,rel
S32=lambda n:struct.unpack('<i',struct.pack('<I',n&0xffffffff))[0]
class VM:
 def __init__(self):
  self.u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);self.pages=set();self.stubs={};self.calls=[]
  self.ensure(0x100000,0x1000);self.ensure(0x200000,0x20000);self.ensure(0x300000,0x10000)
  self.u.hook_add(UC_HOOK_CODE,self.hook)
 def ensure(self,a,n):
  for page in range(a&~4095,(a+n+4095)&~4095,4096):
   if page not in self.pages:self.u.mem_map(page,4096);self.pages.add(page)
 def code(self,a,n):self.ensure(a,n);self.u.mem_write(a,data(a,n))
 def q(self,a,v):self.ensure(a,8);self.u.mem_write(a,struct.pack('<Q',v))
 def w(self,a,v):self.ensure(a,4);self.u.mem_write(a,struct.pack('<I',v&0xffffffff))
 def read(self,a):return struct.unpack('<i',self.u.mem_read(a,4))[0]
 def slot(self,a,v):assert rel[a]==v;self.q(a,v)
 def stub(self,slot,fn):
  address=0x100010+len(self.stubs)*16;self.u.mem_write(address,bytes.fromhex('c0035fd6'));self.q(slot,address);self.stubs[address]=(hex(slot),fn)
 def hook(self,u,a,n,_):
  if a in self.stubs:
   name,fn=self.stubs[a];self.calls.append(name);fn(self)
 def reg(self,r,v):self.u.reg_write(r,v)
 def start(self,a,end=0x100000):
  self.reg(UC_ARM64_REG_SP,0x30ff00);self.reg(UC_ARM64_REG_LR,0x100000)
  try:self.u.emu_start(a,end,count=30000)
  except Exception:
   print('Failed original fixture at',hex(self.u.reg_read(UC_ARM64_REG_PC)));raise
  return S32(self.u.reg_read(UC_ARM64_REG_W0))

def probability_fixture(sourceFlat,sourceValue,targetFlat,targetValue,sourceLevel,targetLevel,random,coefficients=(4,30,4,30)):
 v=VM();v.code(0x2ff148c,0x174);v.stub(0x4bfc430,lambda m:m.reg(UC_ARM64_REG_W0,random));v.q(0x200000,0x201000)
 for reg,n in zip([UC_ARM64_REG_W1,UC_ARM64_REG_W2,UC_ARM64_REG_W3,UC_ARM64_REG_W4,UC_ARM64_REG_W5,UC_ARM64_REG_W6,UC_ARM64_REG_W7],[sourceValue,sourceFlat,sourceLevel,*coefficients[:2],targetValue,targetFlat]):v.reg(reg,n)
 for offset,n in [(0,targetLevel),(8,coefficients[2]),(16,coefficients[3])]:v.w(0x30ff00+offset,n)
 v.q(0x30ff18,0x200000)
 result=v.start(0x2ff148c)
 return dict(input=dict(sourceFlat=sourceFlat,sourceValue=sourceValue,targetFlat=targetFlat,targetValue=targetValue,sourceLevel=sourceLevel,targetLevel=targetLevel,randomReturnedU16=random,sourceM=coefficients[0],sourceN=coefficients[1],targetM=coefficients[2],targetN=coefficients[3]),critical=bool(result),randomCalls=v.calls.count('0x4bfc430'))

def factor_fixture(damage,additionalFactor,payloadFlat=0,targetFlat=0):
 v=VM();v.code(0x2fe64c0,0x44)
 v.reg(UC_ARM64_REG_X27,0x200000);v.reg(UC_ARM64_REG_X20,0x201000);v.reg(UC_ARM64_REG_X21,0x202000);v.q(0x202000,0x203000)
 v.w(0x200000,damage);v.w(0x201098,payloadFlat);v.reg(UC_ARM64_REG_W0,targetFlat);v.reg(UC_ARM64_REG_W28,additionalFactor)
 v.start(0x2fe64c0,0x2fe6504)
 return dict(input=dict(damage=damage,additionalFactor=additionalFactor,payloadFlat=payloadFlat,targetFlat=targetFlat),scaledAndFlatAdjusted=v.read(0x30ff30))

def effect_fixture(sourceRate,bonus,random,forced=None):
 v=VM()
 for a,n in [(0x2fe8b40,0x554),(0x2fe90a0,0x2e0),(0x2fe93ac,0x28),(0x2ff148c,0x174),(0x2ff1620,0x2c),(0x40d46cc,12)]:v.code(a,n)
 for a,b in {0x4aecbe0:0x2fe8b40,0x4aecbf0:0x2fe90a0,0x4aecc00:0x2fe93b8,0x4aece00:0x2ff148c,0x4bdadb0:0x40d46cc}.items():v.slot(a,b)
 # Prepared valid source/target handles, neutral reaction/event endpoints.
 owner,payload,vt,target,source,component,events,config,value=range(0x200000,0x209000,0x1000)
 v.q(owner,vt);v.q(owner+0x10,target);v.q(owner+0x48,config);v.w(owner+0x18,7)
 v.q(vt+0xb0,0x2fe93c8);v.q(vt+0xa8,0x2fe93ac);v.q(vt+0x120,0x2ff1620)
 v.q(payload+0x40,source);v.w(payload+0x48,5);v.w(source+0xc,5);v.w(source+8,10)
 v.q(source+0x200,component);v.w(source+0x208,6);v.w(component+0xc,6);v.q(component+0x88,events);v.w(component+0x90,8);v.w(events+0xc,8)
 v.q(payload+0x58,target);v.w(payload+0x60,7);v.w(target+0xc,7);v.w(target+8,10);v.q(target+0x188,value)
 v.w(value+0xb4,((1>>19)|(1<<13))&0xffffffff)
 v.w(payload+0x140,1);v.w(payload+0x9c,sourceRate);v.w(payload+0xb0,bonus);v.w(payload+0x70,1)
 if forced is not None:v.w(payload+0x20,(1<<10)|(int(forced)<<11))
 for o,n in [(0x1c,4),(0x20,30),(0x3c,4),(0x40,30)]:v.w(config+o,n)
 # Global event holder needed by the ordinary critical notification.
 v.q(0x49afff0,0x209000);v.q(0x209000,0x20a000);v.q(0x20a000,0x20b000);v.q(0x20b3e8,0x20c000)
 def lookup(m):
  out=m.u.reg_read(UC_ARM64_REG_X2);m.u.mem_write(out,bytes(24));m.reg(UC_ARM64_REG_W0,0)
 def find(m):m.u.mem_write(m.u.reg_read(UC_ARM64_REG_X8),bytes(24))
 v.stub(0x4a93330,lookup);v.stub(0x4a93340,find);v.stub(0x4a93370,lambda m:None);v.stub(0x4b2b040,lambda m:m.reg(UC_ARM64_REG_W0,0));v.stub(0x4bfc430,lambda m:m.reg(UC_ARM64_REG_W0,random));v.stub(0x4aecb30,lambda m:m.reg(UC_ARM64_REG_W0,m.u.reg_read(UC_ARM64_REG_W1)));v.stub(0x4b5b800,lambda m:None)
 v.reg(UC_ARM64_REG_X0,owner);v.reg(UC_ARM64_REG_X1,payload);result=v.start(0x2fe8b40)
 return dict(input=dict(sourceFlatRate=sourceRate,additionalFactor=bonus,randomReturnedU16=random,forcedCritical=forced),additionalFactorReturned=result,externalCalls=v.calls)

if __name__=='__main__':
 aux=REF/'volume-0/2d0b780ddf900601.bin';raw=aux.read_bytes();assert sha(raw)=='b81c2ecd4fef499db9c3e374caa3ec4dbff6c3a62155734bde65b59ffa92d88b'
 table=REF/'volume-0/2903ea52db98459f.bin';tb=table.read_bytes();assert sha(tb)=='a8a45fc80e59b29556f283476167f9720c53b2099d866610efd301c721d7d3bf'
 assert [struct.unpack_from('<i',tb,152+o)[0]for o in [0x1c,0x20,0x3c,0x40]]==[4,30,4,30]
 selected=[]
 for cid in [142000,166000,166100,166101,169000,169010,169012,169021,142100]:
  matches=[i for i in range((len(raw)-152)//84)if struct.unpack_from('<I',raw,152+i*84)[0]==cid]
  for i in matches:
   off=152+i*84;selected.append(dict(combineId=cid,sourceRow=i,byteOffset=off,sourceRowSha256=sha(raw[off:off+84]),criticalModeByte16=raw[off+0x16]))
 fixtures=[probability_fixture(*x)for x in [(0,0,0,0,1,1,0),(1000,0,0,0,1,1,999),(1000,0,0,0,1,1,1000),(2500,0,500,0,15,15,1999),(2500,0,500,0,15,15,2000),(10000,0,0,0,1,1,9999),(500,34,0,0,1,1,5499),(500,34,0,0,1,1,5500),(3000,0,1000,90,15,15,0),(2147483647,0,-1,0,1,1,0),(-1,0,0,0,1,1,0)]]
 fixtures.extend([probability_fixture(1000,0,0,0,1,1,0,(0,0,0,0)),probability_fixture(1000,2147483647,0,0,1,1,0)])
 factors=[factor_fixture(*x)for x in [(172,8500),(333,8500),(172,0),(333,8500,7,3),(2147483647,8500),(2147483647,0),(10000,18500),(-333,8500)]]
 effects=[effect_fixture(*x)for x in [(1000,8500,999),(1000,8500,1000),(0,8500,0),(10000,8500,9999),(10000,-1,0),(1000,8500,1000,True),(1000,8500,0,False)]]
 assert [f['additionalFactorReturned']for f in effects]==[8500,0,0,8500,0,8500,0]
 assert [f['scaledAndFlatAdjusted']for f in factors]==[318,616,172,620,-1,-1,28500,-616]
 assert all(f['randomCalls']==1 for f in fixtures)
 links={0x47731e0:0x2fe9094,0x47731e8:0x2fe93ac,0x47731f0:0x2fe93c8,0x4773260:0x2ff1620,0x4aecbe0:0x2fe8b40,0x4aecbf0:0x2fe90a0,0x4aecc00:0x2fe93b8,0x4aece00:0x2ff148c,0x4bdadb0:0x40d46cc,0x47725c0:0x2fcc988,0x47725c8:0x2fcc9ac,0x47726f8:0x2fcc988,0x4772700:0x2fcc9ac,0x4772968:0x2fcc988,0x4772970:0x2fcc9ac,0x4aeb710:0x2fcc970,0x4aeb720:0x2fcc994,0x4ac4b48:0x2c2e208}
 assert all(rel[a]==b for a,b in links.items())
 ranges=[('ordinary physical invokes critical virtualA0',0x2fec114,0xc0),('ordinary critical bonus and event61 special path',0x2fe8b40,0x554),('probability with source/caller/forced hooks',0x2fe90a0,0x2e0),('critical virtualA8 and mode predicate',0x2fe93ac,0x28),('critical probability arithmetic and targeteventE7',0x2ff148c,0x174),('critical probability virtual120 trampoline',0x2ff1620,0x2c),('critical factor before flat adjustment',0x2fe64c0,0x44),('source critical-rate snapshot',0x2c7ae20,0x48),('critical value snapshot',0x2c7aee8,0x20),('critical virtualA0 dispatch',0x2fe9094,12),('critical opposing-property snapshots',0x2c7ad14,0x40),('critical effect snapshot',0x2c7af08,0x60),('snapshot copy into HurtData',0x412e4fc,0x34),('auxiliary critical mode producer',0x412ec64,0xd0),('source rate extra Property45 identity getter and trampoline',0x2fcc970,0x24),('critical bonus Property12 identity getter and trampoline',0x2fcc994,0x24),('Property45 zero initializer',0x2fd15e4,0x30)]
 proof=dict(schemaVersion=1,authority='Retained original instructions and source table rows; host original ARM64 execution with explicit external endpoints; no target calls.',nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),originalRelativeRelocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],dependencies=[dict(url='/reference/native-combat/mitigation.json',sha256=sha((ROOT/'public/reference/native-combat/mitigation.json').read_bytes()),role='Configured table208 installation and selected index0 row proof')],sources=dict(auxiliary1259=dict(key=aux.stem,sha256=sha(raw),stride=84,bodyOffset=152,selected=selected),battleParameters208=dict(key=table.stem,sha256=sha(tb),sourceM=4,sourceN=30,targetM=4,targetN=30)),code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in ranges],probabilityFixtures=fixtures,factorFixtures=factors,effectFixtures=effects,contract=dict(propertyJoin='Hurt9C←snapshot2C←nonnegative Property6 total plus Property45 total via source wrappervirtualA0; HurtA4←snapshot34←Property23; HurtA8←snapshot38←Property11; HurtAC←snapshot3C←Property24. All getters retain override/hook/cap qualifications.',sourceRate='D=wrap32(sourceValue+sourceM*sourceLevel+sourceN); D>=1 ? wrap32(trunc(wrap32(sourceValue*10000)/D)+sourceFlat) :0.',targetRate='D=wrap32(targetValue+targetM*targetLevel+targetN); D>=1 ? wrap32(trunc(wrap32(targetValue*10000)/D)+targetFlat) :0.',decision='signed wrap32(sourceRate-targetRate)>unsigned16 RNG return. Native RNG is requested bound10000; its distribution, sequence, state and consumption parity are not reconstructed.',mode='Hurt140==1 enables sourceevent61 override route. Ordinarybasic selected source auxiliaries havebyte16=1. When event61 absent/inactive, originalA8 probability executes.',bonus='On admitted successful ordinary critical, return max(HurtB0,0); otherwise0. B0←snapshot40←ValuePropertyvirtualA8→2FCC9AC→4AEB720=2FCC994 loadsProperty12slot360 and tailcalls2C2E208 withw1=1,w2=0. This getter returns total unchanged: no extra1500/10000. Does not imply universal10000 bonus.',sourceExtraRate='ValuePropertyvirtualA0→2FCC988→4AEB710=2FCC970 loadsProperty45slot990 and tailcalls sameTotalgetter. Itszero base/growth/function/dynamic initializer2FD15E4..1610 permitsneutral0 onlywith explicit no modifiers/overrides/transform/conversion/bounds contribution admission. No equipmentselector45 exists in retained equipment selector; this does not exclude skill/buff mutations.',factor='wrap32(trunc(wrap32(damage*wrap32(10000+additionalFactor))/10000)+wrap32(payloadFlat-targetFlat)). This precedes later armor/output/shield/HP stages; no finaldamage equality claimed.',forced='After ordinaryprobability/notification, Hurt20 bit10 selects forced boolbit11. Key46 can addsourceflatwhenbit12 set; key47 can addbonuswhenbit13 set. Keyed routes excluded from fixtures; forced true/false each have a separate explicit fixture.'),fixtureContract=dict(actual=['complete2ff148c probability with optionaltargeteventpath skipped by suppliednulltarget200','complete2fe8b40 ordinarycriticaleffect viaoriginal2fe90a0/A8/2ff148c, sourceevent61/F1absent','original2fe64c0..6504 factor+flat stage'],externalEndpoints=['RNG returns explicitu16 fixtureinput','sourceevent61/E7lookup absent andsourceF1lookup absent','controllerreactionfilterfalse','probabilitynotification preserves bool','criticaleventnotification inert and finalsourcebonus hook leaves bonus unchanged'],actors='Synthetic relocated structs and valid prepared generation handles; not active battle instances.'),limits=['Historical source revisions authenticate retained bytes only. No observed native hit, current property totals or selected runtime hooks asserted.','No RNG algorithm/seed/sequence reconstruction; a browser RNG remains explicit productpolicy.','No universal critical immunity for structures/organs is proven. Sourcefilter/helper, target properties, overrides and packet policy remain caller-owned.','Full event61 specialcritical state, forced/keyed flags, cancellation, other source/target eventhooks and replacement dispatch remain excluded.','This does not establish a full final damage pipeline or source snapshot timing.','Property6/12 effective clamps remain separate integration obligations. SourceProperty45 must be resolved or explicitly admitted ordinaryneutralzero; itszero initializer doesnotprove every runtime total stayszero.'])
 out=ROOT/'public/reference/native-combat/critical-hit.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),probabilityFixtures=len(fixtures),factorFixtures=len(factors),effectFixtures=len(effects))))
