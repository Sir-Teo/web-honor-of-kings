#!/usr/bin/env python3
"""Resistance boots registered41→Property17 and ordinary capped total."""
from pathlib import Path
import ast,json,struct,hashlib
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
flatPath=ROOT/'tools/extraction/build_native_equipment_flat_pierce.py';text=flatPath.read_text();ns={'__file__':str(flatPath),'__name__':'resistance_stat_setup'}
exec(compile(text[:text.rindex("if __name__=='__main__':")],str(flatPath),'exec'),ns)
VM,data,dis,rel,REF=map(ns.get,['VM','data','dis','rel','REF'])
from unicorn.arm64_const import *
# Reuse unchanged generic modifier/flat setter harness, selecting registered41/17.
node=next(n for n in ast.parse(text).body if isinstance(n,ast.FunctionDef)and n.name=='fixture');body=ast.get_source_segment(text,node)
for a,b in [('0x4311048','0x431141c'),('v.w(C+0x60,25)','v.w(C+0x60,41)'),('V+0x288','V+0x438'),('property8Flat58','property17Flat58')]:assert a in body;body=body.replace(a,b)
ns['ranges']+=[('registered41callback',0x43113a0,0x88)];ns['links'][0x4bee3c0]=0x43113a0;assert rel[0x4bee3c0]==0x43113a0
exec(compile(body,str(flatPath),'exec'),ns);modifier=ns['fixture']
getterPath=ROOT/'tools/extraction/build_native_stat_getter_branches.py';getter={}
assignments=[n for n in ast.parse(getterPath.read_text()).body if isinstance(n,ast.Assign)and any(isinstance(t,ast.Name)and t.id in['regions','slots']for t in n.targets)];exec(compile(ast.Module(body=assignments,type_ignores=[]),str(getterPath),'exec'),getter)

def total_fixture(flat):
 v=VM()
 for _,a,n in getter['regions']:v.code(a,n)
 for a,b in getter['slots'].items():v.slot(a,b)
 prop,owner,actor,header,array=range(0x200000,0x205000,0x1000)
 v.w(prop+0x58,ns['encode'](flat));v.w(prop+0x60,ns['encode'](10000));v.w(prop+0x6c,ns['encode'](6000));v.w(prop+0x84,17);v.q(prop+0xa0,owner);v.w(prop+0xa8,7);v.w(owner+0xc,7);v.q(owner+0x10,actor);v.q(prop+0xd0,header);v.q(header,array)
 v.reg(UC_ARM64_REG_X0,prop);v.reg(UC_ARM64_REG_W1,1);v.reg(UC_ARM64_REG_W2,0);result=v.start(0x2c2e208)
 return dict(input=dict(propertyId=17,baseRaw=0,flat58=flat,extra54=0,ratio60=10000,upper6c=6000),getterTotal=result)

