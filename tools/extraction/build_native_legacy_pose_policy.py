#!/usr/bin/env python3
"""Bind guarded ordinary legacy pose admission to source roots, code and passive tutorial receipts."""
import hashlib,json,struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
root=Path(__file__).resolve().parents[2];rec=Path('/Users/teodev/Developer/hok-reference/recovered');live=rec/'legacy-pose';base=root/'public/assets/native/heroes/source-animations';out=root/'public/reference/native-hero-animation';binary=rec/'libunity-valid.so'
def read(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
manifest=read(base/'manifest.json');hierarchySource=rec/'hero-export-full/native-materials.json';heroes=read(hierarchySource)['heroes'];profiles={}
for heroId in ['angela','hou-yi']:
 hero=next(h for h in heroes if h['hero']==heroId);nodes={str(n['path_id']):n for n in hero['hierarchy'].values()};paths={}
 def relative(node):
  parent=str(node['transform']['m_Father']['m_PathID'])
  if parent=='0':return ''
  prefix=relative(nodes[parent]);return(prefix+'/'if prefix else'')+node['name']
 for node in nodes.values():
  path=relative(node);assert path not in paths;paths[path]={'fileKey':node['file_key'],'pathId':str(node['path_id'])}
 info=manifest['heroes'][heroId];assert [c['type']for c in info['componentRoot']['components']]==['Animation'];assert paths['']==info['componentRoot']['transform'];clips=[]
 for entry in info['clips']:
  d=read(base/entry['file']);assert d['legacy']and d['selfClip'];assert all(b['kind']=='transform'and b['attribute']in['position','rotation','scale']for b in d['bindings'])
  skipped=[{'bindingIndex':i,'path':b['path'],'attribute':b['attribute']}for i,b in enumerate(d['bindings'])if b['path']not in paths]
  clips.append({'name':d['name'],'source':d['source'],'sourceCurveFile':entry['file'],'sourceCurveSha256':entry['sha256'],'bindingCount':len(d['bindings']),'expectedAbsentSourceBindings':skipped})
 profiles[heroId]={'rootTransform':info['componentRoot']['transform'],'rootGameObject':info['componentRoot']['gameObject'],'animationComponent':info['componentRoot']['components'][0],'nodes':paths,'clips':clips}
with binary.open('rb')as f:
 elf=ELFFile(f);segments=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD'];cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
 def bytesAt(address,length):
  s=next(s for s in segments if s['p_vaddr']<=address and address+length<=s['p_vaddr']+s['p_filesz']);offset=address-s['p_vaddr']+s['p_offset'];f.seek(offset);return offset,f.read(length)
 def capture(name,address,length):
  offset,b=bytesAt(address,length);return {'name':name,'rva':hex(address),'sourceFileOffset':hex(offset),'byteLength':length,'bytesSha256':hashlib.sha256(b).hexdigest(),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in cs.disasm(b,address)]}
 ranges=[capture(*r)for r in[
 ('ordinary enabled positive-weight blendMode0 state selection',0x138d2b0,0x1dc),
 ('ordinary weight normalization and scalar/vector/quaternion accumulation',0x138d560,0x2dc),
 ('ordinary kind dispatcher and quaternion squared-norm threshold constants',0x138d83c,0xe4),
 ('ordinary kind2 quaternion normalization, identity fallback and final write',0x138db68,0x90),
 ('ordinary accumulators cleared after write',0x138d8b4,0x14),
 ('additive pass explicitly filters blendMode1',0x138e8fc,0x44),
 ('native state enabled getter',0xa36d48,0x30),('native state weight getter',0xa36de0,0x2c),
 ('native state unwrapped-time getter',0xa36ef0,0x30),('native state layer getter',0xa371f8,0x2c),
 ('native state blendMode getter',0xa37478,0x2c),('native state clip and name getters',0xa3725c,0x8c),
 ('mixing-transform insertion uses tree+108 and count+110',0xa374d0,0x114),
 ]]
 squaredEpsilon=struct.unpack('<f',struct.pack('<I',0x0da24260))[0];identity=list(struct.unpack('<4f',bytesAt(0x156ca0,16)[1]));assert identity==[0,0,0,1]
 runtimeCode=[]
 for name,rva,length in [('runtime-ordinary-normalizer',0x138dbb0,80),('runtime-ordinary-selection',0x138d2e8,64)]:
  b=(live/(name+'.bin')).read_bytes();assert b==bytesAt(rva,length)[1];runtimeCode.append({'name':name,'rva':hex(rva),'retainedCodeEqualsRuntime':True,'receipt':read(live/(name+'.bin.json'))})
