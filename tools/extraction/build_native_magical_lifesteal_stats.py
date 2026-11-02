#!/usr/bin/env python3
"""Magical lifesteal properties and selected packet coefficients, offline only."""
from pathlib import Path
import hashlib, json, struct, sys

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
sha = lambda b: hashlib.sha256(b).hexdigest()
seed = ROOT/'tools/extraction/build_native_critical_stats.py'
ns = {'__file__':str(seed)}
exec(compile(seed.read_text().split('roster_path =')[0],str(seed),'exec'),ns)
fixture, native = ns['fixture'],ns['ns']
manifest = native['manifest']
assert sha((REF/'recovered/libGameCore-valid.so').read_bytes()) == manifest['sourceSha256']
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data, dis, rel

names = ['native-combat/map-property-cap-policy.json','native-combat/mitigation.json',
         'native-equipment/profile.json','native-equipment/stat-application.json',
         'native-combat/skill-damage-types.json','native-combat/angela-passive-layer-amount.json',
         'native-combat/arthur-s1-combat.json','native-combat/hou-yi-16930-impact.json']
paths = [ROOT/'public/reference'/name for name in names]
caps, mitigation, equipment, application, graph, passive, arthur, hou_r = [json.loads(p.read_bytes()) for p in paths]
capbytes = bytes.fromhex(caps['capTable']['bytesHex'])
assert sha(capbytes) == caps['capTable']['sha256']
caprows = [struct.unpack_from('<BB2xii',capbytes,152+i*12) for i in range(90)]
assert [(hi,lo) for policy,prop,hi,lo in caprows if policy == 0 and prop == 10] == [(10000,0)]
assert any(p['propertyId'] == 10 and p['nativeField'] == 'dwMgcHemophagia' and p['recordOffset'] == 576 for p in application['selector']['properties'])
assert application['application']['ordinaryAccumulator']['readOffset'] == '0x54'
raw_equipment = (REF/'volume-0'/f"{equipment['defaultTable']['sourceKey']}.bin").read_bytes()
assert sha(raw_equipment) == equipment['defaultTable']['sha256']
items = []
for row in equipment['rows']:
    if not row['matchesDefaultCategoryListAdmission'] or not row['raw']['dwMgcHemophagia']: continue
    raw = raw_equipment[row['sourceByteOffset']:row['sourceByteOffset']+584]
    value = struct.unpack_from('<I',raw,576)[0]
    assert value == row['raw']['dwMgcHemophagia']
    items.append(dict(id=row['id'],raw=value,sourceRow=row['sourceRow'],byteOffset=row['sourceByteOffset'],rowSha256=sha(raw)))
assert {r['id']:r['raw'] for r in items} == {1217:800,1222:1200,1227:1200,1239:1200,1240:2400,1242:1200}

table = (REF/'volume-0/2903ea52db98459f.bin').read_bytes()
assert sha(table) == mitigation['table']['sha256']
assert mitigation['configurationInstallation']['selectedRowId'] == 1 and table[152+0x4a] == 1
aux = (REF/'volume-0/2d0b780ddf900601.bin').read_bytes()
assert sha(aux) == 'b81c2ecd4fef499db9c3e374caa3ec4dbff6c3a62155734bde65b59ffa92d88b'
assert passive['source']['combineId'] == 142900 and passive['source']['record']['type'] == 1
assert arthur['mark16610']['P5']['166141FunctionType'] == 1
ids = [142100,142200,142300,142900,166141,166300,166310,169011,169021,169031,169041,169200,169210]
magic_records = {r['combineId']:r for r in graph['hurtRecords'] if r['functionType'] == 1}
assert set(ids)-{142900,166141} <= magic_records.keys()
assert any(r['combineId'] == 169300 and r['functionType'] == 0 for r in graph['hurtRecords'])
combine_raw = (REF/'volume-0/d87f9dff4a929959.bin').read_bytes()
assert sha(combine_raw) == graph['table79']['sha256']
packet_rows = []
for ident in ids:
    if ident in magic_records:
        row = magic_records[ident]; offset = row['sourceByteOffset']
    elif ident == 142900:
        offset = passive['source']['sourceRowOffset']
    else:
        row = next(r for r in arthur['table79']['rows'] if r['id'] == ident)
        offset = row['sourceByteOffset']
        assert sha(combine_raw[offset:offset+1048]) == row['rowSha256']
    assert struct.unpack_from('<I',combine_raw,offset)[0] == ident
    packet_rows.append(dict(combineId=ident,functionType=1,byteOffset=offset,rowSha256=sha(combine_raw[offset:offset+1048])))
