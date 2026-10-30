"""New exact initialized point event14 tracked-handle dispatch prefix; offline original ARM."""
import json,struct
from unicorn import *
from unicorn.arm64_const import *
from elftools.elf.elffile import ELFFile
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
O=ROOT/'public/reference/native-entities'
def fixture(handles,incoming):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in[0x36b3000,0x3922000,0x4a4e000,0x4b5a000,0x4ac4000,0x100000,0x200000,0x201000,0x202000,0x203000,0x204000,0x205000,0x206000,0x300000]:u.mem_map(p,4096)
 for a,n in[(0x36b3d90,0xd0),(0x39226d4,0x28)]:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v))
 G=0x200000;VT=0x201000;L=0x202000;WVT=0x205000;IN=0x206000;calls=[]
 for a,v in[(G,VT),(G+0x58,L),(VT+0x100,0x100030),(WVT+0x70,0x100010),(0x4a4e9c0,0x100000),(0x4ac4670,0x100020),(0x4b5ab68,0x39226d4)]:Q(a,v)
 W(G+0x74,len(handles));Q(IN,incoming[0]);W(IN+8,incoming[1])
 for index,h in enumerate(handles):
  P=0x203000+index*0x1000;Q(L+index*24,P);Q(P,WVT);Q(P+0x10,h[0]);W(P+0x18,h[1])
 for a in[0x100000,0x100010,0x100020,0x100030]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 def h(c,a,n,_):
  if a in[0x36b3e60,0x36b417c]:c.emu_stop()
  if a==0x100010:calls.append(dict(operation='wrapper70',wrapperIndex=(c.reg_read(UC_ARM64_REG_X0)-0x203000)//0x1000))
  if a==0x100020:
   index=c.reg_read(UC_ARM64_REG_W1);count=struct.unpack('<I',u.mem_read(G+0x74,4))[0];calls.append(dict(operation='remove',index=index));W(G+0x74,count-1)
  if a==0x100030:calls.append(dict(operation='group100',remainingTracked=struct.unpack('<I',u.mem_read(G+0x74,4))[0],sameIncomingPointer=c.reg_read(UC_ARM64_REG_X1)==IN))
 u.hook_add(UC_HOOK_CODE,h)
 for r,v in[(UC_ARM64_REG_X0,G),(UC_ARM64_REG_X1,IN),(UC_ARM64_REG_SP,0x300ff0)]:u.reg_write(r,v)
 u.emu_start(0x36b3d90,0x36b3e58,count=500)
 return dict(trackedHandles=[dict(pointer=hex(p),generation=g)for p,g in handles],incoming=dict(pointer=hex(incoming[0]),generation=incoming[1]),calls=calls)
fs=[fixture(h,i)for h,i in[([(0x80000001,7)],(0x80000001,7)),([(0x80000001,7)],(0x80000001,8)),([(0x80000001,7)],(0x180000001,7)),([(0x80000001,7),(0x80000002,9)],(0x80000002,9))]]
with(REF/'recovered/libGameCore-valid.so').open('rb')as f:
 e=ELFFile(f);wanted={0x49eefe0,0x49eeff0,0x4b5b9e0,0x4b5b9f0,0x4b38318,0x4b5ab68,0x4b385d0};rs={a:c for a,b,c in struct.iter_unpack('<QQq',e.get_section_by_name('.rela.dyn').data())if a in wanted}
assert rs[0x49eefe0]==0x36b43fc and rs[0x49eeff0]==0x36b48a0 and rs[0x4b5b9e0]==0x39321bc and rs[0x4b5b9f0]==0x393225c
p=dict(schemaVersion=1,scope='Initializedpoint event14 handler trackedActorHandle exactmatching andgroupcompletiondispatch; distinctevent40 retained. No universalbrowserdeath/recyclemapping.',fixtures=fs,elfRelocationBindings={hex(k):hex(v)for k,v in rs.items()},source=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in[(0x36b3148,0xe8),(0x39321bc,0x140),(0x36b43fc,0xc),(0x36b3d90,0xd0),(0x39226d4,0x28),(0x36b48a0,0xc),(0x36b4408,0xd0),(0x36b982c,0xc),(0x3598640,0x4c),(0x397f1b4,0x14),(0x36b57f0,0x3c),(0x392435c,0xbc),(0x36b5a2c,0xf0),(0x397f1a0,0x14)]],dependencies=[dict(url='/reference/native-entities/'+n+'.json',sha256=sha((O/(n+'.json')).read_bytes()))for n in['jungle-runtime-edges','jungle-member-completion']],findings=['PointInit36b3148 registers boundreceiverpoint,memberfunctionpair49eefe0→36b43fc, via39321bc event14. Secondpair49eeff0→36b48a0 uses393225c event40. ELFrelocations establish unchanged staticcallbacks; currentruntimeoverride/registration/generation/transport remainsprovider.', 'Event14wrapper36b43fc→4b38318→36b3d90. Incomingpairat0/+8 mustexactmatchwrapperunderlyingActorHandle+10/+18 viawhole39226d4. Thiscompares64bitpointerand32bitgeneration, notactorID/cfg/name.', 'Onfirstmatchingtrackedwrapper: wrappervirtual70cleanup, vectorremove, THENpointvirtual100. Groupvirtual100→36b982c→4b385d0→36b911c previouslyprovedpendingcallback. Duplicateeventafteractualremovalhasnomatchingentry anddoesnotreachthiscompletioncall.', 'Event40handler36b4408 removesmatchingwrapperbutdoesnotinvokevirtual100 atcorrespondingprefix; empty-listpathcalls36b49b8 andothernotifications. Fullrecyclependingsemanticsstillunclosed.', 'Native3598640..8688 emits typed event14 via397f1b4. Thisprefixalone doesnotclose all outerActorDead/body/hero/controlgates orpayloadproducer; actualevent14delivery remainsrequired, notanybrowserkill.', 'DisplayDelayTime1c4>0 flag flows through36b57f0→392435c→selectedspawnerVirtual70. Rawtimeispackedinevent44by36b5a2c..5b18→397f1a0. Actualspawn/deferredactivation/visualconsumer isnotclosed; no2000msbirthdelayrule.'],fixtureContract=dict(targetCalls=0,originalWholeHandleComparer=True,originalHandlerPrefix=True,wrapperCleanup='nonmutatingrecordingendpoint',vectorRemove='recordindex/updatecount; no storageownershipexecution',groupCompletion='recordsdispatchafterremove; originalpendingcallbackseparatelypinned',otherHandlerBranches=False,runtimeSpawnAdmitted=False),limits=['ExactpointInitandcurrentbinding,observerlifetime/generation,typednativeevent14payloadandtransport,andactualtrackedwrapperlistmustbeprovided.','OuterActorDead/recycle/genericdespawn routing notclosed; donotcalldeathhandlerfromeveryHP0/anycampkill.','Wrappercleanup70andvectorremovecantriggercallbacks orreleaseactors; helperrequiresnonreentrantpreparedadmission.','Memberselection/order/pendinginitialization,childpointoffsets,DisplayDelay/preDisplay/actualcreation andobjectiveevolution stillblockfullschedulerpromotion.','No Game/oldproof/nativeUI/ADB/livecalls/hooks/writes.'])
out=O/'jungle-member-dispatch.json';out.write_text(json.dumps(p,indent=2)+'\n');digest=sha(out.read_bytes());(ROOT/'src/native-jungle-member-dispatch-profile.ts').write_text('export const NATIVE_JUNGLE_MEMBER_DISPATCH_SOURCE='+json.dumps(dict(url='/reference/native-entities/jungle-member-dispatch.json',sha256=digest,runtimeSpawnAdmitted=False))+' as const;\n');print(digest)
