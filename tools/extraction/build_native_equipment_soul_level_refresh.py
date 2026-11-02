#!/usr/bin/env python3
"""Hero soul-level commit→selected active-buff stop/reapply, original ARM64."""
from pathlib import Path
import hashlib, json, struct
from unicorn.arm64_const import *

ROOT = Path(__file__).resolve().parents[2]
sha = lambda b: hashlib.sha256(b).hexdigest()
seed = ROOT/'tools/extraction/build_native_critical_hit.py'
ns = {'__file__':str(seed)}
exec(compile(seed.read_text().split("if __name__=='__main__':")[0],str(seed),'exec'),ns)
VM,data,dis,rel,manifest = [ns[k] for k in ['VM','data','dis','rel','manifest']]
prior_path = ROOT/'public/reference/native-equipment/flat-pierce.json'
prior = json.loads(prior_path.read_bytes())
rows = {r['combineId']:bytes.fromhex(r['rowBytesHex']) for r in prior['selectedRows']}
assert set(rows) == {914245,9142451}
assert all((r[0x3a8],r[0x3b1],r[0x3b2]) == (1,1,1) for r in rows.values())
ref = ns['REF'];layout_path = ref/'recovered/boot-effect-layout.json'
layout = json.loads(layout_path.read_bytes())['layouts'][0]['fields']
offset_path = ref/'android-runtime/boot-skillcombine-field-offsets.bin'
offset_bytes = offset_path.read_bytes();offset_receipt = json.loads(offset_path.with_suffix('.bin.json').read_bytes())
assert sha(offset_bytes) == offset_receipt['sha256']
registered_offsets = struct.unpack('<101i',offset_bytes)
fields = []
for name,offset in [('bDynamicUpdateRule',0x3a8),('bAgeImmeExcute',0x3b1),('bAgeImmeStop',0x3b2)]:
    index,field = next((i,f) for i,f in enumerate(layout) if f['name'] == name)
    assert field['offset'] == offset and registered_offsets[index+3] == offset+8
    fields.append(dict(name=name,rawOffset=offset,registeredOffset=registered_offsets[index+3],metadataFieldIndex=field['metadataFieldIndex']))
links = {0x4ae6e28:0x2f72324,0x4ae6da8:0x2f7155c,0x4aec370:0x2fdbe4c,
         0x4aec380:0x2fdbe98,0x4aec390:0x2fdbfe4,0x4bdadb0:0x40d46cc,
         0x4b37608:0x36a720c}
assert all(rel[a] == b for a,b in links.items())
regions = [('Whole soul-level outer wrapper',0x2fcd428,0x348),('Whole level commit',0x2f72324,0x2a8),
           ('Actual changed-level buff notification',0x2f7155c,0x58),('Buff refresh rule wrapper',0x2fdbe4c,0x4c),
           ('Active-buff refresh rule filter',0x2fdbe98,0x14c),('Stop/reapply same combine and overlay',0x2fdbfe4,0x1c8),
           ('Growth permission getter',0x36a720c,8),('Encoded integer decoder',0x40d46cc,12)]

