#!/usr/bin/env python3
"""Eternity101 original entry, cached conversion and ordinary final getter."""
from pathlib import Path
import hashlib,json,struct
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
seed=ROOT/'tools/extraction/build_native_critical_hit.py';env={'__file__':str(seed)}
exec(compile(seed.read_text().split("if __name__=='__main__':")[0],str(seed),'exec'),env)
VM,data,dis,rel,manifest,REF=[env[k]for k in ['VM','data','dis','rel','manifest','REF']]
sha=lambda b:hashlib.sha256(b).hexdigest();s32=lambda n:(n+2**31)%2**32-2**31
program_path=ROOT/'public/reference/native-equipment/eternity-program.json';program=json.loads(program_path.read_bytes());selected=next(r for r in program['selectedRows']if r['combineId']==911332)
row=bytes.fromhex(selected['rowBytesHex']);parameters=selected['parameters'];assert sha(row)==selected['rowSha256'] and parameters==[0,6,12,5000,3000]+[0]*14
capture_path=REF/'recovered/current-tutorial/lian-po-amount-methods-1028-b/schemas.json';capture=json.loads(capture_path.read_bytes());assert capture['stableUsedBytes']
method=next(m for c in capture['classes']if c['className']=='SGSkill::SkillFuncPropertyDelegator'for m in c['methods']if m['functionType']==101)
assert method['methodIndex']==35 and method['callbackRva']=='0x4314594'
receipts=[]
for name in ['SkillFuncPropertyDelegator-method-35','SkillFuncPropertyDelegator-attribute-35']:
    paired=[]
    for label in [name,'end-'+name]:
        c=next(c for c in capture['captures']if c['name']==label);raw=Path(c['receipt']['output']).read_bytes();assert sha(raw)==c['receipt']['sha256'];paired.append(raw);receipts.append(dict(name=label,receipt=c['receipt'],bytesHex=raw.hex()))
    assert paired[0]==paired[1]
    if 'method'in name:assert struct.unpack_from('<Q',paired[0],104)[0]-0x72faec6000==0x4314594
    else:assert struct.unpack_from('<I',paired[0],12)[0]==101
