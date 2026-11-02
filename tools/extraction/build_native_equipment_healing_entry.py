#!/usr/bin/env python3
"""Bounded original pre-shield caller window and extra-effect suppression flag."""
from pathlib import Path
import ast, hashlib, json, struct
from unicorn.arm64_const import *

ROOT = Path(__file__).resolve().parents[2]
sha = lambda b: hashlib.sha256(b).hexdigest()
seed = ROOT/'tools/extraction/build_native_equipment_healing_proc.py'
ns = {'__file__':str(seed)}
exec(compile(seed.read_text().split('\nfixtures =')[0],str(seed),'exec'),ns)
VM,data,dis,rel,manifest = [ns[k] for k in ['VM','data','dis','rel','manifest']]
source = seed.read_text();tree = ast.parse(source)
node = next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name == 'fixture')
text = ast.get_source_segment(source,node)
text = text.replace('holder_mode=0,target_type=0):','holder_mode=0,target_type=0,hurt138=0,notify13b=1):',1)
setup = '''    v.code(0x2fda12c,0xe0);v.code(0x2e96ef4,0x12c)
    v.slot(0x4add578,0x2e96ef4);v.slot(0x4add5b8,0x2e97a20)
    v.stub(0x4add448,lambda m:None);v.stub(0x4add468,lambda m:None)
    owner,observer_vector,observer = 0x21d000,0x21e000,0x21f000
    handle(owner+0x10,target)
    v.q(owner+0x28,observer_vector);v.w(owner+0x44,2)
    handle(observer_vector+0x18,observer,11)
    notifications = []
    v.stub(0x4ab7400,lambda m:notifications.append(m.u.reg_read(UC_ARM64_REG_W1)))
    v.u.mem_write(payload+0x138,bytes([hurt138]));v.u.mem_write(payload+0x13b,bytes([notify13b]))
    v.q(0x30ff18,control);v.w(0x30ff30,damage)
    v.reg(UC_ARM64_REG_X19,payload);v.reg(UC_ARM64_REG_X20,owner);v.reg(UC_ARM64_REG_W21,1)
    returned = v.start(0x2fda12c,0x2fda15c)
    assert notifications == ([] if notify13b else [1])
'''
assert '    returned = v.start(0x2e97a20)\n' in text
text = text.replace('    returned = v.start(0x2e97a20)\n',setup,1)
text = text.replace('admitted = (target_bucket','admitted = not hurt138 and (target_bucket',1)
text = text.replace('    assert returned == damage','    assert v.read(0x30ff30) == damage',1)
text = text.replace('returnedDamage=returned','rawW0AtWindowEnd=returned',1)
exec(compile(text,str(seed),'exec'),ns)
window_fixture = ns['fixture']

fixtures = []
for root,selector in [(911300,0),(911302,1)]:
    for flag in [0,1]:
        for notify in [0,1]:
            for amount in [0,66]:
                f = window_fixture(root,selector,damage=amount,hurt138=flag,notify13b=notify)
                f['input'].update(hurt138=flag,hurt13B=notify)
                fixtures.append(f)
    for owns in [(False,True),(True,False)]:
        f = window_fixture(root,selector,source_bucket=owns[0],target_bucket=owns[1])
        f['input'].update(hurt138=0,hurt13B=1);fixtures.append(f)
    f = window_fixture(root,selector,target_type=2)
    f['input'].update(hurt138=0,hurt13B=1);fixtures.append(f)

