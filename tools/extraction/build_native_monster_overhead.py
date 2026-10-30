#!/usr/bin/env python3
"""Export exact monster UI3D source profiles into an independent namespace."""
import argparse,hashlib,json,sqlite3,struct,math,xml.etree.ElementTree as ET
from pathlib import Path
import UnityPy
from PIL import Image
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import browser_safe,guid_key,hash_bytes
from qtsk_db import Database
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,default=Path('/Users/teodev/Developer/hok-reference'));a=p.parse_args();ref=a.reference;v=ref/'volume-0';r=ref/'recovered';out=Path('public/assets/native/overhead-monster');out.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def digest(b):return hashlib.sha256(b).hexdigest()
def loadj(p):return json.loads(p.read_bytes())
def finite(d):
 if isinstance(d,float)and not math.isfinite(d):return {'$nonFiniteFloat':'NaN'if math.isnan(d)else '+Infinity'if d>0 else '-Infinity'}
 if isinstance(d,dict):return {k:finite(v)for k,v in d.items()}
 if isinstance(d,list):return [finite(x)for x in d]
 return d
def write(p,d):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(finite(browser_safe(d)),indent=2,ensure_ascii=False,allow_nan=False)+'\n')
f32=lambda n:struct.unpack('<f',struct.pack('<f',n))[0]
enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');conn=sqlite3.connect(v/'catalog.sqlite');scripts={p:n for p,n in conn.execute("select path_id,name from objects where type='MonoScript'")};cache={};sources={}
def file(k):
 p=v/(k+'.bin');return p if p.exists()else ref/'volume-0-current'/(k+'.bin')
def load(k):
 if k not in cache:
  env=UnityPy.load(str(file(k)));attach_packaged_type_trees(env,trees);cache[k]=next(iter(env.files.values()));sources[k]=sha(file(k))
 return cache[k]
def resolve(k,ptr):
 f=load(k);nk=guid_key(f.externals[int(ptr['m_FileID'])-1].guid)if int(ptr['m_FileID'])else k;return nk,load(nk).objects[int(ptr['m_PathID'])]
registry={x.key:bytes(x.value)for x in Database(v/'d9a717596b9b9855.bin').records()};constants=loadj(r/'overhead-prefab-constants.json');baseline=loadj(Path('public/reference/native-hud-overhead/profiles.json'));atlas=baseline['atlas'];regions={x['native']['Name']:x for x in atlas['regions']};atlasPath=Path('public'+atlas['png']['url']);assert sha(atlasPath)==atlas['png']['sha256'];im=Image.open(atlasPath);sprites={}
def sprite(n):
 if n not in sprites:
  rg=regions[n];uv=rg['native'];rect=[round(x)for x in rg['topLeftTextureBounds']];assert all(abs(x-y)<1e-4 for x,y in zip(rg['topLeftTextureBounds'],rect));crop=im.crop(rect);w,h=crop.size;cs={c:(round(uv[c]['x']*im.width)-rect[0],round((1-uv[c]['y'])*im.height)-rect[1])for c in ['uvTL','uvTR','uvBL','uvBR']}
  if cs=={'uvTL':(0,0),'uvTR':(w,0),'uvBL':(0,h),'uvBR':(w,h)}:orientation='identity'
  elif cs=={'uvTL':(w,0),'uvTR':(w,h),'uvBL':(0,0),'uvBR':(0,h)}:crop=crop.transpose(Image.Transpose.ROTATE_90);orientation='exactUVQuarterTurnCCW'
  else:raise ValueError((n,cs))
  assert crop.size==(uv['width'],uv['height']);path=out/(n+'.png');crop.save(path);sprites[n]={'name':n,'atlasUV':{c:uv[c]for c in ['uvTL','uvTR','uvBL','uvBR']},'sourceRotation':uv['rotate'],'topLeftAtlasRect':rect,'png':{'url':'/assets/native/overhead-monster/'+path.name,'width':crop.width,'height':crop.height,'sha256':sha(path),'orientation':orientation}}
 return sprites[n]
