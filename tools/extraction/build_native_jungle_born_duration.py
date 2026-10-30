"""Actual900032 row-backed duration, scalable event, effectType0 recipient bypass."""
import ast,json,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha

def functions(path,names):
 s=path.read_text();tree=ast.parse(s)
 return {n.name:ast.get_source_segment(s,n)for n in tree.body if isinstance(n,ast.FunctionDef)and n.name in names}
cb=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo'];rawTable=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes();assert sha(rawTable)==cb['sourceSha256']
i=next(i for i,r in enumerate(cb['rows'])if r['iCfgID']==900032);r=cb['rows'][i];row=rawTable[152+i*1048:152+(i+1)*1048]
assert struct.unpack_from('<i',row,0)[0]==900032 and struct.unpack_from('<i',row,0xa0)[0]==2000 and row[0x74]==0
ns=dict(globals(),raw=data,row=row)
fs=functions(ROOT/'tools/extraction/build_native_angela_s2_initial_control.py',{'duration','setduration'})
exec(fs['duration'],ns);exec(fs['setduration'].replace('def setduration(value):','def setduration(value,authored):').replace('1500','authored'),ns)
calculated=ns['duration']();assert calculated==2000
scaled=[ns['setduration'](v,4000)for v in[2000,1000,0]];assert scaled[0]['actionLength']==scaled[0]['eventDuration']==2000
rf=functions(ROOT/'tools/extraction/build_native_hou_yi_s2_slow_duration.py',{'recipient'})['recipient']
rf=rf.replace('level=1):','level=1,effectType=0):').replace('bytes([2])','bytes([effectType])').replace(' def hook(c,a,n,d):',' propertiesRead=[]\n def hook(c,a,n,d):').replace('if a==get:c.reg_write','if a==get:propertiesRead.append(c.reg_read(UC_ARM64_REG_X0));c.reg_write').replace("'result':read(v)}","'result':read(v),'propertiesRead':propertiesRead,'effectType':effectType}")
exec(rf,ns)
recipients=[ns['recipient'](*q)for q in[(2000,0,0,0,600),(2000,300,2500,1,600),(2000,2147483647,2147483647,1,600)]]
control=ns['recipient'](2000,300,0,0,600,effectType=2)
assert all(f['result']==2000 and not f['propertiesRead']for f in recipients)
assert control['result']==1333 and len(control['propertiesRead'])==2
deps=[]
for url in['/reference/native-entities/jungle-born-programs.json','/reference/native-combat/angela-s2-initial-control.json','/reference/native-combat/hou-yi-s2-slow-duration.json','/reference/native-equipment/boot-effects.json']:
 p=ROOT/'public'/url.removeprefix('/');deps.append(dict(url=url,sha256=sha(p.read_bytes())))
ranges=[(0x36af39c,0x25c),(0x36ad01c,0xf4),(0x36af600,0xd8),(0x36ad2c4,0x240),(0x36abb88,0x128),(0x2d27844,0x314)]
proof=dict(schemaVersion=1,authority='Actual table79 row900032 calculator and original scalable setter/recipient branch, explicit unchanged no-source-modifier admission.',dependencies=deps,row=dict(id=900032,index=i,sourceOffset=152+i*1048,sha256=sha(row),bytesHex=row.hex(),durationFields={k:v for k,v in r.items()if not isinstance(v,dict)and any(s in k for s in['Duration','EffectType','AgeImme'])}),calculatedMs=calculated,authoredProgramAndForbidMs=4000,setterFixtures=scaled,recipientFixtures=recipients,effectType2Control=control,source=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in ranges],facts=['Row900032 iDuration2000,bEffectType0. Its unchanged ordinary calculator returns2000; zero growth/property/addition fields do not require skill rank to infer this selected result.','Positive2000 replaces authored4000 Action and rescales the selected full-span Duration4000→2000. Requestedzero is ignored by original setter; it does not mean a zero-duration effect.','Recipient36abb88 reads row74 and only takes resistance branch for effectType2. Actual900032 type0 leaves duration unchanged without reading recipient properties28/17, even supplied extremes.','Source observer list, source function148, explicit duration override and external cancellation/rate remain separate provider obligations.'],contract=dict(targetCalls=0,calculator='actual1048B source row; prepared valid source/default nonspecial actor and no explicit context78 override',setter='original instructions; virtual class/start/duration scalability predicates supplied matching admitted ForbidAbility Duration classification',recipient='original body; property endpoints record requests, none reached for literaltype0'),limits=['No successful50028/R0/900032 installation or current remaining duration claim.','No universal unit rate, actor clock, immediate-execute delta or normal manager cleanup delivery assumed.','Other source duration modifiers/overrides/observers can change effective duration; helper requires their admitted absence.','Actual selection/collision and other flag lifecycle contributions remain separately admitted.'])
out=ROOT/'public/reference/native-entities/jungle-born-duration.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
