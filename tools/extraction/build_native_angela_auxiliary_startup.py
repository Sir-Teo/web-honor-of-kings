"""142101 uncapped admission, zero-duration retention and deferred startup; offline only."""
from pathlib import Path
import ast,inspect,json,struct,sys,hashlib
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(Path(__file__).parent));sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
import build_native_arthur_primary_readmission as oldAdmission
sha=lambda b:hashlib.sha256(b).hexdigest()
aux=json.loads((ROOT/'public/reference/native-combat/angela-passive-mark.json').read_text());rowEntry=aux['combineTable']['rows']['142101'];row=bytes.fromhex(rowEntry['rawHex']);program=next(x for x in aux['programs']if x['path'].endswith('/S1E11'))
assert struct.unpack_from('<i',row)[0]==142101 and row[0x57]==3 and struct.unpack_from('<i',row,0x70)[0]==0 and struct.unpack_from('<i',row,0xa0)[0]==0 and row[0x3b1:0x3b3]==b'\0\0';assert program['lengthMs']==3000
admissionDefinition=inspect.getsource(oldAdmission.fixture)
adapted=admissionDefinition.replace('0x300000]','0x300000,0x2fdc000,0x4d6d000]').replace('(0x36aaee8,0x278)]','(0x36aaee8,0x278),(0x2fd9cfc,0x1f4),(0x2fdc3f8,0x58)]').replace('(0x4b37d18,0x36aaee8),','(0x4b37d18,0x36aaee8),(0x4aec200,0x2fd9cfc),(0x4aec3d0,0x2fdc3f8),').replace('Q(old,vt);','Q(old,vt);W(old+8,10);').replace('events=[];','events=[];')
adapted=adapted.replace('events=[]\n','events=[];maxResults=[];countResults=[]\n').replace('if a==stop:','if a==0x2b2f28c:maxResults.append(c.reg_read(UC_ARM64_REG_W0))\n        elif a==0x2fd9eec:countResults.append(c.reg_read(UC_ARM64_REG_W0))\n        elif a==stop:').replace("'incomingCombineId':combine_id,","'effectiveMaximumResults':maxResults,'sameIdCountResults':countResults,'incomingCombineId':combine_id,")
ns=dict(oldAdmission.__dict__);exec(compile(adapted,'<new142101-zero-max-fixture>','exec'),ns)
specs=[[],[{'combineId':142101}],[{'combineId':142101,'actionEnded231':True}],[{'combineId':142101,'actionValid':False}],[{'combineId':142101,'stopped76':True}],[{'combineId':142101,'generationValid':False}],[{'combineId':142101},{'combineId':142101}],[{'combineId':142100}]]
admissions=[ns['fixture'](142101,s)for s in specs];assert all(f['admitted']and f['incomingOverlay']==1 and f['effectiveMaximumResults']==[0]and all(e['operation']!='stopOld'for e in f['events'])for f in admissions)
# Reuse only the audited startup function definition, not its publisher/fixtures.
startupSeed=ROOT/'tools/extraction/build_native_buff_context_startup.py';st=startupSeed.read_text();fn=next(n for n in ast.parse(st).body if isinstance(n,ast.FunctionDef)and n.name=='fixture');startupDefinition=ast.get_source_segment(st,fn).replace('W(action+0x120,2000)','W(action+0x120,3000)');startupNs=dict(globals());exec(startupDefinition,startupNs)
startups=[startupNs['fixture'](0,d72,d73,delta,valid)for d72,d73,delta,valid in [(0,0,0,True),(0,0,66,True),(1,0,66,True),(0,1,0,True),(0,1,66,True),(1,2,66,True),(0,3,66,True),(0,1,66,False)]]