def flag_fixture(incoming=None):
    v = VM();context,ssf,payload = 0x200000,0x201000,0x202000
    v.u.mem_write(context+0x134,b'\xa5')
    if incoming is None:
        v.code(0x36ae5dc,4);v.reg(UC_ARM64_REG_X19,context)
        v.start(0x36ae5dc,0x36ae5e0)
    else:
        v.code(0x36afb44,0x18)
        v.slot(0x4ae89c8,rel[0x4ae89c8])
        v.q(0x30ff08,context);v.reg(UC_ARM64_REG_W23,incoming)
        v.start(0x36afb44,0x36afb5c)
    v.q(ssf+0x168,context);v.code(0x412ebf4,12)
    v.reg(UC_ARM64_REG_X20,ssf);v.reg(UC_ARM64_REG_X19,payload)
    v.start(0x412ebf4,0x412ec00)
    copied = v.u.mem_read(payload+0x138,1)[0]
    assert copied == (0 if incoming is None else incoming&1)
    return dict(operation='default reset byte' if incoming is None else 'new context flag argument',incomingW4=incoming,hurt138=copied)

flags = [flag_fixture(None)]+[flag_fixture(n) for n in [0,1,2,3]]
mitigation_path = ROOT/'public/reference/native-combat/mitigation.json'
mitigation = json.loads(mitigation_path.read_bytes())
ref = Path('/Users/teodev/Developer/hok-reference')
battle = (ref/'volume-0/2903ea52db98459f.bin').read_bytes()
assert sha(battle) == mitigation['table']['sha256']
assert mitigation['configurationInstallation']['selectedRowId'] == 1 and battle[152+0x49] == 0
caps_path = ROOT/'public/reference/native-combat/map-property-cap-policy.json'
caps = json.loads(caps_path.read_bytes());capbytes = bytes.fromhex(caps['capTable']['bytesHex'])
assert sha(capbytes) == caps['capTable']['sha256']
assert not any(policy == 0 and prop == 35 for policy,prop,_,_ in [struct.unpack_from('<BB2xii',capbytes,152+i*12) for i in range(90)])
literal_path = ref/'recovered/equipment-property-default-ratios.bin'
literal = literal_path.read_bytes();literal_receipt = json.loads(literal_path.with_suffix('.bin.json').read_bytes())
assert sha(literal) == literal_receipt['sha256'] and struct.unpack('<2I',literal) == (0x04e20000,0)

def additive_fixture(flag49):
    v = VM();wrapper,actor,vt,prop = 0x200000,0x202000,0x203000,0x204000
    for a,n in [(0x2fd1470,0x54),(0x2fd0ba8,0x14),(0x2fd0af0,0xb8),(0x280c970,0x254),(0x2c2c1c4,0x88)]:v.code(a,n)
    for a,b in {0x4aebc68:0x2fd0af0,0x4a930e0:0x280c970,0x4ac4a08:0x2c2c1c4}.items():v.slot(a,b)
    v.q(wrapper,vt);v.q(wrapper+0x10,actor);v.q(vt+0x108,0x2fd0ba8)
    v.q(0x49afff0,0x205000);v.q(0x205000,0x206000);v.q(0x206000,0x207000)
    v.q(0x207358,0x208000);v.q(0x208728,0x209000);v.u.mem_write(0x209049,bytes([flag49]))
    v.ensure(0x10f4468,8);v.u.mem_write(0x10f4468,literal)
    def bounds(m):
        assert m.u.reg_read(UC_ARM64_REG_W0) == 35
        m.w(m.u.reg_read(UC_ARM64_REG_X2),0);m.w(m.u.reg_read(UC_ARM64_REG_X3),0)
    v.stub(0x4aebca8,bounds)
    def allocate(m):
        output = m.u.reg_read(UC_ARM64_REG_X8)
        m.q(output,prop);m.w(output+8,7);m.w(prop+0xc,7);m.w(prop+8,100)
    v.stub(0x4b6c1f0,allocate)
    v.stub(0x4ac4c38,lambda m:None)
    v.reg(UC_ARM64_REG_X19,wrapper)
    v.start(0x2fd1470,0x2c2c24c)
    mode = v.u.mem_read(prop+0x94,1)[0]
    assert mode == int(flag49 != 1) and v.read(prop+0x84) == 35
    return dict(table208Byte49=flag49,selectedInstalledRow=flag49 == 0,ninthBool=int(flag49 == 1),propertyId=35,property94=mode,percent64Mode='additive' if mode else 'compound')

