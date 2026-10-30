"""Original complete238096c ordering with explicitly supplied projection provider."""
from pathlib import Path
import sys,struct,json,hashlib
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform')
from core_code import data,rel
from capstone import *
from unicorn import *
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];capture=Path('/Users/teodev/Developer/hok-reference/recovered/arthur-solo/projection-constants-1029-ah');summary=json.loads((capture/'summary.json').read_text());assert summary['stableUsedBytes']and summary['usedMappingsEqual']and summary['targetClockEvidence']['comparisonToP']['eventBytesEqual']
trig={s:list(struct.unpack('<4096i',(capture/(s+'-4096-values.bin')).read_bytes()))for s in['sine','cosine']};mult=summary['projectionConstants']['angleMultiplier'];sha=lambda b:hashlib.sha256(b).hexdigest()
ranges=[('Complete optimized ordered-search controller',0x238096c,0x6a4),('Native fixed trig',0x434fc04,0x60),('Fixed angle-table index',0x3ff1c24,0x20),('Native signed normalize',0x4334f84,0xd8),('Native integer sqrt',0x434f9f0,0x4c),('Unclosed geometry provider',0x35b5654,0x46c),('Selected optimization adapter',0x381a3ac,0x280),('Failedforceprojection selector',0x380e724,0x160)]
def fixture(current,requested,mode):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 for _,a,n in ranges:pages.update(range(a&~4095,(a+n+4095)&~4095,4096))
 for p in pages|{0x49b0000,0x49b1000,0x4a43000,0x4b3b000,0x4b2c000,0x4bf1000,0x4bf0000,0x4bca000,0x4b5b000,0x4d51000,0x102b000}:u.mem_map(p,4096)
 for _,a,n in ranges:u.mem_write(a,data(a,n))
 u.mem_map(0x10000000,0x100000);BASE=0x10000000;C=BASE+0x1000;R=BASE+0x1100;S=BASE+0x1200;H=BASE+0x1300;E=BASE+0x1400;NAVH=BASE+0x1500;NAV=BASE+0x1600;A=BASE+0x1700;B=BASE+0x1800;STOP=BASE+0xf0000;STACK=BASE+0xe0000
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));q=lambda a:struct.unpack('<Q',u.mem_read(a,8))[0];reg=lambda n:u.reg_read(UC_ARM64_REG_X0+n)
 for p,v in[(C,current),(R,requested)]:u.mem_write(p,struct.pack('<3iBB',*v,0,1))
 Q(H,E);W(E+0xc,1);W(E+0x1e0,129);Q(NAVH,NAV);W(NAVH+8,2);W(NAV+0xc,2);Q(B,A);Q(BASE+0x3000,BASE+0x3100);Q(0x49b0d80,BASE+0x3000);W(0x4d51c40,mult);u.mem_write(0x102ba50,struct.pack('<QQ',1,1))
 for j,label in enumerate(['sine','cosine']):
  holder=BASE+0x4000+j*0x100;tab=BASE+0x10000+j*0x5000;Q(0x49b1870+j*8,holder);Q(holder,tab);u.mem_write(tab,struct.pack('<4096i',*trig[label]))
 stubs={0x10000100:('service',A),0x10000110:('world',B),0x10000120:('nav',NAVH),0x10000130:('mask',0),0x10000140:('project',None)}
 slots={0x4a43a88:0x10000100,0x4b3bd80:0x10000110,0x4b2cc80:0x10000120,0x4bf13c8:0x434fc04,0x4bca120:0x3ff1c24,0x4bf0328:0x4334f84,0x4bf13a0:0x434f9f0,0x4b5b2f0:0x10000130,0x4b5b320:0x10000130,0x4b2c708:0x10000140}
 for a,v in slots.items():Q(a,v)
 calls=[]
 def hook(uc,a,n,_):
  if a not in stubs:return
  name,value=stubs[a]
  if name=='project':
   trial=list(struct.unpack('<3i',u.mem_read(reg(1),12)));center=list(struct.unpack('<3i',u.mem_read(reg(2),12)));idx=len(calls)
   ok=mode!='none' and(mode=='trial' or(mode=='late'and idx>=9)or(mode=='center'and idx==0)or(mode=='nearest'))
   result=trial if mode in['trial','late']else (center if mode=='center'else [requested[0]+(10000-idx*100),requested[1],requested[2]])
   if not ok:result=center
   calls.append(dict(index=idx,trial=trial,center=center,masks=[reg(4)&0xffffffff,reg(5)&0xffffffff,reg(6)&0xffffffff],flags=q(u.reg_read(UC_ARM64_REG_SP))&0xffffffff,allowedFramesPointer=hex(reg(7)),providerSuccess=ok,providerResult=result))
   u.mem_write(reg(3),bytes([int(ok)]));uc.reg_write(UC_ARM64_REG_X0,(result[0]&0xffffffff)|((result[1]&0xffffffff)<<32));uc.reg_write(UC_ARM64_REG_X1,(result[2]&0xffffffff)|(1<<40))
  else:uc.reg_write(UC_ARM64_REG_X0,value)
  uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_LR))
 u.hook_add(UC_HOOK_CODE,hook)
 for j,v in enumerate([H,R,C,S,2200,0]):u.reg_write(UC_ARM64_REG_X0+j,v)
 u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_LR,STOP);u.emu_start(0x238096c,STOP,count=100000);assert u.reg_read(UC_ARM64_REG_PC)==STOP
 raw=struct.pack('<QI',reg(0),reg(1)&0xffffffff);return dict(current=current,requested=requested,mode=mode,success=bool(u.mem_read(S,1)[0]),result=list(struct.unpack('<3i',raw)),calls=calls)
