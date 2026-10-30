#!/usr/bin/env python3
"""Join metadata virtual slots to bounded actor-builder load/call/store windows.
Reports static correspondence, not observed runtime dispatch or branch activity.
"""
import argparse,json,re,sqlite3,struct
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--metadata',type=Path,required=True);p.add_argument('--methods',type=Path,required=True);p.add_argument('--instructions',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();b=a.metadata.read_bytes();mo=struct.unpack_from('<I',b,48)[0];c=sqlite3.connect(a.methods);slots={}
for mi,n in c.execute('select method_index,name from methods where type_name="ResHeroCfgInfoWrapper"'):
 m=struct.unpack_from('<6I4H',b,mo+mi*32)
 if m[-2]!=65535:slots[hex(0x138+m[-2]*16)]={'name':n,'methodIndex':mi,'metadataVirtualSlot':m[-2]}
j=json.loads(a.instructions.read_text());m=next(x for x in j['methods'] if x['rva']=='0x57ee53c');out=[]
for i,line in enumerate(m['assembly']):
 hit=re.search(r'ldr x8, \[x0, #(0x[\da-f]+)\]',line)
 if hit and hit[1]in slots:
  window=m['assembly'][i:i+7];store=next((re.search(r'str w0, \[x19, #(0x[\da-f]+)\]',x) for x in window if 'str w0' in x),None);out.append({**slots[hit[1]],'classVtableByteOffset':hit[1],'loadInstruction':line,'destinationActorStaticOffset':store[1] if store else None,'instructions':window})
a.output.write_text(json.dumps({'authority':'Metadata virtual-slot index and original ARM64 builder instruction correspondence','limits':['No runtime builder invocation or active dynamic class was observed.','Review the preserved instruction windows; named Wrapper and Proxy methods share these metadata slots.'],'copies':out},indent=2)+'\n');print(a.output)
