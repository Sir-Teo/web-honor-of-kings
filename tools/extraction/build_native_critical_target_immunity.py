#!/usr/bin/env python3
"""Ordinary organ immunity insertion, shared critical filter and packet exceptions. Offline only."""
from pathlib import Path
import ast,json,hashlib,struct
ROOT=Path(__file__).resolve().parents[2];base=ROOT/'tools/extraction/build_native_critical_hit.py';source=base.read_text()
ns={'__file__':str(base),'__name__':'critical_target_fixture_setup'}
exec(compile(source[:source.index("if __name__=='__main__':")],str(base),'exec'),ns)
VM,data,dis,rel,REF,manifest=[ns[k]for k in ['VM','data','dis','rel','REF','manifest']]
sha=lambda b:hashlib.sha256(b).hexdigest()
from unicorn.arm64_const import *
CONTROLLER=0x213000;VIEW=0x214000;MANAGER=0x215000;RECORD=0x217000;BUFFER=0x218000

def install_receiver(v,count):
 for a,n in [(0x3597f44,0x58),(0x2e8ecd4,0x58),(0x4307844,0x7c)]:v.code(a,n)
 for a,b in {0x4b2b040:0x3597f44,0x4add100:0x2e8ecd4,0x4bedff0:0x4307844,0x4bedff8:0x43078a0}.items():v.slot(a,b)
 v.q(0x203000+0x158,CONTROLLER);v.w(CONTROLLER+0x44,7);v.q(CONTROLLER+0x28,VIEW);v.q(CONTROLLER+0x10,0x203000)
 v.q(VIEW+0x90,MANAGER);v.w(VIEW+0x98,13);v.w(MANAGER+0xc,13);v.w(MANAGER+8,10);v.w(MANAGER+0x18c,count)
 # Prepared table79 lookup returns a DataRef holding the exact selected raw row.
 v.q(0x49b0008,0x20f000);v.q(0x20f000,0x210000);v.q(0x210018,0x211000)
 def lookup(m):m.q(m.u.reg_read(UC_ARM64_REG_X8),0x212000)
 v.stub(0x4bd6378,lookup)

def organ_insert(v):
 # Execute the actual Organ virtual80 prefix through its immunity insertion.
 for a,n in [(0x3dcec90,0xc4),(0x2fae0e8,0x3cc),(0x2e8ea10,0x9c),(0x2e8e8a4,0x158),(0x2642904,0x210),(0x24f3b1c,0x48),(0x2e8f1b4,0x174)]:v.code(a,n)
 for a,b in {0x4aea038:0x2fae0e8,0x4add0b0:0x2e8ea10,0x4add0a0:0x2e8e8a4,0x4a77798:0x2642904,0x4a1eff0:0x24f3b1c,0x4add180:0x2e8f1b4}.items():v.slot(a,b)
 v.w(CONTROLLER+0x780,1);v.w(CONTROLLER+8,10);v.w(CONTROLLER+0xc,14);v.q(CONTROLLER,0x21a000)
 v.q(MANAGER+0x170,BUFFER);v.w(MANAGER+0x188,4);v.w(MANAGER+0x18c,0)
 def copy_controller(m):
  out=m.u.reg_read(UC_ARM64_REG_X0);obj=m.u.reg_read(UC_ARM64_REG_X1);m.q(out,obj);m.w(out+8,m.read(obj+0xc));m.q(out+16,0)
 def factory(m):
  assert m.u.reg_read(UC_ARM64_REG_W1)==11
  out=m.u.reg_read(UC_ARM64_REG_X8);m.q(out,RECORD);m.w(out+8,15);m.q(out+16,0);m.w(RECORD+0xc,15);m.w(RECORD+8,10)
 v.stub(0x4a4ea10,lambda m:None);v.stub(0x4a4e9e8,lambda m:m.reg(UC_ARM64_REG_W0,0));v.stub(0x4b2a0c0,lambda m:None)
 v.stub(0x4a58680,copy_controller);v.stub(0x21a018,lambda m:m.reg(UC_ARM64_REG_X0,0x21b000));v.w(0x21b018,0x12345678)
 v.stub(0x4a4aa10,lambda m:m.reg(UC_ARM64_REG_X0,0x1122334455));v.stub(0x4bda670,lambda m:m.reg(UC_ARM64_REG_X0,0x21c000));v.stub(0x4ab8fe0,factory)
 v.reg(UC_ARM64_REG_X0,CONTROLLER);v.start(0x3dcec90,0x3dced54)
 assert v.read(MANAGER+0x18c)==1
 assert struct.unpack('<Q',v.u.mem_read(BUFFER,8))[0]==RECORD
 return dict(type=11,listOffset='0x170',countOffset='0x18c',count=v.read(MANAGER+0x18c),recordContext=hex(struct.unpack('<Q',v.u.mem_read(RECORD+0x10,8))[0]),originalListAppendExecuted=True)

