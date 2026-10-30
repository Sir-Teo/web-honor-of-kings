#!/usr/bin/env python3
"""Ordinary basic A1B1 child clock rate; no parent-ratio inheritance assumption."""
from pathlib import Path
import sys,json,hashlib,struct
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];R=Path('/Users/teodev/Developer/hok-reference/recovered');sys.path.insert(0,str(R));from angela_death_static import read,e
sha=lambda b:hashlib.sha256(b).hexdigest();cs=Cs(CS_ARCH_ARM64,CS_MODE_ARM)
rel={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()}
links={0x4ae8a50:0x2f90864,0x476db20:0x2f85d74,0x4ae8420:0x2f85c18,0x476db68:0x2f85694,0x4ae83c8:0x2f854c4,0x4ad0540:0x2d28908,0x4ad0460:0x2d27844}
for a,v in links.items():assert rel[a]==v
schemaPath=R.parent/'android-runtime/age-native-schemas/schemas.json';schema=json.loads(schemaPath.read_bytes());schema=next(c for c in schema['classes']if c['eventClass']=='AGE::SpawnBulletTick');props=[p for p in schema['properties']if p['propertyIndex']in[22,23,24,25]];assert[(p['name'],p['nativeFieldOffset'])for p in props]==[('bAgeImmeExcute',0x165),('bAttackSpdAffectPlaySpeed',0x166),('playSpeedScaleRatio',0x12c),('SetPlaySpeedType',0x130)]
cycle=json.loads((ROOT/'public/reference/native-combat/basic-attack-cycle.json').read_bytes());selected=[]
for s in cycle['steps']:
 if s['heroId']not in[142,169]:continue
 sp=s['releaseOrHitWindows'][0];assert sp['eventClass']=='AGE::SpawnBulletTick'and sp['startMs']==200
 assert all(p['name']not in sp['properties']for p in props)
 selected.append(dict(rootSkillId=s['skillId'],programKey=s['programKey'],spawn=sp,conditionalChildFamily='ordinaryA1B1',strengthenedAndSpecialExcluded=True))
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
def put(a,b):
 for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
  if p not in pages:u.mem_map(p,4096);pages.add(p)
 u.mem_write(a,b)
for a,l in[(0x36a2770,8),(0x36a2794,8),(0x2a60c7c,0x44),(0x2f85c64,0x4c),(0x2f85cf0,0x34),(0x2d28970,0x1c)]:put(a,read(a,l))
for a in [0x600000,0x610000,0x620000]:put(a,bytes(4096))
# Exact native constructor writes, preserving poison around the selected fields.
put(0x600000,b'\xa5'*4096);u.reg_write(UC_ARM64_REG_X8,0x600124);u.reg_write(UC_ARM64_REG_Q2,0);u.emu_start(0x36a2770,0x36a2778,count=5);u.reg_write(UC_ARM64_REG_X9,0x60015c);u.emu_start(0x36a2794,0x36a279c,count=5)
defaults={'bAttackSpdAffectPlaySpeed':u.mem_read(0x600166,1)[0],'playSpeedScaleRatio':struct.unpack('<i',u.mem_read(0x60012c,4))[0],'SetPlaySpeedType':struct.unpack('<i',u.mem_read(0x600130,4))[0],'bAgeImmeExcute':u.mem_read(0x600165,1)[0]};assert defaults==dict(bAttackSpdAffectPlaySpeed=0,playSpeedScaleRatio=0,SetPlaySpeedType=0,bAgeImmeExcute=0)
# False flag jumps past playSpeedScaleRatio; execute exact false path and request store.
u.reg_write(UC_ARM64_REG_X3,0x600166);u.reg_write(UC_ARM64_REG_SP,0x620000);put(0x620030,struct.pack('<Q',0x610000));u.emu_start(0x2a60c7c,0x2a60cc0,count=20);assert struct.unpack('<i',u.mem_read(0x610038,4))[0]==0
fixtures=[]
for factor in [0,-1,-2147483648]:
 u.reg_write(UC_ARM64_REG_W22,factor&0xffffffff);u.emu_start(0x2f85c64,0x2f85cb0,count=30);actual=u.reg_read(UC_ARM64_REG_W22);assert actual==0;fixtures.append(dict(kind='factorDoesNotReadProperty18',factor=factor,result=actual))
