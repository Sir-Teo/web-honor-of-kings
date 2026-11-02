#!/usr/bin/env python3
"""Resistance1422E2 source condition and original config178 filter aggregate."""
from pathlib import Path
import ast,json,struct,hashlib,math
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
import build_native_hou_yi_passive_gate as old
REF,data,sha=old.REF,old.data,old.sha
import sys
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import dis,rel
from decode_age_actions import header,namehash
parser=ROOT/'tools/extraction/build_native_skill_damage_profile.py'
for name in['key','value']:
 node=next(n for n in ast.parse(parser.read_text()).body if isinstance(n,ast.FunctionDef)and n.name==name);exec(compile(ast.Module(body=[node],type_ignores=[]),str(parser),'exec'),globals())
velocityPath=ROOT/'public/reference/native-combat/angela-s1-velocity-gate.json';velocity=json.loads(velocityPath.read_bytes());quads=[]
for name in['velocity-filter-default-quad','velocity-filter-tail-default-quad']:
 c=velocity['captures'][name];b=Path(c['receipt']['output']).read_bytes();assert sha(b)==c['receipt']['sha256']and b.hex()==c['bytesHex'];quads.append((int(c['receipt']['address'],16)-0x72faec6000,b,c['receipt']))
source=(ROOT/'tools/extraction/build_native_hou_yi_passive_gate.py').read_text();node=next(n for n in ast.parse(source).body if isinstance(n,ast.FunctionDef)and n.name=='fixture');body=ast.get_source_segment(source,node)
body=body.replace('def fixture(layers,same=True,aggregate=False):','def gate_fixture(cfgId):\n layers,same,aggregate=0,True,True')
body=body.replace('(0x300000,0x10000)', '(0x300000,0x10000),(0x49af000,4096),(0x49b0000,4096),(0x3603000,4096),(0x4b30000,4096),(0x3da1000,0x2000),(0x102b000,4096),(0x102d000,4096),(0x1f6b000,4096)')
body=body.replace('Q(c,t);', "u.mem_write(0x3da1fdc,data(0x3da1fdc,0x120));u.mem_write(0x1f6be8c,bytes.fromhex('c0035fd6'))\n for a,b,_ in quads:u.mem_write(a,b)\n for r,v in [(UC_ARM64_REG_X0,t),(UC_ARM64_REG_SP,0x30ff00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)\n u.emu_start(0x3da1fdc,ret,count=10000)\n Q(c,t);")
body=body.replace('B(t+0x113,1);B(t+0x120,1);W(t+0xc0,169920);W(t+0xc4,5);W(t+0xc8,3)','B(t+0x113,0);B(t+0x120,0);')
body=body.replace('Q(0x4ad0920,0x207000)', "Q(0x49b0448,0x207100);Q(0x207100,0x207200);B(c+0x2e,1);W(actor+0x58,0);W(actor+0x50,cfgId)\n  Q(actor+0x158,0x208000);W(actor+0x160,7);W(0x20800c,7);Q(0x208658,0x209000);Q(actor+0xc8,0x209000);B(0x209172,1)\n  B(t+0x125,1);B(t+0x126,1);W(t+0xa8,1);Q(t+0x48,0x20a000);W(t+0x64,1);W(0x20a000,178)\n  Q(0x49afff0,0x20b000);Q(0x20b000,0x20c000);Q(0x20c000,0x20d000);Q(0x20d4d8,0x20e000);Q(0x20e058,0x20f000);Q(0x20f000,0x20f100);Q(0x20f370,noop+4)\n  u.mem_write(noop+4,bytes.fromhex('c0035fd6'));Q(0x4b306d8,0x3603df0);u.mem_write(0x3603df0,data(0x3603df0,0x3c))\n  def remap(uc,a,n,user):\n   if a==noop+4:uc.reg_write(UC_ARM64_REG_X0,cfgId)\n  u.hook_add(UC_HOOK_CODE,remap)\n  Q(0x4ad0920,0x207000)")
body=body.replace("return {'preparedSelfAndCandidateSame':same", "return {'preparedResolvedConfigId':cfgId,'preparedSelfAndCandidateSame':same")
ns=dict(vars(old));ns['quads']=quads;exec(compile(body,str(__file__),'exec'),ns);gate_fixture=ns['gate_fixture']

