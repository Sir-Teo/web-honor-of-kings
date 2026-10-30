"""Original OrganController attempt/ordinary target-change host fixtures only."""
import struct,sys
from unicorn import *
from unicorn.arm64_const import *
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered');from angela_death_static import read,e

def vm():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
 def put(a,b):
  for page in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if page not in mapped:u.mem_map(page,4096);mapped.add(page)
  u.mem_write(a,b)
 for a,n in[(0x3dd0584,0xa60),(0x36a53d0,8),(0x3dd117c,0x1e4)]:put(a,read(a,n))
 put(0x10000000,bytes(0x2000));put(0x20000000,bytes(0x20000))
 Q=lambda a,v:put(a,struct.pack('<Q',v));W=lambda a,v:put(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:put(a,bytes([v]))
 controller=0x20000000;cell=0x20010000;root=0x20011000;context=0x20012000;clock=0x20013000;target=0x20014000;use=0x20015000
 Q(0x49afff0,cell);Q(cell,cell+0x100);Q(cell+0x100,root);Q(root+0x400,context);Q(root+0x3a0,clock);Q(controller+0x178,use)
 Q(0x49affe0,cell+0x200);Q(cell+0x200,cell+0x300)
 Q(0x4b370f8,0x36a53d0)
 stubs={}
 for idx,slot in enumerate([0x4a4ea10,0x4b2a850,0x4b5dcf0,0x4b2ada0,0x4a58680]):
  a=0x10000100+idx*16;Q(slot,a);put(a,bytes.fromhex('c0035fd6'));stubs[slot]=a
 u.reg_write(UC_ARM64_REG_X0,controller);u.reg_write(UC_ARM64_REG_SP,0x2000f000);u.reg_write(UC_ARM64_REG_LR,0x10000000)
 return u,Q,W,B,controller,root,context,clock,target,use,stubs

def attempt(count,last,timeout,before,after,contextD4,forceOne,accepted):
 u,Q,W,B,c,r,ctx,clock,target,use,stubs=vm()
 Q(c+0x60,target);W(c+0x68,7);W(target+0xc,7);W(target+0x58,0)
 W(c+0x654,count);W(c+0x720,last);W(c+0x724,timeout);W(clock+0x80,before);B(ctx+0xe4,int(contextD4));W(use+0xd0,0x55555555)
 if forceOne:
  forced=0x20016000;Q(r+0x3b8,forced);W(r+0x3c0,11);W(forced+0xc,11);B(forced+0x3a0,1)
 seen={};notifications=[]
 def hook(uc,a,n,_):
  if a==stubs[0x4b2a850]:
   seen['countAtBase']=struct.unpack('<i',uc.mem_read(c+0x654,4))[0];seen['useParamD0AtBase']=struct.unpack('<i',uc.mem_read(use+0xd0,4))[0]
   W(clock+0x80,after);uc.reg_write(UC_ARM64_REG_W0,int(accepted))
  if a==stubs[0x4b5dcf0]:notifications.append(struct.unpack('<i',uc.mem_read(uc.reg_read(UC_ARM64_REG_X2)+0x30,4))[0])
 u.hook_add(UC_HOOK_CODE,hook);u.emu_start(0x3dd0584,0x10000000,count=10000)
 return dict(count654=count,last720=last,timeout724=timeout,clockBefore=before,clockAfter=after,contextD4=contextD4,forceCountOne=forceOne,baseAccepted=accepted,**seen,finalCount654=struct.unpack('<i',u.mem_read(c+0x654,4))[0],finalLast720=struct.unpack('<I',u.mem_read(c+0x720,4))[0],finalUseParamD0=struct.unpack('<i',u.mem_read(use+0xd0,4))[0],returned=bool(u.reg_read(UC_ARM64_REG_W0)),countNotifications=notifications)

def target_change(count,last,newType):
 u,Q,W,B,c,r,ctx,clock,target,use,stubs=vm();W(c+0x654,count);W(c+0x720,last);B(ctx+0xe4,0)
 nh=0x20017000;oh=0x20017100;old=0x20018000
 # Keep reference counts above1 so original retain/release executes without destructors.
 if newType is not None:Q(nh,target);W(nh+8,7);W(target+0xc,7);W(target+8,20);W(target+0x58,newType)
 Q(oh,old);W(oh+8,8);W(old+0xc,8);W(old+8,20)
 Q(c+0x658,old);W(c+0x660,8)
 notifications=[]
 def hook(uc,a,n,_):
  if a==stubs[0x4a58680]:Q(uc.reg_read(UC_ARM64_REG_X0),0)
  if a==stubs[0x4b5dcf0]:notifications.append(struct.unpack('<i',uc.mem_read(uc.reg_read(UC_ARM64_REG_X2)+0x30,4))[0])
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X1,nh);u.reg_write(UC_ARM64_REG_X2,oh);u.emu_start(0x3dd0860,0x10000000,count=10000)
 return dict(count654=count,last720=last,newValidActorType=newType,contextD4=False,finalCount654=struct.unpack('<i',u.mem_read(c+0x654,4))[0],finalLast720=struct.unpack('<I',u.mem_read(c+0x720,4))[0],rememberedTargetCleared=struct.unpack('<Q',u.mem_read(c+0x658,8))[0]==0,countNotifications=notifications)

