#!/usr/bin/env python3
"""Compute source managed resource key; isolated host ARM64 loop replay only."""
from pathlib import Path
import json,hashlib,struct
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from elftools.elf.elffile import ELFFile
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
R=Path(__file__).resolve().parents[2];F=Path('/Users/teodev/Developer/hok-reference');P=F/'recovered/libil2cpp-valid.so';cap=F/'recovered/current-tutorial/selected-artist-1028-i/lod-input-resource-key-actual-code.bin';receipt=json.loads(cap.with_suffix('.bin.json').read_text());b=cap.read_bytes();sha=lambda b:hashlib.sha256(b).hexdigest();assert receipt['sha256']==sha(b)and int(receipt['address'],16)==0x714e820000+0x7b56624
rows=[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(b,0x7b56624)];ii={int(i['rva'],16):(i['mnemonic'],i['operands'])for i in rows}
for a,v in {0x7b566d4:('sub','w9, w0, #0x5b'),0x7b566dc:('lsl','x8, x22, #5'),0x7b566e8:('sub','x8, x8, x22'),0x7b566f4:('add','x22, x8, w9, uxth')}.items():assert ii[a]==v
f=P.open('rb');e=ELFFile(f)
def source(a,l):
 s=next(s for s in e.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=a<a+l<=s['p_vaddr']+s['p_filesz']);f.seek(s['p_offset']+a-s['p_vaddr']);return f.read(l)
def key(text):
 # GetResourceKey passes range ending at firstdot, orfullUTF16length.
 text=text.split('.',1)[0];h=0
 for(x,)in struct.iter_unpack('<H',text.encode('utf-16le')):h=(31*h+(x+32 if 65<=x<=90 else x))&0xffffffffffffffff
 return h
def emulate(text):
 units=[x[0]for x in struct.iter_unpack('<H',text.encode('utf-16le'))];u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x7b56000,0x1000);u.mem_write(0x7b56624,b);u.mem_map(0xec9b000,0x1000);u.mem_map(0x90000000,0x1000);u.mem_write(0x90000000,bytes.fromhex('c0035fd6'));u.mem_write(0xec9b828,struct.pack('<Q',0x90000000));u.reg_write(UC_ARM64_REG_W20,0);u.reg_write(UC_ARM64_REG_W21,len(units));u.reg_write(UC_ARM64_REG_W24,0xffe6)
 def cb(uc,addr,size,_):
  if addr==0x90000000:uc.reg_write(UC_ARM64_REG_W0,units[uc.reg_read(UC_ARM64_REG_W1)])
 u.hook_add(UC_HOOK_CODE,cb);u.emu_start(0x7b566b4,0x7b566fc,count=100000);return u.reg_read(UC_ARM64_REG_X22)
text='SceneExport/Artist/ART_Valley_01_Lowest_Artist/ART_Valley_01_Lowest_Artist.asset';fixtures=[]
for original in ['AZaz@[_',text,text.lower()]:
 sliced=original.split('.',1)[0];expected=key(original);actual=emulate(sliced);assert actual==expected;fixtures.append({'input':original,'nativeRangeText':sliced,'pythonKeyHex':hex(expected),'isolatedNativeLoopKeyHex':hex(actual)})
assert key(text)==0x4865b5bf0613a8cc
eqbytes=source(0xcea51e4,16);eqrows=[(i.mnemonic,i.op_str)for i in Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(eqbytes,0xcea51e4)];assert eqrows==[('ldr','x8, [x0]'),('cmp','x8, x1'),('cset','w0, eq'),('ret','')]
eqfixtures=[]
for left,right in [(key(text),key(text)),(key(text),key(text)^0x100000001),(key(text),key(text)^0x8000000000000000),(0,0)]:
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0xcea5000,0x1000);u.mem_write(0xcea51e4,eqbytes);u.mem_map(0x1000000,0x1000);u.mem_write(0x1000000,struct.pack('<Q',left));u.reg_write(UC_ARM64_REG_X0,0x1000000);u.reg_write(UC_ARM64_REG_X1,right);u.emu_start(0xcea51e4,0xcea51f0);actual=u.reg_read(UC_ARM64_REG_W0);assert actual==int(left==right);eqfixtures.append({'left':hex(left),'right':hex(right),'sameDictionaryHash31':(((left&0xffffffff)^(left>>32))&0x7fffffff)==(((right&0xffffffff)^(right>>32))&0x7fffffff),'nativeEqualsResult':actual})
out={'schemaVersion':1,'authority':'Receipt-checked passive code and isolated HOST ARM64 arithmetic replay; no target function invoked.','managedCacheKey':{'candidate':text,'hex':'0x4865b5bf0613a8cc','unsignedDecimal':key(text),'normalization':'Substringbeforefirstdot; ASCIIA-Zlowered; rolling31 overUTF16codeunits modulo2^64. NoSharedprefix.','distinctFromQtsRegistryHash':True},'namedMethod':'StringExtension.JavaHashCodeIgnoreCaseInt64','rva':'0x7b56624','receipt':receipt,'instructions':rows,'upstreamSource':{'artifact':str(P),'sha256':sha(P.read_bytes()),'GetResourceKeyRange':{'rva':'0x58ea994','length':0x14c,'sha256':sha(source(0x58ea994,0x14c))},'GetResourceKey':{'rva':'0x6d5ff4c','length':0xe4,'sha256':sha(source(0x6d5ff4c,0xe4))}},'fixtures':fixtures,'sourceNumericEquality':{'helperRva':'0xcea51e4','helperSha256':sha(eqbytes),'wrapperRva':'0x7ab0ba4','fixtures':eqfixtures,'qualification':'Original source helper inisolatedhostemulation; current runtime wrapper/slot/nonlazy RGCTX checks are separatecollectorconditions.'},'limits':['This computes one exactcandidate managedcachekey; no cachehit, loadedresource ormesh identity asserted.','Hostemulation supplies only String.get_Chars results atboundcallback; arithmetic isexecutedfromretainednativeinstructions.','Raw source pathfirstdot rule andfiniteASCIIcandidate do notassert genericUnicodecasefolding.']}
p=R/'public/reference/native-scene/artist-cache-key.json';p.write_text(json.dumps(out,indent=2)+'\n');print(p,sha(p.read_bytes()))
