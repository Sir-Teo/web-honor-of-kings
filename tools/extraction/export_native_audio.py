#!/usr/bin/env python3
"""Extract exact Hou Yi Wwise bank media and source-proven event links.

Uses a caller-provided vgmstream decoder for Wwise Vorbis. ww2ogg alone does
not preserve duration here (observed granule/sample mismatch), so it is not a
valid output path. This exports source media, not a Wwise engine simulator.
"""
import argparse,hashlib,json,os,re,struct,subprocess,wave,xml.etree.ElementTree as ET
from pathlib import Path
from decode_resource_path_registry import decode
from native_audio_dsp_fields import dsp_fields

def sha(data):return hashlib.sha256(data).hexdigest()
def fnv(name):
    value=2166136261
    for byte in name.lower().encode('utf-8'):value=((value*16777619)&0xffffffff)^byte
    return value

def chunks(data,start):
    result={};position=start
    while position<len(data):
        if position+8>len(data):raise ValueError('truncated chunk header')
        tag=data[position:position+4].decode('ascii');size=struct.unpack_from('<I',data,position+4)[0]
        if position+8+size>len(data):raise ValueError(f'truncated {tag}')
        if tag in result:raise ValueError('duplicate chunk')
        result[tag]=(position+8,size);position+=8+size
    if position!=len(data):raise ValueError('bank EOF mismatch')
    return result

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--volume',type=Path,required=True);p.add_argument('--work',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--decoder',type=Path,required=True);p.add_argument('--decoder-library-path');p.add_argument('--wwiser',type=Path,required=True);p.add_argument('--hero',choices=['hou-yi','arthur','cai-wen-ji','mei-lin'],default='hou-yi');p.add_argument('--registry-volume',type=Path);p.add_argument('--event-source-volume',type=Path);p.add_argument('--resource-version',default='12.1.1.6');p.add_argument('--url-prefix',default='/assets/native/audio/');p.add_argument('--bank-kind',choices=['SFX','VO'],default='SFX');p.add_argument('--language',default='');args=p.parse_args()
    source_name={'hou-yi':'HouYi','arthur':'YaSeWang','cai-wen-ji':'CaiWenJi','mei-lin':'MeiLin'}[args.hero];bank_name='Hero_'+source_name+'_'+args.bank_kind;registry_volume=args.registry_volume or args.volume;event_volume=args.event_source_volume or registry_volume
    args.work.mkdir(parents=True,exist_ok=True);args.output.mkdir(parents=True,exist_ok=True)
    registry_path=registry_volume/'52cbb8a240b51faf.bin';registry=decode(registry_path.read_bytes())
    logical='RawAssets/HOK/Common/Sound/Android_LOD3_PCK/'+(args.language+'/'if args.language else '')+bank_name+'.pck';row=next(x for x in registry['files']if x['path']==logical)
    carrier=(args.volume/(row['key']+'.bin')).read_bytes();assert carrier[:4]==b'AKPK'
    # Observed package has one bank entry; bounds/name-ID are independently checked.
    header_size,version,language_size,bank_table_size,stream_table_size,external_size=struct.unpack_from('<6I',carrier,4)
    assert version==1 and language_size in(16,28) and (bank_table_size,stream_table_size,external_size)==(24,4,4)
    count,bank_id,alignment,bank_size,bank_offset,language=struct.unpack_from('<6I',carrier,28+language_size)
    assert count==1 and bank_offset==header_size+8 and bank_offset+bank_size==len(carrier)
    assert bank_id==fnv(bank_name)
    bank=carrier[bank_offset:];bank_path=args.work/(bank_name+'.bnk');bank_path.write_bytes(bank)
    spans=chunks(bank,0);didx,didx_size=spans['DIDX'];data,data_size=spans['DATA'];assert didx_size%12==0
    env=os.environ.copy()
    if args.decoder_library_path:env['DYLD_LIBRARY_PATH']=args.decoder_library_path
    media=[]
    for position in range(didx,didx+didx_size,12):
        media_id,offset,size=struct.unpack_from('<3I',bank,position);assert offset+size<=data_size
        wem=bank[data+offset:data+offset+size];assert wem[:4]==b'RIFF'and struct.unpack_from('<I',wem,4)[0]+8==len(wem)
        wem_path=args.work/f'{args.hero}-{media_id}.wem';wem_path.write_bytes(wem)
        filename=f'{args.hero}-{media_id}.wav';wav_path=args.output/filename
        process=subprocess.run([str(args.decoder),'-i','-o',str(wav_path),str(wem_path)],env=env,capture_output=True,text=True)
        if process.returncode:raise RuntimeError(process.stderr+process.stdout)
        with wave.open(str(wav_path))as sound:rate=sound.getframerate();channels=sound.getnchannels();frames=sound.getnframes();width=sound.getsampwidth()
        # Wwise Vorbis fmt-size0x42 stores original sample count at fmtData+0x18.
        riff=chunks(wem,12);fmt,fmt_size=riff['fmt '];source_frames=struct.unpack_from('<I',wem,fmt+0x18)[0]
        if frames!=source_frames:raise ValueError(f'sample count mismatch {media_id}: {frames}!={source_frames}')
        media.append({'mediaId':media_id,'file':filename,'url':args.url_prefix.rstrip('/')+'/'+filename,'sha256':sha(wav_path.read_bytes()),'sourceWemSha256':sha(wem),'sourceBankDataOffset':data+offset,'sourcePackageOffset':bank_offset+data+offset,'sourceBytes':size,'sampleRate':rate,'channels':channels,'samples':frames,'sampleWidthBytes':width,'duration':frames/rate})
    subprocess.run(['python3',str(args.wwiser),'-d','xml',str(bank_path)],check=True,capture_output=True,text=True)
    xml_path=bank_path.with_suffix('.bnk.xml');root=ET.parse(xml_path).getroot();items=root.find("./object[@name='HircChunk']/list")
    objects={}
    for obj in items:
        ident=obj.find("field[@name='ulID']")
        if ident is None:ident=obj.find("field[@name='ulStateID']")
        if ident is None:raise ValueError('unidentified bank HIRC node')
        objects[int(ident.get('value'))]=obj
    events={key:o for key,o in objects.items()if o.get('name')=='CAkEvent'}
    init_info=None;init_global_settings=[];init_ids=set()
    init_row=next((x for x in registry['files']if x['path']=='RawAssets/HOK/Common/Sound/Android_LOD3_PCK/Init.pck'),None)
    if init_row is not None and (registry_volume/(init_row['key']+'.bin')).exists():
        init_carrier=(registry_volume/(init_row['key']+'.bin')).read_bytes()
        assert init_carrier[:4]==b'AKPK'
        init_offset=struct.unpack_from('<I',init_carrier,60)[0]
        init_bank=init_carrier[init_offset:];chunks(init_bank,0)
        init_path=args.work/'Init.bnk';init_path.write_bytes(init_bank)
        subprocess.run(['python3',str(args.wwiser),'-d','xml',str(init_path)],check=True,capture_output=True,text=True)
        init_root=ET.parse(init_path.with_suffix('.bnk.xml')).getroot();init_items=init_root.find("./object[@name='HircChunk']/list")
        for obj in init_items:
            ident=obj.find("field[@name='ulID']")
            if ident is None:ident=obj.find("field[@name='ulStateID']")
            if ident is None:raise ValueError('unidentified Init HIRC node')
            ident=int(ident.get('value'))
            if ident in objects:raise ValueError('unexpected cross-bank HIRC collision')
            objects[ident]=obj;init_ids.add(ident)
        init_info={'logicalPath':init_row['path'],'packageKey':init_row['key'],'packageSha256':sha(init_carrier),'bankSha256':sha(init_bank),'nodes':len(init_ids),'resourceVersion':'12.1.1.6 built-in source'}
        init_global_settings=[element for element in init_root if element.get('name')not in ['BankHeader','HircChunk']]

    # Only actual length-prefixed source strings qualify as named-event evidence.
    names={}
    for path in event_volume.glob('*.bin'):
        raw=path.read_bytes()
        needle=('Play_'+source_name).encode()
        if needle.lower()not in raw.lower():continue
        for match in re.finditer(re.escape(needle),raw,re.I):
            if match.start()<4:continue
            length=struct.unpack_from('<I',raw,match.start()-4)[0]
            if not 10<=length<=200 or match.start()+length>len(raw):continue
            value=raw[match.start():match.start()+length]
            if not re.fullmatch(rb'[A-Za-z0-9_]+',value):continue
            name=value.decode();names.setdefault(name,[]).append({'fileKey':path.stem,'fileSha256':sha(raw),'offset':match.start(),'length':length})
    def refs(obj,name):return[int(field.get('value'))for field in obj.findall(f".//field[@name='{name}']")]
    def walk(object_id,seen=None):
        seen=set()if seen is None else seen
        if object_id in seen:return[]
        seen.add(object_id);obj=objects.get(object_id)
        if obj is None:return[]
        values=refs(obj,'sourceID')
        for child in refs(obj,'ulChildID'):values+=walk(child,seen)
        return sorted(set(values))
    links=[]
    for name,evidence in sorted(names.items()):
        event_id=fnv(name)
        if event_id not in events:continue
        actions=refs(events[event_id],'ulActionID');targets=[];sources=[];play_sources=[];action_types=[]
        for action in actions:
            action_obj=objects[action];target=refs(action_obj,'idExt');targets+=target
            codes=refs(action_obj,'ulActionType');action_types.append({'id':action,'type':action_obj.get('name'),'code':codes[0]if codes else None})
            for object_id in target:
                affected=walk(object_id);sources+=affected
                if action_obj.get('name')=='CAkActionPlay':play_sources+=affected
        sources=sorted(set(sources));resident_ids={x['mediaId']for x in media};missing_media=sorted(set(sources)-resident_ids)
        links.append({'name':name,'eventId':event_id,'nameHashAlgorithm':'Wwise FNV-1 lowercase ASCII','nameSources':evidence,'actions':actions,'actionTypes':action_types,'targets':targets,'mediaIds':sources,'playMediaIds':sorted(set(play_sources)),'externalMediaIds':missing_media,'availableMediaIds':sorted(set(sources)&resident_ids),'note':'Multiple media IDs may be random/sequence children; this list is not a playback schedule.'})
    # Preserve all HIRC node policy/properties and parent/bus links. Defaults
    # absent from the serialized bank stay absent; do not invent gain/delay.
    def field(obj,name):
        item=obj.find(f".//field[@name='{name}']")
        return None if item is None else {'value':item.get('value'),'format':item.get('valuefmt'),'offset':int(item.get('offset'))if item.get('offset')else None}
    def tree(element):
        result={key:value for key,value in element.attrib.items()if key in ('name','type','value','valuefmt','offset','count','index')}
        if len(element):result['children']=[tree(child)for child in element]
        return result
    graph={}
    for object_id,obj in objects.items():
        props=[]
        for bundle in obj.findall(".//object[@name='AkPropBundle']"):
            prop=bundle.find("field[@name='pID']")
            if prop is not None:props.append({'id':int(prop.get('value')),'name':prop.get('valuefmt'),'values':[{k:v for k,v in value.attrib.items()if k in ('name','type','value','valuefmt','offset')}for value in bundle if value.tag=='field'and value is not prop]})
        playlist=[]
        for item in obj.findall(".//list[@name='pItems']/object"):
            child=field(item,'ulPlayID');weight=field(item,'weight')
            if child is not None:playlist.append({'child':int(child['value']),'weight':None if weight is None else int(weight['value'])})
        rtpc=[tree(item)for item in obj.findall(".//object[@name='RTPC']")]
        graph[str(object_id)]={'type':obj.get('name'),'sourceBank':'Init'if object_id in init_ids else bank_name,'fxIds':[int(x.get('value'))for x in obj.findall(".//field[@name='fxID']")if x.get('type')=='tid'],'pluginId':field(obj,'fxID')if obj.get('name')in['CAkFxCustom','CAkFxShareSet']else None,'pluginParameters':{name:field(obj,name)for name in ['fFullbandGain','fLFEGain']if field(obj,name)is not None},'stateGroupCount':field(obj,'ulNumStateGroups'),'statePropertyCount':field(obj,'ulNumStateProps'),'parent':field(obj,'DirectParentID'),'overrideBus':field(obj,'OverrideBusId'),'mediaId':field(obj,'sourceID'),'actionType':field(obj,'ulActionType'),'target':field(obj,'idExt'),'children':refs(obj,'ulChildID'),'properties':props,'policy':{name:field(obj,name)for name in ['sLoopCount','sLoopModMin','sLoopModMax','fTransitionTime','fTransitionTimeModMin','fTransitionTimeModMax','wAvoidRepeatCount','eTransitionMode','eRandomMode','eMode','_bIsUsingWeight','bResetPlayListAtEachPlay','bIsRestartBackward','bIsContinuous','bIsGlobal','u16MaxNumInstance','eBelowThresholdBehavior','eFadeCurve']if field(obj,name)is not None},'playlist':playlist,'rtpc':rtpc,'sourceTree':tree(obj)}
        graph[str(object_id)].update(dsp_fields(obj,init_bank if object_id in init_ids else bank))
    external_media=sorted({id for event in links for id in event['externalMediaIds']})
    plan={'schema':1,'externalMediaIds':external_media,'init':init_info,'initGlobalSettings':[tree(x)for x in init_global_settings],'bankId':bank_id,'bankSha256':sha(bank),'events':links,'nodes':graph,'externalBusIds':sorted({int(x['overrideBus']['value'])for x in graph.values()if x['overrideBus']is not None and int(x['overrideBus']['value'])not in objects and int(x['overrideBus']['value'])!=0}),'limits':['Properties are per-node serialized values, not cumulative runtime mix values.','Parent, bus, state, RTPC, attenuation and native engine defaults affect playback; missing serialized properties are not asserted zero.','The hierarchy gives media selection policy but game action timing and active runtime parameter values remain separate.']}
    full_plan=json.dumps(plan,ensure_ascii=False,indent=2)+'\n'
    (args.work/'wwise-plan-full.json').write_text(full_plan)
    for record in graph.values():record.pop('sourceTree')
    plan['fullSourcePlanSha256']=sha(full_plan.encode())
    (args.output/'wwise-plan.json').write_text(json.dumps(plan,ensure_ascii=False,indent=2)+'\n')
    result={'schema':1,'apkVersion':'12.1.1.6','apkSha256':'1704febca36a0540b23780a7cf76bba5af9fff37f846444b4f8b55be11387e6f','hero':args.hero,'bankKind':args.bank_kind,'language':args.language,'resourceVersion':args.resource_version,'logicalPackagePath':logical,'packageKey':row['key'],'packageSha256':sha(carrier),'bankId':bank_id,'bankSha256':sha(bank),'bankVersion':int(root.get('version')),'registry':{'sourceKey':'52cbb8a240b51faf','sha256':registry['sha256'],'entries':len(registry['files']),'consumed':registry['consumed']},'media':media,'externalMediaIds':external_media,'events':links,'unresolvedEventIds':sorted(set(events)-{x['eventId']for x in links}),'wwiserXmlSha256':sha(xml_path.read_bytes()),'decoder':{'path':str(args.decoder),'sha256':sha(args.decoder.read_bytes())},'limits':['Decoded PCM media and named HIRC links are source evidence, not full Wwise spatial/volume/random/sequence/RTPC playback implementation.','Game action-to-event timing and runtime mixing remain unverified.','Any externalMediaIds are source references without resident samples in this export; do not substitute or assume a complete event.','Other hero/language packages are separate resources; this export does not substitute their media.']}
    (args.output/'manifest.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'media':len(media),'namedEvents':len(links),'unresolvedEvents':len(result['unresolvedEventIds']),'output':str(args.output)}))
