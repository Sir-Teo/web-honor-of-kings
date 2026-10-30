"""Join the named passive loader, whole resident table and registered offsets.

Only replays retained passive reads. Does not read a process or install an actor.
Earlier candidate-labelled born-program evidence is deliberately unchanged.
"""
from pathlib import Path
import hashlib
import json
import struct

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
OUT = ROOT / 'public/reference/native-jungle-config/passive-table126'
OUT.mkdir(parents=True, exist_ok=True)
sha = lambda b: hashlib.sha256(b).hexdigest()
load = lambda p: json.loads(p.read_text())
u32 = lambda b, o=0: struct.unpack_from('<I', b, o)[0]
u64 = lambda b, o=0: struct.unpack_from('<Q', b, o)[0] & 0x00ffffffffffffff


def file_sha(path):
    h = hashlib.sha256()
    with path.open('rb') as stream:
        for b in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(b)
    return h.hexdigest()


def retained_capture(name, tag):
    folder = REF / 'recovered/arthur-solo' / name
    summary = load(folder / 'summary.json')
    assert summary['stableUsedBytes'] and summary['usedMappingsEqual']
    assert not summary['changedRanges'] and not summary['frameRunning48']
    records = {}
    for p in sorted(folder.iterdir()):
        if p.suffix not in ['.bin', '.json', '.txt']:
            continue
        b = p.read_bytes()
        target = OUT / tag / p.name
        target.parent.mkdir(exist_ok=True)
        target.write_bytes(b)
        records[p.name] = {'url': '/reference/native-jungle-config/passive-table126/' + tag + '/' + p.name,
                           'length': len(b), 'sha256': sha(b)}
    for receipt in summary['receipts']:
        r = records[receipt['name'] + '.bin']
        assert (r['length'], r['sha256']) == (receipt['length'], receipt['sha256'])
        if not receipt['name'].endswith('-end'):
            assert records[receipt['name'] + '-end.bin']['sha256'] == r['sha256']
    assert records['maps-start.txt']['sha256'] == records['maps-end.txt']['sha256']
    return folder, summary, records


dx, ds, dr = retained_capture('table126-source-join-1029-dx', 'resident')
ef, es, er = retained_capture('table126-field-offsets24-1029-ef', 'registration')
source_path = REF / 'volume-0/cc02015efe411ace.bin'
source = source_path.read_bytes()
assert len(source) == 441820
assert sha(source) == '771a61c90305f1e92ab12754692ba57c37433ab9369411d35b38a5ea85c7d3ec'
assert source == (dx / 'table126-raw-full.bin').read_bytes() == (dx / 'table126-raw-full-end.bin').read_bytes()
assert ds['table126']['id'] == 126 and ds['table126']['stride'] == 184
assert u32(source, 20) == 184 and u32(source, 24) == 1657
chunks = []
for offset in range(0, len(source), 65536):
    p = dx / ('table126-raw-chunk-' + str(offset) + '.bin')
    raw = p.read_bytes()
    assert raw == source[offset:offset + len(raw)] == p.with_name(p.stem + '-end.bin').read_bytes()
    chunks.append({'offset': offset, **dr[p.name]})
assert b''.join((dx / ('table126-raw-chunk-' + str(c['offset']) + '.bin')).read_bytes() for c in chunks) == source
wb = (dx / 'passive-data-wrapper.bin').read_bytes()
th = (dx / 'table126-header.bin').read_bytes()
assert u64(wb, 16) == 0 and wb[24] == 0
assert u64(wb, 8) == int(ds['table126']['selectedFallback8'], 16)
assert (u32(th, 24), u32(th, 32), u32(th, 56)) == (184, 126, len(source))
assert u64(th, 48) == int(ds['table126']['raw'], 16)

# Compare every code receipt against the retained executable source, not only
# against a collector's success flag. Registration BSS is not file data.
def elf_data(path, address, length):
    with path.open('rb') as stream:
        header = stream.read(64)
        assert header[:6] == b'\x7fELF\x02\x01'
        phoff = struct.unpack_from('<Q', header, 32)[0]
        phsize, phcount = struct.unpack_from('<HH', header, 54)
        for index in range(phcount):
            stream.seek(phoff + phsize * index)
            typ, flags, off, addr, _, filesz, memsz, _ = struct.unpack('<II6Q', stream.read(56))
            if typ == 1 and addr <= address and address + length <= addr + filesz:
                stream.seek(off + address - addr)
                return stream.read(length)
    raise AssertionError(('Not file-backed PT_LOAD', hex(address), length))

