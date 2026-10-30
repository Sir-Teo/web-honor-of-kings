import struct,json
from pathlib import Path
from elftools.elf.elffile import ELFFile
from unicorn import *
from unicorn.arm64_const import *
f=open('/Users/teodev/Developer/hok-reference/recovered/gamecore-live-executable/libGameCore-live-code.so','rb');e=ELFFile(f);ss=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'];rs={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()}
def read(a,n):
 s=next(s for s in ss if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(n)
def emulate(direction,goal,position,times,wrapper=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2ef2000,0xa000),(0x22cd000,0x1000),(0x4334000,0x2000),(0x434f000,0x1000),(0x4a4a000,0x6000),(0x4ae0000,0x2000),(0x4b52000,0x1000),(0x4bf0000,0x14000),(0x49af000,0x3000),(0x4b83000,0x1000),(0x4a58000,0x1000),(0x4a54000,0x1000),(0x4ab5000,0x1000),(0x2eff000,0x1000),(0x1ff000,0x1000),(0x100000,0x10000),(0x200000,0x20000),(0x300000,0x10000)]:u.mem_map(a,n)
 for a,n in[(0x2ef2b2c,0x1830),(0x2ef4560,0x264),(0x2eff2a4,0x60),(0x2eef7ac,0x100),(0x2ef944c,0x24),(0x2ef91e4,0x268),(0x2ef7b00,0x29c),(0x2efb104,0x74),(0x2efb178,0x150),(0x2ef79a0,0x160),(0x2ef7d9c,0xc24),(0x2efc68c,0xa8),(0x22cd64c,0x28),(0x22cd560,0x20),(0x4334f84,0x1b8),(0x434f9f0,0x214)]:
  try:u.mem_write(a,read(a,n))
  except UcError:
   u.mem_map(a&~4095,0x2000);u.mem_write(a,read(a,n))
 COMP=0x200000;ACTOR=0x202000;TRANS=0x203000;POS=0x204000;T=0x205000;OWNER=0x206000;ENTITY=0x207000;VT=0x208000;ZERO=0x209000;ROOT_HOLDER=0x20a000;ROOT=0x20b000;MAN=0x20c000;ENV=0x20d000;RET=0x100000;stubNames={};nextstub=RET+0x10
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v))
 W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 def packet(a,p):u.mem_write(a,struct.pack('<3iBB',*p,0,1))
 u.mem_write(RET,bytes.fromhex('c0035fd6'))
 def stub(slot,name):
  nonlocal nextstub
  a=nextstub;nextstub+=16;u.mem_write(a,bytes.fromhex('c0035fd6'));Q(slot,a);stubNames[a]=name;return a
 for a,t in rs.items():
  if any(lo<=a<hi for lo,hi in[(0x4ae0000,0x4ae2000),(0x4a4a000,0x4a50000),(0x4bf0000,0x4bf1400)]):Q(a,t)
 for slot,name in [(0x4ab5260,'basePublication'),(0x4a4e9c8,'log'),(0x4a4e9f8,'log'),(0x4a4e9e8,'debugfalse'),(0x4ae0398,'environmentTrue'),(0x4b523f8,'position'),(0x4ae0338,'extraZero'),(0x4a54be8,'queryNoCorrection'),(0x4ae0388,'publishNoObserver'),(0x4a58680,'handlecopy')]:stub(slot,name)
 Q(0x4bf8178,ZERO);stub(VT+0x148,'setdirection');SET=stub(VT+0x138,'setposition');EV=stub(VT+0xb0,'eventNoObserver')
 Q(0x49b0038,ZERO+0x100);Q(ZERO+0x100,ZERO);packet(ZERO,[0,0,0]);Q(0x49afff0,0x4b83a58);Q(0x4b83a58,ROOT_HOLDER);Q(ROOT_HOLDER,ROOT);Q(ROOT+0x298,MAN);Q(MAN,VT);Q(0x49b0020,ZERO+0x100)
 Q(COMP+0x20,ACTOR);W(COMP+0x28,1);W(ACTOR+0xc,1);Q(ACTOR+0x250,TRANS);Q(TRANS,VT);Q(ACTOR+0x2f0,ENTITY);W(COMP+0x108,0);Q(COMP+0x100,T);W(T+0xcc,2);u.mem_write(T+0x141,b'\1');u.mem_write(T+0x130,b'\1');W(COMP+0x1ec,1000)
 packet(COMP+0x48,goal);packet(COMP+0xe8,direction);packet(POS,position);Q(ROOT+0x3b8,ENV)
 log=[]
 def hook(uc,a,n,user):
  if a in stubNames:
   name=stubNames[a];log.append((name,hex(a)))
   if name=='position':uc.reg_write(UC_ARM64_REG_X0,POS)
   elif name=='setposition':ptr=uc.reg_read(UC_ARM64_REG_X1);uc.mem_write(POS,bytes(uc.mem_read(ptr,14)))
   elif name=='environmentTrue':uc.reg_write(UC_ARM64_REG_X0,1)
   elif name in ['debugfalse','optionalFalse','queryNoCorrection']:uc.reg_write(UC_ARM64_REG_X0,0)
   elif name=='extraZero':uc.reg_write(UC_ARM64_REG_X0,0);uc.reg_write(UC_ARM64_REG_X1,0x10000000000)
   elif name=='handlecopy':Q(uc.reg_read(UC_ARM64_REG_X0),uc.reg_read(UC_ARM64_REG_X1))
  # record every actual call target to diagnose only
 u.hook_add(UC_HOOK_CODE,hook)
 result=[]
 for value in times:
  log.clear();u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,COMP-0x38 if wrapper else COMP);u.reg_write(UC_ARM64_REG_X1,ENV);u.reg_write(UC_ARM64_REG_W2,value);u.reg_write(UC_ARM64_REG_LR,RET);u.emu_start(0x2eff2a4 if wrapper else 0x2ef2b2c,RET,count=200000)
  result.append({'time':value,'position':dict(zip('xyz',struct.unpack('<3i',u.mem_read(POS,12)))),'movementStopped':bool(u.mem_read(COMP+0x1e5,1)[0]),'travelAccountedRaw':struct.unpack('<i',u.mem_read(COMP+0x190,4))[0],'previousRelativeMs':struct.unpack('<i',u.mem_read(COMP+0x228,4))[0],'coreInvocation':any(name=='position' for name,a in log),'calls':[name for name,a in log]})
 return {'input':{'direction':dict(zip('xyz',direction)),'destination':dict(zip('xyz',goal)),'position':dict(zip('xyz',position)),'times':times,'wrapper':wrapper},'results':result}

