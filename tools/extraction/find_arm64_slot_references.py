#!/usr/bin/env python3
"""Find bounded ADRP+LDR candidate references to selected runtime pointer slots."""
import argparse,json,struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
p=argparse.ArgumentParser();p.add_argument('--binary',type=Path,required=True);p.add_argument('--slot',type=lambda x:int(x,0),action='append',required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();slots=set(a.slot);pages={x&~4095 for x in slots};out=[]
with a.binary.open('rb') as f:
 elf=ELFFile(f)
 for s in elf.iter_segments():
  if s['p_type']!='PT_LOAD' or not(s['p_flags']&1):continue
  b=s.data();words=struct.unpack('<'+'I'*(len(b)//4),b[:len(b)//4*4]);base=s['p_vaddr']
  for i,w in enumerate(words):
   if w&0x9f000000!=0x90000000:continue
   imm=((w>>5&0x7ffff)<<2)|(w>>29&3);imm=imm-(1<<21) if imm&(1<<20) else imm;page=((base+i*4)&~4095)+(imm<<12)
   if page not in pages:continue
   reg=w&31
   for j in range(i+1,min(i+9,len(words))):
    v=words[j]
    if v&0xffc00000==0xf9400000 and v>>5&31==reg:
     slot=page+(v>>10&4095)*8
     if slot in slots:out.append({'adrp':hex(base+i*4),'load':hex(base+j*4),'slot':hex(slot),'distanceInstructions':j-i,'limits':'Candidate only; inspect intervening register writes and call target use.'})
a.output.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
