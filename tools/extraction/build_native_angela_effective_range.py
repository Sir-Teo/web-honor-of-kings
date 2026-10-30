#!/usr/bin/env python3
"""Replay passive source evidence and isolated arithmetic; never invokes target code."""
from pathlib import Path
import hashlib,json,struct
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from elftools.elf.elffile import ELFFile
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');cp=ref/'recovered/angela-passive-mark';sha=lambda b:hashlib.sha256(b).hexdigest();caps={};code=[]
exclude={'root-manager','installed-table-global','installed-table-object','installed-table-outer','param-getter-0','param-getter-8'}
data={'actual-root-manager','actual-root-pointer','default-row-global','default-row-pointer','default-row','first-row-pointer','first-row','global-map-header','global-map-vtable','global-table-resident','manager-header','param-descriptor-cell','param-vtable','root-global','root-pointer'}
def elfread(path,a,n):
 with path.open('rb')as f:
  e=ELFFile(f)
  for s in e.iter_segments():
   if s['p_type']=='PT_LOAD'and s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']:
    f.seek(s['p_offset']+a-s['p_vaddr']);return f.read(n)
 raise ValueError(hex(a))
for p in sorted(cp.glob('s1-effective-*.bin')):
 name=p.stem.removeprefix('s1-effective-')
 if name in exclude:continue
 b=p.read_bytes();r=json.loads(p.with_suffix('.bin.json').read_text());assert r['pid']==3236 and sha(b)==r['sha256']and len(b)==r['length'];caps[p.stem]={'receipt':r,'bytesHex':b.hex()}
 if name in data or name.startswith('slot-4')or name.startswith('managed-slot-'):continue
 managed=name.startswith('managed-');a=int(r['address'],16)-(0x714e820000 if managed else 0x72faec6000);image=ref/('recovered/libil2cpp-valid.so'if managed else'recovered/gamecore-live-executable/libGameCore-live-code.so');assert elfread(image,a,len(b))==b,(name,hex(a));rows=[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN).disasm(b,a)];code.append({'capture':p.stem,'module':'libil2cpp'if managed else'libGameCore','instructions':rows})
