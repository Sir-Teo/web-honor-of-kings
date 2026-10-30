import sys,struct,json
sys.path.insert(0,'tools/extraction');from build_native_hou_yi_s2_slow import data,REF,sha
from unicorn import *
from unicorn.arm64_const import *
template=(REF/'recovered/arthur-solo/projection-constants-1029-ah/move12-template-data.bin').read_bytes()
def initial_target_fixture(source,target):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 Q=lambda a,v:put(a,struct.pack('<Q',v));W=lambda a,v:put(a,struct.pack('<I',v&0xffffffff));rd=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 for a,n in[(0x3814998,0x2300),(0x4334f84,0xd8),(0x434f9f0,0x4c)]:put(a,data(a,n))
 put(0x200000,bytes(0x10000));put(0x300000,bytes(4096));put(0x100000,bytes(4096));ret=0x100000;getactor=ret+16;getpoint=ret+32
 for a in[ret,getactor,getpoint]:put(a,bytes.fromhex('c0035fd6'))
 C=0x200000;T=0x201000;actor=0x202000;targetactor=0x203000;entity=0x204000;targetentity=0x205000;execptr=0x206000;handle0=0x207000;handle1=0x208000;out=0x209000
 put(T,template)
 for a,v in[(C,T),(C+0xe8,actor),(actor+0x250,entity),(targetactor+0x250,targetentity),(actor+0x2f0,entity),(execptr,actor),(handle0,actor),(handle1,targetactor),(0x4b523f8,getpoint),(0x4ad03f0,getactor),(0x4bf13a0,0x434f9f0),(0x4bf0328,0x4334f84)]:Q(a,v)
 for a,v in[(C+0xf0,7),(actor+0xc,7),(targetactor+0xc,8),(handle0+8,7),(handle1+8,8),(C+0x38,-1500),(C+0x28,30000),(C+0x194,14500)]:W(a,v)
 put(entity+0x90,struct.pack('<3iBB',*source,0,1));put(targetentity+0x90,struct.pack('<3iBB',*target,0,1));put(entity+0xf4,b'\1')
 def hook(c,a,n,_):
  if a==getpoint:c.reg_write(UC_ARM64_REG_X0,c.reg_read(UC_ARM64_REG_X0)+0x90)
  elif a==getactor:c.reg_write(UC_ARM64_REG_X0,handle0 if c.reg_read(UC_ARM64_REG_W1)==0 else handle1)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,C),(UC_ARM64_REG_X1,execptr),(UC_ARM64_REG_W2,0),(UC_ARM64_REG_X3,out),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 try:u.emu_start(0x3814998,0x38156fc,count=100000)
 except UcError:print('pc',hex(u.reg_read(UC_ARM64_REG_PC)));raise
 return{'source':source,'target':target,'direction58':list(struct.unpack('<3i',u.mem_read(C+0x58,12))),'length38':rd(C+0x38),'destination94':list(struct.unpack('<3i',u.mem_read(C+0x94,12))),'pc':hex(u.reg_read(UC_ARM64_REG_PC))}

