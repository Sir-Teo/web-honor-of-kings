#!/usr/bin/env python3
"""Disassemble bounded registered ARM64 methods; no target execution.
A next mapped method is an upper bound only, not a proven function boundary.
"""
import argparse,hashlib,json,sqlite3
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
p=argparse.ArgumentParser();p.add_argument('--binary',type=Path,required=True);p.add_argument('--map',type=Path,required=True);p.add_argument('--rva',type=lambda x:int(x,0),action='append',required=True);p.add_argument('--max-bytes',type=int,default=8192);p.add_argument('--output',type=Path,required=True);a=p.parse_args();c=sqlite3.connect(a.map);c.row_factory=sqlite3.Row;out=[]
with a.binary.open('rb') as f:
 e=ELFFile(f);segments=[dict(s.header) for s in e.iter_segments() if s['p_type']=='PT_LOAD'];d=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
 for rva in a.rva:
  methods=[dict(x) for x in c.execute('select * from methods where rva=?',(rva,))];n=c.execute('select min(rva) from methods where rva>?',(rva,)).fetchone()[0];size=min(a.max_bytes,n-rva if n else a.max_bytes);s=next(x for x in segments if x['p_vaddr']<=rva<x['p_vaddr']+x['p_filesz']);offset=rva-s['p_vaddr']+s['p_offset'];f.seek(offset);b=f.read(size);out.append({'rva':hex(rva),'mappedMethods':methods,'upperBoundNextMappedMethod':hex(n) if n else None,'sourceFileOffset':hex(offset),'byteLength':len(b),'bytesSha256':hashlib.sha256(b).hexdigest(),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}' for i in d.disasm(b,rva)]})
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps({'binary':str(a.binary.resolve()),'binarySha256':hashlib.file_digest(a.binary.open('rb'),'sha256').hexdigest(),'map':str(a.map.resolve()),'methods':out,'limits':['Static ARM64 instructions are observations, not a decompiler or execution trace.','Bounds may include unmapped helper functions or data.']},indent=2)+'\n');print(str(a.output))
