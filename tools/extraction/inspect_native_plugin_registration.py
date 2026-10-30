#!/usr/bin/env python3
"""Parse one bounded passive registration-list capture, never inspect live memory."""
import argparse, hashlib, json, struct
from pathlib import Path
p = argparse.ArgumentParser()
p.add_argument('--pointer', type=Path, required=True)
p.add_argument('--bss', type=Path, required=True)
p.add_argument('--base', type=lambda x:int(x,0), required=True)
p.add_argument('--output', type=Path, required=True)
a=p.parse_args();pointer=a.pointer.read_bytes();data=a.bss.read_bytes()
if len(pointer)!=8 or len(data)>1048576:raise SystemExit('Invalid bounded capture')
head=struct.unpack('<Q',pointer)[0];seen=set();rows=[]
while head:
    if head in seen:raise SystemExit('Cyclic registration list')
    seen.add(head);offset=head-a.base
    if offset<0 or offset+112>len(data):raise SystemExit('List leaves captured extent; incomplete')
    next_node=struct.unpack_from('<Q',data,offset)[0]
    kind,company,ident=struct.unpack_from('<III',data,offset+8)
    factory,parameters=struct.unpack_from('<QQ',data,offset+24)
    rows.append({'address':hex(head),'type':kind,'company':company,'pluginId':ident,
                 'effectFactory':hex(factory),'parameterFactory':hex(parameters)})
    head=next_node
def source(path):
    return {'path':str(path.resolve()),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),
            'receipt':str(path)+'.json'}
report={'schemaVersion':1,'authority':'Passive process3236 snapshot; static registration layout corroborated in source constructor',
    'pointerSource':source(a.pointer),'bssSource':source(a.bss),'base':hex(a.base),
    'listTerminatedAtNull':True,'registrationCount':len(rows),'registrations':rows,
    'company250Present':any(r['company']==250 for r in rows),
    'limits':['This is the AkSoundEngine shared-library registration list at the untouched legal gate, not all possible future dynamic registrations.',
              'The absence of a plugin at this time does not establish its later gameplay behavior or justify bypassing its source effect.']}
a.output.write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({'registrations':len(rows),'company250Present':report['company250Present']}))
