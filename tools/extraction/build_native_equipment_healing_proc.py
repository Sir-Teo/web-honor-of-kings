#!/usr/bin/env python3
"""Original function33 request selection; final buff admission remains separate."""
from pathlib import Path
import hashlib, json, struct
from unicorn.arm64_const import *

ROOT = Path(__file__).resolve().parents[2]
sha = lambda b: hashlib.sha256(b).hexdigest()
seed = ROOT/'tools/extraction/build_native_critical_hit.py'
ns = {'__file__':str(seed)}
exec(compile(seed.read_text().split("if __name__=='__main__':")[0],str(seed),'exec'),ns)
VM, data, dis, rel, manifest = [ns[k] for k in ['VM','data','dis','rel','manifest']]
prior_path = ROOT/'public/reference/native-equipment/healing-reduction.json'
prior = json.loads(prior_path.read_bytes())
rows = {r['id']:r for r in prior['table79']['rows']}
links = {0x4add578:0x2e96ef4,0x4add5b8:0x2e97a20,0x4add5a8:0x2e979d8,0x4acb140:0x2cb8f44,0x4aec2f0:0x2fdb62c,
         0x4a4a940:0x22cada0,0x4a49510:0x22b48a4}
assert all(rel[a] == b for a,b in links.items())

def fixture(root_id,selector,category=0,damage=66,source_bucket=True,target_bucket=False,holder_mode=0,target_type=0):
    v = VM()
    v.code(0x2e97a20,0xd44);v.code(0x2e979d8,0x48);v.code(0x2cb8f44,8);v.code(0x22cada0,0xa8);v.code(0x22b48a4,0x284)
    v.slot(0x4add5a8,0x2e979d8);v.slot(0x4acb140,0x2cb8f44)
    v.slot(0x4a4a940,0x22cada0)
    v.slot(0x4a49510,0x22b48a4)
    control,target_handle,payload,source,target,component,bucket,entries,unit,context,execution,new_context,metadata,metadata_vt,function_row = range(0x200000,0x20f000,0x1000)
    def handle(address,obj,generation=7):
        v.q(address,obj);v.w(address+8,generation);v.w(obj+0xc,generation);v.w(obj+8,100)
    handle(target_handle,target);handle(payload+0x40,source)
    v.q(source+0x200,component)
    source_holder,target_holder,target_component = 0x21a000,0x21b000,0x21c000
    v.q(component+0x88,source_holder);v.q(target+0x200,target_component)
    v.q(target_component+0x88,target_holder);v.w(target+0x58,target_type)
    # Optional component18 and keyed payload contexts absent.
    v.q(0x49b10d0,0x210000)
    v.q(0x210000,0x219000)
    v.q(bucket+0x10,entries);v.w(bucket+0x2c,1);handle(entries,unit)
    handle(unit+0x58,context);v.w(unit+0x50,0)
    v.q(context+0xb0,function_row);v.u.mem_write(function_row+0xb8,struct.pack('<H',33))
    v.q(context+0x48,execution)
    v.w(payload+0x178,selector)
    v.q(0x49afff0,0x211000);v.q(0x211000,0x212000);v.q(0x212000,0x213000)
    v.q(0x2133a0,0x214000);v.w(0x214080,1234)
    for cell,address in [(0x49b0d40,0x215000),(0x49b0d48,0x216000),(0x49b0d70,0x217000)]:v.q(cell,address)
    v.stub(0x4a4e9c0,lambda m:None)
    v.stub(0x4a4e9c8,lambda m:None)
    holder_lookups = []
    def lookup(m):
        assert m.u.reg_read(UC_ARM64_REG_W1) == 33
        holder = m.u.reg_read(UC_ARM64_REG_X0)
        assert holder == (target_holder if holder_mode&1 else source_holder)
        holder_lookups.append('target' if holder == target_holder else 'source')
        exists = target_bucket if holder == target_holder else source_bucket
        output = m.u.reg_read(UC_ARM64_REG_X2)
        if exists:handle(output,bucket)
        else:m.u.mem_write(output,bytes(24))
    v.stub(0x4a93330,lookup)
    v.stub(0x4a93228,lambda m:None)
    params = rows[root_id]['functions'][0]['parameters']
    def parameter(m):
        assert m.u.reg_read(UC_ARM64_REG_W1) == 0
        index = m.u.reg_read(UC_ARM64_REG_W2)
        m.reg(UC_ARM64_REG_W0,params[index])
    v.stub(0x4b37f48,parameter)
    # These type/metadata helpers prepare opaque values that do not control the
    # selected row's predicate. Keep them explicit instead of faking a proc.
    def direct_stub(address,fn=lambda m:None):
        v.ensure(address,4);v.u.mem_write(address,bytes.fromhex('c0035fd6'))
        v.stubs[address]=(hex(address),fn)
    for address in [0x2b03380,0x2d2d5f8,0x2c5b948,0x2cb870c,0x3ab1c5c,0x3ab2fe8,0x3ab178c]:direct_stub(address)
    def allocate(m):
        handle(m.u.reg_read(UC_ARM64_REG_X8),new_context,9)
        v.q(new_context+0x1b0,metadata);v.q(metadata,metadata_vt)
    v.stub(0x4b6c710,allocate)
    v.stub(0x4ae8a30,lambda m:None)
    v.stub(0x4b6c2e8,lambda m:handle(m.u.reg_read(UC_ARM64_REG_X8),metadata,10))
    v.stub(0x4b855d8,lambda m:None)
    direct_stub(0x100800);v.q(metadata_vt+0x68,0x100800)
    v.q(0x217000,0x218000) # Metadata key object, opaque to the supplied setter.
    requests = []
    def dispatch(m):
        recipient_ptr = m.u.reg_read(UC_ARM64_REG_X1)
        recipient = struct.unpack('<Q',m.u.mem_read(recipient_ptr,8))[0]
        requests.append(dict(childCombineId=m.u.reg_read(UC_ARM64_REG_W3),sourceComponent=hex(m.u.reg_read(UC_ARM64_REG_X0)),recipient=hex(recipient),flagW5=m.u.reg_read(UC_ARM64_REG_W5)))
        m.u.mem_write(m.u.reg_read(UC_ARM64_REG_X4),bytes(24));m.reg(UC_ARM64_REG_W0,0)
    v.stub(0x4aec2f0,dispatch)
    for reg,value in [(UC_ARM64_REG_X0,control),(UC_ARM64_REG_X1,target_handle),(UC_ARM64_REG_X2,payload),
                      (UC_ARM64_REG_W3,1),(UC_ARM64_REG_W4,damage),(UC_ARM64_REG_X5,0),
                      (UC_ARM64_REG_W6,holder_mode),(UC_ARM64_REG_W7,category)]:v.reg(reg,value)
    returned = v.start(0x2e97a20)
    admitted = (target_bucket if holder_mode&1 else source_bucket) and category == 0 and bool(params[1] & (1 << (selector&31)))
    assert len(requests) == int(admitted),(root_id,selector,category,requests)
    if requests:
        assert requests == [dict(childCombineId=params[0],sourceComponent=hex(component),recipient=hex(target),flagW5=1)]
    assert returned == damage
    return dict(input=dict(rootCombineId=root_id,hurt178=selector,triggerCategory=category,damageArgument=damage,
                          sourceOwnsRoot=source_bucket,targetOwnsRoot=target_bucket,holderModeW6=holder_mode,targetActorType58=target_type),
                holderLookups=holder_lookups,requests=requests,returnedDamage=returned)