def update_kernel(count,last,dx,dz,reach,selectedTarget=True,state1FlagFalse=False,visible=True,useRemembered=False):
 u,Q,W,B,c,r,ctx,clock,target,use,stubs=vm()
 W(c+0x654,count);W(c+0x720,last)
 ownHandle=0x20017000;own=0x20018000;targetPos=0x20019000;ownPos=0x20019100;targetCtl=0x2001a000
 Q(ownHandle,own);W(ownHandle+8,8);W(own+0xc,8);W(own+8,20);Q(own+0x250,ownPos)
 if selectedTarget:
  field=0x658 if useRemembered else 0x60
  Q(c+field,target);W(c+field+8,7);W(target+0xc,7);W(target+8,20);Q(target+0x250,targetPos)
 # remembered handle independently exists so reset clearing can be checked.
 Q(c+0x658,target);W(c+0x660,7);W(target+0xc,7);W(target+8,20)
 if not selectedTarget:Q(c+0x658,0)
 W(targetPos,dx);W(targetPos+8,dz);B(targetPos+0xc,0);B(ownPos+0xc,0)
 if state1FlagFalse:
  Q(target+0x158,targetCtl);W(target+0x160,9);W(targetCtl+0xc,9);W(targetCtl+0x50,1);B(targetCtl+0x3d5,0)
 getter=0x10000200;vision=0x10000210
 u.mem_write(getter,bytes.fromhex('c0035fd6'));u.mem_write(vision,bytes.fromhex('c0035fd6'));Q(0x4b523f8,getter);Q(0x4b4fe40,vision)
 def hook(uc,a,n,_):
  if a==getter:uc.reg_write(UC_ARM64_REG_X0,uc.reg_read(UC_ARM64_REG_X0))
  if a==vision:uc.reg_write(UC_ARM64_REG_W0,int(visible))
  if a==stubs[0x4a58680]:Q(uc.reg_read(UC_ARM64_REG_X0),0)
 u.hook_add(UC_HOOK_CODE,hook)
 u.reg_write(UC_ARM64_REG_X20,c);u.reg_write(UC_ARM64_REG_X21,ownHandle);u.reg_write(UC_ARM64_REG_W0,reach&0xffffffff)
 u.emu_start(0x3dd117c,0x3dd1360,count=10000)
 return dict(count654=count,last720=last,dx=dx,dz=dz,reach=reach,validSelectedTarget=selectedTarget,viaRemembered=useRemembered,validControllerState1With3d5False=state1FlagFalse,targetVisibleToOwner=visible,finalCount654=struct.unpack('<i',u.mem_read(c+0x654,4))[0],finalLast720=struct.unpack('<I',u.mem_read(c+0x720,4))[0],rememberedTargetCleared=struct.unpack('<Q',u.mem_read(c+0x658,8))[0]==0)