for factorContribution,aux in [(0,0),(0,500),(0,-500)]:
 u.reg_write(UC_ARM64_REG_W22,factorContribution);u.reg_write(UC_ARM64_REG_W0,aux&0xffffffff);u.reg_write(UC_ARM64_REG_X19,0x600000);put(0x600028,struct.pack('<Q',0x610000));put(0x6000ac,struct.pack('<i',0));u.emu_start(0x2f85cf0,0x2f85d24,count=2)
 # Stop before branch destination for nonzero; whether setter/duration branch follows is separately source-retained.
 fixtures.append(dict(kind='auxiliaryContributionBranch',auxiliary150Return=aux,sumZero=aux==0,finalPC=hex(u.reg_read(UC_ARM64_REG_PC))))
# Original alias stores this+38+d8/e0 target actual110/118, independent of old ratio.
put(0x600110,struct.pack('<2q',14300,10000));put(0x610000,struct.pack('<Q',0x620000));put(0x620000,struct.pack('<2q',1,1));u.reg_write(UC_ARM64_REG_X9,0x620000);u.reg_write(UC_ARM64_REG_X20,0x600038);u.emu_start(0x2d28970,0x2d2898c,count=20);actual=struct.unpack('<2q',u.mem_read(0x600110,16));assert actual==(1,1);fixtures.append(dict(kind='resetAliasStores',oldPair=[14300,10000],preparedGlobalPair=[1,1],installedPair=list(actual),qualification='Prepared original source stores, not proof initialized global value.'))
def code(n,a,l):
 b=read(a,l);return dict(name=n,rva=hex(a),length=l,sha256=sha(b),instructions=[dict(rva=hex(i.address),operation=i.mnemonic+' '+i.op_str)for i in cs.disasm(b,a)])
regions=[('isolated explicit zero selector caller',0x2db6300,0x64),('selector initializer copies incomingw1',0x2f90864,0x194),('template selected defaults',0x36a2758,0x54),('false attack-speed flag and type producer',0x2a60c54,0xa0),('request installation before virtualF0',0x3d827cc,0x60),('BulletContext exact virtualF0',0x2f854c4,0x1d0),('child virtuala8 rate consumer',0x2f85c18,0x168),('Action constructor calls reset',0x2d253bc,0x10),('Action reset ratio alias',0x2d28908,0x84),('ActionManager fresh setup',0x3503620,0x4c),('common start rate before gated initial update',0x2d2a31c,0x88)]
helper=ROOT/'src/native-basic-projectile-action-rate.ts';proof=dict(schemaVersion=1,authority='Pinned ordinary basic SpawnBullet records, own registered template defaults, actual child rate dispatch and original native arithmetic/store fixtures. No target execution or observed projectile.',sourceIdentity=dict(gameCoreSha256=sha((R/'gamecore-live-executable/libGameCore-live-code.so').read_bytes())),schema=dict(path=str(schemaPath),sha256=sha(schemaPath.read_bytes()),properties=props),selectedRoots=selected,defaults=defaults,pointerFixups={hex(k):hex(v)for k,v in links.items()},code=[code(*r)for r in regions],fixtures=fixtures,contract=dict(source='All five ranged roots omit selected rate/immediate fields. Defaultfalse flag166 makes enter pass request38=0 without consulting scale12c. DefaultSetPlaySpeedType130=0 suppliesrequest3c. Dispatcher installs64/AC before childvirtualF0.',child='BulletContextvirtuala8→2f85d74→4ae8420=2f85c18. Factor64<1 setsproperty18contribution0 without invokinggetter. It queries independently filteredauxiliary150 withw1=0,w2=executionContextc8,w3=1. Sum0 returns without settingratio orrescalingduration; nonzerosum/type0 rescalesduration, typeNonzero callsratiosetter.',reset='Constructorcallsreset2d28908;resetreads global49b0028, then x20=this+38 alias stores toinstalled110/118 at2d28970..88. Saved50/58 usesseparateglobal49b0010. Literal102ba50 onlyinitializes0/1before reset and mustnotbe substituted for installedrate.',inheritance='Selectedfalse spawnflag doesnotcopy parentAction110/118. Parentexecutioncontextcopy isnotActionclockratioinheritance. Underfreshunitreset/nochildauxiliary/nootherwriter, childclockrate stays1/1 independently ofrootspeed.',timing='Rootrelease200 usesrootActionratio;freshchild normalUpdate usesitsownActionratio. Initializationimmediateflag/contextd72 andfixedmanagerpassremainseparate dependencies. Subsequentdurationadjustment2f85944 callsdurationmethod2d27844, notActionUpdate.'),admission=dict(ownTemplateFalseFactorAndZeroType=True,property18Skipped=True,noParentRatioCopiedInSelectedRatePath=True,conditionalZeroAuxKeepsResetRate=True,initializedUnitResetPair=False,currentChildAuxiliary150Return=False,opcode60ToZeroSelectorCaller=False,currentNativeProjectileOrActualClock=False,wholeAttackCadence=False),emulation=dict(calleeStubs=0,targetCalls=0,isolatedOriginalConstructorAndConsumerInstructions=True),helper=dict(path=str(helper.relative_to(ROOT)),sha256=sha(helper.read_bytes())),dependencies={},limits=['Only actual ordinary A1B1 selection; strengthened/special/reflected/replaced/reused actions and context overrides excluded.','Zero child auxiliary150 must be admitted separately; its query flags differ from the parentroot stage.','Runtime globalresetpair and absence oflaterwriters require explicit admission.','No direct target function call, damage/collision observation, actual callbackordering or world-time impact measurement.'])
capture=R/'current-tutorial/child-action-base-rate-1028-a';snapshot=json.loads((capture/'snapshot.json').read_bytes());assert snapshot['allUsedAnchorsStable'] and snapshot['sourcePairs']['installed-reset']['rawInt64Pair']==[1,1]
for entry in snapshot['reads']:
 blob=(capture/(entry['name']+'.bin')).read_bytes();assert sha(blob)==entry['sha256'] and len(blob)==entry['bytes']
 if entry['name'].startswith(('action-reset-code','bullet-rate-code')):assert blob==read(int(entry['address'],16)-0x72faec6000,len(blob))