additive = [additive_fixture(flag) for flag in [0,1,2]]
selector_seed = ROOT/'tools/extraction/build_native_equipment_proc_selector.py'
selector_ns = {'__file__':str(selector_seed),'__name__':'arthur_mark_selector_setup'}
exec(compile(selector_seed.read_text().split("\nif __name__=='__main__':")[0],str(selector_seed),'exec'),selector_ns)
selector_tree = ast.parse(selector_seed.read_text())
selector_node = next(n for n in selector_tree.body if isinstance(n,ast.FunctionDef) and n.name == 'fixture')
selector_text = ast.get_source_segment(selector_seed.read_text(),selector_node)
slot_init = ' v.code(0x2f9084c,0x18);v.reg(UC_ARM64_REG_X0,use);v.reg(UC_ARM64_REG_W1,category);v.start(0x2f9084c)'
mark_init = ''' v.code(0x2ebab0c,0x24);v.code(0x2f9083c,0x10);v.slot(0x4ae8a30,0x2f9083c)
 def allocate(m):
  out=m.u.reg_read(UC_ARM64_REG_X8);m.q(out,use);m.w(out+8,7);m.w(use+0xc,7);m.w(use+8,100)
 v.stub(0x4b6c710,allocate)
 v.start(0x2ebab0c,0x2ebab30)
 assert v.read(use+0x54)==16
'''
assert slot_init in selector_text
selector_text = selector_text.replace(slot_init,mark_init,1)
exec(compile(selector_text,str(selector_seed),'exec'),selector_ns)
mark_fixture = selector_ns['fixture'](16)
assert mark_fixture['executionC8'] == mark_fixture['childExecutionC8'] == mark_fixture['hurtF8'] == mark_fixture['hurt178'] == 16
selector_path = ROOT/'public/reference/native-equipment/proc-selector.json'
selector_proof = json.loads(selector_path.read_bytes())
mark_aux = next(row for row in selector_proof['source1259']['selected'] if row['combineId'] == 166141)
assert mark_aux['categoryOverride28'] == -1
mark_dispatch_path = ROOT/'public/reference/native-combat/arthur-mark-dispatch.json'
mark_dispatch = json.loads(mark_dispatch_path.read_bytes())
assert mark_dispatch['source']['downstream'].startswith('P5 sourceHitTriggerTick0 contains target166140then166141.')
mark_defaults_path = ROOT/'public/reference/native-combat/angela-passive-parent-defaults.json'
links = {0x4add578:0x2e96ef4,0x4add5b8:0x2e97a20,0x4b37fa8:0x36ae59c,0x48bebe8:0x36ae6f8,
         0x4b380a0:0x36afab8,0x4b380a8:0x36afd6c,
         0x4aebc68:0x2fd0af0,0x4a930e0:0x280c970,0x4ac4a08:0x2c2c1c4,0x4ae8a30:0x2f9083c}
assert all(rel[a] == b for a,b in links.items())
regions = [('Caller gate and notification branch',0x2fda12c,0xe0),('Real category0 source-holder wrapper',0x2e96ef4,0x12c),
           ('Payload suppression byte copy',0x412ebf4,12),('Buff context default reset',0x36ae59c,0x138),
           ('Reset virtual28 trampoline',0x36ae6f8,12),('Context suppression flag copy',0x36aeff8,12),
           ('Context creation flag producerA',0x36afab8,0xa8),('Context creation flag producerB',0x36afd6c,0xc0),
           ('Property35 installed-mode initializer',0x2fd1470,0x54),('ValueProperty initializer trampoline',0x2fd0ba8,0x14),
           ('ValueProperty initializer delegate',0x2fd0af0,0xb8),('Property allocation and bool forwarding',0x280c970,0x254),
           ('Property initializer through additive-mode store',0x2c2c1c4,0x88),
           ('Shared mark UseContext category16 initialization',0x2ebab0c,0x24)]