def cb(n):return bytes.fromhex(caps['s1-effective-'+n]['bytesHex'])
slots={'4b250a8':0x351fc80,'4b30338':0x4d07cf8,'4aa8318':0x29b79f0,'4bdadb0':0x40d46cc,'4a93c60':0x2817eb8}
for s,a in slots.items():assert (struct.unpack('<Q',cb('slot-'+s))[0]&0xffffffffffffff)-0x72faec6000==a
managedslots={'ea24898':0x6ba7db0,'ea24950':0x6ba8ca4,'ea0c1d8':0x679dd08,'ea0c1e8':0x679e770,'ea0c198':0x679c714,'ea0c148':0x679b628,'ec5fee8':0xc329cb4,'ec5fef0':0xc329cc4,'ec5ff00':0xc329ce4}
for s,a in managedslots.items():assert (struct.unpack('<Q',cb('managed-slot-'+s))[0]&0xffffffffffffff)-0x714e820000==a
source=ref/'volume-0/d35a73e1a13e5716.bin';raw=source.read_bytes();assert raw==cb('global-table-resident')and len(raw)==20864;records=[]
for off in[8672,8688]:
 key,val=struct.unpack_from('<II',raw,off);records.append({'id':key,'value':val,'offset':off,'row':(off-152)//8,'rawHex':raw[off:off+8].hex()})
assert [(r['id'],r['value'])for r in records]==[(1119,12000),(1121,240)];assert struct.unpack_from('<II',cb('first-row'),0x24)==(12000,240)
targetpath=root/'public/reference/native-combat/angela-s1-targeting.json';target=json.loads(targetpath.read_text());row=bytes.fromhex(target['source']['table']['selectedBytesHex']);fields={n:{'offset':o,'value':row[o]if size==1 else struct.unpack_from('<i',row,o)[0]}for n,o,size in[('bRangeAppointType',216,1),('iGuideDistance',240,4),('iMaxAttackDistance',244,4),('bSkillTargetRule',289,1),('dwPosSkillIndicatorProtectTime',680,4),('bBBeyondVisualDistanceIndicator',705,1),('firstRangeAppointParam',220,4)]};assert [fields[n]['value']for n in fields]==[2,11000,11000,30,0,0,0]
# Run only arithmetic slices with synthetic host memory; no process execution.
fixtures=[]
for ext,ratio,time,speed in[(0,12000,240,None),(0,12000,240,0),(0,12000,240,3600),(0,12000,240,9170),(0,12000,240,9171),(0,12000,240,20000),(0,0,240,3600),(1000,12000,240,3600),(0,12000,240,2147483647)]:
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x3687000,0x1000);u.mem_map(0x1000000,0x3000);u.mem_write(0x3687c20,cb('threshold-math'));u.mem_write(0x1000024,struct.pack('<II',ratio,time));u.mem_write(0x1001010,struct.pack('<Q',0x1002000));u.mem_write(0x1000030,struct.pack('<Q',0x1000000));u.reg_write(UC_ARM64_REG_X9,0x1000030);u.reg_write(UC_ARM64_REG_X8,10000);u.reg_write(UC_ARM64_REG_X10,0x346dc5d63886594b);u.reg_write(UC_ARM64_REG_X21,11000+ext);u.reg_write(UC_ARM64_REG_X19,0x1001000);u.emu_start(0x3687c68,0x3687c90);first=u.reg_read(UC_ARM64_REG_X19)
 if speed is not None:
  u.reg_write(UC_ARM64_REG_X8,0x1000030);u.reg_write(UC_ARM64_REG_X0,speed);u.reg_write(UC_ARM64_REG_X9,0x10624dd3);u.emu_start(0x3687cd4,0x3687cf0)
 fixtures.append({'slotExtensionRaw':ext,'ratio':ratio,'time':time,'cachedMovementSpeedRaw':speed,'ratioThreshold':first,'nativeThreshold':u.reg_read(UC_ARM64_REG_X19)})
ui=[];u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
for a,n in[(0xc329000,0x2000),(0xc34f000,0x1000),(0x6793000,0x1000),(0x2000000,0x2000)]:u.mem_map(a,n)
u.mem_write(0xc329cb4,cb('managed-vector-operators'));u.mem_write(0xc34fe88,cb('managed-vector-magnitude'));u.mem_write(0x6793d20,cb('managed-guide-distance-compare'));u.reg_write(UC_ARM64_REG_SP,0x2001000)
def sf(i,v):u.reg_write(UC_ARM64_REG_S0+i,struct.unpack('<I',struct.pack('<f',v))[0])
def gf(i):return struct.unpack('<f',struct.pack('<I',u.reg_read(UC_ARM64_REG_S0+i)))[0]
for point,reference in[([30,5,-10],[10,1.2,-10]),([35,3,12],[10,1.2,-10]),([-27,1.5,17],[10,1.2,-10])]:
 u.reg_write(UC_ARM64_REG_LR,0x9000000)
 for i,v in enumerate(point+reference):sf(i,v)
 u.emu_start(0xc329cc4,0x9000000);d=[gf(i)for i in range(3)];d[1]=0;sf(8,d[2]);sf(9,0);sf(10,d[0]);u.emu_start(0xc34fe88,0xc34feb0);u.emu_start(0x6793d20,0x6793d34);dist=gf(1);u.reg_write(UC_ARM64_REG_X21,11000);u.emu_start(0x6793d40,0x6793d50);scale=gf(3)
 for i,v in enumerate(d):sf(i,v)
 sf(3,scale);u.reg_write(UC_ARM64_REG_LR,0x9000000);u.emu_start(0xc329cb4,0x9000000)
 for i,v in enumerate(reference):sf(i+3,v)
 u.emu_start(0xc329ce4,0xc329cf0);ui.append({'point':point,'reference':reference,'guideExtensionRaw':0,'distanceRaw':dist,'scale':scale,'nativeCandidate':[gf(i)for i in range(3)]})
out={'schema':1,'authority':'Retained passive procfs receipts, complete resident global table equality, exact source skill row and isolated ARM64 arithmetic; no active cast or native calls.','dependencies':{str(targetpath.relative_to(root)):sha(targetpath.read_bytes())},'globalTable':{'id':91,'key':source.stem,'sha256':sha(raw),'length':len(raw),'header':152,'stride':8,'residentEqualsSource':True,'records':records},'skillFields':fields,'conclusion':{'ordinaryBaselineCommitThresholdRaw':13200,'ordinaryBaselineGuideRaw':11000,'effectiveCommitArithmeticClosed':True,'outsideGuideRefreshBranchClosed':True,'universalInputClampClosed':False,'activeS1ContextObserved':False,'searchConsumerClosed':False},'commit':{'class':'Root3b8 manager first installed reference is SGCore::BattleLogicUnit, descriptor7373ca5310. virtual18→2b03664 returns registered class descriptor. Empty manager/default null reference is not a safe defaults branch.','parameters':'2b038ac initializer calls351fc80 with1119 and1121, stores unit24/28. Getter uses native globaltable4d07cf8, lookup295558c, record+4. Native header tableID91; managed53ef63c also loads91. Installed cached values12000/240 match whole resident source table.','range':'36878bc raw selected rowf4 plus matching SkillComponent5c8 per-slot extension with ADDW. Clear2817eb8 writes mapcount0; add368b25c increments or inserts. Fresh clear does not exclude later writers.','formula':'3687bf8: R=int32(11000+slotExtension). A=truncSigned64(R*(unit24==0?10000:unit24)/10000). Without valid owner140 movement handle returnA. Otherwise B=R+floor(uint32(unit28*cachedMovementSpeed)/1000); returnmax(A,B).','movement':'ActorRoot140 PlayerMovement; cache+c4 storesROR19 effective speed at26a235c..2380.40d46cc reads andROR13 decodes it. Use caller-supplied effective cache, not source base-speed by assumption.','consumer':'Retained targeting proof binds ordinary hero slot1 kind2/config2 targetRule30 route2fab5a0..5dc to this threshold and inclusive X/Z request acceptance at2fab6f8..700. Acceptance does not clamp requested position.'},'guideRefresh':{'getter':'6ba7db0 GetSkillAttackGuideRange: valid ReadySkill override118 else base128 via6ba8ca4; readReadySkill120 plus SlotLinker138 managed AtkRangeExt.6b9ccc0 copies raw skill row atthis30, hence120=30+rawiGuideDistancef0. Managed extension is a distinct caller input from logic5c8 map.','branch':'6793b4c UpdatePrefabScalerGuide source appointType2: reference679b628, horizontal difference fromuseSkillPositioncc, f32 magnitude*1000. If distanceRaw>0.1 and>guideRaw,6793d40..d4c scales horizontal delta byguideRaw/distanceRaw, addsreference andcalls679dd08 SetSkillUsePosition.','persistence':'TargetRule30 excludes special31/42/46. RawprotectTime680=0 routes679e2a0→679e770. RawbeyondVisual705=false means679ad18 returns candidate unchanged. It storescc/d0/d4. Minimumparam220=0 skips679c714 offset adjustment.6792bf8 GetUseSkillPosition returnscc/d0/d4 forrule30.','insideLimit':'6793db0..dcc can also expand points near old-guide boundary whennewGuide>oldGuide anddistanceRaw+200>oldGuide. Outside helper makes no claim about inside identity.','activationLimit':'This is a guide-refresh consumer. Its invocation for every cursor or commit route, reference actor selection, UI-world→native-command conversion, actual installed skill override/extension, and active S1 request are not observed or universally joined. Do not feed commit13200 into guide11000 automatically.'},'isolatedCommitFixtures':fixtures,'isolatedOutsideGuideFixtures':ui,'sourceCode':code,'captures':caps}
p=root/'public/reference/native-combat/angela-s1-effective-range.json';p.write_text(json.dumps(out,indent=2)+'\n');h=sha(p.read_bytes());profile={'skillId':14210,'configuredMaxAttackRangeRaw':11000,'configuredGuideDistanceRaw':11000,'commitRatio':12000,'movementAllowanceTime':240,'ordinaryRequestKind':2,'guideAppointType':2,'guideTargetRule':30,'guideProtectTime':0,'guideBeyondVisual':False,'guideMinimumOffsetRaw':0,'universalInputClampClosed':False,'proofSha256':h,'proofUrl':'/reference/native-combat/angela-s1-effective-range.json'};(root/'src/native-angela-effective-range-profile.ts').write_text('// Generated; commit and conditional guide-refresh scopes are distinct.\nexport const NATIVE_ANGELA_EFFECTIVE_RANGE = '+json.dumps(profile,separators=(',',':'))+' as const;\n');print(h)