if __name__=='__main__':
 profilePath=ROOT/'public/reference/native-equipment/profile.json';profile=json.loads(profilePath.read_bytes());item=next(r for r in profile['rows']if r['id']==1422);effect=next(e['value']for e in item['effects']['nonzeroElements']if e['value']['dwID']==914221);assert effect['wUniquePassiveGroup']==1422
 decoded=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows'];index,row=next((i,r)for i,r in enumerate(decoded)if r['iCfgID']==914221);table=REF/'volume-0/d87f9dff4a929959.bin';raw=table.read_bytes();assert sha(raw)=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052';offset=152+index*1048;rowBytes=raw[offset:offset+1048]
 f=next(f for f in row['astSkillFuncInfo_bytes']['elements']if f['nSkillFuncType']==41);params=[p['iParam']for p in f['astSkillFuncParam_bytes']['elements']];growth=[p['iParam']for p in f['astSkillFuncGroup_bytes']['elements']];extras=[p['iParam']for p in f['astSkillFuncExtraParam_bytes']['elements']];assert params==[0,2500]+[0]*17 and not any(growth+extras)
 modifierFixtures=[modifier(rowBytes,2500,0,level,level+1)for level in[1,4,15]];assert all([s['property17Flat58']for s in f['steps']]==[2500,0]for f in modifierFixtures)
 totals=[total_fixture(flat)for flat in[0,2500,5000,6000,7000,10000]];assert [f['getterTotal']for f in totals]==[0,2500,5000,6000,6000,6000]
 capPath=ROOT/'public/reference/native-combat/map-property-cap-policy.json';caps=json.loads(capPath.read_bytes());capBytes=bytes.fromhex(caps['capTable']['bytesHex']);assert sha(capBytes)==caps['capTable']['sha256'];capRows=[dict(rowIndex=i,byteOffset=152+i*12,bytesHex=capBytes[152+i*12:164+i*12].hex(),policy=p,propertyId=k,upper=a,other=b)for i in range(90)for p,k,a,b in[struct.unpack_from('<BB2xii',capBytes,152+i*12)]if p==0 and k==17];assert len(capRows)==1 and capRows[0]['upper']==6000
 capPathNative=REF/'recovered/current-tutorial/lian-po-amount-methods-1028-b/schemas.json';capture=json.loads(capPathNative.read_bytes());assert capture['stableUsedBytes'];method=next(m for c in capture['classes']for m in c['methods']if m['functionType']==41);assert method['methodIndex']==15 and method['callbackRva']=='0x431141c';receipts=[]
 for name in['SkillFuncPropertyDelegator-method-15','SkillFuncPropertyDelegator-attribute-15']:
  pair=[]
  for label in[name,'end-'+name]:
   c=next(c for c in capture['captures']if c['name']==label);b=Path(c['receipt']['output']).read_bytes();assert sha(b)==c['receipt']['sha256'];pair.append(b);receipts.append(dict(name=label,receipt=c['receipt'],bytesHex=b.hex()))
  assert pair[0]==pair[1]
  if 'method' in name:assert struct.unpack_from('<Q',pair[0],104)[0]==0x72faec6000+0x431141c
  else:assert struct.unpack_from('<II',pair[0],8)==(1,41)
 initializer=dis(0x2fd1274,0x30);assert '2fd1280: mov w2, #0x11'in initializer and all(x in initializer for x in['2fd1284: mov w3, wzr','2fd1288: mov w4, wzr','2fd1290: mov w5, wzr','2fd1294: mov w6, wzr'])
 metadataPath=REF/'recovered/global-metadata-o0.dat';metadata=metadataPath.read_bytes();assert sha(metadata)=='e3603340d4eeb0bbdfa168209cc195f15937382c7811251373381d904f30b204';so=struct.unpack_from('<I',metadata,24)[0];fo,fl=struct.unpack_from('<II',metadata,96);matches=[]
 for i in range(fl//12):
  off=so+struct.unpack_from('<I',metadata,fo+i*12)[0];name=metadata[off:metadata.index(0,off)].decode(errors='replace')
  if name=='RES_FUNCEFT_CTRLREDUCE':matches.append(dict(fieldIndex=i,name=name))
 assert any(m['fieldIndex']==102827 for m in matches)
 fd,fdlen=struct.unpack_from('<II',metadata,64);defaults={struct.unpack_from('<iii',metadata,o)[0]:struct.unpack_from('<iii',metadata,o)[2]for o in range(fd,fd+fdlen,12)};defaultData=struct.unpack_from('<I',metadata,72)[0];assert metadata[defaultData+defaults[102827]]==34
 links={0x4bee3c0:0x43113a0,0x4bee328:0x430ed80,0x4bee310:0x430e710,0x4ac4c48:0x2c2f8d0,0x4ac4c58:0x2c2f9b4,0x4ac4a78:0x2c2cc44,0x4ac4b48:0x2c2e208};assert all(rel[k]==v for k,v in links.items())
 proof=dict(schemaVersion=1,authority='Exact source row and paired typed41registration, whole original property modifier/add/remove and whole ordinary cappedTotal host fixtures. No target calls.',nativeImage=dict(sourceSha256=ns['env']['manifest']['sourceSha256'],derivedSha256=ns['env']['manifest']['derivedSha256']),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in[profilePath,capPath,ROOT/'public/reference/native-equipment/arcane-stats.json']],harnessInputs=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in[flatPath,getterPath]],source=dict(itemId=1422,itemName=item['name'],effect=effect,combineId=914221,sourceRow=index,byteOffset=offset,rowSha256=sha(rowBytes),tableSha256=sha(raw),rowBytesHex=rowBytes.hex(),prefab=row['strIdPrefab']['text'],parameters=params,growth=growth,extras=extras),property=dict(id=17,metadataName='RES_FUNCEFT_CTRLREDUCE',metadataNameFields=matches,metadataSha256=sha(metadata),baseRaw=0,growthRaw=0,functionRaw=0,dynamicRaw=0,selectedMap=20011,policy=0,upperRaw=6000,capRows=capRows),registration=dict(method=method,manifestSha256=sha(capPathNative.read_bytes()),captures=receipts),modifierFixtures=modifierFixtures,totalFixtures=totals,relocations=[dict(slotRva=hex(k),targetRva=hex(v))for k,v in links.items()],code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),assembly=dis(a,l))for n,a,l in[('registered41handler',0x43113a0,0x88),('Property17zero initializer',0x2fd1274,0x30),*ns['ranges']]],getterCode=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)))for n,a,l in getter['regions']],contract=dict(handler='Registered41→431141C→4BEE3C0=43113A0 selectsProperty17 CTRLREDUCE. Addflagtrue. Param14zero disablesoptional linked/propertymutation; generic430ED80 Param0zero adds2500toflat58. Leave subtractscached114=2500.',baseline='Initializer2FD1274..12A0 supplieszero base/growth/function/dynamic. Selectedmap20011policy0 cap17=6000. WholeordinaryTotal returns2500forone2500flat contribution; sum7000clamps6000.',scope='Thisis conditionalstat application only. ActualselectedAGEconditionaltrackFilterTargetType/SetVariable gates, currentactivation, equipmentownership/removal andcontrol-duration consumer mustbeadmittedseparately. No generic25%shortercontrol claim.'),fixtureContract=dict(actual=['wholeoriginalregistered41/genericmodifier/amount andflat58setter','wholeordinary2C2E208Totalgetter withactualcap'],endpoints=['Originalrow literalparameterarray; no overrides/growth','Optionalamountgetters0 withtheircoefficients0; debug/hooks inert','Preparedvalidactor/propertyhandles; referencecleanup inert','Total neutralparent/dynamic/override/conversion/transform fields'],targetCalls=0),limits=['SourceconditionalAGEtrackcanprevent41activation; rowpresence doesnot provealwayson. Rootownsselectedprogramadmission.','No control-duration consumer orcontroltypes/timing parity supplied.','No newnativecapture, emulatorcollection orGame edits.'])
 out=ROOT/'public/reference/native-equipment/resistance-stat.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),modifierFixtures=len(modifierFixtures),totalFixtures=len(totals))))
