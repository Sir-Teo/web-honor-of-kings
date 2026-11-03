#!/usr/bin/env python3
"""Doomsday33 source-owned request/caller admission; child amounts separate."""
from pathlib import Path
import ast,json,struct,hashlib
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sha=lambda b:hashlib.sha256(b).hexdigest()
seed=ROOT/'tools/extraction/build_native_equipment_healing_proc.py';g={'__file__':str(seed),'__name__':'doom_consumer'};exec(compile(seed.read_text().split('\nfixtures =')[0],str(seed),'exec'),g)
consumer=g['fixture'];data,dis,rel,manifest=[g[k]for k in['data','dis','rel','manifest']]
entry=ROOT/'tools/extraction/build_native_equipment_healing_entry.py';e={'__file__':str(entry),'__name__':'doom_caller'};exec(compile(entry.read_text().split('\nfixtures =')[0],str(entry),'exec'),e);caller=e['window_fixture']
p=ROOT/'tools/extraction/build_native_equipment_fortitude_entry.py';tree=ast.parse(p.read_text());node=next(n for n in tree.body if isinstance(n,ast.FunctionDef)and n.name=='registration_fixture');body=ast.get_source_segment(p.read_text(),node)
for a,b in[('0x4137a60','0x4134920'),('0x4be03b8','0x4be0300'),('0x4137ab0','0x4134980'),('119','33')]:body=body.replace(a,b)
body=body.replace('v.code(0x4134920,0x5c);','v.code(0x4134920,0x6c);v.code(0x413498c,0x2b0);v.code(0x2eaccdc,0x100);v.slot(0x4be0308,0x413498c);v.slot(0x4addec8,0x2eaccdc);')
# Reuse the base consumer namespace's VM and ARM constants; no old generators run.
exec(compile(body,str(p),'exec'),g);registration=g['registration_fixture']

source=seed.read_text();node=next(n for n in ast.parse(source).body if isinstance(n,ast.FunctionDef)and n.name=='fixture');ordered=ast.get_source_segment(source,node).replace('def fixture(root_id,selector,','def ordered_fixture(root_id,other_root,selector,',1)
ordered=ordered.replace('handle(unit+0x58,context);v.w(unit+0x50,0)','handle(unit+0x58,context);v.w(unit+0x50,0)\n    second_unit,second_context,second_row=0x21d000,0x21e000,0x21f000\n    v.w(bucket+0x2c,2);handle(entries+24,second_unit);handle(second_unit+0x58,second_context);v.w(second_unit+0x50,0);v.q(second_context+0xb0,second_row);v.u.mem_write(second_row+0xb8,struct.pack("<H",33));v.q(second_context+0x48,execution)')
ordered=ordered.replace('m.reg(UC_ARM64_REG_W0,params[index])',"selected_context=m.u.reg_read(UC_ARM64_REG_X0);assert selected_context in[context,second_context];selected=rows[other_root if selected_context==second_context else root_id]['functions'][0]['parameters'];m.reg(UC_ARM64_REG_W0,selected[index])")
ordered=ordered.replace('len(requests) == int(admitted)','len(requests) == 2*int(admitted)')
ordered=ordered.replace("assert requests == [dict(childCombineId=params[0],sourceComponent=hex(component),recipient=hex(target),flagW5=1)]","assert requests == [dict(childCombineId=rows[cid]['functions'][0]['parameters'][0],sourceComponent=hex(component),recipient=hex(target),flagW5=1)for cid in[root_id,other_root]]")
ordered=ordered.replace('rootCombineId=root_id,hurt178=selector','rootCombineId=root_id,secondRootCombineId=other_root,hurt178=selector')
exec(compile(ordered,str(seed),'exec'),g)

