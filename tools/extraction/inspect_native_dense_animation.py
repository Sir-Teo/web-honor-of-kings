#!/usr/bin/env python3
"""Retain bounded shipped Unity dense evaluator instructions; never execute target code."""
import hashlib,json
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
root=Path(__file__).resolve().parents[2];binary=Path('/Users/teodev/Developer/hok-reference/recovered/libunity-valid.so');destination=root/'public/reference/native-kill-notify/dense-evaluator.json'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
with binary.open('rb')as f:
 elf=ELFFile(f);segments=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD'];relocations={r['r_offset']:r['r_addend']for r in elf.get_section_by_name('.rela.dyn').iter_relocations()};cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
 def read(address,length):
  s=next(s for s in segments if s['p_vaddr']<=address and address+length<=s['p_vaddr']+s['p_filesz']);offset=address-s['p_vaddr']+s['p_offset'];f.seek(offset);return offset,f.read(length)
 def string(address):return read(address,180)[1].split(b'\0')[0].decode()
 def capture(name,address,length):
  offset,data=read(address,length);return {'name':name,'rva':hex(address),'sourceFileOffset':hex(offset),'byteLength':length,'bytesSha256':hashlib.sha256(data).hexdigest(),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in cs.disasm(data,address)]}
 names=0x1c15a48;functions=0x1c170d8;registration=[]
 for index in[10,77]:registration.append({'index':index,'namePointerSlot':hex(names+index*8),'functionPointerSlot':hex(functions+index*8),'name':string(relocations[names+index*8]),'functionRva':hex(relocations[functions+index*8])})
 assert registration[0]['name']=='UnityEngine.Animation::Sample'and registration[1]['name']=='UnityEngine.AnimationClip::SampleAnimation'
 assert registration[1]['functionRva']=='0xa3793c'
 plt=elf.get_section_by_name('.plt');index=(0x1be9180-plt['sh_addr']-32)//16;r=list(elf.get_section_by_name('.rela.plt').iter_relocations())[index];symbol=elf.get_section_by_name('.dynsym').get_symbol(r['r_info_sym']).name;assert symbol=='modff'
 ranges=[capture(*args)for args in[
  ('parallel internal-call registration arrays',0x1845400,0xb0),
  ('AnimationClip.SampleAnimation registered wrapper',0xa3793c,0x24),
  ('selected self-clip sampling call with float time argument',0x13d0ed4,0xb0),
  ('dense interval selection and packed scalar/vector decoding',0x141c8a8,0x328),
  ('unpacked dense float interpolation',0x141ccd4,0x98),
  ('unpacked u16 scalar/vector dense interpolation',0x141db0c,0x1b4),
  ('dense serialized frame/count/rate/begin layout',0x19c33d8,0x488),
  ('serialized optimized u16 sample array pointer/count',0x19c3860,0x110),
  ('serialized curve-info array pointer/count',0x19c3c88,0x108),
  ('runtime packed frame stride derivation and zero branch',0x19c4004,0xa8),
 ]]
 by_name={r['name']:r['assembly']for r in ranges};flat='\n'.join(s for r in ranges for s in r['assembly'])
 for expected in ['184545c: ldr x19, [x22, x8]','1845460: ldr x20, [x25, x8]','a3795c: b #0x13d0b88','13d0f7c: bl #0x141c7b8','141c8e0: bl #0x1be9180','141db18: bl #0x1be9180','141dbbc: fmla v1.4s, v2.4s, v0.4s','141dcb0: fmla v5.4s, v1.4s, v0.4s']:
  assert expected in flat,expected
 serializedFields=[{'labelRva':hex(address),'name':string(address),'clipOffset':offset} for address,offset in [(0x176e96,'0x18'),(0x24a74b,'0x1c'),(0x209aeb,'0x20'),(0x1ae0b9,'0x24'),(0x1a4c98,'0x38/count,0x40/relativePointer'),(0x1f6ab2,'0x48/count,0x50/relativePointer')]]
proof={'schemaVersion':1,'binary':str(binary),'binarySha256':sha(binary),'evidenceType':'Static retained ELF instructions and relocation entries; no target execution or mutation.','registration':registration,'serializedFields':serializedFields,'modff':{'pltRva':'0x1be9180','relocationSymbol':symbol},'ranges':ranges,'interpretation':{'interval':'p=float32(float32(time-begin)*sampleRate); modff(p,&integerPart) returns signed fractional part. fcvtzs converts the integral float to int. lower=min(max(integerPart,0),frameCount-1); upper=min(max(integerPart+1,0),frameCount-1).','value':'For source type2 vec3 and type3 scalar, endpoint=minimum+scale*u16. Native FMLA/FMA decodes endpoints, FSUB forms next-previous, FMLA returns previous+fraction*(next-previous). This is linear interpolation, not rounding to nearest or step sampling.','formatJoin':'Deserializer labels m_DenseClip at19c33d8; frame/count/rate/begin stored at clip+18/+1c/+20/+24; optimized sample count/pointer at+38/+40; curve-info count/pointer at+48/+50. Evaluator reads these same offsets. Runtime+58 selects packed vs unpacked frame stride; both paths interpolate decoded endpoints.','timeScope':'The helper receives already wrapped clip time. Browser sampler only supports retained[0,3] interval; this does not establish Default wrap behavior or queue/speed policy.','precision':'Use float32 subtraction/product, modff integer/fraction and endpoint/delta rounding. JavaScript double evaluation followed by fround models native fused operations numerically; bit identity for all native FMA corner cases is not claimed.'},'selectedSource':{'clipFileKey':'c65a316ad4c1d0ed','clipPathId':'2890212194402144037','clipName':'Common_2Head','frameCount':92,'curveCount':4,'sampleRate':30,'begin':0,'curveTypes':[2,3]},'limits':['Named API call chain and common evaluator are statically bound, not an observation that a banner was sampled in a running battle.','Scope excludes quaternion branches, raw-track decoders and other storage formats.','No consumer, Game, main or shared REA target was changed.']}
destination.write_text(json.dumps(proof,indent=2)+'\n');print(destination);print('sha256',sha(destination))
