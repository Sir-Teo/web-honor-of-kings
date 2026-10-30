#!/usr/bin/env python3
"""Passive procfs endpoint capture. Run only at a coordinated native tutorial endpoint."""
import argparse,sys,struct,json,hashlib
from pathlib import Path
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered')
from beam_trace import read,r,base
p=argparse.ArgumentParser();p.add_argument('--label',required=True);args=p.parse_args()
assert args.label.replace('-','').isalnum()
items=[]
def get(n,a,l):
 name='tutorial-move-'+args.label+'-'+n;d=read(name,a,l);path=r/(name+'.bin');j=json.loads(path.with_suffix('.bin.json').read_text());assert hashlib.sha256(d).hexdigest()==j['sha256'];items.append({'name':n,'receipt':j});return d
def q(d,o):return struct.unpack_from('<Q',d,o)[0]&0xffffffffffffff
def u(d,o):return struct.unpack_from('<I',d,o)[0]
fb=get('frame-begin',0x719082f630,0xb0)
a=get('actor',0x719067ea48,0x400);assert u(a,0xc)==9 and u(a,0x50)==169
entity=q(a,0x2f0);e=get('entity',entity,0x140);assert u(e,0x28)==1
container=q(e,0x48);c=get('entity-indexed',container,0x90)
idx=0
if u(c,0x50):idx=struct.unpack_from('<H',get('entity-index-record',q(c,0x30),4),2)[0]
vector=q(c,0x10);v=get('transform-selected-entry',vector+idx*24,24)
t=q(v,0);transform=get('physical-transform',t,0xc0);assert u(transform,0xc)==u(v,8)
posptr=q(transform,0x60);pos=get('physical-position',posptr,16)
fe=get('frame-end',0x719082f630,0xb0)
xyz=struct.unpack_from('<3i',pos)
out={'authority':'Passive existing-process non-atomic endpoint; no calls, writes or input','label':args.label,'hostActor':'0x719067ea48','entity':hex(entity),'physicalTransform':hex(t),'positionPointer':hex(posptr),'positionRawInt3':xyz,'representationBytes':list(pos[12:]),'normalizedFlagD':bool(pos[13]),'sharedFrameOutputLocalFloat3ConditionalOnNormalized':[struct.unpack('<f',struct.pack('<f',struct.unpack('<f',struct.pack('<f',v))[0]*struct.unpack('<f',bytes.fromhex('6f12833a'))[0]))[0] for v in xyz] if pos[13] else None,'frameBracket':[u(fb,0x5c),u(fe,0x5c)],'clock80Bracket':[u(fb,0x80),u(fe,0x80)],'interval58':[u(fb,0x58),u(fe,0x58)],'limits':['Packed position is retained including representation bytes; no unproved cell/origin resolution.','Shared-frame producer writes localPosition; parent/world transform remains separate.','Endpoint spans multiple frames; not an atomic process snapshot.','Tutorial mode/current modifiers apply; not a normal-match default.'],'captures':items}
path=Path('/Users/teodev/Developer/hok-reference/recovered')/('tutorial-move-'+args.label+'.json');path.write_text(json.dumps(out,indent=2)+'\n');print(path);print(json.dumps({k:v for k,v in out.items() if k!='captures'}))
