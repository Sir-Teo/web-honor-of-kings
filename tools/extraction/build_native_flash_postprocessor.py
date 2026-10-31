#!/usr/bin/env python3
"""Whole Flash destination postprocessor with explicit world/provider outcomes."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference/recovered')
sys.path.insert(0,str(REF/'angela-s3-particle-transform'))
from core_code import data,dis,rel
sha=lambda b:hashlib.sha256(b).hexdigest()
regions=[('whole destination postprocessor',0x41017d0,0x280),('metadata-only scratch wrapper',0x23854ec,0x38),
 ('whole navigation metadata query wrapper',0x2385768,0x11c),('nonzero singleton getter',0x223e8e8,0x64),('navigation handle getter',0x37140fc,8)]
links={0x4a54c40:0x23854ec,0x4a54c58:0x2385768,0x4a43a88:0x223e8e8,0x4b3bd80:0x37140fc,
 0x4bdde48:0x40fe138,0x4bddf10:0x410156c,0x4bddf00:0x4100b4c,0x4a54b08:0x237f228,0x4b2c698:0x35b3e24}
assert all(rel[k]==v for k,v in links.items())
class Memory:
 def __init__(self):self.u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);self.pages=set()
 def put(self,a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in self.pages:self.u.mem_map(p,4096);self.pages.add(p)
  self.u.mem_write(a,b)
 def q(self,a,v):self.put(a,struct.pack('<Q',v))
 def w(self,a,v):self.put(a,struct.pack('<I',v&0xffffffff))
 def point(self,a,p):self.put(a,struct.pack('<iiiBBH',*p,0,1,0))
 def xyz(self,a):return list(struct.unpack('<iii',self.u.mem_read(a,12)))
def fixture(worldAccepted,primaryAccepted=False,navAccepted=False,secondaryAccepted=False,query='node'):
 m=Memory();u=m.u
 for _,a,n in regions:m.put(a,data(a,n))
 for a in range(0x200000,0x20e000,0x1000):m.put(a,bytes(4096))
 m.put(0x300000,bytes(4096));m.put(0x100000,bytes(4096))
 H,E,desired,current,meta,singleton,nav,registry,mapHandle,mapObject=range(0x200000,0x20a000,0x1000)
 m.q(H,E);m.w(H+8,7);m.w(E+0xc,7);m.w(E+0x1e0,129)
 destination=[7000,850,3000];fallback=[1000,70,-2000];primary=[5000,222,-1000];secondary=[-1000,-333,8000]
 m.point(desired,destination);m.point(current,fallback);m.put(meta,b'\x11')
 m.q(0x49b0038,0x20c000);m.q(0x20c000,0x20d000);m.point(0x20d000,[0,0,0])
 m.q(0x4d6d438,singleton)
 if query!='invalid-navigation':
  m.q(singleton+0x70,nav);m.w(singleton+0x78,8);m.w(nav+0xc,8)
  m.q(nav+0x10,registry);m.w(nav+0x18,9);m.w(registry+0xc,9)
 m.q(mapHandle,mapObject);m.put(mapObject+0x1f8,b'\x03')
 for slot in [0x4a54c40,0x4a54c58,0x4a43a88,0x4b3bd80]:m.q(slot,rel[slot])
 stubs={0x4bdde48:'world',0x4b5b320:'secondary-mask',0x4bddf10:'primary',0x4a54b08:'navigation',0x4bddf00:'secondary',0x4b523f8:'current',0x4b2c698:'metadata'}
 entries={0x100004+i*4:name for i,name in enumerate(stubs.values())}
 for (slot,name),entry in zip(stubs.items(),entries):m.q(slot,entry)
 calls=[]
 def hook(uc,pc,size,user):
  if pc not in entries:return
  name=entries[pc];x=lambda n:uc.reg_read(UC_ARM64_REG_X0+n);w=lambda n:uc.reg_read(UC_ARM64_REG_W0+n)
  if name=='world':calls.append(dict(kind=name,point=m.xyz(x(1)),flags=[w(2),w(3)]));uc.reg_write(UC_ARM64_REG_W0,int(worldAccepted))
  elif name=='secondary-mask':uc.reg_write(UC_ARM64_REG_W0,0)
  elif name=='current':uc.reg_write(UC_ARM64_REG_X0,current)
  elif name=='primary':
   calls.append(dict(kind=name,current=m.xyz(x(2)),destination=m.xyz(x(3)),flags=[w(4),w(5),w(6)]))
   if primaryAccepted:m.point(x(0),primary)
   uc.reg_write(UC_ARM64_REG_W0,int(primaryAccepted))
  elif name=='navigation':calls.append(dict(kind=name,point=m.xyz(x(1)),flags=w(2)));uc.reg_write(UC_ARM64_REG_W0,int(navAccepted))
  elif name=='secondary':
   calls.append(dict(kind=name,destination=m.xyz(x(2))))
   if secondaryAccepted:m.point(x(0),secondary)
   uc.reg_write(UC_ARM64_REG_W0,int(secondaryAccepted))
  elif name=='metadata':
   calls.append(dict(kind=name,point=m.xyz(x(2)),masks=[w(4),w(5)]))
   m.q(x(1),0x20b000 if query.startswith('node')else 0)
   m.put(mapObject+0x1f8,bytes([5 if query=='node-different-metadata'and m.xyz(x(2))==destination else 3]))
   # This deliberately different scratch XYZ is discarded by23854ec.
   m.point(x(3),[12345,23456,34567]);uc.reg_write(UC_ARM64_REG_X0,mapHandle)
  uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,H),(UC_ARM64_REG_X1,desired),(UC_ARM64_REG_X2,meta),(UC_ARM64_REG_X3,current),(UC_ARM64_REG_W4,0),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_X30,0x100000)]:u.reg_write(r,v)
 try:u.emu_start(0x41017d0,0x100000,count=10000)
 except Exception:print('pc',hex(u.reg_read(UC_ARM64_REG_PC)));raise
 raw=struct.pack('<QQ',u.reg_read(UC_ARM64_REG_X0),u.reg_read(UC_ARM64_REG_X1));position=list(struct.unpack_from('<3i',raw))
 expected=destination if worldAccepted or(not primaryAccepted and not secondaryAccepted)else primary if primaryAccepted and navAccepted else fallback if primaryAccepted else secondary
 assert position==expected,(position,expected)
 assert m.xyz(desired)==destination and m.xyz(current)==fallback
 return dict(input=dict(worldAccepted=worldAccepted,primaryAccepted=primaryAccepted,navigationAccepted=navAccepted,secondaryAccepted=secondaryAccepted,query=query,current=fallback,destination=destination,primary=primary,secondary=secondary,metadata=17),
  result=dict(position=position,metadata=u.mem_read(meta,1)[0],destinationAfter=m.xyz(desired),currentAfter=m.xyz(current)),calls=calls)
fixtures=[]
for query in ['node','no-node','invalid-navigation','node-different-metadata']:
 for mode in [(True,False,False,False),(False,True,True,False),(False,True,False,False),(False,False,False,True),(False,False,False,False)]:fixtures.append(fixture(*mode,query))
assert fixtures[0]['result']['position'][1]==850 and fixtures[0]['result']['metadata']==3
assert fixtures[5]['result']['position'][1]==850 and fixtures[5]['result']['metadata']==0
assert fixtures[10]['result']['position'][1]==850 and fixtures[10]['result']['metadata']==17
deps=['public/reference/native-combat/flash-projection.json','public/reference/native-combat/flash-initial-target.json','public/reference/native-combat/world-point-provider-loops.json']
proof=dict(schemaVersion=1,authority='Whole original41017d0 and23854ec/2385768 metadata wrapper offline host execution; world/projector/nav lookup endpoints are explicit fixture providers, no target calls.',
 nativeSource=dict(path=str(REF/'gamecore-live-executable/libGameCore-live-code.so'),sha256=sha((REF/'gamecore-live-executable/libGameCore-live-code.so').read_bytes())),
 dependencies=[dict(path=p,sha256=sha((ROOT/p).read_bytes()))for p in deps],pointerFixups={hex(k):hex(v)for k,v in links.items()},
 code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),instructions=dis(a,l))for n,a,l in regions],fixtures=fixtures,
 correction=dict(historicalProof='public/reference/native-combat/flash-projection.json',finding='4a54c40 points23854ec, a metadata/navigation scratch wrapper, not a height setter. Its query writes a separate scratch point; the supplied candidate/current XYZ remain unchanged. No groundY is inferred here.'),
 contract=dict(worldFlags=[0,0],categoryMask=129,secondaryMask=0,
  accepted='World-accepted candidate updates metadata and returns candidateXYZ unchanged.',
  rejected='Updates current-point metadata first. Primary projection success plus nav acceptance returns projected point; nav rejection selects current and queries its metadata again. Primary failure tries secondary projection. Secondary failure returns original candidate after another metadata query.',
  metadata='Node presence writes map metadata3; absent node writes input frame0; invalid navigation handle returnsfalse without touching seed.23854ec discards the query scratchXYZ.',
  mutation='No physical commit, height adjustment or input pointXYZ mutation belongs to these selected postprocessor paths.'),
 limits=['Actual world validation, primary/secondary projector outputs and navigation query geometry remain supplied provider outcomes.','Metadata endpoints use synthetic mapframe3 while candidate is commonframe0 to expose writes; arbitrary frame conversions are outside the helper.','Entity/actor mask selection, handle generations and nonzero singleton are explicitly prepared; no native active world service or Flash context observed.','This does not replace the earlier optimized-wrapper2385b30 height stage or later Leave correction.'],
 generator=dict(path='tools/extraction/build_native_flash_postprocessor.py',sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/flash-postprocessor.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),fixtures=len(fixtures),sha256=sha(out.read_bytes()))))