def fixture(old_level,new_level,growth=True,stop_flag=1):
    v = VM()
    for _,a,n in regions:v.code(a,n)
    for a,b in links.items():v.slot(a,b)
    value,actor,level,component,holder,entries,zero_prop,actor_handle,root,root1,root2,settings = range(0x200000,0x20c000,0x1000)
    def encode(n):return (((n&0xffffffff)>>19)|((n&0xffffffff)<<13))&0xffffffff
    def decode(address):
        n=v.read(address)&0xffffffff;n=((n>>13)|(n<<19))&0xffffffff
        return n-2**32 if n>>31 else n
    def handle(address,obj,generation=7):
        v.q(address,obj);v.w(address+8,generation);v.w(obj+0xc,generation);v.w(obj+8,100)
    handle(actor_handle,actor);v.q(value+0x10,actor)
    handle(value+0x78,level,11);handle(level+0x10,actor)
    v.w(level+0x28,encode(old_level));v.w(level+0x2c,encode(15));v.w(level+0x34,encode(100))
    handle(actor+0x200,component,13)
    for ident in range(52):v.q(value+0x120+ident*48,zero_prop)
    vector = 0x20c000;v.q(component+0x28,vector);v.w(component+0x44,12)
    handle(vector+0x108,holder,17);v.q(holder+0x10,entries);v.w(holder+0x2c,2)
    v.q(0x49afff0,root);v.q(root,root1);v.q(root1,root2)
    v.q(root2+0x400,settings);v.u.mem_write(settings+0xe7,bytes([int(growth)]))
    v.q(root2+0x3e8,0x20d000);v.q(0x49affe0,0x20e000)
    for slot in [0x4a4e9c0,0x4a4ea10,0x4a4eae8]:v.stub(slot,lambda m:None)
    v.stub(0x4a4e9e8,lambda m:m.reg(UC_ARM64_REG_W0,0))
    v.stub(0x4aeb690,lambda m:m.reg(UC_ARM64_REG_W0,1000))
    v.stub(0x4aeb6c0,lambda m:m.reg(UC_ARM64_REG_W0,2000 if decode(level+0x28)==old_level else 2400))
    for slot in [0x4aeb800,0x4aeb860,0x4ac4b48]:v.stub(slot,lambda m:m.reg(UC_ARM64_REG_W0,0))
    pool_requests=[]
    v.stub(0x4aeb6a0,lambda m:pool_requests.append(m.u.reg_read(UC_ARM64_REG_W1)))
    v.stub(0x4ae6dd8,lambda m:m.w(level+0x34,encode(100)))
    for slot in [0x4ae6e58,0x4b5cbd0,0x4aeba70]:v.stub(slot,lambda m:None)
    events=[]
    for i,(ident,row) in enumerate(rows.items()):
        buff,vt,config = 0x210000+i*0x3000,0x211000+i*0x3000,0x212000+i*0x3000
        v.q(buff,vt);handle(entries+i*24,buff,20+i)
        v.q(buff,vt);v.q(buff+0xb0,config);v.u.mem_write(config,row)
        v.u.mem_write(config+0x3b2,bytes([stop_flag]));v.w(buff+0x10,ident);v.w(buff+0x70,1)
        v.q(buff+0x48,0x216000)
        for offset in [0x80,0x88]:
            address=0x100800+i*0x100+offset
            v.ensure(address,4);v.u.mem_write(address,bytes.fromhex('c0035fd6'))
            v.stubs[address]=(f'actorhandle-{ident}',lambda m:m.reg(UC_ARM64_REG_X0,actor_handle));v.q(vt+offset,address)
        address=0x100800+i*0x100+0x78;v.ensure(address,4);v.u.mem_write(address,bytes.fromhex('c0035fd6'))
        v.stubs[address]=(f'stop-{ident}',lambda m,ident=ident:events.append(dict(event='stop',combineId=ident,level=decode(level+0x28))))
        v.q(vt+0x78,address)
    def clone_alloc(m):
        handle(m.u.reg_read(UC_ARM64_REG_X8),0x217000,31)
    v.stub(0x4b6c718,clone_alloc)
    v.stub(0x4ae89c8,lambda m:None)
    def reapply(m):
        events.append(dict(event='reapply',combineId=m.u.reg_read(UC_ARM64_REG_W3),level=decode(level+0x28),overlay=m.u.reg_read(UC_ARM64_REG_W7)))
        m.u.mem_write(m.u.reg_read(UC_ARM64_REG_X4),bytes(24))
    v.stub(0x4aec310,reapply)
    v.ensure(0x2f8fa18,4);v.u.mem_write(0x2f8fa18,bytes.fromhex('c0035fd6'))
    v.stubs[0x2f8fa18]=('reference cleanup',lambda m:None)
    v.reg(UC_ARM64_REG_X0,value);v.reg(UC_ARM64_REG_W1,new_level)
    v.start(0x2fcd428)
    assert v.u.reg_read(UC_ARM64_REG_PC)==0x100000
    expected_level=min(new_level,15) if growth else old_level
    assert decode(level+0x28)==expected_level
    refresh = growth and old_level!=expected_level and not(old_level<2 and expected_level==1) and stop_flag==1
    assert [e['event']for e in events]==(['stop','reapply','stop','reapply'] if refresh else []),(old_level,new_level,growth,events)
    if refresh:assert all(e['level']==expected_level for e in events)
    return dict(input=dict(oldSoulLevel=old_level,requestedSoulLevel=new_level,growthAllowed=growth,rowImmediateStop=stop_flag),committedSoulLevel=decode(level+0x28),events=events,hpSetterRequests=pool_requests)

