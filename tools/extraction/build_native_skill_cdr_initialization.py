"""Whole ordinary property19 virtual110 creator and callback-selector join."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
ratioPath=REF/'android-runtime/movement-value-property-default-ratio.bin';ratio=ratioPath.read_bytes();receipt=json.loads(ratioPath.with_suffix('.bin.json').read_bytes());assert sha(ratio)==receipt['sha256']
regions=[(0x2fd12bc,0x34),(0x2fd0bbc,0x5c),(0x280c970,0x274),(0x2c2c1c4,0x174),(0x2c2f7c4,0x10c),(0x2399cf0,0x48),(0x2c2b294,0x3c),(0x2c2e440,0x70),(0x2fd31c4,0x11c)]
links={0x4aebc78:0x2fd0bbc,0x4a930e0:0x280c970,0x4ac4a08:0x2c2c1c4,0x4ac4c38:0x2c2f7c4,0x4ac4970:0x2c2b294,0x4a58680:0x2399cf0}
assert all(rel[a]==v for a,v in links.items())
def fixture(upper,lower,poison):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
 def put(a,b):
  for q in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if q not in mapped:u.mem_map(q,4096);mapped.add(q)
  u.mem_write(a,b)
 def w(a,v,fmt='<Q'):put(a,struct.pack(fmt,v))
 for a,n in regions:put(a,data(a,n))
 for a in range(0x1000000,0x1010000,4096):put(a,bytes(4096))
 W=0x1000000;VT=0x1002000;OBJ=0x1003000;ACT=0x1004000;ROOTCELL=0x1005000;DESK=0x1006000;DOMAIN=0x1007000;AUX=0x100b000;STACK=0x100f000;END=0x2fd12f0;ALLOC=0x3000000
 put(ALLOC,b'\xc0\x03\x5f\xd6');w(W,VT);w(VT+0x110,0x2fd0bfc);w(W+0x10,ACT);w(0x4b6c1f0,ALLOC)
 w(0x49afff0,ROOTCELL);w(ROOTCELL,DESK);w(DESK,DESK);w(DESK+0x388,DOMAIN);w(DOMAIN+0x2f78,AUX);w(0x4bfef00,AUX+0x100)
 for a,v in links.items():w(a,v)
 put(0x10f4468,ratio);w(STACK+0x28,lower,'<i');w(STACK+0x2c,upper,'<i')
 w(OBJ+0xc,7,'<I');w(OBJ+8,2,'<I');put(OBJ+0xb8,bytes([poison])*24)
 calls=[]
 def hook(u,a,n,_):
  if a==ALLOC:
   carrier=u.reg_read(UC_ARM64_REG_X8);w(carrier,OBJ);w(carrier+8,7,'<I');w(carrier+0x10,0x7000000000000000);u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a==0x2c2f7c4:calls.append(dict(calculator=u.reg_read(UC_ARM64_REG_W1),propertyPointer=hex(u.reg_read(UC_ARM64_REG_X0))))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_X19,W);
 try:u.emu_start(0x2fd12bc,END,count=10000)
 except UcError:print('pc',hex(u.reg_read(UC_ARM64_REG_PC)));raise
 dec=lambda x:((x>>13)|(x<<19))&0xffffffff
 result=dict(upper=upper,lower=lower,priorCallbackPoison=poison,modifierPointer=hex(struct.unpack('<Q',u.mem_read(W+0x108+19*0x30,8))[0]),getterPointer=hex(struct.unpack('<Q',u.mem_read(W+0x120+19*0x30,8))[0]),propertyId=struct.unpack('<I',u.mem_read(OBJ+0x84,4))[0],callbackPointer=struct.unpack('<Q',u.mem_read(OBJ+0xb8,8))[0],ratio60=dec(struct.unpack('<I',u.mem_read(OBJ+0x60,4))[0]),base48=struct.unpack('<I',u.mem_read(OBJ+0x48,4))[0],growth4c=struct.unpack('<I',u.mem_read(OBJ+0x4c,4))[0],extra54=struct.unpack('<I',u.mem_read(OBJ+0x54,4))[0],selectorCalls=calls)
 return result
fixtures=[fixture(upper,lower,poison)for upper,lower in[(4000,0),(6000,-10000),(10000,0)]for poison in[0,170,255]]
paths=[ROOT/'public/reference/native-combat/map-property-cap-policy.json',ROOT/'public/reference/native-combat/skill-cdr.json']
proof=dict(schemaVersion=1,generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies=[dict(path=str(f.relative_to(ROOT)),sha256=sha(f.read_bytes()))for f in paths],ratioLiteral=dict(rva='0x10f4468',bytesHex=ratio.hex(),receipt=receipt),links={hex(a):hex(v)for a,v in links.items()},virtual110Families=[dict(vtable=hex(v),entry=hex(rel[v+0x110]))for v in[0x4772520,0x4772658,0x4772790,0x47728c8]],fixtures=fixtures,code=[dict(rva=hex(a),bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for a,n in regions],contract=['Original property19 callsite passes base0,growth0,calculator0,levelparameter0 and explicit bounds through virtual110.','Ordinary vtables4772520/4772790/47728c8 virtual110=2fd0bfc forwards2fd0bbc->280c970, same property handle into wrapper108+30*19 and its+18 getter.','Creator initializes through4ac4a08->2c2c1c4; w5=0 forwards via4ac4c38->2c2f7c4. Selector0 takes unsigned out-of-range path; real2399cf0 writes null protected callback carrier atpropertyB8.','Original initializer resetsbase/growth/flat accumulators and installs retained encodedratio10000. The ordinary extra54-only state used by skill-cdr is therefore source-created before equipment additions.','Vtable4772658 instead goes2fd32c4->2fd31c4: base creator still runs, followed by optional context-derived98/9c settings. This alternate family is not silently folded into the ordinary profile.'],limits=['Allocation endpoint supplies fresh object carrier with declared generation/refcount; original wrapper creator, initializer, callbackselector and protected-null setter execute unchanged.','World aux context is present but empty; no inherited/calculator/transform/conversion/owner mutations supplied. Gear application remains separate existing source proof.','Active wrapper family installation remains caller-owned; ordinary profile explicitly excludes specialized98/9c overrides. No whole live property lifecycle or Game edit.'])
out=ROOT/'public/reference/native-combat/skill-cdr-initialization.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(dict(path=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures)))