meta=(r/'global-metadata-o0.dat').read_bytes();fieldDefaultOffset,fieldDefaultLen=struct.unpack_from('<II',meta,64);defaultData=struct.unpack_from('<I',meta,72)[0];defaultOffsets={f:d for f,t,d in struct.iter_unpack('<iii',meta[fieldDefaultOffset:fieldDefaultOffset+fieldDefaultLen])}
def verify_constant(c):
 at=defaultData+defaultOffsets[c['fieldIndex']];length=meta[at];assert length<128 and length%2==0;assert meta[at+1:at+1+(length>>1)].decode()==c['path']
canonical='HOK/Common/UI3D/Battle/BloodHud_PVE_Boss';full=hash_bytes(canonical.lower().encode());rv=registry[bytes.fromhex(full)];constants.append({'field':'HUD_BLOOD_PVE_BOSS','fieldIndex':325103,'path':'UI3D/Battle/BloodHud_PVE_Boss.prefab','oracles':[{'canonicalPath':canonical,'full64Key':full,'fileKey':rv[:8].hex(),'pathId':str(struct.unpack('<q',rv[8:])[0])}]})
profiles={}
for pk,ht,field,key in [('7',7,'HUD_BLOOD_MONSTER_SMALL_PREFAB','e93403e59bd131be'),('8',8,'HUD_BLOOD_MONSTER_BIG_PREFAB','df6f36fd6d2a439d'),('4:soulGrow',4,'HUD_BLOOD_MONSTER_BOSS_PREFAB','35f22d72c79d3be8'),('4',4,'HUD_BLOOD_PVE_BOSS','3bb68ea0092af9d6')]:
 constant=next(x for x in constants if x['field']==field);verify_constant(constant);assert len(constant['oracles'])==1;oracle=constant['oracles'][0];assert oracle['fileKey']==key;reg=registry[bytes.fromhex(hash_bytes(oracle['canonicalPath'].lower().encode()))];assert reg[:8].hex()==key and str(struct.unpack('<q',reg[8:])[0])==oracle['pathId'];f=load(key);objects=[]
 for ordinal,obj in enumerate(f.objects.values()):
  d=obj.read_typetree();objects.append({'ordinal':ordinal,'pathId':str(obj.path_id),'type':obj.type.name,'script':scripts.get(d.get('m_Script',{}).get('m_PathID')),'data':d,'objectSha256':digest(obj.get_raw_data()),'rawSerializedHex':obj.get_raw_data().hex()})
 objects=browser_safe(objects);gos={x['pathId']:x for x in objects if x['type']=='GameObject'};ts={x['pathId']:x for x in objects if x['type']=='Transform'};gt={x['data']['m_GameObject']['m_PathID']:x for x in ts.values()};nodes=[]
 for obj in objects:
  if obj['script']!='Sprite3D':continue
  d=obj['data'];g=gos[d['m_GameObject']['m_PathID']];chain=[];t=gt[g['pathId']]
  while t:
   gd=gos[t['data']['m_GameObject']['m_PathID']]['data'];chain.append({'name':gd['m_Name'],'active':gd['m_IsActive'],'transformPathId':t['pathId'],**{n:t['data'][n]for n in ['m_LocalPosition','m_LocalScale','m_LocalRotation']}});t=ts.get(t['data']['m_Father']['m_PathID'])
  chain.reverse();ak,ao=resolve(key,d['m_atlas']);assert ak==atlas['source']['fileKey']and str(ao.path_id)==atlas['source']['pathId'];pos=[0.,0.,0.];sc=[1.,1.,1.]
  for i,t in enumerate(chain):
   assert t['m_LocalRotation']=={'x':0.,'y':0.,'z':0.,'w':1.}
   for j,ax in enumerate('xyz'):
    if i:pos[j]+=t['m_LocalPosition'][ax]*sc[j]
    sc[j]*=t['m_LocalScale'][ax]
  sp=sprite(d['m_spriteName']);typ=d['m_sizeType'];pix={'width':d['m_customizedPixelWidth'],'height':d['m_customizedPixelHeight']}if typ==1 else {'width':sp['png']['width'],'height':sp['png']['height']}if typ==0 else None
  wh=[f32(pix[n]*f32(100/1080))if pix else d['m_customizedWorld'+n.title()]for n in ['width','height']];wh=[wh[i]*sc[i]for i in range(2)];ha=d['m_alignHoriontal'];va=d['m_alignVertical'];rect={'x':pos[0]-[0,.5,1][ha]*wh[0],'y':pos[1]-[1,.5,0][va]*wh[1],'width':wh[0],'height':wh[1]}
  name=g['data']['m_Name'];role='background'if name=='BloodHud'and len(chain)==2 else 'hp'if name=='Fore'and len(chain)==2 else 'other'
  nodes.append({'role':role,'name':name,'pathId':obj['pathId'],'objectSha256':obj['objectSha256'],'ancestorChain':chain,'serializedFields':d,'serializedActive':all(t['active']for t in chain),'componentEnabled':bool(d['m_Enabled']),'rootRelativePosition':dict(zip('xyz',pos)),'ancestorScale':dict(zip('xyz',sc)),'activeNativePixelSize':pix,'rootRelativeWorldRect':rect,'sprite':sp})
 assert sum(x['role']=='background'for x in nodes)==sum(x['role']=='hp'for x in nodes)==1
 profiles[pk]={'hudType':ht,'constant':constant,'registryValueHex':reg.hex(),'sourceFileKey':key,'sourceFileSha256':sources[key],'nodes':nodes,'selectionEstablished':True,'selection':'Conditional ordinary route; boss requires explicit IsSoulGrow/MengJing gates; no current battle selection observation.'}
 sourceout=out/(key+'.prefab.json');write(sourceout,{'sourceFileKey':key,'sourceFileSha256':sources[key],'objects':objects});profiles[pk]['rawPrefab']={'url':'/assets/native/overhead-monster/'+sourceout.name,'sha256':sha(sourceout)}
