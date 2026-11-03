#!/usr/bin/env python3
"""ADG named value→function parameter→Buff138 map, original ARM64."""
from pathlib import Path
import hashlib,json,struct
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
from decode_age_actions import header
seed=ROOT/'tools/extraction/build_native_critical_hit.py';env={'__file__':str(seed)}
exec(compile(seed.read_text().split("if __name__=='__main__':")[0],str(seed),'exec'),env)
VM,data,dis,rel,manifest=[env[k]for k in ['VM','data','dis','rel','manifest']]
sha=lambda b:hashlib.sha256(b).hexdigest()
entry_path=ROOT/'public/reference/native-equipment/fortitude-entry.json';entry=json.loads(entry_path.read_bytes());row=bytes.fromhex(entry['source']['rowBytesHex'])
program_path=env['REF']/'volume-0/8cac72349e4b1674.bin';program=program_path.read_bytes();program_header=header(program)
assert len(program)==342 and program_header['complete'] and program_header['tracks'][1]['typeHash']=='0xa4387dd5'
properties={p['propertyIndex']:bytes.fromhex(p['rawHex'])for p in program_header['tracks'][1]['events'][0]['properties']}
assert set(properties)=={1,3,6,7}
assert struct.unpack_from('<i',properties[1],1)[0]==914211
assert struct.unpack_from('<ii',properties[6],1)==(1,2)
assert struct.unpack_from('<ii',properties[7],1)==(1,8) and properties[7][9:]==b'1421num1'
assert sha(row)==entry['source']['rowSha256'] and(row[0x3a8],row[0x3b1],row[0x3b2])==(3,1,1)
links={0x4b256c0:0x3526a10,0x4b353d0:0x367b688,0x4b353e8:0x367b7f4,0x4b353f8:0x367b874,0x4b35418:0x367be74,0x4b35438:0x367c20c,0x4b35448:0x367c2a8,0x49f1800:0x367bcb8,0x4b6bb28:0x39b2758,0x4b6bb58:0x39b2908,0x4b38090:0x36af880,0x4b37f28:0x36adaec,0x4ab60e0:0x2b04a30,0x4ab60a0:0x2b04520,0x4b37f48:0x36adbac,0x4aec380:0x2fdbe98,0x4b6d750:0x39dac2c,0x49e4070:0x3a703f4,0x4b76d78:0x3a703e4,0x4a02960:0x367b73c,0x48bd5a8+0x70:0x367be68,0x48bd5a8+0x80:0x367c29c,0x48bd5a8+0x88:0x367c330}
assert all(rel[a]==b for a,b in links.items())
assert '3698740: stp xzr, xzr, [x19, #0xa0]' in dis(0x369873c,0x14)
regions=[('Buff temporary parameter callback and map writer',0x36af880,0x20c),('Literal selected function getter',0x36adaec,0x4c),('ADG parameter context binding',0x367b874,0x42c),('ADG integer operation',0x39b2758,0x98),('ADG current-value validation',0x39b2908,0xc0),('Whole map value update',0x2b04a30,0x80),('Whole map binary lookup',0x2b04520,0x6c),('Whole subsequent dynamic reader',0x36adbac,0x208)]