receipts=[]
capture_names=['tutorial-animation-component','tutorial-animation-wrapper','tutorial-animation-class','tutorial-animation-classname','tutorial-animation-state-pointers','tutorial-idle-clip-native','tutorial-idle-clip-data-holder','tutorial-idle-streamed','tutorial-idle-dense-u16','tutorial-idle-constants','tutorial-idle-binding-indices','tutorial-global-bindings','runtime-ordinary-normalizer','runtime-ordinary-selection']+[f'state-{i}'for i in range(14)]
for p in [live/(name+'.bin.json')for name in capture_names]:
 receipt=read(p);carrier=p.with_suffix('');assert sha(carrier)==receipt['sha256'];receipts.append(receipt)
component=(live/'tutorial-animation-component.bin').read_bytes();wrapper=(live/'tutorial-animation-wrapper.bin').read_bytes();assert struct.unpack_from('<Q',wrapper,8)[0]==0x71227cdf00;assert(live/'tutorial-animation-classname.bin').read_bytes().split(b'\0')[0]==b'Animation'
states=[]
for i in range(14):
 b=(live/f'state-{i}.bin').read_bytes();assert b[0xc8]==1;size=24-b[0xc0];name=b[0xa8:0xa8+size].decode();states.append({'index':i,'name':name,'enabled':bool(b[0x60]&2),'weight':struct.unpack_from('<f',b,0x2c)[0],'layer':struct.unpack_from('<i',b,0x48)[0],'blendMode':struct.unpack_from('<i',b,0x70)[0],'mixingTree':hex(struct.unpack_from('<Q',b,0x108)[0]),'mixingTransformCount':struct.unpack_from('<Q',b,0x110)[0],'absoluteWrappedClipTime':struct.unpack_from('<f',b,0x30)[0],'unwrappedTime':struct.unpack_from('<d',b,0x38)[0],'clipNative':hex(struct.unpack_from('<Q',b,0x88)[0])})
active=[s for s in states if s['enabled']];assert len(active)==1 and active[0]['name']=='Idle'and active[0]['weight']==1 and active[0]['blendMode']==0 and active[0]['mixingTransformCount']==0
raw=read(rec/'hero-animations/hou-yi-Idle-e417f75bb6ca7b5f.raw.json')['m_SelfClip']['m_Clip']['data'];packetEquality=[]
for name,fmt,data in [('streamed','I',raw['m_StreamedClip']['data']),('dense-u16','H',raw['m_DenseClip']['m_SampleOptArray']),('constants','f',raw['m_ConstantClip']['data'])]:
 expected=struct.pack('<'+fmt*len(data),*data);actual=(live/('tutorial-idle-'+name+'.bin')).read_bytes();assert actual==expected;packetEquality.append({'name':name,'length':len(actual),'sha256':hashlib.sha256(actual).hexdigest(),'completeResidentEquality':True})
indices=struct.unpack('<161H',(live/'tutorial-idle-binding-indices.bin').read_bytes());globalBindings=(live/'tutorial-global-bindings.bin').read_bytes();source=read(base/'hou-yi-Idle-e417f75bb6ca7b5f.json');bindingRows=[]
for i,(index,binding)in enumerate(zip(indices,source['bindings'])):
 at=index*72;target=struct.unpack_from('<Q',globalBindings,at+0x18)[0];kind=struct.unpack_from('<I',globalBindings,at+8)[0];expectedMissing=binding['path']not in profiles['hou-yi']['nodes'];assert bool(target)==(not expectedMissing);assert kind=={'position':1,'rotation':2,'scale':3}[binding['attribute']];bindingRows.append({'bindingIndex':i,'path':binding['path'],'attribute':binding['attribute'],'unionIndex':index,'targetNative':hex(target),'kind':kind,'sourcePathAbsent':expectedMissing})
