"""New passive source graph and positively bounded native request seams."""
from pathlib import Path
import ast,json,struct,math,hashlib,sqlite3,sys
from elftools.elf.elffile import ELFFile
from native_arthur_passive_fixtures import passive_amount,reduced_filter,periodic
from build_native_hou_yi_s2_slow import ROOT,REF,data
from build_native_arthur_primary_readmission import fixture as admission
from decode_age_actions import header
sha=lambda b:hashlib.sha256(b).hexdigest();O=ROOT/'public/reference/native-combat'
s=(ROOT/'tools/extraction/build_native_skill_damage_profile.py').read_text()
for n in ast.parse(s).body:
 if isinstance(n,ast.FunctionDef)and n.name in['key','value']:exec(ast.get_source_segment(s,n))
schemas={}
for p in[REF/'android-runtime/age-native-schemas/schemas.json',REF/'android-runtime/age-damage-schemas/schemas.json']:
 for c in json.loads(p.read_text())['classes']:schemas[c['eventTypeHash']]=c
programs=[]
for name in['P1','P11','P2','P1E1','P12','P1E2']:
 logical='Prefab_Characters/Prefab_Hero/166_YaSeWang/skill/'+name;k=key('/RawAssets/Shared/'+logical+'.bytes');b=(REF/'volume-0'/(k+'.bin')).read_bytes();g=header(b);tracks=[]
 for t in g['tracks']:
  schema=schemas[t['typeHash']];es=[]
  for ev in t['events']:
   ps=[]
   for q in ev['properties']:
    f=schema['properties'][q['propertyIndex']];raw=bytes.fromhex(q['rawHex']);assert raw[0]==0
    ps.append({'name':f['name'],'value':value(f['nativeValueTypeName'],raw[1:]),'propertyIndex':q['propertyIndex'],'nativeOffset':f['nativeFieldOffset'],'sourceByteOffset':q['byteOffset'],'rawHex':q['rawHex']})
   es.append({'startMs':ev['startRaw'],'durationMs':ev['durationRaw'],'properties':ps})
  tracks.append({'index':t['index'],'eventClass':schema['eventClass'],'enabled':t['enabled'],'kind':t['kind'],'conditions':t['conditions'],'flags':t['flags'],'events':es})
 programs.append({'key':k,'logicalPath':logical,'sha256':sha(b),'declaredMs':g['durationRaw'],'tracks':tracks})
tables=json.loads((REF/'recovered/tdr-decoded-candidates.json').read_text());heroTable=tables['ResHeroCfgInfo'];hero=next(r for r in heroTable['rows']if r['dwCfgID']==166);assert [hero[f'iPassiveID{i}']for i in range(1,6)]==[16600,16610,16620,0,0]
pt=json.loads((REF/'recovered/lian-po-passive-rows.json').read_text())['ResSkillPassiveCfgInfo'];ct=json.loads((REF/'recovered/boot-effect-rows.json').read_text())['ResSkillCombineCfgInfo'];records=[]
for table,ids,idfield in[(heroTable,[166],'dwCfgID'),(pt,[16600,16610,16620],'iCfgID'),(ct,[166900,166910,166920],'iCfgID')]:
 b=(REF/'volume-0'/(table['sourceKey']+'.bin')).read_bytes();assert sha(b)==table['sourceSha256']
 for cid in ids:
  i=next(i for i,r in enumerate(table['rows'])if r[idfield]==cid);offset=152+i*table['recordSize'];records.append({'id':cid,'tableKey':table['sourceKey'],'tableSha256':sha(b),'rowIndex':i,'byteOffset':offset,'rowSha256':sha(b[offset:offset+table['recordSize']]),'row':table['rows'][i]})
