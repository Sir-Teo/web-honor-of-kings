"""Record exact registered wrapper factories and bounded actor-selection gaps."""
import hashlib
import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
RUNTIME = REF/'android-runtime/field-offsets'
BIAS = 0x72faec6000
MASK = 0x00ffffffffffffff

def main():
    identities = json.loads((REF/'recovered/minion-wrapper-names.json').read_text())
    assert [(c['vtable'], c['name']) for c in identities['classes']] == [
        ('0x4772520','ValueProperty'), ('0x4772658','UltimateAwakenValueProperty'),
        ('0x4772790','UGCValueProperty'), ('0x47728c8','EnvEntityValueProperty')]
    names = ['minion-wrapper-descriptor-full-0x4772520','minion-valueproperty-descriptor-factory',
             'minion-valueproperty-factory-actual-slot','minion-valueproperty-factory-actual-code',
             'minion-valueproperty-ctor-pair','minion-valueproperty-ctor-pair-code',
             'minion-valueproperty-ctor-final-slot','minion-valueproperty-ctor-final-code',
             'minion-valueproperty-ctor-initializer','minion-wrapper-type-actual-code-0x4aeb5a0',
             'minion-actorroot-bounded-code-region']
    captures = []
    raw = {}
    for name in names:
        p = RUNTIME/(name+'.bin')
        b = p.read_bytes()
        receipt = json.loads(Path(str(p)+'.json').read_text())
        assert len(b) == receipt['length'] and hashlib.sha256(b).hexdigest() == receipt['sha256']
        captures.append({'name':name,'path':str(p),'receipt':receipt})
        raw[name] = b
    q = lambda b,o=0: struct.unpack_from('<Q',b,o)[0]&MASK
    assert q(raw[names[0]],0x160)-BIAS == 0x39d6514
    assert q(raw['minion-valueproperty-factory-actual-slot'])-BIAS == 0x39d645c
    assert q(raw['minion-valueproperty-ctor-pair'])-BIAS == 0x3a6f60c
    assert q(raw['minion-valueproperty-ctor-final-slot'])-BIAS == 0x3a6f5fc
    assert q(raw['minion-valueproperty-ctor-initializer'])-BIAS == 0x2fcb4c0
    out = {'schemaVersion':1,'authority':'Registered native class descriptors and bounded passive code/pointer captures; no target calls or active battle observation.',
           'families':identities['classes'],
           'provedValuePropertyFactory':{'descriptor':'0x7373c5ab50','factoryFieldOffset':'0x160','entry':'0x39d6514','entrySlot':'0x4b6d438','body':'0x39d645c','allocationBytes':'0xb08','constructorPair':'0x49e3ba0','constructorPairEntry':'0x3a6f60c','constructorEntrySlot':'0x4b76868','constructorBody':'0x3a6f5fc','initializerPointer':'0x4a020e0','initializer':'0x2fcb4c0','constructedVtable':'0x4772520','rule':'Selecting this registered factory constructs ValueProperty. This does not establish which actor/mode selects the descriptor.'},
           'boundedCoverage':[
               {'scope':'ActorRoot native class code 0x3870000..0x3885000','method':'Passive 86016-byte capture, field188 address/store scan followed by relevant reset/setup functions.','result':'Cached field initialization, cleanup and normal use located; no concrete ValueProperty factory selection established.'},
               {'scope':'Registered wrapper identities and descriptor factories','result':'All four names exact; base ValueProperty descriptor factory→constructor chain exact.'},
               {'scope':'Descriptor lazy-getter/constructor-slot references in retained offline ELF','result':'Base class registration and derived-class setup references found; no normal-monster selection caller established. Some runtime code differs from encrypted offline bytes, so this is not an exhaustive runtime xref claim.'},
               {'scope':'Managed metadata string literals','result':'No literal containing ValueProperty in retained metadata pool. No managed selection path inferred.'}],
           'unknowns':['Normal selected monster ActorMeta/type→component/mode assembly→ValueProperty descriptor choice→ActorRoot+0x188 cache installation remains unbound.', 'Do not infer wrapper choice from ResMonsterCfgInfo.iDynamicInfoType; its traced role is a separate stat-override branch.', 'UGC/UltimateAwaken/EnvEntity family names identify implementations, not active selection.', 'Native battle root is null at the retained legal gate; no active actor instance was inspected.'],
           'browserPolicy':'Ordinary ValueProperty may be an explicit browser normal-mode implementation choice; retain factory, UGC, overrides and remapping qualifications.',
           'captures':captures}
    p = ROOT/'public/reference/native-entities/value-wrapper-factory.json'
    p.write_text(json.dumps(out,indent=2)+'\n')
    print('Validated four identities, five registered pointer bindings and eleven capture receipts; actor selection remains explicit unknown')

if __name__ == '__main__':
    main()