assert sum(r['sourcePathAbsent']for r in bindingRows)==33
proof={'schemaVersion':1,'authority':'Retained native ordinary blend pass plus source-prefab/clip identities; bounded passive tutorial state and exact clip packet equality. No target invocation or writes.','binarySha256':sha(binary),'sourceManifestSha256':sha(base/'manifest.json'),'sourceHierarchySha256':sha(hierarchySource),'sourceCurveProofSha256':sha(out/'curve-policy.json'),'normalization':{'branch':'Ordinary kind2 at138db68, not additive pass138e7f0 and not direct SampleAnimation epsilon1e-5.','squaredEpsilon':squaredEpsilon,'squaredEpsilonBits':'0x0da24260','identity':identity,'identityRva':'0x156ca0','formula':'Float32 component squares; float32 pair sums(x2+y2),(z2+w2), float32 sum; if sum>epsilon divide components by float32sqrt(sum), else identity. No SLerp/sign retargeting.','singleClipReduction':'Exactly one enabled ordinary state, weight1, no mixing transforms or other active layers: normalized state contribution is1; with cleared accumulator, quaternion dot=0 selects positive weight; FMLA copies source channels, then ordinary kind2 normalizes. Scalar/vector values copy unchanged.'},'profiles':profiles,'code':ranges,'runtimeCode':runtimeCode,'tutorial':{'nativeAnimation':'0x71227cdf00','managedAnimation':'0x71d328dcc0','managedClassName':'Animation','nativeGameObject':'0x71227cdd60','states':states,'activeOrdinaryCount':struct.unpack_from('<I',component,0x2e8)[0],'sourceClip':source['source'],'packetEquality':packetEquality,'compiledBindings':bindingRows,'boundBindings':128,'nativeSkippedBindings':33,'receipts':receipts},'admission':{'heroes':['angela','hou-yi'],'payloadAuthentication':'Caller must verify exact source curve JSON bytes against its retained per-clip SHA256; source-file metadata identity alone does not authenticate a mutated packet.','root':'Exact source Transform fileKey/pathId; target nodes must retain exact root-relative paths and source identities.','clip':'Exact profile source fileKey/pathId/SHA and caller-verified curve JSON SHA256, legacy+self; no Arthur/Mecanim.','state':'Caller supplies complete current Animation state list. Exactly one enabled state, weight1, mode0, layer0, mixingTransformCount0, selected source clip identity. Re-evaluate every sample; one tutorial snapshot is not perpetual proof.','time':'Caller supplies already-wrapped absolute clip time inside source interval. No elapsed/normalized-time inference, modulo, repeat, clamp or speed selection.','coverage':'Paths absent from selected source prefab are explicitly reported as skipped, matching observed HouYi native null-target bindings. A path present in source but missing/wrong/duplicate in target rejects admission. No suffix matching or retargeting.'},'limits':['No crossfade, additive animation, multiple layers, mixing masks, root-motion extraction, reflection, rig retargeting or Mecanim application.','Output is local animated channel overrides for admitted target nodes, not a complete rest/world/skinned pose.','Sequential procfs captures are not atomic/frozen; no current-frame pose equality is claimed. Source clip packets are immutable and fully equal.','Source-compatible float32 normalization stages; all numerical corner-case hardware bit identity is not claimed.']}
(out/'legacy-pose-policy.json').write_text(json.dumps(proof,indent=2)+'\n')
small={'proofUrl':'/reference/native-hero-animation/legacy-pose-policy.json','proofSha256':sha(out/'legacy-pose-policy.json'),'squaredEpsilon':squaredEpsilon,'identity':identity,'heroes':{hero:{'rootTransform':p['rootTransform'],'nodes':p['nodes'],'clips':[{'name':c['name'],'source':c['source'],'bindingCount':c['bindingCount'],'sourceCurveFile':c['sourceCurveFile'],'sourceCurveSha256':c['sourceCurveSha256']}for c in p['clips']]}for hero,p in profiles.items()}}
(root/'src/native-legacy-pose-profile.ts').write_text('// Generated guarded ordinary legacy source admission profile.\nexport const nativeLegacyPoseProfile = '+json.dumps(small,indent=2)+' as const;\n');print('legacy proof',sha(out/'legacy-pose-policy.json'))
