"""Actual five-map metadata/conversions with chosen retained primary geometry."""
from pathlib import Path
import json,hashlib,struct,sys
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'tools/extraction';REF=Path('/Users/teodev/Developer/hok-reference');CAP=REF/'recovered/arthur-solo/five-map-admission-1029-an';capture=json.loads((CAP/'summary.json').read_text());assert capture['stableUsedBytes']and capture['usedMappingsEqual'];sha=lambda b:hashlib.sha256(b).hexdigest()
# Reuse prior exact provider harness, then restore the actual count/fresh relevant
# transform bytes. Secondary geometry is never queried in this admitted domain.
pg={'__file__':str(D/'build_native_arthur_primary_projection.py')};ps=(D/'build_native_arthur_primary_projection.py').read_text();exec(compile(ps[:ps.index('points=[')],pg['__file__'],'exec'),pg)
u=pg['u'];B=pg['B'];W=pg['W'];Q=pg['Q'];q=pg['q'];INST=pg['INST'];W(INST+0x2c,5);TV=q(q(pg['M']+0x228))
for j,row in enumerate(capture['values']['rows']):
 mm=q(q(INST+0x10)+j*32+8);old=bytes(u.mem_read(mm,0x240));fresh=(CAP/('map-'+str(row['key'])+'-header.bin')).read_bytes();assert old[0x178:0x188]==fresh[0x178:0x188]and old[0x1ad:0x1b1]==fresh[0x1ad:0x1b1]and old[0x1f8:0x1fc]==fresh[0x1f8:0x1fc]
 if row['key']in[5,6]:
  tt=q(mm+0x228);u.mem_write(tt,(CAP/('map-'+str(row['key'])+'-transform.bin')).read_bytes());Q(tt,TV)
# Whole point predicate and wrapper with source selector0/0/1/default10.
NAV=B+0x191000;W(INST+12,2);Q(NAV+0x10,INST);W(NAV+0x18,2);W(NAV+0x74,0);entity=q(pg['c']['ENT']);u.mem_write(entity+0xe4,b'\0');u.mem_write(entity+0xe7,b'\0');u.mem_write(entity+0xfa,b'\1');W(entity+0x1e0,129);W(entity+0x1e4,0);W(entity+0x1e8,0)
from unicorn.arm64_const import *
from unicorn import UC_HOOK_CODE
queryCalls=[]
def observe(uc,pc,size,_):
 if pc==0x3df4c64:queryCalls.append(uc.reg_read(UC_ARM64_REG_X0))
u.hook_add(UC_HOOK_CODE,observe)
pointProof=json.loads((ROOT/'public/reference/native-combat/arthur-single-map-point.json').read_text());points=[]
for f in pointProof['emulation']['fixtures']:
 p=f['positionRaw'];ptr=B+0x702000;u.mem_write(ptr,struct.pack('<3iBB',*p,0,1));queryCalls.clear();pg['execute'](0x35b3570,[INST,ptr,129,0,0,0]);accepted=bool(u.reg_read(UC_ARM64_REG_W0)&1);pg['execute'](0x237f228,[pg['c']['ENT'],ptr,0]);wrapped=bool(u.reg_read(UC_ARM64_REG_W0)&1);assert accepted==f['accepted']==wrapped;assert all(a==pg['QUERY']for a in queryCalls);points.append({'positionRaw':p,'accepted':accepted,'wrapperAccepted':wrapped,'queriedOnlyPrimary':True,'pointQueryCount':len(queryCalls)})
projectionProof=json.loads((ROOT/'public/reference/native-combat/arthur-primary-projection.json').read_text());projections=[]
for f in projectionProof['emulation']['fixtures']:
 actual=pg['fixture'](f['trial'],f['center']);assert actual==f;projections.append(actual)