core_path = REF / 'recovered/gamecore-live-executable/libGameCore-live-code.so'
il_path = REF / 'recovered/libil2cpp-valid.so'
for s, folder in [(ds, dx), (es, ef)]:
    bias = int(s['bias'], 16)
    for r in s['receipts']:
        if r['name'].startswith('source-'):
            assert (folder / (r['name'] + '.bin')).read_bytes() == elf_data(core_path, int(r['address'], 16) - bias, r['length'])
for address in [0x53f97f8, 0x3cbd264]:
    p = ef / ('il-source-' + hex(address) + '.bin')
    b = p.read_bytes()
    assert elf_data(il_path, address, len(b)) == b
loader_path = ROOT / 'public/reference/native-combat/arthur-passive.json'
loader = load(loader_path)['namedLoader']
assert loader['method'][2:4] == ['skillPassiveDatabin', 'FindByKey']
assert loader['nativeTableId'] == 126 and loader['copyBytes'] == 184
assert bytes.fromhex(loader['bytesHex']) == (ef / 'il-source-0x53f97f8.bin').read_bytes()

metadata_path = REF / 'recovered/global-metadata-o0.dat'
metadata = metadata_path.read_bytes()
assert sha(metadata) == 'e3603340d4eeb0bbdfa168209cc195f15937382c7811251373381d904f30b204'
strings_offset, _ = struct.unpack_from('<II', metadata, 24)
fields_offset, _ = struct.unpack_from('<II', metadata, 96)
typedefs_offset, _ = struct.unpack_from('<II', metadata, 160)
td_offset = typedefs_offset + 13302 * 88
td_bytes = metadata[td_offset:td_offset + 88]
td = struct.unpack('<8I8i8H2I', td_bytes)
assert (td[8], td[18]) == (69854, 24)
field_bytes = metadata[fields_offset + td[8] * 12:fields_offset + (td[8] + td[18]) * 12]
offset_bytes = (ef / 'ResSkillPassiveCfgInfo-field-offsets24.bin').read_bytes()
offsets = struct.unpack('<24i', offset_bytes)
assert list(offsets) == es['registration']['fieldOffsets']
old_layout = load(REF / 'recovered/lian-po-passive-layout.json')['layouts'][0]['fields']
fields = []
for j in range(24):
    name_index, type_index, token = struct.unpack_from('<3I', field_bytes, j * 12)
    pos = strings_offset + name_index
    end = metadata.index(0, pos) + 1
    name_bytes = metadata[pos:end]
    name = name_bytes[:-1].decode()
    record = {'metadataFieldIndex': 69854 + j, 'name': name, 'metadataTypeIndex': type_index,
              'token': hex(token), 'registeredOffset': offsets[j],
              'nameStringIndex': name_index, 'nameSourceOffset': pos,
              'nameBytesHex': name_bytes.hex(), 'nameSha256': sha(name_bytes)}
    if j == 0:
        assert name == 'astPassiveConditon_length' and offsets[j] == 0
        record['role'] = 'Static constant; excluded from serialized-instance offset comparison.'
    else:
        f = old_layout[j - 1]
        assert f['name'] == name and f['metadataFieldIndex'] == 69854 + j
        assert offsets[j] - 8 == f['offset']
        record['serializedOffset'] = offsets[j] - 8
    fields.append(record)
assert fields[-1]['name'] == 'dwTogetherUpdateGroupID' and fields[-1]['registeredOffset'] == 188
metadata_parts = {}
for name, b, off in [('typedef13302', td_bytes, td_offset), ('fields69854-69877', field_bytes, fields_offset + td[8] * 12)]:
    p = OUT / (name + '.bin')
    p.write_bytes(b)
    metadata_parts[name] = {'url': '/reference/native-jungle-config/passive-table126/' + p.name,
                            'sourceOffset': off, 'length': len(b), 'sha256': sha(b)}