if __name__=='__main__':
 statPath=ROOT/'public/reference/native-equipment/resistance-stat.json';stat=json.loads(statPath.read_bytes());raw=(REF/'volume-0/3e8c541e8cbbf157.bin').read_bytes();assert len(raw)==449 and sha(raw)=='0ff0b85f149bad07332af34e878ea01f779da266e5e1ce929c61434e6718205f';h=header(raw);assert h['complete']
 schemas={}
 for folder in['age-native-schemas','age-damage-schemas']:
  p=REF/'android-runtime'/folder/'schemas.json';schemas.update({s['eventTypeHash']:s for s in json.loads(p.read_bytes())['classes']})
 namesPath=REF/'recovered/native-class-name-index/names.json';names={c['hash']:c['name']for c in json.loads(namesPath.read_bytes())['classes']};tracks=[]
 for t in h['tracks']:
  schema=schemas.get(t['typeHash']);events=[]
  for e in t['events']:
   props=[]
   for p in e['properties']:
    entry=dict(index=p['propertyIndex'],sourceByteOffset=p['byteOffset'],rawHex=p['rawHex']);payload=bytes.fromhex(p['rawHex'])
    if schema:
     f=schema['properties'][p['propertyIndex']];entry.update(name=f['name'],nativeType=f['nativeValueTypeName'],nativeFieldOffset=f['nativeFieldOffset'],value={'reference':p.get('referenceName')}if payload[0]else value(f['nativeValueTypeName'],payload[1:]))
    props.append(entry)
   events.append(dict(startMs=e['startRaw'],durationMs=e['durationRaw'],properties=props))
  tracks.append(dict(index=t['index'],eventClass=schema['eventClass']if schema else names.get(t['typeHash']),typeHash=t['typeHash'],conditions=t['conditions'],enabled=t['enabled'],kind=t['kind'],flags=t['flags'],events=events))
 rowBytes=bytes.fromhex(stat['source']['rowBytesHex']);rowFields=dict(bAgeImmeExcute=rowBytes[0x3b1],bAgeImmeStop=rowBytes[0x3b2],bOverlayRule=rowBytes[0x57],iOverlayMax=struct.unpack_from('<i',rowBytes,0x70)[0],iDuration=struct.unpack_from('<i',rowBytes,0xa0)[0])
 assert rowFields==dict(bAgeImmeExcute=0,bAgeImmeStop=0,bOverlayRule=4,iOverlayMax=1,iDuration=-1)
 filterFields={p['name']:p['value']for p in tracks[1]['events'][0]['properties']};assert filterFields==dict(targetId=1,bFilterConfigID=True,configIds=[178],bAnd=True)
 assert tracks[2]['eventClass']=='AGE::SkillFuncDuration'and tracks[2]['conditions']==[dict(id=1,value=False)]
 fixtures=[gate_fixture(cfg)for cfg in[142,166,169,178]];assert [f['selectedStagesResult']for f in fixtures]==[False,False,False,True]
 result=dict(schemaVersion=1,authority='Complete selected449Bsource AGE and original wholeFilterTargetType aggregate with actual template constructor and exactdefaults; no target calls.',dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in[statPath,velocityPath,ROOT/'public/reference/native-equipment/duplicate-effects.json']],program=dict(key='3e8c541e8cbbf157',sha256=sha(raw),bytes=len(raw),declaredDurationMs=h['durationRaw'],tracks=tracks),selectedRowFields=rowFields,filterFields=filterFields,filterFixtures=fixtures,constructorConstantReceipts=[dict(rva=hex(a),bytesHex=b.hex(),receipt=r)for a,b,r in quads],code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),assembly=dis(a,l))for n,a,l in[('wholeFilterTargetTypeaggregate andhelpers',0x2c55000,0x4000),('wholetemplateconstructor',0x3da1fdc,0x120),('nativeconfigmembership',0x3603df0,0x3c)]],contract=dict(source='Filtertrack1 target1 selectsconfiglist[178],bFilterConfigID=true,bAnd=true. Duration41track2 requirescondition1false. Thus admittedordinaryresolved142/166/169 select41;prepared178 producestrueandskips41, selectingseparateconditionaltrack3.',defaults='Actualtemplateconstructor3DA1FDC runswithreceipt-bound initializedquads. Sourceoverridesonlyfourlistedfields. Remainingoptionalflags/defaults retainoriginalconstructorvalues;wholeaggregateexecutesallhelpers.',config='Contextconfig-remapperreturns explicitlypreparedresolvedcfgId; listmembership isactual3603DF0. Thisdoesnotinfercurrentoriginal/remappedcfgIDfromdisplayedhero alone.',special='Conditionaltrack3 andunconditionalexittrack4 are retained as authoredsource. TheirSendBluePrintCommonEvent behavior isnotexecuted; special178 tenacity isnotinferredfromgeneric41.',startup='914221ordinaryrowimmediate0;existingBuffstartupadmission defers firstnormalpositiveActionpass. Thisproofdoesnotreplaceitwithshop-timeenter orderiveactivefromrowpresence.'),fixtureContract=dict(actual=['wholeoriginalFilterTargetTypeaggregate','actualtemplateconstructor','originalconfiglistmembership'],endpoints=['PreparedvalidordinaryHero0self/candidatehandles','Configremap endpointreturnsinputresolvedcfgId','Debugidentityandnoopcallbacks; constructorbaseinline originalinstructions','Emptyfallbackhandle,no references/overrides ormutatingobservers'],targetCalls=0),limits=['Conditiontruthispreparedsourcejoin,notobservednativecurrentactor/admission.','OuterActiontarget1 resolution andconditionpublication/tickordering remainexistingcalleradmissions.','Special178blueprintcallback isoutsidegeneric41scope.','No newcapture, nativecalls orGame changes.'])
 result['schemaInputs']=[dict(path=str(p),sha256=sha(p.read_bytes()))for p in[REF/'android-runtime/age-native-schemas/schemas.json',REF/'android-runtime/age-damage-schemas/schemas.json',namesPath]]
 result['harnessInputs']=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in[ROOT/'tools/extraction/build_native_hou_yi_passive_gate.py',ROOT/'tools/extraction/native_structure_filter_fixture.py']]
 out=ROOT/'public/reference/native-equipment/resistance-program.json';out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