def typed_registration():
 p=REF/'recovered/current-tutorial/lian-po-amount-methods-1028-b/schemas.json';j=json.loads(p.read_bytes());assert j['stableUsedBytes'];cls=next(c for c in j['classes']if c['className']=='SGSkill::SkillFuncHurtDelegator');m=next(m for m in cls['methods']if m['functionType']==33);assert m['methodIndex']==7 and m['callbackRva']=='0x4134980';receipts=[]
 for name in['SkillFuncHurtDelegator-method-7','SkillFuncHurtDelegator-attribute-7']:
  pair=[]
  for label in[name,'end-'+name]:
   c=next(c for c in j['captures']if c['name']==label);b=Path(c['receipt']['output']).read_bytes();assert sha(b)==c['receipt']['sha256'];pair.append(b);receipts.append(dict(name=label,receipt=c['receipt'],bytesHex=b.hex()))
  assert pair[0]==pair[1]
  if 'method' in name:assert struct.unpack_from('<Q',pair[0],104)[0]==0x72faec6000+0x4134980
  else:assert struct.unpack_from('<II',pair[0],8)==(1,33)
 return dict(family=cls['className'],method=m,manifestSha256=sha(p.read_bytes()),pairedCaptures=receipts)

if __name__=='__main__':
 profilePath=ROOT/'public/reference/native-equipment/profile.json';profile=json.loads(profilePath.read_bytes());item=next(i for i in profile['rows']if i['id']==1126);effects=[r['value']for r in item['effects']['nonzeroElements']if r['value']['dwID']in[911260,911263]];assert [(r['dwID'],r['wUniquePassiveGroup'])for r in effects]==[(911260,11261),(911263,11262)]
 decoded=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows'];raw=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes();assert sha(raw)=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052';rows={};sources=[]
 for cid,child,immediate in[(911260,911261,1),(911263,911262,0)]:
  i,r=next((i,r)for i,r in enumerate(decoded)if r['iCfgID']==cid);f=next(f for f in r['astSkillFuncInfo_bytes']['elements']if f['nSkillFuncType']==33);params=[p['iParam']for p in f['astSkillFuncParam_bytes']['elements']];assert params==[child,1]+[0]*17;assert [r[k]for k in['bAgeImmeExcute','bAgeImmeStop','bOverlayRule','iOverlayMax','iDuration']]==[immediate,0,4,1,-1];rows[cid]=dict(functions=[dict(parameters=params)]);off=152+i*1048;b=raw[off:off+1048];sources.append(dict(combineId=cid,sourceRow=i,byteOffset=off,rowSha256=sha(b),rowBytesHex=b.hex(),parameters=params,prefab=r['strIdPrefab']['text'],fields={k:r[k]for k in['bAgeImmeExcute','bAgeImmeStop','bOverlayRule','iOverlayMax','iDuration']}))
 g['rows']=rows;e['ns']['rows']=rows
 consumerCases=[consumer(cid,s)for cid in rows for s in[0,1,2,3,12,32]]+[consumer(cid,0,category=1)for cid in rows]+[consumer(cid,0,source_bucket=False,target_bucket=True)for cid in rows]+[consumer(cid,0,damage=0)for cid in rows]+[consumer(cid,0,target_type=2)for cid in rows]
 callers=[]
 for cid in rows:
  for flag,amount in[(0,66),(1,66),(0,0),(1,0)]:
   f=caller(cid,0,damage=amount,hurt138=flag);f['input'].update(hurt138=flag);callers.append(f)
  f=caller(cid,0,source_bucket=False,target_bucket=True);f['input'].update(hurt138=0);callers.append(f)
 orderedCases=[g['ordered_fixture'](a,b,0)for a,b in[(911260,911263),(911263,911260)]]
 registrations=[registration(phase)for phase in[0,1,2]];assert [len(r['calls'])for r in registrations]==[2,0,1];assert all(c['key']==33 for r in registrations for c in r['calls'])
 regions=[('whole33entryandsideguard',0x4134920,0x30c),('whole33registration',0x22cb084,0x198),('wholeordinarycaller',0x2e96ef4,0x12c),('preshieldcallerwindow',0x2fda12c,0xe0),('whole33consumer',0x2e97a20,0xd44),('cachedparameterreader',0x2eaccdc,0x100)]
 deps=[ROOT/'public/reference/native-equipment'/n for n in['healing-proc.json','healing-entry.json','proc-selector.json','fortitude-factory.json']]
 proof=dict(schemaVersion=1,authority='Original33entry/registration/consumer and pre-shieldcaller fixtures reused with authenticatedDoomsdayrootparameters; childrequest only.',nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in[profilePath,*deps]],source=dict(itemId=1126,effects=effects,tableSha256=sha(raw),rows=sources),registrationFixtures=registrations,consumerFixtures=consumerCases,callerFixtures=callers,orderedBucketFixtures=orderedCases,code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),assembly=dis(a,l))for n,a,l in regions],contract=dict(entry='33entry4134920 registerskey33 through22CB084 onphase0 andremovesonphase2; phase1skipsregistration. Additionalhelper413498C exitsforselectedParam10=0. Preparedholderbuckets/registrationstorage remainexplicitfixtures; concretegenericfactoryclosurebelongsfortitude-factory.',selector='BothrootsParam1=1 admitonlyHurt178bit0 underordinarycategories0..12. Native32-bitshiftaliases32to0; thisboundarycontrolisnotanordinarypacketclassification. Knownextra12 androotslot1/2/3 reject. Browserbasicselector0 originadmissionremainsproc-selectorpolicy.',caller='2FDA12C pre-shieldwindow invokes2E96EF4 onlywhenHurt138=0. Thatordinaryroute callsconsumerwithw6=0/sourceholder,w7=0. Recipient-ownedrootdoesnotqualify. Damageargument0 stillrequestswhenwindowisentered; noouterzero-hitadmissionisclaimed.',request='911260 requests911261 and911263 requests911262. Requestsourcecomponent isHurt40sourceActor200; recipient isoriginaltargethandle. Remainingparameterszero givecategory0/recipientdefault/notargetmask. Childdispatch usesw5=1 and returnsnoacceptedhandleinfixtures; amount/mitigation/HP isseparate.',ordering='Requestsoccurinsidepre-shieldcallerwindow beforetargetshield/HPcommit. Twooriginalconsumerfixturespreparebothunitordersandverifyrequestorderfollowspreparedbucketorder. Actualliveequipmentinsertion/birthorderingremainsseparate; reversecontrolsdisallowassumingalwayssmallercombineIDfirst.',lifecycle='911260 immediateExecute1 and911263 deferredExecute0; bothStop0/rule4/max1/−1. Sourceentry/removal andmatchingcontextownership areprovenconditionally; equipmenttransactiongroupselection, AGEbirth/refresh/Leaveordering remainrootprogram/lifecycleadmissions.'),fixtureContract=dict(actual=['wholeoriginal33entryandzeroParam10sideguard','wholeoriginal22CB084registrationguard','wholeoriginal33consumerwithliteralparameterendpoint','original2FDA12Cwindowand2E96EF4ordinarydispatch'],endpoints=['Preparedkey33holderbucketandunitcontexts; exactrowparameterssuppliedtoreaderendpoint','Childallocation/metadata/services andrequestendpoint remainboundedneutral/requestrecording admissions fromhealing-proc harness','NochildadmissionorHPresultstubclaimed'],targetCalls=0),limits=['No runtime/Game edits,newnativecollection,orwholeDoomsdaydamageclaim.','Childselectors11/10 andreceivercritical/lifesteal/armor/structurepoliciesbelongseparateproofs.','Originalconsumerallowszeroargumentandtargettype2 underzeromasks; enclosingzero-hitexecution/downstreamstructurechildacceptance areseparate.'])
 proof['typedRegistration']=typed_registration()
 out=ROOT/'public/reference/native-equipment/doomsday-proc.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),fixtures=len(consumerCases)+len(callers)+len(registrations)+len(orderedCases))))
