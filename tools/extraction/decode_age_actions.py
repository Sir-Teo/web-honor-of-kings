#!/usr/bin/env python3
"""Bounded reader for shipped format1001 AGE action headers; incomplete payloads explicit."""
import argparse,hashlib,json,struct
from pathlib import Path
MASK=0xffffffff
def murmur64b(data,seed=0x5ab87):
 m=0x5bd1e995;r=24;h1=(seed^len(data))&MASK;h2=0;off=0;left=len(data)
 def mix(k):k=k*m&MASK;k^=k>>r;return k*m&MASK
 while left>=8:
  h1=(h1*m&MASK)^mix(int.from_bytes(data[off:off+4],'little'));off+=4;h2=(h2*m&MASK)^mix(int.from_bytes(data[off:off+4],'little'));off+=4;left-=8
 if left>=4:h1=(h1*m&MASK)^mix(int.from_bytes(data[off:off+4],'little'));off+=4;left-=4
 if left:
  h2^=int.from_bytes(data[off:off+left],'little');h2=h2*m&MASK
 h1^=h2>>18;h1=h1*m&MASK;h2^=h1>>22;h2=h2*m&MASK;h1^=h2>>17;h1=h1*m&MASK;h2^=h1>>19;h2=h2*m&MASK
 return h1<<32|h2
def namehash(s):v=murmur64b(s.encode('ascii',errors='replace'));return ((v>>32)^v)+1&MASK
class Reader:
 def __init__(self,b):self.b=b;self.o=16
 def get(self,fmt):s=struct.calcsize('<'+fmt);assert self.o+s<=len(self.b);v=struct.unpack_from('<'+fmt,self.b,self.o);self.o+=s;return v[0] if len(v)==1 else v
 def string(self):l=self.get('I');assert l<1024*1024 and self.o+l<=len(self.b);s=self.b[self.o:self.o+l].decode('utf8');self.o+=l;return s

def header(b):
 assert struct.unpack_from('<I',b)[0]==1001;assert struct.unpack_from('<I',b,4)[0]==len(b)
 r=Reader(b);n=r.get('I');assert n<4096;params=[{'name':r.string(),'value':r.get('i')}for _ in range(n)];refs=r.get('I');assert refs<4096
 out={'format':1001,'declaredBytes':len(b),'headerQwordRaw':hex(struct.unpack_from('<Q',b,8)[0]),'parameters':params,'referenceParameterCount':refs,'offset':r.o,'complete':False}
 refparams=[]
 for _ in range(refs):
  node={'offset':r.o,'name':r.string(),'typeHash':hex(r.get('I'))}
  if node['typeHash']=='0x72f31961':node['value']=r.get('3i');node['type']='VInt3'
  elif node['typeHash']=='0x7a7225b8':node['value']=r.string();node['type']='System.String'
  else:
   out.update(referenceParameters=refparams+[node],offset=r.o,stoppedAtUnknownReferenceType=True);return out
  refparams.append(node)
 out['referenceParameters']=refparams
 out.update(durationRaw=r.get('i'),flags=r.get('B'),trackCount=r.get('I'));assert out['trackCount']<4096;out['offset']=r.o
 tracks=[]
 for ti in range(out['trackCount']):
  start=r.o;hv=r.get('I');size=r.get('I');end=r.o+size;assert end<=len(b)-4
  t={'index':ti,'byteOffset':start,'typeHash':hex(hv),'bodyBytes':size,'kind':r.get('b'),'enabled':bool(r.get('B'))}
  hasName=r.get('B');assert hasName in [0,1]
  if hasName:t['discardedName']=r.string()
  flags=r.get('B');t['flags']=flags
  if flags&2:t['conditionLogic']=r.string()
  t['flag9']=r.get('B');t['flagsAB']=r.get('B');t['rawIndex']=r.get('i');nc=r.get('I');assert nc<4096;t['conditions']=[{'id':r.get('i'),'value':bool(r.get('B'))}for _ in range(nc)]
  if t['kind']!=0 and t['kind']&1:
   ns=r.get('I');assert ns<4096;t['skinOrAvatarIds']=[r.get('I')for _ in range(ns)]
  ne=r.get('I');assert ne<4096;events=[]
  for ei in range(ne):
   ev={'index':ei,'byteOffset':r.o,'startRaw':r.get('i'),'durationRaw':r.get('i')};np=r.get('I');assert np<4096;props=[]
   for _ in range(np):
    prop={'byteOffset':r.o,'propertyIndex':r.get('B')};ln=r.get('I');assert ln>0 and r.o+ln<=end;v=r.b[r.o:r.o+ln];r.o+=ln;prop.update(byteLength=ln,rawHex=v.hex(),isReference=bool(v[0]));assert v[0]in [0,1]
    if v[0]:
     z=Reader(v);z.o=1;prop['referenceName']=z.string();assert z.o==len(v)
    elif len(v)>=5:
     sl=struct.unpack_from('<I',v,1)[0]
     if sl+5==len(v):
      try:prop['lengthPrefixedUtf8Candidate']=v[5:].decode('utf8')
      except UnicodeDecodeError:pass
    props.append(prop)
   ev['properties']=props;events.append(ev)
  t['events']=events;t['endByteOffset']=r.o;assert r.o==end,(ti,r.o,end);tracks.append(t)
 out['tracks']=tracks;out['footerOffset']=r.o;out['footer']=hex(r.get('I'));out['complete']=r.o==len(b);assert out['complete'];return out
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('files',nargs='+',type=Path);p.add_argument('--output',type=Path,required=True);a=p.parse_args();out=[]
 for path in a.files:
  b=path.read_bytes()
  try:out.append({'path':str(path.resolve()),'sha256':hashlib.sha256(b).hexdigest(),**header(b)})
  except Exception as e:out.append({'path':str(path.resolve()),'error':str(e)or type(e).__name__})
 a.output.write_text(json.dumps(out,indent=2)+'\n')
