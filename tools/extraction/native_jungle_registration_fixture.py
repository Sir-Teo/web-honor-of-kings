"""Original entry/Base initializer + original non-growth handle find/append.
Dictionary primitives and cached type hierarchy results are explicit providers.
"""
import struct
from unicorn.arm64_const import *
from native_hou_yi_16930_cleanup_fixtures import Fixture,data,rs
REGISTER=0x3d665d0;REGISTER_LENGTH=0x1064

def fixture(operation='register',uid=86,counter=0,uids=(),enabled=True,ownerActive=True,
            candidateNull=False,generation=7,existingVectorGeneration=None,ownerHandleGeneration=7):
 assert operation in['register','initialize']
 if candidateNull:assert operation=='register'
 f=Fixture([(REGISTER,REGISTER_LENGTH),(0x3d66588,0x48),(0x2cb5d6c,0x7c),(0x2cb5ea8,0x3c),
            (0x3d686b8,0x14),(0x2c99348,8),(0x2fa3a20,8),(0x2c991a4,4),
            (0x2c7a450,0x50),(0x2c7a898,0x210),(0x2c7c0dc,0x48),(0x2c7c124,0x4c),
            (0x2399cf0,0x48)],[])
 for slot in[0x4ac9bb0,0x4ae9708,0x4bb07a8,0x4bb07b8,0x4acaee8,0x4bb0818,0x4ac9b60,
              0x4ac8ca0,0x4ac8d20,0x4a1eef0,0x4a58680]:f.map(slot,8);f.q(slot,rs[slot])
 for slot,name in{0x4a7bc90:'dictionary-find',0x4a7bc40:'dictionary-insert',0x4b35530:'revive',0x4b34ef0:'soldier',0x4b383f8:'common',0x4bf1698:'assert'}.items():f.stub(slot,name)
 m,actor,owner,vt,cl,clvt,vector=0x200000,0x202000,0x203000,0x204000,0x205000,0x206000,0x207000
 f.q(actor,vt);f.w(actor+8,100);f.w(actor+12,generation);f.w(actor+0x30,uid);f.q(actor+0x10,owner);f.w(actor+0x18,ownerHandleGeneration);f.w(owner+12,7);f.b(owner+0xb4,int(ownerActive));f.b(actor+0x29,int(enabled));f.w(m+0x418,counter)
 f.stub(0x4c00100,'class');f.stub(0x4c00108,'is-common');f.q(vt+0x18,f.rq(0x4c00100));f.q(cl,clvt);f.q(clvt+0xb8,f.rq(0x4c00108))
 f.q(m+0x140,vector);f.w(m+0x158,64)
 count=0
 if existingVectorGeneration is not None:f.q(vector,actor);f.w(vector+8,existingVectorGeneration);count=1
 f.w(m+0x15c,count)
 dictionary={x&0xffffffff for x in uids};f.w(m+0x7c,len(dictionary));events=[]
 root,wrapper,battle=0x20a000,0x20b000,0x20c000
 for a,v in[(0x49afff0,0x4b83a58),(0x4b83a58,wrapper),(wrapper,root),(root+0x3b8,battle),(battle+0x88,m)]:f.map(a,8);f.q(a,v)
 f.w(battle+0x90,0)
 def hook(u,pc,size,unused):
  n=f.stubs.get(pc)
  if not n:return
  x=[u.reg_read(r)for r in[UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X2,UC_ARM64_REG_X3]]
  if n=='dictionary-find':
   key=f.rw(x[1]);present=key in dictionary;f.w(x[3],0 if present else -1);u.reg_write(UC_ARM64_REG_W0,int(present));events.append(dict(kind='uid-lookup',uid=key,present=present))
  elif n=='dictionary-insert':
   key=f.rw(x[1]);assert key not in dictionary;dictionary.add(key);f.w(m+0x7c,len(dictionary));obj=f.rq(x[1]+8)
   if obj:f.w(obj+8,f.rw(obj+8)+1)
   events.append(dict(kind='uid-insert',uid=key))
  elif n in['revive','soldier','common']:u.reg_write(UC_ARM64_REG_X0,{'revive':1,'soldier':2,'common':3}[n])
  elif n=='class':u.reg_write(UC_ARM64_REG_X0,cl)
  elif n=='is-common':u.reg_write(UC_ARM64_REG_W0,int(x[1]==3))
  elif n=='assert':events.append(dict(kind='vector-assert',passed=bool(x[3]&1)))
 f.u.hook_add(4,hook)
 if operation=='initialize':f.run(0x2cb5d6c,actor)
 else:f.run(REGISTER,m,0 if candidateNull else actor)
 entries=[]
 for i in range(f.rw(m+0x15c)):
  p=vector+i*24;entries.append(dict(sameCandidate=f.rq(p)==actor,generation=f.rw(p+8)))
 return dict(input=dict(operation=operation,uid=uid,counter=counter,uids=list(uids),enabled=enabled,ownerActive=ownerActive,candidateNull=candidateNull,generation=generation,existingVectorGeneration=existingVectorGeneration,ownerHandleGeneration=ownerHandleGeneration),uidAfter=f.rw(actor+0x30),counterAfter=f.rw(m+0x418),uidsAfter=sorted(dictionary),vectorAfter=entries,events=events,referenceCountAfter=f.rw(actor+8))
if __name__=='__main__':
 print(fixture());print(fixture('initialize',uid=0));print(fixture(existingVectorGeneration=7))
