"""Offline original reset and admitted-arrival count evidence; no import writes."""
from pathlib import Path
import hashlib
import json
import struct
import sys


def run_fixtures() -> dict:
    ROOT=Path(__file__).resolve().parents[2]
    sys.path.insert(0,str(ROOT/'tools/extraction'))
    from build_native_critical_hit import VM,data,rel,dis,manifest
    from unicorn import UC_HOOK_CODE
    from unicorn.arm64_const import UC_ARM64_REG_X0,UC_ARM64_REG_X19,UC_ARM64_REG_X25,UC_ARM64_REG_X29,UC_ARM64_REG_W0,UC_ARM64_REG_W2
    proof=json.loads((ROOT/'public/reference/native-equipment/sparkforged-bounce.json').read_bytes())
    template_schema=next(c for c in proof['capture']['schema']['classes']if c['name']=='AGETemplate::BounceBulletDuration')
    runtime_schema=next(c for c in proof['capture']['schema']['classes']if c['name']=='AGE::BounceBulletDuration')
    literal=bytearray(0x140)
    for prop in template_schema['members']:
        value=proof['bounce']['effectiveFields'][prop['name']];offset=prop['nativeFieldOffset'];typ=prop['nativeValueTypeName']
        if isinstance(value,dict)and'bytesHex'in value:raw=bytes.fromhex(value['bytesHex'])
        elif typ=='bool':raw=bytes([int(value)])
        elif typ in['int32','TFix<13>']:raw=struct.pack('<i',value)
        else:raise ValueError((typ,value))
        literal[offset:offset+len(raw)]=raw

    def machine():
        v=VM();event,template,frame_ref,frame,source,dest,attacker=range(0x200000,0x207000,0x1000)
        v.q(event+0x10,template);v.u.mem_write(template,bytes(literal));v.q(frame_ref,frame)
        return v,event,template,frame_ref,frame,source,dest,attacker,[]

    def reset_fixture():
        v=VM();event=0x200000;vt=0x4760a50
        for a,n in[(0x2a33aa0,0x2c),(0x2a33acc,12),(0x2ee1984,12),(0x2ee1690,0x2f4)]:v.code(a,n)
        v.q(event,vt);v.slot(vt+0xa8,0x2ee1984);v.slot(0x4adfa48,0x2ee1690);v.slot(0x4aaca68,0x2a33aa0)
        v.q(0x49b0038,0x201000);v.q(0x201000,0x202000)
        for o in[0x110,0x114,0x174,0x17c]:v.w(event+o,123)
        v.u.mem_write(event+0x118,b'\x01');v.u.mem_write(event+0x178,b'\x01')
        for slot in[0x4bfc508,0x4ac5328,0x4adfa28]:v.stub(slot,lambda m:None)
        v.reg(UC_ARM64_REG_X0,event);v.start(0x2a33acc)
        out={hex(o):v.read(event+o)for o in[0x110,0x114,0x174,0x17c]};assert all(n==0 for n in out.values());assert not v.u.mem_read(event+0x118,1)[0]and not v.u.mem_read(event+0x178,1)[0]
        regions=[(0x2a33aa0,0x2c),(0x2a33acc,12),(0x2ee1984,12),(0x2ee1690,0x2f4)]
        return dict(fieldsAfter=out,stop118=False,continue178=False,externalCalls=v.calls,tailBaseTarget=hex(rel[0x4adfa28]))
    def count_case(n,flag171):
     v,event,template,frame_ref,frame,source,dest,attacker,calls=machine();v.code(0x2edd294,0x1724);v.code(0x2eded58,0x178);v.slot(0x4adf918,0x2eded58)
     def handle(at,obj,g=7):v.q(at,obj);v.w(at+8,g);v.w(obj+0xc,g);v.w(obj+8,100)
     handle(event+0x38,dest);handle(event+0x50,attacker);v.w(dest+0x58,1);v.q(attacker+0x170,0x207000);v.w(0x207044,1);v.q(0x207028,0x208000);v.q(0x208000,0);v.q(0x49b0440,0x209000);v.q(0x209000,0x208000)
     v.w(event+0x114,n);v.u.mem_write(event+0x171,bytes([flag171]));v.reg(UC_ARM64_REG_X19,event);v.reg(UC_ARM64_REG_X29,event+0x10);v.reg(UC_ARM64_REG_X25,frame_ref)
     v.ensure(0x2c3bc3c,4);v.u.mem_write(0x2c3bc3c,bytes.fromhex('c0035fd6'));v.stubs[0x2c3bc3c]=('supplied mapmiss',lambda m:m.reg(UC_ARM64_REG_W0,0))
     events=[]
     v.stub(0x4ac5368,lambda m:events.append(dict(kind='insert hit history',count=m.read(event+0x114))))
     v.stub(0x4adf888,lambda m:events.append(dict(kind='arrival dispatch',count=m.u.reg_read(UC_ARM64_REG_W2))))
     reached=[]
     def stop(u,a,size,_):
      if a in[0x2ede584,0x2ede08c]:reached.append(hex(a));u.emu_stop()
     v.u.hook_add(UC_HOOK_CODE,stop);v.start(0x2ede204)
     assert v.read(event+0x114)==(n+1 if n<3 else n)
     assert [e['count']for e in events if e['kind']=='arrival dispatch']==([n+1]if n<3 else[])
     return dict(countInput=n,stopFlag171=flag171,countAfter=v.read(event+0x114),stopCondition=bool(v.u.mem_read(event+0x118,1)[0]),stoppedAt=reached,requests=events)
    regions=[('inherited reset',0x2a33aa0,0x2c),('inherited reset thunk',0x2a33acc,12),('concrete reset thunk',0x2ee1984,12),('whole concrete reset',0x2ee1690,0x2f4),('admitted arrival block',0x2ede204,0x384),('extra target counter',0x2eded58,0x178)]
    return dict(nativeImage=manifest,dependency=dict(path='public/reference/native-equipment/sparkforged-bounce.json',sha256=hashlib.sha256((ROOT/'public/reference/native-equipment/sparkforged-bounce.json').read_bytes()).hexdigest()),resetFixture=reset_fixture(),arrivalCountFixtures=[count_case(n,f)for n,f in[(0,0),(1,0),(2,0),(3,0),(3,1)]],code=[dict(name=name,rva=hex(a),length=n,sha256=hashlib.sha256(data(a,n)).hexdigest(),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in regions],relocations=[dict(slotRva=hex(s),targetRva=hex(rel[s]))for s in[0x4760af8,0x4adfa48,0x4aaca68,0x4adfa28,0x4adf918,0x4adf888]],limits=['Reset executes inherited virtual28 and whole concrete virtualA8 with null pooled handles, reference-reset/mapclear/base-reset endpoints inert. Standard-pool caller invocation remains explicit admission.','Admitted-arrival block starts2EDE204 with prepared X19/X25/X29. Earlier motion/reach/collision conditions are not executed. Relationship exemptions suppliedfalse, template110false; history lookupmiss supplied, insertion and actual arrival dispatch recorded.','Original selected-neutral2EDED58 executes; stop at next-target countcomparison2EDE584 or commoncleanup2EDE08C. No target enumeration, nearest selection, distinct-victim count, movement cadence or accepted damage claim.'])
