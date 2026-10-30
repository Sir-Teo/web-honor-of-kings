#!/usr/bin/env python3
"""Inspect the retained size-framed native artist DOM without running its loader.
Every block, count and child extent is checked. Attribute byte types remain raw;
printable UTF8 and little-endian int32 views are labeled representations only.
"""
import argparse,hashlib,json,struct
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('input',type=Path);p.add_argument('output',type=Path);a=p.parse_args();b=a.input.read_bytes()
def u(pos):return struct.unpack_from('<I',b,pos)[0]
def aligned(pos):return(pos+3)//4*4
def block(pos,limit):
 size=u(pos);assert size>=4 and pos+size<=limit
 return b[pos+4:pos+size],aligned(pos+size),size
count=0
def node(pos,limit):
 global count
 start=pos;size=u(pos);end=start+size;assert 4<=size and end<=limit;pos+=4
 name,pos,_=block(pos,end);name=name.decode('utf8');attrs={};asize=u(pos);aend=pos+asize;assert aend<=end
 if asize>4:
  acount=u(pos+4);at=pos+8
  for _ in range(acount):
   attrstart=at;attrend=at+u(at);assert attrend<=aend;key,at,_=block(at+4,attrend);valueStart=at+4;value,at,_=block(at,attrend);assert at==attrend
   text=None
   try:
    decoded=value.decode('utf8')
    if all(x.isprintable()for x in decoded):text=decoded
   except UnicodeError:pass
   item={'rawHex':value.hex(),'byteOffset':valueStart,'length':len(value)}
   if text is not None:item['utf8']=text
   if len(value)%4==0:item['littleEndianInt32View']=list(struct.unpack('<'+'i'*(len(value)//4),value))
   attrs[key.decode('utf8')]=item
  assert at==aend
 pos=aend;content,pos,_=block(pos,end);cs=u(pos);cend=pos+cs;assert cend==end;children=[]
 if cs>4:
  cc=u(pos+4);pos+=8
  for _ in range(cc):
   child,pos=node(pos,cend);children.append(child)
  assert pos==cend
 count+=1;return {'offset':start,'size':size,'nodeName':name,'attributes':attrs,'contentHex':content.hex(),'children':children},end
root,end=node(0,len(b));assert end==len(b);a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps({'input':str(a.input.resolve()),'sha256':hashlib.sha256(b).hexdigest(),'nodeCount':count,'authority':'shipped artist DOM bytes; block framing validated independently','attributeTypes':'raw bytes retained; integer/UTF8 views do not establish loader semantics','root':root},indent=2)+'\n');print('nodes',count,'consumed',end)
def view(n,depth=0):
 attrs={k:v.get('utf8',v.get('littleEndianInt32View',v['rawHex']))for k,v in n['attributes'].items()};print(' '*depth,n['nodeName'],attrs)
 if depth<2:
  for c in n['children']:view(c,depth+1)
view(root)
