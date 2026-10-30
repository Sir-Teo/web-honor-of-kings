#!/usr/bin/env python3
"""Original ordinary slot-zero SkillCD state transitions; host-only fixtures."""
from pathlib import Path
import json,hashlib,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
R=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered');O=R/'public/reference/native-combat';sys.path.insert(0,str(REC/'angela-s3-particle-transform'));from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest();enc=lambda n:((n&0xffffffff)>>19|((n&0xffffffff)<<13))&0xffffffff
def fixture(kind,remaining,total,cache,ready,delta=0,requested=0,requestedTotal=0):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2c47000,0x3000),(0x40d4000,0x1000),(0x4bda000,0x1000),(0x4a4e000,0x1000),(0x4ac6000,0x1000),(0x1000000,0x3000),(0x2000000,0x2000),(0x3000000,0x1000),(0x2399000,0x1000),(0x4a58000,0x1000)]:u.mem_map(a,n)
 for a,n in[(0x2c47f20,0x340),(0x2c48b70,0x1c8),(0x2c48d58,0x14),(0x2c47e7c,0x98),(0x2c48988,0x1c8),(0x40d46cc,0xc),(0x2399cf0,0x48)]:u.mem_write(a,data(a,n))
 put=lambda a,f,*v:u.mem_write(a,struct.pack(f,*v));cd=0x1000000;slot=0x1001000;vt=0x1002000
 put(cd,'<Q',vt);put(cd+0x20,'<I',1);put(slot+8,'<II',2,1);put(cd+0x18,'<Q',slot);put(cd+0x3c,'<I',enc(remaining));put(cd+0x40,'<I',enc(total));put(cd+0x44,'<I',enc(cache));put(slot+0x35,'<B',int(ready));put(vt+0x70,'<Q',0x3000008)
 u.mem_write(0x3000000,bytes.fromhex('c0035fd6'));u.mem_write(0x3000008,struct.pack('<II',0x52800000|((requested&0xffff)<<5),0xd65f03c0))
 for a,v in[(0x4bdadb0,0x40d46cc),(0x4a4e9c8,0x3000000),(0x4a4ea48,0x3000000),(0x4a4e9e8,0x3000000),(0x4ac61a8,0x3000000),(0x4ac62b0,0x2c48b70),(0x4a58680,0x2399cf0)]:put(a,'<Q',v)
 entry={'tick':0x2c47f20,'set':0x2c48d58,'refresh':0x2c48988,'reset':0x2c47e7c}[kind]
 if kind=='refresh':
  # Debug feature gate returnsfalse; cache-only update w1=0 excludes notifications.
  u.mem_write(0x3000000,bytes.fromhex('00008052c0035fd6'));x1=0;x2=0
 elif kind=='set':x1=requested;x2=requestedTotal
 else:x1=delta;x2=0
 u.reg_write(UC_ARM64_REG_SP,0x2001800);u.reg_write(UC_ARM64_REG_X30,0x9000000);u.reg_write(UC_ARM64_REG_X0,cd);u.reg_write(UC_ARM64_REG_W1,x1);u.reg_write(UC_ARM64_REG_W2,x2);u.emu_start(entry,0x9000000,count=10000)
 dec=lambda o:struct.unpack('<i',struct.pack('<I',((struct.unpack('<I',u.mem_read(cd+o,4))[0]>>13)|(struct.unpack('<I',u.mem_read(cd+o,4))[0]<<19))&0xffffffff))[0]
 return dict(kind=kind,before=dict(remainingMs=remaining,totalMs=total,cachedCalculatedMs=cache,ready=ready),deltaMs=delta,requestedRemainingMs=requested,requestedTotalMs=requestedTotal,after=dict(remainingMs=dec(0x3c),totalMs=dec(0x40),cachedCalculatedMs=dec(0x44),ready=bool(u.mem_read(slot+0x35,1)[0])),encodedWordsAfter={hex(o):struct.unpack('<I',u.mem_read(cd+o,4))[0]for o in[0x3c,0x40,0x44]})