actors={};dependencies=[]
for namespace,fn in [('primary','public/reference/native-jungle-config/configured-actors.json'),('alternate','public/reference/native-jungle-combat/alternate/behaviors.json')]:
 p=Path(fn);d=loadj(p);dependencies.append({'path':'/'+str(p.relative_to('public')),'sha256':sha(p)});rows=d['profiles']if namespace=='primary'else d['actors'];actors[namespace]={}
 for k,row in rows.items():
  if 'actorInfoKey'not in row:actors[namespace][k]={'resolved':False,'reason':'Source ActorInfo unresolved.'};continue
  u=row.get('actorInfoUrl')or (row.get('configuredShape')or{}).get('actorInfoUrl');expected=row.get('actorInfoSha256')or (row.get('configuredShape')or{}).get('actorInfoSha256');
  if not u:actors[namespace][k]={'resolved':False,'reason':'Source ActorInfo unresolved.','actorInfoKey':row.get('actorInfoKey')};continue
  p=Path('public'+u);assert sha(p)==expected;xml=ET.fromstring(p.read_bytes());ht=int(xml.findtext('HudType'));height=int(xml.findtext('hudHeight'));sc={ax:int(xml.find('hudScale').findtext(ax))for ax in 'xyz'};assert ht in [4,7,8]
  actors[namespace][k]={'resolved':True,'cfgId':row['cfgId'],'difficulty':row['difficulty'],'actorInfoKey':row['actorInfoKey'],'actorInfoUrl':u,'actorInfoSha256':expected,'hudType':ht,'hudHeightRaw':height,'hudHeightWorld':f32(height*f32(.001)),'hudScaleRaw':sc,'hudScale':{ax:f32(n*f32(.001))for ax,n in sc.items()},'profileKey':str(ht)if ht!=4 else None,'candidateProfileKeys':[str(ht)]if ht!=4 else ['4','4:soulGrow'],'profileSelectionEstablished':True,'runtimeProfileObserved':False}