def writer_fixture(value,index=2,combine=914211,function_index=0,registered=True,enabled=True):
    v=VM()
    for _,a,n in regions:v.code(a,n)
    for a,b in links.items():v.slot(a,b)
    buff,raw,actor,adg_owner,context,adg_value,names,params,source_handle,named_entries,parameter_entries,callback_vt=range(0x200000,0x20c000,0x1000)
    def handle(address,obj,generation):v.q(address,obj);v.w(address+8,generation);v.w(obj+0xc,generation);v.w(obj+8,100)
    handle(source_handle,actor,7);handle(actor+0x218,adg_owner,9);handle(context+0x10,adg_owner,9)
    v.q(buff+0xb0,raw);v.u.mem_write(raw,row);v.w(buff+0xc,11);v.w(buff+8,100)
    # Buff virtual88 resolves the prepared source; selected source owner hosts
    # the callback vector. The framework delegate adapter only binds its self.
    vt=0x20c000;v.q(buff,vt);endpoint=0x100800;v.ensure(endpoint,4);v.u.mem_write(endpoint,bytes.fromhex('c0035fd6'));v.q(vt+0x88,endpoint)
    v.stubs[endpoint]=('prepared source actor handle',lambda m:m.reg(UC_ARM64_REG_X0,source_handle))
    v.w(adg_owner+0x9c,int(registered));v.q(adg_owner+0xa0,callback_vt);v.q(adg_owner+0xa8,context)
    adapter=0x100840;v.ensure(adapter,8);v.u.mem_write(adapter,struct.pack('<II',0xf9400400,0x14000000|(((0x367b874-(adapter+4))//4)&0x3ffffff)));v.q(callback_vt+0x10,adapter)
    v.w(context+0x2c,combine);v.w(context+0x30,function_index);v.q(context+0x48,params);v.w(params,index);v.w(context+0x64,1);v.q(context+0x68,names);v.w(context+0x84,1)
    v.ensure(names,16);name=b'1421num1'+bytes(8);v.u.mem_write(names,name)
    v.q(adg_owner+0x128,named_entries);v.q(named_entries+0x10,adg_value);v.q(0x49b1460,0x20d000);v.q(0x20d000,0)
    v.w(adg_value+0x40,2);v.u.mem_write(adg_value+0xb0,bytes([int(enabled)]));v.w(adg_value+0xb4,value);v.u.mem_write(adg_value+0xb8,b'\0')
    keys=sorted([i*10+function_index for i in range(19)]+[i*10+190+function_index for i in range(19)])
    v.q(buff+0x138,parameter_entries);v.w(buff+0x154,len(keys))
    for i,k in enumerate(keys):v.w(parameter_entries+i*8,k);v.w(parameter_entries+i*8+4,-777)
    lookups=[]
    def name_lookup(m):
        assert m.u.reg_read(UC_ARM64_REG_X0)==adg_owner+0x128
        assert bytes(m.u.mem_read(m.u.reg_read(UC_ARM64_REG_X1),16))==name
        lookups.append('1421num1');m.w(m.u.reg_read(UC_ARM64_REG_X3),0);m.reg(UC_ARM64_REG_W0,1)
    v.stub(0x4a90750,name_lookup);v.stub(0x4a4e9c8,lambda m:m.reg(UC_ARM64_REG_W0,0))
    v.stub(0x4a58680,lambda m:m.q(m.u.reg_read(UC_ARM64_REG_X0),m.u.reg_read(UC_ARM64_REG_X1)))
    v.reg(UC_ARM64_REG_X0,buff);v.reg(UC_ARM64_REG_W1,function_index);v.start(0x36af880);assert v.u.reg_read(UC_ARM64_REG_PC)==0x100000
    values={k:v.read(parameter_entries+i*8+4)for i,k in enumerate(keys)}
    expected=600
    if registered and enabled and combine==914211 and function_index==0 and index==2:expected=value
    assert values[10+function_index]==expected,(value,index,values)
    for r,n in[(UC_ARM64_REG_X0,buff),(UC_ARM64_REG_W1,function_index),(UC_ARM64_REG_W2,1),(UC_ARM64_REG_W3,1),(UC_ARM64_REG_W4,1)]:v.reg(r,n)
    v.w(buff+0x6c,1);v.w(buff+0x70,1);result=v.start(0x36adbac)
    assert result==expected
    return dict(input=dict(preparedNamedValue=value,authoredOneBasedParameterIndex=index,targetCombine=combine,functionIndex=function_index,registeredCallback=registered,adgEnabled=enabled),namedLookups=lookups,baseParam1MapKey=10+function_index,baseParam1MapValue=values[10+function_index],growthParam1MapValue=values[200+function_index],subsequent119Param1=result,allMapValues={str(k):n for k,n in values.items()})

def refresh_fixture(rule=3,immediate_stop=1):
    v=VM()
    for a,n in[(0x367be74,0x318),(0x2fdbe98,0x14c)]:v.code(a,n)
    v.slot(0x4aec380,0x2fdbe98)
    context,owner,actor,component,vector,holder,entries,buff,raw,empty=range(0x200000,0x20a000,0x1000)
    def handle(address,obj,gen):v.q(address,obj);v.w(address+8,gen);v.w(obj+0xc,gen);v.w(obj+8,100)
    handle(context+0x10,owner,7);handle(owner+0x10,actor,9);handle(actor+0x200,component,11)
    v.w(context+0x2c,914211);v.u.mem_write(context+0x41,b'\0\0')
    v.q(component+0x28,vector);v.w(component+0x44,12);handle(vector+0x108,holder,13);v.q(holder+0x10,entries);v.w(holder+0x2c,1);handle(entries,buff,15)
    body=bytearray(row);body[0x3a8]=rule;body[0x3b2]=immediate_stop;v.q(buff+0xb0,raw);v.u.mem_write(raw,bytes(body));v.q(empty,0)
    events=[]
    v.stub(0x4a4eae8,lambda m:None)
    def reapply(m):events.append(dict(operation='stopReapply',combineId=914211,reasonRule=3));assert m.u.reg_read(UC_ARM64_REG_X0)==component
    v.stub(0x4aec390,reapply)
    for r,n in[(UC_ARM64_REG_X0,context),(UC_ARM64_REG_W2,0),(UC_ARM64_REG_X3,empty)]:v.reg(r,n)
    v.start(0x367be74);assert v.u.reg_read(UC_ARM64_REG_PC)==0x100000
    assert len(events)==int(rule==3 and immediate_stop==1)
    return dict(input=dict(dynamicUpdateRule=rule,immediateStop=immediate_stop,templateAcOmittedFalse=True,templateAdOmittedFalse=True),events=events,reentryFlagAfter=v.u.mem_read(context+0x40,1)[0])

if __name__=='__main__':
    fixtures=[writer_fixture(v)for v in [600,642,900,1200]]
    fixtures += [writer_fixture(900,index=1),writer_fixture(900,combine=914212),writer_fixture(900,registered=False),writer_fixture(900,enabled=False)]
    refresh=[refresh_fixture(),refresh_fixture(1),refresh_fixture(3,0)]
    source_regions=[('ADG context allocation and owner attachment',0x3526a10,0x44),('ADG effect event configure',0x2ac6e54,0x290),('ADG context factory',0x39dac2c,0xac),('Context constructor',0x367b73c,0x8c),('Context configure',0x367b7f4,0x80),('ADG virtual70 named observer bind',0x367bcc4,0x178),('ADG value-change refresh',0x367be74,0x318),('Register parameter callback',0x367c20c,0x90),('Unregister parameter callback',0x367c2a8,0x88),('Template omitted AC/AD default stores',0x369873c,0x14)]
    deps=[entry_path,ROOT/'public/reference/native-equipment/fortitude-consumer.json',ROOT/'public/reference/native-equipment/soul-level-refresh.json']
    proof=dict(schemaVersion=1,authority='Original Buff parameter map writer composed with original ADG parameter callback and typed replace operation, original dynamic reader and original selected rule3 refresh filter. Prepared named computed value and callback adapter; no target calls.',nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in deps],program=dict(key=program_path.stem,sha256=sha(program),bytesHex=program.hex(),header=program_header),source=dict(combineId=914211,rowSha256=sha(row),targetParameterVector=[2],namedVariables=['1421num1'],operationType=2),writerFixtures=fixtures,refreshFixtures=refresh,relocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in regions+source_regions],
        contract=dict(factory='2AC6E54→3526A10→39DAC2C→49E4070=3A703F4→4B76D78=3A703E4→4A02960=367B73C installsVT48BD5A8;367B7F4 configures selected effect/function/parameter/name vectors.',
            binding='367C20C adds callback pair49F1800=367BCB8→367B874 into ADG-owner9C callback vector.367C2A8 removes that exact context/delegate when generation/count guards pass.367BCC4 binds named-value notifications through4B25510.',
            index='367B874 validates selected combine/function, then authored indices1..19 choose parameter offset8+4*(index−1), indices20..38 choose growth offset54+4*(index−20). Thus2 chooses Param1; it is not function index2.',
            write='36AF880 copies selected176-byte function row, passes mutable copy through sourceActor218 callback vector9C, then copies all19 parameters/growth into Buff138. Basekey=paramIndex*10+functionIndex; growthkey=basekey+190. For selected index0 the override is key10.',
            operation='Named ADG object type2 via39B2758 replaces the temporary parameter with its currentB4 value after validation. The calculated B4 value is an explicit input here; formula/input-X producer belongs to separate proof.',
            reader='Actual36ADBAC dynamicmode1/overlaymode1 reads the just-written key10. Both disabled/unregistered callbacks leave literal600 in map; changing parameter index1 changes Param0 rather than Param1.',
            refresh='Template3698740 clears omittedAC(prop8) andAD(prop9); selected program has neither property8 nor9, so both remainfalse. Selected context41false takes stop/reapply2FDBE98(combine914211,rule3) on named-value notification.914211 has rule3/immediateExecute1/immediateStop1. In-place map recomputation exists for alternate context41true but is not the selected omitted-default branch.',
            teardown='Context virtual88 unregisters the source callback. This does not itself prove existing Buff138 is erased or restored immediately; refresh/replacement/map rebuild lifecycle must be admitted separately.'),
        fixtureContract=dict(actual=['Whole36AF880 callback orchestration and map write','Whole367B874 parameter-index binding','Whole39B2758 type2 operation and current-value validation','Whole2B04A30 update+2B04520 lookup and36ADBAC reader','Whole367BE74 selected refresh path and2FDBE98 rule/source-row gates'],endpoints=['Source actor handle and registered delegate self-binding are prepared; an8-byte adapter tail-enters unchanged original367B874.','Named map lookup resolves supplied1421num1 object; its computed B4 and enabled flags are explicit inputs, not inferred formula execution.','Map keys are preallocated/sorted; updates execute original methods, allocation/insertion branch excluded.','Refresh stop/reapply endpoint records request; selected full helper behavior retained by independent soul-level-refresh proof.','Selected context42=false skips optional after-refresh publication; empty variable-owner handle is supplied but unread on that branch.']),
        limits=['No formula-X input or current named value producer claimed here.','Event template serialization/registered fields and actual event factory invocation are parent-owned source scope; raw native configure/constructor chain retained here.','Framework delegate installation/storage and actual accepted Action/context ownership remain explicit fixtures; no live event collection.','No Game edits or native capture.'])
    out=ROOT/'public/reference/native-equipment/fortitude-adg-writer.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),writerFixtures=len(fixtures),refreshFixtures=len(refresh))))
