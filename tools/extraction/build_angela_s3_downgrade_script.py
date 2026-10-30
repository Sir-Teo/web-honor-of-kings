#!/usr/bin/env python3
"""Exact retained script association for the authored LOD4 beam downgrade list."""
from pathlib import Path
import json,hashlib,sqlite3,struct
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
R=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');V=REF/'volume-0';sha=lambda b:hashlib.sha256(b).hexdigest();enable_volume_variant();trees=load_packaged_type_trees(V/'7e9a5d098c1ae3fa.bin')
def load(k):
 e=UnityPy.load(str(V/(k+'.bin')));attach_packaged_type_trees(e,trees);return next(iter(e.files.values()))
f=load('3b588b958961f619');o=f.objects[-1670354370045666000];d=o.read_typetree();t=o.serialized_type;s=d['m_Script'];ex=f.externals[s['m_FileID']-1];entry=f.script_types[t.script_type_index]
assert ex.path=='unity_buildin_payload/resourcesvolumecontext.asset' and ex.guid.hex()=='00000000000000000001000000000000';assert s['m_FileID']==entry.local_serialized_file_index==1 and s['m_PathID']==entry.local_identifier_in_file==-2385859075465787650
c=sqlite3.connect(V/'catalog.sqlite');rows=c.execute('select file_key,path_id,name from objects where class_id=115 and path_id=?',(s['m_PathID'],)).fetchall();assert rows==[('852a4b0a375f5cbc',s['m_PathID'],'DowngradeSetting')]
matches=[];count=0;selected=None
for(k,)in c.execute('select distinct file_key from objects where class_id=115'):
 sf=load(k)
 for a in sf.objects.values():
  if a.class_id!=115:continue
  count+=1;x=a.read_typetree();h=bytes(x['m_PropertiesHash'][f'bytes[{i}]']for i in range(16))
  if h==t.old_type_hash:matches.append({'fileKey':k,'pathId':str(a.path_id),'className':x['m_ClassName'],'namespace':x['m_Namespace'],'assemblyName':x['m_AssemblyName']})
  if k==rows[0][0] and a.path_id==s['m_PathID']:selected={'data':x,'objectSha256':sha(a.get_raw_data()),'fileSha256':sha((V/(k+'.bin')).read_bytes())}
assert count==5419 and len(matches)==1 and matches[0]['className']=='DowngradeSetting'
meta=(REF/'recovered/global-metadata-o0.dat').read_bytes();so,sn=struct.unpack_from('<II',meta,24);ss=meta[so:so+sn];st=lambda i:ss[i:ss.index(0,i)].decode();to,tn=struct.unpack_from('<II',meta,160);types=[]
for i in range(tn//88):
 td=struct.unpack_from('<8I8i8H2I',meta,to+i*88)
 if st(td[0])=='DowngradeSetting' and st(td[1])==matches[0]['namespace']:types.append((i,td))
assert len(types)==1;i,td=types[0];io,inn=struct.unpack_from('<II',meta,168);images=[]
for j in range(inn//40):
 row=struct.unpack_from('<10I',meta,io+j*40)
 if row[2]<=i<row[2]+row[3]:images.append(st(row[0]))
assert images==[matches[0]['assemblyName']]==['Scripts.Plugins.dll']
capture=REF/'recovered/current-tutorial';fields=capture/'angela-downgrade-offsets-1028-a-fields.bin';offsets=list(struct.unpack('<7i',fields.read_bytes()));assert offsets==[24,28,32,36,40,48,56]
assert fields.read_bytes()==(capture/'angela-downgrade-offsets-1028-a-fields-end.bin').read_bytes()
registered={'typeDefinitionIndex':i,'offsets':offsets,'sourceFieldOrder':['m_downgradeTime','m_ImportanceCutDownType','m_importance','m_type','m_isSummonerSpell','m_downgradeParticleList','m_downgradeTrailList'],'particleListOffset':'0x30','trailListOffset':'0x38','captures':[{'path':str(q),'sha256':sha(q.read_bytes()),'receiptSha256':sha(q.with_suffix(q.suffix+'.json').read_bytes())}for q in [capture/'angela-downgrade-offsets-1028-a-pointer-cell.bin',fields,capture/'angela-downgrade-offsets-1028-a-pointer-cell-end.bin',capture/'angela-downgrade-offsets-1028-a-fields-end.bin']],'scope':'Tutorial after publisher7, passive registered class offsets only; beginning/end rereads identical; no current effect component identity is inferred.'}
particleList=[f'3b588b958961f619:{a["m_PathID"]}'for a in d['m_downgradeParticleList']];main='3b588b958961f619:498206015000582719';assert main not in particleList and particleList==['3b588b958961f619:8171162631153087830']
p={'schemaVersion':1,'authority':'Original retained APK6 virtual-context script pathID, unique complete properties hash and class/image association; no target operations.','component':{'identity':'3b588b958961f619:'+str(o.path_id),'fileSha256':sha((V/'3b588b958961f619.bin').read_bytes()),'objectSha256':sha(o.get_raw_data()),'serializedTypeHash':t.old_type_hash.hex(),'scriptIdRaw':t.script_id.hex(),'fields':d},'external':{'path':ex.path,'guid':ex.guid.hex(),'fileID':1,'scriptTypesLocalPathID':str(entry.local_identifier_in_file),'engineVirtualContextRemapProved':False},'script':{'matches':matches,'source':selected,'catalogMonoScriptCount':count,'uniquePropertiesHashMatch':True,'metadataTypeDefinitionIndex':i,'metadataImages':images,'metadataSha256':sha(meta)},'registeredFields':registered,'conditionalSourceCanDowngradeMain':False,'conditionalSourcePredicate':{'methodRva':'0x75af3e8','listFieldOffset':'0x30','inputParticleIdentity':main,'sourceListFilledAsAuthored':True,'nativeObjectEqualityApplied':True,'result':False,'qualification':'Prepared exact-source component/list/main identities; actual native engine virtual-context script mapping and instantiated component are still not observed.'},'authoredDowngradeParticleIdentities':particleList,'mainParticleIdentity':main,'authoredMainInDowngradeList':False,'mainCanDowngradeAtRuntime':None,'limits':['Source association is proved under exact unique pathID/hash/class/assembly; actual engine virtual-context mapping/live component is not observed.','Registered native managed offset30 is exact m_downgradeParticleList; native CanDowngrade uses that list/object equality. This establishes conditional source-list evaluation, not a current instantiated component.','Authored list membership excludes the main mesh particle, but no initialized runtime CanDowngrade value or active pool/cache is inferred.','No missing d436... file substitution, source bytes rewrite, screenshot fit or .7 prefab fallback.']}
out=R/'public/reference/native-projectiles/angela-s3-downgrade-script.json';out.write_text(json.dumps(p,indent=2)+'\n');print(out,sha(out.read_bytes()))