fixtures = [fixture(root,selector) for root in [911300,911302] for selector in [0,1,2,3,4,5,31,32]]
fixtures += [fixture(root,0,category) for root in [911300,911302] for category in [1,2,3]]
fixtures += [fixture(root,selector,source_bucket=s,target_bucket=t) for root,selector in [(911300,0),(911302,1)] for s,t in [(False,False),(False,True),(True,False),(True,True)]]
fixtures += [fixture(911300,0,source_bucket=s,target_bucket=t,holder_mode=1) for s,t in [(False,True),(True,False)]]
fixtures += [fixture(root,selector,damage=0) for root,selector in [(911300,0),(911302,1)]]
fixtures += [fixture(root,selector,target_type=2) for root,selector in [(911300,0),(911302,1)]]
regions = [('Whole selected event33 consumer',0x2e97a20,0xd44),('Function33 record index resolver',0x2e979d8,0x48),
           ('Generic unit context handle accessor',0x2cb8f44,8),('Category1 helper excludes selected roots',0x22b4264,0x1c8),
           ('Category2 helper excludes selected roots',0x22b3b00,0x9c),('Zero target-mask original branch',0x22cada0,0xa8),
           ('Zero optional state policy original branch',0x22b48a4,0x284),
           ('Ordinary caller selects source holder and category0',0x2e96fb0,0x28)]