# Capture selected source code afresh, with ELF byte offsets and disassembly.
binpath=r/'libil2cpp-valid.so';methods=[]
with binpath.open('rb')as bf:
 elf=ELFFile(bf)
 for start,n,name in [(0x68c7c40,0x1a8,'CreateHUDPrefab selector'),(0x68783cc,0xd0,'ScaleSoldierBloodBar type admission'),(0x6877e84,0xfc,'ScaleOrganBloodBar type admission'),(0x687a58c,0x1c0,'ShowMonsterHud'),(0x68c753c,0x30,'IsMonsterHud/IsMonsterBossHud'),(0x46c4900,0x50,'Generic virtual dispatch'),(0x6988978,0x38,'CLevelContext.IsSoulGrow/IsMengJingZhouHuiMap'),(0xcc43a90,8,'String.get_Length'),(0xcc44544,0x48,'String.get_Chars')]:
  seg=next(s for s in elf.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=start<start+n<=s['p_vaddr']+s['p_filesz']);off=seg['p_offset']+start-seg['p_vaddr'];bf.seek(off);b=bf.read(n);methods.append({'name':name,'rva':hex(start),'length':n,'sourceFileOffset':off,'sha256':digest(b),'bytesHex':b.hex(),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN).disasm(b,start)]})
 start=0x15cece8;seg=next(s for s in elf.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=start<start+16<=s['p_vaddr']+s['p_filesz']);bf.seek(seg['p_offset']+start-seg['p_vaddr']);jump=bf.read(16)
bossMethodOffset=struct.unpack_from('<I',meta,48)[0]+232802*32;bossMethod=struct.unpack_from('<6I4H',meta,bossMethodOffset);metaStrings=struct.unpack_from('<I',meta,24)[0];assert meta[metaStrings+bossMethod[0]:meta.index(0,metaStrings+bossMethod[0])].decode()=='IsSoulGrow'and bossMethod[1]==42263 and bossMethod[-2]==221
mirrorEnum=[]
for fi,name in enumerate(['None','SplitHorizontal','SplitVertical','SplitQuarter','FlipHorizontal','FlipVertical','FlipHorizontalAndVertical'],249312):
 fieldOffset=struct.unpack_from('<I',meta,96)[0]+fi*12;fieldNameOffset=struct.unpack_from('<I',meta,fieldOffset)[0]+metaStrings;assert meta[fieldNameOffset:meta.index(0,fieldNameOffset)].decode()==name;at=defaultData+defaultOffsets[fi];encoded=meta[at];assert encoded<128 and encoded%2==0;mirrorEnum.append({'fieldIndex':fi,'name':name,'value':encoded>>1,'encodedDefaultByte':encoded})
assert [x['value']for x in mirrorEnum]==list(range(7))
captureDir=r/'arthur-solo/current-il-hud-literal-strings-1029-gi';capturePath=captureDir/'summary.json';capture=loadj(capturePath);assert capture['stableUsedBytes']and capture['usedMappingsEqual']and not capture['changedRanges'];literals=capture['ilLiteralSlots']['strings'];expected={'0xf2dbbe0':'UI3D/Battle/BloodHud_Monster_Small.prefab','0xf2dbbc8':'UI3D/Battle/BloodHud_Monster_Big.prefab','0xf2dbbd0':'UI3D/Battle/BloodHud_Monster_Boss.prefab','0xf2dbc00':'UI3D/Battle/BloodHud_PVE_Boss.prefab','0xf2dbbd8':'UI3D/Battle/BloodHud_Monster_Boss_MJ.prefab'}
for x in literals:
 assert x['className']=='String'and x['value']==expected[x['slotRVA']];raw=bytes.fromhex(x['charsRawHex']);assert digest(raw)==x['charsSHA256']and raw.decode('utf-16le')==x['value']and len(raw)==x['length']*2
for receipt in capture['receipts']:
 rp=captureDir/(receipt['name']+'.bin');assert sha(rp)==receipt['sha256']and rp.stat().st_size==receipt['length']
