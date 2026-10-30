"""U1 MoveActor store join: real acceptedworld dispatcher and whole Leave B0."""
import ast,json,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
O=ROOT/'public/reference/native-combat';raw=data
# Only selected original fixtures; never import/regenerate immutable producers.
def extract(name,addB0=False):
 tree=ast.parse((ROOT/'tools/extraction'/name).read_text());ranges=next(x.value for x in tree.body if isinstance(x,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='ranges'for t in x.targets));f=next(x for x in tree.body if isinstance(x,ast.FunctionDef)and x.name=='fixture')
 if addB0:
  f.args.args.append(ast.arg(arg='mode'));f.args.defaults.append(ast.Constant(0))
  setup=ast.parse('''if mode:
 W(A+0x248,1);Q(A+0x268,0x208800);W(0x208850,0);Q(0x208810,0x208900);Q(0x208900,X)
''').body[0];idx=next(i for i,x in enumerate(f.body)if isinstance(x,ast.FunctionDef)and x.name=='hook');f.body.insert(idx,setup)
  for value in list(ast.walk(f)):
   if isinstance(value,ast.Call)and isinstance(value.func,ast.Name)and value.func.id=='W'and len(value.args)==2 and ast.unparse(value.args[0])=='X + 176':value.args[1]=ast.Constant(73)
  for value in list(ast.walk(f)):
   if isinstance(value,ast.Dict)and any(isinstance(k,ast.Constant)and k.value=='kind'and isinstance(v,ast.Constant)and v.value=='physicalCommitRequest'for k,v in zip(value.keys,value.values)):
    value.keys.append(ast.Constant('transformBaseHeightAtCommit'));value.values.append(ast.parse("struct.unpack('<i',u.mem_read(X+0xb0,4))[0]",mode='eval').body)
  ret=next(x for x in ast.walk(f)if isinstance(x,ast.Return));ret.value.keys.extend([ast.Constant('transformBaseHeightAfter'),ast.Constant('entityMode'),ast.Constant('previousTransformBaseHeight')]);ret.value.values.extend([ast.parse("struct.unpack('<i',u.mem_read(X+0xb0,4))[0]",mode='eval').body,ast.Name(id='mode',ctx=ast.Load()),ast.Constant(73)])
 ns=dict(globals());ns['ranges']=ast.literal_eval(ranges);exec(compile(ast.fix_missing_locations(ast.Module(body=[f],type_ignores=[])),'selected-original-fixture','exec'),ns);return ns['fixture']
store=extract('build_native_arthur_position_c5_dispatch.py');leave=extract('build_native_arthur_s1_leave_position.py',True)
storeFixtures=[store((100,37,200),(1090,99,200),False,1,999,False,73,27,True),store((100,37,200),(1090,99,200),False,1,0,True,73,27,True),store((100,37,200),(1090,99,200),False,1,999,True,73,27,False)]
assert [f['storedTransformB0']for f in storeFixtures]==[73,0,73]and storeFixtures[0]['nativePositionAfter']==dict(x=1090,y=99,z=200)
leaveFixtures=[leave((100,37,200),(1090,99,200),h,mode)for mode in[0,1]for h in[0,50,-30]]
assert [f['transformBaseHeightAfter']for f in leaveFixtures]==[0,50,-30]*2
assert all(next(c for c in f['calls']if c['kind']=='physicalCommitRequest')['transformBaseHeightAtCommit']==f['resolvedHeight']for f in leaveFixtures)
proof=dict(schemaVersion=1,scope='U1 unchanged MoveActor class normalstore + selectedvalidLeave explicitB0 correction; no Game/currentactor claim',dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((O/(n+'.json')).read_bytes()))for n in['arthur-ultimate-move','arthur-ultimate-move-adapter','arthur-position-c5-dispatch','arthur-position-ground-output-seeds','arthur-five-map-ground','arthur-s1-leave-position']],storeFixtures=storeFixtures,leaveFixtures=leaveFixtures,code=[dict(name=n,rva=hex(a),length=z,bytesHex=data(a,z).hex(),sha256=sha(data(a,z)))for n,a,z in[('Normal rawB0/frame seeds',0x380dc90,0x88),('Normal C5 physicaldispatch',0x380e274,0x28),('SelectedvalidLeave rawB0 update',0x38129ec,0x80),('SelectedvalidLeave physicalrequest flagfalse',0x3812e50,0x40)]],findings=['U1 immutableprogram uses same AGE::MoveActorDuration class/default literal type0/trajectory0/IgnoreCollisiontrue already joined inadapterproof; normal tail loads actualC5, no skill-ID branch.','Normalcaller starts outputs from actualrawB0 and initializedframe0. SourceC5true groundcallbackfalse preservescallerheight/material seeds, stillstoresXYZ.','SourceC5false requests no groundcallback.','Selectedvalid381221c Leave resolvesgroundheight into sp8, writes rawB0 at3812a30 (no parenttransformguard), then physicalcommit flagfalse at3812e88. Do not duplicate ground query OR restore preLeaveB0.','OriginalwholeLeave fixtures record finalB0 from thesame existing physicaltransform, proving0/50/−30 height updates before commit.'],emulation=dict(engine='BoundedofflineoriginalARM64Unicorn',targetCalls=0,store='Whole40fe684→40fded8 physicalreceiver with actual BOOL and explicitcaller outputseeds; callbacksrecord only.',leave='Whole381221c selectedvalidbranch+41017d0, explicitheightquery/admittedpoint predicates; recordsactualB0store andcommitrequest.'),limits=['Actual currenttransformB0 seed remains caller input. Preparedadapter default0 is chosenbrowserseed; supply constructor thirdarg for otheractualseeds.','External actorbaseheight changes betweenadapter updates are unadmitted; adaptermustberecreated/resynchronized bycaller.','C5false navigation/special1ac anddifferentframe/parentreceiver routes remainunsupported.'])
p=O/'arthur-ultimate-move-store.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes());(ROOT/'src/native-arthur-ultimate-move-store-profile.ts').write_text('export const NATIVE_ARTHUR_ULTIMATE_MOVE_STORE_SOURCE='+json.dumps(dict(url='/reference/native-combat/arthur-ultimate-move-store.json',sha256=digest))+' as const;\n');print(digest)
