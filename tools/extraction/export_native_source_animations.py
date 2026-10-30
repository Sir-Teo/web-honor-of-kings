#!/usr/bin/env python3
"""Export original hero curve channels, not a resampled pose; no app consumer changes."""
import hashlib,json,math,struct
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,browser_safe
from export_native_animations import WIDTH,ATTR
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');volume=ref/'volume-0';rec=ref/'recovered';old=rec/'hero-animations';dest=root/'public/assets/native/heroes/source-animations';dest.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def f32(x):return struct.unpack('<f',struct.pack('<f',x))[0]
enable_volume_variant();trees=load_packaged_type_trees(volume/'7e9a5d098c1ae3fa.bin');cache={}
def load(key):
 if key not in cache:
  env=UnityPy.load(str(volume/(key+'.bin')));attach_packaged_type_trees(env,trees);cache[key]=next(iter(env.files.values()))
 return cache[key]
def resolve(file,pptr):
 asset=load(guid_key(file.externals[int(pptr['m_FileID'])-1].guid))if int(pptr['m_FileID'])else file
 return asset,asset.objects[int(pptr['m_PathID'])]
avatars={};componentRoots={}
for h in json.loads((rec/'hero-export-full/native-materials.json').read_text())['heroes']:
 entry=next(t for t in h['hierarchy'].values()if not int(t['transform']['m_Father']['m_PathID']));file=load(entry['file_key']);gf,go=resolve(file,entry['transform']['m_GameObject']);componentRoots[h['hero']]={'transform':{'fileKey':entry['file_key'],'pathId':str(entry['path_id'])},'gameObject':{'fileKey':next(k for k,v in cache.items()if v is gf),'pathId':str(go.path_id),'name':go.read_typetree()['m_Name']},'components':[]}
 for c in go.read_typetree()['m_Component']:
  cf,o=resolve(gf,c['component'])
  if o.type.name in['Animation','Animator']:
   componentRoots[h['hero']]['components'].append({'fileKey':next(k for k,v in cache.items()if v is cf),'pathId':str(o.path_id),'type':o.type.name,'sourceFileSha256':sha(volume/(next(k for k,v in cache.items()if v is cf)+'.bin')),'data':browser_safe(o.read_typetree())})
  if o.type.name=='Animator':
   af,avatar=resolve(cf,o.read_typetree()['m_Avatar']);key=next(k for k,v in cache.items()if v is af);d=avatar.read_typetree();avatars[h['hero']]={'paths':dict(d['m_TOS']),'source':{'fileKey':key,'pathId':str(avatar.path_id),'sha256':sha(volume/(key+'.bin'))}}
