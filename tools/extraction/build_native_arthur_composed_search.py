"""Whole original238096c calling whole original35b5654 in separate host ARM engines.
Each callback executes the actual native prepared geometry, not a supplied result.
"""
from pathlib import Path
import json,hashlib
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest();DIR=ROOT/'tools/extraction'
# Retain previous immutable receipts. Reuse their exact harness definitions only;
# neither builder's publishing section is executed or modified.
pg={'__file__':str(DIR/'build_native_arthur_primary_projection.py')};ps=(DIR/'build_native_arthur_primary_projection.py').read_text();exec(compile(ps[:ps.index('points=[')],pg['__file__'],'exec'),pg)
sg={'__file__':str(DIR/'build_native_arthur_optimized_search.py'),'project':pg['fixture']};ss=(DIR/'build_native_arthur_optimized_search.py').read_text();ss=ss[:ss.index('fixtures=[fixture')]
a=ss.index("   ok=mode!='none'");b=ss.index('   calls.append(',a)
ss=ss[:a]+"   geometry=project(trial,center);ok=geometry['success'];result=geometry['positionRaw']\n"+ss[b:]
exec(compile(ss,sg['__file__'],'exec'),sg)
pairs=[([-19520,0,-20000],[-9000,0,-20000]),([-16813,0,-17192],[-10000,0,-17000]),([-16813,0,-17192],[-25000,0,-17000]),([-16813,0,-17192],[-17000,0,-25000]),([-16813,0,-17192],[-17000,0,-10000]),([-16813,0,-17192],[-10000,0,-10000]),([-50000,0,-50000],[-70000,0,-50000]),([-50000,0,-50000],[-90000,0,-90000]),([-90000,0,-90000],[-95000,0,-95000]),([0,0,0],[1000,0,0]),([100,37,-200],[-3000,50,4000])]
fixtures=[]
for current,requested in pairs:
 f=sg['fixture'](current,requested,'native-primary-geometry');f['requestedPrimaryNode']=pg['run'].point_query(requested,129,0);f['currentPrimaryNode']=pg['run'].point_query(current,129,0);fixtures.append(f)
proof={'schemaVersion':1,'scope':'Composed complete original238096c ordered search with complete original35b5654 prepared single-key0 geometry. No supplied projection point/success fixtures and no target process execution.','policy':{'numMaps':1,'key':0,'frame':0,'includeMask':129,'excludedFrameMask':0,'secondaryMask':0,'flags':0,'excludedFrameKeys':[],'radius':2200,'map':'Existing chosen frozen1132vertices/1323nodes/900cell cache; explicitpreparedpolicy, not actual5mapclosure.','geometryHost':'Provider35b5654 and its geometry routines execute in a separate Unicorn instance per original controller callback, with identical supplied trial/center/masks.'},'dependencies':{str(p.relative_to(ROOT)):sha(p.read_bytes())for p in[ROOT/'public/reference/native-combat/arthur-optimized-search.json',ROOT/'public/reference/native-combat/arthur-primary-projection.json',ROOT/'src/native-flat-navigation-mesh-profile.ts',DIR/'build_native_arthur_optimized_search.py',DIR/'build_native_arthur_primary_projection.py']},'emulation':{'engine':'Two Unicorn ARM64 host engines','targetInvocations':0,'projectionOutputStubs':0,'actual':['Whole238096c originalcontroller','Native trig,index,normalize,sqrt','Whole35b5654 provider and native grid/cell/segment/containment/repair routines'],'adapters':['Controller service/navhandle/mask selection isexplicitpreparedinput','Providercall bridge moves actual arguments to a separate original-code emulator; no geometry outputs are synthesized','Synthetic mapregistry exactly1, storage/refcount/profiling adapters aspreviousproofs'],'fixtures':fixtures},'remaining':['Outer caller, height, world validation, step/protection/commit are separate and not executed by this composed search fixture.','Actual five-map geometry/transforms remain outside explicit singlemapinputpolicy.']}
out=ROOT/'public/reference/native-combat/arthur-composed-search.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()),[(f['requested'],len(f['calls']),f['success'],f['result'])for f in fixtures])
