"""Current selected hero XP curve plus bounded original scalar consumers. No target calls."""
import json,struct,sqlite3
from pathlib import Path
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data
from native_hero_xp_fixtures import run
from native_hero_xp_query_fixtures import query
BASE=REF/'recovered/arthur-solo'
PHASES={'hu':'current-soul-level-table-header-1029-hu','hv':'current-hero-xp-header-1029-hv','hw':'current-xp-rule-unit-header-1029-hw','hx':'current-soul-level-table-full-1029-hx','hy':'current-xp-selected-25-rows-1029-hy'}
def capture(folder):
 p=BASE/folder;j=json.loads((p/'summary.json').read_text());assert j['stableUsedBytes']and j['usedMappingsEqual']and not j['frameRunning48'];assert j['frame5c']==428 and j['logical80']==28248
 for r in j['receipts']:
  f=p/(r['name']+'.bin');assert f.exists(),f;assert sha(f.read_bytes())==r['sha256'],f
 return j,dict(path=str((p/'summary.json').relative_to(REF)),sha256=sha((p/'summary.json').read_bytes()),stableUsedBytes=True,usedMappingsEqual=True,mapsEqual=j['mapsEqual'],frame5c=j['frame5c'],logical80=j['logical80'],receipts=[dict(name=r['name'],length=r['length'],sha256=r['sha256'])for r in j['receipts']])