prior = ROOT/'public/reference/native-equipment/healing-proc.json'
proof = dict(schemaVersion=1,authority='Original bounded caller window through real wrapper and proc consumer; suppression producer instruction fixtures; no target calls.',
    nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),
    dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes())) for p in [prior,mitigation_path,caps_path,selector_path,mark_dispatch_path,mark_defaults_path]],
    originalRelativeRelocations=[dict(slotRva=hex(a),targetRva=hex(b)) for a,b in links.items()],fixtures=fixtures,flagFixtures=flags,
    property35Initialization=dict(fixtures=additive,literalReceipt=literal_receipt,sourceFlag49=0,
        contract='Installed table208 row1 byte49=0.2FD1470..14C0 supplies ninthBool=(byte49==1) to2FD0BA8→2FD0AF0→280C970→280CB84→2C2C1C4. Last initializer stores94=ninthBool XOR1. Thus ordinary Property35 percent64 uses additive mode.',
        actual='Original entire forwarding chain and property initializer prefix through94 store execute. Bounds endpoint supplies source policy0 no-row35→0/0; allocator supplies property object; function-selector setup is inert. Captured encoded default-ratio literal is validated.',
        limits=['Counterfactual flags1/2 are fixture inputs, not installed source values.','Other wrapper families, runtime flag replacement and modifier hooks remain separate.']),
    arthurMarkOrigin=dict(combineId=166141,auxiliaryRow=mark_aux,fixture=mark_fixture,
        contract='Arthur16610 explicit trigger reaches shared2EBAAD8 mark action spawn;2EBAB0C..2C creates UseContext then calls2F9083C, setting54=16. This shared spawn does not overwrite54. Native child execution clone preserves originatingC8;166141 aux28=-1 retains16 inHurt178. Masks1/30 therefore both reject the ordinary mark child.',
        limits=['Prepared shared mark initialization fragment and full category copy/override instructions execute; successful P5 action/candidate/child dispatch is inherited from separately qualified source routes.','Unchanged ordinary mark context and no originating-category override; does not classify every mark or every packet by name.']),
    code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n)) for name,a,n in regions],
    contract=dict(suppression='SSFContext168 pointee134→Hurt138 at412EBF4..BFC. Buff-context reset36AE59C clears134; creation helpers36AFAB8/36AFD6C store incomingw4&1; context-copy36AEFF8..36AF000 preserves it.',
        gate='2FDA134..138 skips proc exactly when Hurt138 is nonzero. Hurt13B0 takes notification branch2FDA1B0..208 and rejoins134; it does not skip proc.',
        sourceAndRecipient='Window sets recipient to HurtComponent+10. Real2E96EF4 forces holder-modew6=0, categoryw7=0 andstackflag0. Original consumer requests child from Hurt40 source equipment holder; recipient-only equipment cannot cause this request.',
        phase='Execution stops at2FDA15C, before payload158/154 percent fold, later repeated-damage/shield processing, and lifesteal. Requests can occur with supplied damage0 or supplied organ target; final buff acceptance remains separate.',
        fixtures='Whole original proc and real wrapper run with the prepared typed row/bucket, notification and metadata endpoints documented by healing-proc.json. No suppression or request decision is stubbed.'),
    limits=['Default reset0 does not prove every runtime packet flag0. Creatorw4 source and parent context propagation remain independent admissions.',
            'The caller window is reached synthetically; enclosing2FDA0A4 entry and earlier damage cancellation/actor guards remain separate.',
            'Child request is recorded without accepted buff handle; shields, overkill, immunity, buff duration/overlap and HP effects are not simulated by this window.',
            'No new native capture, target invocation, runtime edits or historical proof mutation.'])
path = ROOT/'public/reference/native-equipment/healing-entry.json'
path.write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(dict(proof=str(path),callerFixtures=len(fixtures),flagFixtures=len(flags),additiveFixtures=len(additive),arthurMarkHurt178=mark_fixture['hurt178'])))