for name in ['literal-pair','installed-reset-alias','installed-reset-pointer','installed-reset-pair','saved-reset-alias','saved-reset-pointer','saved-reset-pair']:
 assert (capture/(name+'.bin')).read_bytes()==(capture/(name+'-end.bin')).read_bytes()
for name,pair in [('installed-reset',[1,1]),('saved-reset',[0,1])]:
 a=struct.unpack('<Q',(capture/(name+'-alias.bin')).read_bytes())[0];b=struct.unpack('<Q',(capture/(name+'-pointer.bin')).read_bytes())[0];entries={x['name']:x for x in snapshot['reads']};assert a==int(entries[name+'-pointer']['address'],16) and b==int(entries[name+'-pair']['address'],16);assert struct.unpack('<2q',(capture/(name+'-pair.bin')).read_bytes())==tuple(pair)
proof['resetGlobalObservation']={'snapshotPath':str(capture/'snapshot.json'),'snapshotSha256':sha((capture/'snapshot.json').read_bytes()),'sourcePairs':snapshot['sourcePairs'],'allUsedAnchorsStable':True,'reads':snapshot['reads'],'limits':snapshot['limits']}
proof['admission']['initializedUnitResetPair']=True
for name in ['basic-attack-cycle','basic-attack-action-speed','child-action-startup','child-action-schedule','angela-s1-spawn-context']:
 p=ROOT/f'public/reference/native-combat/{name}.json';proof['dependencies'][name]=dict(url=f'/reference/native-combat/{name}.json',sha256=sha(p.read_bytes()))
out=ROOT/'public/reference/native-combat/basic-projectile-action-rate.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());(ROOT/'src/native-basic-projectile-action-rate-profile.ts').write_text('// Generated by build_native_basic_projectile_action_rate.py\nexport const NATIVE_BASIC_PROJECTILE_ACTION_RATE_SOURCE = '+json.dumps(dict(url='/reference/native-combat/basic-projectile-action-rate.json',sha256=digest),indent=2)+' as const;\n');print(digest)
