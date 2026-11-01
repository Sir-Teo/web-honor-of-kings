"""Whole original Parallel task forwarding and node kernel, prepared children."""
import struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from native_jungle_bt_sequence_fixture import machine
from angela_death_static import read
CODE=[(0x26698b8,0x18),(0x266fd90,0x224),(0x2662bdc,8)]
LOAD_CODE=(0x266fb50,0x234)
LITERALS={0x10b2761:'FAIL_ON_ONE',0x10653f0:'FAIL_ON_ALL',0x1059098:'SUCCEED_ON_ONE',0x104dac1:'SUCCEED_ON_ALL',
 0x103abc9:'EXIT_NONE',0x10590a7:'EXIT_ABORT_RUNNINGSIBLINGS',0x10b89f5:'CHILDFINISH_ONCE',0x10e3896:'CHILDFINISH_LOOP'}

def policies(properties):
 # Selected value handlers only. Initialized property-name strings are not
 # all observed, so this is deliberately not a complete XML-loader replay.
 entries={'FailurePolicy':0x266fc7c,'SuccessPolicy':0x266fcc0,'ExitPolicy':0x266fd08,'ChildFinishPolicy':0x266fc34}
 u,W,Q,I=machine();node,data,strings,stack,stop,stubs=[0x21000000+i*4096 for i in range(6)]
 for a in [node,data,strings,stack,stop,stubs]:W(a,bytes(4096))
 W(node+0xbc,bytes([0xef])*16);cursor=strings
 for i,value in enumerate(properties.values()):
  b=value.encode()+b'\0';Q(data+i*32+16,cursor);W(cursor,b);cursor+=len(b)
 for a,text in LITERALS.items():
  b=text.encode()+b'\0';assert read(a,len(b))==b;W(a,b)
 W(LOAD_CODE[0],read(*LOAD_CODE));W(0x4546960,bytes.fromhex('c0035fd6'))
 Q(0x4a51458,stubs);W(stubs,bytes.fromhex('c0035fd6'))
 def string(a):
  b=bytearray()
  for i in range(128):
   c=u.mem_read(a+i,1)[0]
   if not c:return bytes(b)
   b.append(c)
  raise ValueError('Unterminated prepared string')
 def hook(c,a,n,_):
  if a==stubs:c.reg_write(UC_ARM64_REG_X0,struct.unpack('<Q',u.mem_read(c.reg_read(UC_ARM64_REG_X0),8))[0])
  if a==0x4546960:c.reg_write(UC_ARM64_REG_W0,int(string(c.reg_read(UC_ARM64_REG_X0))!=string(c.reg_read(UC_ARM64_REG_X1))))
 u.hook_add(UC_HOOK_CODE,hook)
 for i,key in enumerate(properties):
  # Match the selected handler's original locals: X22 holds the current
  # property vector and X25 addresses its value string at entry+16.
  for r,v in [(UC_ARM64_REG_X20,node),(UC_ARM64_REG_X22,data),(UC_ARM64_REG_X25,i*32+16),(UC_ARM64_REG_X28,data+i*32+16),(UC_ARM64_REG_X29,0x4a51000),(UC_ARM64_REG_SP,stack+0xff0),(UC_ARM64_REG_LR,stop)]:u.reg_write(r,v)
  u.emu_start(entries[key],0x266fbb0,count=500);assert u.reg_read(UC_ARM64_REG_PC)==0x266fbb0
 return dict(zip(['failure','success','exit','childFinish'],struct.unpack('<4I',u.mem_read(node+0xbc,16))))

def fixture(before,updates,incoming=3,write_status=True,policy=None):
 assert len(before)==len(updates) and len(before)<=16
 u,W,Q,I=machine();task,node,data,children,stack,stop,stubs=[0x22000000+i*4096 for i in range(7)]
 for a in [task,node,data,children,stack,stop,stubs]:W(a,bytes(4096))
 policy=policy or dict(failure=0,success=1,exit=1,childFinish=1)
 Q(task+0x10,node);Q(task+0x60,data);I(task+0x7c,len(before))
 for i,value in enumerate(before):Q(data+i*24,children+i*128);W(children+i*128+0x40,bytes([value]))
 for i,key in enumerate(['failure','success','exit','childFinish']):I(node+0xbc+i*4,policy[key])
 for a,n in CODE:W(a,read(a,n))
 Q(0x4a7a040,0x266fd90);Q(0x4a78b98,0x2662bdc);Q(0x4a78b58,stubs);Q(0x4a78b78,stubs+16)
 for a in [stubs,stubs+16]:W(a,bytes.fromhex('c0035fd6'))
 calls=[]
 def hook(c,a,n,_):
  if a in [0x2662bdc,stubs,stubs+16]:
   child=c.reg_read(UC_ARM64_REG_X0);i=(child-children)//128
   if a==0x2662bdc:calls.append(dict(kind='status',index=i,value=u.mem_read(child+0x40,1)[0]))
   elif a==stubs:
    calls.append(dict(kind='update',index=i));c.reg_write(UC_ARM64_REG_W0,updates[i])
    if write_status:W(child+0x40,bytes([updates[i]]))
   else:calls.append(dict(kind='abort',index=i))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,task),(UC_ARM64_REG_X1,0),(UC_ARM64_REG_W2,incoming),(UC_ARM64_REG_SP,stack+0xff0),(UC_ARM64_REG_LR,stop)]:u.reg_write(r,v)
 try:u.emu_start(0x26698b8,stop,count=2500);assert u.reg_read(UC_ARM64_REG_PC)==stop
 except Exception as e:raise RuntimeError(f'native Parallel pc={u.reg_read(UC_ARM64_REG_PC):x}')from e
 return dict(before=before,updates=updates,incoming=incoming,writeStatus=write_status,policy=policy,
  output=dict(status=u.reg_read(UC_ARM64_REG_W0),calls=calls,childStatuses=[u.mem_read(children+i*128+0x40,1)[0]for i in range(len(before))]))

if __name__=='__main__':
 import json
 print(json.dumps(policies(dict(FailurePolicy='FAIL_ON_ONE',SuccessPolicy='SUCCEED_ON_ALL',ExitPolicy='EXIT_ABORT_RUNNINGSIBLINGS',ChildFinishPolicy='CHILDFINISH_LOOP'))))
 print(json.dumps(fixture([3,3],[2,3])))
