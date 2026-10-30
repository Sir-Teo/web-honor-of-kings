"""Shared fresh BuffContext Action creation order, without live calls."""
import json,sys
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
from native_arthur_cross_family_order_fixtures import fixture,immediate_gate
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import rel
links={0x4b24040:0x3503c88,0x4b24030:0x35034dc,0x4a7b888:0x2685e48,0x4a7b828:0x2685b58,0x4a7b808:0x2685a2c,0x4ad0380:0x2d265f8,0x4b37448:0x36a6dec}
for k,v in links.items():assert rel[k]==v
fs=[fixture(),fixture(combines=(166310,166390)),fixture(stale=(0,)),fixture(stopped=(0,)),fixture(combines=(166390,166310,166390)),fixture(counter=0xfffffffe)]
assert fs[0]['updateCombines']==[166390,166310]and fs[1]['updateCombines']==[166310,166390]
assert fs[-1]['updateCombines']==[166310,166390]and fs[-1]['mapKeys']==[0,0xffffffff]
gates=[immediate_gate(c,d)for c in[False,True]for d in[False,True]]
assert [bool(f['initialUpdateRequests'])for f in gates]==[False,True,True,True]
folder=ROOT/'public/reference/native-combat';names=['arthur-knockup','arthur-ultimate-hurts','angela-s1-repeat-lifecycle','child-action-schedule']
# Current hurt supplement filename is selected explicitly from retained source scope.
if not(folder/'arthur-ultimate-hurts.json').exists():
 names.remove('arthur-ultimate-hurts')
proof=dict(schemaVersion=1,scope='Shared ordinary BuffContext fresh Action registration and sorted-map snapshot order; not unconditional request acceptance or FIFO across counterwrap',relocationSlots={hex(k):hex(v)for k,v in links.items()},dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((folder/(n+'.json')).read_bytes()))for n in names],fixtures=fs,immediateGateFixtures=gates,code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)))for n,a,l in[('ordinary BuffContext global manager creation',0x36ac24c,0x54),('ordinary BuffContext list insertion then optional immediate update',0x36acb44,0x1a4),('BuffContext immediate override getter d73',0x36a6dec,8),('global creation wrapper',0x3503c88,12),('fresh creation counter and registration',0x350366c,0xe0),('sorted unsigned lookup',0x2685e48,0x6c),('sorted upper-bound insert',0x2685b58,0x60),('array insert delegate',0x2685a2c,0x7c),('shared snapshot copy/update',0x3502cb8,0xc4)]],fixtureContract=dict(targetCalls=0,originalRegistrationAndSortedSearch=True,originalWholeSnapshotCopyAndDispatch=True,modelledLeaves=['bounded POD array insertion','snapshot clear/append','assert/log noop','Action.Update recorder']),limits=['Actual ordinary acceptance, successful fresh Action creation, no reuse and same root manager are required.','Counter78 wraps unsigned32; sorted key0 runs before old keyffffffff. FIFO is only qualified when no wrap/collision occurs.','Forbid/PickFly/damage callbacks are not emulated here; callback reentrancy/mutation can invalidate later handles or set231.','Map copying skips invalid generations; dispatch skips invalid generations and Action231. Snapshot bound is fixed.','Both row immediate flags0 and actual level-context immediate overridefalse required for no synchronous update.','No Game manager reordering or bypass of control admission is made.'])
out=folder/'arthur-cross-family-order.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());(ROOT/'src/native-arthur-cross-family-order-profile.ts').write_text('export const NATIVE_ARTHUR_CROSS_FAMILY_ORDER_SOURCE='+json.dumps(dict(url='/reference/native-combat/arthur-cross-family-order.json',sha256=digest))+' as const;\n');print(digest)