def duration_fixture():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
 def put(a,b):
  for q in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if q not in mapped:u.mem_map(q,4096);mapped.add(q)
  u.mem_write(a,b)
 def w(a,v,fmt='<Q'):put(a,struct.pack(fmt,v))
 for a in range(0x200000,0x210000,4096):put(a,bytes(4096))
 put(0x300000,bytes(4096));put(0x100000,bytes(128))
 for a,n in [(0x36af39c,0x264),(0x36ad01c,0xfc),(0x2d27844,0x328),(0x2d26a6c,0x30)]:put(a,data(a,n))
 C=0x200000;ROW=0x201000;EXEC=0x202000;ACT=0x203000;SC=0x204000;SLOT=0x205000;STATIC=0x206000;ACTION=0x207000;RET=0x100000
 put(ROW,row)
 # Execute original Action reset header copy from selected program root-definition+8.
 TEMPLATE_HANDLE=0x208000;TEMPLATE=0x209000;ROOTDEF=0x20a000;EVENT=0x20b000
 w(TEMPLATE_HANDLE,TEMPLATE);w(TEMPLATE+0x10,ROOTDEF);w(ROOTDEF+8,program['lengthMs'],'<I');w(EVENT+0x34,3000,'<I');w(0x4a4e9c0,RET+16)
 for a,v in [(C+0xb0,ROW),(C+0x48,EXEC),(EXEC+0x130,ACT),(ACT+0x170,SC),(SC+0xf0,SLOT),(ACT+0xc8,STATIC),(C+0x28,ACTION),(0x4b38040,0x36af39c),(0x4b38050,RET+4),(0x4ad0460,0x2d27844),(0x4b37e88,RET+8),(0x4ad0370,RET+12)]:w(a,v)
 for a,v in [(C+0x7c,2),(EXEC+0x138,7),(ACT+0xc,7),(ACT+0x178,8),(SC+0xc,8),(SC+0xf8,9),(SLOT+0xc,9),(SLOT+0x10,2),(STATIC+0xdc,2)]:w(a,v,'<I')
 put(0x2c470f0,bytes.fromhex('c0035fd6'));trace=[]
 def hook(u,a,n,_):
  if a==RET:u.emu_stop()
  elif a==RET+16:u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a in [RET+4,RET+8,RET+12]:
   trace.append(dict(kind={RET+4:'source-duration-observer-boundary',RET+8:'postmodifier-boundary',RET+12:'ActionStop-boundary'}[a],value=struct.unpack('<i',u.mem_read(u.reg_read(UC_ARM64_REG_X1),4))[0]if a!=RET+12 else None));u.reg_write(UC_ARM64_REG_W0,0);u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a==0x2d27844:trace.append(dict(kind='original-ActionSetDuration',requested=u.reg_read(UC_ARM64_REG_W1)))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x300f00);u.reg_write(UC_ARM64_REG_X19,ACTION);u.reg_write(UC_ARM64_REG_X21,TEMPLATE_HANDLE);u.emu_start(0x2d26a6c,0x2d26a9c,count=100);copiedLength=struct.unpack('<I',u.mem_read(ACTION+0x120,4))[0];assert copiedLength==3000
 u.reg_write(UC_ARM64_REG_X0,C);u.reg_write(UC_ARM64_REG_LR,RET);u.emu_start(0x36ad01c,RET+128,count=10000)
 after=struct.unpack('<I',u.mem_read(ACTION+0x120,4))[0];assert after==3000
 return dict(authoredActionMs=3000,originalHeaderCopiedActionMs=copiedLength,afterActionMs=after,eventStartMs=0,eventDurationBeforeMs=3000,eventDurationAfterMs=struct.unpack('<I',u.mem_read(EVENT+0x34,4))[0],trace=trace)
