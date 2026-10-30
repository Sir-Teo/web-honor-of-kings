"""50028 rowA4→owner60 and common synchronous full-frame initial update gate."""
import json,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
from native_arthur_mark_startup_fixtures import machine
def fixture(flag,contextD72,delta):
 u,Q,W,B,noop=machine();u.mem_map(0x2f46000,4096)
 owner=0x200000;row=0x201000;root=0x202000;ctx=0x203000;frame=0x204000;action=0x205000;vt=0x206000
 u.mem_write(0x2f4647c,data(0x2f4647c,0x14));B(row+0xa4,flag);u.reg_write(UC_ARM64_REG_X8,row);u.reg_write(UC_ARM64_REG_X19,owner);u.emu_start(0x2f4647c,0x2f46490,count=20)
 copied=u.mem_read(owner+0x60,1)[0]
 for a,n in[(0x2d2a350,0x54),(0x36a6de4,8)]:u.mem_write(a,data(a,n))
 Q(owner,vt);Q(vt+0xb8,noop);Q(root+0x400,ctx);Q(root+0x3a0,frame);W(frame+0x58,delta);B(ctx+0xd72,contextD72);Q(0x4b37438,0x36a6de4);Q(0x4ad0380,noop+4);u.mem_write(noop+4,bytes.fromhex('c0035fd6'))
 sp=u.reg_read(UC_ARM64_REG_SP);Q(sp+0x30,0x207000);Q(0x207000,action);updates=[]
 def hook(c,a,n,_):
  if a==noop+4:updates.append(c.reg_read(UC_ARM64_REG_W1))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X20,owner);u.reg_write(UC_ARM64_REG_X22,0x208000);Q(0x208000,root);u.emu_start(0x2d2a350,0x2d2a3a4,count=200)
 return dict(rowA4=flag,contextD72=bool(contextD72),frameDeltaMs=delta,owner60=copied,initialActionUpdateRequests=updates)
ps=json.loads((REF/'recovered/lian-po-passive-rows.json').read_bytes())['ResSkillPassiveCfgInfo'];raw=(REF/'volume-0/cc02015efe411ace.bin').read_bytes();assert sha(raw)==ps['sourceSha256'];i=next(i for i,r in enumerate(ps['rows'])if r['iCfgID']==50028);r=raw[152+i*184:152+(i+1)*184];assert struct.unpack_from('<i',r)[0]==50028 and r[0xa4]==1 and r[0xa5]==0
fs=[fixture(*q)for q in[(1,False,0),(1,False,16),(1,False,66),(0,False,66),(2,False,66),(0,True,66)]]
assert [f['initialActionUpdateRequests']for f in fs]==[[0],[16],[66],[],[],[66]]
rs=[(0x2f46438,0x58),(0x2f46cd8,0xe8),(0x2f462ec,0x14),(0x2d2a350,0x54),(0x36a6de4,8)]
proof=dict(schemaVersion=1,authority='Original passive rowA4 copy composed with common AGE startup gate; successful Action construction/rate remain prepared.',row50028=dict(sourceKey=ps['sourceKey'],sourceSha256=ps['sourceSha256'],index=i,offset=152+i*184,bytesHex=r.hex(),sha256=sha(r)),fixtures=fs,source=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in rs],facts=['Passive initialization2f4647c compares physicalrowA4==1 and stores owner60. Actual50028 A4=1; value2 is not treated as true by this producer.','Common initializer2d2a350..3a0 testsowner60 OR actuallevelcontextD72 and forwards currentFrameSynchr58 unchanged to initialAction.Update before return.','A5 is separate:2f462ec readsrowA5 nonzero and2f46cd8 stores that result into executioncontextEB. Actual50028 A5=0; this is not the owner60 immediate gate.','Requestedinitialupdate0 remains0; fresh AGE Tick0 entry is separately gated on positive localAction time.'],contract=dict(targetCalls=0,construction='Prepared successful Action handle, context/root/frame and nonmutating ownerB8 callback.',actionUpdate='Request recorder only; actualrate/scaling/track runner not executed here.'),limits=['Actual event/controller/passive row installation remains caller-admitted; no universal spawning or reinstallation claim.','No forced66ms or universalunitrate. Initial rawdelta is not automatically equal to Action local progress.','Actual R0 HitTrigger positiveTick, 900032 successfulselfrequest/overlay/lifecycle and whole manager ordering remain separate.'])
out=ROOT/'public/reference/native-entities/jungle-born-action-startup.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