if __name__=='__main__':
 from pathlib import Path
 ROOT=Path(__file__).resolve().parents[2];folder=ROOT/'public/reference/native-combat'
 fixtures=[initial_target_fixture(s,t)for s,t in [((-20000,0,-20000),(-18600,0,-20000)),((-20000,0,-20000),(-14000,0,-20000)),((-20000,0,-20000),(0,0,-20000)),((-20000,0,-20000),(30000,0,-20000)),((1000,0,1000),(4000,777,5000)),((1000,0,1000),(-2000,0,-3000))]]
 assert [x['length38']for x in fixtures[:4]]==[-100,4500,14500,14500]
 captures=[]
 for name in ['enter-defaults-1029-ag','projection-constants-1029-ah']:
  d=REF/'recovered/arthur-solo'/name;j=json.loads((d/'summary.json').read_text());assert j['stableUsedBytes'] and j['usedMappingsEqual']
  for r in j['receipts']:
   p=d/(r['name']+'.bin');b=p.read_bytes();assert len(b)==r['length'] and sha(b)==r['sha256']
   if not r['name'].endswith('-end') and (d/(r['name']+'-end.bin')).exists():assert b==(d/(r['name']+'-end.bin')).read_bytes()
  captures.append(dict(summaryPath=str(d/'summary.json'),summarySha256=sha((d/'summary.json').read_bytes()),summary=j))
 defaults=captures[0]['summary']['values'];assert defaults['zero-vector']['words'][:3]==[0,0,0]
 proof=dict(schemaVersion=1,scope='Prepared unchanged ArthurA4 Move12 initial target/direction/max clamp before accepted projection; successful unchanged Enter branch separately guarded',dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((folder/(n+'.json')).read_bytes()))for n in ['arthur-s1-combat','arthur-s1-offset-producer','arthur-s1-target-offset']],captures=captures,initialTargetFixtures=fixtures,template=dict(path=str(REF/'recovered/arthur-solo/projection-constants-1029-ah/move12-template-data.bin'),sha256=sha(template),bytesHex=template.hex(),moveType=struct.unpack_from('<i',template,0xa8)[0],moveTrajectoryType=struct.unpack_from('<i',template,0x108)[0]),parameterKey=dict(gotRva='0x49b0cb0',holderRva='0x4a58460',objectRva='0x4d5b670',first16BytesHex=defaults['destination-param-key']['hex'][:32],idHex='0xecc6cc5efe293f49',semanticNameUnresolved=True),code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)))for n,a,l in [('Fresh ctor reset tail call',0x380b7dc,0x24),('Context fresh reset stores',0x3813284,0x118),('Enter invokes initial destination producer before key export',0x380bf4c,0x138),('Complete destination initializer including unadmitted projection tails',0x3814998,0x2400),('Original normalizer',0x4334f84,0xd8),('Original integer sqrt',0x434f9f0,0x4c),('Typed add-if-missing parameter wrapper',0x40cabc0,0x68),('Original parameter binary find',0x40c7a90,0xc8),('Typed insertion',0x40c80bc,0x134),('Variant value-input copy producer',0x3ab79ac,0xb8),('Enter remaining duration and CC setter',0x380c658,0x160),('Original estimated duration from Context38',0x3812090,0x180)]],contract=dict(reset='Ctor380b620 tail calls381321c. Reset copies captured globalVInt3zero into94/58, clearsCC andcompletion;80cleared at3813398. Reset alone is NOT postEnterstate.',producer='Enter380bf78 calls3814998 beforebag40cabc0 andmovementcommand. Unchangedtype0/destId1 resolves target58=target-current, IgnoreYzeroesY; XZsqrt plus-1500 replaces38, cappositive19414500. Commonframe normalize58tosigned38, addcurrent writes94at38156e8. This is actualinitialtarget producer, notfirstrealtimeoffset.',projection='Ordinarytrajectory0 branches3815c40. C6/C7false, same initializedframe0 andsourcepoint/worldacceptedunchanged withnoreactivecallbacks preserve94/58/38. Rejected/projected/coordinate-frame/actor-event paths remainprovider obligations; helper mustnotfinalizewithoutpositiveunchangedacceptance.',key='CorrectGOT49b0cb0→4a58460→4d5b670.40cabc0 binaryfind; found returnsindexwithoutwritinginput,missingcalls40c80bc which constructsVariant fromcallerContext94 andinserts. This exportsalreadycomputed94, notlookup/defaultproducer.',time='SuccessfulunchangedEnterlatercalls3812090. Withspeed30000,198zero,curveempty branch useswrap32(38*1000)/30000,trunctowardzero,clampmin1; writesboth19c/1a0. Templatee8=0 makes380c7b0 setCC1. Latecapturedp80true isnotfresh80false.'),fixtureContract=dict(targetCalls=0,originalWholeInitializerPrefix=True,stopBeforeProjection=True,stubs=['Actor0/1 lookup returns explicit prepared valid handles','Physical point accessor returns explicit common frame packet'],actual=['originalnormalizer4334f84','originalsqrt434f9f0','selectedactualcapturedtemplateunchangedsourcefields']),limits=['Actual successfulfullEnter actor/slot/nav/worldprovider acceptance andeventcallbacknonmutation remaincallerinputs.','NoctordefaultstateisusedaspostEnter;realtimefirstoffsetisnotusedasinitial94.','ExactparametersemanticASCIIkeyname notresolved;rawtypedStringIdidentityiscaptured.','Capturedglobals/templatearesequentialsameA4stateendstablep-compatible,notfreshframeobservationorproofagainstABA.','Thehelperonlyacceptsunchangedpoint/worldvalidationpath;changedprojection/recoveryordifferentcell conversionstaysunsupported.'])
 p=folder/'arthur-move12-enter.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes());(ROOT/'src/native-arthur-move12-enter-profile.ts').write_text('export const NATIVE_ARTHUR_MOVE12_ENTER_SOURCE='+json.dumps(dict(url='/reference/native-combat/arthur-move12-enter.json',sha256=digest))+' as const;\n');print(digest)
