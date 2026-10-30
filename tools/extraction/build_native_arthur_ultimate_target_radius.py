"""HeroF0→selectedSphere2 effectiveRadius88, original host fixtures only."""
import json,struct
from elftools.elf.elffile import ELFFile
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
O=ROOT/'public/reference/native-combat'
with(REF/'recovered/libGameCore-valid.so').open('rb')as f:
 e=ELFFile(f);wanted={0x48af8f0,0x4b2a3e0,0x48f3240,0x4b50d00,0x4b505f8,0x49fd520};rel={a:c for a,b,c in struct.iter_unpack('<QQq',e.get_section_by_name('.rela.dyn').data())if a in wanted}
assert rel=={0x48af8f0:0x358af48,0x4b2a3e0:0x358ae9c,0x48f3240:0x3888cbc,0x4b50d00:0x3888c9c,0x4b505f8:0x3884edc,0x49fd520:0x3888a20}
def fixture(mode,index,r84,r88,valid=True,start=0x358ae9c):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);ranges=[(0x358ae9c,0xb8),(0x3888c9c,0x2c),(0x3884edc,0xf0)]
 pages={p for a,n in ranges for p in range(a&~4095,(a+n+4095)&~4095,4096)}|{0x4b2a000,0x4b50000,0x100000}
 for p in pages:u.mem_map(p,4096)
 u.mem_map(0x200000,0x10000);u.mem_map(0x300000,0x10000)
 for a,n in ranges:u.mem_write(a,data(a,n))
 Q=lambda a,x:u.mem_write(a,struct.pack('<Q',x));W=lambda a,x:u.mem_write(a,struct.pack('<I',x));C=0x200000;A=0x201000;E=0x202000;S=0x203000;VT=0x204000;P=0x205000;V=0x206000;I=0x207000
 Q(C+0x10,A);Q(A+0x2f0,E);W(E+0x60,mode);W(S+0xc,7);Q(S,VT);Q(VT+0xa8,0x3888cbc);W(S+0x84,r84);W(S+0x88,r88)
 if mode:
  Q(E+0x80,P);Q(P+0x10,V);W(P+0x50,int(index!=0));Q(P+0x30,I);u.mem_write(I+2,struct.pack('<H',index));H=V+index*24
 else:H=E+0x68
 Q(H,S);W(H+8,7 if valid else 8)
 Q(0x4b2a3e0,0x358ae9c);Q(0x4b50d00,0x3888c9c);Q(0x4b505f8,0x3884edc)
 for r,v in[(UC_ARM64_REG_X0,C),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(start,0x100000,count=1000);assert u.reg_read(UC_ARM64_REG_PC)==0x100000
 return dict(entityMode=mode,index=index,radius84=r84,effectiveRadius88=r88,shapeFlags30=0,shapeHandleValid=valid,controllerEntry=hex(start),nativeRadius=u.reg_read(UC_ARM64_REG_W0))
fixtures=[fixture(mode,index,r,r,start=entry)for mode,index in[(0,0),(1,0),(1,2)]for r in[400,500]for entry in[0x358ae9c,0x358af48]]+[fixture(1,0,400,777),fixture(0,0,400,400,False)]
assert [f['nativeRadius']for f in fixtures[-2:]]==[777,0]
config=json.loads((O/'actor-collision-config.json').read_bytes());co=REF/'recovered/arthur-solo/regen-full-inputs-1029-co';summary=json.loads((co/'summary.json').read_bytes());assert summary['stableUsedBytes']and summary['usedMappingsEqual'];recs={r['name']:r for r in summary['receipts']};captures=[]
for n in['controller-virtualF0','controller-virtualF0-code']:
 b=(co/(n+'.bin')).read_bytes();assert b==(co/(n+'-end.bin')).read_bytes()and sha(b)==recs[n]['sha256'];captures.append(dict(name=n,bytesHex=b.hex(),receipt=recs[n],endReceipt=recs[n+'-end']))
assert struct.unpack('<Q',bytes.fromhex(captures[0]['bytesHex']))[0]-int(summary['bias'],16)==0x358ae9c and bytes.fromhex(captures[1]['bytesHex'])==data(0x358ae9c,128)
proof=dict(schemaVersion=1,scope='SelectedordinaryHeroControllerF0 and clean installedSphere2 effectiveRadius88; chosenconfiguredsize equality is conditional',dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((O/(n+'.json')).read_bytes()))for n in['arthur-ultimate-targeting','actor-collision-config','shape-installation-policy']],relocations={hex(a):hex(b)for a,b in rel.items()},fixtures=fixtures,capture=dict(folder=str(co),summarySha256=sha((co/'summary.json').read_bytes()),stableUsedBytes=True,usedMappingsEqual=True,fullMapsEqual=summary['mapsEqual'],entries=captures),code=[dict(name=n,rva=hex(a),length=z,bytesHex=data(a,z).hex(),sha256=sha(data(a,z)))for n,a,z in[('SourceHeroController ctorvtable',0x35a3030,0x70),('WholecontrollerF0 effectivecollisionbound',0x358ae9c,0xb8),('Sphereconstructor vtable/raw500defaults',0x3888a20,0x98),('SphereA8 getter',0x3888c9c,0x2c),('Cleanshape updategate',0x3884edc,0xf0),('Sphereeffective88 update',0x388aa38,0x40)]],findings=['SourceHeroControllervtable48af800 F0→358af48→4b2a3e0→358ae9c; freshCO actualF0 directly358ae9c.', 'Getter usesController10 owner→ActorRoot2f0 Entity, direct68 orindexed80/currentindex handle, generationcheck, thenactualshapevirtualA8. Invalidcollisionhandle returns0.', 'SourceSphereconstructor3888a20 installs48f3198; A8→3888cbc→3888c9c, baseupdate3884edc withdirty0clear skipsupdate, thenldr effectiveRadius88.', 'SourceSphereupdate388aa38 copiesraw84 toeffective88. Constructor initiallysetsboth500; laterSCollisionComponent sizeX→84 bridge onlyyieldsconfigured400/400/500 after selectedinstallation/update and no laternumericratio/replacement.', 'CurrentconfiguredActorInfoSphereprofiles142/166/169 browserRadius400/400/500 are inputs, not currentinstallednative assignment. Preparedhelperrequires selectedordinarySphere2 and84==88==configured.', 'Counterfixture84=400/88=777 returns777; sourcegetter cannotunconditionallyequateconfiguredSizeX withcurrentradius.'],emulation=dict(targetCalls=0,engine='OriginalARM64offlineUnicorn',actual='Whole358ae9c incldirect/indexed/currentindex+realSphereA8/basecleanupdate; no functionreturn stubs. Sourcevtablethunk path executed independently.',prepared='Valid generationrefs, cleanselectedSphere2vtable, explicitraw/effective radius. No installation/dirtyupdate/provider callback invoked.'),limits=['CO observesonepausedArthur166 controller dispatch, not liveenemy142/169 shapes or a target-selection execution.','Game may select sourceconfiguredordinarySphere2policy; actualActorInfo→ordinaryinstaller equality remains unclosed in immutableinstallationproof.','DifferentcontrollerF0 overrides, nonSphere shapes, dirty/update/cell/ratio/replacement andinvalidhandles requiretheiractualradiusreturn; publicgenericrangehelper can acceptresolvedotheroutputs but preparedSpherehelper cannotclaimthem.'])
p=O/'arthur-ultimate-target-radius.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes());(ROOT/'src/native-arthur-ultimate-target-radius-profile.ts').write_text('export const NATIVE_ARTHUR_ULTIMATE_TARGET_RADIUS_SOURCE='+json.dumps(dict(url='/reference/native-combat/arthur-ultimate-target-radius.json',sha256=digest))+' as const;\n');print(digest,len(fixtures))
