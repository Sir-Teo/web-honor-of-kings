#!/usr/bin/env python3
"""Conservative same-basic-block ARM64 ADRP/LDR pointer-call annotation."""
import argparse,json,re,sqlite3
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--instructions',type=Path,required=True);p.add_argument('--slots',type=Path,required=True);p.add_argument('--methods',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();s=sqlite3.connect(a.slots);m=sqlite3.connect(a.methods);j=json.loads(a.instructions.read_text());ms=j.get('methods',[]) if isinstance(j,dict) else j
for method in ms:
 regs={};ptr={};calls=[]
 for line in method['assembly']:
  pc,ins=line.split(': ',1);hit=re.fullmatch(r'adrp (x\d+), #(0x[\da-f]+)',ins)
  if hit:regs[hit[1]]=int(hit[2],16);ptr.pop(hit[1],None);continue
  hit=re.fullmatch(r'ldr (x\d+), \[(x\d+), #(0x[\da-f]+)\]',ins)
  if hit:
   dest,base,off=hit.groups();slot=regs.get(base)
   regs.pop(dest,None);ptr.pop(dest,None)
   if slot is not None:
    slot+=int(off,16);r=s.execute('select target_rva from slots where slot_rva=?',(slot,)).fetchone()
    if r:ptr[dest]=(slot,r[0])
   continue
  hit=re.fullmatch(r'blr (x\d+)',ins)
  if hit:
   if hit[1]in ptr:
    slot,target=ptr[hit[1]];names=m.execute('select type_name,name from methods where rva=?',(target,)).fetchall();calls.append({'instructionRva':'0x'+pc,'slotRva':hex(slot),'targetRva':hex(target),'mappedMethods':['.'.join(x) for x in names]})
   for r in [f'x{i}' for i in range(19)]:regs.pop(r,None);ptr.pop(r,None)
   continue
  if ins.startswith(('bl ','b ','b.','cb','tb','ret')):regs.clear();ptr.clear();continue
  # Instructions with a register destination replace address knowledge.
  hit=re.match(r'(?:mov|add|sub|ldp|ldur|csel|and|orr|eor|ldr) (x\d+)',ins)
  if hit:regs.pop(hit[1],None);ptr.pop(hit[1],None)
 method['pointerCallsConservative']=calls
a.output.write_text(json.dumps(j,indent=2)+'\n');print(a.output)
