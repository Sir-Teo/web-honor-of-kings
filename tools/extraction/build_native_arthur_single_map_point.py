"""Original35b3570 and237f228, explicit prepared single-key0 registry."""
from pathlib import Path
import inspect,sys,struct,json,hashlib
sys.path.insert(0,str(Path(__file__).resolve().parent));from native_navigation_stateless_oracle import create_oracle
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform');from core_code import data
from capstone import *
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];run=create_oracle();c=inspect.getclosurevars(run).nonlocals;ic=inspect.getclosurevars(run.initial_query).nonlocals;u=c['u'];B=c['BASE'];W=c['putw'];Q=c['putq'];q=c['q'];execute=c['execute'];INST=ic['INST'];M=q(c['MR']);NAV=B+0x191000;P=B+0x701000;sha=lambda b:hashlib.sha256(b).hexdigest()
W(INST+0x2c,1)
# Source237f228 selector: explicit prepared default10 only, disabled E4/E7/holder74.
W(INST+12,2);Q(NAV+0x10,INST);W(NAV+0x18,2);W(NAV+0x74,0);entity=q(c['ENT']);u.mem_write(entity+0xe4,b'\0');u.mem_write(entity+0xe7,b'\0');u.mem_write(entity+0xfa,b'\1');W(entity+0x1e0,129);W(entity+0x1e4,0);W(entity+0x1e8,0)
points=[[-16119,0,-15768],[-16119,37,-15768],[-10000,0,-17000],[-25000,0,-17000],[-17000,0,-25000],[-17000,0,-10000],[-10000,0,-10000],[0,0,0],[-59859,0,0],[59159,0,0],[-59858,0,-59858],[59158,0,59158],[100000,0,100000]]
for j in range(0,1323,79):
 ids=struct.unpack('<3I',u.mem_read(c['N']+j*68,12));verts=[struct.unpack('<3i',u.mem_read(q(M+0x10)+k*12,12))for k in ids];points.append([int(sum(v[d]for v in verts)/3)for d in range(3)])
fixtures=[]
for point in points:
 u.mem_write(P,struct.pack('<3iBB',*point,0,1));node=run.point_query(point,129,0);execute(0x35b3570,[INST,P,129,0,0,0]);direct=bool(u.reg_read(UC_ARM64_REG_W0)&1);execute(0x237f228,[c['ENT'],P,0]);wrapped=bool(u.reg_read(UC_ARM64_REG_W0)&1);assert direct==wrapped
 fixtures.append({'positionRaw':point,'nodeIndex':node,'accepted':direct,'wrapperAccepted':wrapped,'unchanged':list(struct.unpack('<3i',u.mem_read(P,12)))})
assert any(f['accepted']for f in fixtures)and any(not f['accepted']for f in fixtures)
ranges=[('Wholepointpredicate',0x35b3570,0x23c),('Wholeforceprojectacceptancewrapper',0x237f228,0x100),('DefaultEntityNavselector',0x35bbe20,0x94),('Nativepointgridandtrianglequery',0x3df4c64,0x104)]
m=Cs(CS_ARCH_ARM64,CS_MODE_ARM);p={'schemaVersion':1,'scope':'Prepared single-key0 registry point result, both true and false. Explicit numMaps=1, not an actual five-map false predicate claim.','policy':{'numMaps':1,'key':0,'frame':0,'localTransform':False,'includeMask':129,'excludedFrameMask':0,'secondaryMask':0,'excludeNodeMask':0,'primaryEnabled':True,'materialOverride':True,'bounds':{'minimumX':-59858,'minimumZ':-59858,'width':119016,'height':119016},'entitySelector':[0,0,1,0],'meshModuleSha256':sha((root/'src/native-flat-navigation-mesh-profile.ts').read_bytes()),'geometry':'Full chosen immutable1132vertices/1323nodes/900cells; existing prepared-input policy, not fresh all900cell equality.'},'emulation':{'engine':'Unicorn ARM64 host-only','targetInvocations':0,'actual':['Whole35b3570 point predicate including primary-null false','Whole237f228 with default10 selector','Native3df4c64 grid/triangle query'],'predicateOutputStubs':0,'adapters':['Explicit singlemap registry, synthetic relocated geometry/storage','EntityselectorE4=E7=0,FA=1,holder74=0 and masks129/0/0 supplied as resolved inputs'],'fixtures':fixtures},'limits':['Actual five-map null-primary behavior remains separate and unsupported by older positive-only helper.','No position projection, height, world validation, movement or physical commit performed.'],'code':[dict(label=l,rva=hex(a),length=n,sha256=sha(data(a,n)),instructions=[dict(rva=hex(i.address),mnemonic=i.mnemonic,operands=i.op_str)for i in m.disasm(data(a,n),a)])for l,a,n in ranges]}
out=root/'public/reference/native-combat/arthur-single-map-point.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()),len(fixtures),sum(f['accepted']for f in fixtures))
