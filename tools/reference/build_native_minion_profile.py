#!/usr/bin/env python3
"""Generate exact visual minion profiles from initial serialized waves.

Browser quality slot 4 is an explicit inspection/rendering choice. This does not
implement wave scheduling, reinterpret native tick units, or select live quality.
"""
import argparse,hashlib,json,re,struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]


def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()


def enums(metadata,names):
 b=metadata.read_bytes();assert struct.unpack_from('<II',b)==(0xfab11baf,29),'Expected the verified packaged IL2CPP v29 metadata'
 so,sl=struct.unpack_from('<II',b,24);to,tl=struct.unpack_from('<II',b,160);fo,fl=struct.unpack_from('<II',b,96);fd,fs=struct.unpack_from('<II',b,64);do,ds=struct.unpack_from('<II',b,72)
 def string(i):return b[so+i:b.index(0,so+i)].decode()
 def uint(p):
  n=b[p];p+=1
  if n<128:return n,p
  if n<192:return((n&63)<<8)|b[p],p+1
  if n<224:return((n&31)<<24)|(b[p]<<16)|(b[p+1]<<8)|b[p+2],p+3
  if n==240:return struct.unpack_from('<I',b,p)[0],p+4
  if n==254:return 0xfffffffe,p
  if n==255:return 0xffffffff,p
  raise ValueError(n)
 defaults={struct.unpack_from('<iii',b,o)[0]:struct.unpack_from('<iii',b,o)[1:]for o in range(fd,fd+fs,12)};out={}
 for i in range(tl//88):
  r=struct.unpack_from('<8I8i8H2I',b,to+i*88);name=string(r[0])
  if name not in names:continue
  values={}
  for fi in range(r[8],r[8]+r[18]):
   field=string(struct.unpack_from('<I',b,fo+fi*12)[0]);d=defaults.get(fi)
   if d and d[1]>=0:
    n,end=uint(do+d[1]);value=-(n>>1)-1 if n&1 else n>>1;values[field]={'value':value,'metadataFieldIndex':fi,'defaultByteOffset':do+d[1],'encodedHex':b[do+d[1]:end].hex()}
  out[name]={'typeDefinitionIndex':i,'namespace':string(r[1]),'values':values}
 assert set(out)==set(names)
 return out


def make(root,metadata):
 paths={k:root/p for k,p in {'bindings':'public/reference/native-entities/entity-bindings.json','scene':'public/reference/native-scene/config.json','entities':'public/assets/native/entities/manifest.json','renderBindings':'public/reference/native-entities/render-template-bindings.json','pathProof':'public/reference/native-actorinfo/resource-path-proof.json','animationRoots':'public/reference/native-entities/minion-animation-roots.json'}.items()}
 data={k:json.loads(p.read_text())for k,p in paths.items()};bindings=data['bindings'];scene=next(s for s in bindings['scenes']if s['sourceKey']==data['scene']['source']['sceneFileKey']);assets=data['entities']['entities'];enum=enums(metadata,['RES_SOLDIER_TYPE','RES_SOLDIER_ROUTE_TYPE']);roles={'fighter':('RES_SOLDIER_TYPE_MELEE',1),'mage':('RES_SOLDIER_TYPE_REMOTE',2)};lanes={1:('top','Top','RES_SOLDIER_ROUTE_UP'),2:('mid','Mid','RES_SOLDIER_ROUTE_MID'),3:('bottom','Bot','RES_SOLDIER_ROUTE_DOWN')}
 for _,(name,value)in roles.items():assert enum['RES_SOLDIER_TYPE']['values'][name]['value']==value
 for value,(_,_,name)in lanes.items():assert enum['RES_SOLDIER_ROUTE_TYPE']['values'][name]['value']==value
 inputs={p.relative_to(root).as_posix():sha(p)for p in paths.values()};profiles={'blue':{},'red':{}};first=[];camp_proof={};quality=4
 for team,camp,color in [('blue',1,'Blue'),('red',2,'Red')]:
  camp_scene=next(c for c in data['scene']['camps']if c['campType']==camp);actor=next(a for a in scene['actors']if a['componentPathId']==camp_scene['crystal']['actorConfigComponentPathID']);assert actor['camp']==camp
  source_paths={r['actorInfo']['text']for r in actor['organRows']};assert any(p.endswith('/Crystal_newstyle_'+color+'_Actorinfo')for p in source_paths)
  camp_proof[team]={'campType':camp,'crystalConfigId':actor['cfgId'],'componentPathId':actor['componentPathId'],'actorInfoPaths':sorted(source_paths)}
 for region in sorted(scene['soldierRegions'],key=lambda r:r['waveId']):
  wave=next(w for w in scene['reachableWaves']if w['waveId']==region['waveId']);assert wave['camp']==region['camp'];team={1:'blue',2:'red'}[wave['camp']];color=team.title();lane,literal_lane,route_enum=lanes[wave['routeType']];assert lane not in profiles[team];profile={};raw_counts={};slot_counts=[]
  for role,(role_enum,kind)in roles.items():
   rows=[];count=0
   for slot_index,soldier in enumerate(wave['soldiers']):
    for row in soldier['monsterRows']:
     if row['soldierType']==kind:
      rows.append(row);count+=soldier['dwSoldierNum'];slot_counts.append({'slotIndex':slot_index,'role':role,'cfgId':row['cfgId'],'difficulty':row['difficulty'],'count':soldier['dwSoldierNum'],'bornPositionIndex':soldier['bBornPosIdx'],'initialRandomPassiveSkillRule':soldier['dwInitRandPassSkillRule']})
   unique={(r['cfgId'],r['difficulty'],r['actorInfo']['text'])for r in rows};assert len(unique)==1,(team,lane,role,unique);row=rows[0];actor_path=row['actorInfo']['text'];assert actor_path.endswith('_5%_'+color+'_'+literal_lane+'_actorinfo'),actor_path
   lod=next(s for s in row['exactRenderTemplate']['lodSlots']if s['index']==quality);assert lod['packageObjectAvailable']and lod['template'];template=lod['template'];id=template['templateId'];asset=assets[id];assert asset['kind']=='skinned';base=paths['entities'].parent;asset_manifest=base/asset['manifest'];rig_path=base/asset['rig'];anim_path=base/asset['animations'];rig=json.loads(rig_path.read_text());roots=[n for n in rig['nodes']if n['parent']<0];assert len(roots)==1;n=roots[0];assert(n['fileKey'],n['gameObjectId'])==(lod['fileKey'],lod['rootGameObjectPathId'])
   resource=next(a for a in data['renderBindings']['actorInfos']if a['logicalActorInfoPath']==actor_path);exact_lod=next(s for s in resource['lodSlots']if s['index']==quality);assert exact_lod['exactRenderTemplate']['templateId']==id and resource['actorInfoKey']==row['exactRenderTemplate']['actorInfoKey']
   material=json.loads(asset_manifest.read_text());main=[t for m in material['materials'].values()for t in m['textures']if t['slot']=='_MainTex'];assert len(main)==1;binding=main[0];texture_path=asset_manifest.parent/binding['file'];assert sha(texture_path)==binding['sha256'];animations=json.loads(anim_path.read_text());dead=[c for c in animations['clips']if c['name']=='Dead'and c.get('file')];assert len(dead)==1;dead=dead[0];clip_path=anim_path.parent/dead['file'];clip=json.loads(clip_path.read_text());assert clip['name']=='Dead'and clip['duration']==dead['duration']and clip['duration']>0
   for p in [asset_manifest,rig_path,anim_path,texture_path,clip_path]:inputs[p.relative_to(root).as_posix()]=sha(p)
   url=lambda p:'/'+p.relative_to(root/'public').as_posix()
   proof={'camp':wave['camp'],'waveId':wave['waveId'],'regionComponentPathId':region['componentPathId'],'routeId':region['routeId'],'routeType':wave['routeType'],'routeEnum':route_enum,'soldierType':kind,'soldierTypeEnum':role_enum,'difficulty':row['difficulty'],'actorInfoPath':actor_path,'actorInfoKey':row['exactRenderTemplate']['actorInfoKey'],'renderQualitySlot':quality,'lodLogicalPath':exact_lod['logicalPath'],'lodRegistryKey':exact_lod['fullRegistryKey'],'canonicalPrefabPath':exact_lod['canonicalPath'],'rootPPtr':{'fileKey':lod['fileKey'],'gameObjectPathId':lod['rootGameObjectPathId']},'sourceHashes':{'entityManifest':sha(asset_manifest),'rig':sha(rig_path),'texture':sha(texture_path),'animations':sha(anim_path),'deadClip':sha(clip_path)},'deathClipSource':{'fileKey':dead['source']['file_key'],'pathId':str(dead['source']['path_id']),'serializedFileSha256':dead['source']['sha256'],'decodedFile':url(clip_path)}}
   animation_root=next(a for a in data['animationRoots']['templates']if (a['team'],a['lane'],a['role'])==(team,lane,role));assert animation_root['templateId']==id and animation_root['prefabRoot']==animation_root['animationOwner'] and animation_root['prefabRoot']['pathId']==lod['rootGameObjectPathId'] and animation_root['animationRootTransform']['pathId']==n['id'];proof['animationRoot']={'component':animation_root['animationComponent'],'owner':animation_root['animationOwner'],'transform':animation_root['animationRootTransform'],'relativePath':animation_root['relativeRootPath']}
   profile[role]={'templateId':id,'cfgId':row['cfgId'],'localizedName':row['localizedName']['text'],'deathClipSeconds':dead['duration'],'manifest':url(asset_manifest),'rig':url(rig_path),'texture':url(texture_path),'textureScale':[binding['scale']['x'],binding['scale']['y']],'textureOffset':[binding['offset']['x'],binding['offset']['y']],'animations':url(anim_path),'sourceProof':proof};raw_counts[role]=count
  profiles[team][lane]=profile;first.append({'team':team,'camp':wave['camp'],'lane':lane,'regionComponentPathId':region['componentPathId'],'waveId':wave['waveId'],'routeId':region['routeId'],'routeType':wave['routeType'],'rawCounts':raw_counts,'rawSlots':slot_counts,'rawTiming':{k:wave[k]for k in ['repeatNum','repeatTimeTick','startWaitTick','intervalTick','spawnInterval']},'nextWaveId':wave['nextWaveId']})
 assert all(set(v)=={'top','mid','bottom'}for v in profiles.values());provenance={'inputs':inputs,'metadataSource':{'path':str(metadata),'sha256':sha(metadata)},'sceneSourceKey':scene['sourceKey'],'campBindings':camp_proof,'qualityChoice':'Browser-selected recovered slot 4; native runtime quality is not claimed','use':'Visual model and native config identities only; current simulator spawn scheduling/counts unchanged'}
 report={'schemaVersion':1,'renderQualitySlot':quality,'provenance':provenance,'sourceEnums':enum,'profiles':profiles,'initialSerializedWaves':first,'limits':['Initial serialized wave IDs are used for profile identity; live mode selection remains separate.','Raw native counts/ticks are retained as evidence only; tick units and wave scheduler semantics are not established here.','Profile death retention uses actual decoded Dead clip duration; native controller transitions remain separate.','Browser quality slot 4 is explicit and is not asserted to be the native runtime-selected quality.']}
 module='''// Generated by tools/reference/build_native_minion_profile.py. Do not infer camp from model suffixes.\nimport type { Lane, Team } from './types';\nexport interface NativeMinionProfileEntry {\n  readonly templateId: string; readonly cfgId: number; readonly localizedName: string; readonly deathClipSeconds: number;\n  readonly manifest: string; readonly rig: string; readonly texture: string; readonly animations: string;\n  readonly textureScale: readonly number[]; readonly textureOffset: readonly number[];\n  readonly sourceProof: {\n    readonly camp: number; readonly waveId: number; readonly regionComponentPathId: string; readonly routeId: number;\n    readonly routeType: number; readonly routeEnum: string; readonly soldierType: number; readonly soldierTypeEnum: string; readonly difficulty: number;\n    readonly actorInfoPath: string; readonly actorInfoKey: string; readonly renderQualitySlot: number;
    readonly lodLogicalPath: string; readonly lodRegistryKey: string; readonly canonicalPrefabPath: string;\n    readonly rootPPtr: { readonly fileKey: string; readonly gameObjectPathId: string };\n    readonly animationRoot: { readonly component: { readonly fileKey: string; readonly pathId: string }; readonly owner: { readonly fileKey: string; readonly pathId: string }; readonly transform: { readonly fileKey: string; readonly pathId: string }; readonly relativePath: string };\n    readonly sourceHashes: Readonly<Record<string, string>>;\n    readonly deathClipSource: { readonly fileKey: string; readonly pathId: string; readonly serializedFileSha256: string; readonly decodedFile: string };\n  };\n}\nexport type NativeMinionLaneProfile = Readonly<{ fighter: NativeMinionProfileEntry; mage: NativeMinionProfileEntry }>;\nexport const NATIVE_MINION_RENDER_QUALITY_SLOT = 4 as const;\n'''
 module+='export const NATIVE_MINION_PROFILE = '+json.dumps(profiles,indent=2,ensure_ascii=False)+' as const satisfies Record<Team, Record<Lane, NativeMinionLaneProfile>>;\n'
 module+='export const NATIVE_MINION_PROFILE_PROVENANCE = '+json.dumps(provenance,indent=2,ensure_ascii=False)+' as const;\n'
 (root/'src/native-minion-profile.ts').write_text(module);target=root/'public/reference/native-entities/minion-profile.json';target.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n');print('profiles',sum(len(v)*2 for v in profiles.values()),'assetInputs',len(inputs),'rawWaveTotals',[sum(w['rawCounts'].values())for w in first])

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=ROOT);p.add_argument('--metadata',type=Path,default=Path('/Users/teodev/Developer/hok-reference/recovered/global-metadata-o0.dat'));a=p.parse_args();make(a.root.resolve(),a.metadata)
