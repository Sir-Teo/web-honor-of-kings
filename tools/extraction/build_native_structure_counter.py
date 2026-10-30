"""Prepared organ consecutive-count lifetime. No native calls/writes/UI."""
from pathlib import Path
import json,hashlib,struct,sys
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');O=ROOT/'public/reference/native-combat';sha=lambda b:hashlib.sha256(b).hexdigest()
sys.path.insert(0,str(ROOT/'tools/extraction'));from native_structure_counter_fixtures import attempt,target_change,update_kernel,read,e
fs=[]
for count in[0,1,4,2147483647]:
 for last,before in[(100,1099),(100,1100),(100,1101),(4294967280,20)]:
  for d4,force,accepted in[(False,False,True),(False,False,False),(True,False,True),(False,True,True)]:
   f=attempt(count,last,1000,before,(before+7)&0xffffffff,d4,force,accepted)
   elapsed=(before-last)&0xffffffff;want=1 if force or (not d4 and elapsed>1000) else ((count+1+2**31)%2**32)-2**31
   assert f['countAtBase']==f['useParamD0AtBase']==f['finalUseParamD0']==want
   assert f['finalCount654']==(want if accepted else count)
   assert f['finalLast720']==(((before+7)&0xffffffff)if accepted else last)
   assert f['countNotifications']==([want]if accepted and want!=count else [])
   fs.append(f)
tf=[target_change(count,last,t)for count,last in[(0,0),(4,900)]for t in[None,0,1,2,4]]
for f in tf:
 reset=f['newValidActorType']not in[None,0]
 assert f['finalCount654']==(0 if reset else f['count654']) and f['finalLast720']==(0 if reset else f['last720'])
 assert f['rememberedTargetCleared']==reset
uf=[]
for dx,dz,reach in [(3,4,5),(3,4,4),(0,0,0),(2147483647,2147483647,2147483647),(-2147483648,-2147483648,0)]:
 for selected,state1,visible,remembered in [(True,False,True,False),(True,False,True,True),(True,True,True,False),(True,False,False,False),(False,False,False,False)]:
  f=update_kernel(4,800,dx,dz,reach,selected,state1,visible,remembered)
  squared=((dx*dx+dz*dz+2**63)%2**64)-2**63
  reset=selected and (squared>reach*reach or state1 or not visible)
  assert f['finalCount654']==(0 if reset else 4) and f['finalLast720']==800
  uf.append(f)
ranges=[('Full counter attempt',0x3dd0584,0x29c),('Full target-change callback',0x3dd0860,0x784),('Generic target setter ordering',0x3596734,0x238),('Base target callback no-op',0x3596724,4),('Level context inline getter',0x36a53d0,8),('Timeout init lookup branch',0x3dcef50,0xdc),('Organ type getter',0x3dd1ac4,0x1c),('Pool reset count and timers',0x3dd2ad0,0x104),('Update target selector, geometry, visibility/reset kernel',0x3dd117c,0x1e4)]
raw=(REF/'volume-0/d35a73e1a13e5716.bin').read_bytes();rows=[]
for key,offset,value in[(379,2952,1500),(380,2960,1500),(381,2968,2200)]:
 assert struct.unpack_from('<ii',raw,offset)==(key,value)
 rows.append(dict(globalKey=key,sourceOffset=offset,value=value,bytesHex=raw[offset:offset+8].hex()))
