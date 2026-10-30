#!/usr/bin/env python3
"""Recover original Common_2Head curves and bind the shipped dense evaluator proof."""
import bisect,hashlib,json,math,struct
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');v=ref/'volume-0';out=root/'public/reference/native-kill-notify';key='c65a316ad4c1d0ed';pid=2890212194402144037
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
enable_volume_variant();env=UnityPy.load(str(v/(key+'.bin')));attach_packaged_type_trees(env,load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin'));raw=next(iter(env.files.values())).objects[pid].read_typetree();assert raw['m_Name']=='Common_2Head'and raw['m_Legacy']and raw['m_SelfClipSize']
clip=raw['m_SelfClip'];storage=clip['m_Clip']['data'];assert storage['m_RawClip']['m_TotalTrackCount']==0
cb=raw['m_CompressedBindings'];paths=[];current=[]
for n in cb['pathPartIndices']:
 if n==-1:paths.append('/'.join(cb['strTable'][i]for i in current));current=[]
 else:current.append(n)
assert not current and len(paths)==len(cb['bindings'])==20
bindings=[];index=0
for path,b in zip(paths,cb['bindings']):
 attribute=str(b['attribute']);width=3 if attribute=='3'else 1
 assert attribute in['3','m_Alpha','m_IsActive']
 bindings.append({'path':path,'attribute':'scale'if attribute=='3'else attribute,'width':width,'scalarStart':index,'targetClass':b['classID']});index+=width
stream=storage['m_StreamedClip'];sc=stream['curveCount'];dense=storage['m_DenseClip'];dc=dense['m_CurveCount'];constant=storage['m_ConstantClip']['data'];assert(sc,dc,len(constant),index)==(14,4,8,26)
blob=struct.pack('<'+'I'*len(stream['data']),*stream['data']);pos=0;curves=[[]for _ in range(sc)]
while pos<len(blob):
 time,count=struct.unpack_from('<fi',blob,pos);pos+=8;assert 0<=count and pos+count*20<=len(blob)
 for _ in range(count):
  scalar,*coeff=struct.unpack_from('<i4f',blob,pos);pos+=20;assert 0<=scalar<sc
  curves[scalar].append({'time':time,'polynomial':coeff,'value':coeff[3],'outSlope':coeff[2]})
assert pos==len(blob)
endErrors=[]
for curve in curves:
 assert curve and all(a['time']<=b['time']for a,b in zip(curve,curve[1:]))
 for a,b in zip(curve,curve[1:]):
  if a['time']<0:continue
  dt=b['time']-a['time'];x,y,z,w=a['polynomial'];b['inSlopeFromPreviousPolynomial']=3*x*dt*dt+2*y*dt+z
  if x or y or z:endErrors.append(abs(((x*dt+y)*dt+z)*dt+w-b['value']))
assert max(endErrors)<1e-5
for b in bindings:
 if b['attribute']=='m_IsActive':
  assert b['scalarStart']<sc and all(k['polynomial'][:3]==[0,0,0]and k['value']in[0,1]for k in curves[b['scalarStart']])
assert not dense['m_SampleArray']and len(dense['m_SampleOptArray'])==dense['m_FrameCount']*dc
assert [i['m_CurveType']for i in dense['m_SampleCurveInfoArray']]==[2,3]
denseBindings=[b for b in bindings if sc<=b['scalarStart']<sc+dc];assert[(b['path'],b['attribute'],b['width'])for b in denseBindings]==[('Red_Trail','scale',3),('Red_Trail','m_Alpha',1)]
assert all(0<=x<=65535 for x in dense['m_SampleOptArray'])
scale=[]
for b,info in zip(denseBindings,dense['m_SampleCurveInfoArray']):scale.extend([{'minimum':info['m_CurveMinimum'],'scale':info['m_CurveScale']}] *b['width'])
denseProofPath=out/'dense-evaluator.json';denseProof=json.loads(denseProofPath.read_text());assert denseProof['selectedSource']['clipFileKey']==key and denseProof['selectedSource']['clipPathId']==str(pid) and denseProof['selectedSource']['curveTypes']==[i['m_CurveType']for i in dense['m_SampleCurveInfoArray']]
layout=json.loads((out/'layout.json').read_text());prefix='Form_Battle_Part_KillNotify/Center/KillNotify_New/KillNotify_Sub';byPath={n['path'][len(prefix):].lstrip('/'):n for n in layout['nodes']if n['path']==prefix or n['path'].startswith(prefix+'/')}
selected=set(b['path']for b in bindings)|{'KillerHead/KillerImg','VictimHead/VictimImg','KillNotify_Bg_Blue','KillNotify_Bg_Red','KillNotify_Bg2','KillNotify_Bg2/Img_MaskBg','KillNotify_Bg2/KillNotify_ShangYeHua','Txt_Common_Yellow','Txt_Common_Yellow/killTxt'}
for path in list(selected):
 parts=path.split('/');selected.update('/'.join(parts[:n])for n in range(1,len(parts)))
descriptors=[]
for path in sorted(selected):
 n=byPath.get(path);groups=[c for c in n['components']if c['script']=='CanvasGroup']if n else[];images=[c for c in n['components']if c['script']in['CUIImage','CUIDynamicBatchRawImage','Text2']]if n else[];assert len(groups)<=1 and len(images)<=1
 descriptors.append({'path':path,'canvasGroup':{'alpha':groups[0]['data']['m_Alpha'],'enabled':bool(groups[0]['data']['m_Enabled']),'ignoreParentGroups':bool(groups[0]['data']['m_IgnoreParentGroups'])}if groups else None,'imageColorAlpha':images[0]['data']['m_Color']['a']if images else None,'imageType':images[0]['script']if images else None,'sourceNode':n['source']if n else None,'authoredActive':n['activeChain'][-1]if n else None})
data={'name':raw['m_Name'],'start':clip['m_StartTime'],'stop':clip['m_StopTime'],'wrapMode':raw['m_WrapMode'],'bindings':bindings,'streamCurves':curves,'dense':{'scalarStart':sc,'count':dc,'frameCount':dense['m_FrameCount'],'begin':dense['m_BeginTime'],'sampleRate':dense['m_SampleRate'],'quantization':scale,'samples':dense['m_SampleOptArray']},'constantScalarStart':sc+dc,'constants':constant,'nodes':descriptors}
proof={'schemaVersion':1,'sourceClip':{'fileKey':key,'pathId':str(pid),'sha256':sha(v/(key+'.bin')),'name':raw['m_Name']},'sourceLayoutSha256':sha(out/'layout.json'),'denseEvaluator':{'url':'/reference/native-kill-notify/dense-evaluator.json','sha256':sha(denseProofPath)},'storage':data,'validation':{'bindings':20,'scalarCurves':26,'streamed':14,'dense':4,'constant':8,'streamedByteExtent':len(blob),'streamedBytesConsumed':pos,'maxPolynomialEndpointError':max(endErrors),'boolCurvesAreExactConstantSteps':True},'semantics':{'streamed':'Stored outgoing polynomial a*u^3+b*u^2+c*u+d, u=time-keyTime. Last key at/before time selects outgoing segment; nonpositive sentinel returns stored value. No reconstructed ease or linear approximation.','tangents':'outSlope is stored coefficient c; inSlopeFromPreviousPolynomial is explicitly derived derivative3*a*dt^2+2*b*dt+c at next key. Coefficients remain authoritative.','dense':'Shipped evaluator0x141c7b8 uses modff(float32(float32(time-begin)*sampleRate)); the integral part selects clamped neighbors and fractional part linearly blends decoded minimum+scale*u16 endpoints. Both Red_Trail channels are supported between frames, with source float32 arithmetic stages retained.','time':'Input is converted to binary32, matching clip time storage. Outside[0,3] is unsupported rather than assuming native Default wrap semantics.','precision':'Polynomial evaluation uses JavaScript Number with exact stored binary32 coefficients. Native floating-point fusion/rounding is not claimed bit-identical.','composition':'Animated visibility, enabled CanvasGroup alpha products and source image-color alpha are separate. Canonical PNG opacity excludes image tint already baked by exporters. Unanimated runtime selection/queue expiry and outer groups are not applied. IgnoreParentGroups=true is unsupported rather than guessed.'},'limits':['Dense interpolation is bound to retained native instructions; bit-identical FMA behavior for all numerical corner cases is not claimed. Quaternion/packed-bit variants are not implemented by this selected-source helper.','No quaternion/position/euler tracks exist in this clip. Other curve/storage types fail extraction.','Root/frames/head streamed channels are fully supported throughout the retained clip interval. Queue duration remains independent.','Descriptors preserve authored defaults for evidence; unanimated authored active=false does not override runtime controller selection.']}
(out/'animation-curves.json').write_text(json.dumps(proof,indent=2)+'\n')
template=(Path(__file__).with_name('native_kill_banner_animation_runtime.ts.txt')).read_text();header='// Generated source curve data; runtime implementation from tools/extraction/native_kill_banner_animation_runtime.ts.txt.\n';module=header+template.replace('__DATA__',json.dumps(data,separators=(',',':'))).replace('__PROOF_SHA__',sha(out/'animation-curves.json')).replace('__DENSE_PROOF_SHA__',sha(denseProofPath));(root/'src/native-kill-banner-animation.ts').write_text(module);print('curves',len(bindings),'max endpoint error',max(endErrors))
