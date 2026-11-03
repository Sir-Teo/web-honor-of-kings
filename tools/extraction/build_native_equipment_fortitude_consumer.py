#!/usr/bin/env python3
"""Whole original118/119 damage amount consumer and source ordering."""
from pathlib import Path
import hashlib,json,struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
seed=ROOT/'tools/extraction/build_native_critical_hit.py';env={'__file__':str(seed)}
exec(compile(seed.read_text().split("if __name__=='__main__':")[0],str(seed),'exec'),env)
VM,data,dis,rel,manifest=[env[k]for k in ['VM','data','dis','rel','manifest']]
sha=lambda b:hashlib.sha256(b).hexdigest()
entry_path=ROOT/'public/reference/native-equipment/fortitude-entry.json';entry=json.loads(entry_path.read_bytes())
raw_row=bytes.fromhex(entry['source']['rowBytesHex']);assert sha(raw_row)==entry['source']['rowSha256']
assert struct.unpack_from('<ii',raw_row,0xc0)==(0,600)
links={0x4add668:0x2e9ac70,0x4add478:0x2e937b4,0x4add488:0x2e939e4,0x4b37ef8:0x36ad8e8,0x4b37f48:0x36adbac,0x4ab60a0:0x2b04520}
assert all(rel[a]==b for a,b in links.items())
regions=[('Whole118 then119 wrapper',0x2e9ac70,0x40),('Whole target amount modifier',0x2e937b4,0x1fc),('Whole signed percentage arithmetic',0x2e939e4,0x44),('Whole function index lookup',0x36ad8e8,0xa8),('Whole literal/dynamic reader',0x36adbac,0x208),('Whole sorted-map reader',0x2b04520,0x6c)]
s32=lambda n:(n+2**31)%2**32-2**31
def trunc(a,b):return (-1 if(a<0)!=(b<0)else 1)*(abs(a)//abs(b))
def fixture(amount=100,damage_type=0,slot=0,target_type=0,contexts=None,amplification=None):
    contexts=[{}]if contexts is None else contexts
    amplification=[]if amplification is None else amplification
    v=VM()
    for _,a,n in regions:v.code(a,n)
    for a,b in links.items():v.slot(a,b)
    owner,packet,actor,component,holder=range(0x200000,0x205000,0x1000)
    v.q(packet+0x58,actor);v.q(actor+0x200,component);v.q(component+0x88,holder);v.w(actor+0x58,target_type)
    v.w(packet+0xfc,damage_type);v.w(packet+0xf8,slot)
    buckets={};native_reads=[];lookup_keys=[];resolved=[]
    for group,key in [(amplification,118),(contexts,119)]:
        bucket=0x210000+(key-118)*0x3000;vector=bucket+0x1000;v.q(bucket+0x10,vector);v.w(bucket+0x2c,len(group));v.w(bucket+0xc,7);v.w(bucket+8,100)
        buckets[key]=bucket
        for index,config in enumerate(group):
            ordinal=len(resolved);buff=0x220000+ordinal*0x4000;row=buff+0x1000;handle=buff+0x2000;overrides=buff+0x3000
            v.q(vector+index*24,buff);v.w(vector+index*24+8,11);v.q(handle,buff);v.w(handle+8,11);v.w(buff+0xc,11);v.w(buff+8,100)
            v.q(buff+0xb0,row);v.ensure(row,len(raw_row));raw=bytearray(raw_row)
            kind=config.get('damageType',0);mask=config.get('slotMask',0)
            struct.pack_into('<i',raw,0xb8,key);struct.pack_into('<i',raw,0xc0,kind);struct.pack_into('<i',raw,0xc8,mask)
            v.u.mem_write(row,bytes(raw));level=config.get('level',1);overlay=config.get('overlay',1)
            v.w(buff+0x6c,level);v.w(buff+0x70,overlay)
            entries=[]
            if 'baseOverride'in config:entries.append((10,config['baseOverride']))
            if 'growthOverride'in config:entries.append((200,config['growthOverride']))
            v.q(buff+0x138,overrides);v.w(buff+0x154,len(entries))
            for i,(k,n)in enumerate(entries):v.w(overrides+i*8,k);v.w(overrides+i*8+4,n)
            resolved.append(dict(key=key,buff=buff,handle=handle,damageType=kind,slotMask=mask,amount=s32(s32(config.get('baseOverride',600)+s32((level-1)*config.get('growthOverride',0)))*overlay)))
    def find(m):
        assert m.u.reg_read(UC_ARM64_REG_X0)==holder
        key=m.u.reg_read(UC_ARM64_REG_W1);lookup_keys.append(key)
        out=m.u.reg_read(UC_ARM64_REG_X2);m.q(out,buckets[key]);m.w(out+8,7);m.q(out+16,0)
    def buff_handle(m):
        buff=m.u.reg_read(UC_ARM64_REG_X0);m.reg(UC_ARM64_REG_X0,next(r['handle']for r in resolved if r['buff']==buff))
    def observe(u,a,n,user):
        if a==0x36adbac:native_reads.append(dict(functionIndex=u.reg_read(UC_ARM64_REG_W1),parameterIndex=u.reg_read(UC_ARM64_REG_W2),dynamicMode=u.reg_read(UC_ARM64_REG_W3),growthOverlayMode=u.reg_read(UC_ARM64_REG_W4)))
    v.u.hook_add(UC_HOOK_CODE,observe)
    v.stub(0x4a93330,find);v.stub(0x4acb140,buff_handle);v.stub(0x4a4e9c8,lambda m:m.reg(UC_ARM64_REG_W0,0))
    v.reg(UC_ARM64_REG_X0,owner);v.reg(UC_ARM64_REG_X1,packet);v.reg(UC_ARM64_REG_W2,amount&0xffffffff)
    result=v.start(0x2e9ac70);assert v.u.reg_read(UC_ARM64_REG_PC)==0x100000
    expected=amount
    for r in resolved:
        if r['damageType'] not in[-1,damage_type]or r['slotMask']and not((r['slotMask']>>(slot&31))&1):continue
        delta=r['amount']if r['key']==118 else s32(-r['amount'])
        if delta>0 or -9999<=delta<0:expected=trunc(s32(expected*s32(10000+delta)),10000)
    assert result==expected,(amount,damage_type,contexts,result,expected)
    assert lookup_keys==[118,119]
    for i in range(0,len(native_reads),3):assert [(r['parameterIndex'],r['dynamicMode'],r['growthOverlayMode'])for r in native_reads[i:i+3]]==[(0,0,1),(1,1,1),(2,0,1)]
    return dict(input=dict(amount=amount,damageType=damage_type,originatingSlot=slot,targetActorType=target_type,reductionContexts=contexts,amplificationContexts=amplification),lookupKeys=lookup_keys,nativeParameterReads=native_reads,result=result)
if __name__=='__main__':
    fixtures=[fixture(amount=a)for a in [0,1,2,16,17,99,100,101,300000,-100]]
    fixtures += [fixture(damage_type=t,slot=s)for t in [0,1,2]for s in [0,1,3]]
    fixtures += [fixture(target_type=t)for t in [1,2,3,4,5]]
    fixtures += [fixture(contexts=c)for c in [[],[{},{}],[dict(baseOverride=1200)],[dict(growthOverride=10,level=3,overlay=2)],[dict(baseOverride=10000)],[dict(baseOverride=9999)],[dict(baseOverride=10001)],[dict(baseOverride=-600)],[dict(slotMask=1)],[dict(slotMask=2)]]]
    fixtures += [fixture(damage_type=1,contexts=[dict(damageType=-1)]),fixture(amplification=[dict(baseOverride=1000)]),fixture(amount=100,contexts=[dict(baseOverride=1000),dict(baseOverride=2000)])]
    folder=ROOT/'public/reference/native-combat'
    deps=[entry_path,*[folder/(n+'.json')for n in ['critical-hit','mitigation','physical-lifesteal','structure-flat-block']]]
    callsites=[('Common critical/armor/final pipeline',0x2fe64c0,0x650),('119 wrapper call and following hooks',0x2fe6bd4,0x9c),('Alternate amount path',0x2feff30,0x78)]
    proof=dict(schemaVersion=1,authority='Whole original118/119 consumer, original parameter lookup/dynamic map reader and signed arithmetic on explicit actor/bucket fixtures. No target calls.',nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in deps],source=dict(itemId=1421,combineId=914211,functionType=119,parameters=[0,600]+[0]*17,rowSha256=sha(raw_row)),fixtures=fixtures,
        relocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in regions+callsites],
        contract=dict(key='2E937F0 MOV118 plus conditional increment chooses118 for w3bit0true and119 forfalse.2E9AC70 invokes118 first, then119 on its result.',ownership='Lookup is Hurt58 recipient Actor200+88. No actor category filter in the whole consumer. Source/target accepted packet and generation validity remain caller admission.',
            selector='Param0 uses literal reader mode0: −1 accepts every HurtFC damage type, otherwise exact equality. Selected0 admits physical only. Param2mode0 is originating HurtF8 slot bitmask; selected0 accepts all slots. Damage type is not originating slot.',
            parameter='Param1 uses original36ADBAC w3=1,w4=1: typed Buff138 overrides, source growth level6C−1 and overlay70 are honored. Literal600 is baseline input, not proof that current dynamic context value stays600.',
            arithmetic='Each matching context is applied sequentially.119 negates Param1,118 preserves it.2E939E4 preserves amount for delta0 or delta<−9999; otherwise trunc(wrap32(amount*wrap32(10000+delta))/10000). No minimum or clamp in this worker;1 damage at600 becomes0; native signed32 overflow retained.',
            ordering='Shared normal Hurt path: armor/critical then output/floor/cancellation modifiers;2FE6AFC→2FDA0A4 consumes shields;2FE6BCC requests leech;flat block6190,limit6088,organ reduction6048 and further hooks precede119 wrapper at2FE6C44. TargetHPapply2FE7270 follows. Alternate2FEFFA0 also calls119 wrapper. Earlier shield/leech requests are not retroactively recomputed by119.',
            scope='Accepted ordinary physical basic/critical/skill packets share selector0 regardless actor category. This consumer has no comboID or basic-only predicate. Special hurt branches that bypass the common caller remain outside this proof.'),
        fixtureContract=dict(actual=['Whole2E9AC70→2E937B4→2E939E4','Whole native functionindex and parameter/growth/overlay/map lookup'],endpoints=['Prepared per-key118/119 unit buckets and BuffContext-handle accessor; concrete unit factory/storage not executed.','Row914211 raw body, except named diagnostic selector/mask/key118 controls.','Explicit typed parameter maps, actors and packet damageType/slot; debug endpoints inert.']),
        limits=['Dynamic ADG writer/initialization and accepted unit registration are separate evidence; no level-dependent amount inferred from UI/description.','Caller order is retained source composition, not joint whole hit→shield→leech→HP emulation.','No direct stat/property grant or universal final HP parity claimed.','All-path caller completeness beyond bounded common/alternate Hurt paths remains unproved; no new native collection or Game edits.'])
    path=ROOT/'public/reference/native-equipment/fortitude-consumer.json';path.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(path),sha256=sha(path.read_bytes()),fixtures=len(fixtures))))
