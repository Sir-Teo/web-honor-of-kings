"""Selected optimized destination caller, explicit resolved height/world outputs."""
from pathlib import Path
import sys,struct,json,hashlib
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform');from core_code import data,rel
from unicorn import *
from unicorn.arm64_const import *
from capstone import *
root=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest();ranges=[('Optimized success height and store94',0x380e870,0x8c),('Common flags and world validation/projector',0x380d970,0x11c),('Selected IgnoreY after world stage',0x380e09c,0x5c),('Search caller and successbyte',0x380e724,0xb0),('Output height resolver bool ignored by caller',0x2384f1c,0x188)]
def fixture(searchSuccess,height,worldAccepted,worldProjectionSuccess,c5):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 for _,a,n in ranges:pages.update(range(a&~4095,(a+n+4095)&~4095,4096))
 for p in pages|{0x4bdd000,0x49b0000,0x35b9000}:u.mem_map(p,4096)
 for a in[0x100000,0x200000,0x300000]:u.mem_map(a,0x10000)
 for _,a,n in ranges:u.mem_write(a,data(a,n))
 C=0x200000;T=C+0x1000;OWNER=C+0x2000;HANDLE=C+0x3000;POINT=C+0x4000;SP=0x308000;OLD=[-16813,19,-17192];SEARCH=[-16119,37,-15768];PROJECTED=[-16000,50,-15500];calls=[]
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));P=lambda a,p:u.mem_write(a,struct.pack('<3iBB',*p,0,1));R=lambda a:struct.unpack('<3i',u.mem_read(a,12))
 Q(C,T);Q(C+0xe8,OWNER);Q(HANDLE,OWNER);P(C+0x94,OLD);P(SP+0x18,SEARCH);u.mem_write(C+0xc5,bytes([c5]));u.mem_write(C+0x1ac,b'\1');u.mem_write(C+0x1ad,b'\0');u.mem_write(T+0x16e,b'\1');Q(0x49b0038,0x205000);Q(0x205000,0x205100);P(0x205100,[0,0,0]);Q(0x4bdde48,0x100010);Q(0x4bddf10,0x100020);P(POINT,[-16813,0,-17192]);u.mem_write(0x35b96e4,bytes.fromhex('c0035fd6'))
 def hook(uc,pc,size,_):
  if pc==0x100010:
   calls.append({'stage':'world-validation','point':list(R(uc.reg_read(UC_ARM64_REG_X1))),'flags':[uc.reg_read(UC_ARM64_REG_W2),uc.reg_read(UC_ARM64_REG_W3)]});uc.reg_write(UC_ARM64_REG_W0,int(worldAccepted));uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_LR))
  if pc==0x100020:
   calls.append({'stage':'world-projection','current':list(R(uc.reg_read(UC_ARM64_REG_X2))),'destination':list(R(uc.reg_read(UC_ARM64_REG_X3))),'flags':[uc.reg_read(UC_ARM64_REG_W4),uc.reg_read(UC_ARM64_REG_W5),uc.reg_read(UC_ARM64_REG_W6)]});P(uc.reg_read(UC_ARM64_REG_X0),PROJECTED);uc.reg_write(UC_ARM64_REG_W0,int(worldProjectionSuccess));uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_LR))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,SP);u.reg_write(UC_ARM64_REG_X19,C);u.reg_write(UC_ARM64_REG_X23,HANDLE);u.reg_write(UC_ARM64_REG_X24,POINT)
 if searchSuccess:
  W(SP+0x40,height);u.emu_start(0x380e8b0,0x380d970,count=100)
 else:
  u.reg_write(UC_ARM64_REG_W8,0);u.emu_start(0x380e870,0x380d970,count=100)
 afterSearch=list(R(C+0x94));u.emu_start(0x380d970,0x380da8c,count=1000);assert u.reg_read(UC_ARM64_REG_PC)==0x380da8c
 return dict(searchSuccess=searchSuccess,searchPosition=SEARCH,previousDestination=OLD,outputHeight=height,worldAccepted=worldAccepted,worldProjectionSuccess=worldProjectionSuccess,worldProjectionPosition=PROJECTED,previousC5=bool(c5),destinationAfterSearch=afterSearch,calls=calls,result={'destination94':list(R(C+0x94)),'ignoreCollisionC5':bool(u.mem_read(C+0xc5,1)[0]),'special1ac':bool(u.mem_read(C+0x1ac,1)[0]),'failedWorldProjection1ad':bool(u.mem_read(C+0x1ad,1)[0])})
fixtures=[fixture(s,h,w,p,c)for s in[False,True]for h in([-37,0,50]if s else[0])for w,p in[(True,False),(False,True),(False,False)]for c in[0,1]]
m=Cs(CS_ARCH_ARM64,CS_MODE_ARM);proof={'schemaVersion':1,'scope':'Selected ordinary realtime optimized destination caller; resolved frame0 search/height/world outputs are explicit input boundaries. No whole native search/geometry/height/physics call executed in these caller fixtures.','order':['False optimized search skips height and preserves previous94; true resolves2384f1c outputHeight thenstores94.','2384f1c boolean is ignored; its outputheight is consumed. Suppliedpointinitialized=true usesdirectYwrite.','Common380d970 alwaysresets1ac=0, regardless searchsuccess.','Source15c bIgnoreAreaLimit=false gives worldvalidatorflags0/0; C5doesnotcontrolthisadmission.','Worldvalidatortrue preservesC5/1ad; false invokes410156c withcurrentphysical andcurrent94,flags0/0/0.','Worldprojectortrue storesresult94 andsets1ac1,preservingC5/1ad; false clearsC5andsets1ad1.','SelectedIgnoreY16e=true clearsdestinationY aftertheworldstage.','No selected projectionfalse/searchfalse branch requestscompletion; normalstep/protection/completionstage follows.'],'admissions':['Eventkind0, MoveType0 realtime path, force14a=true, flush16a=true, other16b=false, radius2200,nofieldreferences','Initializedcommonframe0search/current/old94/worldpoints','Groundoutputfrom2384f1cfullyresolved,evenwhenitsboolfalse; noidentityheightassumption','Worldvalidator/projector suppliedsourceoutputs; selectedIgnoreYtrue','No interveningnativecallbacks mutatecontextpoint/flags; movement/completionhandledseparately'],'emulation':{'engine':'Unicorn ARM64 host-only','targetInvocations':0,'actual':'Originalselectedsuccess/false destinationstore+commonflags+IgnoreYinstructionpaths','stubs':['Worldvalidator/projector recordexactargumentsandreturnexplicitfixtureoutputs','Temporaryeventrefdestruction no-op storage model; no actor mutation admitted'],'fixtures':fixtures},'code':[dict(label=l,rva=hex(a),length=n,sha256=sha(data(a,n)),instructions=[dict(rva=hex(i.address),mnemonic=i.mnemonic,operands=i.op_str)for i in m.disasm(data(a,n),a)])for l,a,n in ranges]}
out=root/'public/reference/native-combat/arthur-optimized-destination-caller.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()),len(fixtures))