fixtures=[]
for direction in [(0,0,3000),(1800,0,2400),(-1800,0,2400)]:
 goal=(direction[0],1000,direction[2])
 for dt,near in [(0,False),(1,False),(66,False),(100,False),(66,True),(100,True),(101,True)]:
  position=(0,1000,0)if not near else(goal[0]-60,1000,goal[2]-80)
  fixtures.append(emulate(direction,goal,position,[dt]))
 fixtures.append(emulate(direction,goal,(0,1000,0),[0,66,132,198,660,1000,2000,2970,3000,3000],True))

import hashlib
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
root=Path(__file__).resolve().parents[2];out=root/'public/reference/native-combat';ref=Path('/Users/teodev/Developer/hok-reference');sha=lambda b:hashlib.sha256(b).hexdigest()
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);code=[]
for label,a,n in [('MoveBullet defaults',0x288f0f0,0x120),('MoveBullet enter',0x2eff11c,0x128),('MoveBullet leave',0x2eff244,0x60),('MoveBullet update',0x2eff2a4,0x60),('Component initialization',0x2eef970,0x290),('Component update',0x2ef4560,0x264),('Destination type dispatch and source-role handle',0x2ef47c4,0x360),('Layout0 adjust branch',0x2ef5444,0x50),('Resolved direction and destination',0x2ef5ce0,0xb00),('Direction mode accessor',0x2ef6890,0x60),('Core step',0x2ef2b2c,0x1830),('XZ distance and inclusive arrival',0x2ef91e4,0x28c),('Completion',0x2efb104,0x74)]:
 b=read(a,n);code.append({'label':label,'rva':hex(a),'length':n,'sha256':sha(b),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(b,a)]})