coefficients = []
half = {142200,142300,142900,169200,169210}
for ident in ids:
    matches = [i for i in range((len(aux)-152)//84) if struct.unpack_from('<I',aux,152+i*84)[0] == ident]
    assert len(matches) == 1
    index = matches[0]; offset = 152+index*84; row = aux[offset:offset+84]
    values = struct.unpack_from('<4i',row,4)
    assert values == ((5000,5000,0,0) if ident in half else (10000,0,0,0))
    coefficients.append(dict(combineId=ident,sourceRow=index,byteOffset=offset,rowSha256=sha(row),hurt118=values[0],hurt11C=values[1],hurt120=values[2],hurt124=values[3]))
physical_skill_coefficients = []
for ident in [166200,169300]:
    packet = next(r for r in graph['hurtRecords'] if r['combineId'] == ident)
    assert packet['functionType'] == 0
    matches = [i for i in range((len(aux)-152)//84) if struct.unpack_from('<I',aux,152+i*84)[0] == ident]
    assert len(matches) == 1
    index = matches[0]; offset = 152+index*84; row = aux[offset:offset+84]
    assert struct.unpack_from('<4i',row,4) == (0,0,5000,5000)
    physical_skill_coefficients.append(dict(combineId=ident,functionType=0,sourceRow=index,byteOffset=offset,rowSha256=sha(row),hurt118=0,hurt11C=0,hurt120=5000,hurt124=5000))

meta = (REF/'recovered/global-metadata-o0.dat').read_bytes()
assert sha(meta) == 'e3603340d4eeb0bbdfa168209cc195f15937382c7811251373381d904f30b204'
so,_ = struct.unpack_from('<II',meta,24); fo,_ = struct.unpack_from('<II',meta,96)
fd,dl = struct.unpack_from('<II',meta,64); do,_ = struct.unpack_from('<II',meta,72)
defaults = {struct.unpack_from('<iii',meta,o)[0]:struct.unpack_from('<iii',meta,o)[2] for o in range(fd,fd+dl,12)}
enums = []
for index,name,value in [(102820,'RES_FUNCEFT_MGCVAMP',10),(102836,'RES_PROPERTY_MAGICHEM',26)]:
    ni = struct.unpack_from('<I',meta,fo+index*12)[0]; offset = do+defaults[index]
    assert meta[so+ni:meta.index(0,so+ni)].decode() == name and meta[offset] == value*2
    enums.append(dict(fieldIndex=index,name=name,value=value,metadataByteOffset=offset))
fixtures = [fixture(10,0,extra,10000) for extra in [0,800,1200,2400,10000,10001,12000,-1]]
fixtures += [fixture(26,0,0)]
assert [f['result'] for f in fixtures] == [0,800,1200,2400,10000,10000,10000,0,0]
regions = [('Property10 zero initializer',0x2fd1214,0x30),('Property26 zero initializer',0x2fd1380,0x30),
           ('Magical lifesteal snapshots and installed flag',0x2c7af68,0x120),
           ('Snapshot copy to HurtData',0x412e4fc,0x34),('Auxiliary coefficient copy',0x412e984,0x50)]
assert rel[0x4ac4b48] == 0x2c2e208
proof = dict(schemaVersion=1,authority='Retained source instructions/configuration and whole original ARM64 getters on synthetic inputs; no native target calls.',
    nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),
    metadataSha256=sha(meta),metadataEnums=enums,
    dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes())) for p in paths],
    properties=dict(magicalFlat=dict(id=10,baseRaw=0,upperRaw=10000,lowerRaw=0,policy=0),magicalRating=dict(id=26,baseRaw=0)),
    equipment=dict(sourceSha256=sha(raw_equipment),field='dwMgcHemophagia',recordOffset=576,ordinaryAccumulator='extra54',admission='matchesDefaultCategoryListAdmission',items=items),
    packets=dict(table79Sha256=sha(combine_raw),rows=packet_rows,excludedHouYiUltimate=dict(combineId=169300,functionType=0,reason='Configured physical; not part of the magical packet set.')),
    auxiliary1259=dict(key='2d0b780ddf900601',sha256=sha(aux),stride=84,bodyOffset=152,coefficients=coefficients),
    physicalSkillCoefficients=physical_skill_coefficients,
    table208=dict(sha256=sha(table),selectedRowId=1,hemophagiaUseTherapicFormula=1),fixtures=fixtures,
    code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n)) for name,a,n in regions],
    contract=['Properties10/26 initialize base/growth/function/dynamic to zero; runtime neutrality requires explicit no additional modifiers/overrides/callbacks/parent/conversion contributions.',
              'Property10 wrapper300→snapshot4C→HurtBC; Property26 wrapper600→snapshot5C→HurtCC. Whole original getters are called with1,0.',
              'Installed table208 row1 byte4A=1 skips snapshot48..54 global amplification; later therapeutic-service adjustment remains separate.',
              'SSFContext168→auxiliaryD0 offsets4/8/C/10 copy to Hurt118/11C/120/124. Coefficients remain packet-specific.',
              'Separate physical166200/169300 rows have118/11C=0 and120/124=5000; a nonzero event10B term needs its own admission. These are not magical packets.',
              'Fixtures execute the complete original getter, encoded decoders, clamp and conversion-map miss without result stubs.'],
    limits=['Hurt12C selector producer/meaning remains unresolved. Browser selector0 is an explicit product policy, not a proven native default for all packets.',
            'Configured magical type can be overridden by native actor state; actual dispatch, final type, damage basis, service adjustment and HP acceptance remain separate.',
            'Default-category list admission does not establish live purchase eligibility. No equipment passives or excluded special rows are admitted.',
            'No current live property total or complete final healing claim.'])
out = ROOT/'public/reference/native-combat/magical-lifesteal-stats.json'
out.write_text(json.dumps(proof,indent=2)+'\n')
profile = dict(proofUrl='/reference/native-combat/magical-lifesteal-stats.json',proofSha256=sha(out.read_bytes()),baseRaw=0,upperRaw=10000,
               coefficients={str(r['combineId']):{k:r[k] for k in ['hurt118','hurt11C','hurt120','hurt124']} for r in coefficients},
               physicalSkillCoefficients={str(r['combineId']):{k:r[k] for k in ['hurt118','hurt11C','hurt120','hurt124']} for r in physical_skill_coefficients})
(ROOT/'src/browser-magical-lifesteal-profile.ts').write_text('// Generated by tools/extraction/build_native_magical_lifesteal_stats.py.\nexport const BROWSER_MAGICAL_LIFESTEAL_PROFILE = '+json.dumps(profile,indent=2)+' as const;\n')
print(json.dumps(dict(proof=str(out),fixtures=len(fixtures),coefficientRows=len(coefficients),items=len(items))))
