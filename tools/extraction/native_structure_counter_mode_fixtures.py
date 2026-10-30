"""Whole original true-context target-change callback with prepared external interfaces."""
import struct
from native_structure_counter_fixtures import vm,UC_HOOK_CODE,UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X2,UC_ARM64_REG_W0

def true_target(count,last,newValid,newSame,oldValid,forbidReset,dx,dz,reach,state1,visible):
 u,Q,W,B,c,r,ctx,clock,target,use,stubs=vm();W(c+0x654,count);W(c+0x720,last);Q(c+0x6d8,0x2001b000);B(0x2001b000+0x7d,int(forbidReset));B(ctx+0xe4,1)
 nh=0x20017000;oh=0x20017100;old=0x20018000;owner=0x20018100;oldPos=0x20019000;ownPos=0x20019100;targetCtl=0x2001a000
 Q(c+0x10,owner);W(c+0x18,8);W(owner+0xc,8);W(owner+8,30);Q(owner+0x250,ownPos)
 if newValid:Q(nh,target);W(nh+8,7);W(target+0xc,7);W(target+8,30)
 if oldValid:Q(oh,old);W(oh+8,9);W(old+0xc,9);W(old+8,30);Q(old+0x250,oldPos)
 remembered=target if newSame and newValid else old if oldValid else 0
 Q(c+0x658,remembered);W(c+0x660,7 if remembered==target else 9 if remembered else 0)
 W(oldPos,dx);W(oldPos+8,dz);Q(c+0x730,reach*reach)
 if state1:Q(old+0x158,targetCtl);W(old+0x160,10);W(targetCtl+0xc,10);W(targetCtl+0x50,1);B(targetCtl+0x3d5,0)
 getter=0x10000200;vision=0x10000210;changed=0x10000220
 for a in[getter,vision,changed]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q(0x4b523f8,getter);Q(0x4b4fe40,vision);Q(0x4b5dd00,changed)
 notifications=[];targetEvents=[]
 def hook(uc,a,n,_):
  if a==vision:uc.reg_write(UC_ARM64_REG_W0,int(visible))
  if a==changed:targetEvents.append(True)
  if a==stubs[0x4a58680]:Q(uc.reg_read(UC_ARM64_REG_X0),0)
  if a==stubs[0x4b5dcf0]:notifications.append(struct.unpack('<i',uc.mem_read(uc.reg_read(UC_ARM64_REG_X2)+0x30,4))[0])
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X1,nh);u.reg_write(UC_ARM64_REG_X2,oh);u.emu_start(0x3dd0860,0x10000000,count=10000)
 return dict(count654=count,last720=last,newHandleValid=newValid,newMatchesRemembered=newSame,oldHandleValid=oldValid,resetWhenNoTarget7d=forbidReset,dxRaw=dx,dzRaw=dz,cachedReach=reach,oldValidControllerState1With3d5False=state1,oldTargetVisibleToOwner=visible,finalCount654=struct.unpack('<i',u.mem_read(c+0x654,4))[0],finalLast720=struct.unpack('<I',u.mem_read(c+0x720,4))[0],rememberedTargetCleared=struct.unpack('<Q',u.mem_read(c+0x658,8))[0]==0,countNotifications=notifications,targetChangedEvents=len(targetEvents))