rels={r['r_offset']:r['r_addend']for sec in e.iter_sections()if sec.name=='.rela.dyn'for r in sec.iter_relocations()}
slots={0x4969590:0x3dd1ad4,0x4bb7908:0x3dd1ac4,0x49696f8:0x3dd0fd8,0x4bb7890:0x3dd0860,0x4b2a850:0x358f534,0x4b2ada0:0x3596724,0x4b370f8:0x36a53d0,0x4b4fe40:0x38760ec,0x4aa8318:0x29b79f0}
for slot,callee in slots.items():assert rels[slot]==callee
proof=dict(sourceSlots={hex(k):hex(v)for k,v in slots.items()},schemaVersion=1,sourceVersion='12.1.1.6',scope='Prepared valid current type0 target attempt plus contextD4=false target-change scalar lifecycle; no native current-mode/cast/target admission',dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((O/(n+'.json')).read_bytes()))for n in['structure-ramp','structure-branches','hou-yi-s1-extra-query','basic-attack-amount']],attemptFixtures=fs,targetChangeFixtures=tf,updateFixtures=uf,sourceCode=[dict(name=l,rva=hex(a),length=n,sha256=sha(read(a,n)),bytesHex=read(a,n).hex())for l,a,n in ranges],sourceTimeouts=dict(tableKey='d35a73e1a13e5716',sourceSha256=sha(raw),rows=rows,dispatch='Initializer3dcef50 calls own virtualf8→4969590=3dd1ad4→4bb7908=3dd1ac4, reads actor static+c8+1ac. Return1 chooses379;4 chooses380;2 chooses381. Successful lookup stores row+4 at724. Missing lookup preserves prior/reset value. Current wrapper overrides not admitted.',sourceBaseByVirtualF8={'1':1500,'4':1500,'2':2200}),contract=dict(clock='Reads Root3a0+80 as32bit; unsigned32 subtraction and strict unsigned>timeout. Equality increments. Accepted base return causes a NEW clock read into720.',context='Root400 CLevelContext→36a53d0 returns+10; result+d4 is underlying context+e4. true skips attempt timeout reset; its target-change semantics differ and are excluded from target helper.',count='Valid current target60/gen type0 qualifies. Counter increment ADDW wraps; timeout reset proposes1. Valid Root3b8/gen with byte3a0 nonzero forces1. Both proposed654 and UseParamd0 are visible BEFORE base358f534.',commit='Base false restores old654 only; last720 unchanged and attemptedUseParamd0 is NOT restored. Base true updates720, returns true and emits count-change notification iff committedcount differs.',targetChange='3596734 invokes virtual260 before target60 installation, with x1=new,x2=old. Organ vtable4969498+260→3dd0fd8→4bb7890→3dd0860. Base3596724 is no-op. Under contextD4false: validnewtype0 retains count/time even for differenthero; invalid/nullnew retains count/time and records oldtarget658; validnewnonzero actorType clears654,remembered658,720. Notification only when countchanged.',reset='Pool reset3dd2ad0 sets654=0 and dwordpair720/724=0. This is not a per-shot/per-target default; selected initialization then installs724 fromglobal config.',updateReset='Regular update3dd117c..1360 selects validcurrent60 else validremembered658. Effective signed32 reach supplied by earlier4b2a3b0 is squaredSMULL into730; primaryposition X/Z differences SUBW then SMULL/ADD64, signedGT compares distanceSquared>rangeSquared. Outside, or validtargetcontroller state50==1 with3d5false, or failedtargetvisibility38760ec resets654 andremembered658/gen, leaves720 unchanged and emits no count notification. Missinginvalid selectedtarget skips reset. Original physicalgetters/visibility are prepared; actual reach/current-target/position and sight producers remain separate.'),emulation=dict(actual='Whole original3dd0584 and3dd0860 ordinaryfalse branch, including integer writes/reads, comparisons, countrestore, retain/release without finaldestruction and notification argument preparation.',stubs=['Debug output','Base358f534 returns supplied acceptance and may advance supplied clock','Base target callback3596724 no-op','Reference-clear bookkeeping','Count notifications captured, not dispatched to subscribers','Update primary-position getter and visibility result prepared at existing source-bound interfaces'],targetCalls=0),admission=dict(preparedHeroAttempt=True,ordinaryD4FalseTargetChange=True,preparedRegularUpdateReset=True,wholeCounterLifecycle=False,currentNativeContext=False),limits=['Current native contextflag/forcedflag/clock/wrapper overrides and target/cast admission require independent source/runtime inputs. Source base table is not effective current724.','No reentrant count/context mutations or notification sideeffects. Base outcome is caller supplied; helper does not reimplement358f534 acceptance.','Other target types accepted by22f0e30, contextD4true target-change remembered-distance/config behavior, death/reset-caller dispatch and whole update ordering remain excluded.','Accepted count snapshot UseParamd0→execution19c→SSF228→extra53 remains pinned separately; impact must not read current654.','No Game/view edits or target calls/writes/hooks/UI.'])
out=O/'structure-counter-lifecycle.json';out.write_text(json.dumps(proof,indent=2)+'\n')
(ROOT/'src/native-structure-counter-profile.ts').write_text('// Generated by build_native_structure_counter.py\nexport const NATIVE_STRUCTURE_COUNTER_SOURCE = '+json.dumps(dict(url='/reference/native-combat/'+out.name,sha256=sha(out.read_bytes())))+' as const;\n')
print(sha(out.read_bytes()),len(fs),len(tf),len(uf))