node=next(n for n in ast.parse(source).body if isinstance(n,ast.FunctionDef)and n.name=='effect_fixture');fn=ast.get_source_segment(source,node)
fn=fn.replace('def effect_fixture(sourceRate,bonus,random,forced=None):','def target_fixture(configId,sourceRate,bonus,random,count=0,organ=False,exempt=False):\n forced=None')
fn=fn.replace('v.stub(0x4b2b040,lambda m:m.reg(UC_ARM64_REG_W0,0));','')
fn=fn.replace('v.reg(UC_ARM64_REG_X0,owner);v.reg(UC_ARM64_REG_X1,payload);result=v.start(0x2fe8b40)',"install_receiver(v,count);v.w(payload+0x188,configId);v.u.mem_write(0x212000,rows_by_id[configId]);\n if exempt:v.w(0x212410,v.read(0x212410)|(1<<11))\n insertion=organ_insert(v)if organ else None\n v.calls=[]\n v.reg(UC_ARM64_REG_X0,owner);v.reg(UC_ARM64_REG_X1,payload);result=v.start(0x2fe8b40)")
fn=fn.replace('sourceFlatRate=sourceRate,additionalFactor=bonus,randomReturnedU16=random,forcedCritical=forced','combineId=configId,sourceFlatRate=sourceRate,additionalFactor=bonus,randomReturnedU16=random,initialType11Count=count,organInsertion=organ,syntheticPacketExemption=exempt')
fn=fn.replace('additionalFactorReturned=result,externalCalls=v.calls','additionalFactorReturned=result,randomCalls=v.calls.count(\'0x4bfc430\'),insertion=insertion,finalType11Count=v.read(MANAGER+0x18c),externalCalls=v.calls')
ns.update(install_receiver=install_receiver,organ_insert=organ_insert,MANAGER=MANAGER)
exec(compile(fn,str(base)+':prepared-target-immunity-fixture','exec'),ns)
if __name__=='__main__':
 table=REF/'volume-0/d87f9dff4a929959.bin';raw=table.read_bytes();assert sha(raw)=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052'
 ids=[142000,166000,166100,166101,169000,169010,169012,169011,169020,169021,169030,169031,169040,169041,169042,169050,142100]
 rows=[];rows_by_id={}
 for cid in ids:
  matches=[i for i in range((len(raw)-152)//1048)if struct.unpack_from('<I',raw,152+i*1048)[0]==cid];assert len(matches)==1
  i=matches[0];o=152+i*1048;b=raw[o:o+1048];flags=struct.unpack_from('<I',b,0x410)[0];assert flags&(1<<11)==0
  rows.append(dict(combineId=cid,sourceRow=i,byteOffset=o,rowSha256=sha(b),exceptionWord410=flags,criticalImmunityExceptionBit11=False));rows_by_id[cid]=b
 ns['rows_by_id']=rows_by_id
 fixture=ns['target_fixture']
 fixtures=[fixture(*args)for args in [(142000,10000,8500,9999),(169000,2500,8500,2499),(166100,10000,8500,0,1),(169020,10000,8500,0,0,True),(169050,0,8500,0,0,True),(142000,10000,8500,9999,0,True,True)]]
 assert [(f['additionalFactorReturned'],f['randomCalls'],f['finalType11Count'])for f in fixtures]==[(8500,1,0),(8500,1,0),(0,0,1),(0,0,1),(0,0,1),(8500,1,1)]
 links={0x4969518:0x3dcf390,0x4bb7800:0x3dcec90,0x4aea038:0x2fae0e8,0x4add0b0:0x2e8ea10,0x4add0a0:0x2e8e8a4,0x4a77798:0x2642904,0x4a1eff0:0x24f3b1c,0x4add180:0x2e8f1b4,0x4b2b040:0x3597f44,0x4add100:0x2e8ecd4,0x4bedff0:0x4307844,0x4bedff8:0x43078a0,0x4bd6378:0x409d50c,0x4a1e350:0x2642498,0x49696a8:0x3dcde60,0x4bb7790:0x3dcdafc,0x4bb7978:0x3dd1fc8,0x48aea20:0x35a007c,0x4b2b700:0x359ff20,0x4b2ab70:0x3595004,0x4772640:0x2fd174c,0x4aebc98:0x2fd0c8c}
 assert all(rel[a]==b for a,b in links.items())
 ranges=[('Organ virtual80 trampoline',0x3dcf390,12),('Organ virtual80 immunity insertion prefix',0x3dcec90,0xc4),('controller immunity manager existing-handle producer',0x2fae0e8,0x98),('manager getter completion',0x2fae470,0x44),('immunity context adapter',0x2e8ea10,0x9c),('immunity entry insertion',0x2e8e8a4,0x158),('ordinary list append',0x2642904,0x210),('type11 insertion notification',0x2e8f1b4,0x174),('target controller filter adapter',0x3597f44,0x58),('critical immunity manager query',0x2e8ecd4,0x58),('source configuration exception lookup and bit consumer',0x4307844,0x7c),('table79 ordinary base or override lookup',0x409d50c,0xc0),('critical exits before RNG on target immunity',0x2fe9238,0x28),('normal manager constructor list initialization',0x2e8fbf8,0xd0),('list constructor count clear',0x2642498,0x18),('Monster primary receiver',0x359ff20,0x15c),('Organ primary receiver',0x3dcdafc,0x364),('normal target ValueProperty actor-type branch',0x2fcb7f8,0x18),('normal target property init dispatch',0x2fcb9a0,0xb4),('normal ValueProperty virtual120 thunk',0x2fd174c,12)]
 deps=[]
 for name in ['critical-hit.json','critical-packet-modes.json','critical-stats.json','basic-attack-hurt-context.json','angela-s1-amount.json']:
  p=ROOT/'public/reference/native-combat'/name;deps.append(dict(url='/reference/native-combat/'+name,sha256=sha(p.read_bytes())))
 proof=dict(schemaVersion=1,authority='Exact original Organ receiver/lifecycle, shared critical immunity and retained source row exceptions; composed original ARM64 host fixtures with explicit external allocation/context endpoints. No target calls.',nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),dependencies=deps,source=dict(tableId=79,installationJoin='angela-s1-amount.json nativeSourceInstallation:26C1CBC installs table79 intoDataMgr18 via409D458;409D50C returns32B DataRef with actual rowpointer. Lateroverride remains separate.',key=table.stem,sha256=sha(raw),stride=1048,bodyOffset=152,rows=rows),originalRelativeRelocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in ranges],fixtures=fixtures,contract=dict(organ='OrganControlerVT4969498 virtual80→3DCF390→4BB7800=3DCEC90 obtains its immunity manager through4AEA038=2FAE0E8 then unconditionally requests type11 insertion at3DCED2C..50 before later lifecycle work. This is separate from adjacent virtual78 body3DCEAF4.',insertion='4ADD0B0=2E8EA10 derives context then4ADD0A0=2E8E8A4 creates a generation-valid entry, writes context atentry10 and pushes onto manager10+11*20=170. Actual2642904 incrementslist1C, hencemanager18C.4ADD180 is notification, not a second count increment.',query='3597F44 resolves the same controller member28/view90 manager;4ADD100=2E8ECD4 checks packet exemption then returnsmanager18C!=0 for type11.2FE9254..5C returnsfalse before RNG when this predicate istrue.',exception='4307844 resolves DataMgr+18 row reference for suppliedHurt188 ID;43078A0 directly tests rawrow410 bit11. All17 selected source rows have that bitclear. Synthetic bitsetfixture proves the exception bypass without claiming selected source hasit.',normal='Normal manager constructor2E8FBA4 initializesall15lists;2642498 clearslist1C, includingtype11count18C. Zero is an initial default, not permanent immunity state.',receiver='MonsterControler210→359FF20 and OrganControler210→3DCDAFC reachcommon3595004. Monsterpreparationdoesnotrewritecriticalfieldsintheboundedbody; Organprotectionandearlierhooksremain separate. No generalclass/HPparity claim.',targetProperties='Admitted normalValuePropertyVT4772520:types1/2 skipHeroPropertybinding at2FCB7F8..80C, invokevirtual120 at2FCBA04..10→2FD174C→2FD0C8C. Commonzeroinitializers11/24 are retained incritical-stats dependency. OtherValuePropertyvariants needtheir own admission.'),fixtureExecution=dict(actual=['Original Organ virtual80 prefix through type11 insertion, with already installed valid manager','Original adapter, entry insertion, preallocated list append/reference copy and type11 notification','Original controller filter and wholeconfiguration exception consumer','Whole ordinary criticaleffect+A8 probability; nativeRNG endpoint callcounts recorded'],prepared=['Base lifecycle callback inert and profiler endpoints inactive','Controller class lookup/context identity resolver supplied; entry pool successfully returns one valid type11 record','Preallocatednative list capacity4 avoids allocator/growth; controller-handle assignment supplied','Exact source table79 lookup has no alternate/override row; optional selected hook states ascritical-hit proof','Synthetic exceptioncase alone sets bit11 on copiedrow; allauthoredrows unmodified'],scope='Organ fixture stops immediately afterinsertion; unrelated remaining virtual80 lifecycle and cleanup are not replayed.'),admissions=['A selected ordinary Organ controller executes its virtual80 source lifecycle with successful manager/entry creation; no source exception bit11 or later immunity removal.','Normal lane/jungle component integration must explicitly admit unchanged normal receiver/property/manager class and neutral type11 immunity state.','Existing source revision and source roster identities remain qualified; no active native minion, jungle or Organ component observed.'],limits=['No universal all-mode creator/factory-class selection, complete lifecycle sequencing or current native counters established.','Other Hurt-family variants inherit criticalA0/A8 in bounded source but their installation/class identities remain unbound; not substituted for the normal component admission.','No complete immunity removal/reset/reentrant-hook proof; manager initializationzero doesnotexclude authored later adds.','No full native HP/damage parity or native RNG algorithm/sequence claim.'])
 out=ROOT/'public/reference/native-combat/critical-target-immunity.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),rows=len(rows),fixtures=len(fixtures))))