proof = dict(schemaVersion=1,authority='Original whole ARM64 function33 consumer with row-backed parameter endpoints and recorded child request; no target calls.',
    nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),
    dependencies=[dict(path=str(prior_path.relative_to(ROOT)),sha256=sha(prior_path.read_bytes()))],
    originalRelativeRelocations=[dict(slotRva=hex(a),targetRva=hex(b)) for a,b in links.items()],fixtures=fixtures,
    code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n)) for name,a,n in regions],
    contract=dict(entry='4ADD5B8=2E97A20; inputx1 is recipient handle, x2 HurtData; selected ordinary call requiresw7=0,w6=0,stackbyte0false.',
        source='Valid Hurt40 generation handle supplies source actor; sourceActor200 supplies request component.',
        observer='Selected caller2E96EF4 setsw6=0 at2E96FC8. Consumer2E97B0C then selects Hurt40 sourceActor200+88 holder at2E97B50..68. Source-owned roots can request children; recipient-only roots cannot. Explicit counterfactualw6=1 uses recipient holder instead.',
        packetMask='Hurt178 is loaded at2E97AD4.1<<Hurt178 is native32-bit shift (count masked31). Root911300 Param1=1 acceptsselector0;911302 Param1=30 acceptsselectors1..4, under supplied ordinary selectors0..4.',
        category='Param2=0 must equal callerw7 at2E97F94..9C. Category1/2/3 routes exclude these unchanged rows.',
        recipient='Param12=0 chooses original inputx1 handle at2E984E4..98560; positiveParam12 would redirect to Hurt40 and is excluded.',
        request='ChildID=Param0. SourceActor200→4AEC2F0 receives recipient handle, prepared inherited context, childID andw5=1. Fixture records this request without claiming buff acceptance.',
        modifiers='Exact selected remaining parameters are0. No rate/cooldown/target mask/keyed term alters this path; final returned damage argument stays unchanged.',
        zeroAndOrgan='Within2E97A20, supplied damage0 still permits request and targetActorType58=2 is not excluded by selected zero target masks. This does not establish outercaller execution at0 or final organ buff acceptance; downstream buff immunity remains separate.'),
    fixtureContract=dict(actual=['Complete2E97A20 normal execution through selected predicate and child request','Actual2E979D8 record lookup and2CB8F44 context handle accessor','Original zero-target-mask and zero-optional-state-policy helper branches'],
        externalEndpoints=['Prepared valid key33 bucket supplied by holder lookup.','Parameter reader returns exact previously authenticated root row.','Optional contexts absent; inert log, metadata variant construction/copy, cleanup and inherited-context preparation.','Prepared child context allocation and request endpoint records arguments, returns no accepted child handle.'],
        unproven=['Actual holder installation and current actor state.','Enclosing damagecaller execution/guards and Hurt178 producer/meaning.','Final buff admission, replacement/overlap/expiry and child64 execution after request.']),
    limits=['This proof does not label selectors as basic or skill until Hurt178 producer is independently joined.','No live item proc observed; no target call, new native capture or runtime change.','Earlier partial proof remains historical; its unresolved generic-trigger statement is refined only for this bounded consumer request path.'])
path = ROOT/'public/reference/native-equipment/healing-proc.json'
path.write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(dict(proof=str(path),fixtures=len(fixtures),requests=sum(len(f['requests'])for f in fixtures))))