links={0x4bee4a8:0x431408c,0x4ac4bc8:0x2c2ed5c,0x4ac4920:0x2c2ad74,0x4ac4950:0x2c2af4c,0x4ac4930:0x2c2ae94,0x4ac4940:0x2c2aec8,0x4ac48d8:0x2c2a808,0x4ac4be8:0x2c2f3cc,0x4ac4b58:0x2c2e440,0x4ac4cc8:0x2c300fc,0x4bdadb0:0x40d46cc,0x4aac340:0x2a2c6d8,0x4aac2e8:0x2a2b760,0x4aeba80:0x2fce6a4}
assert all(rel[a]==b for a,b in links.items())
regions=[('Whole registered101 entry',0x431408c,0x514),('Whole property converter modifier',0x2c2ed5c,0x320),('Whole existing converter node modifier',0x2c2ad74,0x120),('Whole current source-value update',0x2c2ae94,0x34),('Whole signed cached conversion calculator',0x2c2af4c,0xdc),('Whole cached contribution sum',0x2c2aec8,0x84),('Existing node lookup',0x2c2a808,0x7c),('Converter validity',0x2c2f3cc,0x24),('Outer total getter',0x2c2e208,0x238),('Baseline total and conversion ordering',0x2c2e440,0x1fc),('Clamp',0x2c300fc,0x94),('Encoded decoder',0x40d46cc,12),('Transform-map miss',0x2a2c6d8,0xfc),('Transform-map lookup',0x2a2b760,0x74),('Related-property selector',0x2fce6a4,0x18)]
def truncate(a,b):return (-1 if(a<0)!=(b<0)else 1)*(abs(a)//abs(b))
def fixture(rate,flat=2000,base=8500,updated_rate=None,extra=0,ratio=10000):
    v=VM()
    for _,a,n in regions:v.code(a,n)
    for a,b in links.items():v.slot(a,b)
    context,actor,value,target,source,converter,node,source_converter,transform,transform_array,vt=range(0x200000,0x20b000,0x1000)
    def encoded(address,n):v.w(address,((n&0xffffffff)>>19)|((n<<13)&0xffffffff))
    def handle(address,obj,gen):v.q(address,obj);v.w(address+8,gen);v.w(obj+0xc,gen);v.w(obj+8,100)
    handle(context,actor,7);handle(actor+0x188,value,9);v.q(value+0x10,actor);v.w(value+0x18,7)
    v.q(value+0x108+12*48,target);v.q(value+0x108+6*48,source);v.q(value,vt)
    v.w(target+0x84,12);handle(target+0xa0,value,9);handle(target+0x10,converter,11)
    v.w(source+0x84,6);handle(source+0xa0,value,9);handle(source+0x10,source_converter,13)
    for off,n in {0x48:base,0x58:flat,0x54:extra,0x60:ratio,0x6c:15000}.items():encoded(target+off,n)
    v.q(target+0xd0,transform);v.q(transform,transform_array)
    v.q(converter+0x10,node);v.w(converter+0x2c,1);v.w(node,6);v.w(node+0x14,rate);v.w(node+0x18,rate)
    # External snapshots, graph bookkeeping and delegate storage are explicit
    # neutral endpoints. The modifier, converter arithmetic and getter execute.
    params=[];events=[];state={'registered':False,'linked':False}
    def param(m):
        i=m.u.reg_read(UC_ARM64_REG_W1);params.append(dict(index=i,mode=m.u.reg_read(UC_ARM64_REG_W2)));m.reg(UC_ARM64_REG_W0,parameters[i]&0xffffffff)
    v.stub(0x4addec8,param)
    for slot in [0x4a4ea60,0x4a4e9e8]:v.stub(slot,lambda m:m.reg(UC_ARM64_REG_W0,0))
    def snapshot(m):m.u.mem_write(m.u.reg_read(UC_ARM64_REG_X8),bytes(32))
    v.stub(0x4aeb7b0,lambda m:m.u.mem_write(m.u.reg_read(UC_ARM64_REG_X8),bytes(16)))
    v.stub(0x4aeb7d0,snapshot)
    def graph(m):
        add=bool(m.u.reg_read(UC_ARM64_REG_W1)&1);assert(m.u.reg_read(UC_ARM64_REG_W2),m.u.reg_read(UC_ARM64_REG_W3))==(6,12)
        state['linked']=add;events.append(dict(operation='graphAdd'if add else'graphRemove',sourceProperty=6,targetProperty=12));m.reg(UC_ARM64_REG_W0,int(add))
    v.stub(0x4aebaa0,graph)
    notify=0x100800;v.ensure(notify,4);v.u.mem_write(notify,bytes.fromhex('c0035fd6'));v.q(vt+0xf8,notify)
    v.stubs[notify]=('current-property conversion graph notification',lambda m:events.append(dict(operation='refreshRequested',sourceProperty=m.u.reg_read(UC_ARM64_REG_W1))))
    v.q(0x49f0cb0,0x2fcd770);v.q(0x49f0cb8,0)
    v.stub(0x4bee908,lambda m:m.reg(UC_ARM64_REG_W0,0 if state['registered']else 0xffffffff))
    def add_callback(m):state['registered']=True;events.append(dict(operation='sourceCallbackAdd'))
    def remove_callback(m):state['registered']=False;events.append(dict(operation='sourceCallbackRemove'))
    v.stub(0x4bee868,add_callback);v.stub(0x4bee7b8,remove_callback)
    root,root1,root2,bus,token=range(0x20b000,0x210000,0x1000)
    v.q(0x49afff0,root);v.q(root,root1);v.q(root1,root2);v.q(root2+0x3e8,bus);v.q(0x49b0050,token);v.q(token,0)
    v.stub(0x4b5b8b0,lambda m:None)
    def getter():
        v.reg(UC_ARM64_REG_X0,target);v.reg(UC_ARM64_REG_W1,1);v.reg(UC_ARM64_REG_W2,0)
        result=v.start(0x2c2e208);assert v.u.reg_read(UC_ARM64_REG_PC)==0x100000
        return result
    steps=[]
    def step(label):
        result=getter();contribution=v.read(node+0x10)
        expected_cached=truncate(s32(v.read(node+0x14)*v.read(node+4)),10000)
        cap=v.read(node+8)
        if cap>=1:expected_cached=min(expected_cached,cap)
        assert contribution==expected_cached
        effective=s32(s32(base+truncate(s32(extra*ratio),10000))+flat)
        expected=max(0,min(15000,s32(effective+contribution)))
        assert result==expected,(rate,flat,base,label,result,expected,contribution)
        steps.append(dict(stage=label,sourceCurrent14=v.read(node+0x14),coefficient=v.read(node+4),upper=v.read(node+8),cachedContribution=contribution,targetProperty12=result))
    v.w(context+0x110,0);v.reg(UC_ARM64_REG_X0,context);assert v.start(0x4314594)==1
    assert [v.read(context+o)for o in [0x114,0x118,0x11c,0x120,0x124]]==[5000,3000,0,0,0]
    assert v.read(node+4)==5000 and v.read(node+8)==3000 and state['registered']
    step('enter')
    if updated_rate is not None:
        for r,n in[(UC_ARM64_REG_X0,converter),(UC_ARM64_REG_W1,0),(UC_ARM64_REG_W2,updated_rate),(UC_ARM64_REG_W3,updated_rate),(UC_ARM64_REG_W4,updated_rate),(UC_ARM64_REG_W5,updated_rate)]:v.reg(r,n)
        v.start(0x2c2ae94);step('original-source-update')
    v.w(context+0x110,1);v.reg(UC_ARM64_REG_X0,context);assert v.start(0x4314594)==1;step('phase1-noop')
    v.w(context+0x110,2);v.reg(UC_ARM64_REG_X0,context);assert v.start(0x4314594)==1
    assert v.read(node+4)==v.read(node+8)==0 and not state['registered'];step('leave')
    return dict(input=dict(preparedProperty6=rate,sourceUpdate=updated_rate,targetBase48=base,targetFlat58=flat,targetExtra54=extra,targetRatio60=ratio,targetUpper6c=15000),steps=steps,parameterReads=params,events=events)

if __name__=='__main__':
    fixtures=[fixture(rate)for rate in [0,1,3,2000,4000,5999,6000,8000,12000,429497,-1,-3,-6000]]
    fixtures += [fixture(2000,updated_rate=8000),fixture(8000,updated_rate=2000),fixture(6000,flat=5000),fixture(6000,flat=-12000),fixture(2000,flat=2147483647),fixture(2000,extra=2000,ratio=5000)]
    critical_path=ROOT/'public/reference/native-combat/critical-stats.json'
    source_regions=[('Source change callback entry',0x2fcd770,12),('Source change notification wrapper',0x2fce5bc,0xe8),('Source-to-target graph refresh',0x2fce6bc,0x454),('Source ordinary total minus conversion',0x2fced6c,0x118)]
    proof=dict(schemaVersion=1,authority='Original entire101 handler enter/leave and converter mutation, original signed cached arithmetic/source-update worker, whole ordinary target getter; explicit graph/delegate/framework endpoints. No target calls.',nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in[program_path,critical_path]],source=dict(itemId=1133,combineId=911332,parameters=parameters,rowSha256=sha(row),functionType=101,sourceProperty=6,targetProperty=12,coefficient=5000,conversionUpper=3000),registration=dict(method=method,manifestSha256=sha(capture_path.read_bytes()),pairedCaptures=receipts),fixtures=fixtures,relocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in regions+source_regions],
        contract=dict(entry='PropertyDelegator method35→4314594→431408C validates different property IDs1..51 and owningactor/value handles. Phase0 reads parameters1..8, adds coefficients/cap into targetProperty12 converter keyed bysource6, caches coefficients114..124, adds6→12 graph and requests source-change callback registration. Phase1 isnoop; phase2 subtracts cached coefficients/cap and removes graph/callback when no remaining link.',
            calculation='Selected contribution=min(3000,trunc(wrap32(currentProperty6*5000)/10000)). Upper cap only when configuredupper>=1. Optional lower-to-zero flag comes fromParam6>0; selectedParam6=0 allows signed negative intermediate. Multiplication wraps32 before signed truncation; overflow controls are diagnostic, not normal catalog stat claims.',
            source='Source6 is ordinary current Property6 excluding its own converted contributions; extra critical rate Property45 is a separate probability input and is not implicitly included.2FCD770→2FCE5BC→ValueComponent virtualF8 iterates6→12 links and refreshes cached source fields through2C2F0F8/2C2AE94. Current-value getter sampling and framework notification delivery are retained source joins, not jointly executed by this fixture.',
            target='2C2E440 adds cached converter sum via2C2AEC8 alongside postFlat5C after base48/extra54/flat58 percentage64, then applies finalratio68 and clamp. Neutral selectedtarget is clamp0..15000(wrap32(base8500+flat58_2000+converted)).57flat58 is independently proved;101 does not writeflat58.',
            dynamic='Fixtures execute original source-update worker with supplied current source values and demonstrate2000→8000 changes conversion1000→3000 and back. Runtime cache invalidation must occur on actual raw-stat writes/entry/leave, not merely on damage calculation. Existing projectile snapshot timing is a separate caller policy.',
            lifetime='Non-immediate source execute/stop flags remain in eternity-program.json. Handler lifecycle entry/leave must be actually delivered; ownership/unique group arbitration and removal of legacy911331 are not inferred here.'),
        fixtureContract=dict(actual=['Whole101 handler and converter modifier on existing source-key node','Whole coefficient aggregation/cap/math and source-value update','Whole ordinary baseline/outer/clamp getter with native cached converter sum'],endpoints=['Parameter getter returns exact selected raw row values; growth/optional terms arezero.','Converter node preallocated; sorted lookup original, allocation/insertion branch excluded.','Prepared property/value owner and node source current fields; no live actor sampled.','Graph add/remove, delegate storage, old HP/resource snapshots, source refresh delivery and publishers are explicit recorders.','Getter neutral callback/override/transform/parent/map-miss inputs; target owner/property views prepared, no universal initializer aliasing claim.']),
        limits=['No whole equipment activation/AGE queue/automatic graph notification delivery or current native actor values.','Overflow/negative prepared source controls establish instruction behavior; ordinary critical getter nonnegative policy still applies.','Whole native pending projectile/source snapshot ordering and exceptional source/target conversion cycles remain separate.','No Game/runtime changes or new native collection.'])
    out=ROOT/'public/reference/native-equipment/eternity-conversion.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
