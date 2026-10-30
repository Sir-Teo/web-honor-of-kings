#!/usr/bin/env python3
"""Reproduce selected AGE type identities from native registration and retained bytes."""
import argparse,hashlib,json,re,struct
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--instructions',type=Path,required=True);p.add_argument('--metadata',type=Path,required=True);p.add_argument('--records',type=Path,required=True);p.add_argument('--metadata-load-address',type=lambda x:int(x,0),required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();j=json.loads(a.instructions.read_text());assert j['binarySha256']=='b862fcfcd3732eba0bb6e7a7f442d8a175b80524bcccf1193906d13abc6daa86';m=j['methods'][0];regs={};loads={};pending=None;last=None;pairs=[]
for line in m['assembly']:
 pc,ins=line.split(': ',1)
 hit=re.fullmatch(r'adrp (x\d+), #(0x[\da-f]+)',ins)
 if hit:regs[hit[1]]=int(hit[2],16);continue
 hit=re.fullmatch(r'add (x\d+), (x\d+), #(0x[\da-f]+)',ins)
 if hit:
  d,s,v=hit.groups();regs[d]=regs.get(s,0)+int(v,16) if s in regs else None;continue
 hit=re.fullmatch(r'ldr (x\d+), \[(x\d+)(?:, #((?:0x[\da-f]+)|(?:\d+)))?\]',ins)
 if hit:
  d,s,v=hit.groups();address=regs.get(s);loads[d]=address+int(v or '0',16) if address is not None else None;regs.pop(d,None);continue
 hit=re.fullmatch(r'mov w1, #(0x[\da-f]+|\d+)',ins)
 if hit:last=int(hit[1],0);continue
 hit=re.fullmatch(r'movk w1, #(0x[\da-f]+), lsl #16',ins)
 if hit:last=(last&65535)|(int(hit[1],16)<<16);continue
 hit=re.fullmatch(r'blr (x\d+)',ins)
 if hit:
  slot=loads.get(hit[1]);
  if slot==0xecb1948:pending=loads.get('x0');last=None
  elif slot==0xed4ce68:
   assert pending is not None and last is not None,(pc,pending,last);pairs.append({'addRva':'0x'+pc,'typeHash':hex(last),'typeHandleSlotRva':hex(pending)})
  for r in [f'x{i}' for i in range(19)]:regs.pop(r,None);loads.pop(r,None)
  continue
 hit=re.match(r'mov (x\d+), (x\d+)',ins)
 if hit:
  d,s=hit.groups();value=regs.get(s);regs[d]=value;loads[d]=loads.get(s)
  continue
metadata=a.metadata.read_bytes();so=struct.unpack_from('<I',metadata,24)[0]
def st(i):p=so+i;return metadata[p:metadata.index(0,p)].decode()
resolved=[]
for x in pairs:
 p=a.records/(x['typeHash']+'-type.bin')
 if not p.is_file():continue
 b=p.read_bytes();data,bits=struct.unpack_from('<QI',b);code=bits>>16&255;x['typeCode']=code;x['typeRecord']=str(p.resolve());x['typeRecordSha256']=hashlib.sha256(b).hexdigest()
 if code in [0x11,0x12]:
  off=data-a.metadata_load_address;assert 0<=off<len(metadata)-8;ni,nsi=struct.unpack_from('<II',metadata,off);x.update(name=st(ni),namespace=st(nsi),metadataFileOffset=hex(off))
 elif code==14:x.update(name='String',namespace='System')
 if 'name'in x:resolved.append(x)
assert len(pairs)==50,'Unexpected static registry shape'
a.output.write_text(json.dumps(resolved,indent=2)+'\n');print(json.dumps({'staticPairs':len(pairs),'resolvedFromRetainedTypeRecords':len(resolved),'output':str(a.output)}))