literalProof={'summaryPath':str(capturePath),'summarySha256':sha(capturePath),'ilBias':capture['ilLiteralSlots']['ilBias'],'strings':literals,'receipts':capture['receipts'],'stableUsedBytes':True,'usedMappingsEqual':True,'wholeMapsEqual':capture['mapsEqual'],'scope':'Five current source literals only; no active HUD selection/history or visibility observation.'}
result={'schemaVersion':1,'sourceVersion':baseline['apkVersion'],'apkSha256':baseline['apkSha256'],'authority':'Exact static ActorInfo HudType and resource registry joins, serialized monster UI3D geometry and original source branch evidence. No live monster HUD observation.','actors':actors,'profiles':profiles,'sprites':sprites,'dependencies':dependencies+[{'path':'/reference/native-hud-overhead/profiles.json','sha256':sha(Path('public/reference/native-hud-overhead/profiles.json'))},{'path':'/reference/native-hud-overhead/projection-policy.json','sha256':sha(Path('public/reference/native-hud-overhead/projection-policy.json'))},{'path':'/reference/native-hud-overhead/nonhero-policy.json','sha256':sha(Path('public/reference/native-hud-overhead/nonhero-policy.json'))}],'sourceFiles':sources,'extractionSources':{'registrySha256':sha(v/'d9a717596b9b9855.bin'),'typeTreeSha256':sha(v/'7e9a5d098c1ae3fa.bin'),'globalMetadataSha256':sha(r/'global-metadata-o0.dat'),'constantCaptureSha256':sha(r/'overhead-prefab-constants.json')},'sourceBinarySha256':sha(binpath),'methods':methods,'helper':{'path':'src/native-monster-overhead-selection.ts','sha256':sha(Path('src/native-monster-overhead-selection.ts'))},'literalProof':literalProof,'mirrorEnum':{'typeDefinitionIndex':30304,'values':mirrorEnum},'bossVirtualGate':{'typeDefinitionIndex':42263,'methodIndex':232802,'methodName':'CLevelContext.IsSoulGrow','slot':221,'metadataRecordHex':meta[struct.unpack_from('<I',meta,48)[0]+232802*32:struct.unpack_from('<I',meta,48)[0]+232803*32].hex()},'jumpTable':{'rva':hex(start),'bytesHex':jump.hex(),'targets':{str(i):hex(0x68c7a9c+x*4)for i,x in enumerate(jump)}},'hudTypeRecognition':{'consumer':'HudComponent3DMoba5v5.IsMonsterHud0x68c753c','formula':'uint32(HudType-4)<5 && ((0x19 >> (HudType-4)) & 1)','types':[4,7,8]},'campSpritePolicy':{'consumer':'InitOherHudUI0x6879560','replacementHudTypeMask':'0x3646','monsterTypesExcluded':[4,7,8],'rule':'No enemy/self substring rewrite admitted for these types.'},'projection':{'ordinaryOrthographicSize':50,'pixelToWorld':f32(100/1080),'screenPixelsPerNativePixel':'viewportHeight/1080','customScaleRequired':1},'limits':['Code-slot mapping is corroborated by paired typed String reads; this establishes source literals, not an active HUD selection or visible monster bar.','HudType4 chooses Monster_Boss_MJ for MengJing, otherwise Monster_Boss for IsSoulGrow true or PVE_Boss for false. MengJing prefab is not exported. All profiles exclude outer custom overrides and special cfg53300. Current mode selection unobserved.','Serialized node activity is authored state; ShowMonsterHud and other source visibility consumers can change it. Wounded visibility lifecycle is separate.','ActorInfo hudScale is retained; ScaleSoldierBloodBar admits1/12/13 and ScaleOrganBloodBar2/6, not these monster types. No arbitrary monster scale multiplication.','Big and PVE_Boss backgrounds use Sliced1 and SplitHorizontal1; SoulGrow Monster_Boss background uses Simple0 and SplitHorizontal1. Generic stretched-PNG rendering is not an exact substitute. All fields are preserved.','No shield/endurance/punish/deduction animation/material/render lifecycle simulation is supplied. All Sprite3D nodes and complete prefab objects are exported as source.','Unresolved16410 remains unresolved; no difficulty remapping or soldier alias.']}
proof=Path('public/reference/native-hud-overhead/monster-policy.json');write(proof,result);compact={k:result[k]for k in ['actors','profiles','projection']};Path('src/native-monster-overhead-profile.ts').write_text('// Generated by tools/extraction/build_native_monster_overhead.py. Conditional static source profiles.\nexport const NATIVE_MONSTER_OVERHEAD_PROFILE = '+json.dumps(browser_safe(compact),ensure_ascii=False,indent=2)+' as const;\n');print(json.dumps({'proofSha256':sha(proof),'actors':{n:len(x)for n,x in actors.items()},'sprites':len(sprites)}))