amounts=[{'property5Delta':v,'rawBaseline':passive_amount(v)['rawBaseline']}for v in[-2147483648,-100,-40,-39,0,1,39,40,1000,4000,2147483647]];assert all(f['rawBaseline']==100+int(f['property5Delta']*250/10000)for f in amounts)
# Reuse original setter without executing any old generator.
p=(ROOT/'tools/extraction/build_native_angela_s2_initial_control.py').read_text();ns={};exec(p[:p.index('\nfrom capstone')],ns);durations=[ns['setduration'](v)for v in[-1,1900,2000]]
folder=REF/'recovered/arthur-solo/heal-dispatch-1029-ai';summary=json.loads((folder/'summary.json').read_text());switch=(folder/'healing-selector17-dispatch.bin').read_bytes();assert sha(switch)=='7b60e11940fededfe9666b0680d4f103b02402066539e95942b4853c632ed5cc';assert 0x2feadc4+4*struct.unpack_from('<H',switch,28)[0]==0x2feb0a0
maps=sqlite3.connect('file:'+str(REF/'recovered/native-method-map-expanded.sqlite')+'?mode=ro',uri=True);method=maps.execute('select module,namespace,type_name,name,method_index,token,rva from methods where type_name=? and name=?',('skillPassiveDatabin','FindByKey')).fetchone();assert method[-1]==0x53f97f8
lib=REF/'recovered/libil2cpp-valid.so'
def il(a,n):
 with lib.open('rb')as f:
  e=ELFFile(f);s=next(s for s in e.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(n)
ranges=[(0x412aeb4,0xac),(0x4131e60,0x74),(0x412e6bc,0x34),(0x2fea76c,0x220),(0x2fea98c,0x378),(0x2fead44,0x508),(0x2fcc55c,0x68),(0x2c2e158,0x44),(0x2c57688,0x390),(0x28871a4,0x84),(0x2eae33c,0x68),(0x2eaee34,0xbc),(0x2eaf650,0xd8),(0x2eb0f6c,0xc4),(0x2d27844,0x304)]
proof={'schemaVersion':1,'authority':'Original shipped166 hero/passive/combine rows and exact full64 AGE joins, named managed table126 loader, paired passive original switch receipt and offline unchanged ARM64 arithmetic/filter/periodic/admission execution. No native calls or writes.','records':records,'programs':programs,'namedLoader':{'method':method,'rva':'0x53f97f8','nativeTableId':126,'copyBytes':184,'bytesHex':il(0x53f97f8,0x78).hex(),'sha256':sha(il(0x53f97f8,0x78)),'qualification':'Named metadata method/index plus original instructions close numeric loader126/184. Current native DataMgr126 resident bytes were not compared to packaged candidate table.'},'switch':{'rva':'0x10f9e3a','bytesHex':switch.hex(),'sha256':sha(switch),'pairedSummary':summary,'selected17Target':'0x2feb0a0'},'amountFixtures':amounts,'reducedFixtures':[reduced_filter(v)for v in[-2147483648,-1,0,1,2147483647]],'periodicFixtures':[{'accurateTiming':False,'samples':periodic(ts)}for ts in[[1,1999,2000,4001,5999,6001],[5000,5000,7000]]],'durationFixtures':durations,'admissionFixtures':[admission(cid,specs)for cid in[166910,166920]for specs in[[],[{'combineId':cid}]]],'code':[{'rva':hex(a),'length':n,'sha256':sha(data(a,n)),'bytesHex':data(a,n).hex()}for a,n in ranges],'dependencies':[{'url':'/reference/native-combat/'+n+'.json','sha256':sha((O/(n+'.json')).read_bytes())}for n in ['arthur-primary-readmission','hou-yi-passive-clock','hou-yi-passive-zero-startup','arthur-s1-charged']],'limits':['Passive event1/4 notification producers, cooldown500/2000 consumer inequality/reset and mode override/current installed passives remain unclosed. Browser must supply actual program deliveries, not invent continuous polling.','Property5 delta getter additionally includes optional override atvalidwrapperF0+300/298. Helper excludes that override and takes actual signed property5 delta; no soul-level-derived baseHP substituted.','Whole amount uses supplied native property5-delta getter; payload builderparam6/7 stores and selector17 actual target positively bound. Final healing bonuses/reduction, HP cap/dead/immunity/notification pipeline not executed.','Periodic fixture executes original entry and update with valid frequency2000 initialization and renderfalse; function dispatch recordsSSFstate0/1 rather than invokingHP effects. No skipped-window/actorpause/globalcadence claim.','Repeated base166900 rule4 lifecycle and birth/death/revive reinstall remain external; isolated manager accepts one admitted baseprogram per reset.']}
out=O/'arthur-passive.json';out.write_text(json.dumps(proof,indent=2)+'\n');(ROOT/'src/native-arthur-passive-profile.ts').write_text('export const NATIVE_ARTHUR_PASSIVE_SOURCE='+json.dumps({'url':'/reference/native-combat/arthur-passive.json','sha256':sha(out.read_bytes())})+' as const;\n');print(sha(out.read_bytes()))