fixtures=[fixture(*args)for args in [(1,2),(2,3),(3,3),(15,16),(3,2),(1,2,False),(1,2,True,0)]]
xp_path=ROOT/'public/reference/native-entities/hero-xp-progression.json'
proof=dict(schemaVersion=1,authority='Original entire soul-level outer setter and commit, original active-buff refresh filter and stop/reapply helper on prepared source rows. No target calls.',
    nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),
    dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in [prior_path,xp_path]],
    registeredRowFields=dict(layoutSha256=sha(layout_path.read_bytes()),offsetReceipt=offset_receipt,fields=fields),
    sourceRows=[dict(combineId=ident,dynamicUpdateRule=row[0x3a8],ageImmediateExecute=row[0x3b1],ageImmediateStop=row[0x3b2])for ident,row in rows.items()],
    originalRelativeRelocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],fixtures=fixtures,
    code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in regions],
    contract=dict(route='2FCD428 valid level handle and growthE7→2F72324 commits encoded soullevel28, refreshes threshold, then2F7155C→2FDBE4C→2FDBE98 with rule1.',
        guards='Same committed level skips buff refresh; old<2/new1 also skips. Requested level is upper-capped before commit. Growth-disabled setter returns before commit.',
        rows='Both914245 and9142451 have dynamicUpdateRule1, immediateExecute1 and immediateStop1, matching the selected native active-buff refresh filter.',
        order='2FDBFE4 clones execution, invokes old context virtual78 stop, then reissues same combine with old overlay count through target wrapper4AEC310. Both occur after soullevel28 commit.',
        growth='Existing flat-pierce.json separately executes function25 current-level enter and cached114 removal. Combining that admitted immediate stop/enter lifecycle with this refresh request supplies current-level contributions after accepted replacement.',
        unrelated='This route is hero soullevel28. It does not use unrelated CLevelContext phase flags D72/D73.'),
    fixtureContract=dict(actual=['Whole2FCD428 and2F72324','Original changed-level notification, rule filter and stop/reapply helper'],
        endpoints=['HP/MP scalar getters and HP setter supplied explicitly; no pool parity claim.','Threshold refresh supplies unchanged prepared threshold.','Other level notifications/property observers inert.','Prepared active-buff container and valid self-owned source/recipient handles.','Execution clone allocation/copy and reference cleanup endpoints; stop/reapply events recorded without accepted replacement handle.']),
    limits=['Final Action stop/removal and replacement acceptance are independently admitted lifecycle stages; request is not observed native gameplay.',
            'Other optional observers/property callbacks, linked actors and level-change flags remain outside prepared fixture.',
            'Duplicate item group arbitration and buff replacement of group0 effects retain their own source admission.','No Game edits, new native capture or target invocation.'])
path=ROOT/'public/reference/native-equipment/soul-level-refresh.json';path.write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(dict(proof=str(path),fixtures=len(fixtures))))
