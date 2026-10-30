"""Prepared full-cache primary point/ground and exact barycentric ARM64 fixtures."""
from pathlib import Path
import inspect,json,struct,hashlib,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');AC=REF/'recovered/arthur-solo/ground-height-1029-ac';AD=REF/'recovered/arthur-solo/target-clock-1029-ad'
ac=json.loads((AC/'summary.json').read_bytes());ad=json.loads((AD/'summary.json').read_bytes());assert ac['stableUsedBytes'] and ac['usedMappingsEqual'] and ad['stableUsedBytes'] and ad['usedMappingsEqual'];sel=ad['targetClockEvidence']['navSelection'];assert [sel[k]for k in ['entityE4','entityE7','entityFA','holder74','entity1e0','entity1e4','entity1e8']]==[0,0,1,0,129,0,0]
sys.path.insert(0,str(ROOT/'tools/extraction'));from native_navigation_stateless_oracle import create_oracle
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data,rel
run=create_oracle();c=inspect.getclosurevars(run).nonlocals;ic=inspect.getclosurevars(run.initial_query).nonlocals;u=c['u'];execute=c['execute'];B=c['BASE'];Q=c['putq'];W=c['putw'];q=c['q'];MR=c['MR'];M=q(MR);TRANS=q(M+0x228);VT=q(TRANS);INST=ic['INST'];NAV=B+0x191000;POINT=B+0x1e0200;HEIGHT=B+0x1e0300;META=B+0x1e0400;WORLDPOINT=B+0x1e0000
u.mem_write(TRANS,(AC/'primary-mesh-transform.bin').read_bytes());Q(TRANS,VT);Q(TRANS+0x78,WORLDPOINT);u.mem_write(WORLDPOINT,(AC/'primary-mesh-transform-world-point78.bin').read_bytes());Q(VT+0x90,0x389b244);Q(VT+0xa8,0x389b35c)
u.mem_write(NAV,(AD/'point-nav-holder.bin').read_bytes());Q(NAV+0x10,INST);W(NAV+0x18,2);Q(NAV+0x28,0);Q(NAV+0x40,0);W(INST+12,2)
entity=q(c['ENT']);eb=(AD/'host-entity-selection.bin').read_bytes();u.mem_write(entity,eb);W(c['ENT']+8,struct.unpack_from('<I',eb,12)[0])
verts=list(struct.iter_unpack('<iii',(REF/'recovered/native-navigation/solo-primary-nodes-1028-k-b-vertices.bin').read_bytes()));nodes=(REF/'recovered/native-navigation/solo-primary-nodes-1028-k-b-nodes.bin').read_bytes();special=[]
for j in range(len(nodes)//68):
 ids=struct.unpack_from('<3I',nodes,j*68);ys={verts[i][1]for i in ids}
 if ys!={0}:special.append((j,ids))
points=[[-16119,0,-15768],[-16119,37,-15768],[-16119,-37,-15768]]
for j in range(0,len(nodes)//68,79):
 ids=struct.unpack_from('<3I',nodes,j*68);tri=[verts[k]for k in ids];points.append([int(sum(v[d]for v in tri)/3)if d!=1 else 0 for d in range(3)])
for j,ids in special:
 tri=[verts[k]for k in ids]
 for weights in [(1,1,1),(2,1,1),(1,2,1),(1,1,2)]:points.append([int(sum(v[d]*w for v,w in zip(tri,weights))/sum(weights))if d!=1 else 0 for d in range(3)])
events=[]
def observer(uc,pc,size,_):
 if pc==0x35b3570:events.append({'entry':'35b3570','masks':[uc.reg_read(UC_ARM64_REG_W0+i)for i in range(2,6)]})
 if pc==0x389b35c:events.append({'entry':'389b35c','inputHeight':uc.reg_read(UC_ARM64_REG_W1)})
u.hook_add(UC_HOOK_CODE,observer);fixtures=[];seen=set()
for pt in points:
 if tuple(pt)in seen:continue
 seen.add(tuple(pt));node=run.point_query(pt,129,0)
 if node is None:continue
 events.clear();u.mem_write(POINT,struct.pack('<iiiBBxx',*pt,0,1));execute(0x237f228,[c['ENT'],POINT,0]);accepted=bool(u.reg_read(UC_ARM64_REG_W0)&1);predicateEvents=events.copy();events.clear();W(HEIGHT,999);u.mem_write(META,b'\x7f');execute(0x2385180,[POINT,HEIGHT,META,129,0]);ok=bool(u.reg_read(UC_ARM64_REG_W0)&1);height=struct.unpack('<i',u.mem_read(HEIGHT,4))[0];ids=struct.unpack_from('<3I',nodes,node*68)
 fixtures.append({'positionRaw':pt,'frame':0,'includeMask':129,'excludedFrameMask':0,'secondaryMask':0,'excludeNodeMask':0,'worldHeightY':0,'nodeIndex':node,'triangle':[list(verts[j])for j in ids],'predicateAccepted':accepted,'callbackAccepted':ok,'outputHeightRaw':height,'outputMetadataByte':bytes(u.mem_read(META,1))[0],'candidateUnchanged':list(struct.unpack('<iii',u.mem_read(POINT,12))),'predicateCalls':predicateEvents,'heightCalls':events.copy()})
assert fixtures and all(f['predicateAccepted']and f['callbackAccepted']for f in fixtures)
def leaf(tri,p):
 uc=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for page in [0x2388000,0x4346000,0x4334000,0x4bf0000,0x100000]:uc.mem_map(page,4096)
 uc.mem_map(0x200000,0x10000);uc.mem_map(0x300000,0x10000)
 for r,n in [(0x2388848,0x18c),(0x4346ccc,0x74),(0x4334ac0,0x5c)]:uc.mem_write(r,data(r,n))
 def putq(a,v):uc.mem_write(a,struct.pack('<Q',v))
 putq(0x4bf0af8,0x4346ccc);putq(0x4bf02b8,0x4334ac0);putq(0x200000,0x201000);putq(0x201010,0x202000);uc.mem_write(0x202000,b''.join(struct.pack('<iii',*v)for v in tri));uc.mem_write(0x203000,struct.pack('<III',0,1,2));putq(0x204000,0x203000);uc.mem_write(0x205000,struct.pack('<iii',*p));uc.reg_write(UC_ARM64_REG_X0,0x200000);uc.reg_write(UC_ARM64_REG_X1,0x205000);uc.reg_write(UC_ARM64_REG_X2,0x204000);uc.reg_write(UC_ARM64_REG_SP,0x30fff0);uc.reg_write(UC_ARM64_REG_LR,0x100000);uc.emu_start(0x2388848,0x100000,count=1000);v=uc.reg_read(UC_ARM64_REG_W0);return v-(1<<32)if v>>31 else v
rawCases=[(f['triangle'],f['positionRaw'])for f in fixtures if len({v[1]for v in f['triangle']})>1]
for j,ids in special:
 tri=[list(verts[k])for k in ids]
 for weights in [(1,1,1),(2,1,1),(1,2,1),(1,1,2)]:rawCases.append((tri,[int(sum(v[d]*w for v,w in zip(tri,weights))/sum(weights))if d!=1 else 0 for d in range(3)]))
for tri in [[[0,0,0],[1000,50,0],[0,0,1000]],[[0,0,0],[0,0,1000],[1000,50,0]],[[0,-50,0],[1000,0,0],[0,-50,1000]],[[0,0,0],[1000,50,0],[2000,50,0]],[[0,-50,0],[1000,-50,0],[2000,0,0]]]:
 for p in [[333,0,333],[0,0,0],[1000,0,0],[1500,0,-500]]:rawCases.append((tri,p))
bary=[{'triangle':tri,'point':p,'nativeHeightRaw':leaf(tri,p)}for tri,p in rawCases]
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);ranges=[('Pre-target predicate wrapper',0x237f228,0x100),('Entity navigation selector',0x35bbe20,0x94),('Positive primary point predicate',0x35b3570,0x23c),('Prepared ground callback',0x2385180,0x194),('Barycentric weights and height',0x2388848,0x18c),('Degenerate rounded division',0x4334ac0,0x5c),('Triangle vertices',0x4346ccc,0x74)]
proof={'schemaVersion':1,'scope':'Broader PREPARED chosen frozen key0 cache point acceptance and ground output. Full retained grid is an explicit browser input policy, not fresh all-cell native equality.','inputPolicy':{'meshModule':'src/native-flat-navigation-mesh-profile.ts','meshModuleSha256':hashlib.sha256((ROOT/'src/native-flat-navigation-mesh-profile.ts').read_bytes()).hexdigest(),'selectedMapKey':0,'frame':0,'includeMask':129,'excludedFrameMask':0,'secondaryMask':0,'excludeNodeMask':0,'worldHeightY':0,'primaryEnabled':True,'primaryMaskOverride':True,'transform':'Prepared identity primary frame; installed actual A8/90 cached worldY0 receiver.','limits':'Only a positive primary point query is admitted; null primary/other-map projection and fallback stay unsupported.'},'currentSelectionCapture':str(AD/'summary.json'),'currentSelectionCaptureSha256':hashlib.sha256((AD/'summary.json').read_bytes()).hexdigest(),'currentNavSelection':sel,'currentHeightCapture':str(AC/'summary.json'),'currentHeightCaptureSha256':hashlib.sha256((AC/'summary.json').read_bytes()).hexdigest(),'emulation':{'engine':'Unicorn ARM64 host only','targetInvocations':0,'actual':['Whole237f228 default selector and35b3570 positive key0 branch','Whole2385180/35b3e24 positive primary ground branch','Whole3df4c64 retained source point-grid/triangle lookup','Whole2388848 integer barycentric including nonflatY0/50 and degenerate synthetic fixtures','Installed389b35c/389b244/389aa94 with resolved cached worldY0'],'adapters':['Original oracle relocates the chosen full retained mesh/grid and metadata holder into synthetic memory. Geometry and height outputs are not stubbed.','Disabled alternate navigation handles are null in the host adapter; actual selector E4/E7 are0 and holder74=0, so the default10 result is unchanged.','Profiling is disabled and scratch allocation/refcounts are storage models.'],'fixtures':fixtures,'barycentricFixtures':bary},'findings':['Current Entity129/0/0 with E4=E7=0,FA=1,holder74=0 selects the same default10 NavMeshInstance as ground lookup.','35b3570 accepts only after frame exclusion, enabled/material policy, bounds and positive masked triangle query. Accepted requested XYZ is unchanged; no projection is performed by this predicate.','Barycentric weights are rounded native signed64 fractions scaled1024, each clamped0..1024; remaining weight is clamped nonnegative. The weighted sum uses logical shift10 then native signed32 result.','Degenerate denominator uses rounded signed32 average of the three wrapped heights. Ground outputs height/material separately; candidateXYZ is unchanged.'],'remaining':['Prepared full retained candidate order is explicit input policy; fresh native equality was only established for cell340.','Null-primary point queries, false pre-target predicates, other-map fallback and237fe1c projection remain unsupported.','Source post-navigation/commit/Leave caller constraints and callback timing remain separate.'],'code':[{'label':label,'rva':hex(r),'length':n,'sha256':hashlib.sha256(data(r,n)).hexdigest(),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(data(r,n),r)]}for label,r,n in ranges],'sourceSlots':{hex(k):hex(rel[k])for k in [0x4b2cc80,0x4b2cc90,0x4b2c658,0x4b5b2f0,0x4b5b320,0x4bf02b8]},'uiGestures':0,'targetWrites':0}
proof['nonflatMaskFinding']={'rows':[{'nodeIndex':j,'flags':struct.unpack_from('<I',nodes,j*68+32)[0],'vertexHeights':[verts[k][1]for k in ids]}for j,ids in special],'currentIncludeMask':129,'conclusion':'All12 nonzero-height nodes carryflags32 and areexcluded bycurrentinclude129. Their original integerheight computation is verified directly as barycentric fixtures, not invented as accepted ground points.'}
p=ROOT/'public/reference/native-combat/arthur-prepared-ground.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(hashlib.sha256(p.read_bytes()).hexdigest(),len(fixtures),len(bary));print(sorted({f['outputHeightRaw']for f in fixtures}))
