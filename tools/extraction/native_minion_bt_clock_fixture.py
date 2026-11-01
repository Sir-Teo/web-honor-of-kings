"""Original lane ObjAgent update, BaseAgent step, gate and post in composition.

Only virtual78 tree evaluation and terminal resource reselection are prepared
producers. The tree adapter calls the original gate at declared visits.
"""
import struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from native_jungle_bt_sequence_fixture import machine
from angela_death_static import read

CODE=[(0x2d1afe4,12),(0x2d1acd4,0x310),(0x27e06d8,0x44),
      (0x2d13d7c,0x28),(0x2d1cf30,0x38),(0x40a3ffc,4)]

def fixture(row,actor_id,frames,outer_period=1,gate_periods=(3,),initial=(0,0,False),tree_status=3,root_initializer=None):
 assert len(row)==624 and row[0x101]==0 and row[0xcd]==1 and row[0xcf]==1 and row[0xce]in[1,2,3]
 assert tree_status in [1,2,3]and all(0<=p<=0xffffffff for p in gate_periods)
 u,W,Q,I=machine()
 agent,ctrl,actor,vt,rootHolder,rootAlias,root,config,frame,null,stack,stop,stubs,monster=[0x20000000+i*4096 for i in range(14)]
 for a in [agent,ctrl,actor,vt,rootHolder,rootAlias,root,config,frame,null,stack,stop,stubs,monster]:W(a,bytes(4096))
 Q(0x49afff0,rootHolder);Q(rootHolder,rootAlias);Q(rootAlias,root);Q(root+0x358,config);Q(root+0x3a0,frame)
 # Every other configured period differs so execution proves selection of20.
 for offset in [8,12,16,20,24,32]:I(config+0x46c+offset,outer_period if offset==32 else 97+offset)
 Q(0x49b0448,null);Q(agent,vt);Q(agent+0x108,ctrl);I(agent+0x110,7);W(agent+0xdd,b'\1')
 Q(ctrl+0x10,actor);I(ctrl+0xc,7);Q(ctrl+0x658,monster);W(monster,row)
 I(actor+0x34,actor_id);I(actor+0x58,1);Q(actor+0x158,ctrl);I(actor+0x160,7)
 I(agent+0xd8,initial[0]);I(agent+0xe4,initial[1]);W(agent+0x105,bytes([initial[2]]))
 initialization=root_initializer(u,W,Q,I,root)if root_initializer else None
 for cell,target in [(0x4acf990,0x2d1acd4),(0x4a901c8,0x27e06d8),(0x4acfc60,0x2d1cf30),(0x4bd6dd0,0x40a3ffc)]:Q(cell,target)
 for a,n in CODE:W(a,read(a,n))
 profile=stubs;reset=stubs+16
 for a in [profile,reset]:W(a,bytes.fromhex('c0035fd6'))
 Q(0x4a4e9c0,profile);Q(0x4a4e9c8,profile);Q(0x4a8f5a0,reset)
 # Explicit prepared virtual78 adapter: preserve LR, call original gate for
 # each declared visit, return the prepared root status. This is not a BT VM.
 adapter=0x2d30000;instructions=[read(0x27e06d8,4),bytes.fromhex('f30300aa')];returns={}
 for period in gate_periods:
  instructions.extend([bytes.fromhex('e00313aa'),struct.pack('<I',0x52800001|((period&65535)<<5))])
  if period>>16:instructions.append(struct.pack('<I',0x72a00001|((period>>16)<<5)))
  call=adapter+len(instructions)*4;assert abs(0x2d13d7c-call)<2**27
  instructions.append(struct.pack('<I',0x94000000|(((0x2d13d7c-call)//4)&0x3ffffff)));returns[call+4]=period
 instructions.extend([struct.pack('<I',0x52800000|(tree_status<<5)),read(0x27e0714,4),bytes.fromhex('c0035fd6')]);W(adapter,b''.join(instructions));Q(vt+0x78,adapter)
 steps=[];current=None
 def state():return dict(currentD8=struct.unpack('<I',u.mem_read(agent+0xd8,4))[0],lastE4=struct.unpack('<I',u.mem_read(agent+0xe4,4))[0],admitted105=bool(u.mem_read(agent+0x105,1)[0]))
 def hook(c,a,n,_):
  if a==adapter:current['treeCalls']+=1
  if a in returns:current['gates'].append(dict(period=returns[a],result=bool(c.reg_read(UC_ARM64_REG_W0)),state=state()))
  if a==0x2d1cf30:current['postCalls']+=1;current['postEntry']=state()
  if a==reset:current['resourceReselections']+=1
 u.hook_add(UC_HOOK_CODE,hook)
 for spec in frames:
  values=dict(disabled=False,enabled=True,valid=True);values.update({k:v for k,v in spec.items()if k!='frame'})
  W(agent+0xdc,bytes([values['disabled'],values['enabled']]));I(agent+0x110,7 if values['valid']else 8);I(frame+0x5c,spec['frame'])
  if 'force'in spec:W(agent+0x107,bytes([spec['force']]))
  current=dict(frame=spec['frame'],before=state(),treeCalls=0,postCalls=0,resourceReselections=0,gates=[])
  for r,v in [(UC_ARM64_REG_X0,agent),(UC_ARM64_REG_W1,66),(UC_ARM64_REG_SP,stack+0xff0),(UC_ARM64_REG_LR,stop)]:u.reg_write(r,v)
  try:u.emu_start(0x2d1afe4,stop,count=5000);assert u.reg_read(UC_ARM64_REG_PC)==stop
  except Exception as e:raise RuntimeError(f'native clock pc={u.reg_read(UC_ARM64_REG_PC):x}')from e
  current.update(after=state(),forceAfter=bool(u.mem_read(agent+0x107,1)[0]));steps.append(current)
 result=dict(actorId=actor_id,outerPeriod=outer_period,gatePeriods=list(gate_periods),initial=dict(currentD8=initial[0],lastE4=initial[1],admitted105=initial[2]),treeStatus=tree_status,frames=frames,steps=steps,adapterBytesHex=b''.join(instructions).hex())
 if initialization is not None:result['rootInitialization']=initialization
 return result

if __name__=='__main__':
 import json
 from pathlib import Path
 p=json.loads(Path('public/reference/native-minion-behavior/profile.json').read_bytes());row=bytes.fromhex(p['actors']['166001:1']['sourceRowBytesHex'])
 f=fixture(row,31,[dict(frame=i)for i in range(12)])
 print(json.dumps([(s['frame'],s['gates'],s['after'])for s in f['steps']]))
