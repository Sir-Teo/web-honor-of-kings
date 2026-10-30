#!/usr/bin/env python3
"""Selected managed receivers/lifecycle execute only on isolated host memory; external objects are explicit callbacks."""
import struct,collections
from houyi_mini_camera_static import read,RELOCATIONS
from unicorn import *
from unicorn.arm64_const import *
PAGES=collections.defaultdict(list)
for k,v in RELOCATIONS.items():PAGES[k&~4095].append((k,v))
def create_oracle():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set();B=0x100000000;u.mem_map(B,0x100000);TI=B+0x1000;SF=B+0x2000;OP=B+0x3000;MGR=B+0x4000;GO=B+0x5000;TR=B+0x6000;OBJMGR=B+0x7000;PAYLOAD=B+0x8000;PP=B+0x9000;STACK=B+0x80000;STOP=B+0xff000;cfg={};events=[];scope=[None]
 def load(a):
  p=a&~4095
  if p not in mapped:
   u.mem_map(p,4096);mapped.add(p);u.mem_write(p,read(p,4096))
   for k,v in PAGES[p]:u.mem_write(k,struct.pack('<Q',v))
 def invalid(u,access,addr,size,value,user):
  try:load(addr);return True
  except Exception:return False
 u.hook_add(UC_HOOK_MEM_UNMAPPED,invalid)
 def q(a):return struct.unpack('<Q',bytes(u.mem_read(a,8)))[0]
 def w(a):return struct.unpack('<I',bytes(u.mem_read(a,4)))[0]
 def putq(a,v):u.mem_write(a,struct.pack('<Q',v))
 def putw(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
 def reg(i):return u.reg_read(UC_ARM64_REG_X0+i)
 def ret(v=0):u.reg_write(UC_ARM64_REG_X0,v);u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
 def hook(u,a,size,user):
  if a in [0xb46fa18,0xb46f9dc]:ret();return
  if a==0xdf0fe64:ret(int(cfg.get('skillPIP',True)));return
  if a==0x5ba381c:
   v=cfg.get('sourceHandle',[14,0x12345678]);u.reg_write(UC_ARM64_REG_X1,v[1]);ret(v[0]);return
  if a==0x5ba31c4:
   v=cfg.get('hostHandle',[14,0x12345678]);u.reg_write(UC_ARM64_REG_X1,v[1]);ret(v[0]);return
  if a==0xd648f84:ret(OBJMGR);return
  if a==0x5db0a3c:events.append({'kind':'getGameObject','virtualId':reg(1)&0xffffffff,'flag':bool(reg(2)&1)});ret(GO if cfg.get('targetGameObjectAlive',True)else 0);return
  if a==0xbecf5a0:ret(int(reg(0)==0));return
  if a==0xbec8894:ret(TR);return
  if a==0x5afdb80:ret(MGR);return
  if a==0x5b03630:events.append({'kind':'setDelayEnd','start':bool(reg(1)&1),'time':struct.unpack('<i',struct.pack('<I',reg(2)&0xffffffff))[0],'close':bool(reg(3)&1)});return
  if a==0x5afee84:events.append({'kind':'clearAgeVirtualId','virtualId':reg(1)&0xffffffff});return
  if a==0x5afed08:events.append({'kind':'closeAttempt','ageVirtualId':w(MGR+0x50)});return
  if a==0x5afe2e8:events.append({'kind':'setTarget','present':reg(1)!=0});putq(MGR+0x28,reg(1));ret();return
  if a==0x5afe5d8:events.append({'kind':'setCameraParam','values':[reg(i)&0xffffffff for i in range(1,6)]});ret();return
  if a in [0x5afed8c,0x5aff4a8]:events.append({'kind':'cameraEnabled'if a==0x5afed8c else'innerPicShow','value':bool(reg(1)&1)});ret();return
  if a==0x5b02cac:events.append({'kind':'closeExtraBloodShow'});ret();return
  if a==0xbed7bec:
   bits=struct.unpack('<I',struct.pack('<f',cfg.get('deltaTimeSeconds',0)))[0];u.reg_write(UC_ARM64_REG_S0,bits);u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR));return
  if scope[0]=='delay'and a==0x5afef48:u.reg_write(UC_ARM64_REG_PC,STOP);u.emu_stop();return
 u.hook_add(UC_HOOK_CODE,hook)
 for a in [0xf719938,0xf71993c,0xf719c88,0xf719c8c,0xf7142e0]:load(a);u.mem_write(a,b'\1')
 for a in [0xed5c418,0xed59e20,0xf1a9be8]:load(a);putq(a,TI)
 putw(TI+0xe0,1);putq(TI+0xb8,SF);putq(SF+0x30,OP);putq(OP+0x40,B+0x10000)
 def run(config,kind='enter',flat=False):
  cfg.clear();cfg.update(config);events.clear();scope[0]=kind;u.mem_write(MGR,bytes(0x200));state=cfg.get('state',{'ageVirtualId':0,'delayActive':False,'remainingMs':0});putw(MGR+0x50,state['ageVirtualId']);putw(MGR+0x128,state['remainingMs']);u.mem_write(MGR+0x12c,bytes([int(state['delayActive'])]));u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_LR,STOP)
  if kind=='delay':entry=0x5afeea8;args=[MGR]
  else:
   inp=cfg['request'];args=[inp['objId'],inp['virtualId']]
   if kind=='enter':args+=inp['params'];entry=0x62943a8
   else:args+=[inp['delayEndTime']&0xffffffff];entry=0x62946c4
   if flat:
    if kind=='enter':height,angle,yz,z,fov=inp['params'];raw=struct.pack('<5I2B2x',inp['objId'],inp['virtualId'],height&0xffffffff,yz&0xffffffff,z&0xffffffff,angle,fov);entry=0x5da0f84
    else:raw=struct.pack('<3I',inp['objId'],inp['virtualId'],inp['delayEndTime']&0xffffffff);entry=0x5da1250
    u.mem_write(PAYLOAD,raw);putq(PP,PAYLOAD);args=[PP,1,0]
  for i,v in enumerate(args):u.reg_write(UC_ARM64_REG_X0+i,v&0xffffffffffffffff)
  u.emu_start(entry,STOP,count=100000);assert u.reg_read(UC_ARM64_REG_PC)==STOP
  result={'state':{'ageVirtualId':w(MGR+0x50),'delayActive':bool(bytes(u.mem_read(MGR+0x12c,1))[0]),'remainingMs':struct.unpack('<i',bytes(u.mem_read(MGR+0x128,4)))[0]},'events':list(events)}
  if flat:result['payloadBytesConsumed']=q(PP)-PAYLOAD
  return result
 return run