fixtures=[]
for remaining,ready,dt in[(100,False,0),(100,False,99),(100,False,100),(100,False,101),(0,False,0),(100,True,1000),(2147483647,False,1),(-2147483648,False,1)]:fixtures.append(fixture('tick',remaining,1000,950,ready,dt))
for v in[0,1,950,-1]:fixtures.append(fixture('set',50,70,950,False,requested=v,requestedTotal=1000))
for v in[950,951]:fixtures.append(fixture('refresh',50,70,950,False,requested=v))
for ready in[False,True]:fixtures.append(fixture('reset',50,70,950,ready))
code=[]
for name,a,n in [('complete ordinary countdown',0x2c47f20,0x340),('remaining+ready setter',0x2c48b70,0x1c8),('total then remaining setter wrapper',0x2c48d58,0x14),('reset clears state and releases owner',0x2c47e7c,0x98),('calculated cache refresh',0x2c48988,0x1c8),('native initializer zero fields',0x2c4a42c,0x70),('Slot initialization ready byte',0x2fa697c,0x10),('encoded decoder',0x40d46cc,0xc),('ordinary handle clear',0x2399cf0,0x48)]:
 b=data(a,n);code.append(dict(name=name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=dis(a,n)))
assert rel[0x4ac62b0]==0x2c48b70
proof=dict(schemaVersion=1,authority='Exact retained12.1.1.6 code and unchanged whole native state-transition bodies on prepared host memory. No target operations.',codeSha256=sha(p.read_bytes()),dependencies=[dict(url='/reference/native-combat/basic-attack-cooldown.json',sha256=sha((O/'basic-attack-cooldown.json').read_bytes()))],sourceCode=code,fixtures=fixtures,
 contracts=dict(encoding='EncodeROR19/decodeROR13 signed32, fieldsremaining3c,total40,cache44.',tick='If flag10bit0,flag11 orSlot35ready aretrue, returnwithoutdecrement. Otherwise SUBW remaining−effectiveDelta; <=0writesremaining0 andready1. Equality reachesready. Positiveresult preservesreadyfalse.',set='2c48d58 storesencodedtotal40, then2c48b70 storesencodedremaining3c andready=(requestedRemaining==0). Negativeinputisnotreadyuntilsubsequenttick; helperadmitsordinarynonnegativeinputs.',refresh='Withflag38false, calculationvirtual70 suppliespreparedCD. If different, cache44changes; remaining/total/readyareunchanged. Notificationsflagargument0excluded.',reset='2c47e7c releasesowner18 handle, clears flags10/11/38, fields30/34/3c/40/44. It doesnotwriteSlot35; this isnotanattack-rearmoperation.',initial='NativeSkillCDinitializer2c4a42c zerosremaining3c,total40/cache44. SkillSlotInit2fa6980..84writeshalfword0x100 atSlot34→ready35=1. Thesearepositiveinitialwritepoints,notproofalllaterinitializationcallbackspreserveit.'),
 emulation=dict(stubs=['Source logging/featuregate andready-notification callbacks are host no-ops; no timerfield arithmetic stubbed.','CalculatedCD virtual70 returns explicitlypreparedvalue forcachefixtures.'],branch=['SlotA8=0; slotownerB0 null excludesratecallback andsmartovershootmanager. This fixture establishespost-rate/no-smart state arithmetic, notnormalhero ownerabsence.','No pause/specialflags, no notificationsideeffectclaim.']),limits=['Caller chooses Game update phase and supplies effective integer delta; no wallclock/native frame scheduling equivalence.','Whole cadence, callback rate, smartovershoot, ready notification sideeffects and other slot kinds remain separate.','No Game/UI edits or target calls/writes.'])
f=O/'basic-attack-cd-state.json';f.write_text(json.dumps(proof,indent=2)+'\n');print(sha(f.read_bytes()),len(fixtures))
