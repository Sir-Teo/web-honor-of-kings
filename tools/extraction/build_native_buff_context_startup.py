"""Actual BuffContext row3B1/owner60/levelD73 startup; correct distinct genericD72."""
import json,struct
from elftools.elf.elffile import ELFFile
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
def fixture(rowFlag,d72,d73,delta,valid=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x36ad000,4096),(0x36ac000,4096),(0x36a6000,4096),(0x4b37000,4096),(0x4ad0000,4096),(0x100000,4096),(0x200000,65536),(0x300000,4096)]:u.mem_map(a,n)
 for a,n in[(0x36ad6d0,0x10),(0x36acc54,0x94),(0x36a6de4,0x10)]:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]))
 owner=0x200000;row=0x201000;action=0x202000;execution=0x203000;root=0x204000;ctx=0x205000;frame=0x206000;rootref=0x207000
 B(row+0x3b1,rowFlag);u.reg_write(UC_ARM64_REG_X19,owner);u.reg_write(UC_ARM64_REG_X9,row);u.emu_start(0x36ad6d0,0x36ad6e0,count=20)
 for a,v in[(owner+0x28,action),(owner+0x48,execution),(rootref,root),(root+0x400,ctx),(root+0x3a0,frame),(0x4b37cb8,0x100010),(0x4b37448,0x36a6dec),(0x4ad0380,0x100020)]:Q(a,v)
 W(owner+0x30,7);W(action+0xc,7 if valid else 8);W(action+0x120,2000);W(frame+0x58,delta);B(ctx+0xd72,d72);B(ctx+0xd73,d73)
 for a in[0x100010,0x100020]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 calls=[]
 def hook(c,a,n,_):
  if a==0x100010:calls.append(dict(operation='post-duration',duration=c.reg_read(UC_ARM64_REG_W1)))
  if a==0x100020:calls.append(dict(operation='initial-update',delta=c.reg_read(UC_ARM64_REG_W1)))
 u.hook_add(UC_HOOK_CODE,hook);sp=0x300e00;Q(sp+0x10,rootref)
 for r,v in[(UC_ARM64_REG_X19,owner),(UC_ARM64_REG_X20,owner+0x48),(UC_ARM64_REG_X23,owner+0x28),(UC_ARM64_REG_SP,sp)]:u.reg_write(r,v)
 u.emu_start(0x36acc54,0x36acce8,count=200)
 return dict(row3B1=rowFlag,levelD72=d72,levelD73=d73,frameDeltaMs=delta,validAction=valid,owner60=u.mem_read(owner+0x60,1)[0],calls=calls)
fs=[fixture(*q)for q in[(1,0,0,0),(1,0,0,16),(1,0,0,66),(0,1,0,66),(0,0,1,66),(0,1,2,66),(0,0,3,66),(2,1,0,66),(1,0,0,66,False)]]
assert [[c['delta']for c in f['calls']if c['operation']=='initial-update']for f in fs]==[[0],[16],[66],[],[66],[],[66],[],[]]
with (REF/'recovered/libGameCore-valid.so').open('rb')as f:
 e=ELFFile(f);r={a:c for a,b,c in struct.iter_unpack('<QQq',e.get_section_by_name('.rela.dyn').data())if a in[0x4b37448,0x4b37438]}
assert r=={0x4b37448:0x36a6dec,0x4b37438:0x36a6de4}
cp=REF/'recovered/arthur-solo/current-level-buff-phase-flags-1029-ep';cap=(cp/'summary.json').read_bytes();pt=(cp/'pt-load-addendum.json').read_bytes();assert sha(cap)=='08006a0c24af3535655f9aa8ab30dddbe8094f7c8d2310a6b5c58b9911a58b94'and sha(pt)=='88b720c2e05f1690e042f7b60dd8e09b83f7e716f9102fc897cd79293025a358';j=json.loads(cap);assert j['stableUsedBytes']and j['usedMappingsEqual']
for q in j['receipts']:
 b=(cp/(q['name']+'.bin')).read_bytes();assert len(b)==q['length']and sha(b)==q['sha256']
deps=[]
for url in['/reference/native-combat/arthur-s1-charged.json','/reference/native-combat/arthur-silence.json','/reference/native-combat/arthur-mark-dispatch.json','/reference/native-entities/jungle-born-duration.json']:
 p=ROOT/'public'/url.removeprefix('/');deps.append(dict(url=url,sha256=sha(p.read_bytes())))
rs=[(0x36ad6d0,0x10),(0x36acc54,0x94),(0x36a6de4,0x10)]
p=dict(schemaVersion=1,authority='Original BuffContext-specific immediate producer/valid-Action/gate/currentFrame request with fresh EP D72/D73/D74 capture; no generic-child alias.',dependencies=deps,slots={hex(a):hex(b)for a,b in r.items()},source=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in rs],fixtures=fs,capture=dict(directory=str(cp),summarySha256=sha(cap),ptLoadSha256=sha(pt),summary=j,ptLoad=json.loads(pt)),affectedCallers=dict(buffGuardRename={'native-arthur-s1-charged.ts':'contextD720False→contextD730False','native-arthur-silence.ts':'ordinaryUnitRateInitializationD720FalseInsideSnapshot→D730 variant','browser-arthur-charged-primary.ts':'Buff startup guard','browser-arthur-marks.ts':'Buff STARTUP only; P5 mark gate stays D72','browser-arthur-silence.ts':'Buff startup guard'},nonImmediateSelectedIds=[166120,166130,166140,166141,166170],immediateIdsIndependentOfOverride=[166100,166101,166190,900032],unchangedGenericD72=['nativeArthurMarkP5StartupPrepared','ordinary child/common passive startup']),facts=['Buff initialization36ad6d0 compares row3B1==1 and writes owner60. Its actual tail36acc54 validates currentAction pointer/gen, invokespost-duration callback, then validatesagain before gate.','Buff gate isowner60 OR (CLevelContext+D73 lowbit1), through4b37448→36a6dec. Generic child/passive/markcommon uses4b37438→36a6de4/D72 instead.','Accepted Buffgate forwards whole FrameSynchr58 delta, includingzero. No forced66 or positive minimum.','EP historical current context hasD72/D73/D74=[0,0,0]. This supportsselectedprofile; it isnotuniversalallmode observation.','Old D72-only gate inference for non-immediate Buffs is superseded here; original row/timing/clock proofs remainimmutable.'],contract=dict(targetCalls=0,postDuration='Recordednonmutatingprovider; cannotveto/changeowner/action duringfixture.',actionUpdate='Requestrecorder only; no actualActionrate or evententry executed.'),limits=['ActualBuffallocation/admission/Actionrate/duration/lifecycle and globalsnapshotordering remain separate.','Selected browser guards assume preparedD73false policy, supportedbyEPcurrentprofilebutnotallnativecontexts.','No whole900032manager ornormalcamp promotion.'])
out=ROOT/'public/reference/native-combat/buff-context-startup.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()))