# Compose the original controller with this actual-five-map native provider.
sg={'__file__':str(D/'build_native_arthur_optimized_search.py'),'project':pg['fixture']};ss=(D/'build_native_arthur_optimized_search.py').read_text();ss=ss[:ss.index('fixtures=[fixture')];a=ss.index("   ok=mode!='none'");b=ss.index('   calls.append(',a);ss=ss[:a]+"   geometry=project(trial,center);ok=geometry['success'];result=geometry['positionRaw']\n"+ss[b:];exec(compile(ss,sg['__file__'],'exec'),sg)
composedProof=json.loads((ROOT/'public/reference/native-combat/arthur-composed-search.json').read_text());searches=[]
for f in composedProof['emulation']['fixtures']:
 a=sg['fixture'](f['current'],f['requested'],'native-five-map-geometry');assert a['result']==f['result']and a['success']==f['success']and a['calls']==f['calls'];searches.append(a)
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data
from capstone import *
ranges=[('Map/frame conversion',0x3dfa968,0x34),('Transform handle selector',0x3dfa99c,0x5c),('InstalledB0 frame conversion',0x389b38c,0x8c),('InstalledB8 B9false copy',0x389b424,0x104),('Point fallback admission',0x35b369c,0x110),('Projection map admission',0x35b5700,0xc8)];m=Cs(CS_ARCH_ARM64,CS_MODE_ARM)
p={'schemaVersion':1,'scope':'Actual guarded five-map registry admission and conversion proof for frame0 Entity129/0/0 core-arena points, with explicit chosen retained primary grid. No one-map assumption; no secondary geometry or transform identity guessed.','capture':{'directory':str(CAP),'summarySha256':sha((CAP/'summary.json').read_bytes()),'values':capture['values'],'stableUsedBytes':True,'usedMappingsEqual':True,'mapsEqual':capture['mapsEqual'],'actionMatchesHistoricalP':True},'domain':{'frame':0,'initialized':True,'entityMasks':[129,0,0],'excludedFrameKeys':[],'pointComponentAbsMax':100000,'registryKeys':[0,5,6,13,14],'remainingInputPolicy':'Primary full900cell order remainschosenimmutablecache; fresh native allcell equality not claimed.'},'deduction':['Key13/14 material1fb=false and secondarymask0 exclude them before transform/bounds/query.','Key5/6 actual installedB0/B8 conversion receives matching initialized/world XYZ; B9false makesB8 copyXYZ, not rotate/translate.','Every domainpoint hasX/Z in[-100000,100000], disjoint from5boundsX[-159558,-140392]and6boundsX[140442,159608]. Thus their copied pointboundsfail.','Projection1ad/1b0false makesbothtrial/centerboundsfalse skip5/6query; pointpredicatealso skips afterboundsfalse.','Onlyprimarygeometrycanbequeried; actualfivemapresult equalsprimary-only result throughoutthissource-defineddomain, independentofunknownsecondarygeometry.'],'dependencies':{str(p.relative_to(ROOT)):sha(p.read_bytes())for p in[ROOT/'public/reference/native-combat/arthur-single-map-point.json',ROOT/'public/reference/native-combat/arthur-primary-projection.json',ROOT/'public/reference/native-combat/arthur-composed-search.json',ROOT/'src/native-flat-navigation-mesh-profile.ts']},'emulation':{'engine':'Unicorn ARM64 host only','targetInvocations':0,'registryMapCount':5,'providerOutputStubs':0,'actual':['Whole35b3570/237f228 withactualfive-mapmetadata','Whole35b5654 withnative5/6conversionandbounds','Whole238096c composedwithactualfive-map35b5654'],'points':points,'projections':projections,'searches':searches,'adapters':['Fresh key5/6 scalar/header/vtable inputs relocated; installed conversion methods executeoriginalcode','Fullchosenprimarygrid/geometry relocated intohoststorage; actual5-mapcountrestored','Syntheticstorage/refcounts/profiling aspriororacle; nosecondaryquerydataused']},'code':[dict(label=l,rva=hex(a),length=n,sha256=sha(data(a,n)),instructions=[dict(rva=hex(i.address),mnemonic=i.mnemonic,operands=i.op_str)for i in m.disasm(data(a,n),a)])for l,a,n in ranges]}
out=ROOT/'public/reference/native-combat/arthur-five-map-core.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()),len(points),len(projections),len(searches))
