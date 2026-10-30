#!/usr/bin/env python3
"""Preserve bounded ARM64 ELF instructions; no function-boundary inference."""
import argparse,hashlib,json
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
p=argparse.ArgumentParser();p.add_argument('--binary',type=Path,required=True);p.add_argument('--rva',type=lambda x:int(x,0),required=True);p.add_argument('--length',type=int,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();assert 0<a.length<=65536
with a.binary.open('rb')as f:
 e=ELFFile(f);s=next(s for s in e.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=a.rva<s['p_vaddr']+s['p_filesz']);off=a.rva-s['p_vaddr']+s['p_offset'];assert a.rva+a.length<=s['p_vaddr']+s['p_filesz'];f.seek(off);b=f.read(a.length)
out={'binary':str(a.binary.resolve()),'binarySha256':hashlib.file_digest(a.binary.open('rb'),'sha256').hexdigest(),'rva':hex(a.rva),'sourceFileOffset':hex(off),'byteLength':len(b),'bytesSha256':hashlib.sha256(b).hexdigest(),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN).disasm(b,a.rva)],'limits':['Explicit bounded range, not inferred function boundaries or execution trace.']};a.output.write_text(json.dumps(out,indent=2)+'\n');print(a.output)