duration=duration_fixture()
from build_native_hou_yi_passive_zero_startup import fixture as runnerBase
runnerDefinition=inspect.getsource(runnerBase).replace('append=ret+48','append=ret+48;leave=ret+64;find=ret+80;remove=ret+96').replace('[ret,enter,update,append]','[ret,enter,update,append,leave,find,remove]').replace('Q(evtable+0xb0,enter);','Q(evtable+0xb0,enter);Q(evtable+0xc0,leave);').replace('Q(0x4bc9948,append);','Q(0x4bc9948,append);Q(0x4bc99b8,find);Q(0x4bc9968,remove);').replace("elif a==append:","elif a==leave:events.append(['leave',current])\n  elif a==find:c.reg_write(UC_ARM64_REG_W0,0)\n  elif a==remove:W(track+0x34,0)\n  elif a==append:")
runnerNs=dict(globals());exec(runnerDefinition,runnerNs);runner=runnerNs['fixture']
entries=[runner(True,t,eventLength=3000,actionLength=3000)for t in [0,1,66,3000,3001]]
from native_arthur_cross_family_order_fixtures import fixture as manager_fixture
manager=manager_fixture(combines=(14230,142101,142101));assert manager['updateCombines']==[14230,142101,142101]
paths=['angela-auxiliary-mark','buff-context-startup','arthur-primary-readmission','arthur-cross-family-order','child-action-schedule','hou-yi-passive-zero-startup']
regions=[(0x2d26a6c,0x30),(0x2b2f264,0x128),(0x2b2f4a8,0x7c),(0x36aaee8,0x278),(0x2fd9cfc,0x1f4),(0x2fdc3f8,0x58),(0x36ad01c,0xfc),(0x36af39c,0x264),(0x2d27844,0x328),(0x36ad6d0,0x10),(0x36acc54,0x94),(0x36a6dec,8),(0x2eae33c,0x110),(0x2eae430,0xc),(0x2eaee34,0xbc),(0x3716698,0x80),(0x2d1f39c,0x394)]
proof=dict(schemaVersion=1,generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies=[dict(path='public/reference/native-combat/'+n+'.json',sha256=sha((ROOT/'public/reference/native-combat'/(n+'.json')).read_bytes()))for n in paths],sourcePointerBindings=[dict(slot=hex(a),target=hex(rel[a]))for a in [0x4b37d18,0x4aec200,0x4aec3d0,0x4b37448,0x475e8d0,0x475e8e0,0x475e8f0,0x4addf00,0x4addf10,0x4addf30]],row=dict(combineId=142101,rowIndex=rowEntry['row'],sourceByteOffset=rowEntry['offset'],bytesHex=row.hex(),sha256=sha(row),overlayRule57=3,rawMaximum70=0,ordinaryEffectiveMaximum=0,incomingOverlayCount=1,rowDurationA0=0,rowImmediate3b1=0,rowImmediateStop3b2=0),program=program,harnesses=[dict(path=str(Path(inspect.getfile(oldAdmission)).relative_to(ROOT)),sha256=sha(Path(inspect.getfile(oldAdmission)).read_bytes()),newAdaptedDefinitionSha256=sha(adapted.encode())),dict(path=str(startupSeed.relative_to(ROOT)),sha256=sha(startupSeed.read_bytes()),newDefinitionSha256=sha(startupDefinition.encode()))],admissionFixtures=admissions,startupFixtures=startups,durationFixture=duration,freshDurationRunnerFixtures=entries,managerOrderFixture=manager,code=[dict(rva=hex(a),bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for a,n in regions],contract=['142101 row has overlayRule3 but rawmaximum70=0. Under empty additive-max observers original36aaee8 returns0; admissionbranches2b2f290→2b2f2f8 BEFORE rule-switch and therefore doesnot apply capped rule3 replacement. Incomingoverlay1 is not effectivemax1.', 'Original nonpositive-max admission sets incomingoverlay1, counts same-ID validgenerationcontexts with2fd9cfc, and admits without stopping oldcontexts. Existing pending/entered/stopped/Actionended membership doesnot impose max1. Multiple admittedpending142101children may coexist.', 'Selectedrow duration0 produces0 viaoriginalgetter; originalActionSetDuration ignores0, preserving S1E11 authored3000. Nonmutating source/postduration providers leave Actionduration3000. Explicit/source/recipient duration modifiers remain separate.', 'RowImmediate0 means Buff owner60false. D73lowbitfalse defers startup; D72true alone doesnot start. D73lowbittrue requests whole currentFrameDelta including0, but fresh Durationstart0 waits forpositiveeligible runner pass.', 'S1E11 track2 SkillFuncDuration28 spans0..3000. Enter sendsfunctionstate0, Leave sends2; ordinaryUpdate bodyRET. ADDMARK14201 handler mutatesonlystate0. Thus admittedchild addsmarkonce oneligibleDurationEnter, not onceperrootquery inline or perDurationUpdate.', 'Fixed manager snapshot and creationorder are inherited source dependencies. If two requests occur before oldpendingchildinitialenter, nonpositive-max admission doesnot cancel either; each can laterenter ifstillvalid andnotstoppedbyothercauses. Managerorderfixture retainsrootthenbothaux entries under source sortedcreationkeys, not a fullrootqueryscheduler.'],limits=['Requires actual successful targetdispatch/allocation/currentgeneration and no reentrant admission/initialization callbacks; no universalrequestacceptance is claimed.', 'OrdinaryeffectiveMaximum0 assumes no sourceadditional-overlay observers. ModifiedpositiveMax wouldtakeanother branch; neither cappedrule3 norunlimitedpolicy isuniversal.', 'No fulljointrootquery→freshActioncreation→managernextpass→actualMarkmapmutation fixture is claimed. Admission/initialization/runner/manager stages are bounded separately; activecontextmembership remains caller-owned.', 'Durationfixture source/postmodifier boundaries are explicit nonmutating providers; this is not an unqualified3000ms lifetime under arbitrary durationeffects.', 'Actor-owned mark14201TTL3000 remains distinct fromchildAction3000; replacing/stoppingchilddoesnotitselfclear markunit. NoGame/frozenfile edits/runtime reads/targetcalls/launches.'])
out=ROOT/'public/reference/native-combat/angela-auxiliary-startup.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),admissions=len(admissions),startup=len(startups),entries=len(entries))))