graph=json.loads((out/'skill-damage-types.json').read_text());program=next(p for p in graph['programs']if p['key']=='a6a86f9654e2f1e6');track=next(t for t in program['tracks']if t['index']==14)
manifest=json.loads((ref/'recovered/gamecore-live-executable/manifest.json').read_text());assert sha(Path(f.name).read_bytes())==manifest['derivedSha256']
proof={'schemaVersion':1,'scope':'Conditional ordinary original14200 pool target3 MoveBullet track14. No Game port, target calls, direction inference or installed-state claim.','nativeImage':manifest,'source':{'programKey':program['key'],'sourceSha256':program['sourceSha256'],'track':track},'dependencies':{n:sha((out/n).read_bytes())for n in ['angela-s2-conditional-lifecycle.json','angela-s2-collision-policy.json','projectile-event-boundary.json']},'code':code,'profile':{'layout':0,'moveType':2,'targetId':3,'distanceRaw':3000,'velocityRaw':1000,'acceleration':0,'gravity':0,'speedLimit':0,'reachDestStop':True,'moveRotate':True,'adjustSpeed':False,'checkRebound':False,'noConditionWhenConfused':False,'bulletUseDir':True,'trackWindowInclusiveMs':[0,3000]},'bindings':{'target':'MoveBullet enter2eff11c selects full layout0 through2eef77c then component2eef970 binds template targetId3 to generation-checked handle20/28. Current actor pose is source-owned object3, not missile origin.','entry':'Conditional lifecycle creates object3 before track14 enters; valid parent object2/common frame/zero translation gives initial P3=P2, before StopTrack19. Invalid parent or context override remains excluded.','direction':'Accessor2ef6890 reads layout0 template133=true. Destination preparation resolves action _BulletUseDir anew; missing or zero vector uses current SOURCE actor physical forward (execution130 handle x21), not object3/missile pose. Do not equate it to missile original direction. Caller supplies the actually resolved direction.','destination':'After effective distance processing2efb2c8/2ef7218, admitted unchanged3000: snapshot current object3 P at2ef6538; Q=P+nativeScale(D,3000), then gravity0 resets Q.y=currentY; fixed e8=Q-current at2ef66f0.','wrapper':'2eff2a4 calls2ef4560 once then duration base2af33cc. No BulletTrigger split/midpoint query. Previous228 starts0; eligible nonstopped updates set previous=now and invoke core with now-oldPrevious. Stopped/invalid actors do not advance previous.','core':'Fixed e8 rescale by trunc(wrapped1000*delta/1000); inclusive XZ scalarSquare>=remainingSquare snaps to Q and accounts floor sqrt remaining; otherwise adds scaled e8. Layout0 default158false marks1e5 at2efb104.','completion':'Only movement completion; no source StopTrack depends on14. Hurt17/18 independently follow their own admitted clocks. No actor deletion or pool hurt termination inferred.','eventBoundary':'Shared runner updates at local0..3000 inclusive; crossing3000 leaves without final endpoint update. Leave2eff244 clears moving handle through2ef1ac0, not forced position. First conditional local time already includes action delta, supplied by caller.'},'emulation':{'engine':'Unicorn ARM64 host only','targetInvocations':0,'fixtures':len(fixtures),'coreFixtures':21,'wrapperSequences':3,'preparedStateOnly':True,'stubs':['Position getter/setter packet receivers and orientation setter','Valid generation/initialized shared frame and physical environment admission','Logger/base publication/observer no-op; extraZero returns zero','No rebound branch; queryNoCorrection stub is not executed in fixtures'],'notExecuted':['Entry/destination preparation; retained static code only','Whole action runner, source direction provider, navigation or collision queries']},'fixtures':fixtures,'limits':['Only explicit unchanged effective fields and flat nonzero direction admitted.','Source object3 current pose/direction, conditional clock and generation validity are caller responsibilities.','No external observers, deferred completion, rebound, dynamic flush, transform changes or position receiver correction.','Native candidate filters/budgets and pool hit admission remain separate qualified obligations.']}
p=out/'angela-s2-pool-motion.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(sha(p.read_bytes()))
