#!/usr/bin/env python3
"""Bounded extension of the existing verified native legacy sampler.

Generic non-Transform float bindings remain opaque one-scalar property tracks;
class/attribute hashes are preserved, never assigned a guessed property name.
Packed widths follow each validated binding (1 scalar,3-vector,4-quaternion).
Admits only explicitly all-zero extra padding at exact16-bit frame boundaries.
"""
import bisect,math,struct
from export_native_animations import WIDTH,ATTR

def decode_roster_clip(d,path_by_hash=None):
 bindings=[];scalar=0
 if d['m_SelfClipSize']:
  binding=d['m_CompressedBindings'];paths=[];current=[]
  for n in binding['pathPartIndices']:
   if n==-1:paths.append('/'.join(binding['strTable'][i]for i in current));current=[]
   else:current.append(n)
  if current or len(paths)!=len(binding['bindings']):raise ValueError('Path binding coverage differs')
  source_bindings=binding['bindings'];clip=d['m_SelfClip']
 else:
  if not path_by_hash:raise ValueError('Mecanim clip requires validated avatar path map')
  source_bindings=d['m_ClipBindingConstant']['genericBindings'];paths=[]
  for b in source_bindings:
   if b['typeID']!=4 and (b.get('isPPtrCurve')or b.get('isIntCurve')or b.get('isSerializeReferenceCurve')or int(b.get('script',{}).get('m_PathID',0))):raise ValueError('Unsupported generic non-float property binding')
   paths.append(path_by_hash.get(b['path']))
  clip=d['m_MuscleClip']
 data=clip['m_Clip']['data']
 if data['m_RawClip']['m_TotalTrackCount']:raise ValueError('Unsupported nonempty raw keyframe clip')
 stream=data['m_StreamedClip'];dense=data['m_DenseClip'];constant=data['m_ConstantClip']['data']
 for path,b in zip(paths,source_bindings):
  raw_attr=b['attribute'];is_transform=(bool(d['m_SelfClipSize']) or b.get('typeID')==4) and str(raw_attr).isdigit()and int(raw_attr)in WIDTH
  attr=int(raw_attr)if is_transform else str(raw_attr);width=WIDTH[attr]if is_transform else 1
  bindings.append({'path':path,'attribute':ATTR[attr]if is_transform else attr,'kind':'transform'if is_transform else 'property','width':width,'scalar':scalar,'path_hash':b.get('path'),'target_class':b.get('classID',b.get('typeID'))});scalar+=width
 sc=stream['curveCount'];dc=dense['m_CurveCount']
 if scalar!=sc+dc+len(constant):raise ValueError('Scalar binding coverage differs')
 by_index=[[]for _ in range(sc)];raw=struct.pack('<'+'I'*len(stream['data']),*stream['data']);offset=0;frames=[]
 while offset<len(raw):
  time,count=struct.unpack_from('<fi',raw,offset);offset+=8
  if count<0 or offset+20*count>len(raw):raise ValueError('Streamed key extent invalid')
  for _ in range(count):
   index,*co=struct.unpack_from('<i4f',raw,offset);offset+=20
   if not 0<=index<sc:raise ValueError('Streamed curve index invalid')
   by_index[index].append((time,co))
  frames.append((time,count))
 endpoint_errors=[]
 for keys in by_index:
  if not keys:raise ValueError('Streamed curve has no keys')
  if any(t1<t for (t,_),(t1,_)in zip(keys,keys[1:])):raise ValueError('Unsorted streamed times')
  for (t,c),(next_t,next_c)in zip(keys,keys[1:]):
   if t>=0 and math.isfinite(next_t) and any(c[:3]):
    delta=next_t-t;endpoint=((c[0]*delta+c[1])*delta+c[2])*delta+c[3];endpoint_errors.append(abs(endpoint-next_c[3]))
 dense_bindings=[b for b in bindings if sc<=b['scalar']<sc+dc]
 if dc and (dense_bindings[0]['scalar']!=sc or dense_bindings[-1]['scalar']+dense_bindings[-1]['width']!=sc+dc):raise ValueError('Dense channel boundary splits a binding')
 samples=dense['m_SampleArray'];opt=dense['m_SampleOptArray'];infos=dense['m_SampleCurveInfoArray'];frame_count=dense['m_FrameCount']
 if samples:
  if len(samples)!=frame_count*dc:raise ValueError('Dense float sample count differs')
 elif dc:
  if len(infos)!=len(dense_bindings):raise ValueError('Dense curve metadata count differs')
  samples=[]
  if len(opt)==frame_count*dc and all(info['m_CurveType']<256 for info in infos):
   for frame in range(frame_count):
    at=frame*dc
    for b,info in zip(dense_bindings,infos):
     if (info['m_CurveType']==1)!=(b['width']==4):raise ValueError('Quantized curve type/width differs')
     samples.extend(info['m_CurveMinimum']+info['m_CurveScale']*q for q in opt[at:at+b['width']]);at+=b['width']
  else:
   bits_per_frame=sum((3 if b['width']==4 else b['width'])*(info['m_CurveType']>>8)+(3 if info['m_CurveType']&255==1 else 0)for b,info in zip(dense_bindings,infos))
   words_per_frame=(bits_per_frame+15)//16
   padding_words=0
   if bits_per_frame%16==0 and len(opt)==frame_count*(words_per_frame+1):
    stride=words_per_frame+1
    if any(opt[i*stride+words_per_frame]for i in range(frame_count)):raise ValueError('Nonzero unhandled packed padding word')
    padding_words=frame_count;opt=[x for i in range(frame_count)for x in opt[i*stride:i*stride+words_per_frame]]
   if len(opt)!=frame_count*words_per_frame:raise ValueError('Packed dense frame extent differs')
   for frame in range(frame_count):
    packed=sum(word<<(16*i)for i,word in enumerate(opt[frame*words_per_frame:(frame+1)*words_per_frame]));at=0
    for b,info in zip(dense_bindings,infos):
     width=info['m_CurveType']>>8;kind=info['m_CurveType']&255
     if not 1<=width<=16 or kind not in [1,2,3]or(kind==1)!=(b['width']==4)or b['width']not in[1,3,4]:raise ValueError('Unsupported packed dense type')
     vals=[]
     for _ in range(3 if b['width']==4 else b['width']):
      q=(packed>>at)&((1<<width)-1);at+=width;vals.append(info['m_CurveMinimum']+info['m_CurveScale']*q)
     if kind==1:
      flags=(packed>>at)&7;at+=3;squared=sum(x*x for x in vals)
      if squared>1.002:raise ValueError('Packed quaternion exceeds unit extent')
      missing=math.sqrt(max(0,1-squared))*(1 if flags&4 else -1)
      if abs(missing)+2*info['m_CurveScale']<max(abs(x)for x in vals):raise ValueError('Packed quaternion omitted component is not largest')
      vals.insert(flags&3,missing)
     samples.extend(vals)
    if at!=bits_per_frame:raise ValueError('Packed frame consumption differs')
 start=clip['m_StartTime'];stop=clip['m_StopTime'];rate=d['m_SampleRate'];count=round((stop-start)*rate);times=[start+i/rate for i in range(count+1)]
 if abs(times[-1]-stop)>1e-5:times.append(stop)
 times[-1]=stop
 def value(index,time):
  if index<sc:
   keys=by_index[index];at=max(0,bisect.bisect_right([t for t,_ in keys],time)-1);t,co=keys[at]
   if t< -1e20:return co[3]
   dt=time-t;return ((co[0]*dt+co[1])*dt+co[2])*dt+co[3]
  if index<sc+dc:
   frame=max(0,min(frame_count-1,round((time-dense['m_BeginTime'])*dense['m_SampleRate'])));return samples[frame*dc+index-sc]
  return constant[index-sc-dc]
 tracks=[];property_tracks=[];unresolved_tracks=[];norm_errors=[]
 for b in bindings:
  values=[value(b['scalar']+i,time)for time in times for i in range(b['width'])]
  if not all(math.isfinite(v)for v in values):raise ValueError('Nonfinite sampled value')
  if b['attribute']=='rotation':norm_errors.extend(abs(math.sqrt(sum(x*x for x in values[i:i+4]))-1)for i in range(0,len(values),4))
  track={'path':b['path'],'attribute':b['attribute'],'width':b['width'],'values':values,'kind':b['kind']}
  if b['kind']=='property':track['target_class']=b['target_class']
  if b['path']is None:track['path_hash']=b['path_hash'];unresolved_tracks.append(track)
  elif b['kind']=='property':track['target_class']=b['target_class'];property_tracks.append(track)
  else:tracks.append(track)
 return {'name':d['m_Name'],'duration':stop-start,'start_time':start,'sample_rate':rate,'times':times,'tracks':tracks,'property_tracks':property_tracks,'unresolved_tracks':unresolved_tracks,'validation':{'streamed_scalar_curves':sc,'dense_scalar_curves':dc,'constant_scalar_curves':len(constant),'bindings':len(bindings),'resolved_tracks':len(tracks),'property_tracks':len(property_tracks),'unresolved_tracks':len(unresolved_tracks),'streamed_endpoint_checks':len(endpoint_errors),'max_streamed_endpoint_error':max(endpoint_errors,default=0),'max_quaternion_norm_error':max(norm_errors,default=0),'quantized_dense_samples':len(opt),'zeroPaddingWords':locals().get('padding_words',0),'opaqueFloatPropertyChannels':sum(b['kind']=='property'for b in bindings)},'coordinates':'Original Unity local transform values; no reflection, normalization, retargeting or motion synthesis applied.'}