fixtures=[fixture(c,r,m)for c,r in[([0,0,0],[1000,0,0]),([-16813,0,-17192],[-16119,0,-15768]),([100,37,-200],[-3000,50,4000])]for m in['none','trial','late','center','nearest']]
md=Cs(CS_ARCH_ARM64,CS_MODE_ARM);p={'schemaVersion':1,'scope':'Complete original optimized238096c ordering/math with explicit bounded provider35b5654 outputs; provider geometry remains unresolved. No live target calls/hooks/writes.','capture':{'directory':str(capture),'summarySha256':sha((capture/'summary.json').read_bytes()),'constants':summary['projectionConstants'],'stableUsedBytes':True,'usedMappingsEqual':True,'mapsEqual':summary['mapsEqual'],'actionEventMatchHistoricalP':True},'dependencies':{'providerBoundary':'35b5654 iterates all admitted meshrecords, transforms trial+center, queries grid rectangle and triangle/edge projections. Positive primary point acceptance alone cannot substitute.','caller':'Selectedforce14a=true, flush16a=true, other16b=false, radius2200, nofieldrefs. Actual237f228 false selects this optimization; true bypasses it.','post':'Successfalse retains OLDContext94. Successtrue proceeds2384f1c ground resolver before storing94. C5/1ac/world consumers remain separate.'},'emulation':{'engine':'Unicorn ARM64 host-only','targetInvocations':0,'actual':'Whole238096c plus native trig index/lookup, normalize andsqrt','stubs':['Source service/navhandle selection supplied as valid resolved receiver','Entity mask getters supplied0/0; entity1e0=129','35b5654 supplied explicit finite outputs/success; no geometry claim'],'fixtures':fixtures},'code':[dict(label=l,rva=hex(a),length=n,sha256=sha(data(a,n)),instructions=[dict(rva=hex(i.address),mnemonic=i.mnemonic,operands=i.op_str)for i in md.disasm(data(a,n),a)])for l,a,n in ranges]}
out=root/'public/reference/native-combat/arthur-optimized-search.json';out.write_text(json.dumps(p,indent=2)+'\n');digest=sha(out.read_bytes());profile=root/'src/native-arthur-search-trig-profile.ts';profile.write_text('// Frozen source-table inputs, not Math.sin/cos approximations.\nexport const NATIVE_ARTHUR_SEARCH_TRIG='+json.dumps(dict(multiplier=mult,**trig),separators=(',',':'))+';\n');print(digest,[(f['mode'],len(f['calls']),f['success'])for f in fixtures])