def main():
 js={};caps={}
 for key,path in PHASES.items():js[key],caps[key]=capture(path)
 hu,hv,hw,hx,hy=[js[k]for k in PHASES]
 assert hu['registration']['registeredUniform8Match'];assert hu['registration']['fieldOffsets']==[8,12,16,20,24,32,40,42,44,48]
 full=hx['table158Header']['fullTable158'];assert full['wholeSourceEqual']and full['pairedWholeEqual'];table=Path(full['sourcePath']).read_bytes();assert sha(table)==full['sourceSHA256'];assert len(table)==22472
 scalar=hv['heroXPHeader']['heroProperty']['decodedROR13'];assert scalar==dict(level28=1,cap2c=15,XP30=0,threshold34=160,priorAggregate38=0)
 assert hv['growthGate']['rawE7']==1 and hw['sourceContextGroup']['rawE7']==1
 assert hw['xpUnitHeader']['classGetterAdmitted']and hw['xpUnitHeader']['remapFlag30']==0
 selected=hy['selectedXP25Rows'];rows=[];buffer=int(hy['table158Header']['buffer30'],16)
 assert selected['referenceCount']==25
 for r in selected['rows']:
  ptr=struct.unpack_from('<Q',bytes.fromhex(r['rawRefHex']))[0]&0xffffffffffffff;offset=ptr-buffer
  assert ptr==int(r['rawPointer'],16)and offset>=152 and offset+48<=len(table)and(offset-152)%48==0
  assert offset==r['sourceOffset']and(offset-152)//48==r['sourceRowIndex']
  raw=table[offset:offset+48];group,level,cost=struct.unpack_from('<III',raw)
  assert(group,level,cost)==(r['dwID'],r['dwLevel'],r['Exp']);assert r['wholeSourceEqual']and sha(raw)==r['currentSHA256']==r['sourceSHA256']
  rows.append(dict(sourceRowIndex=r['sourceRowIndex'],sourceOffset=offset,groupId=group,level=level,threshold=cost,rawRefHex=r['rawRefHex'],rawRowHex=raw.hex(),sha256=sha(raw)))
 assert len({r['groupId']for r in rows})==1;assert[r['level']for r in rows]==list(range(1,26))
 curve=[r['threshold']for r in rows];assert all(x>0 for x in curve);assert scalar['threshold34']==curve[scalar['level28']-1]
 deps=[]
 for path in ['public/reference/native-combat/mitigation.json','docs/native-movement-property-bridge.json']:
  deps.append(dict(path=path,sha256=sha((ROOT/path).read_bytes())))
 battle=json.loads((ROOT/deps[0]['path']).read_text());defaultCap=battle['table']['row']['iDefaultSoulLevelMax'];assert defaultCap==15
 heroTable=REF/'volume-0/02cdbf7c50706834.bin';hb=heroTable.read_bytes();heroes={}
 for i in range(struct.unpack_from('<I',hb,24)[0]):
  raw=hb[152+i*960:152+(i+1)*960];hero=struct.unpack_from('<I',raw)[0]
  if hero in[142,166,169]:
   override=struct.unpack_from('<I',raw,0x31c)[0];assert override==0
   heroes[str(hero)]=dict(sourceRowIndex=i,sourceRowSha256=sha(raw),rawMaxLevelOverride31c=override,cap=min(override or defaultCap,len(rows)))
 assert len(heroes)==3 and all(r['cap']==scalar['cap2c']for r in heroes.values());cap=scalar['cap2c']
 fixtures=[]
 for level in range(1,cap+1):
  for delta in[0,curve[level-1]-1,curve[level-1],curve[level-1]+1,sum(curve[:cap])+1]:fixtures.append(run(level,0,delta,cap,curve))
 for level,xp,delta in[(1,160,0),(1,0,180),(1,159,299),(cap,curve[cap-1],0),(cap,curve[cap-1],1),(1,150,-200),(1,160,2147483647)]:fixtures.append(run(level,xp,delta,cap,curve))
 edge=[]
 for label,level,xp,delta,preparedCap,preparedCurve in[('zero-threshold-chain',1,0,0,3,[0,0,0]),('zero-cap-threshold',3,0,0,3,[160,298,0]),('zero-cap-missing-row',1,160,0,0,[160]),('one-row-cap-zero-delta',1,160,0,1,[160])]:
  f=run(level,xp,delta,preparedCap,preparedCurve);f.update(label=label,preparedCurve=preparedCurve);edge.append(f)
 queryFixtures=[query(kind,hero,level,curve)for hero in[142,166,169]for level in range(1,cap+1)for kind in['refresh','aggregate']]
 queryFixtures += [query('refresh',169,0,curve),query('refresh',169,cap,curve,missing=True),query('aggregate',169,4,curve,missing=True)]
 rangeInputs=[('cap initialization',0x2f714a0,0xbc),('threshold refresh',0x2f71684,0xa8),('XP full prefix before scalar loop',0x2f7172c,0xc8),('scalar XP loop',0x2f717f4,0xf0),('level write then threshold refresh',0x2f723c4,0x74),('growth permission and pool response',0x2fcd504,0x250),('XP outer delta wrapper',0x2fcd8ec,0x1bc),('selected profile facade',0x2ce1020,0x90),('row lookup',0x26b02d0,0x1c4),('profile initialization',0x26b0c94,0x21c),('word decoder',0x40d46cc,12),('context growth byte',0x36a720c,8)]
 ranges=[dict(name=n,rva=hex(a),length=z,sha256=sha(data(a,z)),bytesHex=data(a,z).hex())for n,a,z in rangeInputs]
 ranges.append(dict(name='computed aggregate getter',rva='0x2f71a88',length=0x118,sha256=sha(data(0x2f71a88,0x118)),bytesHex=data(0x2f71a88,0x118).hex()))
 for r in ranges:assert sha(data(int(r['rva'],16),r['length']))==r['sha256']
 il=REF/'recovered/libil2cpp-valid.so';ib=il.read_bytes();loader=ib[0x53fb31c-0x4000:0x53fb37c-0x4000]
 methodMap=REF/'recovered/native-method-map-expanded.sqlite';db=sqlite3.connect(methodMap);method=db.execute('select type_name,name,parameter_count from methods where rva=?',(0x53fb31c,)).fetchone();db.close();assert method[:2]==('soulLvlUpDatabin','FindByKey')
 metadata=(REF/'recovered/global-metadata-o0.dat').read_bytes();typeOffset=struct.unpack_from('<I',metadata,160)[0];stringOffset=struct.unpack_from('<I',metadata,24)[0];typeRow=struct.unpack_from('<8I8i8H2I',metadata,typeOffset+13535*88);nameStart=stringOffset+typeRow[0];assert metadata[nameStart:metadata.index(0,nameStart)]==b'ResSoulLvlUpInfo' and typeRow[18]==10
 profile=dict(groupId=rows[0]['groupId'],contextSelectorRaw=hw['sourceContextGroup']['raw98GroupWord'],cap=cap,thresholds=curve,heroes=heroes)
 proof=dict(schemaVersion=1,authority='Named current table158, actual25 selected source-equal rowrefs and original scalar XP consumers. Prepared three-hero baseline, no observed XP award.',dependencies=deps,captures=caps,table=dict(nativeId=158,typeName='ResSoulLvlUpInfo',metadataTypeIndex=13535,metadataSha256=sha(metadata),sourceKey='74e5d6e686a377f4',sourceSha256=sha(table),recordSize=48,recordCount=465,fullCurrentSourceEquality=True,registeredRawOffsets=hu['registration']['candidateRawOffsets'],registeredOffsets=hu['registration']['fieldOffsets']),namedLoader=dict(type='soulLvlUpDatabin',method='FindByKey',rva='0x53fb31c',mappedMethod=list(method),methodMapSha256=sha(methodMap.read_bytes()),binarySha256=sha(ib),bytesHex=loader.hex(),sha256=sha(loader)),current=dict(hero=169,frame5c=428,logical80=28248,scalarHeader=scalar,growthE7=1,contextClassNameIndependentlyBound=False,contextSelectorRaw=profile['contextSelectorRaw'],unitEntry=3,actualClassGetter='0x26af65c',remapFlag30=0,selectedRows=rows,initializerExecutionObserved=False),heroSource=dict(nativeTableId=22,key=heroTable.stem,sha256=sha(hb),recordSize=960,heroes=heroes),profile=profile,captureHandoff=dict(path='recovered/arthur-solo/current-xp-capture-handoff-1029-hz.json',sha256=sha((REF/'recovered/arthur-solo/current-xp-capture-handoff-1029-hz.json').read_bytes())),code=ranges,scalarFixtures=fixtures,edgeFixtures=edge,queryFixtures=queryFixtures,consumer=dict(threshold='2f71684 reads encodedlevel28, calls4accb90→2ce1020→4a7de58→26b02d0 with currentlevel andActorRoot5C. Actualentry3/no-remap selectedrow+8 refreshes encoded34. Nullrow preservesoldthreshold.',cap='2f714a0 reads root358→728 table208 row1+54 default15; nonzeroHeroCfg31c overrides; unsignedmin with selectedunit rowcount. Allthree shipped overrides0 andactual169cap15.',progression='2f717f4 low32 ADD current30+delta; signedcompare with34; subtractthreshold,requestlevel+1 if<=cap,refreshthreshold before nextiteration. Onnextlevel>cap callsetter(cap),then copy refreshedthreshold34 intoXP30. Zero delta is not suppressed. Negative or wrappednegativeXP doesnotdemote orclamp here.',levelSetter='2fcd428 validHeroProperty andsource-root400 E7 gate; snapshotsHP/MP, commits2f72324 (level28 write then2f71684 thresholdrefresh), appliesexisting proportionalpool response andcallbacks. Scalar fixtures prepare unchanged rowrefresh endpoint; do not execute whole wrapper.',aggregate='2f71a88 flag0 computes currentXP30+sum(rowdwExp for levels1..L−1); utility prepares currentXP0. Flag1 cached38 route is not the utility.',initializer='26b0c94 groupedselector fromrawcontext98; nonzero selects authoredgroup. Zero gets firstrow then26b0e6c..78 stops on firstdwID mismatch, selectsfirstcontiguousgroup. Currentrawselector0 andactualrowsgroup1 remain distinct identities.',outerDelta='2fcd8ec maydoublepositiveamount fromsourceflag2ce09d4 andapplyreduction26b0790 beforetailcall4ae6de8→2f7172c. Helperacceptsalready-preparedscalarDelta, not finalnativeawardparity.'),admission=dict(current169SelectedCurve=True,threeHeroUnmodifiedSourceBaseline=True,originalScalarInstructions=True,actualNativeXpGrantObserved=False,allXpObserversAndModifiersClosed=False,poolCallbacksExecutedByHelper=False,targetCalls=0),limits=['Captures are sequential non-atomic passive reads with pairedbytes andfreshidentity/source/used-map guards; unrelatedwholemaps maydiffer. No initialization history is inferred.','Current169 selectedcurve/growth/scalars are observed; other two heroes share only the prepared unmodified source rows/defaultbattleparams/currentno-remap mode profile.','Caller admitsordinarySoulGrow, unchanged scalarXP observers and already-prepared postmodifierdelta. Extraawardmodifiers/equipment/hunter/killcredit/payout remain separate.','Helperreturns scalarstate and orderedlevelSetterRequests; caller owns source proportionalHP/MP, skillpoints and otherderivedcallbacks. Samecap request doesnot meannewlevel.','Normalprofile requirespositivecosts and1<=cap<=contiguousrowcount. Preparedzero-cost/zero-cap edgefixtures describe source boundaries, not admitted runtimeprofiles.'])
 out=ROOT/'public/reference/native-entities/hero-xp-progression.json';content=(json.dumps(proof,indent=2)+'\n').encode()
 if out.exists():assert out.read_bytes()==content,'Sealed XP proof differs; useaddendum'
 else:out.write_bytes(content)
 digest=sha(content);module='// Generated source-bound selected hero XP profile.\nexport const NATIVE_HERO_XP_SOURCE = '+json.dumps(dict(url='/reference/native-entities/hero-xp-progression.json',sha256=digest),indent=2)+' as const;\nexport const NATIVE_HERO_XP_PROFILE = '+json.dumps(profile,indent=2)+' as const;\n';(ROOT/'src/native-hero-xp-profile.ts').write_text(module)
 print(json.dumps(dict(sha256=digest,group=profile['groupId'],cap=cap,scalarFixtures=len(fixtures),edgeFixtures=len(edge),queryFixtures=len(queryFixtures))))
if __name__=='__main__':main()
