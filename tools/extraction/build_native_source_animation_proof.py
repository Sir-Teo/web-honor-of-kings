#!/usr/bin/env python3
"""Retain native channel evaluation evidence separately from live pose application claims."""
import hashlib,json
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
root=Path(__file__).resolve().parents[2];binary=Path('/Users/teodev/Developer/hok-reference/recovered/libunity-valid.so');source=root/'public/assets/native/heroes/source-animations/manifest.json';dest=root/'public/reference/native-hero-animation';dest.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
with binary.open('rb')as f:
 elf=ELFFile(f);segments=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD'];cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
 def capture(name,address,length):
  s=next(s for s in segments if s['p_vaddr']<=address and address+length<=s['p_vaddr']+s['p_filesz']);offset=address-s['p_vaddr']+s['p_offset'];f.seek(offset);b=f.read(length);return {'name':name,'rva':hex(address),'sourceFileOffset':hex(offset),'byteLength':length,'bytesSha256':hashlib.sha256(b).hexdigest(),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in cs.disasm(b,address)]}
 ranges=[capture(*a)for a in[
  ('shared streamed outgoing cubic evaluator',0x141c7b8,0xf0),
  ('packed quaternion endpoint decode, sign/index flags, component blend',0x141c9d8,0x2fc),
  ('unpacked u16 quaternion endpoint decode and component blend',0x141dbd4,0x78),
  ('curve type reader extracts encoded high byte as bit width',0x19c5bcc,0x114),
  ('packed per-frame bit offsets and stride derivation',0x19c4004,0xa8),
  ('Animation.Sample registered wrapper chooses legacy fast/general path',0xa3210c,0x114),
  ('legacy fast sample dispatcher',0x13885e0,0x134),
  ('legacy ordinary blendMode0 sampling, mixing and pose write',0x138d48c,0x1364),
  ('legacy additive blendMode1 pass and quaternion normalization',0x138e7f0,0xd30),
  ('Animator.Update registered native graph step and virtual dispatch',0xa43528,0x1cc),
  ('SampleAnimation self-clip quaternion channel read and norm guard',0x13d10f0,0x68),
  ('SampleAnimation quaternion divide by magnitude before binding application',0x13d1744,0x6c),
 ]]
manifest=json.loads(source.read_text());entries=[c for h in manifest['heroes'].values()for c in h['clips']];assert len(entries)==43
coverage=[]
for hero,h in manifest['heroes'].items():
 for clip in h['clips']:
  p=source.parent/clip['file'];assert sha(p)==clip['sha256'];d=json.loads(p.read_text());coverage.append({'hero':hero,'name':d['name'],'source':d['source'],'file':clip['file'],'sha256':sha(p),'legacy':d['legacy'],'selfClip':d['selfClip'],'bindings':len(d['bindings']),'unresolvedBindings':d['validation']['unresolvedBindingCount'],'streamedScalars':len(d['streamCurves']),'denseScalars':d['dense']['count'],'constantScalars':len(d['constants']),'packed':d['dense']['packed'],'bitsPerFrame':d['dense']['bitsPerFrame']})
proof={'schemaVersion':1,'evidenceType':'Retained static ELF instructions and freshly re-parsed source clip objects; no live battle pose execution.','binarySha256':sha(binary),'sharedDenseEvaluator':{'url':'/reference/native-kill-notify/dense-evaluator.json','sha256':sha(root/'public/reference/native-kill-notify/dense-evaluator.json')},'manifest':{'url':'/assets/native/heroes/source-animations/manifest.json','sha256':sha(source)},'coverage':coverage,'sourceComponents':{hero:h['componentRoot']for hero,h in manifest['heroes'].items()},'ranges':ranges,'semantics':{'streamed':'Last retained key at/before float32 clip time; FSUB delta then three fused multiply-add Horner stages from original outgoing coefficients. No30Hz resampling.','denseScalarVector':'Shared modff neighbor selection and linear endpoint interpolation established by dense-evaluator.json.','denseQuaternion':'Both packed and unpacked branches blend four decoded components with FSUB/FMLA. This stage does not perform SLerp, hemisphere/dot sign correction or normalization. Output is raw channels, not a final pose.','packedQuaternion':'Encoded curve type low byte1 selects quaternion; high byte is bit precision, extracted at19c5cc0. Three quantized components precede three flag bits. Low2 select omitted component, bit2 positive else negative. Native FSQRT reconstructs magnitude from1-sum(squared components), then component blend. No negative-radicand clamp is inserted; selected source frames are validated nonnegative.','packedStride':'Native runtime derives ushort stride as(bitsPerFrame>>4)+1. Selected packed source extents match this exactly.','applicationNormalization':'Named AnimationClip.SampleAnimation self-clip route normalizes rotation values using length>=float0x3727c5ac (approximately1e-5), otherwise identity, before applying a property binding. This is a proved API route, not yet proof of all running legacy Animation/Mecanim Animator paths.','legacyAnimationSampleRoute':'Selected legacy prefab roots contain native Animation components. Registered Animation.Sample at0xa3210c chooses fast0x13885e0 when self-clip requirements hold; fast dispatch selects ordinary enabled positive-weight blendMode0 states through138d2b0 and calls ordinary pass138d48c. The kind2 quaternion accumulator is normalized at138dbb0..dbf4 using squaredNorm>float1e-30 else identity. The separately called138e7f0 explicitly selects blendMode1 additive states at138e904..90c; its normalizer must not be substituted for the ordinary branch. Both passes reach shared141c7b8. This joins explicit native sample/apply routes, not the live frame scheduler or arbitrary game state weights.',
 'mecanimAnimatorUpdateRoute':'Arthur root contains native Animator with exact Avatar/controller PPtrs retained. Registered Animator.Update at0xa43528 calls native graph step108fb60 and virtual dispatch through native object+138. Graph-node target, controller/mixer normalization and live scheduler joins remain unresolved; no legacy normalizer is assumed for Arthur.',
 'coordinates':'Unity local channels preserved. No axis reflection, retargeting, Euler conversion, root motion, mixer weights or pose application.'},'limits':['Legacy explicit Animation.Sample application route is bound, while live scheduler/weights and Arthur Mecanim graph application normalization remain separate outstanding joins.','The current app30Hz+Three interpolation remains approximate; no app animator consumer changed.','Eight Arthur clips retain six unresolved avatar-path bindings each. Those hashes/channels are retained with null path; no guessed bone retargeting.','Source float32 arithmetic stages are modeled. All-corner-case FMA/FSQRT bit identity is not claimed.']}
(dest/'curve-policy.json').write_text(json.dumps(proof,indent=2)+'\n');print('proof',sha(dest/'curve-policy.json'));print('clips',len(coverage),'unresolved',sum(x['unresolvedBindings']for x in coverage),'packed',sum(x['packed']for x in coverage))
