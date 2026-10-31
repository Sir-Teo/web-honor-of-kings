"""Bounded original S3 Forbid dispatch and SkillComponent prohibition readers.
Does not infer a selected Flash slot or whole command acceptance.
"""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
source=ROOT/'public/reference/native-combat/skill-damage-types.json';graph=json.loads(source.read_bytes())
program=next(x for x in graph['programs']if x['key']=='f095c06a024f39f9')
tracks=[x for x in program['tracks']if x['index']in[10,11]]
A=0x1000000;T=A+0x1000;ACT=A+0x2000;C=A+0x3000;VT=A+0x4000;END=0x3000000;CALL=END+4

def machine(regions):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
 def page(a):
  q=a&~4095
  if q not in mapped:u.mem_map(q,4096);mapped.add(q)
 def put(a,b):
  for q in range(a&~4095,(a+len(b)+4095)&~4095,4096):page(q)
  u.mem_write(a,b)
 for a,n in regions:put(a,data(a,n))
 for a in range(A,A+0x10000,4096):page(a)
 page(END);page(0x4000000)
 u.reg_write(UC_ARM64_REG_SP,0x4000ff0);u.reg_write(UC_ARM64_REG_LR,END)
 def w(a,v,fmt='<Q'):put(a,struct.pack(fmt,v))
 return u,w

def forbid(track,valid=True):
 u,w=machine([(0x2e81708,0x800)]);w(A+0x10,T);w(A+0x38,ACT);w(ACT+0x158,C);w(ACT+0x160,7,'<I');w(C+0xc,7 if valid else 8,'<I');w(C,VT);w(VT+0x190,CALL);w(VT+0x1a0,CALL+4);w(0x4a4e9c8,CALL+8)
 for prop in track['events'][0]['properties']:
  w(T+prop['nativeFieldOffset'],int(prop['value']),'<B'if prop['nativeType']=='bool'else'<i')
 out=[];helpers=[]
 helper=rel[0x4adcb50];w(0x4adcb50,helper)
 def hook(u,a,n,_):
  if a==END:u.emu_stop()
  elif a in[CALL,CALL+4]:
   out.append(dict(virtual='0x190'if a==CALL else'0x1a0',index=u.reg_read(UC_ARM64_REG_W1),force=u.reg_read(UC_ARM64_REG_W2)));u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a==CALL+8:u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a==helper:helpers.append(a);u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
 # Native helper is deliberately admitted neutral: property18 omittedfalse routes generic joint list.
 u.mem_map(helper&~4095,4096)if not(helper&~4095)==(0x2e81708&~4095)else None
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X0,A)
 try:u.emu_start(0x2e81708,END+0x100,count=10000)
 except UcError:print('pc',hex(u.reg_read(UC_ARM64_REG_PC)));raise
 return dict(track=track['index'],validController=valid,controllerCalls=out,neutralJointHelperCalls=len(helpers))

def reader(index,count,mask,special,extra,raw=False):
 entry=0x3685470 if raw else 0x36853d0
 u,w=machine([(entry,0xa0)]);w(0x4b35bd8,CALL);w(0x4a4e9c8,CALL+4);w(A+0x274+index*4,count,'<i');w(A+0x2b4+index*4,extra,'<i');w(A+0x408,mask,'<B')
 def hook(u,a,n,_):
  if a==END:u.emu_stop()
  elif a in[CALL,CALL+4]:
   if a==CALL:u.reg_write(UC_ARM64_REG_W0,int(special))
   u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X0,A);u.reg_write(UC_ARM64_REG_W1,index);u.emu_start(entry,END+0x100,count=1000)
 return dict(index=index,counter=count,ignoreMask=mask,special=bool(special),extraCounter=extra,reader=hex(entry),result=u.reg_read(UC_ARM64_REG_W0))
fixtures=[forbid(t,v)for t in tracks for v in[True,False]]
reads=[reader(i,c,m,s,e,r)for i in[5,6,9]for c in[0,1]for m in[0,64]for s,e in[(False,0),(True,0),(True,1)]for r in[False,True]]
roles=ROOT/'public/reference/native-combat/skill-actor-roles.json';role=json.loads(roles.read_bytes());vt=bytes.fromhex(role['captures']['role-host-controller-vtable']['bytesHex']);assert struct.unpack_from('<Q',vt,0x190)[0]==0x72faec6000+0x35a4cc8
regions=[(0x36a1010,0xd4),(0x2e81708,0x800),(0x35a4cc8,0x4b0),(0x358e034,0x78),(0x3685640,0xc4),(0x36853d0,0x12c),(0x3686c88,0x1a4),(0x3592204,0xac)]
proof=dict(schemaVersion=1,generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies=[dict(path=str(f.relative_to(ROOT)),sha256=sha(f.read_bytes()))for f in[source,roles,ROOT/'public/reference/native-combat/flash-cooldown.json']],source=dict(programKey=program['key'],sourceSha256=program['sourceSha256'],tracks=tracks),forbidFixtures=fixtures,readerFixtures=reads,code=[dict(rva=hex(a),bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for a,n in regions],bindings=dict(controllerVirtual190='Retained installed HeroControler vtable+190=35a4cc8; it forwards unchanged index to4b2a6f0->358e034, then4b359c8->3685640. Component274+4*index increments, with no category bypass in this write route.',ordinaryFilters='Literal Skill4 templatead skips native index5; EX3 templateb1 skips4. Skill9 templateb2 skips9. Thus source labels must not be substituted for controller indices.',reader='4b35998->36853d0 returns prohibited if ordinary counter>=1 and ignore mask408 bit clear, unless special3686c88 is true and extra counter2b4+4*index==0. Raw4b359a8->3685470 ignores408 but retains special bypass.',special='3686c88 can select valid component slot handle atc0+18*index, prefer context1e0 config88 else contexte0 config88, bytec5==1; alternative owner1b8 component gate exists. These source flag producers remain unbound toFlash80115.',caller='3592204 invokes4b35998 on selected index; prohibited returns0 before skill handle/config/CD route4b35b38. Whole command dispatch into this caller remains unresolved.'),limits=['Counter reader endpoints admit declared special boolean; fixtures do not prove actualFlash configc5 or actor ignoreMask408.','Forbid fixtures execute complete native skillenter with controller virtual endpoints recorded; joint list helper is neutral and omitted dynamic references are zero. No whole Action/controller invocation.','Flash native initialization/selected slot remains unobserved. Browserpractice slot6 cannot be promoted to a live observation.','No conclusion that Flash can or cannot cast throughout AngelaS3 follows without native selected slot, special/ignore producers and whole command route. ChageDirByFlush consumers prove consequences after entry, not admission.','Abort-filter masks and interruption requests are separate from ordinary per-slot casting prohibition. No Game/frozen-file edits.'])
out=ROOT/'public/reference/native-combat/flash-channel-eligibility.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(dict(path=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures),readers=len(reads)))
