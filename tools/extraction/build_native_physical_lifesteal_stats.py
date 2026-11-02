#!/usr/bin/env python3
"""Bounded lifesteal property/configuration proof; offline original ARM64 only."""
from pathlib import Path
import hashlib, json, struct, sys

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
sha = lambda b: hashlib.sha256(b).hexdigest()
seed = ROOT / 'tools/extraction/build_native_critical_stats.py'
ns = {'__file__': str(seed)}
exec(compile(seed.read_text().split('roster_path =')[0], str(seed), 'exec'), ns)
fixture, native = ns['fixture'], ns['ns']
manifest = native['manifest']
assert sha((REF/'recovered/libGameCore-valid.so').read_bytes()) == manifest['sourceSha256']
sys.path.insert(0, str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data, dis, rel

paths = [ROOT/'public/reference'/p for p in [
    'native-combat/map-property-cap-policy.json', 'native-combat/mitigation.json',
    'native-equipment/profile.json', 'native-equipment/stat-application.json']]
caps, mitigation, equipment, application = [json.loads(p.read_bytes()) for p in paths]
capbytes = bytes.fromhex(caps['capTable']['bytesHex'])
assert sha(capbytes) == caps['capTable']['sha256']
policy9 = [struct.unpack_from('<BB2xii', capbytes, 152+i*12) for i in range(90)]
assert [(upper, lower) for policy, prop, upper, lower in policy9 if policy == 0 and prop == 9] == [(10000, 0)]
assert any(p['propertyId'] == 9 and p['nativeField'] == 'dwHealthSteal' and p['recordOffset'] == 116 for p in application['selector']['properties'])
assert application['application']['ordinaryAccumulator']['readOffset'] == '0x54'
equipraw = (REF/'volume-0'/f"{equipment['defaultTable']['sourceKey']}.bin").read_bytes()
assert sha(equipraw) == equipment['defaultTable']['sha256']
items = []
for ident, expected in [(1114,800),(1158,1200),(1126,2000),(1132,2500),(11210,2000)]:
    row = next(r for r in equipment['rows'] if r['id'] == ident)
    raw = equipraw[row['sourceByteOffset']:row['sourceByteOffset']+584]
    assert struct.unpack_from('<I', raw, 116)[0] == row['raw']['dwHealthSteal'] == expected
    items.append(dict(id=ident, raw=expected, sourceRow=row['sourceRow'], byteOffset=row['sourceByteOffset'], rowSha256=sha(raw)))

table = (REF/'volume-0/2903ea52db98459f.bin').read_bytes()
assert sha(table) == mitigation['table']['sha256'] == 'a8a45fc80e59b29556f283476167f9720c53b2099d866610efd301c721d7d3bf'
assert mitigation['configurationInstallation']['selectedRowId'] == 1
assert table[152+0x4a] == 1
aux = (REF/'volume-0/2d0b780ddf900601.bin').read_bytes()
assert sha(aux) == 'b81c2ecd4fef499db9c3e374caa3ec4dbff6c3a62155734bde65b59ffa92d88b'
coefficients = []
ids = [142000,166000,166100,166101,169000,169010,169012,169011,169020,169021,169030,169031,169040,169041,169042,169050,142100]
for ident in ids:
    matches = [i for i in range((len(aux)-152)//84) if struct.unpack_from('<I',aux,152+i*84)[0] == ident]
    assert len(matches) == 1
    index = matches[0]; offset = 152+index*84; row = aux[offset:offset+84]
    values = struct.unpack_from('<4i',row,4)
    assert values == ((3000 if ident in [169030,169050] else 10000),0,0,0)
    coefficients.append(dict(combineId=ident,sourceRow=index,byteOffset=offset,rowSha256=sha(row),hurt118=values[0],hurt11C=values[1],hurt120=values[2],hurt124=values[3]))

meta = (REF/'recovered/global-metadata-o0.dat').read_bytes()
assert sha(meta) == 'e3603340d4eeb0bbdfa168209cc195f15937382c7811251373381d904f30b204'
so,_ = struct.unpack_from('<II',meta,24); fo,_ = struct.unpack_from('<II',meta,96)
fd,dl = struct.unpack_from('<II',meta,64); do,_ = struct.unpack_from('<II',meta,72)
defaults = {struct.unpack_from('<iii',meta,o)[0]:struct.unpack_from('<iii',meta,o)[2] for o in range(fd,fd+dl,12)}
enums = []
for index,name,value in [(102819,'RES_FUNCEFT_PHYVAMP',9),(102835,'RES_PROPERTY_PHYSICSHEM',25),(102857,'RES_FUNCEFT_ALLVAMP',47)]:
    ni = struct.unpack_from('<I',meta,fo+index*12)[0]; offset = do+defaults[index]
    assert meta[so+ni:meta.index(0,so+ni)].decode() == name and meta[offset] == value*2
    enums.append(dict(fieldIndex=index,name=name,value=value,metadataByteOffset=offset))

fixtures = [fixture(9,0,extra,10000) for extra in [0,800,1200,2000,2500,10000,10001,12000,-1]]
fixtures += [fixture(prop,0,0) for prop in [25,47]]
assert [f['result'] for f in fixtures] == [0,800,1200,2000,2500,10000,10000,10000,0,0,0]
regions = [('Property9 zero initializer',0x2fd11e4,0x30),('Property25 zero initializer',0x2fd1350,0x30),
           ('Property47 zero initializer',0x2fd1648,0x30),('Lifesteal snapshots and table208 flag',0x2c7af68,0x120),
           ('Snapshot copy to HurtData',0x412e4fc,0x34),('Auxiliary coefficient copy',0x412e984,0x50)]
assert rel[0x4ac4b48] == 0x2c2e208
proof = dict(schemaVersion=1, authority='Retained source instructions/configuration and whole original ARM64 getters on synthetic inputs; no native target calls.',
    nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),
    metadataSha256=sha(meta),metadataEnums=enums,
    dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes())) for p in paths],
    properties=dict(physicalFlat=dict(id=9,baseRaw=0,upperRaw=10000,lowerRaw=0,policy=0),physicalRating=dict(id=25,baseRaw=0),allVamp=dict(id=47,baseRaw=0)),
    equipment=dict(sourceSha256=sha(equipraw),field='dwHealthSteal',recordOffset=116,ordinaryAccumulator='extra54',items=items),
    auxiliary1259=dict(key='2d0b780ddf900601',sha256=sha(aux),stride=84,bodyOffset=152,coefficients=coefficients),
    table208=dict(sha256=sha(table),selectedRowId=1,hemophagiaUseTherapicFormula=1),
    getterRelocation=dict(slotRva='0x4ac4b48',targetRva='0x2c2e208'),fixtures=fixtures,
    code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n)) for name,a,n in regions],
    contract=['Properties9/25/47 initialize base/growth/function/dynamic to zero; runtime neutrality requires no additional modifiers, overrides, callbacks, parent contributions or conversions.',
              'Property9 wrapper2D0→snapshot48→HurtB8; Property25 wrapper5D0→snapshot58→HurtC8; Property47 wrapper9F0→snapshot54→HurtC4. Getter arguments are1,0.',
              'Installed table208 row1 byte4A=1 skips snapshot48..54 global amplification; the later therapeutic-service path is separate.',
              'SSFContext168→auxiliaryD0 offsets4/8/C/10 copy to Hurt118/11C/120/124. Coefficients are packet-specific.',
              'Fixtures execute the complete original getter, encoded decoders, clamp and conversion-map miss without result stubs.'],
    limits=['Hurt12C branch selector producer/meaning remains unresolved; this proof does not select118 versus11C or120 versus124.',
            'No universal skill coefficient, current live stat total, therapeutic adjustment, damage basis, healing acceptance or HP commit is established here.',
            'Map20011 policy0 cap is source configuration; runtime policy overrides remain outside this admission.'])
out = ROOT/'public/reference/native-combat/physical-lifesteal-stats.json'
out.write_text(json.dumps(proof,indent=2)+'\n')
profile = dict(proofUrl='/reference/native-combat/physical-lifesteal-stats.json',proofSha256=sha(out.read_bytes()),baseRaw=0,upperRaw=10000,
               coefficients={str(r['combineId']):{k:r[k] for k in ['hurt118','hurt11C','hurt120','hurt124']} for r in coefficients})
(ROOT/'src/browser-physical-lifesteal-profile.ts').write_text('// Generated by tools/extraction/build_native_physical_lifesteal_stats.py.\nexport const BROWSER_PHYSICAL_LIFESTEAL_PROFILE = '+json.dumps(profile,indent=2)+' as const;\n')
print(json.dumps(dict(proof=str(out),fixtures=len(fixtures),coefficientRows=len(coefficients),items=len(items))))
