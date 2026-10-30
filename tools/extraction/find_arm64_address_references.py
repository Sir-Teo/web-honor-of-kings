#!/usr/bin/env python3
"""Find bounded ADRP+ADD static candidates for selected ELF virtual addresses.
Intervening register writes and live-byte correspondence must be checked.
"""
import argparse,json,struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
p=argparse.ArgumentParser();p.add_argument('--binary',type=Path,required=True);p.add_argument('--target',type=lambda x:int(x,0),action='append',required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();targets=set(a.target);pages={v&~4095 for v in targets};out=[]
with a.binary.open('rb')as f:
 elf=ELFFile(f)
 for seg in elf.iter_segments():
  if seg['p_type']!='PT_LOAD'or not(seg['p_flags']&1):continue
  b=seg.data();ws=struct.unpack('<'+'I'*(len(b)//4),b[:len(b)//4*4]);base=seg['p_vaddr']
  for i,w in enumerate(ws):
   if w&0x9f000000!=0x90000000:continue
   imm=(w>>5&0x7ffff)<<2|(w>>29&3);imm=imm-(1<<21)if imm&(1<<20)else imm;page=((base+i*4)&~4095)+(imm<<12)
   if page not in pages:continue
   reg=w&31
   for k in range(i+1,min(i+9,len(ws))):
    v=ws[k]
    if v&0xff000000==0x91000000 and v>>5&31==reg:
     addr=page+((v>>10&4095)<<(12 if v>>22&1 else 0))
     if addr in targets:out.append({'adrpRva':hex(base+i*4),'addRva':hex(base+k*4),'targetRva':hex(addr),'distanceInstructions':k-i})
a.output.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