manifest={'schemaVersion':1,'samplerModule':'src/native-source-animation.ts','heroes':{},'limits':['Original local channels, no reflection/normalization/retargeting.','Dense decoded endpoints are source regular samples; no new30Hz pose resampling.','Live legacy/Mecanim application normalization, mixing and time wrapping remain separate.']}
for hero,h in json.loads((old/'manifest.json').read_text())['heroes'].items():
 manifest['heroes'][hero]={'componentRoot':componentRoots[hero],'clips':[]}
 for original in h['clips']:
  source=original['source'];key=source['file_key'];file=load(key);d=file.objects[int(source['path_id'])].read_typetree();assert sha(volume/(key+'.bin'))==source['sha256'];assert json.loads(json.dumps(browser_safe(d)))==json.loads((old/original['raw_file']).read_text())
  selfClip=bool(d['m_SelfClipSize']);clip=d['m_SelfClip']if selfClip else d['m_MuscleClip'];storage=clip['m_Clip']['data'];assert storage['m_RawClip']['m_TotalTrackCount']==0
  if selfClip:
   cb=d['m_CompressedBindings'];paths=[];parts=[]
   for n in cb['pathPartIndices']:
    if n==-1:paths.append('/'.join(cb['strTable'][i]for i in parts));parts=[]
    else:parts.append(n)
   assert not parts;rawBindings=cb['bindings']
  else:rawBindings=d['m_ClipBindingConstant']['genericBindings'];paths=[avatars[hero]['paths'].get(b['path'])for b in rawBindings];assert all(b['typeID']==4 for b in rawBindings)
  assert len(paths)==len(rawBindings);bindings=[];scalar=0
  for path,b in zip(paths,rawBindings):
   attr=str(b['attribute']);transform=attr.isdigit()and int(attr)in WIDTH;width=WIDTH[int(attr)]if transform else 1
   bindings.append({'path':path,'attribute':ATTR[int(attr)]if transform else attr,'kind':'transform'if transform else 'property','width':width,'scalarStart':scalar,'targetClass':b.get('classID',b.get('typeID')),'pathHash':b.get('path')});scalar+=width
  stream=storage['m_StreamedClip'];dense=storage['m_DenseClip'];constant=storage['m_ConstantClip']['data'];sc=stream['curveCount'];dc=dense['m_CurveCount'];assert scalar==sc+dc+len(constant)
  blob=struct.pack('<'+'I'*len(stream['data']),*stream['data']);at=0;curves=[[]for _ in range(sc)]
  while at<len(blob):
   time,count=struct.unpack_from('<fi',blob,at);at+=8;assert count>=0 and at+count*20<=len(blob)
   for _ in range(count):
    index,*coeff=struct.unpack_from('<i4f',blob,at);at+=20;assert 0<=index<sc;curves[index].append({'time':time,'polynomial':coeff})
  assert at==len(blob);assert all(keys and all(a['time']<=b['time']for a,b in zip(keys,keys[1:]))for keys in curves)
  db=[b for b in bindings if sc<=b['scalarStart']<sc+dc];infos=dense['m_SampleCurveInfoArray'];opt=dense['m_SampleOptArray'];frames=dense['m_FrameCount'];samples=dense['m_SampleArray'];packed=False;bits=0
  if samples:assert len(samples)==frames*dc;endpoints=samples
  elif dc:
   assert len(infos)==len(db);packed=not(len(opt)==frames*dc and all(i['m_CurveType']<256 for i in infos));endpoints=[]
   if packed:
    bits=sum((3 if b['width']==4 else b['width'])*(i['m_CurveType']>>8)+(3 if i['m_CurveType']&255==1 else 0)for b,i in zip(db,infos));stride=bits//16+1;assert len(opt)==frames*stride
   else:stride=dc
   for frame in range(frames):
    packet=sum(w<<(16*n)for n,w in enumerate(opt[frame*stride:(frame+1)*stride]));position=0;offset=frame*stride
    for binding,info in zip(db,infos):
     kind=info['m_CurveType']&255;width=info['m_CurveType']>>8 if packed else 16;assert kind in[1,2,3]and(kind==1)==(binding['width']==4);values=[]
     for _ in range(3 if packed and kind==1 else binding['width']):
      q=(packet>>position)&((1<<width)-1)if packed else opt[offset];position+=width;offset+=1;values.append(f32(info['m_CurveMinimum']+info['m_CurveScale']*q))
     if packed and kind==1:
      flags=(packet>>position)&7;position+=3;squares=[f32(x*x)for x in values];remainder=f32(1-f32(f32(squares[0]+squares[1])+squares[2]));assert remainder>=0
      omitted=f32(math.sqrt(remainder))*(1 if flags&4 else -1);values.insert(flags&3,omitted)
     endpoints.extend(values)
    if packed:assert position==bits
   assert len(endpoints)==frames*dc
  else:endpoints=[]
  filename=hero+'-'+original['name'].replace('/','_')+'-'+key+'.json'
  data={'schemaVersion':1,'name':d['m_Name'],'start':clip['m_StartTime'],'stop':clip['m_StopTime'],'legacy':d['m_Legacy'],'selfClip':selfClip,'wrapMode':d['m_WrapMode'],'source':{'fileKey':key,'pathId':str(source['path_id']),'sha256':source['sha256'],'rawTypetreeSha256':sha(old/original['raw_file']),'avatar':avatars[hero]['source']if not selfClip else None},'bindings':bindings,'streamCurves':curves,'dense':{'scalarStart':sc,'count':dc,'frameCount':frames,'begin':dense['m_BeginTime'],'sampleRate':dense['m_SampleRate'],'packed':packed,'bitsPerFrame':bits,'originalU16':opt,'curveInfo':infos,'decodedEndpoints':endpoints},'constantScalarStart':sc+dc,'constants':constant,'validation':{'bindingCount':len(bindings),'unresolvedBindingCount':sum(b['path']is None for b in bindings),'scalarCount':scalar,'streamedBytesConsumed':at,'streamedByteExtent':len(blob),'endpointCount':len(endpoints),'rawTypetreeMatchesFreshSerializedObject':True},'limits':manifest['limits']}
  (dest/filename).write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n');manifest['heroes'][hero]['clips'].append({'name':d['m_Name'],'file':filename,'sha256':sha(dest/filename),'source':data['source'],'bindings':len(bindings),'packed':packed,'legacy':d['m_Legacy']});print(hero,d['m_Name'],'bindings',len(bindings),'packed',packed,flush=True)
(dest/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print('manifest',sha(dest/'manifest.json'))
