"""Offline original ARM64 BounceBulletDuration phase fixtures.

Import performs no capture reads, emulation or generated writes. run_fixtures()
returns JSON-serializable evidence; movement/selection endpoints record requests.
"""
from pathlib import Path
import hashlib
import json
import struct
import sys


def run_fixtures() -> dict:
    ROOT=Path(__file__).resolve().parents[2];REF=ROOT.parent/'hok-reference'
    sys.path.insert(0,str(ROOT/'tools/extraction'))
    from build_native_critical_hit import VM,data,rel,dis,manifest
    from unicorn.arm64_const import UC_ARM64_REG_X0, UC_ARM64_REG_X1, UC_ARM64_REG_X2, UC_ARM64_REG_X3, UC_ARM64_REG_X4, UC_ARM64_REG_W0, UC_ARM64_REG_W2, UC_ARM64_REG_W3, UC_ARM64_REG_W4, UC_ARM64_REG_W5, UC_ARM64_REG_W6, UC_ARM64_REG_W7, UC_ARM64_REG_SP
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

    regions=[('event factory thunk',0x39e2f74,12),('event pooled factory',0x39e2ebc,0xb8),('pool callback thunk',0x3a71a6c,12),('pool placement callback',0x3a71a5c,16),('runtime constructor',0x2ed8758,0x1f4),('setup',0x2ed894c,0xdc),('Enter',0x2ed8a34,0x5c),('Process',0x2ed8a9c,0x4d4),('Leave',0x2ed8f7c,0x44c),('runtime stop/type flags',0x2ed93d4,0x14),('virtual78 target worker',0x2ed93f4,0x56c),('virtual80 target worker',0x2ed996c,0x2f0),('initial role binding',0x2ed9f14,0x814),('movement delegation',0x2edd294,0x1724),('small pre-movement worker',0x2edfcac,0x5c)]
    slots=[0x4b6dcc0,0x49e49d0,0x4b77708,0x4a03480,0x4adf800,0x4adf810,0x4adf820,0x4adf830,0x4adf840,0x4adf850,0x4adf860,0x4adf878,0x4adf8d8,0x4adf9a8,0x4ab5260,0x4ab5270]

    def machine():
        v=VM();event,template,frame_ref,frame,source,dest,attacker=range(0x200000,0x207000,0x1000)
        v.q(event+0x10,template);v.u.mem_write(template,bytes(literal));v.q(frame_ref,frame);v.w(frame+0x108,66)
        for _,a,n in regions[:10]:v.code(a,n)
        v.stub(0x4a4e9c8,lambda m:None)
        calls=[]
        def record(label):
            return lambda m:calls.append(dict(leaf=label,event=hex(m.u.reg_read(UC_ARM64_REG_X0)),frameRef=hex(m.u.reg_read(UC_ARM64_REG_X1)),delta=m.u.reg_read(UC_ARM64_REG_W2)))
        for slot,label in[(0x4ab2b28,'shared setup'),(0x4adf878,'initial role binding'),(0x4ab5270,'base Enter'),(0x4adf9a8,'pre-movement'),(0x4adf8d8,'movement'),(0x4ab5260,'base Process')]:v.stub(slot,record(label))
        return v,event,template,frame_ref,frame,source,dest,attacker,calls

    def snapshot(v,event):
        return dict(stopCondition=bool(v.u.mem_read(event+0x118,1)[0]),continueState178=bool(v.u.mem_read(event+0x178,1)[0]),velocity=v.read(event+0x130),gravity134=v.read(event+0x134),waitRotateSpeed13c=v.read(event+0x13c),waitRadius140=v.read(event+0x140),curEffectCount=v.read(event+0x114),lastTime=v.read(event+0x110))

    def setup_enter():
        v,event,template,frame_ref,*rest=machine();calls=rest[-1]
        v.reg(UC_ARM64_REG_X0,event);v.start(0x2ed894c);setup=snapshot(v,event)
        assert setup['velocity']==30000 and setup['gravity134']==setup['waitRotateSpeed13c']==setup['waitRadius140']==0
        v.u.mem_write(event+0x118,b'\x01');v.u.mem_write(event+0x178,b'\x01')
        v.reg(UC_ARM64_REG_X0,event);v.reg(UC_ARM64_REG_X1,frame_ref);v.start(0x2ed8a34);entered=snapshot(v,event)
        assert not entered['stopCondition']and not entered['continueState178']
        assert [c['leaf']for c in calls]==['shared setup','initial role binding','base Enter']
        return dict(setup=setup,afterEnter=entered,calls=calls)

    def process_case(kind, effect_count=0):
        v,event,template,frame_ref,frame,source,dest,attacker,calls=machine()
        def handle(address,obj,generation=7):
            v.q(address,obj);v.w(address+8,generation);v.w(obj+0xc,7);v.w(obj+8,100)
        handle(event+0x68,source);handle(event+0x38,dest);handle(event+0x50,attacker)
        if kind=='missing source':v.q(event+0x68,0)
        if kind=='stale source':v.w(event+0x70,8)
        if kind=='missing destination':v.q(event+0x38,0)
        if kind=='stale destination':v.w(event+0x40,8)
        if kind=='missing attacker':v.q(event+0x50,0)
        if kind=='stale attacker':v.w(event+0x58,8)
        if kind=='already stopped':v.u.mem_write(event+0x118,b'\x01')
        v.w(event+0x114,effect_count)
        v.reg(UC_ARM64_REG_X0,event);v.reg(UC_ARM64_REG_X1,frame_ref);v.reg(UC_ARM64_REG_W2,66);v.start(0x2ed8a9c)
        result=snapshot(v,event);expected=['pre-movement','movement','base Process']if kind=='valid'else['base Process']
        assert [c['leaf']for c in calls]==expected
        assert result['stopCondition']==(kind!='valid') and result['curEffectCount']==effect_count
        return dict(kind=kind,effectCountInput=effect_count,afterProcess=result,calls=calls)


    def target_dispatch_case(count,flag):
     v,event,template,frame_ref,frame,source,dest,attacker,calls=machine();v.code(0x2ed93f4,0x56c)
     target_ref,parent_ref,parent,attacker_ref,component,bag,pos,extra=range(0x207000,0x20f000,0x1000)
     def handle(at,obj,g=7):v.q(at,obj);v.w(at+8,g);v.w(obj+0xc,g);v.w(obj+8,100)
     handle(target_ref,dest);handle(attacker_ref,attacker);handle(parent_ref,parent);handle(attacker+0x200,component)
     v.q(frame+0x1d0,bag);v.q(0x49b0070,0x20f000);v.q(0x20f000,0x12345678);v.w(parent+0x224,1135);v.w(event+0x114,count)
     v.stub(0x4adf898,lambda m:m.reg(UC_ARM64_REG_W0,0))
     v.stub(0x4ac53c8,lambda m:m.reg(UC_ARM64_REG_W0,0))
     v.stub(0x4ad03f0,lambda m:m.reg(UC_ARM64_REG_X0,attacker_ref))
     v.stub(0x4acff78,lambda m:m.reg(UC_ARM64_REG_X0,parent_ref))
     emitted=[]
     def endpoint(m):
      sp=m.u.reg_read(UC_ARM64_REG_SP);ctx=m.u.reg_read(UC_ARM64_REG_X2);cid=m.u.reg_read(UC_ARM64_REG_W3)
      emitted.append(dict(combineId=cid,parentRef=hex(ctx),parentOrigin=m.read(parent+0x224),dispatcherW7=m.u.reg_read(UC_ARM64_REG_W7),stackFlag=bool(m.u.mem_read(sp,1)[0]),targetRef=hex(m.u.reg_read(UC_ARM64_REG_X4))))
      m.reg(UC_ARM64_REG_W0,int(cid!=0))
     from unicorn.arm64_const import UC_ARM64_REG_W3,UC_ARM64_REG_W7
     v.stub(0x4b38140,endpoint)
     for reg,val in[(UC_ARM64_REG_X0,event),(UC_ARM64_REG_X1,frame_ref),(UC_ARM64_REG_X2,target_ref),(UC_ARM64_REG_X3,pos),(UC_ARM64_REG_X4,extra),(UC_ARM64_REG_W5,flag)]:v.reg(reg,val)
     out=v.start(0x2ed93f4)
     assert len(emitted)==(6 if count<3 else 0)
     if count<3:assert [r['combineId']for r in emitted]==[0,0,0,911352,0,0]
     return dict(effectCount=count,inputFlag=flag,emitted=emitted,returned=out)
    def arrival_case(count,owner_flag,extra_buff=True):
     v,event,template,frame_ref,frame,source,dest,attacker,calls=machine();v.code(0x2eda7e8,0x6dc)
     parent_ref,parent,component,controller,bag,owner=range(0x207000,0x20d000,0x1000)
     def handle(at,obj,g=7):v.q(at,obj);v.w(at+8,g);v.w(obj+0xc,g);v.w(obj+8,100)
     handle(event+0x38,dest);handle(event+0x50,attacker);handle(event+0x18,owner);handle(parent_ref,parent);handle(dest+0x158,controller);handle(attacker+0x200,component)
     v.w(dest+0x58,1);v.w(controller+0x50,0);v.q(frame+0x1d0,bag);v.q(0x49b0070,0x20f000);v.q(0x20f000,0x12345678);v.w(parent+0x224,1135);v.u.mem_write(owner+0x7a,bytes([owner_flag]));v.u.mem_write(template+0x113,bytes([extra_buff]))
     v.stub(0x4acff78,lambda m:m.reg(UC_ARM64_REG_X0,parent_ref))
     emitted=[]
     def endpoint(kind):
      def call(m):
       sp=m.u.reg_read(UC_ARM64_REG_SP);ctx=m.u.reg_read(UC_ARM64_REG_X2);cid=m.u.reg_read(UC_ARM64_REG_W3)
       emitted.append(dict(kind=kind,combineId=cid,parentRef=hex(ctx),parentOrigin=m.read(parent+0x224),parent1eb=m.u.mem_read(parent+0x1eb,1)[0],parent190=m.read(parent+0x190),parent194=m.read(parent+0x194),actorRef=hex(m.u.reg_read(UC_ARM64_REG_X1)),w4=m.u.reg_read(UC_ARM64_REG_W4)if kind=='self'else None,w5=m.u.reg_read(UC_ARM64_REG_W5),w6=m.u.reg_read(UC_ARM64_REG_W6)if kind=='target'else None,w7=m.u.reg_read(UC_ARM64_REG_W7)if kind=='target'else None,stackFlag=m.u.mem_read(sp,1)[0]if kind=='target'else None))
       m.reg(UC_ARM64_REG_W0,int(cid!=0))
      return call
     v.stub(0x4aec300,endpoint('self'));v.stub(0x4aec310,endpoint('target'))
     v.ensure(0x2cb870c,4);v.u.mem_write(0x2cb870c,bytes.fromhex('c0035fd6'))
     v.reg(UC_ARM64_REG_X0,event);v.reg(UC_ARM64_REG_X1,frame_ref);v.reg(UC_ARM64_REG_W2,count);v.start(0x2eda7e8)
     assert [r['combineId']for r in emitted]==[0,0,0,911352,0,0]
     assert all(r['parentRef']==hex(parent_ref)and r['parentOrigin']==1135 and r['parent1eb']==owner_flag and r['parent190']==r['parent194']==count for r in emitted)
     assert all(r['w5']==int(extra_buff)and r['w6']==r['w7']==r['stackFlag']==0 for r in emitted if r['kind']=='target')
     return dict(countInput=count,ownerFlagInput=owner_flag,extraBuffInput=extra_buff,emitted=emitted)
    result=dict(nativeImage=manifest,selectedFields=proof['bounce']['effectiveFields'],dependency=dict(path='public/reference/native-equipment/sparkforged-bounce.json',sha256=sha((ROOT/'public/reference/native-equipment/sparkforged-bounce.json').read_bytes())),factorySizeHex='0x198',concreteVtable='0x4760a50',phaseSlots=dict(Enter='0xb0',Leave='0xc0',Process='0xd0'),relocations=[dict(slotRva=hex(s),targetRva=hex(rel[s]))for s in slots],vtable=[dict(offset=hex(offset),targetRva=hex(rel[0x4760a50+offset]))for offset in range(0,0x108,8)if 0x4760a50+offset in rel],setupEnterFixture=setup_enter(),processFixtures=[process_case(kind)for kind in['valid','missing source','stale source','missing destination','stale destination','missing attacker','stale attacker','already stopped']]+[process_case('valid',3)],limits=['Whole setup/Enter/Process execute, but shared setup, initial role binding, movement/pre-movement and base phase callbacks are explicit record-only leaves.','Selected literal template/reference flags only; dynamic referenced fields and reentrant callbacks not admitted.','Prepared valid/stale generation handles are phase-guard inputs, not evidence of native scene registration or target selection.','CurEffectCount input0/3 delegates identically in this wrapper; actual count admission/mutation belongs to downstream movement/arrival workers and is not bypassed by this result.','No target selection, destination integration, arrival or child buff request/HP outcome claimed by these phase fixtures.'])
    regions.append(('actual arrival dispatcher',0x2eda7e8,0x6dc))
    regions.extend([('Enter thunk',0x2ed8a90,12),('Process thunk',0x2ed8f70,12),('Leave thunk',0x2ed93c8,12),('target78 thunk',0x2ed9960,12),('target80 thunk',0x2ed9c5c,12)])
    result['code']=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in regions]
    capture_dir=REF/'recovered/sparkforged-native-1103-fzno3q_8'
    prefix=(capture_dir/'bounce-event-factory-prefix.bin').read_bytes()
    assert sha(prefix)=='886001c989a6981558b57d56de0054c61a8445f61016971d127b2bac930cb540'
    assert prefix==data(0x39e2f74,len(prefix))
    receipt_path=capture_dir/'bounce-event-factory-prefix.bin.json'
    receipt=json.loads(receipt_path.read_bytes())
    assert receipt['sha256']==sha(prefix) and receipt['length']==len(prefix) and receipt['address']=='0x728179bf74' and receipt['pid']==4036
    result['captureFactoryPrefix']=dict(path=str(capture_dir/'bounce-event-factory-prefix.bin'),sha256=sha(prefix),rva='0x39e2f74',length=len(prefix),bytesHex=prefix.hex(),receipt=receipt,receiptSha256=sha(receipt_path.read_bytes()))
    result['route']='Descriptor+160→39E2F74→GOT4B6DCC0→pool39E2EBC; callback49E49D0→3A71A6C→GOT4B77708→3A71A5C→placement4A03480→ctor2ED8758; size0x198, concretevtable4760A50.'
    result['targetDispatchFixtures']=[target_dispatch_case(n,f)for n,f in [(0,0),(2,1),(3,0)]]
    result['targetDispatchEndpoint']=dict(slotRva='0x4b38140',targetRva=hex(rel[0x4b38140]),contract='Record-only generic buff dispatcher; supplied filterfalse and per-target hit-map miss; same prepared parentref forwards origin224 unchanged. Stackflag=callerW5bit0, W7=0. No native target enumeration or downstream buff admission executed.')
    result['limits'].append('Target dispatch fixture executes whole virtual78 with selected maxEffectCount3; origin1135 ref forwarding does not establish its provenance before prepared input.')
    result['arrivalFixtures']=[arrival_case(n,f,e)for n,f,e in[(1,0,True),(3,1,True),(0,0,False)]]
    result['arrivalEndpoints']=[dict(slotRva=hex(a),targetRva=hex(rel[a]))for a in[0x4aec300,0x4aec310]]
    result['limits'].extend(['Actual arrival executes whole2EDA7E8 with recorded self/target endpoints returning ID!=0 and null output buffhandle; excludes admitted buff/controller callback branch.','Prepared destination58=1 avoids special relationship test; controller50=0 and attacker handle are supplied. ArrivalcountW2 is caller-owned; this fixture does not prove prior increment timing.'])
    return result