row_index = 261
row_offset = 152 + row_index * 184
row = source[row_offset:row_offset + 184]
assert u32(row) == 50028 and row == (dx / 'table126-selected50028-row.bin').read_bytes()
assert sum(u32(source, 152 + i * 184) == 50028 for i in range(1657)) == 1
string_id = struct.unpack_from('<Q', row, 32)[0]
dictionary_offset = (string_id >> 40) * 4
assert dictionary_offset == 327860
end = source.index(0, dictionary_offset + 8)
action_path = source[dictionary_offset + 8:end].decode()
assert action_path == 'Prefab_Characters/Prefab_Hero/commonresource/R0'
params = list(struct.unpack_from('<7i', row, 44))
assert params == [0, 1, 0, 0, 0, 0, 0] and row[164:167] == b'\1\0\0'
assert not any(row[72:164]) and u32(row, 180) == 0
profile = {'id': 50028, 'rowIndex': row_index, 'rowOffset': row_offset, 'rowSha256': sha(row),
           'cooldownRaw': struct.unpack_from('<i', row, 4)[0], 'eventType': u32(row, 40),
           'eventParams': params, 'conditionMode': row[72], 'conditionBytesHex': row[76:164].hex(),
           'ageImmediateRaw': row[164], 'passiveExposingRaw': row[165], 'notResetConditionRaw': row[166],
           'sharingGroupId': u32(row, 180), 'actionStaticStringIdHex': hex(string_id),
           'actionDictionaryOffset': dictionary_offset, 'actionPath': action_path}
dependencies = {p.name: {'url': '/' + str(p.relative_to(ROOT / 'public')), 'sha256': sha(p.read_bytes())}
                for p in [loader_path, ROOT / 'public/reference/native-entities/jungle-born-programs.json']}
proof = {'schemaVersion': 1,
         'authority': 'Named loader126/184 + whole paired public resident/source equality + all24 registered field offsets; a new source-identity addendum, not installed monster passive execution.',
         'sourceVersion': 'Official Android12.1.1.6/revision5193994',
         'sourceExecutables': {'retainedGameCoreExecutable': {'path': str(core_path), 'sha256': file_sha(core_path)},
                               'originalILExecutable': {'path': str(il_path), 'sha256': file_sha(il_path)}},
         'dependencies': dependencies, 'namedLoader': loader,
         'captures': {'resident': {'summary': dr['summary.json'], 'artifacts': dr},
                      'registration': {'summary': er['summary.json'], 'artifacts': er}},
         'table': {'nativeId': 126, 'sourceKey': source_path.stem, 'length': len(source), 'sha256': sha(source),
                   'rowCount': 1657, 'stride': 184, 'headerBytes': 152, 'chunks': chunks,
                   'wholeStart': dr['table126-raw-full.bin'], 'wholeEnd': dr['table126-raw-full-end.bin'],
                   'selectedPublicFallbackOnly': True},
         'metadata': {'sha256': sha(metadata), 'typeDefinitionIndex': 13302, 'fieldStart': 69854,
                      'fieldCountIncludingConstant': 24, 'parts': metadata_parts, 'fields': fields,
                      'registeredInstanceToSerializedOffsetBias': 8,
                      'nativeFieldTypesFollowed': False},
         'passive50028': profile,
         'limits': ['No current monster-owned passive context or current installation was sampled.',
                    'The observed public wrapper has null override10/flag18zero. Mode-specific per-lookup overrides remain external.',
                    'Registered offsets establish field positions, not native type-pointer/enum semantics or final consumer behavior.',
                    'Action construction, rate, event delivery, born control, actual query/collision gating and removal require their separate consumers.',
                    'The earlier born-program proof is retained byte-for-byte with its historical candidate wording; this addendum resolves only source/table/offset identity.']}
# The inherited loader qualification is historical, so label it instead of
# allowing its old resident-comparison caveat to contradict this addendum.
proof['namedLoader'] = {**loader, 'historicalQualification': loader['qualification']}
del proof['namedLoader']['qualification']
target = ROOT / 'public/reference/native-jungle-config/passive-table126-source-join.json'
target.write_text(json.dumps(proof, indent=2, ensure_ascii=False) + '\n')
module = '// Generated by tools/reference/build_native_jungle_passive_table126.py. Source identity only.\n'
module += 'export const NATIVE_JUNGLE_PASSIVE_TABLE126_SOURCE = ' + json.dumps({'url': '/reference/native-jungle-config/passive-table126-source-join.json', 'sha256': sha(target.read_bytes()), 'currentMonsterInstallationAdmitted': False}, indent=2) + ' as const;\n'
module += 'export const NATIVE_JUNGLE_PASSIVE50028 = ' + json.dumps(profile, indent=2) + ' as const;\n'
(ROOT / 'src/native-jungle-passive-table126-profile.ts').write_text(module)
print(json.dumps({'proofSha256': sha(target.read_bytes()), 'bytes': len(source), 'fields': len(fields), 'row50028': row_offset}))
