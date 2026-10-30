"""Exact size-framed native DOM reader used for navigation sidecar extraction."""
import struct

def parse_native_dom(b):
 def u(p):return struct.unpack_from('<I',b,p)[0]
 def block(p,limit):
  n=u(p);assert n>=4 and p+n<=limit;return b[p+4:p+n],(p+n+3)//4*4,p+4
 count=0
 def node(p,limit):
  nonlocal count
  start=p;end=p+u(p);assert p+4<=end<=limit;p+=4;name,p,_=block(p,end);name=name.decode();az=u(p);ae=p+az;assert 4<=az and ae<=end;attrs={}
  if az>4:
   n=u(p+4);at=p+8
   for _ in range(n):
    en=at+u(at);assert en<=ae;key,at,_=block(at+4,en);val,at,vo=block(at,en);assert at==en;attrs[key.decode()]={'bytes':val,'offset':vo}
   assert at==ae
  p=ae;content,p,co=block(p,end);cs=u(p);ce=p+cs;assert ce==end;children=[]
  if cs>4:
   n=u(p+4);p+=8
   for _ in range(n):c,p=node(p,ce);children.append(c)
   assert p==ce
  count+=1;return {'offset':start,'size':end-start,'name':name,'attributes':attrs,'content':content,'contentOffset':co,'children':children},end
 root,end=node(0,len(b));assert end==len(b);return root,count
