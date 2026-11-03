"""Offline whole native Bounce candidate selector with explicit provider leaves."""
from pathlib import Path
import hashlib
import json
import struct
import sys


def run_fixtures() -> dict:
    ROOT=Path(__file__).resolve().parents[2]
    sys.path.insert(0,str(ROOT/'tools/extraction'))
    from build_native_critical_hit import VM,data,rel,dis,manifest
    from unicorn.arm64_const import UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X2,UC_ARM64_REG_X8,UC_ARM64_REG_W0,UC_ARM64_REG_W2
    sha=lambda b:hashlib.sha256(b).hexdigest()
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
    def select_case(distances,types=None,history=None,hero_priority=True,rejected=(),vertical=None):
     types=types or[1]*len(distances);history=history or{}
     v,event,template,frame_ref,frame,source,dest,attacker,calls=machine();v.code(0x2edafc4,0x1d20);v.code(0x2edfb70,0x13c);v.slot(0x4adf998,0x2edfb70);v.u.mem_write(template+0x10d,bytes([hero_priority]))
     out,manager,root,scene,items,center_ref,center,controller,vt=range(0x210000,0x219000,0x1000)
     def handle(at,obj,g=7):v.q(at,obj);v.w(at+8,g);v.w(obj+0xc,g);v.w(obj+8,100)
     v.q(0x49afff0,manager);v.q(manager,root);v.q(root,0x219000);v.q(0x219388,scene);v.q(scene+0x30,items);v.w(scene+0x4c,len(distances));v.w(scene+0x70,0)
     handle(center_ref,center);handle(event+0x50,attacker);handle(attacker+0x158,controller);v.q(controller,vt);v.stub(vt+0x200,lambda m:m.reg(UC_ARM64_REG_W0,1))
     v.w(attacker+0x5c,1);v.q(0x219000+0x2b0,0x21c000);v.q(0x21c000,0x21d000);v.stub(0x21d060,lambda m:m.reg(UC_ARM64_REG_X0,0x21e000));v.q(0x21e000,0x21f000)
     v.q(center+0x250,center+0x300)
     candidates=[]
     for i,x in enumerate(distances):
      a=0x220000+i*0x1000;candidates.append(a);handle(items+i*24,a);v.w(a+0x58,types[i]);v.w(a+0x5c,2);v.w(a+0x34,i+100);v.q(a+0x250,a+0x300);v.w(a+0x300,x);v.w(a+0x304,(vertical or[0]*len(distances))[i])
     v.q(0x49b0070,0x21a000);v.q(0x21a000,0x12345678);v.q(0x21b000,0);v.stub(0x4acff78,lambda m:m.reg(UC_ARM64_REG_X0,0x21b000))
     v.stub(0x4adf988,lambda m:m.reg(UC_ARM64_REG_X0,center_ref))
     def reject(m):
      handle=m.u.reg_read(UC_ARM64_REG_X1);actor=struct.unpack('<Q',m.u.mem_read(handle,8))[0];m.reg(UC_ARM64_REG_W0,int(m.read(actor+0x34)-100 in rejected))
     v.stub(0x4adf898,reject)
     v.stub(0x4b4fe40,lambda m:m.reg(UC_ARM64_REG_W0,1))
     v.q(event+0xe0,0x230000)
     def lookup(m):
      cid=m.read(m.u.reg_read(UC_ARM64_REG_X1));idx=cid-100;found=idx in history;m.w(m.u.reg_read(UC_ARM64_REG_X3),idx if found else 0);m.w(0x230000+idx*8+4,history.get(idx,0));m.reg(UC_ARM64_REG_W0,int(found))
     from unicorn.arm64_const import UC_ARM64_REG_X3
     v.stub(0x4ac53c8,lookup)
     v.stub(0x4b523f8,lambda m:None)

     def direct(addr,fn):v.ensure(addr,4);v.u.mem_write(addr,bytes.fromhex('c0035fd6'));v.stubs[addr]=(hex(addr),fn)
     direct(0x220a9e4,lambda m:m.u.mem_write(m.u.reg_read(UC_ARM64_REG_X0),bytes(m.u.mem_read(m.u.reg_read(UC_ARM64_REG_X1),24))))
     direct(0x2d2d5b0,lambda m:None)
     v.reg(UC_ARM64_REG_X0,event);v.reg(UC_ARM64_REG_X1,frame_ref);v.reg(UC_ARM64_REG_W2,0);v.reg(UC_ARM64_REG_X8,out);v.start(0x2edafc4)
     selected=struct.unpack('<Q',v.u.mem_read(out,8))[0]
     return dict(distances=distances,types=types,history=history,vertical=vertical or[0]*len(distances),heroPriority=hero_priority,rejected=list(rejected),selectedIndex=candidates.index(selected)if selected in candidates else hex(selected),externalCalls=v.calls)
    cases=[select_case(a,t,h)for a,t,h in[([1000,2000],None,None),([2000,1000],None,None),([1000,1000],None,None),([1000,4000],[1,0],None),([4000,1000],[0,1],None),([1000,2000],None,{0:1}),([1000,2000],None,{0:0}),([5000,4999],None,None),([5000,5001],None,None)]]
    cases.append(select_case([1000,4000],[1,0],hero_priority=False))
    cases.extend([select_case([1000,2000],[2,1]),select_case([1000,2000],rejected=[0])])
    cases.extend([select_case([1000,2000],vertical=[1000000,0]),select_case([2000,1000],vertical=[0,-1000000]),select_case([4999,5000],vertical=[1000000,0])])
    assert [c['selectedIndex']for c in cases]==[0,1,0,1,0,1,0,1,'0x0',0,1,1,0,1,0]
    def center_case(kind):
        v=VM();event=0x200000
        v.code(0x2edfb24,0x4c)
        for offset,obj in[(0x98,0x201000),(0x80,0x202000),(0x68,0x203000)]:
            v.q(event+offset,obj);v.w(event+offset+8,7);v.w(obj+0xc,7)
        if kind in['missing98','missing98and80']:v.q(event+0x98,0)
        if kind in['stale98','bothstale']:v.w(event+0xa0,8)
        if kind=='missing98and80':v.q(event+0x80,0)
        if kind=='bothstale':v.w(event+0x88,8)
        v.reg(UC_ARM64_REG_X0,event);v.start(0x2edfb24)
        offset=v.u.reg_read(UC_ARM64_REG_X0)-event
        expected=0x98 if kind=='valid98'else 0x68 if kind in['missing98and80','bothstale']else 0x80
        assert offset==expected
        return dict(kind=kind,selectedHandleOffset=hex(offset))
    dependencies=[dict(path=p,sha256=sha((ROOT/p).read_bytes()))for p in['public/reference/native-equipment/sparkforged-bounce.json','public/reference/native-combat/angela-s1-hit-filters.json']]
    return dict(nativeImage=manifest,dependencies=dependencies,fixtures=cases,searchCenterFixtures=[center_case(k)for k in['valid98','missing98','stale98','missing98and80','bothstale']],searchCenterPolicy='valid98 then valid80 then68 handle; selected searchCenterId−1 leaves98 invalid. Full selector caches selected candidate into80 at2EDC908..90C.',code=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for a,n in[(0x2edafc4,0x1d20),(0x2edfb70,0x13c),(0x2edfb24,0x4c)]],relocations=[dict(slotRva=hex(a),targetRva=hex(rel[a]))for a in[0x4adf8a8,0x4adf998,0x4adf988]],policy=dict(selectedRadius=5000,radiusComparison='unsigned squared planar distance strictly less than radius squared when search-area handle absent',selectedMaxTargetCount=1,selectedHeroPriority=True,equalDistance='first supplied enumeration entry retained',organ='Original selector rejects ActorRoot58==2 before supplied filter endpoint'),limits=['Whole original selector and radius worker execute. Explicit supplied scene-list handles, candidate/source sameframe positions, camp/controller admits and bufffilter results replace native provider/eligibility leaves.','Per-target history lookup supplies exact count; original maxTargetCount1 excludescount1. CoreDef.ActorTypeDef0hero/1monster/2organ names depend on retained typed metadata proof.','Search-area handleB0 absent uses original strict distance fallback; nonnull search-shape endpoint and mixed-coordinate frame conversion not tested.','LastTarget Actioncontext absent; named variable update bypassed; handle-copy endpoint copies24 bytes.','No provider enumeration order, live eligibility/camp/visibility or full gameplay timing, position integration, accepted buff/damage or arbitrary type semantics claimed.'])
