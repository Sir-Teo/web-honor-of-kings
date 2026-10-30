#!/usr/bin/env python3
"""Read-only bounded NRBF data graph; no CLR type loading/deserialization.
Record framing follows Microsoft MS-NRBF RecordTypeEnumeration and
ClassWithMembersAndTypes specifications. Unsupported records fail explicitly.
"""
import argparse,collections,hashlib,json,math,struct
from pathlib import Path
class Reader:
 def __init__(self,b):self.b=b;self.p=0;self.objects={};self.meta={};self.libraries={};self.records=collections.Counter();self.root=None
 def take(self,n):
  if n<0 or self.p+n>len(self.b):raise ValueError(f'Out of bounds at {self.p}+{n}')
  out=self.b[self.p:self.p+n];self.p+=n;return out
 def unpack(self,fmt):return struct.unpack('<'+fmt,self.take(struct.calcsize('<'+fmt)))[0]
 def string(self):
  n=0
  for i in range(5):
   v=self.unpack('B');n|=(v&127)<<(7*i)
   if v<128:break
  else:raise ValueError('Invalid string length')
  return self.take(n).decode('utf8')
 def prim(self,t):
  formats={1:'?',2:'B',3:'H',6:'d',7:'h',8:'i',9:'q',10:'b',11:'f',12:'q',13:'Q',14:'H',15:'I',16:'Q'}
  if t in formats:return self.unpack(formats[t])
  if t==18:return self.string()
  if t==17:return None
  raise ValueError(f'Unsupported primitive {t} at {self.p}')
 def additional(self,t):
  if t in[0,7]:return self.unpack('B')
  if t==3:return self.string()
  if t==4:return{'name':self.string(),'library':self.unpack('i')}
  if t in [1,2,5,6]:return None
  raise ValueError('Unsupported binary type '+str(t))
 def value(self,t,info):return self.prim(info)if t==0 else self.record()
 def values(self,t,info,count):
  if not 0<=count<=1000000:raise ValueError('Array count outside bound')
  out=[]
  while len(out)<count:
   val=self.value(t,info)
   if isinstance(val,dict)and'$nullRun'in val:
    n=val['$nullRun']
    if n<=0 or len(out)+n>count:raise ValueError('Invalid null run')
    out.extend([None]*n)
   else:out.append(val)
  return out
 def put(self,i,value):
  if str(i)in self.objects:raise ValueError('Duplicate object ID '+str(i))
  self.objects[str(i)]=value;return{'$ref':i}
 def record(self):
  start=self.p;r=self.unpack('B');self.records[r]+=1
  if r==0:
   self.root=self.unpack('i');header=self.unpack('i');major=self.unpack('i');minor=self.unpack('i')
   if(major,minor)!=(1,0):raise ValueError('Unexpected header version')
   return{'headerId':header,'major':major,'minor':minor}
  if r==12:
   i=self.unpack('i');self.libraries[str(i)]=self.string();return self.record()
  if r in [4,5]:
   i=self.unpack('i');name=self.string();count=self.unpack('i')
   if not 0<=count<=2048:raise ValueError('Member count bound')
   names=[self.string()for _ in range(count)];types=list(self.take(count));infos=[self.additional(t)for t in types];lib=self.unpack('i')if r==5 else None;meta={'name':name,'names':names,'types':types,'infos':infos,'library':lib};self.meta[i]=meta
  elif r==1:
   i=self.unpack('i');mid=self.unpack('i')
   if mid not in self.meta:raise ValueError('Unknown class metadata ID '+str(mid))
   meta=self.meta[mid]
  elif r==6:
   i=self.unpack('i');return self.put(i,{'kind':'string','text':self.string(),'offset':start})
  elif r==9:return{'$ref':self.unpack('i')}
  elif r==10:return None
  elif r in[13,14]:return{'$nullRun':self.unpack('B'if r==13 else'i')}
  elif r==8:return self.prim(self.unpack('B'))
  elif r in[7,15,16,17]:
   i=self.unpack('i');kind=None;lower=[]
   if r==7:
    kind=self.unpack('B');rank=self.unpack('i')
    if not 1<=rank<=8:raise ValueError('Array rank bound')
    lengths=[self.unpack('i')for _ in range(rank)];lower=[self.unpack('i')for _ in range(rank)]if kind>=3 else[];t=self.unpack('B');info=self.additional(t);count=math.prod(lengths)
   else:
    count=self.unpack('i');lengths=[count];t=0 if r==15 else 1 if r==17 else 2;info=self.unpack('B')if r==15 else None
   row={'kind':'array','offset':start,'lengths':lengths,'lowerBounds':lower,'binaryType':t,'additional':info,'items':[]};ref=self.put(i,row);row['items']=self.values(t,info,count);return ref
  elif r==11:return{'$end':True}
  else:raise ValueError(f'Unsupported record {r} at {start}')
  row={'kind':'class','offset':start,'type':meta['name'],'library':meta['library'],'members':{}};ref=self.put(i,row)
  for name,t,info in zip(meta['names'],meta['types'],meta['infos']):row['members'][name]=self.value(t,info)
  return ref
 def parse(self):
  if not self.b or self.b[0]!=0:raise ValueError('Missing stream header record')
  self.record()
  if self.root is None:raise ValueError('Missing stream header')
  ended=False
  while self.p<len(self.b):
   if self.record()=={'$end':True}:ended=True;break
  if not ended:raise ValueError('Missing MessageEnd record')
  if self.p!=len(self.b):raise ValueError('Trailing data after message end')
  if str(self.root)not in self.objects:raise ValueError('Missing root object')
  def check(v):
   if isinstance(v,dict):
    if'$ref'in v and str(v['$ref'])not in self.objects:raise ValueError('Unresolved object ID '+str(v))
    for x in v.values():check(x)
   elif isinstance(v,list):
    for x in v:check(x)
  check(self.objects)
  return{'schema':1,'rootId':self.root,'bytes':len(self.b),'consumed':self.p,'sha256':hashlib.sha256(self.b).hexdigest(),'libraries':self.libraries,'recordCounts':dict(self.records),'objects':self.objects,'limits':['Data graph only; no constructors, CLR type loads or target execution.','Unsupported record types and malformed references/extents fail explicitly.']}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('input',type=Path);p.add_argument('output',type=Path);a=p.parse_args();out=Reader(a.input.read_bytes()).parse();a.output.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print(json.dumps({k:v for k,v in out.items()if k not in ['objects','libraries']}))
